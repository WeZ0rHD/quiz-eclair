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
  assert($$(".ach").length === 11, "11 achievements listed");
  assert(!$("#achievementsPanel").textContent.includes("undefined"), "achievements render clean");
  assert($("#settingsPanel").textContent.includes("Réinitialiser"), "settings panel");
  assert(ev("cardUnlocked('strike')") === true, "starter card unlocked");
  assert(ev("cardUnlocked('fury')") === false, "rare card locked at first");
  assert(ev("pickRewardCards(40).every(id => cardUnlocked(id))"), "reward pool only offers unlocked cards");

  // A2. onboarding, codex and sound settings
  assert(!doc.getElementById("overlay").hidden, "intro overlay on first run");
  assert(overlayText().includes("Bienvenue"), "intro content");
  $("[data-act='closeIntro']").click();
  assert(ev("S.meta.seenIntro") === true, "intro dismissed and remembered");
  $("[data-act='openCodex']").click();
  assert(overlayText().includes("Codex"), "codex opens");
  assert(overlayText().includes("Terminer 1 expédition"), "codex shows locked card conditions");
  doc.querySelector("[data-act='codexTab'][data-key='relics']").click();
  assert(overlayText().includes("Cœur de pierre"), "codex relics tab");
  $("[data-act='closeOverlay']").click();
  const soundBefore = ev("S.meta.settings.sound");
  $("[data-act='toggleSound']").click();
  assert(ev("S.meta.settings.sound") === !soundBefore, "sound toggled");
  const musicBefore = ev("S.meta.settings.music");
  $("[data-act='toggleMusic']").click();
  assert(ev("S.meta.settings.music") === !musicBefore, "music toggled");
  $("[data-act='toggleMusic']").click();
  $("[data-act='toggleSound']").click();
  $("[data-act='toggleTextSize']").click();
  assert(doc.body.classList.contains("text-large"), "large text applied");
  $("[data-act='toggleContrast']").click();
  assert(doc.body.classList.contains("high-contrast"), "high contrast applied");
  $("[data-act='toggleTextSize']").click();
  $("[data-act='toggleContrast']").click();
  assert(!doc.body.classList.contains("text-large") && !doc.body.classList.contains("high-contrast"), "display settings revert");

  // B. buy a building
  ev("S.meta.crystals = 5000; renderBastion();");
  const mine = ev("lv('mine')");
  $("[data-act='buyBuilding'][data-key='mine']").click();
  assert(ev("lv('mine')") === mine + 1, "mine upgraded");

  // B2. prestige
  ev("S.meta.buildings = { mine:3, tower:3, mage:3, wall:3, forge:3 }; renderBastion();");
  const shardsBefore = ev("S.meta.shards");
  $("[data-act='prestige']").click();
  $("[data-act='confirmPrestige']").click();
  assert(ev("S.meta.shards") === shardsBefore + 3, "prestige grants shards");
  assert(ev("lv('mine')") === 1, "prestige resets buildings");

  // C. hero select -> shade run (explicit seed + bastion blessing)
  ev("S.meta.crystals = 200; renderBastion();");
  $("[data-act='newRun']").click();
  assert(!doc.getElementById("overlay").hidden, "hero select overlay");
  assert($$("[data-act='startRun']").length === 3, "3 heroes offered");
  assert($$("[data-act='pickBlessing']").length === 3, "3 blessings offered");
  const seedInput = doc.getElementById("seedInput");
  assert(!!seedInput, "seed input offered");
  seedInput.value = "SMOKE1";
  const boonBtn = $("[data-act='pickBlessing']");
  const boonKey = boonBtn.dataset.key;
  boonBtn.click();
  assert(ev("S.meta.crystals") === 200, "blessing not paid before the run starts");
  assert(doc.getElementById("seedInput").value === "SMOKE1", "seed kept while picking a blessing");
  doc.querySelector("[data-act='startRun'][data-key='shade']").click();
  assert(active("scr-dungeon"), "dungeon after hero pick");
  assert(ev("run.hero") === "shade", "shade selected");
  assert(ev("run.seed") === "SMOKE1", "seed applied");
  assert(ev("run.blessing") === boonKey, "blessing applied to the run");
  assert(ev("S.meta.crystals") >= 140 && ev("S.meta.crystals") < 145, "blessing paid once");
  assert(ev("typeof run.rngState") === "number", "run rng state stored");
  assert(ev("(() => { const rs = run.rngState; const a = [nextRand(), nextRand(), nextRand()]; run.rngState = rs; const b = [nextRand(), nextRand(), nextRand()]; return JSON.stringify(a) === JSON.stringify(b); })()"), "seeded rng replayable");
  assert(ev("run.map.rows.length") === 7 && ev("run.map.rows[0].length") === 4, "7x4 map");
  assert($$("[data-act='enterNode']").length === 4, "4 entry nodes available");
  const firstNode = $("[data-act='enterNode']");
  firstNode.focus();
  doc.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  assert(doc.activeElement !== firstNode && doc.activeElement.dataset.act === "enterNode", "arrow keys move on the map");

  // D. first combat node
  doc.querySelector("[data-act='enterNode'][data-row='0'][data-col='0']").click();
  assert(active("scr-combat"), "combat started");
  assert(ev("combat.enemies.length >= 1"), "enemies present");
  assert(ev("combat.hand.length") === 7, "shade passive: 7 cards on turn 1");

  // D1b. keyboard targeting: play a target card, confirm with Enter
  const kb = ev("(() => { const i = combat.hand.findIndex(c => CARDS[c.id].target); playCard(i); return { i, t: combat.targetIdx, pending: combat.pending }; })()");
  assert(kb.t >= 0 && kb.pending === kb.i, "target card waits for a target");
  const hpBeforeKb = ev("combat.enemies[combat.targetIdx].hp + combat.enemies[combat.targetIdx].block");
  doc.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  assert(ev("combat.pending") === null, "Enter confirms the target");
  assert(ev(`combat.enemies[${kb.t}].hp + combat.enemies[${kb.t}].block`) < hpBeforeKb, "keyboard target took damage");

  // D2. potion use inside the fight
  const potionsBefore = ev("run.potions.length");
  ev("combat.hero.hp = 5;");
  doc.querySelector(".potion").click();
  assert(ev("combat.hero.hp") === 25, "potion healed 20");
  assert(ev("run.potions.length") === potionsBefore - 1, "potion consumed");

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
  const goldBeforeService = ev("run.gold");
  $("[data-act='shopServiceList'][data-kind='upgrade']").click();
  assert(overlayText().includes("Améliorer une carte"), "shop service list");
  $("[data-act='shopServiceCard']").click();
  assert(ev("run.gold") === goldBeforeService - 60, "shop upgrade paid");
  assert(ev("run.room.data.services.upgrade.used") === true, "shop service consumed");
  assert(ev("run.deck.some(c => c.up)"), "shop service upgraded a card");
  $("[data-act='roomLeave']").click();

  // F. event: fountain, drink
  ev("run.map.rows[1][0].edges = [0]; run.map.rows[2][0].type = 'event'; renderMap();");
  doc.querySelector("[data-act='enterNode'][data-row='2'][data-col='0']").click();
  assert(!doc.getElementById("overlay").hidden, "event overlay");
  ev("run.room.data.id = 0; run.hp = 10; openEvent();");
  $("[data-act='eventChoice']").click();
  assert(ev("run.hp") === 30, "fountain healed 20: hp=" + ev("run.hp"));
  assert(doc.getElementById("overlay").hidden, "event closed");

  // F2. event with a deferred upgrade overlay
  ev("run.room = { type:'event', data:{ id:5 } }; openEvent();");
  $("[data-act='eventChoice']").click();
  assert(overlayText().includes("Améliorer une carte"), "upgrade list opened");
  $("[data-act='eventUpgrade']").click();
  assert(ev("run.room") === null, "event room closed after upgrade");
  assert(ev("run.deck.some(c => c.up)"), "a card was upgraded");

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

  // J. export / import round-trip
  doc2.querySelector("[data-act='exportSave']").click();
  const exported = doc2.getElementById("saveBox").value;
  assert(JSON.parse(exported).v === 2, "exported save is v2");
  doc2.querySelector("[data-act='closeOverlay']").click();
  const tampered = JSON.parse(exported);
  tampered.meta.crystals = 777;
  doc2.querySelector("[data-act='importSave']").click();
  doc2.getElementById("importBox").value = JSON.stringify(tampered);
  doc2.querySelector("[data-act='restoreSave']").click();
  assert(dom2.window.eval("S.meta.crystals") === 777, "imported save applied");

  // K. victory path: floor 3 boss reward completes the expedition
  const ascBefore = dom2.window.eval("S.meta.ascension");
  dom2.window.eval("startRun('blade');");
  const victorySeed = dom2.window.eval("run.seed");
  dom2.window.eval("run.floor = 3; run.reward = { boss:true, cards:['rush'], relic:null, gold:0, crystals:0 }; finishReward();");
  assert(doc2.getElementById("overlayCard").textContent.includes("Victoire"), "victory overlay");
  assert(dom2.window.eval("S.meta.stats.runsWon") === 1, "run counted as won");
  assert(dom2.window.eval("S.meta.ascension") === Math.min(10, ascBefore + 1), "ascension unlocked by victory");
  assert(dom2.window.eval("run") === null, "run closed after victory");
  assert(dom2.window.eval("S.meta.history.length >= 1"), "run archived in history");
  assert(dom2.window.eval("S.meta.history[0].won === true"), "history records the win");
  assert(dom2.window.eval("S.meta.history[0].seed") === victorySeed, "history keeps the seed");
  assert(dom2.window.eval("runSummaryText(S.meta.history[0]).includes('Graine')"), "share summary includes the seed");
  assert(dom2.window.eval("S.meta.heroStats.blade.wins") === 1, "hero dashboard counts the win");
  assert(doc2.getElementById("dashboardPanel").textContent.includes("Lame"), "dashboard rendered");
  assert(dom2.window.eval("cardUnlocked('fury')") === true, "victory unlocks a rare card");
  assert(doc2.getElementById("btnEndless").hidden === false, "endless mode unlocked by victory");
  dom2.window.eval("openHistory();");
  assert(doc2.querySelectorAll(".history-row").length >= 1, "history overlay lists runs");
  doc2.querySelector("[data-act='closeOverlay']").click();

  // K2. ascension really changes the run, daily runs ignore it
  dom2.window.eval("S.meta.ascension = 5; startRun('blade', { seed:'ASC5' });");
  assert(dom2.window.eval("run.ascension") === 5, "run captures ascension");
  assert(dom2.window.eval("run.gold") === 55, "ascension grants bonus gold");
  assert(dom2.window.eval("run.potions.length") === 0, "ascension removes starting potion");
  const ascHp = dom2.window.eval("(() => { const st = run.rngState; const hp = makeEnemies('normal', 1)[0].maxHp; run.rngState = st; run.ascension = 0; const base = makeEnemies('normal', 1)[0].maxHp; return [hp, base]; })()");
  assert(ascHp[0] > ascHp[1], "ascension raises enemy hp");
  dom2.window.eval("run = null; combat = null;");
  dom2.window.eval("startRun('blade', { seed: dailySeed(), daily: true });");
  assert(dom2.window.eval("run.daily") === true, "daily run flagged");
  assert(dom2.window.eval("run.ascension") === 0, "daily run ignores ascension");
  assert(dom2.window.eval("run.maxHp === HEROES[run.hero].hp"), "daily run normalizes the loadout");
  assert(dom2.window.eval("dailySeed() === dailySeed()"), "daily seed is stable");
  dom2.window.eval("endRun('Test du défi du jour');");
  assert(dom2.window.eval("S.meta.history[0].daily === true"), "daily run archived");
  doc2.querySelector("[data-act='closeOverlay']").click();
  dom2.window.eval("startDaily();");
  assert(doc2.querySelectorAll("[data-act='pickBlessing']").length === 0, "no blessings in the daily");
  doc2.querySelector("[data-act='closeOverlay']").click();

  // K3. endless mode: a floor-3 boss pushes to floor 4 instead of ending
  dom2.window.eval("startRun('blade', { seed:'ENDLESS', endless: true });");
  assert(dom2.window.eval("run.endless") === true, "endless run flagged");
  dom2.window.eval("run.floor = 3; run.reward = { boss:true, cards:['rush'], relic:null, gold:0, crystals:0 }; finishReward();");
  assert(dom2.window.eval("run !== null && run.floor === 4"), "endless continues after victory floor");
  assert(dom2.window.eval("S.meta.stats.bestFloor >= 4"), "endless raises the best floor");
  dom2.window.eval("endRun('Test du mode infini');");
  assert(dom2.window.eval("S.meta.history[0].endless === true"), "endless run archived");
  assert(dom2.window.eval("S.meta.history[0].floor") === 4, "endless depth archived");
  doc2.querySelector("[data-act='closeOverlay']").click();

  // K4. sandbox: no rewards, no history, hero restored
  const historyBeforeSandbox = dom2.window.eval("S.meta.history.length");
  dom2.window.eval("startSandbox();");
  assert(dom2.window.eval("run.sandbox") === true, "sandbox flagged");
  assert(dom2.window.eval("combat !== null"), "sandbox starts a fight");
  dom2.window.eval("combat.enemies.forEach(e => { e.hp = 0; }); checkCombatEnd();");
  assert(dom2.window.eval("run") === null, "sandbox closes without a run");
  assert(dom2.window.eval("S.meta.history.length") === historyBeforeSandbox, "sandbox adds no history");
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
  assert(dom3.window.eval("Array.isArray(S.meta.history) && S.meta.history.length === 0"), "migration initializes history");
  assert(doc3.getElementById("scr-bastion").classList.contains("active"), "migrated save opens bastion");
  dom3.window.close();

  // L. deep link: #r=SEED opens the hero picker with the shared seed
  const deepSave = JSON.stringify({ v: 2, meta: { seenIntro: true, crystals: 5 }, run: null, combat: null, screen: "bastion" });
  const dom4 = makeDom("https://wez0rhd.github.io/quiz-eclair/#r=LINK42", deepSave);
  await sleep(60);
  const doc4 = dom4.window.document;
  assert(!doc4.getElementById("overlay").hidden, "deep link opens overlay");
  assert(doc4.getElementById("overlayCard").textContent.includes("Donjon partagé"), "deep link banner");
  assert(doc4.getElementById("seedInput").value === "LINK42", "deep link seed preloaded");
  doc4.querySelector("[data-act='startRun'][data-key='blade']").click();
  assert(dom4.window.eval("run.seed") === "LINK42", "deep link run uses the shared seed");
  dom4.window.close();

  // M. local custom cards: strict validation, pool integration, clear
  const dom5 = makeDom("https://wez0rhd.github.io/quiz-eclair/", JSON.stringify({ v: 2, meta: { seenIntro: true }, run: null, combat: null, screen: "bastion" }));
  await sleep(60);
  const w5 = dom5.window;
  const modIds = w5.eval("applyCustomCards({ cards: { mod_orb: { name:'Orbe', emoji:'🔮', type:'attack', cost:1, dmg:6, target:true, rarity:'common', up:{ dmg:9 } } } }, false)");
  assert(modIds.length === 1 && w5.eval("CARDS.mod_orb.name") === "Orbe", "custom card loaded");
  assert(w5.eval("pickRewardCards(100).includes('mod_orb')"), "custom card enters the reward pool");
  w5.eval("openMods();");
  assert(!!w5.document.getElementById("modsBox"), "mods editor opens");
  w5.document.querySelector("[data-act='closeOverlay']").click();
  assert(w5.eval("(() => { try { applyCustomCards({ cards: { bad_card: { name:'<b>x</b>', emoji:'💥', type:'attack', cost:1, dmg:6, target:true, rarity:'common' } } }, false); return false; } catch (e) { return true; } })()"), "custom card markup rejected");
  w5.eval("clearCustomCards();");
  assert(w5.eval("!CARDS.mod_orb"), "custom cards cleared");
  dom5.window.close();

  const realErrors = errors.filter(e => !/Not implemented/.test(e));
  assert(realErrors.length === 0, "no JS errors: " + realErrors.join(" | "));
  console.log("SMOKE BASTION V10 OK");
})().catch(e => { console.error("SMOKE FAIL:", e.message); process.exit(1); });
