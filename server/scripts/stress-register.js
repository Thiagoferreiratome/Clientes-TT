const baseUrl = process.env.API_URL ?? "http://localhost:3001";
const total = Number(process.env.TOTAL ?? 500);
const connections = Number(process.env.CONCURRENCY ?? 50);

async function postRegister(index) {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: `Stress User ${index}`,
      email: `stress-${Date.now()}-${index}-${Math.random().toString(16).slice(2)}@example.com`,
      password: "senhaforte"
    })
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
      const index = next;
      next += 1;
      const success = await postRegister(index);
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

await runPool();
