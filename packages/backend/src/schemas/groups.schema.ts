import { z } from "zod";

const optionalEmail = z
  .union([z.string().email("El email no es válido"), z.literal("")])
  .optional()
  .transform((v) => (v === "" || v === undefined ? undefined : v));

export const createGroupSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(1, "El nombre es obligatorio")
      .max(100, "El nombre no puede exceder 100 caracteres"),
    description: z
      .string()
      .max(500, "La descripción no puede exceder 500 caracteres")
      .optional(),
    currency: z
      .string()
      .length(3, "La moneda debe ser un código ISO de 3 letras")
      .default("MXN"),
  }),
});

export const groupIdParamSchema = z.object({
  params: z.object({
    id: z.string().min(1, "El id del grupo es obligatorio"),
  }),
});

export const addMemberSchema = z.object({
  params: z.object({
    id: z.string().min(1, "El id del grupo es obligatorio"),
  }),
  body: z.object({
    userId: z.string().min(1, "El userId es obligatorio"),
  }),
});

export const removeMemberSchema = z.object({
  params: z.object({
    id: z.string().min(1, "El id del grupo es obligatorio"),
    userId: z.string().min(1, "El userId es obligatorio"),
  }),
});

export const addMemberWithUserSchema = z.object({
  params: z.object({
    id: z.string().min(1, "El id del grupo es obligatorio"),
  }),
  body: z.object({
    name: z
      .string()
      .min(1, "El nombre es obligatorio")
      .max(100, "El nombre no puede exceder 100 caracteres"),
    email: optionalEmail,
  }),
});

export type CreateGroupDto = z.infer<typeof createGroupSchema>["body"];
export type AddMemberDto = z.infer<typeof addMemberSchema>["body"];
export type AddMemberWithUserDto = z.infer<
  typeof addMemberWithUserSchema
>["body"];
