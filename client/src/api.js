const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

async function request(path, body) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Nao foi possivel concluir a acao.");
  }

  return data;
}

async function get(path) {
  const response = await fetch(`${API_URL}${path}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error ?? "Nao foi possivel carregar os dados.");
  }

  return data;
}

export const api = {
  login: (payload) => request("/api/auth/login", payload),
  register: (payload) => request("/api/auth/register", payload),
  recover: (payload) => request("/api/auth/recover", payload),
  pixSummary: () => get("/api/pix/summary"),
  pixTransfer: (payload) => request("/api/pix/transfers", payload)
};
