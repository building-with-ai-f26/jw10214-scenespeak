// Runs the 10 Build 4 cases against a server and saves every answer. REAL, PAID AI CALLS.
//   node tests/eval-run.js <label> <base-url>
//   add --chat for the conversation version: one coworker turn plus the summary per case
// Writes content-test/eval-feedback-<label>.json (gitignored) and never overwrites it.
const fs = require("fs");
const path = require("path");

async function main() {
  const [label, base, mode] = process.argv.slice(2);
  const chat = mode === "--chat";
  if (!label || !base) throw new Error("Usage: node tests/eval-run.js <label> <base-url> [--chat]");
  const root = path.join(__dirname, "..");
  const out = path.join(root, "content-test", `eval-feedback-${label}.json`);
  if (fs.existsSync(out)) throw new Error(out + " already exists");
  const { cases } = require("./eval-cases.json");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const results = [];
  for (const c of cases) {
    const started = Date.now();
    const r = await fetch(base.replace(/\/+$/, "") + "/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phrase: c.phrase, line: c.line, reply: c.reply }),
      signal: AbortSignal.timeout(120000),
    });
    const answer = await r.json().catch(() => ({}));
    const row = { id: c.id, status: r.status, ms: Date.now() - started, answer };
    if (chat) {
      // In the conversation app the coworker turn decides "completed"; the summary supplies the text.
      const turnStarted = Date.now();
      const t = await fetch(base.replace(/\/+$/, "") + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phrase: c.phrase, line: c.line, replies: [c.reply], coworker: [] }),
        signal: AbortSignal.timeout(120000),
      });
      row.turn = await t.json().catch(() => ({}));
      row.turnStatus = t.status;
      row.turnMs = Date.now() - turnStarted;
      if (t.ok && r.ok) row.answer = { ...answer, summaryOk: answer.ok, ok: row.turn.used };
    }
    results.push(row);
    fs.writeFileSync(out, JSON.stringify({ label, base, results }, null, 2)); // keep every paid answer
    console.log(`case ${c.id}: ${r.status} in ${results[results.length - 1].ms} ms`);
    if (r.status === 429) throw new Error("Rate limited. Wait 10 minutes; the answers so far are saved.");
  }
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
