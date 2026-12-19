// Balance report for BASTION: plays seeded runs automatically and prints
// win rates per hero and ascension.
//
//   node tools/simulate.js [runsPerCell] [maxAscension]
//
// Needs jsdom, which is NOT a project dependency:
//   npm i jsdom --no-save
//
// Every run goes through the real game code in a simulated DOM, with the same
// seed and the same simple policy, so the numbers are comparable between runs.
const fs = require("fs");
const path = require("path");

let JSDOM;
try { ({ JSDOM } = require("jsdom")); }
catch (e) {
  console.error("jsdom manquant : npm i jsdom --no-save");
  process.exit(2);
}

const file = path.join(__dirname, "..", "index.html");
const runsPerCell = Math.max(1, parseInt(process.argv[2], 10) || 4);
const maxAsc = Math.max(0, Math.min(10, parseInt(process.argv[3], 10) || 0));
const HERO_IDS = ["blade", "shade", "arcane"];

const dom = new JSDOM(fs.readFileSync(file, "utf8"), {
  url: "https://wez0rhd.github.io/quiz-eclair/",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  virtualConsole: new (require("jsdom").VirtualConsole)()
});
const w = dom.window;

// One decision step. Returns false when the run is over.
function step() {
  if (w.eval("run === null")) return false;
  if (w.eval("combat !== null")) {
    w.eval(`(() => {
      const h = combat.hero;
      const healAt = run.potions.indexOf("heal");
      if (healAt >= 0 && h.hp < h.maxHp * 0.35) usePotion(healAt);
      if (!combat || combat.over) return;
      const incoming = combat.enemies.reduce((n, e) =>
        n + (e.hp > 0 && e.intent && ["attack", "poison", "weaken"].includes(e.intent.type) ? calcDmg(e.intent.value, e, h) : 0), 0);
      let guard = 0;
      while (combat && !combat.over && guard++ < 40) {
        const hand = combat.hand;
        let idx = -1;
        if (incoming > h.block) idx = hand.findIndex(c => CARDS[c.id].type === "skill" && CARDS[c.id].cost <= h.energy);
        if (idx < 0) idx = hand.findIndex(c => CARDS[c.id].cost === 0);
        if (idx < 0) idx = hand.findIndex(c => CARDS[c.id].type === "attack" && CARDS[c.id].cost <= h.energy);
        if (idx < 0) idx = hand.findIndex(c => CARDS[c.id].cost <= h.energy);
        if (idx < 0) break;
        playCard(idx);
        if (combat && combat.pending !== null) {
          const t = combat.enemies.findIndex(e => e.hp > 0);
          if (t >= 0) targetEnemy(t); else combat.pending = null;
        }
      }
      if (combat && !combat.over) endTurn();
    })()`);
    return true;
  }
  if (w.eval("run.reward !== null")) {
    const pick = w.document.querySelector("[data-act='chooseCard']") || w.document.querySelector("[data-act='skipReward']");
    if (pick) pick.click(); else w.eval("finishReward()");
    return true;
  }
  if (w.eval("run.room !== null")) {
    const type = w.eval("run.room.type");
    if (type === "treasure") w.document.querySelector("[data-act='treasureClose']")?.click();
    else if (type === "campfire") {
      const low = w.eval("run.hp < run.maxHp * 0.7");
      w.document.querySelector(`[data-act='${low ? "rest" : "campUpgradeList"}']`)?.click();
      if (!low) {
        const up = w.document.querySelector("[data-act='campUpgrade']");
        if (up) up.click(); else w.document.querySelector("[data-act='campBack']")?.click();
        if (w.eval("run && run.room")) w.eval("closeRoom()");
      }
    }
    else if (type === "shop") w.document.querySelector("[data-act='roomLeave']")?.click();
    else if (type === "event") {
      const ch = w.document.querySelector("[data-act='eventChoice']");
      if (ch) ch.click();
      const up = w.document.querySelector("[data-act='eventUpgrade']");
      if (up) up.click();
      if (w.eval("run && run.room")) w.eval("closeRoom()");
    }
    else w.eval("closeRoom()");
    return true;
  }
  // Map: prefer a campfire when hurt, a shop when rich, otherwise the first door.
  const node = w.eval(`(() => {
    const nodes = [...document.querySelectorAll("[data-act='enterNode']")];
    if (!nodes.length) return null;
    const typeOf = n => n.className.split(" ").find(c => ["combat","elite","treasure","shop","campfire","event","boss"].includes(c));
    const hp = run.hp / run.maxHp, gold = run.gold;
    const want = hp < 0.55 ? "campfire" : gold > 130 ? "shop" : hp > 0.8 ? "elite" : "combat";
    const best = nodes.find(n => typeOf(n) === want) || nodes[0];
    best.click();
    return true;
  })()`);
  return !!node;
}

const results = [];
for (const hero of HERO_IDS) {
  for (let asc = 0; asc <= maxAsc; asc++) {
    let wins = 0, floors = 0, kills = 0;
    for (let k = 0; k < runsPerCell; k++) {
      const seed = "SIM-" + hero.toUpperCase() + "-A" + asc + "-" + k;
      w.eval(`run = null; combat = null; S.meta.ascension = ${asc}; siege = null; startRun('${hero}', { seed: '${seed}' });`);
      let guard = 0;
      while (w.eval("run !== null") && guard++ < 4000) { if (!step()) break; }
      if (guard >= 4000) { console.error("deadlock on " + seed); process.exit(1); }
      const entry = w.eval("S.meta.history[0]");
      if (entry && entry.won) wins++;
      floors += entry ? entry.floor : 0;
      kills += entry ? entry.kills : 0;
    }
    results.push({ hero, asc, runs: runsPerCell, wins, floor: floors / runsPerCell, kills: kills / runsPerCell });
  }
}

const heroes = w.eval("JSON.stringify(Object.fromEntries(Object.entries(HEROES).map(([id, h]) => [id, h.name])))");
const names = JSON.parse(heroes);
const pad = (s, n) => String(s).padEnd(n);
const padL = (s, n) => String(s).padStart(n);
console.log(pad("Héros", 10) + padL("Asc.", 5) + padL("Runs", 6) + padL("Vict.", 6) + padL("Taux", 6) + padL("Étage", 7) + padL("Kills", 7));
for (const r of results) {
  console.log(pad(names[r.hero] || r.hero, 10) + padL(r.asc, 5) + padL(r.runs, 6) + padL(r.wins, 6) +
    padL(Math.round(r.wins / r.runs * 100) + "%", 6) + padL(r.floor.toFixed(1), 7) + padL(r.kills.toFixed(1), 7));
}
const totalRuns = results.reduce((n, r) => n + r.runs, 0);
const totalWins = results.reduce((n, r) => n + r.wins, 0);
console.log("\nGlobal : " + totalWins + "/" + totalRuns + " victoires (" + Math.round(totalWins / totalRuns * 100) + "%) · graines SIM-* reproductibles.");
w.close();
