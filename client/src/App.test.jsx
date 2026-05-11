import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.jsx";

beforeEach(() => {
  global.fetch = vi.fn();
});

describe("App", () => {
  it("shows login by default", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Entrar" })).toBeInTheDocument();
  });

  it("registers a user through the UI", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          user: { id: "user-1", name: "Ana Lima", email: "ana@example.com" },
          token: "token"
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ count: 0, totalAmountCents: 0, uniqueIdempotencyKeys: 0 })
      });

    render(<App />);
    await user.click(screen.getByRole("button", { name: "Registro" }));
    await user.type(screen.getByLabelText("Nome"), "Ana Lima");
    await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
    await user.type(screen.getByLabelText("Senha"), "senhaforte");
    await user.click(screen.getByRole("button", { name: /criar conta/i }));

    expect(await screen.findByRole("heading", { name: "Painel de transacoes" })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith("http://localhost:3001/api/auth/register", expect.any(Object));
  });

  it("opens the Pix dashboard after login", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          user: { id: "user-2", name: "Bia Reis", email: "bia@example.com" },
          token: "token"
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ count: 3, totalAmountCents: 4500, uniqueIdempotencyKeys: 3 })
      });

    render(<App />);
    await user.type(screen.getByLabelText("E-mail"), "bia@example.com");
    await user.type(screen.getByLabelText("Senha"), "senhaforte");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("heading", { name: "Painel de transacoes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar Pix" })).toBeInTheDocument();
  });

  it("opens password recovery from login", async () => {
    const user = userEvent.setup();

    render(<App />);
    await user.click(screen.getByRole("button", { name: "Esqueci minha senha" }));

    expect(screen.getByRole("heading", { name: "Recuperar senha" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Senha")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voltar para login" })).toBeInTheDocument();
  });
});
