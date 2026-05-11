const baseUrl = process.env.API_URL ?? "http://localhost:3001";
const total = Number(process.env.TOTAL ?? 500);
const connections = Number(process.env.CONCURRENCY ?? 50);
const email = "stress-login@example.com";
const password = "senhaforte";

async function ensureUser() {
  await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Stress Login", email, password })
  }).catch(() => null);
}

async function postLogin() {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password })
  });

  return response.ok;
}

async function runPool() {
  let next = 0;
  let ok = 0;
  let failed = 0;
  const startedAt = performance.now();

  async function worker() {
    while (next < total) {
      next += 1;
      const success = await postLogin();
      if (success) ok += 1;
      else failed += 1;
    }
  }

  await Promise.all(Array.from({ length: connections }, worker));
  const seconds = (performance.now() - startedAt) / 1000;

  console.table({
    total,
    connections,
    ok,
    failed,
    seconds: seconds.toFixed(2),
    requestsPerSecond: (total / seconds).toFixed(2)
  });
}

await ensureUser();
await runPool();
