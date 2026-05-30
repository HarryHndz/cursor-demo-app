import { beforeEach, describe, expect, it, vi } from "vitest";
import { prismaMock } from "../../test/prisma-mock.js";
import {
  calculateSettlements,
  calculateSplitAmounts,
  ExpensesService,
} from "../expenses.service.js";
import { AppError } from "../../types/index.js";

describe("calculateSplitAmounts", () => {
  it("divide el monto en partes iguales con 2 decimales", () => {
    expect(calculateSplitAmounts(10, 2)).toEqual([5, 5]);
  });

  it("ajusta el último participante con centavos residuales", () => {
    const splits = calculateSplitAmounts(10, 3);
    expect(splits).toEqual([3.33, 3.33, 3.34]);
    expect(splits.reduce((a, b) => a + b, 0)).toBe(10);
  });
});

describe("calculateSettlements", () => {
  it("calcula deudas simplificadas entre miembros", () => {
    const settlements = calculateSettlements([
      {
        paidById: "user-a",
        paidBy: { id: "user-a", name: "Ana" },
        participants: [
          {
            userId: "user-a",
            splitAmount: 50,
            user: { id: "user-a", name: "Ana" },
          },
          {
            userId: "user-b",
            splitAmount: 50,
            user: { id: "user-b", name: "Bob" },
          },
        ],
      },
    ]);

    expect(settlements).toEqual([
      {
        from: { id: "user-b", name: "Bob" },
        to: { id: "user-a", name: "Ana" },
        amount: 50,
      },
    ]);
  });

  it("netea deudas cruzadas entre varios miembros", () => {
    const settlements = calculateSettlements([
      {
        paidById: "user-a",
        paidBy: { id: "user-a", name: "Ana" },
        participants: [
          {
            userId: "user-a",
            splitAmount: 30,
            user: { id: "user-a", name: "Ana" },
          },
          {
            userId: "user-b",
            splitAmount: 30,
            user: { id: "user-b", name: "Bob" },
          },
        ],
      },
      {
        paidById: "user-b",
        paidBy: { id: "user-b", name: "Bob" },
        participants: [
          {
            userId: "user-a",
            splitAmount: 20,
            user: { id: "user-a", name: "Ana" },
          },
          {
            userId: "user-b",
            splitAmount: 20,
            user: { id: "user-b", name: "Bob" },
          },
        ],
      },
    ]);

    expect(settlements).toEqual([
      {
        from: { id: "user-b", name: "Bob" },
        to: { id: "user-a", name: "Ana" },
        amount: 10,
      },
    ]);
  });
});

describe("ExpensesService", () => {
  const service = new ExpensesService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("create", () => {
    it("crea un gasto con participantes en transacción", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.groupMember.findMany.mockResolvedValue([
        { userId: "user-a" },
        { userId: "user-b" },
      ]);

      const created = {
        id: "exp-1",
        groupId: "group-1",
        paidById: "user-a",
        description: "Cena",
        amount: { toNumber: () => 100 },
        date: new Date("2026-05-01"),
        createdAt: new Date(),
        updatedAt: new Date(),
        paidBy: { id: "user-a", name: "Ana" },
        participants: [
          {
            userId: "user-a",
            splitAmount: { toNumber: () => 50 },
            user: { id: "user-a", name: "Ana" },
          },
          {
            userId: "user-b",
            splitAmount: { toNumber: () => 50 },
            user: { id: "user-b", name: "Bob" },
          },
        ],
      };

      prismaMock.$transaction.mockImplementation(async (callback) =>
        callback({
          expense: { create: vi.fn().mockResolvedValue(created) },
        })
      );

      const result = await service.create("group-1", {
        description: "Cena",
        amount: 100,
        paidById: "user-a",
        participantIds: ["user-a", "user-b"],
      });

      expect(result.amount).toBe(100);
      expect(result.participants).toHaveLength(2);
    });

    it("lanza AppError 422 si un participante no es miembro", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.groupMember.findMany.mockResolvedValue([{ userId: "user-a" }]);

      await expect(
        service.create("group-1", {
          description: "Cena",
          amount: 100,
          paidById: "user-a",
          participantIds: ["user-a", "user-b"],
        })
      ).rejects.toMatchObject({
        statusCode: 422,
        code: "VALIDATION_ERROR",
      });
    });

    it("lanza AppError 404 si el grupo no existe", async () => {
      prismaMock.group.findUnique.mockResolvedValue(null);

      await expect(
        service.create("missing", {
          description: "Cena",
          amount: 100,
          paidById: "user-a",
          participantIds: ["user-a"],
        })
      ).rejects.toBeInstanceOf(AppError);
    });
  });

  describe("list", () => {
    it("retorna gastos ordenados con participantes", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.expense.findMany.mockResolvedValue([
        {
          id: "exp-1",
          groupId: "group-1",
          paidById: "user-a",
          description: "Cena",
          amount: { toNumber: () => 100 },
          date: new Date("2026-05-02"),
          createdAt: new Date(),
          updatedAt: new Date(),
          paidBy: { id: "user-a", name: "Ana" },
          participants: [
            {
              userId: "user-a",
              splitAmount: { toNumber: () => 100 },
              user: { id: "user-a", name: "Ana" },
            },
          ],
        },
      ]);

      const result = await service.list("group-1");

      expect(result[0].paidBy.name).toBe("Ana");
      expect(result[0].participants[0].splitAmount).toBe(100);
      expect(prismaMock.expense.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { groupId: "group-1" },
          orderBy: { date: "desc" },
        })
      );
    });
  });

  describe("remove", () => {
    it("elimina un gasto del grupo", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.expense.findUnique.mockResolvedValue({
        id: "exp-1",
        groupId: "group-1",
      });

      await service.remove("group-1", "exp-1");

      expect(prismaMock.expense.delete).toHaveBeenCalledWith({
        where: { id: "exp-1" },
      });
    });

    it("lanza AppError 404 si el gasto no pertenece al grupo", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.expense.findUnique.mockResolvedValue({
        id: "exp-1",
        groupId: "other-group",
      });

      await expect(service.remove("group-1", "exp-1")).rejects.toMatchObject({
        statusCode: 404,
        code: "NOT_FOUND",
      });
    });
  });

  describe("getBalances", () => {
    it("retorna liquidaciones simplificadas", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.expense.findMany.mockResolvedValue([
        {
          paidById: "user-a",
          paidBy: { id: "user-a", name: "Ana" },
          participants: [
            {
              userId: "user-a",
              splitAmount: { toNumber: () => 40 },
              user: { id: "user-a", name: "Ana" },
            },
            {
              userId: "user-b",
              splitAmount: { toNumber: () => 40 },
              user: { id: "user-b", name: "Bob" },
            },
          ],
        },
      ]);

      const result = await service.getBalances("group-1");

      expect(result).toEqual([
        {
          from: { id: "user-b", name: "Bob" },
          to: { id: "user-a", name: "Ana" },
          amount: 40,
        },
      ]);
    });
  });
});
