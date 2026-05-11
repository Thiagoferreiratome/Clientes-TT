import crypto from "node:crypto";

export function createUserStore() {
  const usersByEmail = new Map();

  return {
    create({ name, email, passwordHash }) {
      const normalizedEmail = email.toLowerCase();
      const user = {
        id: crypto.randomUUID(),
        name,
        email: normalizedEmail,
        passwordHash,
        createdAt: new Date().toISOString()
      };

      usersByEmail.set(normalizedEmail, user);
      return user;
    },

    findByEmail(email) {
      return usersByEmail.get(email.toLowerCase()) ?? null;
    },

    count() {
      return usersByEmail.size;
    },

    clear() {
      usersByEmail.clear();
    }
  };
}
