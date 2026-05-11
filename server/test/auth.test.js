import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createUserStore } from "../src/userStore.js";

function makeApp() {
  const store = createUserStore();
  return { app: createApp({ store }), store };
}

describe("auth API", () => {
  it("registers a new user and hides the password hash", async () => {
    const { app, store } = makeApp();

    const response = await request(app)
      .post("/api/auth/register")
      .send({ name: "Ana Lima", email: "ana@example.com", password: "senhaforte" })
      .expect(201);

    expect(response.body.user.email).toBe("ana@example.com");
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.token).toEqual(expect.any(String));
    expect(store.count()).toBe(1);
  });

  it("rejects duplicate registrations", async () => {
    const { app } = makeApp();
    const payload = { name: "Ana Lima", email: "ana@example.com", password: "senhaforte" };

    await request(app).post("/api/auth/register").send(payload).expect(201);
    const response = await request(app).post("/api/auth/register").send(payload).expect(409);

    expect(response.body.error).toBe("Este e-mail ja esta cadastrado.");
  });

  it("logs in with valid credentials", async () => {
    const { app } = makeApp();

    await request(app)
      .post("/api/auth/register")
      .send({ name: "Bia Reis", email: "bia@example.com", password: "senhaforte" });

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "bia@example.com", password: "senhaforte" })
      .expect(200);

    expect(response.body.user.name).toBe("Bia Reis");
    expect(response.body.token).toEqual(expect.any(String));
  });

  it("rejects invalid login", async () => {
    const { app } = makeApp();

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "nada@example.com", password: "errada" })
      .expect(401);

    expect(response.body.error).toBe("Credenciais invalidas.");
  });
});
