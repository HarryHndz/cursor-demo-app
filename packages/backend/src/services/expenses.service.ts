import { prisma } from "@splitapp/database";
import { AppError } from "../types/index.js";
import type { CreateExpenseDto } from "../schemas/expenses.schema.js";

export interface BalanceSettlement {
  from: { id: string; name: string };
  to: { id: string; name: string };
  amount: number;
}

interface ExpenseForBalance {
  paidById: string;
  paidBy: { id: string; name: string };
  participants: {
    userId: string;
    splitAmount: number;
    user: { id: string; name: string };
  }[];
}

const expenseInclude = {
  paidBy: { select: { id: true, name: true } },
  participants: {
    include: {
      user: { select: { id: true, name: true } },
    },
  },
} as const;

function decimalToNumber(value: { toNumber(): number } | number): number {
  return typeof value === "number" ? value : value.toNumber();
}

/**
 * Divide un monto entre N participantes con 2 decimales;
 * el último participante absorbe centavos residuales.
 */
export function calculateSplitAmounts(
  amount: number,
  participantCount: number
): number[] {
  const perPerson = Math.floor((amount / participantCount) * 100) / 100;
  const splits = Array.from({ length: participantCount }, () => perPerson);
  const sumExceptLast = perPerson * (participantCount - 1);
  splits[participantCount - 1] =
    Math.round((amount - sumExceptLast) * 100) / 100;
  return splits;
}

/**
 * Netea balances y minimiza transacciones con emparejamiento greedy.
 */
export function calculateSettlements(
  expenses: ExpenseForBalance[]
): BalanceSettlement[] {
  const netBalance = new Map<string, number>();
  const userNames = new Map<string, string>();

  for (const expense of expenses) {
    userNames.set(expense.paidBy.id, expense.paidBy.name);

    for (const participant of expense.participants) {
      userNames.set(participant.user.id, participant.user.name);
      const split = participant.splitAmount;

      if (participant.userId !== expense.paidById) {
        netBalance.set(
          participant.userId,
          (netBalance.get(participant.userId) ?? 0) - split
        );
        netBalance.set(
          expense.paidById,
          (netBalance.get(expense.paidById) ?? 0) + split
        );
      }
    }
  }

  const creditors: { id: string; amount: number }[] = [];
  const debtors: { id: string; amount: number }[] = [];

  for (const [id, balance] of netBalance) {
    const rounded = Math.round(balance * 100) / 100;
    if (rounded > 0) {
      creditors.push({ id, amount: rounded });
    } else if (rounded < 0) {
      debtors.push({ id, amount: -rounded });
    }
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements: BalanceSettlement[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    const roundedPay = Math.round(pay * 100) / 100;

    if (roundedPay > 0) {
      settlements.push({
        from: {
          id: debtors[i].id,
          name: userNames.get(debtors[i].id) ?? "",
        },
        to: {
          id: creditors[j].id,
          name: userNames.get(creditors[j].id) ?? "",
        },
        amount: roundedPay,
      });
    }

    debtors[i].amount -= pay;
    creditors[j].amount -= pay;

    if (debtors[i].amount < 0.001) i++;
    if (creditors[j].amount < 0.001) j++;
  }

  return settlements;
}

function mapExpense(expense: {
  id: string;
  groupId: string;
  paidById: string;
  description: string;
  amount: { toNumber(): number };
  date: Date;
  createdAt: Date;
  updatedAt: Date;
  paidBy: { id: string; name: string };
  participants: {
    userId: string;
    splitAmount: { toNumber(): number };
    user: { id: string; name: string };
  }[];
}) {
  return {
    id: expense.id,
    groupId: expense.groupId,
    paidById: expense.paidById,
    description: expense.description,
    amount: decimalToNumber(expense.amount),
    date: expense.date,
    createdAt: expense.createdAt,
    updatedAt: expense.updatedAt,
    paidBy: expense.paidBy,
    participants: expense.participants.map((p) => ({
      userId: p.userId,
      splitAmount: decimalToNumber(p.splitAmount),
      user: p.user,
    })),
  };
}

export class ExpensesService {
  async create(groupId: string, data: CreateExpenseDto) {
    await this.ensureGroupExists(groupId);
    await this.ensureUsersAreMembers(groupId, [
      data.paidById,
      ...data.participantIds,
    ]);

    const uniqueParticipants = [...new Set(data.participantIds)];
    if (uniqueParticipants.length !== data.participantIds.length) {
      throw new AppError(
        422,
        "VALIDATION_ERROR",
        "Los participantes no pueden estar duplicados"
      );
    }

    const splits = calculateSplitAmounts(
      data.amount,
      data.participantIds.length
    );

    const expense = await prisma.$transaction(async (tx) => {
      return tx.expense.create({
        data: {
          groupId,
          paidById: data.paidById,
          description: data.description,
          amount: data.amount,
          date: data.date ?? new Date(),
          participants: {
            create: data.participantIds.map((userId, index) => ({
              userId,
              splitAmount: splits[index],
            })),
          },
        },
        include: expenseInclude,
      });
    });

    return mapExpense(expense);
  }

  async list(groupId: string) {
    await this.ensureGroupExists(groupId);

    const expenses = await prisma.expense.findMany({
      where: { groupId },
      orderBy: { date: "desc" },
      include: expenseInclude,
    });

    return expenses.map(mapExpense);
  }

  async remove(groupId: string, expenseId: string) {
    await this.ensureGroupExists(groupId);

    const expense = await prisma.expense.findUnique({
      where: { id: expenseId },
    });

    if (!expense || expense.groupId !== groupId) {
      throw new AppError(404, "NOT_FOUND", "Gasto no encontrado");
    }

    await prisma.expense.delete({ where: { id: expenseId } });
  }

  async getBalances(groupId: string): Promise<BalanceSettlement[]> {
    await this.ensureGroupExists(groupId);

    const expenses = await prisma.expense.findMany({
      where: { groupId },
      include: expenseInclude,
    });

    const forBalance: ExpenseForBalance[] = expenses.map((expense) => ({
      paidById: expense.paidById,
      paidBy: expense.paidBy,
      participants: expense.participants.map((p) => ({
        userId: p.userId,
        splitAmount: decimalToNumber(p.splitAmount),
        user: p.user,
      })),
    }));

    return calculateSettlements(forBalance);
  }

  private async ensureGroupExists(groupId: string) {
    const group = await prisma.group.findUnique({ where: { id: groupId } });
    if (!group) {
      throw new AppError(404, "NOT_FOUND", "Grupo no encontrado");
    }
  }

  private async ensureUsersAreMembers(groupId: string, userIds: string[]) {
    const uniqueUserIds = [...new Set(userIds)];
    const memberships = await prisma.groupMember.findMany({
      where: {
        groupId,
        userId: { in: uniqueUserIds },
      },
      select: { userId: true },
    });

    if (memberships.length !== uniqueUserIds.length) {
      throw new AppError(
        422,
        "VALIDATION_ERROR",
        "El pagador y todos los participantes deben ser miembros del grupo"
      );
    }
  }
}
