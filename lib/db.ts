import { PrismaClient } from "@prisma/client";

// reuse one connection while the dev server reloads
const globalForDb = globalThis as unknown as { db?: PrismaClient };

export const db = globalForDb.db ?? new PrismaClient();
globalForDb.db = db;
