import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-me";

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt
  };
}

export function createAuthService(store) {
  return {
    async register({ name, email, password }) {
      const existing = store.findByEmail(email);
      if (existing) {
        throw httpError(409, "Este e-mail ja esta cadastrado.");
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = store.create({ name, email, passwordHash });
      const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: "2h" });

      return { user: publicUser(user), token };
    },

    async login({ email, password }) {
      const user = store.findByEmail(email);
      if (!user) {
        throw httpError(401, "Credenciais invalidas.");
      }

      const passwordMatches = await bcrypt.compare(password, user.passwordHash);
      if (!passwordMatches) {
        throw httpError(401, "Credenciais invalidas.");
      }

      const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: "2h" });
      return { user: publicUser(user), token };
    }
  };
}
