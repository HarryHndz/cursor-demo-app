import { vi } from "vitest";

export class PrismaClientKnownRequestError extends Error {
  readonly code: string;
  readonly clientVersion = "test";

  constructor(message: string, meta: { code: string }) {
    super(message);
    this.name = "PrismaClientKnownRequestError";
    this.code = meta.code;
  }
}

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    user: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    group: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    groupMember: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    expense: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    expenseParticipant: {
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

export { prismaMock };

vi.mock("@splitapp/database", () => ({
  prisma: prismaMock,
  Prisma: {
    PrismaClientKnownRequestError,
  },
}));
