import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { z } from "zod";
import { createAuthService } from "./authService.js";
import { createUserStore } from "./userStore.js";
import { createTransactionStore } from "./transactionStore.js";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nome deve ter pelo menos 2 caracteres."),
  email: z.string().trim().email("E-mail invalido.").toLowerCase(),
  password: z.string().min(8, "Senha deve ter pelo menos 8 caracteres.")
});

const loginSchema = z.object({
  email: z.string().trim().email("E-mail invalido.").toLowerCase(),
  password: z.string().min(1, "Senha obrigatoria.")
});

const pixTransferSchema = z.object({
  from: z.string().trim().min(3, "Conta de origem obrigatoria."),
  to: z.string().trim().min(3, "Conta de destino obrigatoria."),
  amountCents: z.number().int().positive("Valor deve ser positivo."),
  idempotencyKey: z.string().trim().min(8, "Chave de idempotencia obrigatoria."),
  description: z.string().trim().max(120).optional().default("")
});

export function createApp({
  store = createUserStore(),
  auth = createAuthService(store),
  transactionStore = createTransactionStore()
} = {}) {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173" }));
  app.use(express.json({ limit: "32kb" }));
  app.use(morgan("dev"));

  app.get("/health", (_req, res) => {
    const memory = process.memoryUsage();

    res.json({
      ok: true,
      users: store.count(),
      transfers: transactionStore.summary().count,
      memory: {
        rssMb: Number((memory.rss / 1024 / 1024).toFixed(2)),
        heapUsedMb: Number((memory.heapUsed / 1024 / 1024).toFixed(2))
      }
    });
  });

  app.post("/api/auth/register", async (req, res, next) => {
    try {
      const payload = registerSchema.parse(req.body);
      const result = await auth.register(payload);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/auth/login", async (req, res, next) => {
    try {
      const payload = loginSchema.parse(req.body);
      const result = await auth.login(payload);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/auth/recover", (req, res) => {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    res.json({
      ok: true,
      message: email
        ? "Se esse e-mail existir, enviaremos instrucoes de recuperacao."
        : "Informe um e-mail para recuperar a senha."
    });
  });

  app.post("/api/pix/transfers", (req, res, next) => {
    try {
      const payload = pixTransferSchema.parse(req.body);
      const result = transactionStore.create(payload);
      res.status(result.duplicated ? 200 : 201).json(result);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/pix/summary", (_req, res) => {
    res.json(transactionStore.summary());
  });

  app.use((error, _req, res, _next) => {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.issues[0]?.message ?? "Dados invalidos." });
    }

    const status = error.statusCode ?? 500;
    const message = status === 500 ? "Erro interno." : error.message;
    return res.status(status).json({ error: message });
  });

  return app;
}
