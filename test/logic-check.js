// Zero-dependency checks for BASTION: node test/logic-check.js
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const js = html.match(/<script id="game">([\s\S]*?)<\/script>/)[1];
const fxJs = html.match(/<script id="fx">([\s\S]*?)<\/script>/)[1];
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const tools = fs.readFileSync(path.join(root, "tools", "make-icons.js"), "utf8");
const simulate = fs.readFileSync(path.join(root, "tools", "simulate.js"), "utf8");

let problems = 0;
const fail = (msg) => { console.log("FAIL:", msg); problems++; };

// 1) syntax of the game, the 3D layer, the service worker and the icon generator
for (const [name, src] of [["index.html script", js], ["3D layer", fxJs], ["sw.js", sw], ["tools/make-icons.js", tools], ["tools/simulate.js", simulate]]) {
  try { new Function(src); } catch (e) { fail(name + " syntax: " + e.message); }
}

// 2) no leftover markers
if (/TODO|FIXME|XXX|HACK/.test(html)) fail("leftover TODO/FIXME marker");

// 3) evaluate the pure declarations (everything before the final init() call)
const pure = js.replace(/\ninit\(\);\s*$/, "");
let D = {};
try {
  D = new Function(pure + "\nreturn { CARDS, ENEMIES, BUILDINGS, RELICS, POTIONS, ROOMS, EVENTS, HEROES, STATUS_NAMES, BUFF_NAMES, RARITY_WEIGHT, RARITY_PRICE, STAGES, HAND_LIMIT, HISTORY_MAX, VICTORY_FLOOR, ASCENSION, SEED_ALPHABET, CARD_UNLOCKS, BLESSINGS, BOON_COST };")();
} catch (e) { fail("pure eval: " + e.message); }

// 3b) release invariants: seeded runs, ascension curve, run history
if (D.HISTORY_MAX !== 8) fail("history max should be 8");
if (D.VICTORY_FLOOR !== 3) fail("victory floor should be 3");
if (D.SEED_ALPHABET !== "ABCDEFGHJKLMNPQRSTUVWXYZ23456789") fail("seed alphabet changed");
if (!Array.isArray(D.ASCENSION) || D.ASCENSION.length !== 11) fail("ascension table must have 11 ranks (0..10)");
if (D.ASCENSION) {
  const names = new Set();
  for (let i = 0; i < D.ASCENSION.length; i++) {
    const a = D.ASCENSION[i];
    if (!a || typeof a.name !== "string" || !a.name) fail("ascension rank without name: " + i);
    if (names.has(a.name)) fail("duplicate ascension name: " + a.name);
    names.add(a.name);
    if (i > 0) {
      const p = D.ASCENSION[i - 1];
      if (a.hp < p.hp || a.atk < p.atk || a.gold < p.gold) fail("ascension not monotonic at rank " + i);
    }
  }
}
for (const fn of ["startRun", "openHeroSelect", "genMap", "makeEnemies", "pickRewardCards", "makeRoomData", "shopServiceList", "recordHistory", "renderHistory", "applyDisplaySettings", "nextRand"]) {
  if (!new RegExp("function " + fn + "\\b").test(js)) fail("missing function: " + fn);
}
if (!/run\.rngState/.test(js)) fail("run rng state is not persisted");
if (!/function nextRand\(\)[\s\S]{0,400}run\.rngState/.test(js)) fail("nextRand does not advance run.rngState");
for (const needle of ["#r=", "dailySeed", "startDaily", "copyRunSummary", "shareUrl", "shopServiceCard", "startEndless", "pickBlessing", "heroStats", "cardUnlocked", "boonChoices", "startSandbox", "musicStart", "applyCustomCards", "openMods", "modEnemyError", "modEventError", "customEnemyIds", "hitStop", "toggleColorblind", "toggleFps"]) {
  if (!js.includes(needle)) fail("missing v11 feature marker: " + needle);
}
if (Object.keys(D.CARDS || {}).length < 40) fail("card pool below v10 target");
if (Object.keys(D.ENEMIES || {}).length < 24) fail("enemy pool below v10 target");
if (Object.keys(D.RELICS || {}).length < 14) fail("relic pool below v10 target");
if ((D.EVENTS || []).length < 10) fail("event pool below v10 target");

