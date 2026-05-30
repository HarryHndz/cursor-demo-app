import { z } from "zod";

const optionalEmail = z
  .union([z.string().email("El email no es válido"), z.literal("")])
  .optional()
  .transform((v) => (v === "" || v === undefined ? undefined : v));

export const createUserSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(1, "El nombre es obligatorio")
      .max(100, "El nombre no puede exceder 100 caracteres"),
    email: optionalEmail,
  }),
});

export const userIdParamSchema = z.object({
  params: z.object({
    id: z.string().min(1, "El id del usuario es obligatorio"),
  }),
});

export type CreateUserDto = z.infer<typeof createUserSchema>["body"];
