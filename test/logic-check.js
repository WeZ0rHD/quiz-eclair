// Zero-dependency checks: node test/logic-check.js
// Validates the riddle pool, the round builder, the PWA assets and the DOM ids.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const tools = fs.readFileSync(path.join(root, "tools", "make-icons.js"), "utf8");

let problems = 0;
const fail = (msg) => { console.log("FAIL:", msg); problems++; };

// 1) syntax checks (main script, service worker, icon generator)
for (const [name, src] of [["index.html script", js], ["sw.js", sw], ["tools/make-icons.js", tools]]) {
  try { new Function(src); } catch (e) { fail(name + " syntax: " + e.message); }
}

// 2) no leftover markers
if (/TODO|FIXME|XXX|HACK/.test(html + sw)) fail("leftover TODO/FIXME marker");

// 3) evaluate the pure logic (everything before the DOM wiring)
const prefix = js.split("// ---------- wiring ----------")[0];
let POOL, buildRounds, genCode, BLITZ_CATS, blitzRoundAt, mulberry32, hashSeed;
try {
  ({ POOL, buildRounds, genCode, BLITZ_CATS, blitzRoundAt, mulberry32, hashSeed } = new Function(prefix + "\nreturn { POOL, buildRounds, genCode, BLITZ_CATS, blitzRoundAt, mulberry32, hashSeed };")());
} catch (e) { fail("logic eval: " + e.message); }

// 4) POOL consistency
if (POOL) {
  for (const q of POOL) {
    const all = [q.a, ...q.o];
    if (all.length !== 4) fail("bad option count " + q.e);
    if (new Set(all).size !== 4) fail("duplicate options " + q.e);
    if (q.o.includes(q.a)) fail("answer among distractors " + q.e);
  }
  if (POOL.length < 100) fail("POOL too small: " + POOL.length);
}

// 5) buildRounds logic
if (buildRounds) {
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
  const long = buildRounds("ABC123", 60);
  if (JSON.stringify(long.slice(0, 10)) !== JSON.stringify(a)) fail("60-round game does not start with the 10-round game");
  const kinds = new Set();
  for (let i = 0; i < 30; i++) {
    const rounds = buildRounds("SEED" + i, 10);
    rounds.forEach(r => kinds.add(r.kind));
    const emojis = rounds.map(r => r.e);
    if (new Set(emojis).size !== emojis.length) fail("repeated riddle in one game");
  }
  if (kinds.size < 2) fail("only one round kind generated");
}

// 5b) blitz round generation: deterministic per seed, staged difficulty
if (BLITZ_CATS && blitzRoundAt) {
  const allEmojis = Object.values(BLITZ_CATS).flat();
  if (new Set(allEmojis).size !== allEmojis.length) fail("duplicate emoji across blitz categories");
  for (const [name, list] of Object.entries(BLITZ_CATS)) {
    if (list.length < 16) fail("blitz category too small: " + name);
  }
  const seq = (seedStr, n) => {
    const rnd = mulberry32(hashSeed(seedStr));
    return Array.from({ length: n }, (_, i) => blitzRoundAt(rnd, i));
  };
  const r1 = seq("BLITZDEMO", 25), r2 = seq("BLITZDEMO", 25);
  if (JSON.stringify(r1) !== JSON.stringify(r2)) fail("blitz sequence not deterministic for a seed");
  r1.forEach((r, i) => {
    const expectedSize = i < 20 ? 9 : 16;
    if (r.options.length !== expectedSize) fail("blitz round " + i + ": expected " + expectedSize + " tiles");
    if (new Set(r.options).size !== r.options.length) fail("blitz round " + i + ": duplicate tiles");
    if (r.options[r.correct] !== r.target) fail("blitz round " + i + ": correct index mismatch");
    if (!BLITZ_CATS[r.cat].includes(r.target)) fail("blitz round " + i + ": target outside its category");
    if (r.stage >= 1 && !r.options.every(e => BLITZ_CATS[r.cat].includes(e))) fail("blitz round " + i + ": stage>=1 tile outside category");
  });
}

// 6) generated challenge codes: always 6 chars of A-Z0-9
if (genCode) {
  for (let i = 0; i < 2000; i++) {
    const c = genCode();
    if (!/^[A-Z0-9]{6}$/.test(c)) { fail("bad generated code: " + c); break; }
  }
}

// 7) every id used by the JS exists in the HTML
const ids = [...js.matchAll(/\$\("#([\w-]+)"\)/g)].map(x => x[1]);
const htmlIds = new Set([...html.matchAll(/id="([\w-]+)"/g)].map(x => x[1]));
const missing = [...new Set(ids)].filter(id => !htmlIds.has(id));
if (missing.length) fail("missing ids: " + missing.join(", "));

// 8) social meta + site URL consistency
for (const needle of ['property="og:title"', 'property="og:image"', 'property="og:url"', 'name="twitter:card"', 'rel="manifest"']) {
  if (!html.includes(needle)) fail("missing meta: " + needle);
}
const siteUrl = (html.match(/const SITE_URL = "([^"]+)"/) || [])[1];
if (!siteUrl || !html.includes('content="' + siteUrl + '"')) fail("SITE_URL does not match og:url");

// 9) manifest: valid JSON, every icon exists with the declared size
let manifest;
try { manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8")); }
catch (e) { fail("manifest JSON: " + e.message); }
function pngSize(file) {
  const buf = fs.readFileSync(file);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!sig.every((v, i) => buf[i] === v)) return null;
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}
if (manifest) {
  for (const icon of manifest.icons || []) {
    const file = path.join(root, icon.src);
    if (!fs.existsSync(file)) { fail("manifest icon missing: " + icon.src); continue; }
    const [w, h] = pngSize(file) || [0, 0];
    if (icon.sizes !== w + "x" + h) fail("icon size mismatch " + icon.src + ": declared " + icon.sizes + ", real " + w + "x" + h);
  }
}
for (const [file, w, h] of [["icons/apple-touch-icon.png", 180, 180], ["og-image.png", 1200, 630]]) {
  const p = path.join(root, file);
  if (!fs.existsSync(p)) { fail("missing asset: " + file); continue; }
  const s = pngSize(p);
  if (!s || s[0] !== w || s[1] !== h) fail("bad dimensions " + file + ": " + (s ? s.join("x") : "not a PNG"));
}

// 10) payload budget: the whole game must stay tiny
const total = ["index.html", "sw.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-512-maskable.png", "icons/apple-touch-icon.png"]
  .reduce((n, f) => n + fs.statSync(path.join(root, f)).size, 0);
if (total > 120000) fail("payload too big: " + total + " bytes (budget 120000)");

console.log(problems
  ? "FAIL (" + problems + " problems)"
  : "OK - syntax, " + POOL.length + " riddles, round logic, codes, ids, meta, manifest, icons, payload " + total + " bytes");
process.exit(problems ? 1 : 0);
