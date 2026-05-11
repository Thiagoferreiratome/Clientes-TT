import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createTransactionStore } from "../src/transactionStore.js";

function makeApp() {
  const transactionStore = createTransactionStore();
  return { app: createApp({ transactionStore }), transactionStore };
}

describe("pix transfer API", () => {
  it("records a transfer", async () => {
    const { app } = makeApp();

    const response = await request(app)
      .post("/api/pix/transfers")
      .send({
        from: "conta-a",
        to: "conta-b",
        amountCents: 1099,
        idempotencyKey: "pix-test-001",
        description: "Teste Pix"
      })
      .expect(201);

    expect(response.body.duplicated).toBe(false);
    expect(response.body.transfer.status).toBe("settled");
    expect(response.body.transfer.amountCents).toBe(1099);
  });

  it("does not duplicate transfers with the same idempotency key", async () => {
    const { app } = makeApp();
    const payload = {
      from: "conta-a",
      to: "conta-b",
      amountCents: 2500,
      idempotencyKey: "pix-duplicate-001"
    };

    const first = await request(app).post("/api/pix/transfers").send(payload).expect(201);
    const second = await request(app).post("/api/pix/transfers").send(payload).expect(200);
    const summary = await request(app).get("/api/pix/summary").expect(200);

    expect(second.body.duplicated).toBe(true);
    expect(second.body.transfer.id).toBe(first.body.transfer.id);
    expect(summary.body.count).toBe(1);
    expect(summary.body.uniqueIdempotencyKeys).toBe(1);
    expect(summary.body.totalAmountCents).toBe(2500);
  });
});