// 3c) collection and bastion blessings
if (D.CARD_UNLOCKS && D.CARDS) {
  for (const [id, u] of Object.entries(D.CARD_UNLOCKS)) {
    if (!D.CARDS[id]) fail("unlock points to unknown card: " + id);
    if (!u.label || !(u.need > 0)) fail("bad unlock rule: " + id);
    if (!["runsWon", "bosses", "kills", "siegeWins", "bestFloor", "ascension"].includes(u.stat)) fail("bad unlock stat " + u.stat + " for " + id);
  }
  if (Object.keys(D.CARD_UNLOCKS).length < 8) fail("too few card unlocks");
}
if (D.BLESSINGS) {
  if (Object.keys(D.BLESSINGS).length < 5) fail("too few blessings");
  for (const [id, b] of Object.entries(D.BLESSINGS)) {
    if (!b.name || !b.emoji || !b.desc || typeof b.apply !== "function") fail("bad blessing: " + id);
  }
  if (!(D.BOON_COST > 0)) fail("bad blessing cost");
}

// 4) cards
if (D.CARDS) {
  const ids = Object.keys(D.CARDS);
  if (ids.length < 14) fail("card pool too small: " + ids.length);
  if (new Set(ids).size !== ids.length) fail("duplicate card ids");
  const types = new Set(["attack", "skill", "power"]);
  const rarities = new Set(["starter", "common", "uncommon", "rare"]);
  for (const [id, c] of Object.entries(D.CARDS)) {
    if (!c.name || !c.emoji) fail("card missing name/emoji: " + id);
    if (!types.has(c.type)) fail("card bad type: " + id);
    if (!rarities.has(c.rarity)) fail("card bad rarity: " + id);
    if (!Number.isInteger(c.cost) || c.cost < 0) fail("card bad cost: " + id);
    const effects = ["dmg", "block", "draw", "hits", "energy", "heal"].filter(k => c[k] !== undefined);
    if (!effects.length && !c.apply && !c.buff) fail("card has no effect: " + id);
    for (const k of Object.keys(c.apply || {})) if (!D.STATUS_NAMES[k]) fail("card unknown status " + k + ": " + id);
    for (const k of Object.keys(c.buff || {})) if (!D.BUFF_NAMES[k]) fail("card unknown buff " + k + ": " + id);
    if (c.up) {
      for (const k of ["dmg", "block", "draw", "hits", "energy", "heal"]) {
        if (c.up[k] !== undefined && c[k] !== undefined && c.up[k] < c[k]) fail("card upgrade lowers " + k + ": " + id);
      }
      for (const k of Object.keys(c.up.apply || {})) if (!D.STATUS_NAMES[k]) fail("upgraded card unknown status " + k + ": " + id);
      for (const k of Object.keys(c.up.buff || {})) if (!D.BUFF_NAMES[k]) fail("upgraded card unknown buff " + k + ": " + id);
      if (!Object.keys(c.up).length) fail("empty upgrade: " + id);
    }
  }
}

// 5) enemies
if (D.ENEMIES) {
  const intents = new Set(["attack", "block", "buff", "debuff", "poison", "weaken"]);
  for (const [id, e] of Object.entries(D.ENEMIES)) {
    if (!e.name || !e.emoji) fail("enemy missing name/emoji: " + id);
    if (!(e.hp > 0) || !(e.atk > 0)) fail("enemy bad stats: " + id);
    if (!Array.isArray(e.pattern) || !e.pattern.length) fail("enemy without pattern: " + id);
    for (const p of e.pattern || []) if (!intents.has(p)) fail("enemy bad intent " + p + ": " + id);
    for (const p of (e.phase && e.phase.pattern) || []) if (!intents.has(p)) fail("enemy bad phase intent " + p + ": " + id);
  }
  if (!Object.values(D.ENEMIES).some(e => e.boss)) fail("no boss enemy");
  if (!Object.values(D.ENEMIES).some(e => e.elite)) fail("no elite enemy");
}

// 6) heroes: every starter deck references a real card
if (D.CARDS) {
  for (const [id, h] of Object.entries(D.HEROES || {})) {
    if (!h.deck || !Object.keys(h.deck).length) fail("hero without deck: " + id);
    for (const card of Object.keys(h.deck || {})) if (!D.CARDS[card]) fail("hero " + id + " references unknown card " + card);
  }
}

