import crypto from "node:crypto";

export function createTransactionStore() {
  const transfersByIdempotencyKey = new Map();
  const transfers = [];

  return {
    create({ from, to, amountCents, idempotencyKey, description }) {
      const existing = transfersByIdempotencyKey.get(idempotencyKey);
      if (existing) {
        return { transfer: existing, duplicated: true };
      }

      const transfer = {
        id: crypto.randomUUID(),
        from,
        to,
        amountCents,
        idempotencyKey,
        description,
        status: "settled",
        createdAt: new Date().toISOString()
      };

      transfers.push(transfer);
      transfersByIdempotencyKey.set(idempotencyKey, transfer);
      return { transfer, duplicated: false };
    },

    summary() {
      const totalAmountCents = transfers.reduce((sum, transfer) => sum + transfer.amountCents, 0);

      return {
        count: transfers.length,
        uniqueIdempotencyKeys: transfersByIdempotencyKey.size,
        totalAmountCents
      };
    },

    clear() {
      transfers.length = 0;
      transfersByIdempotencyKey.clear();
    }
  };
}
