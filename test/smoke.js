// Full UI smoke test (needs jsdom, which is NOT a project dependency):
//   npm i jsdom --no-save && node test/smoke.js
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const file = path.join(__dirname, "..", "index.html");
const SAVE_KEY = "bastion_save_v1";
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const errors = [];

function makeDom(url, seedSave) {
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push(e.message));
  const dom = new JSDOM(fs.readFileSync(file, "utf8"), {
    url,
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      if (seedSave) window.localStorage.setItem(SAVE_KEY, seedSave);
    }
  });
  dom.window.addEventListener("error", e => errors.push(e.message));
  return dom;
}
function assert(cond, msg){ if (!cond) throw new Error(msg); }

(async () => {
  const dom = makeDom("https://wez0rhd.github.io/quiz-eclair/");
  const { window } = dom;
  const doc = window.document;
  const $ = s => doc.querySelector(s);
  const $$ = s => [...doc.querySelectorAll(s)];
  const ev = code => window.eval(code);
  const active = id => doc.getElementById(id).classList.contains("active");
  const overlayText = () => doc.getElementById("overlayCard").textContent;

  // A. bastion home
  assert(active("scr-bastion"), "bastion visible");
  assert($$("[data-act='buyBuilding']").length === 5, "5 buildings");
  assert($$(".ach").length === 10, "10 achievements listed");
  assert(!$("#achievementsPanel").textContent.includes("undefined"), "achievements render clean");
  assert($("#settingsPanel").textContent.includes("Réinitialiser"), "settings panel");

  // B. buy a building
  ev("S.meta.crystals = 5000; renderBastion();");
  const mine = ev("lv('mine')");
  $("[data-act='buyBuilding'][data-key='mine']").click();
  assert(ev("lv('mine')") === mine + 1, "mine upgraded");

  // C. hero select -> shade run
  $("[data-act='newRun']").click();
  assert(!doc.getElementById("overlay").hidden, "hero select overlay");
  assert($$("[data-act='startRun']").length === 3, "3 heroes offered");
  doc.querySelector("[data-act='startRun'][data-key='shade']").click();
  assert(active("scr-dungeon"), "dungeon after hero pick");
  assert(ev("run.hero") === "shade", "shade selected");
  assert(ev("run.map.rows.length") === 7 && ev("run.map.rows[0].length") === 4, "7x4 map");
  assert($$("[data-act='enterNode']").length === 4, "4 entry nodes available");

  // D. first combat node
  doc.querySelector("[data-act='enterNode'][data-row='0'][data-col='0']").click();
  assert(active("scr-combat"), "combat started");
  assert(ev("combat.enemies.length >= 1"), "enemies present");
  assert(ev("combat.hand.length") === 7, "shade passive: 7 cards on turn 1");

  ev("combat.enemies.forEach(e => { e.hp = 1; }); combat.hero.hp = combat.hero.maxHp; renderCombat();");
  let guard = 0;
  while (ev("combat !== null") && guard++ < 25) {
    const idx = ev("combat.hand.findIndex(c => CARDS[c.id].type === 'attack')");
    if (idx >= 0) {
      doc.querySelectorAll(".card")[idx].click();
      const t = $(".enemy.targetable");
      if (t) t.click();
      else ev("if (combat && combat.pending !== null) combat.pending = null;");
    } else {
      $("[data-act='endTurn']").click();
    }
    await sleep(30);
  }
  assert(ev("run && run.reward !== null"), "reward after victory");
  const deckBefore = ev("run.deck.length");
  $("[data-act='chooseCard']").click();
  assert(ev("run.deck.length") === deckBefore + 1, "card reward added");
  assert(ev("run.map.pos.row") === 0, "map position row 0");

  // E. shop on a reachable node
  ev("run.map.rows[0][0].edges = [0]; run.map.rows[1][0].type = 'shop'; run.gold = 500; renderMap();");
  doc.querySelector("[data-act='enterNode'][data-row='1'][data-col='0']").click();
  assert(overlayText().includes("Marchand"), "shop overlay");
  const shopDeck = ev("run.deck.length");
  $("[data-act='shopBuyCard']:not([disabled])").click();
  assert(ev("run.deck.length") === shopDeck + 1, "shop card bought");
  $("[data-act='roomLeave']").click();

  // F. event: fountain, drink
  ev("run.map.rows[1][0].edges = [0]; run.map.rows[2][0].type = 'event'; renderMap();");
  doc.querySelector("[data-act='enterNode'][data-row='2'][data-col='0']").click();
  assert(!doc.getElementById("overlay").hidden, "event overlay");
  ev("run.room.data.id = 0; run.hp = 10; openEvent();");
  $("[data-act='eventChoice']").click();
  assert(ev("run.hp") === 30, "fountain healed 20: hp=" + ev("run.hp"));
  assert(doc.getElementById("overlay").hidden, "event closed");

  // G. boss: phase transition, victory, floor up
  ev("run.map.pos = { row:5, col:0 }; run.map.rows[5][0].edges = [0]; run.map.rows[6][0].type = 'boss'; renderMap();");
  doc.querySelector("[data-act='enterNode'][data-row='6'][data-col='0']").click();
  assert(ev("combat.kind") === "boss", "boss combat");
  ev("damageEnemy(combat.enemies[0], Math.ceil(combat.enemies[0].maxHp * 0.6))");
  assert(ev("combat.enemies[0].phased") === true, "boss entered phase 2");
  ev("combat.enemies.forEach(e => { e.hp = 1; }); combat.hero.hp = combat.hero.maxHp; renderCombat();");
  guard = 0;
  while (ev("combat !== null") && guard++ < 25) {
    const idx = ev("combat.hand.findIndex(c => CARDS[c.id].type === 'attack')");
    if (idx >= 0) {
      doc.querySelectorAll(".card")[idx].click();
      const t = $(".enemy.targetable");
      if (t) t.click();
      else ev("if (combat && combat.pending !== null) combat.pending = null;");
    } else {
      $("[data-act='endTurn']").click();
    }
    await sleep(30);
  }
  assert(ev("run && run.reward !== null"), "boss reward");
  $("[data-act='chooseCard']").click();
  assert(ev("run.floor") === 2, "floor 2 after boss");
  assert(ev("run.map.pos") === null, "fresh map after boss");
  assert(ev("S.meta.stats.bosses") >= 1, "boss counted in stats");

  // H. suspend + reload
  $("[data-act='suspendRun']").click();
  assert(!doc.getElementById("btnResume").hidden, "resume visible");
  const saved = window.localStorage.getItem(SAVE_KEY);
  assert(JSON.parse(saved).v === 2, "save is v2");
  window.close();

  const dom2 = makeDom("https://wez0rhd.github.io/quiz-eclair/", saved);
  const doc2 = dom2.window.document;
  assert(!doc2.getElementById("btnResume").hidden, "resume after reload");
  doc2.querySelector("[data-act='resumeRun']").click();
  assert(doc2.getElementById("scr-dungeon").classList.contains("active"), "resumed to dungeon");
  assert(dom2.window.eval("run.floor") === 2, "floor persisted");

  // I. abandon the run, then a siege
  doc2.querySelector("[data-act='abandonRun']").click();
  doc2.querySelector("[data-act='confirmAbandon']").click();
  doc2.querySelector("[data-act='closeOverlay']").click();
  dom2.window.eval("S.meta.crystals = 300; renderBastion();");
  doc2.querySelector("[data-act='defend']").click();
  assert(doc2.getElementById("scr-siege").classList.contains("active"), "siege starts");
  doc2.querySelector("[data-act='siegeBoost']").click();
  assert(dom2.window.eval("siege.towerBoosts") === 1, "tower boosted");
  dom2.window.eval("siege.wave = 8; siege.waveCount = 8; siege.monsters = []; siege.spawnQueue = [];");
  await sleep(350);
  assert(!doc2.getElementById("overlay").hidden, "siege end overlay");
  assert(doc2.getElementById("overlayCard").textContent.includes("Bastion défendu"), "siege won");
  assert(dom2.window.eval("S.meta.stats.siegeWins") === 1, "siege win counted");
  dom2.window.close();

  // J. v1 save migration: meta kept, incompatible run dropped
  const v1Save = JSON.stringify({
    v: 1,
    meta: { crystals: 123, shards: 2, prestige: 1, lastTick: Date.now(),
            buildings: { mine:3, tower:2, mage:1, wall:1, forge:2 },
            stats: { runs:4, bestFloor:2, kills:9, sieges:1, siegeWins:1 } },
    run: { floor: 2, stage: 3, options: ["combat","shop"], hp: 10, maxHp: 50, deck: [] },
    combat: null,
    screen: "dungeon"
  });
  const dom3 = makeDom("https://wez0rhd.github.io/quiz-eclair/", v1Save);
  const doc3 = dom3.window.document;
  assert(dom3.window.eval("S.v") === 2, "v1 save migrated to v2");
  assert(dom3.window.eval("S.meta.crystals") === 123, "migration keeps crystals");
  assert(dom3.window.eval("S.meta.buildings.mine") === 3, "migration keeps buildings");
  assert(dom3.window.eval("run") === null, "incompatible v1 run dropped");
  assert(doc3.getElementById("scr-bastion").classList.contains("active"), "migrated save opens bastion");
  dom3.window.close();

  const realErrors = errors.filter(e => !/Not implemented/.test(e));
  assert(realErrors.length === 0, "no JS errors: " + realErrors.join(" | "));
  console.log("SMOKE BASTION V6 OK");
})().catch(e => { console.error("SMOKE FAIL:", e.message); process.exit(1); });
