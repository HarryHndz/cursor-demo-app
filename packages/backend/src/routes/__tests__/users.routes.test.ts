import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { prismaMock } from "../../test/prisma-mock.js";
import { app } from "../../app.js";

describe("Users API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("POST /api/users", () => {
    it("crea un usuario y retorna 201", async () => {
      const created = {
        id: "user-1",
        name: "Ana",
        email: "ana@test.com",
        avatarUrl: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      prismaMock.user.create.mockResolvedValue(created);

      const response = await request(app)
        .post("/api/users")
        .send({ name: "Ana", email: "ana@test.com" });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe("Ana");
    });

    it("retorna 400 con datos inválidos", async () => {
      const response = await request(app)
        .post("/api/users")
        .send({ name: "" });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(prismaMock.user.create).not.toHaveBeenCalled();
    });
  });

  describe("GET /api/users", () => {
    it("lista usuarios y retorna 200", async () => {
      prismaMock.user.findMany.mockResolvedValue([
        {
          id: "user-1",
          name: "Ana",
          email: null,
          avatarUrl: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          _count: { memberships: 0 },
        },
      ]);

      const response = await request(app).get("/api/users");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
    });
  });

  describe("GET /api/users/:id", () => {
    it("obtiene un usuario por id", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        name: "Ana",
        email: null,
        avatarUrl: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        memberships: [],
      });

      const response = await request(app).get("/api/users/user-1");

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe("user-1");
    });

    it("retorna 404 si el usuario no existe", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      const response = await request(app).get("/api/users/missing");

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe("NOT_FOUND");
    });
  });

  describe("DELETE /api/users/:id", () => {
    it("elimina un usuario y retorna 204", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        _count: { memberships: 0 },
      });
      prismaMock.user.delete.mockResolvedValue({});

      const response = await request(app).delete("/api/users/user-1");

      expect(response.status).toBe(204);
    });

    it("retorna 409 si el usuario tiene membresías", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        _count: { memberships: 1 },
      });

      const response = await request(app).delete("/api/users/user-1");

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe("CONFLICT");
    });
  });
});
