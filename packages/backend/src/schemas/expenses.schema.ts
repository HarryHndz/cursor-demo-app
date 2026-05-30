import { z } from "zod";

const groupIdParam = z.object({
  id: z.string().min(1, "El id del grupo es obligatorio"),
});

export const createExpenseSchema = z.object({
  params: groupIdParam,
  body: z.object({
    description: z
      .string()
      .min(1, "La descripción es obligatoria")
      .max(200, "La descripción no puede exceder 200 caracteres"),
    amount: z.number().positive("El monto debe ser mayor a cero"),
    paidById: z.string().min(1, "El paidById es obligatorio"),
    participantIds: z
      .array(z.string().min(1))
      .min(1, "Debe haber al menos un participante"),
    date: z.coerce.date().optional(),
  }),
});

export const listExpensesSchema = z.object({
  params: groupIdParam,
});

export const deleteExpenseSchema = z.object({
  params: z.object({
    id: z.string().min(1, "El id del grupo es obligatorio"),
    expenseId: z.string().min(1, "El id del gasto es obligatorio"),
  }),
});

export const groupBalancesSchema = z.object({
  params: groupIdParam,
});

export type CreateExpenseDto = z.infer<typeof createExpenseSchema>["body"];
