import { prisma } from "@splitapp/database";
import { Prisma } from "@splitapp/database";
import { AppError } from "../types/index.js";
import type {
  AddMemberDto,
  AddMemberWithUserDto,
  CreateGroupDto,
} from "../schemas/groups.schema.js";

function isUniqueConstraintError(
  error: unknown
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export class GroupsService {
  async create(data: CreateGroupDto) {
    return prisma.group.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        currency: data.currency ?? "MXN",
      },
    });
  }

  async list() {
    const groups = await prisma.group.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { members: true } },
      },
    });

    return groups.map(({ _count, ...group }) => ({
      ...group,
      memberCount: _count.members,
    }));
  }

  async getById(id: string) {
    const group = await prisma.group.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: { joinedAt: "asc" },
        },
      },
    });

    if (!group) {
      throw new AppError(404, "NOT_FOUND", "Grupo no encontrado");
    }

    const { members, ...rest } = group;
    return {
      ...rest,
      members: members.map((m) => ({
        id: m.id,
        joinedAt: m.joinedAt,
        user: m.user,
      })),
    };
  }

  async addMember(groupId: string, data: AddMemberDto) {
    await this.ensureGroupExists(groupId);
    await this.ensureUserExists(data.userId);

    const existing = await prisma.groupMember.findUnique({
      where: {
        userId_groupId: { userId: data.userId, groupId },
      },
    });

    if (existing) {
      throw new AppError(
        409,
        "CONFLICT",
        "El usuario ya es miembro de este grupo"
      );
    }

    return prisma.groupMember.create({
      data: {
        userId: data.userId,
        groupId,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });
  }

  async removeMember(groupId: string, userId: string) {
    await this.ensureGroupExists(groupId);

    const membership = await prisma.groupMember.findUnique({
      where: {
        userId_groupId: { userId, groupId },
      },
    });

    if (!membership) {
      throw new AppError(
        404,
        "NOT_FOUND",
        "El usuario no es miembro de este grupo"
      );
    }

    await prisma.groupMember.delete({
      where: { id: membership.id },
    });
  }

  async addMemberWithUser(groupId: string, data: AddMemberWithUserDto) {
    await this.ensureGroupExists(groupId);

    try {
      return await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: data.name,
            email: data.email ?? null,
          },
        });

        const membership = await tx.groupMember.create({
          data: {
            userId: user.id,
            groupId,
          },
          include: {
            user: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
        });

        return { user, membership };
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new AppError(409, "CONFLICT", "Ya existe un usuario con ese email");
      }
      throw error;
    }
  }

  private async ensureGroupExists(groupId: string) {
    const group = await prisma.group.findUnique({ where: { id: groupId } });
    if (!group) {
      throw new AppError(404, "NOT_FOUND", "Grupo no encontrado");
    }
  }

  private async ensureUserExists(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError(404, "NOT_FOUND", "Usuario no encontrado");
    }
  }
}
