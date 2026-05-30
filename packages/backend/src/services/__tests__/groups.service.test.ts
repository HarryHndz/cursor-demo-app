import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  PrismaClientKnownRequestError,
  prismaMock,
} from "../../test/prisma-mock.js";
import { GroupsService } from "../groups.service.js";
import { AppError } from "../../types/index.js";

describe("GroupsService", () => {
  const service = new GroupsService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("create", () => {
    it("crea un grupo con moneda por defecto MXN", async () => {
      const created = {
        id: "group-1",
        name: "Viaje",
        description: null,
        currency: "MXN",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      prismaMock.group.create.mockResolvedValue(created);

      const result = await service.create({ name: "Viaje", currency: "MXN" });

      expect(result).toEqual(created);
      expect(prismaMock.group.create).toHaveBeenCalledWith({
        data: {
          name: "Viaje",
          description: null,
          currency: "MXN",
        },
      });
    });
  });

  describe("list", () => {
    it("retorna grupos con memberCount", async () => {
      prismaMock.group.findMany.mockResolvedValue([
        {
          id: "group-1",
          name: "Viaje",
          description: null,
          currency: "MXN",
          createdAt: new Date(),
          updatedAt: new Date(),
          _count: { members: 3 },
        },
      ]);

      const result = await service.list();

      expect(result[0]).toMatchObject({
        id: "group-1",
        memberCount: 3,
      });
    });
  });

  describe("getById", () => {
    it("retorna grupo con miembros", async () => {
      prismaMock.group.findUnique.mockResolvedValue({
        id: "group-1",
        name: "Viaje",
        description: null,
        currency: "MXN",
        createdAt: new Date(),
        updatedAt: new Date(),
        members: [
          {
            id: "mem-1",
            joinedAt: new Date(),
            user: {
              id: "user-1",
              name: "Ana",
              email: null,
              avatarUrl: null,
            },
          },
        ],
      });

      const result = await service.getById("group-1");

      expect(result.members).toHaveLength(1);
      expect(result.members[0].user.name).toBe("Ana");
    });

    it("lanza AppError 404 si el grupo no existe", async () => {
      prismaMock.group.findUnique.mockResolvedValue(null);

      await expect(service.getById("missing")).rejects.toMatchObject({
        statusCode: 404,
        code: "NOT_FOUND",
      });
    });
  });

  describe("addMember", () => {
    it("agrega un miembro existente al grupo", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.user.findUnique.mockResolvedValue({ id: "user-1" });
      prismaMock.groupMember.findUnique.mockResolvedValue(null);
      prismaMock.groupMember.create.mockResolvedValue({
        id: "mem-1",
        userId: "user-1",
        groupId: "group-1",
        joinedAt: new Date(),
        user: { id: "user-1", name: "Ana", email: null, avatarUrl: null },
      });

      const result = await service.addMember("group-1", { userId: "user-1" });

      expect(result.userId).toBe("user-1");
    });

    it("lanza AppError 409 si el usuario ya es miembro", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.user.findUnique.mockResolvedValue({ id: "user-1" });
      prismaMock.groupMember.findUnique.mockResolvedValue({ id: "mem-1" });

      await expect(
        service.addMember("group-1", { userId: "user-1" })
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "CONFLICT",
      });
    });
  });

  describe("removeMember", () => {
    it("elimina la membresía del grupo", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.groupMember.findUnique.mockResolvedValue({ id: "mem-1" });

      await service.removeMember("group-1", "user-1");

      expect(prismaMock.groupMember.delete).toHaveBeenCalledWith({
        where: { id: "mem-1" },
      });
    });

    it("lanza AppError 404 si el usuario no es miembro", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.groupMember.findUnique.mockResolvedValue(null);

      await expect(
        service.removeMember("group-1", "user-1")
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "NOT_FOUND",
      });
    });
  });

  describe("addMemberWithUser", () => {
    it("crea usuario y lo agrega al grupo en transacción", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      const user = {
        id: "user-new",
        name: "Luis",
        email: "luis@test.com",
        avatarUrl: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const membership = {
        id: "mem-new",
        userId: "user-new",
        groupId: "group-1",
        joinedAt: new Date(),
        user: {
          id: "user-new",
          name: "Luis",
          email: "luis@test.com",
          avatarUrl: null,
        },
      };

      prismaMock.$transaction.mockImplementation(async (callback) =>
        callback({
          user: { create: vi.fn().mockResolvedValue(user) },
          groupMember: { create: vi.fn().mockResolvedValue(membership) },
        })
      );

      const result = await service.addMemberWithUser("group-1", {
        name: "Luis",
        email: "luis@test.com",
      });

      expect(result.user).toEqual(user);
      expect(result.membership).toEqual(membership);
    });

    it("lanza AppError 409 si el email ya existe", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.$transaction.mockRejectedValue(
        new PrismaClientKnownRequestError("Unique constraint", { code: "P2002" })
      );

      await expect(
        service.addMemberWithUser("group-1", {
          name: "Luis",
          email: "luis@test.com",
        })
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "CONFLICT",
      });
    });
  });
});
