import { prisma } from "@splitapp/database";
import { Prisma } from "@splitapp/database";
import { AppError } from "../types/index.js";
import type { CreateUserDto } from "../schemas/users.schema.js";

function isUniqueConstraintError(
  error: unknown
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export class UsersService {
  async create(data: CreateUserDto) {
    try {
      return await prisma.user.create({
        data: {
          name: data.name,
          email: data.email ?? null,
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new AppError(409, "CONFLICT", "Ya existe un usuario con ese email");
      }
      throw error;
    }
  }

  async list() {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { memberships: true },
        },
      },
    });

    return users.map(({ _count, ...user }) => ({
      ...user,
      membershipCount: _count.memberships,
    }));
  }

  async getById(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        memberships: {
          include: {
            group: {
              select: {
                id: true,
                name: true,
                description: true,
                currency: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new AppError(404, "NOT_FOUND", "Usuario no encontrado");
    }

    const { memberships, ...rest } = user;
    return {
      ...rest,
      groups: memberships.map((m) => ({
        ...m.group,
        joinedAt: m.joinedAt,
        membershipId: m.id,
      })),
    };
  }

  async delete(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        _count: { select: { memberships: true } },
      },
    });

    if (!user) {
      throw new AppError(404, "NOT_FOUND", "Usuario no encontrado");
    }

    if (user._count.memberships > 0) {
      throw new AppError(
        409,
        "CONFLICT",
        "No se puede eliminar un usuario que pertenece a uno o más grupos"
      );
    }

    await prisma.user.delete({ where: { id } });
  }
}