// 7) buildings: costs strictly increase, effects are displayable
if (D.BUILDINGS) {
  if (Object.keys(D.BUILDINGS).length < 4) fail("too few buildings");
  for (const [key, b] of Object.entries(D.BUILDINGS)) {
    if (!b.name || !b.emoji) fail("building missing name/emoji: " + key);
    for (let l = 1; l < 12; l++) {
      if (!(b.cost(l) > b.cost(l - 1))) fail("building cost not increasing: " + key + " at " + l);
    }
    if (typeof b.effect(3) !== "string") fail("building effect not a string: " + key);
  }
}

// 7) relics, potions, rooms, events
if (D.RELICS) for (const [id, r] of Object.entries(D.RELICS)) if (!r.name || !r.emoji || !r.desc) fail("bad relic: " + id);
if (D.POTIONS) for (const [id, p] of Object.entries(D.POTIONS)) if (!p.name || !p.emoji || !p.desc) fail("bad potion: " + id);
if (D.ROOMS) for (const t of ["combat", "elite", "treasure", "shop", "campfire", "event", "boss"]) {
  if (!D.ROOMS[t]) fail("missing room type: " + t);
}
if (D.EVENTS && D.EVENTS.length < 3) fail("too few events");
if (D.EVENTS) {
  const EFFECT_KEYS = new Set(["heal", "maxHp", "hp", "gold", "consumePotion", "potion", "relic", "card", "gamble", "transform", "upgrade"]);
  for (const [idx, ev] of D.EVENTS.entries()) {
    if (!ev.title || !Array.isArray(ev.steps) || !ev.steps.length) { fail("bad event: " + idx); continue; }
    for (const step of ev.steps) {
      if (!Array.isArray(step.choices) || !step.choices.length) fail("event without choices: " + ev.title);
      for (const ch of step.choices || []) {
        if (!ch.label) fail("event choice without label: " + ev.title);
        for (const k of Object.keys(ch.effect || {})) if (!EFFECT_KEYS.has(k)) fail("event bad effect " + k + ": " + ev.title);
        if (ch.next !== undefined && !(Number.isInteger(ch.next) && ch.next >= 0 && ch.next < ev.steps.length)) fail("event bad next: " + ev.title);
      }
    }
  }
}

// 8) every id referenced statically with $("#id") exists in the HTML
// (overlay ids are created at runtime by the export/import dialogs)
const DYNAMIC_IDS = new Set(["saveBox", "importBox", "seedInput", "modsBox"]);
const ids = [...js.matchAll(/\$\("#([\w-]+)"\)/g)].map(x => x[1]);
const htmlIds = new Set([...html.matchAll(/id="([\w-]+)"/g)].map(x => x[1]));
const missing = [...new Set(ids)].filter(id => !htmlIds.has(id) && !DYNAMIC_IDS.has(id));
if (missing.length) fail("missing ids: " + missing.join(", "));

// 9) social meta + manifest link
for (const needle of ['property="og:title"', 'property="og:image"', 'property="og:url"', 'name="twitter:card"', 'rel="manifest"']) {
  if (!html.includes(needle)) fail("missing meta: " + needle);
}
if (!html.includes('content="https://wez0rhd.github.io/quiz-eclair/"')) fail("og:url does not match the deployed URL");

// 10) manifest: valid JSON, declared icon sizes match the real PNG sizes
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
  if (manifest.name !== "BASTION ⚡") fail("manifest name not updated: " + manifest.name);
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

// 11) service worker cache version bumped for this release
if (!/const CACHE = "quiz-eclair-v11-1"/.test(sw)) fail("service worker cache not bumped to v11.1");

// 12) payload budget (Three.js is vendored for the 3D layer)
if (!fs.existsSync(path.join(root, "vendor", "three.min.js"))) fail("vendor/three.min.js missing");
const total = ["index.html", "sw.js", "manifest.webmanifest", "vendor/three.min.js", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-512-maskable.png", "icons/apple-touch-icon.png"]
  .reduce((n, f) => n + fs.statSync(path.join(root, f)).size, 0);
if (total > 900000) fail("payload too big: " + total + " bytes (budget 900000)");

console.log(problems
  ? "FAIL (" + problems + " problems)"
  : "OK - syntax, " + Object.keys(D.CARDS || {}).length + " cards, " + Object.keys(D.ENEMIES || {}).length + " enemies, " +
    Object.keys(D.BUILDINGS || {}).length + " buildings, ids, meta, manifest, icons, payload " + total + " bytes");
process.exit(problems ? 1 : 0);
