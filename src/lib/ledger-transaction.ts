import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function isDatabaseError(error: unknown, ...codes: string[]) {
  return error instanceof Prisma.PrismaClientKnownRequestError && codes.includes(error.code);
}

export async function runLedgerTransaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await prisma.$transaction(work, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (attempt === 3 || !isDatabaseError(error, "P2034")) throw error;
      await new Promise((resolve) => setTimeout(resolve, 25 * attempt));
    }
  }
}
