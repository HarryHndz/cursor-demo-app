import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { prismaMock } from "../../test/prisma-mock.js";
import { app } from "../../app.js";

describe("Expenses API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("POST /api/groups/:id/expenses", () => {
    it("crea un gasto y retorna 201", async () => {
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

      const response = await request(app)
        .post("/api/groups/group-1/expenses")
        .send({
          description: "Cena",
          amount: 100,
          paidById: "user-a",
          participantIds: ["user-a", "user-b"],
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.description).toBe("Cena");
    });

    it("retorna 400 con monto inválido", async () => {
      const response = await request(app)
        .post("/api/groups/group-1/expenses")
        .send({
          description: "Cena",
          amount: -10,
          paidById: "user-a",
          participantIds: ["user-a"],
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("retorna 422 si un participante no es miembro", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.groupMember.findMany.mockResolvedValue([{ userId: "user-a" }]);

      const response = await request(app)
        .post("/api/groups/group-1/expenses")
        .send({
          description: "Cena",
          amount: 100,
          paidById: "user-a",
          participantIds: ["user-a", "user-b"],
        });

      expect(response.status).toBe(422);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("GET /api/groups/:id/expenses", () => {
    it("lista gastos y retorna 200", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.expense.findMany.mockResolvedValue([
        {
          id: "exp-1",
          groupId: "group-1",
          paidById: "user-a",
          description: "Cena",
          amount: { toNumber: () => 100 },
          date: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
          paidBy: { id: "user-a", name: "Ana" },
          participants: [],
        },
      ]);

      const response = await request(app).get("/api/groups/group-1/expenses");

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
    });
  });

  describe("DELETE /api/groups/:id/expenses/:expenseId", () => {
    it("elimina un gasto y retorna 204", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.expense.findUnique.mockResolvedValue({
        id: "exp-1",
        groupId: "group-1",
      });

      const response = await request(app).delete(
        "/api/groups/group-1/expenses/exp-1"
      );

      expect(response.status).toBe(204);
    });

    it("retorna 404 si el gasto no existe en el grupo", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.expense.findUnique.mockResolvedValue(null);

      const response = await request(app).delete(
        "/api/groups/group-1/expenses/missing"
      );

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe("NOT_FOUND");
    });
  });

  describe("GET /api/groups/:id/balances", () => {
    it("retorna balances simplificados", async () => {
      prismaMock.group.findUnique.mockResolvedValue({ id: "group-1" });
      prismaMock.expense.findMany.mockResolvedValue([
        {
          paidById: "user-a",
          paidBy: { id: "user-a", name: "Ana" },
          participants: [
            {
              userId: "user-a",
              splitAmount: { toNumber: () => 25 },
              user: { id: "user-a", name: "Ana" },
            },
            {
              userId: "user-b",
              splitAmount: { toNumber: () => 25 },
              user: { id: "user-b", name: "Bob" },
            },
          ],
        },
      ]);

      const response = await request(app).get("/api/groups/group-1/balances");

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([
        {
          from: { id: "user-b", name: "Bob" },
          to: { id: "user-a", name: "Ana" },
          amount: 25,
        },
      ]);
    });
  });
});
