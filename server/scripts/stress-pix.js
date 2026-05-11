const baseUrl = process.env.API_URL ?? "http://localhost:3001";
const total = Number(process.env.TOTAL ?? 10000);
const connections = Number(process.env.CONCURRENCY ?? 500);
const amountCents = Number(process.env.AMOUNT_CENTS ?? 100);
const batchId = process.env.BATCH_ID ?? `pix-${Date.now()}`;

const latencies = [];

async function getJson(path) {
  const response = await fetch(`${baseUrl}${path}`);
  return response.json();
}

async function postTransfer(index) {
  const startedAt = performance.now();
  const response = await fetch(`${baseUrl}/api/pix/transfers`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      from: `conta-${index % 100}`,
      to: `conta-${(index + 1) % 100}`,
      amountCents,
      idempotencyKey: `${batchId}-${index}`,
      description: "Carga Pix simulada"
    })
  });

  latencies.push(performance.now() - startedAt);
  return response.ok;
}

function percentile(values, position) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((position / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

async function runPool() {
  const before = await getJson("/api/pix/summary");
  const healthBefore = await getJson("/health");

  let next = 0;
  let ok = 0;
  let failed = 0;
  const startedAt = performance.now();

  async function worker() {
    while (next < total) {
      const index = next;
      next += 1;
      const success = await postTransfer(index);
      if (success) ok += 1;
      else failed += 1;
    }
  }

  await Promise.all(Array.from({ length: connections }, worker));

  const seconds = (performance.now() - startedAt) / 1000;
  const after = await getJson("/api/pix/summary");
  const healthAfter = await getJson("/health");
  const inserted = after.count - before.count;
  const average = latencies.reduce((sum, value) => sum + value, 0) / latencies.length;

  console.table({
    total,
    connections,
    ok,
    failed,
    inserted,
    lostOrDuplicated: total - inserted,
    seconds: seconds.toFixed(2),
    transactionsPerSecond: (total / seconds).toFixed(2),
    averageMs: average.toFixed(2),
    p95Ms: percentile(latencies, 95).toFixed(2),
    p99Ms: percentile(latencies, 99).toFixed(2),
    rssBeforeMb: healthBefore.memory?.rssMb,
    rssAfterMb: healthAfter.memory?.rssMb,
    heapBeforeMb: healthBefore.memory?.heapUsedMb,
    heapAfterMb: healthAfter.memory?.heapUsedMb
  });
}

await runPool();
