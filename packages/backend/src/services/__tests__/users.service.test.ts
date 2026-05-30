import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  PrismaClientKnownRequestError,
  prismaMock,
} from "../../test/prisma-mock.js";
import { UsersService } from "../users.service.js";
import { AppError } from "../../types/index.js";

describe("UsersService", () => {
  const service = new UsersService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("create", () => {
    it("crea un usuario correctamente con datos válidos", async () => {
      const created = {
        id: "user-1",
        name: "Ana",
        email: "ana@test.com",
        avatarUrl: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      prismaMock.user.create.mockResolvedValue(created);

      const result = await service.create({
        name: "Ana",
        email: "ana@test.com",
      });

      expect(result).toEqual(created);
      expect(prismaMock.user.create).toHaveBeenCalledWith({
        data: { name: "Ana", email: "ana@test.com" },
      });
    });

    it("lanza AppError 409 si el email ya existe", async () => {
      prismaMock.user.create.mockRejectedValue(
        new PrismaClientKnownRequestError("Unique constraint", { code: "P2002" })
      );

      await expect(
        service.create({ name: "Ana", email: "ana@test.com" })
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "CONFLICT",
      });
    });
  });

  describe("list", () => {
    it("retorna usuarios con membershipCount", async () => {
      prismaMock.user.findMany.mockResolvedValue([
        {
          id: "user-1",
          name: "Ana",
          email: null,
          avatarUrl: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          _count: { memberships: 2 },
        },
      ]);

      const result = await service.list();

      expect(result).toEqual([
        expect.objectContaining({
          id: "user-1",
          membershipCount: 2,
        }),
      ]);
      expect(result[0]).not.toHaveProperty("_count");
    });
  });

  describe("getById", () => {
    it("retorna usuario con sus grupos", async () => {
      const joinedAt = new Date("2026-01-01");
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        name: "Ana",
        email: null,
        avatarUrl: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        memberships: [
          {
            id: "mem-1",
            joinedAt,
            group: {
              id: "group-1",
              name: "Viaje",
              description: null,
              currency: "MXN",
            },
          },
        ],
      });

      const result = await service.getById("user-1");

      expect(result.groups).toEqual([
        {
          id: "group-1",
          name: "Viaje",
          description: null,
          currency: "MXN",
          joinedAt,
          membershipId: "mem-1",
        },
      ]);
    });

    it("lanza AppError 404 si el usuario no existe", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(service.getById("missing")).rejects.toBeInstanceOf(AppError);
      await expect(service.getById("missing")).rejects.toMatchObject({
        statusCode: 404,
        code: "NOT_FOUND",
      });
    });
  });

  describe("delete", () => {
    it("elimina un usuario sin membresías", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        _count: { memberships: 0 },
      });
      prismaMock.user.delete.mockResolvedValue({});

      await service.delete("user-1");

      expect(prismaMock.user.delete).toHaveBeenCalledWith({
        where: { id: "user-1" },
      });
    });

    it("lanza AppError 409 si el usuario tiene membresías", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        _count: { memberships: 1 },
      });

      await expect(service.delete("user-1")).rejects.toMatchObject({
        statusCode: 409,
        code: "CONFLICT",
      });
      expect(prismaMock.user.delete).not.toHaveBeenCalled();
    });

    it("lanza AppError 404 si el usuario no existe", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(service.delete("missing")).rejects.toMatchObject({
        statusCode: 404,
        code: "NOT_FOUND",
      });
    });
  });
});
