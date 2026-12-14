// Zero-dependency checks: node test/logic-check.js
// Validates the riddle pool, the round builder and the ids referenced by the script.
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];

// 1) syntax check
new Function(js);

// 2) evaluate the pure logic (everything before the DOM wiring)
const prefix = js.split("// ---------- wiring ----------")[0];
const { POOL, buildRounds } = new Function(prefix + "\nreturn { POOL, buildRounds };")();

let problems = 0;
const fail = (msg) => { console.log("FAIL:", msg); problems++; };

// 3) POOL consistency
for (const q of POOL) {
  const all = [q.a, ...q.o];
  if (all.length !== 4) fail("bad option count " + q.e);
  if (new Set(all).size !== 4) fail("duplicate options " + q.e);
  if (q.o.includes(q.a)) fail("answer among distractors " + q.e);
}
if (POOL.length < 100) fail("POOL too small: " + POOL.length);

// 4) buildRounds logic
for (const rounds of [buildRounds("ABC123", 10), buildRounds("XYZ789", 10)]) {
  for (const r of rounds) {
    if (r.options.length !== 4) fail("round without 4 options");
    if (new Set(r.options).size !== 4) fail("duplicate options");
    const expected = r.kind === "guess" ? r.a : r.e;
    if (r.options[r.correct] !== expected) fail("correct index mismatch");
  }
}
const a = buildRounds("ABC123", 10);
const b = buildRounds("ABC123", 10);
if (JSON.stringify(a) !== JSON.stringify(b)) fail("same seed gives different rounds");

// prefix property: a 60-round survival game starts with the same rounds as a 10-round game
const long = buildRounds("ABC123", 60);
if (JSON.stringify(long.slice(0, 10)) !== JSON.stringify(a)) fail("60-round game does not start with the 10-round game");

// variety: both round kinds appear across seeds, no riddle repeats within a game
const kinds = new Set();
for (let i = 0; i < 30; i++) {
  const rounds = buildRounds("SEED" + i, 10);
  rounds.forEach(r => kinds.add(r.kind));
  const emojis = rounds.map(r => r.e);
  if (new Set(emojis).size !== emojis.length) fail("repeated riddle in one game");
}
if (kinds.size < 2) fail("only one round kind generated");

// 5) every id used by the JS exists in the HTML
const ids = [...js.matchAll(/\$\("#([\w-]+)"\)/g)].map(x => x[1]);
const htmlIds = new Set([...html.matchAll(/id="([\w-]+)"/g)].map(x => x[1]));
const missing = [...new Set(ids)].filter(id => !htmlIds.has(id));
if (missing.length) fail("missing ids: " + missing.join(", "));

console.log(problems
  ? "FAIL (" + problems + " problems)"
  : "OK - JS syntax, ids, " + POOL.length + " riddles and round logic valid");
process.exit(problems ? 1 : 0);
