import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { prismaMock } from "../../test/prisma-mock.js";
import { app } from "../../app.js";

describe("Groups API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("POST /api/groups", () => {
    it("crea un grupo y retorna 201", async () => {
      const created = {
        id: "group-1",
        name: "Viaje",
        description: "Fin de semana",
        currency: "MXN",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      prismaMock.group.create.mockResolvedValue(created);

      const response = await request(app)
        .post("/api/groups")
        .send({
          name: "Viaje",
          description: "Fin de semana",
          currency: "MXN",
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe("Viaje");
    });

    it("retorna 400 con nombre vacío", async () => {
      const response = await request(app)
        .post("/api/groups")
        .send({ name: "" });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("GET /api/groups", () => {
    it("lista grupos y retorna 200", async () => {
      prismaMock.group.findMany.mockResolvedValue([
        {
          id: "group-1",
          name: "Viaje",
          description: null,
          currency: "MXN",
          createdAt: new Date(),
          updatedAt: new Date(),
          _count: { members: 2 },
        },
      ]);

      const response = await request(app).get("/api/groups");

      expect(response.status).toBe(200);
      expect(response.body.data[0].memberCount).toBe(2);
    });
  });

  describe("GET /api/groups/:id", () => {
    it("obtiene un grupo con miembros", async () => {
      prismaMock.group.findUnique.mockResolvedValue({
        id: "group-1",
        name: "Viaje",
        description: null,
        currency: "MXN",
        createdAt: new Date(),
        updatedAt: new Date(),
        members: [],
      });

      const response = await request(app).get("/api/groups/group-1");

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe("group-1");
    });

    it("retorna 404 si el grupo no existe", async () => {
      prismaMock.group.findUnique.mockResolvedValue(null);

      const response = await request(app).get("/api/groups/missing");

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe("NOT_FOUND");
    });
  });

  describe("POST /api/groups/:id/members", () => {
    it("agrega un miembro existente y retorna 201", async () => {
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

      const response = await request(app)
        .post("/api/groups/group-1/members")
        .send({ userId: "user-1" });

      expect(response.status).toBe(201);
      expect(response.body.data.userId).toBe("user-1");
    });

    it("retorna 409 si el usuario ya es miembro", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.user.findUnique.mockResolvedValue({ id: "user-1" });
      prismaMock.groupMember.findUnique.mockResolvedValue({ id: "mem-1" });

      const response = await request(app)
        .post("/api/groups/group-1/members")
        .send({ userId: "user-1" });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe("CONFLICT");
    });
  });

  describe("DELETE /api/groups/:id/members/:userId", () => {
    it("elimina un miembro y retorna 204", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.groupMember.findUnique.mockResolvedValue({ id: "mem-1" });

      const response = await request(app).delete(
        "/api/groups/group-1/members/user-1"
      );

      expect(response.status).toBe(204);
    });
  });

  describe("POST /api/groups/:id/members/with-user", () => {
    it("crea usuario y lo agrega al grupo", async () => {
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

      const response = await request(app)
        .post("/api/groups/group-1/members/with-user")
        .send({ name: "Luis", email: "luis@test.com" });

      expect(response.status).toBe(201);
      expect(response.body.data.user.name).toBe("Luis");
      expect(response.body.data.membership.userId).toBe("user-new");
    });
  });
});
