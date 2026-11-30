// กลไกเกมทั้งหมดตาม docs/RULES.md — ไม่แตะ DOM เพื่อให้ทดสอบด้วย Node ได้
'use strict';

/* global DATA */
let G = null;

const Rng = { random: Math.random };
const rand = (a, b) => a + Rng.random() * (b - a);
const chance = p => Rng.random() < p;
const pick = arr => arr[Math.floor(Rng.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Rng.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pairKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

const META = DATA.meta;
const ACT = DATA.actionsConfig;
const FACTION = Object.fromEntries(DATA.factions.map(f => [f.id, f]));
const MAIN_IDS = DATA.factions.map(f => f.id);
const NEUTRAL = DATA.neutralFactions;
const REGION = Object.fromEntries(DATA.regions.map(r => [r.id, r]));
const REGION_IDS = DATA.regions.map(r => r.id);
const THRONE_ID = DATA.regions.find(r => r.isThrone).id;
const EVENT = Object.fromEntries(DATA.events.map(e => [e.id, e]));
// ---------------------------------------------------------------- หมอกสงคราม (DATA.fogOfWar)
const FOG = DATA.fogOfWar;
// ค่าคำสั่งสอดแนมอยู่ที่ fogOfWar.scoutAction ที่เดียว แล้วแปลงเป็นรูปแบบเดียวกับแผนลับอื่น
ACT.espionage.scout = {
  ap: FOG.scoutAction.apCost, goldCost: FOG.scoutAction.goldCost, influenceCost: 0, baseChance: FOG.scoutAction.successRate,
  failDetectChance: FOG.scoutAction.failDetectChance, failRelationPenalty: FOG.scoutAction.failRelationPenalty, revealTurns: FOG.scoutAction.revealTurns,
};
ACT.espionage.assassinateAdvisor = { ...DATA.advancedSystems.council.assassinate, influenceCost: 0 };
const ESPIONAGE_TYPES = ['scout', 'burnGranary', 'sabotageWall', 'inciteRevolt', 'spreadRumors', 'assassinate', 'assassinateAdvisor'];

const isNeutral = id => !FACTION[id];
// ความสามารถเฉพาะตระกูล (DATA.factions[].ability) — มรกต: จ้างทหารรับจ้าง · เพลิงสุริยา: กบฏไร้ธง
const abilityOf = (id, abilityId) => { const a = FACTION[id] && FACTION[id].ability; return a && (!abilityId || a.id === abilityId) ? a : null; };
const factionName = id => (FACTION[id] ? FACTION[id].nameTh : NEUTRAL[id].nameTh);
const shortName = id => (FACTION[id] ? FACTION[id].shortName : NEUTRAL[id].nameTh);
const factionColor = id => (FACTION[id] ? FACTION[id].color : NEUTRAL[id].color);

// ---------------------------------------------------------------- ระบบขั้นสูง (DATA.advancedSystems)
const ADV = DATA.advancedSystems;
const REP = ADV.reputation;
const COUNCIL_ROLES = Object.keys(ADV.council.roles);
const REP_TIER_NAME = { honor: 'ผู้ทรงธรรม', neutral: 'เป็นกลาง', dread: 'ทรราช' };

// ---------- 1) สายเสบียง: เมืองที่ลากเส้นผ่านเมืองเรา/พันธมิตร (ถนนหรือทะเล) กลับเมืองหลวงไม่ได้ = ถูกตัดขาด
function initialCapital(id) {
  const r = DATA.regions.find(x => x.isCapital && !x.isThrone && x.initialOwner === id);
  return r ? r.id : null;
}
function supplyReach(id, capitalId, exclude = null) {
  const seen = new Set([capitalId]);
  const q = [capitalId];
  while (q.length) {
    const cur = q.shift();
    REGION[cur].neighbors.concat(REGION[cur].seaNeighbors).forEach(n => {
      if (seen.has(n) || n === exclude) return;
      const o = R(n).owner;
      if (o === id || isAllied(id, o)) { seen.add(n); q.push(n); }
    });
  }
  return seen;
}
function updateSupplyLines() {
  if (!G) return;
  const before = Object.fromEntries(REGION_IDS.map(rid => [rid, !!R(rid).isolated]));
  REGION_IDS.forEach(rid => { R(rid).isolated = false; });
  if (!ADV.supplyLines.enabled) return;
  aliveMain().forEach(id => {
    const f = F(id), mine = regionsOf(id);
    if (!mine.length) return;
    // เมืองหลวงแตก → ย้ายไปเมืองที่ทหารมากที่สุด
    if (!f.capitalId || R(f.capitalId).owner !== id) {
      const old = f.capitalId;
      f.capitalId = mine.slice().sort((a, b) => b.troops - a.troops)[0].id;
      if (old) addLog(`🏛 ${factionName(id)}ย้ายเมืองหลวงไป ${REGION[f.capitalId].name}`, id === G.player ? 'warn' : '', [id]);
    }
    const reach = supplyReach(id, f.capitalId);
    mine.forEach(r => {
      r.isolated = !reach.has(r.id);
      if (r.isolated && !before[r.id] && id === G.player) addLog(`⛓ ${REGION[r.id].name} ถูกตัดขาดจากเมืองหลวง! รายได้ลดครึ่ง เกณฑ์ทหารไม่ได้`, 'bad', [id]);
    });
  });
}
// ถ้ายึดเมือง targetId ได้ จะมีเมืองของ owner ถูกตัดขาดเพิ่มกี่เมือง (AI ใช้เล็งตัดสายเสบียง)
function isolationIfLost(owner, targetId) {
  if (isNeutral(owner) || !ADV.supplyLines.enabled) return 0;
  const f = F(owner);
  const others = regionsOf(owner).filter(r => r.id !== targetId);
  if (!others.length) return 0;
  if (targetId === f.capitalId) return Math.max(0, others.length - 1);
  const reach = supplyReach(owner, f.capitalId, targetId);
  return others.filter(r => !r.isolated && !reach.has(r.id)).length;
}

// ---------- 2) เกียรติยศ vs ทรราช
function repTier(id) {
  if (isNeutral(id)) return 'neutral';
  const v = F(id).reputation || 0;
  return v >= REP.honorThreshold ? 'honor' : v <= REP.dreadThreshold ? 'dread' : 'neutral';
}
function addRep(id, delta) {
  if (isNeutral(id) || !delta) return;
  const f = F(id), before = repTier(id);
  f.reputation = clamp((f.reputation || 0) + delta, REP.min, REP.max);
  const after = repTier(id);
  if (before !== after) {
    const txt = after === 'honor' ? 'ได้รับการยกย่องเป็นผู้ทรงธรรม' : after === 'dread' ? 'ถูกขนานนามว่าทรราช' : 'กลับมามีชื่อเสียงเป็นกลาง';
    addLog(`${after === 'dread' ? '💀' : '🕊'} ${factionName(id)}${txt}`, id === G.player ? (after === 'dread' ? 'warn' : 'good') : '', [id]);
  }
}

// ---------- 4) สภาที่ปรึกษา 3 ตำแหน่ง
function newCouncil() { return Object.fromEntries(COUNCIL_ROLES.map(r => [r, { status: 'active', readyTurn: 0 }])); }
function advisorActive(id, role) { return !!id && !isNeutral(id) && F(id).council && F(id).council[role].status === 'active'; }
function advisorVacant(id, role) { return !!id && !isNeutral(id) && F(id).council && F(id).council[role].status !== 'active'; }

// ค่าเริ่มต้นของตระกูลสำหรับระบบขั้นสูง (เกมใหม่และแปลงเซฟเก่า)
function advFactionDefaults(id) {
  return { capitalId: initialCapital(id), reputation: 0, council: newCouncil(), decreeCooldown: 0, brandedTurns: 0, freeScoutYear: 0, mercsHiredTurn: 0 };
}

// ---------------------------------------------------------------- ข่าวกรอง 3 ระดับ: 0 = หมอกทึบ, 1 = ข่าวชายแดน, 2 = ข่าวชัด
// ui.js และ ai.js ต้องอ่านข้อมูลเมืองของคนอื่นผ่าน getVisibleRegionInfo() เท่านั้น (บอทห้ามมองทะลุหมอก)
function intelTurns(viewerId, regionId) { return (G.intel && G.intel[viewerId] && G.intel[viewerId][regionId]) || 0; }
function revealIntel(viewerId, regionId, turns) {
  if (isNeutral(viewerId)) return;
  if (!G.intel[viewerId]) G.intel[viewerId] = {};
  G.intel[viewerId][regionId] = Math.max(intelTurns(viewerId, regionId), turns);
}
function getIntelLevel(viewerId, regionId) {
  if (!FOG.enabled) return 2;
  const r = R(regionId);
  if (r.owner === viewerId) return 2;
  if (!isNeutral(r.owner) && !isNeutral(viewerId) && isAllied(viewerId, r.owner)) return 2;
  if (intelTurns(viewerId, regionId) > 0) return 2;
  const near = REGION[regionId].neighbors.concat(REGION[regionId].seaNeighbors).some(n =>
    R(n).owner === viewerId || (FOG.scoutAction.revealNeighborsAsScouted && intelTurns(viewerId, n) > 0));
  return near ? 1 : 0;
}
function troopBand(troops) { return FOG.troopBands.find(b => troops <= b.max) || FOG.troopBands[FOG.troopBands.length - 1]; }
function getVisibleRegionInfo(viewerId, regionId) {
  const r = R(regionId), level = getIntelLevel(viewerId, regionId);
  const base = { level, owner: r.owner, intelTurns: intelTurns(viewerId, regionId) };
  // ฝ่ายอิสระปักหลักเสมอ (เป็นกติกาที่ทุกคนรู้)
  const publicStance = isNeutral(r.owner) ? 'hold' : null;
  if (level === 2) {
    return { ...base, troopsText: String(r.troops), troopsEst: r.troops, troopsMin: r.troops, troopsMax: r.troops,
      wall: r.wall, effWall: effectiveWall(null, r), defenseStance: effectiveStance(r), unrest: isNeutral(r.owner) ? null : r.unrest };
  }
  if (level === 1) {
    const band = troopBand(r.troops), i = FOG.troopBands.indexOf(band);
    return { ...base, troopsText: band.label, troopsEst: band.aiEstimate, troopsMin: i ? FOG.troopBands[i - 1].max + 1 : 1,
      troopsMax: i === FOG.troopBands.length - 1 ? null : band.max, wall: r.wall, effWall: r.wall, defenseStance: publicStance, unrest: null };
  }
  return { ...base, troopsText: '?', troopsEst: FOG.fogTroopEstimate, troopsMin: null, troopsMax: null,
    wall: null, effWall: null, defenseStance: publicStance, unrest: null };
}

// ---------------------------------------------------------------- สร้างเกม
// ฟิลด์ระบบแผนรบประจำเมือง และสถิติ (ใช้ทั้งเกมใหม่และแปลงเซฟเก่า)
const REGION_TACTIC_DEFAULTS = { defenseStance: 'hold', scorchedTurns: 0, fortBrokenTurns: 0, cannotHoldTurns: 0, mercs: 0, mercTurns: 0 };
function tacticStateDefaults() {
  return {
    intel: {},           // intel[ผู้มอง][เมือง] = จำนวนฤดูที่สายลับยังส่องอยู่ (หมอกแยกของใครของมัน)
    playerTactics: [],
    tacticStats: Object.fromEntries(Object.keys(DATA.combatTactics.attack).map(k => [k, { used: 0, won: 0 }])),
    stanceStats: Object.fromEntries(Object.keys(DATA.combatTactics.defense).map(k => [k, { used: 0, held: 0 }])),
  };
}
function newGame(playerId, difficulty = 'normal') {
  const factions = {};
  DATA.factions.forEach(f => {
    factions[f.id] = {
      id: f.id, isPlayer: f.id === playerId, alive: true, eliminated: false,
      gold: META.startingResources.gold, food: META.startingResources.food, influence: META.startingResources.influence,
      leaderName: f.leaderName, leaderDeadTurns: 0,
      ...advFactionDefaults(f.id),
      taxLevyUsed: false, blackMarketUsed: false, espionageTargetsUsed: [], goldIncomePenalty: 0,
      buffs: { assassinResist: 0, assassinResistAmount: 0, nextEspionageBonus: 0, betrayalPrep: 0, secretTunnel: 0 },
      offerCooldown: 0, leadersLost: 0,
    };
  });
  const regions = {};
  DATA.regions.forEach(r => {
    regions[r.id] = {
      id: r.id, owner: r.initialOwner, troops: r.initialTroops, wall: r.wallLevel, unrest: 0,
      baseGold: r.baseGold, capturedThisTurn: false, wallSabotagedTurns: 0, goldBlockedThisTurn: false,
      ...REGION_TACTIC_DEFAULTS,
    };
  });
  const relations = {};
  MAIN_IDS.forEach(a => MAIN_IDS.forEach(b => { if (a < b) relations[pairKey(a, b)] = 0; }));
  DATA.initialRelations.forEach(r => { relations[pairKey(r.a, r.b)] = r.value; });

  G = {
    saveVersion: META.saveVersion, turn: 1, difficulty, player: playerId,
    factions, regions, relations, alliances: {}, marriages: {},
    throneHolder: null, throneHoldSeasons: 0,
    ap: META.apPerTurn, pendingOffers: [], currentEvent: null,
    recentEvents: [], usedOnceEvents: [],
    seasonLog: [], log: [], chronicle: [], powerHistory: [],
    over: false, result: null, stats: { battlesWon: 0, battlesLost: 0, plotsSucceeded: 0 },
    ...tacticStateDefaults(),
    allianceSince: {},
    advStats: { decrees: 0, advisorsKilled: 0, isolatedSeasons: 0 },
  };
  updateSupplyLines();
  recordPower(0);
  addLog(`ปีที่ 1 ฤดูใบไม้ผลิ — ${META.introLore}`, 'big');
  addChronicle(`${FACTION[playerId].leaderName} แห่ง${FACTION[playerId].nameTh} ประกาศอ้างสิทธิ์เหนือบัลลังก์`);
  return G;
}

// ---------------------------------------------------------------- ตัวช่วยสถานะ
const F = id => G.factions[id];
const R = id => G.regions[id];
const season = () => DATA.seasons[(G.turn - 1) % 4];
const year = () => Math.floor((G.turn - 1) / 4) + 1;
const diff = () => DATA.difficulties[G.difficulty];
const regionsOf = id => REGION_IDS.filter(r => G.regions[r].owner === id).map(R);
const troopsOf = id => regionsOf(id).reduce((s, r) => s + r.troops, 0);
const aliveMain = () => MAIN_IDS.filter(id => G.factions[id].alive);
const rel = (a, b) => (a === b ? 100 : isNeutral(a) || isNeutral(b) ? 0 : G.relations[pairKey(a, b)]);
function addRel(a, b, d) {
  if (a === b || isNeutral(a) || isNeutral(b)) return;
  const k = pairKey(a, b);
  G.relations[k] = clamp(Math.round(G.relations[k] + d), -100, 100);
}
const isAllied = (a, b) => a !== b && !!G.alliances[pairKey(a, b)];
// สร้าง/ยกเลิกพันธมิตร: จำวันเริ่ม (นับปีที่รักษาสัญญา) และคำนวณสายเสบียงใหม่
function formAlliance(a, b) { const k = pairKey(a, b); G.alliances[k] = true; G.allianceSince[k] = G.turn; updateSupplyLines(); }
function dropAlliance(a, b) { const k = pairKey(a, b); delete G.alliances[k]; delete G.allianceSince[k]; updateSupplyLines(); }
const alliesOf = id => aliveMain().filter(o => isAllied(id, o));
const leaderDead = id => !isNeutral(id) && F(id).leaderDeadTurns > 0;

function addLog(text, cls = '', involves = []) {
  const entry = { text, cls, turn: G.turn };
  G.log.unshift(entry);
  if (G.log.length > 300) G.log.pop();
  if (involves.includes(G.player) || cls === 'big') G.seasonLog.push(entry);
}
function addChronicle(text) { G.chronicle.push({ turn: G.turn, year: year(), season: season().nameTh, text }); }

// ---------------------------------------------------------------- ราคา/ค่าต่าง ๆ
function recruitGoldCost(id) {
  const disc = advisorActive(id, 'treasurer') ? 1 - ADV.council.roles.treasurer.recruitDiscount : 1;
  return Math.round(ACT.recruit.goldCost * FACTION[id].bonuses.recruitGoldMult * disc);
}
function wallCost(id, region) {
  const next = region.wall + 1;
  if (next > ACT.upgradeWall.maxLevel) return null;
  return Math.round(ACT.upgradeWall.costsByNextLevel[next] * FACTION[id].bonuses.wallCostMult);
}
function freeScoutAvailable(id) { return advisorActive(id, 'spymaster') && F(id).freeScoutYear !== year(); }
function espionageCost(id, type) {
  const c = ACT.espionage[type];
  if (type === 'scout' && freeScoutAvailable(id)) return { gold: 0, influence: 0, free: true }; // หัวหน้าสายลับ: สอดแนมฟรีปีละครั้ง
  return { gold: Math.floor(c.goldCost * FACTION[id].bonuses.espionageCostMult), influence: c.influenceCost };
}
function espionageChance(actor, type, targetFaction) {
  const c = ACT.espionage[type];
  let p = c.baseChance + FACTION[actor].bonuses.espionageChanceBonus + F(actor).buffs.nextEspionageBonus;
  const sm = ADV.council.roles.spymaster;
  if (advisorActive(actor, 'spymaster')) p += sm.spyBonus;
  if (targetFaction && advisorVacant(targetFaction, 'spymaster')) p += sm.vacantSpyVuln; // ไม่มีหัวหน้าสายลับคอยกัน
  if (type === 'assassinate' && targetFaction && F(targetFaction).buffs.assassinResist > 0) p -= F(targetFaction).buffs.assassinResistAmount;
  return clamp(p, 0.05, 0.95);
}

// ---------------------------------------------------------------- เศรษฐกิจ
function incomeOf(id) {
  const f = F(id), fac = FACTION[id], s = season();
  const isAI = !f.isPlayer;
  const aiMult = isAI ? diff().aiIncomeMult : 1;
  const rs = regionsOf(id);
  let gold = 0, food = 0;
  rs.forEach(r => {
    const uf = 1 - r.unrest * 0.005;
    if (r.scorchedTurns > 0) return; // เมืองที่ถูกเผา: ไม่มีผลผลิต
    const iso = r.isolated ? ADV.supplyLines.isolatedYieldMult : 1; // ถูกตัดขาด: ผลผลิตครึ่งเดียว
    if (!r.goldBlockedThisTurn) gold += r.baseGold * s.goldMult * uf * fac.bonuses.goldIncomeMult * iso;
    food += REGION[r.id].baseFood * s.foodMult * uf * iso;
  });
  const allies = alliesOf(id).length;
  const tr = ADV.council.roles.treasurer;
  gold *= advisorActive(id, 'treasurer') ? 1 + tr.goldBonus : 1 + tr.vacantPenalty;
  gold = (gold * (1 - f.goldIncomePenalty) + allies * 5) * aiMult;
  food *= aiMult;
  const troops = rs.reduce((t, r) => t + r.troops, 0);
  // ค่าจ้างทหารรับจ้าง (มรกต) คิดตามสัญญาที่ยังเหลือ
  const ma = abilityOf(id, 'mercenaries');
  const upMerc = ma ? rs.reduce((t, r) => t + (r.mercTurns > 0 ? ma.upkeepGold * (r.mercs / ma.troops) : 0), 0) : 0;
  const upGold = troops * 0.05 + upMerc;
  // ทหารที่ตั้งอยู่ในเมืองที่ถูกเผากินเสบียงเพิ่ม 1.5 เท่า
  const scorchedTroops = rs.reduce((t, r) => t + (r.scorchedTurns > 0 ? r.troops : 0), 0);
  const upFood = (troops + scorchedTroops * (TAC.defense.scorched.scorchedUpkeepMult - 1)) * 0.10 * s.foodUpkeepMult;
  const influence = Math.floor(2 + 0.5 * rs.length + (R(THRONE_ID).owner === id ? 5 : 0));
  return {
    grossGold: Math.round(gold), grossFood: Math.round(food), upGold: Math.round(upGold), upFood: Math.round(upFood),
    gold: Math.round(gold - upGold), food: Math.round(food - upFood), influence, allies, upMerc: Math.round(upMerc),
  };
}

function desert(id, pct) {
  let lost = 0;
  regionsOf(id).forEach(r => {
    const l = Math.min(r.troops - 1, Math.floor(r.troops * pct));
    r.troops -= l; lost += l;
    r.unrest = clamp(r.unrest + 10, 0, 100);
  });
  return lost;
}

// ---------------------------------------------------------------- เส้นทาง
// เป้าหมายการบุกจากเมือง from: เพื่อนบ้านทางบก, ทางทะเล, และเมืองที่ไปถึงได้โดยเดินผ่านดินแดนพันธมิตร 1 เมือง
function attackTargets(id, fromId) {
  const out = [];
  const seen = new Set();
  const add = (target, via, sea) => {
    if (seen.has(target)) return;
    const owner = R(target).owner;
    if (owner === id) return;
    seen.add(target);
    out.push({ target, via, sea, betrayal: isAllied(id, owner) });
  };
  REGION[fromId].neighbors.forEach(n => add(n, null, false));
  REGION[fromId].seaNeighbors.forEach(n => add(n, null, true));
  REGION[fromId].neighbors.forEach(n => {
    const owner = R(n).owner;
    if (!isAllied(id, owner)) return;
    REGION[n].neighbors.forEach(m => {
      if (m === fromId || seen.has(m)) return;
      const o2 = R(m).owner;
      if (o2 === id || o2 === owner) return;  // ห้ามบุกเมืองของพันธมิตรที่เราเดินผ่าน
      add(m, n, false);
    });
  });
  return out;
}
function moveTargets(id, fromId) {
  const out = [];
  REGION[fromId].neighbors.forEach(n => { if (R(n).owner === id) out.push({ target: n, sea: false }); });
  REGION[fromId].seaNeighbors.forEach(n => { if (R(n).owner === id) out.push({ target: n, sea: true }); });
  return out;
}
function seaCost(id, sea) { return sea && !FACTION[id].bonuses.freeSeaCrossing ? META.seaCrossingCost : 0; }

// ---------------------------------------------------------------- การรบ: 3 แผนบุก × 3 แผนรับ (DATA.combatTactics)
const TAC = DATA.combatTactics;
const ATTACK_TACTICS = Object.keys(TAC.attack);    // assault, flank, siege
const DEFENSE_STANCES = Object.keys(TAC.defense);  // hold, ambush, scorched
const tacticDiff = () => TAC.difficulty[G.difficulty];
const MATCHUP_TEXT = { atk_win: 'บุกชนะทาง!', def_win: 'รับชนะทาง!', neutral: 'สูสี' };

function attackMult(attacker, betrayal, defender = null) {
  let m = 1 + FACTION[attacker].bonuses.attackMultBonus + (betrayal ? ACT.betrayal.attackBonus : 0) - (leaderDead(attacker) ? 0.1 : 0);
  const g = ADV.council.roles.general;
  if (advisorActive(attacker, 'general')) m += g.atkBonus; else if (advisorVacant(attacker, 'general')) m += g.vacantPenalty;
  // ทุกตระกูลได้โบนัสเมื่อตีตระกูลที่ถูกตราหน้ากบฏแผ่นดิน
  if (defender && defender !== attacker && !isNeutral(defender) && F(defender).brandedTurns > 0) m += ADV.royalDecrees.list.brandTraitor.atkBonusAgainst;
  return m;
}
function effectiveWall(attacker, region) {
  if (region.fortBrokenTurns > 0) return 0; // ป้อมพังจากการล้อมตัดเสบียง
  if (region.id === THRONE_ID && attacker && !isNeutral(attacker) && F(attacker).buffs.secretTunnel > 0) return 0;
  return Math.max(0, region.wall - (region.wallSabotagedTurns > 0 ? 1 : 0));
}
// ทิ้งเมืองได้เฉพาะเมื่อมีเมืองของตัวเองติดกันทางบกให้ถอยไป
function canScorch(region) {
  const o = region.owner;
  if (isNeutral(o)) return false;
  return REGION[region.id].neighbors.some(n => R(n).owner === o);
}
function holdBlocked(region) { return region.cannotHoldTurns > 0 || region.fortBrokenTurns > 0; }
// แผนรับที่มีผลจริงเมื่อถูกบุก (ฝ่ายอิสระปักหลักเสมอ)
function effectiveStance(region) {
  if (isNeutral(region.owner)) return 'hold';
  let s = region.defenseStance || 'hold';
  if (s === 'scorched' && !canScorch(region)) s = 'hold';
  if (s === 'hold' && holdBlocked(region)) s = 'ambush';
  return s;
}
// stance = null คือสูตรเดิมไม่คิดแผน (ใช้ประเมินคร่าว ๆ)
function defenseMult(region, attacker, betrayal, stance = null) {
  const d = region.owner;
  const ds = stance && TAC.defense[stance];
  const fortMult = ds && ds.fortMult != null ? ds.fortMult : 1;
  let m = 1.1 + 0.3 * effectiveWall(attacker, region) * fortMult + (region.id === THRONE_ID ? 0.15 : 0) + (ds && ds.flatDef ? ds.flatDef : 0);
  if (!isNeutral(d)) {
    m += FACTION[d].bonuses.defenseMultBonus;
    if (leaderDead(d)) m -= 0.1;
    if (betrayal && F(d).buffs.betrayalPrep > 0) m += 0.15;
  }
  return m;
}
function matchupOf(tactic, stance) {
  return TAC.matchups[`${tactic}_${stance}`] || { tag: 'neutral', atkMod: 0, atkLossMod: 0, defLossMod: 0 };
}
function tacticAttackMult(attacker, betrayal, tactic, stance, defender = null) {
  const tb = (tactic === 'assault' || tactic === 'flank') && advisorActive(attacker, 'general') ? ADV.council.roles.general.tacticBonus : 0;
  return attackMult(attacker, betrayal, defender) * (TAC.attack[tactic].atkMult + tb) * (1 + (matchupOf(tactic, stance).atkMod || 0));
}
function tacticLossMults(tactic, stance) {
  const AT = TAC.attack[tactic], m = matchupOf(tactic, stance), DS = TAC.defense[stance] || {};
  const winter = season().id === 'winter' && AT.winterExtraLoss ? 1 + AT.winterExtraLoss : 1;
  return {
    atk: AT.atkLossMult * (1 + (m.atkLossMod || 0)) * winter,
    def: AT.defLossMult * (DS.defLossMult != null ? DS.defLossMult : 1) * (1 + (m.defLossMod || 0)),
    winter: winter > 1,
  };
}
// tactic/stance ไม่ใส่ = ประเมินแบบเดิม · ใส่ = ประเมินตามแผน (ไม่รู้แผนรับให้สมมติว่า hold)
function battlePreview(attacker, targetId, troops, tactic = null, stance = null) {
  const t = R(targetId);
  const betrayal = isAllied(attacker, t.owner);
  if (tactic && stance === 'scorched') {
    const mu = matchupOf(tactic, 'scorched');
    const left = Math.round(troops * (1 - (mu.trapLoss || 0)));
    return { atk: left, def: 0, ratio: Infinity, verdict: 'strong', betrayal, empty: true, tag: mu.tag, trapLoss: mu.trapLoss || 0 };
  }
  const st = tactic ? (stance || 'hold') : null;
  const atk = troops * (tactic ? tacticAttackMult(attacker, betrayal, tactic, st, t.owner) : attackMult(attacker, betrayal, t.owner));
  const def = t.troops * defenseMult(t, attacker, betrayal, st);
  const ratio = def <= 0 ? Infinity : atk / def;
  const verdict = ratio >= 1.35 ? 'strong' : ratio >= 1.05 ? 'edge' : ratio >= 0.8 ? 'even' : 'weak';
  return { atk: Math.round(atk), def: Math.round(def), ratio, verdict, betrayal, tag: tactic ? matchupOf(tactic, st).tag : null };
}

function betray(traitor, victim) {
  const b = ACT.betrayal;
  dropAlliance(traitor, victim);
  addRep(traitor, REP.changes.betrayal);
  addRel(traitor, victim, b.victimRelationPenalty);
  F(traitor).influence = Math.max(0, F(traitor).influence + b.influencePenalty);
  aliveMain().forEach(o => { if (o !== traitor && o !== victim) addRel(traitor, o, b.globalRelationPenalty); });
  addLog(`🗡 การทรยศ! ${factionName(traitor)} หักหลังพันธมิตร ${factionName(victim)} ทั่วแผ่นดินต่างประณาม`, 'big', [traitor, victim]);
  addChronicle(`${factionName(traitor)} ทรยศ${factionName(victim)}`);
}

function setOwner(region, newOwner) {
  const old = region.owner;
  region.owner = newOwner;
  if (old !== newOwner) resetRegionTactics(region);
  if (old !== newOwner) updateSupplyLines();
  if (region.id === THRONE_ID && old !== newOwner) { G.throneHoldSeasons = 0; G.throneHolder = isNeutral(newOwner) ? null : newOwner; }
  return old;
}
// เมืองเปลี่ยนมือ: แผนรับกลับเป็นปักหลัก และข่าวกรองเก่าหมดอายุ
function resetRegionTactics(region) {
  region.defenseStance = 'hold';
  region.cannotHoldTurns = 0;
  region.mercs = 0; region.mercTurns = 0; // ทหารรับจ้างไม่สู้ให้เจ้าของใหม่
}

function eliminateIfEmpty(id) {
  if (isNeutral(id)) return;
  const f = F(id);
  if (f.alive && regionsOf(id).length === 0) {
    f.alive = false; f.eliminated = true;
    Object.keys(G.alliances).forEach(k => { if (k.split('|').includes(id)) { delete G.alliances[k]; delete G.allianceSince[k]; } });
    updateSupplyLines();
    addLog(`☠ ${factionName(id)} ล่มสลาย! ธงของพวกเขาถูกเผาเป็นเถ้าธุลี`, 'big', [id]);
    addChronicle(`${factionName(id)} ล่มสลาย`);
  }
}

// คืนรายงานการรบเพื่อแสดงผล
function resolveAttack(attacker, fromId, targetId, troops, tactic = 'assault') {
  const from = R(fromId), to = R(targetId);
  const defender = to.owner;
  if (!TAC.attack[tactic]) tactic = 'assault';
  troops = clamp(Math.floor(troops), 1, from.troops - 1);
  const stance = effectiveStance(to);
  const betrayal = isAllied(attacker, defender);
  if (betrayal) betray(attacker, defender);
  else if (!isNeutral(defender)) addRel(attacker, defender, -20);

  const AT = TAC.attack[tactic];
  const m = matchupOf(tactic, stance);
  const am = tacticAttackMult(attacker, betrayal, tactic, stance, defender);
  const dm = defenseMult(to, attacker, betrayal, stance);
  const loss = tacticLossMults(tactic, stance);
  // ทรราชข่มขวัญ: อีกฝ่ายเสียทหารเพิ่ม
  if (repTier(attacker) === 'dread') loss.def *= 1 + REP.dread.enemyCasualtyBonus;
  if (repTier(defender) === 'dread') loss.atk *= 1 + REP.dread.enemyCasualtyBonus;
  if (to.id === THRONE_ID && F(attacker).buffs.secretTunnel > 0) {
    F(attacker).buffs.secretTunnel = 0;
    addLog(`🕳 ทัพ${factionName(attacker)} ลอบเข้าทางท่อระบายน้ำ กำแพงนครบัลลังก์ไร้ความหมาย`, 'big', [attacker]);
  }
  from.troops -= troops;
  const report = {
    attacker, defender, fromId, targetId, sent: troops, defTroops: to.troops, betrayal, tactic, stance, tag: m.tag,
    win: false, captured: false, raid: null, atkLoss: 0, defLoss: 0, plunderGold: 0, plunderFood: 0, returned: 0,
    trapLoss: 0, retreated: 0, retreatTo: null, foodBurned: 0, fortBroken: false, winterLoss: loss.winter,
  };
  const tn = AT.name, sn = TAC.defense[stance].name;
  const cls = attacker === G.player ? 'good' : defender === G.player ? 'bad' : '';
  const clsLose = attacker === G.player ? 'bad' : defender === G.player ? 'good' : '';

  if (stance === 'scorched') {
    // ฝ่ายรับทิ้งเมือง: ถอยทัพไปเมืองข้างเคียงที่มีทหารมากที่สุด เผาเสบียงและวางกับดักไฟ
    // แล้วกองที่ถอยออกไปตีกลับทันทีถ้าทัพที่ยึดเมืองร้างอ่อนแรงพอ
    const SD = TAC.defense.scorched;
    const back = REGION[targetId].neighbors.map(R).filter(r => r.owner === defender).sort((a, b) => b.troops - a.troops)[0];
    report.retreated = Math.floor(to.troops * SD.retreatRate);
    report.defLoss = to.troops - report.retreated;
    back.troops += report.retreated;
    report.retreatTo = back.id;
    F(defender).influence = Math.max(0, F(defender).influence - SD.influenceCost);
    addRep(defender, REP.changes.scorchedEarth);
    report.trapLoss = report.atkLoss = Math.min(troops - 1, Math.floor(troops * (m.trapLoss || 0)));
    let occupiers = Math.max(1, troops - report.atkLoss);
    setOwner(to, attacker);
    to.troops = occupiers;
    to.scorchedTurns = SD.scorchedTurns;
    // ตีกลับ: ใช้เฉพาะทหารที่ถอยออกไป เมืองถูกเผาจึงไม่มีกำแพงให้ผู้ยึดใช้
    const counter = Math.min(report.retreated, back.troops - 1);
    let retaken = false;
    if (counter > 0) {
      const cPow = counter * attackMult(defender, false, attacker) * SD.counterMult * rand(...TAC.battleRoll);
      const oPow = occupiers * 1.0 * rand(...TAC.battleRoll);
      report.counterSent = counter;
      if (cPow >= oPow) {
        const cLoss = Math.min(counter - 1, Math.round(counter * clamp((oPow / cPow) * 0.65, 0.05, 0.70)));
        report.atkLoss += occupiers; report.defLoss += cLoss;
        back.troops -= counter;
        setOwner(to, defender);
        to.troops = counter - cLoss;
        to.scorchedTurns = SD.scorchedTurns;
        retaken = true;
      } else {
        const oLoss = Math.min(occupiers - 1, Math.round(occupiers * clamp((cPow / oPow) * 0.65, 0.05, 0.70)));
        const back2 = Math.round(counter * rand(0.15, 0.35));
        report.defLoss += counter - back2; report.atkLoss += oLoss;
        back.troops -= counter - back2;
        to.troops = occupiers - oLoss;
      }
    }
    report.counterWon = retaken;
    report.win = !retaken; report.captured = !retaken;
    if (!retaken) { to.unrest = 40; to.capturedThisTurn = true; }
    addLog(retaken
      ? `🔥 ${factionName(defender)}ทิ้ง <b>${REGION[targetId].name}</b> วางกับดักไฟ แล้วตีกลับยึดคืนได้ — ${factionName(attacker)}เสียทัพทั้งกอง (${report.atkLoss})`
      : `🔥 ${factionName(defender)}ทิ้ง <b>${REGION[targetId].name}</b> เผาเสบียงแล้วถอยไป ${REGION[back.id].name} — ${factionName(attacker)}ได้เมืองร้าง เสียทหาร ${report.atkLoss}${report.counterSent ? ' (ต้านการตีกลับได้)' : ''}`,
      retaken ? clsLose : cls, [attacker, defender]);
  } else {
    if (to.troops <= 0) {
      report.win = true; report.captured = true;
    } else {
      const atkPower = troops * am * rand(...TAC.battleRoll);
      const defPower = to.troops * dm * rand(...TAC.battleRoll);
      report.atkPower = Math.round(atkPower); report.defPower = Math.round(defPower);
      if (AT.noCapture) {
        // ล้อมตัดเสบียง: ปะทะเบา ไม่ยึดเมือง (เว้นฝ่ายรับตายหมด) ทัพที่เหลือกลับเมืองต้นทาง
        report.atkLoss = Math.min(troops, Math.round(troops * clamp((defPower / atkPower) * 0.65, 0.05, 0.70) * loss.atk));
        report.defLoss = Math.min(to.troops, Math.round(to.troops * clamp((atkPower / defPower) * 0.65, 0.05, 0.75) * loss.def));
        to.troops -= report.defLoss;
        // เผาเสบียงสำเร็จเมื่อพลังล้อมถึงเกณฑ์ และไม่ถูกโฉบค่ายตีแตกก่อน
        // ซุ่มตีสวนโฉบค่ายล้อมได้เสมอไม่ว่าทัพล้อมใหญ่แค่ไหน (raidCap = โอกาสเผาสำเร็จสูงสุดของคู่แผนนั้น)
        report.raid = atkPower >= defPower * AT.raidThreshold && chance(m.raidCap != null ? m.raidCap : 1);
        if (to.troops <= 0 && troops - report.atkLoss >= 1) { report.win = true; report.captured = true; } else {
          to.troops = Math.max(1, to.troops);
          report.returned = troops - report.atkLoss;
          from.troops += report.returned;
        }
        if (report.raid) {
          report.win = true;
          if (!isNeutral(defender)) {
            report.foodBurned = Math.min(F(defender).food, AT.foodBurn);
            F(defender).food -= report.foodBurned;
            to.unrest = clamp(to.unrest + AT.unrestAdd, 0, 100);
          }
          to.fortBrokenTurns = Math.max(to.fortBrokenTurns || 0, AT.fortBreakTurns);
          report.fortBroken = true;
        }
        if (!report.captured) {
          addLog(report.raid
            ? `🔥 ${factionName(attacker)}${tn}ที่ <b>${REGION[targetId].name}</b> — ${MATCHUP_TEXT.atk_win} เผาเสบียง ${report.foodBurned} ป้อมพัง 1 ฤดู (เสียทหาร ${report.atkLoss})`
            : `⚡ ${factionName(defender)}${sn} โฉบค่ายล้อมของ${factionName(attacker)}ที่ <b>${REGION[targetId].name}</b> — ${MATCHUP_TEXT.def_win} (ผู้บุกเสีย ${report.atkLoss})`,
          report.raid ? cls : clsLose, [attacker, defender]);
        }
      } else if (atkPower >= defPower) {
        report.win = true; report.captured = true;
        report.atkLoss = Math.min(troops - 1, Math.round(troops * clamp((defPower / atkPower) * 0.65, 0.05, 0.70) * loss.atk));
      } else {
        report.defLoss = Math.min(to.troops - 1, Math.round(to.troops * clamp((atkPower / defPower) * 0.65, 0.05, 0.75) * loss.def));
        to.troops -= report.defLoss;
        report.returned = Math.min(troops, Math.round(troops * rand(0.10, 0.30) * clamp(2 - loss.atk, 0.2, 1.5)));
        report.atkLoss = troops - report.returned;
        from.troops += report.returned;
      }
    }
    if (report.captured) {
      report.defLoss = Math.max(report.defLoss, to.troops);
      setOwner(to, attacker);
      to.troops = Math.max(1, troops - report.atkLoss);
      to.unrest = 40;
      to.capturedThisTurn = true;
      if (to.wall > 0 && chance(0.5)) { to.wall--; report.wallDamaged = true; }
      const b = FACTION[attacker].bonuses;
      report.plunderGold = Math.floor(to.baseGold * b.plunderGoldMult);
      report.plunderFood = b.plunderBonusFood;
      F(attacker).gold += report.plunderGold;
      F(attacker).food += report.plunderFood;
      addLog(`⚔ ${factionName(attacker)}${tn}ยึด <b>${REGION[targetId].name}</b> จาก${factionName(defender)}${m.tag !== 'neutral' ? ` (${MATCHUP_TEXT[m.tag]})` : ''} เสียทหาร ${report.atkLoss}, ปล้นได้ ${report.plunderGold} ทอง${report.plunderFood ? ` และเสบียง ${report.plunderFood}` : ''}`,
        cls, [attacker, defender]);
    } else if (!AT.noCapture) {
      addLog(`🛡 ${factionName(defender)}${sn}ต้าน${factionName(attacker)}ที่ <b>${REGION[targetId].name}</b> ได้${m.tag !== 'neutral' ? ` (${MATCHUP_TEXT[m.tag]})` : ''} ผู้บุกเสีย ${report.atkLoss}, ผู้ตั้งรับเสีย ${report.defLoss}`,
        clsLose, [attacker, defender]);
    }
  }
  if (report.captured) {
    if (targetId === THRONE_ID) addChronicle(`${factionName(attacker)} ยึดนครบัลลังก์`);
    eliminateIfEmpty(defender);
  }
  // ศึกที่เพิ่งปะทะ: ทั้งสองฝ่ายเห็นเมืองนี้ชัดไปอีกฤดู (ม้าเร็วกลับมารายงาน)
  revealIntel(attacker, targetId, FOG.battleRevealTurns);
  if (!isNeutral(defender)) revealIntel(defender, targetId, FOG.battleRevealTurns);
  // สถิติการใช้แผน (simulate.js อ่านค่านี้)
  const ts = G.tacticStats[tactic]; ts.used++; if (report.win) ts.won++;
  const ss = G.stanceStats[stance]; ss.used++; if (!report.win) ss.held++;
  if (attacker === G.player) {
    G.stats[report.win ? 'battlesWon' : 'battlesLost']++;
    G.playerTactics = G.playerTactics.concat(tactic).slice(-2);
  }
  return report;
}

// ---------------------------------------------------------------- คำสั่ง (ใช้ร่วมกันทั้งผู้เล่นและ AI)
// ทุกฟังก์ชัน check* คืน null ถ้าทำได้ หรือข้อความเหตุผลถ้าทำไม่ได้
function needAP(id, ap = 1) { return F(id).isPlayer && G.ap < ap ? 'แต้มคำสั่งไม่พอ' : null; }
function spendAP(id, ap = 1) { if (F(id).isPlayer) G.ap -= ap; }

const Cmd = {
  checkMove(id, fromId, toId) {
    const from = R(fromId);
    if (from.owner !== id) return 'ไม่ใช่เมืองของคุณ';
    if (from.capturedThisTurn) return 'เพิ่งยึดได้ในฤดูนี้ ยังเคลื่อนทัพออกไม่ได้';
    if (from.troops < 2) return 'ต้องเหลือทหารเฝ้าเมืองอย่างน้อย 1 นาย';
    const t = moveTargets(id, fromId).find(m => m.target === toId);
    if (!t) return 'ย้ายได้เฉพาะเมืองของตัวเองที่ติดกัน';
    if (F(id).gold < seaCost(id, t.sea)) return `ข้ามทะเลต้องใช้ ${META.seaCrossingCost} ทอง`;
    return needAP(id);
  },
  move(id, fromId, toId, n) {
    const err = this.checkMove(id, fromId, toId); if (err) return { error: err };
    const sea = moveTargets(id, fromId).find(m => m.target === toId).sea;
    n = clamp(Math.floor(n), 1, R(fromId).troops - 1);
    spendAP(id); F(id).gold -= seaCost(id, sea);
    R(fromId).troops -= n; R(toId).troops += n;
    if (id === G.player) addLog(`🚶 ย้ายทัพ ${n} นายจาก ${REGION[fromId].name} ไป ${REGION[toId].name}${sea ? ' ทางทะเล' : ''}`);
    return { ok: true };
  },

  checkAttack(id, fromId, targetId) {
    const from = R(fromId);
    if (from.owner !== id) return 'ไม่ใช่เมืองของคุณ';
    if (from.capturedThisTurn) return 'เพิ่งยึดได้ในฤดูนี้ ยังบุกต่อไม่ได้';
    if (from.troops < 2) return 'ต้องเหลือทหารเฝ้าเมืองอย่างน้อย 1 นาย';
    const t = attackTargets(id, fromId).find(a => a.target === targetId);
    if (!t) return 'เป้าหมายไม่ติดกัน';
    if (F(id).gold < seaCost(id, t.sea)) return `ข้ามทะเลต้องใช้ ${META.seaCrossingCost} ทอง`;
    return needAP(id);
  },
  attack(id, fromId, targetId, n, tactic = 'assault') {
    const err = this.checkAttack(id, fromId, targetId); if (err) return { error: err };
    const t = attackTargets(id, fromId).find(a => a.target === targetId);
    spendAP(id); F(id).gold -= seaCost(id, t.sea);
    return { ok: true, report: resolveAttack(id, fromId, targetId, n, tactic) };
  },

  // ตั้งแผนรับค้างไว้ที่เมือง (ฟรี 0 แต้ม) — มีผลตอนถูกบุก
  checkStance(id, rid, stance) {
    const r = R(rid);
    if (r.owner !== id) return 'ไม่ใช่เมืองของคุณ';
    if (!TAC.defense[stance]) return 'ไม่มีแผนรับนี้';
    if (stance === 'hold' && holdBlocked(r)) return r.fortBrokenTurns > 0 ? 'ป้อมพังอยู่ ปักหลักไม่ได้ฤดูนี้' : 'ถูกบ่อนทำลาย ปักหลักไม่ได้ฤดูนี้';
    if (stance === 'scorched') {
      if (!canScorch(r)) return 'ต้องมีเมืองของตัวเองติดกันให้ถอยทัพ';
      if (!F(id).isPlayer && !tacticDiff().allowScorched) return 'AI ระดับนี้ไม่ใช้แผนนี้';
      if (F(id).influence < TAC.defense.scorched.influenceCost) return `ต้องมีอิทธิพลอย่างน้อย ${TAC.defense.scorched.influenceCost}`;
    }
    return null;
  },
  setStance(id, rid, stance) {
    const err = this.checkStance(id, rid, stance); if (err) return { error: err };
    R(rid).defenseStance = stance;
    return { ok: true };
  },

  checkRecruit(id, regionId) {
    if (R(regionId).owner === id && R(regionId).isolated) return 'ถูกตัดขาดจากเมืองหลวง เกณฑ์ทหารไม่ได้';
    if (R(regionId).owner !== id) return 'ไม่ใช่เมืองของคุณ';
    if (F(id).gold < recruitGoldCost(id)) return `ต้องใช้ ${recruitGoldCost(id)} ทอง`;
    if (F(id).food < ACT.recruit.foodCost) return `ต้องใช้เสบียง ${ACT.recruit.foodCost}`;
    return needAP(id);
  },
  recruit(id, regionId) {
    const err = this.checkRecruit(id, regionId); if (err) return { error: err };
    const r = R(regionId), c = ACT.recruit;
    spendAP(id); F(id).gold -= recruitGoldCost(id); F(id).food -= c.foodCost;
    r.troops += c.troopsGain; r.unrest = clamp(r.unrest + c.unrestDelta, 0, 100);
    if (id === G.player) addLog(`🪖 เกณฑ์ทหาร ${c.troopsGain} นายที่ ${REGION[regionId].name}`);
    return { ok: true };
  },

  // มรกต: จ้างทหารรับจ้าง เข้าเมืองไหนก็ได้ทันที ไม่ใช้แต้ม ฤดูละครั้ง
  checkMercs(id, regionId) {
    const a = abilityOf(id, 'mercenaries');
    if (!a) return 'เฉพาะตระกูลที่มีสัญญาทหารรับจ้าง';
    if (R(regionId).owner !== id) return 'ไม่ใช่เมืองของคุณ';
    if (F(id).mercsHiredTurn === G.turn) return 'จ้างไปแล้วในฤดูนี้';
    if (F(id).gold < a.goldCost) return `ต้องใช้ ${a.goldCost} ทอง`;
    return a.apCost ? needAP(id, a.apCost) : null;
  },
  hireMercs(id, regionId) {
    const err = this.checkMercs(id, regionId); if (err) return { error: err };
    const a = abilityOf(id, 'mercenaries'), r = R(regionId);
    if (a.apCost) spendAP(id, a.apCost);
    F(id).gold -= a.goldCost; F(id).mercsHiredTurn = G.turn;
    r.troops += a.troops; r.mercs = (r.mercs || 0) + a.troops; r.mercTurns = a.contractSeasons;
    addLog(`💰 ${factionName(id)}จ้างทหารรับจ้าง ${a.troops} นายเข้า ${REGION[regionId].name}`, id === G.player ? 'good' : '', [id]);
    return { ok: true };
  },

  checkWall(id, regionId) {
    const r = R(regionId);
    if (r.owner !== id) return 'ไม่ใช่เมืองของคุณ';
    const cost = wallCost(id, r);
    if (cost == null) return 'กำแพงสูงสุดแล้ว';
    if (F(id).gold < cost) return `ต้องใช้ ${cost} ทอง`;
    return needAP(id);
  },
  wall(id, regionId) {
    const err = this.checkWall(id, regionId); if (err) return { error: err };
    const r = R(regionId), cost = wallCost(id, r);
    spendAP(id); F(id).gold -= cost; r.wall++;
    if (id === G.player) addLog(`🏰 เสริมกำแพง ${REGION[regionId].name} เป็นระดับ ${r.wall}`);
    return { ok: true };
  },

  checkFeast(id, regionId) {
    const r = R(regionId);
    if (r.owner !== id) return 'ไม่ใช่เมืองของคุณ';
    if (r.unrest <= 0) return 'เมืองนี้สงบอยู่แล้ว';
    if (F(id).gold < ACT.feast.goldCost) return `ต้องใช้ ${ACT.feast.goldCost} ทอง`;
    return needAP(id);
  },
  feast(id, regionId) {
    const err = this.checkFeast(id, regionId); if (err) return { error: err };
    const r = R(regionId);
    spendAP(id); F(id).gold -= ACT.feast.goldCost; r.unrest = clamp(r.unrest + ACT.feast.unrestDelta, 0, 100);
    if (id === G.player) addLog(`🍖 จัดงานเลี้ยงที่ ${REGION[regionId].name} ความไม่สงบลดลง`);
    return { ok: true };
  },

  checkTax(id) {
    if (F(id).taxLevyUsed) return 'รีดภาษีได้ฤดูละ 1 ครั้ง';
    return needAP(id);
  },
  taxAmount(id) {
    const base = regionsOf(id).reduce((s, r) => s + r.baseGold, 0);
    return Math.round(base * (repTier(id) === 'dread' ? 1 + REP.dread.goldBonus : 1)); // ทรราชรีดไถได้มากกว่า
  },
  tax(id) {
    const err = this.checkTax(id); if (err) return { error: err };
    const g = this.taxAmount(id);
    spendAP(id); F(id).taxLevyUsed = true; F(id).gold += g;
    regionsOf(id).forEach(r => { r.unrest = clamp(r.unrest + ACT.taxLevy.unrestDeltaAll, 0, 100); });
    if (id === G.player) addLog(`💰 รีดภาษีพิเศษได้ ${g} ทอง ราษฎรเริ่มก่นด่า`, 'warn');
    return { ok: true, gold: g };
  },

  checkBlackMarket(id) {
    const c = ACT.blackMarket;
    if (season().id !== 'winter') return 'ตลาดมืดเปิดเฉพาะฤดูเหมันต์';
    if (F(id).blackMarketUsed) return 'ซื้อได้ฤดูละ 1 ครั้ง';
    if (F(id).gold < c.goldCost) return `ต้องใช้ ${c.goldCost} ทอง`;
    return null;
  },
  blackMarket(id) {
    const err = this.checkBlackMarket(id); if (err) return { error: err };
    const c = ACT.blackMarket;
    F(id).blackMarketUsed = true; F(id).gold -= c.goldCost; F(id).food += c.foodGain;
    if (id === G.player) addLog(`🕯 ซื้อเสบียงจากตลาดมืด +${c.foodGain}`);
    return { ok: true };
  },

  // ---------- พระราชโองการ (เฉพาะผู้ครองนครบัลลังก์)
  checkDecree(id, type, opts = {}) {
    const D = ADV.royalDecrees, d = D.list[type];
    if (!d) return 'ไม่มีโองการนี้';
    if (R(THRONE_ID).owner !== id) return 'ต้องครองนครบัลลังก์';
    if (F(id).decreeCooldown > 0) return `ออกโองการได้อีกใน ${F(id).decreeCooldown} ฤดู`;
    if (type === 'royalLevy' && F(id).food < d.foodCost) return `ต้องใช้เสบียง ${d.foodCost}`;
    if (type === 'brandTraitor' && (!opts.faction || opts.faction === id || isNeutral(opts.faction) || !F(opts.faction).alive)) return 'เลือกตระกูลที่จะตราหน้า';
    return needAP(id, D.apCost);
  },
  decree(id, type, opts = {}) {
    const err = this.checkDecree(id, type, opts); if (err) return { error: err };
    const D = ADV.royalDecrees, d = D.list[type];
    spendAP(id, D.apCost);
    F(id).decreeCooldown = D.cooldownSeasons;
    G.advStats.decrees++;
    if (type === 'imperialTax') {
      F(id).gold += d.goldGain;
      aliveMain().forEach(o => { if (o !== id) addRel(id, o, d.relationAll); });
      addLog(`📜 ${factionName(id)}ออก${d.name}: รับทอง ${d.goldGain} แต่ทุกตระกูลไม่พอใจ (${d.relationAll})`, 'big', [id]);
    } else if (type === 'royalLevy') {
      F(id).food -= d.foodCost;
      R(THRONE_ID).troops += d.troopsGain;
      addLog(`📜 ${factionName(id)}ออก${d.name}: ทหารหลวง ${d.troopsGain} นายเข้าประจำนครบัลลังก์`, 'big', [id]);
    } else {
      const t = opts.faction;
      F(t).brandedTurns = d.duration;
      aliveMain().forEach(o => { if (o !== t) addRel(t, o, d.relationDrop); });
      addLog(`📜 ${factionName(id)}ออก${d.name}: ${factionName(t)}เป็นกบฏแผ่นดิน ${d.duration} ฤดู ทุกตระกูลได้พลังโจมตี +${Math.round(d.atkBonusAgainst * 100)}% เมื่อตี`, 'big', [id, t]);
      addChronicle(`${factionName(t)}ถูกตราหน้าเป็นกบฏแผ่นดิน`);
    }
    return { ok: true };
  },

  // ---------- สภาที่ปรึกษา: แต่งตั้งคนใหม่แทนตำแหน่งที่ว่าง
  checkAppoint(id, role) {
    const c = ADV.council, st = F(id).council[role];
    if (!st) return 'ไม่มีตำแหน่งนี้';
    if (st.status === 'active') return 'มีผู้ดำรงตำแหน่งอยู่แล้ว';
    if (st.status === 'pending') return 'กำลังรอรับตำแหน่ง';
    if (F(id).gold < c.recruitGoldCost) return `ต้องใช้ ${c.recruitGoldCost} ทอง`;
    return needAP(id, c.recruitApCost);
  },
  appointAdvisor(id, role) {
    const err = this.checkAppoint(id, role); if (err) return { error: err };
    const c = ADV.council;
    spendAP(id, c.recruitApCost); F(id).gold -= c.recruitGoldCost;
    F(id).council[role] = { status: 'pending', readyTurn: G.turn + c.recruitDelaySeasons };
    if (id === G.player) addLog(`🎖 แต่งตั้ง${c.roles[role].name}คนใหม่ เริ่มงานฤดูหน้า`);
    return { ok: true };
  },

  // ---------- การทูต
  checkTribute(id, target) {
    if (!F(target).alive) return 'ตระกูลนี้ล่มสลายแล้ว';
    if (F(id).gold < ACT.diplomacy.tribute.goldCost) return `ต้องใช้ ${ACT.diplomacy.tribute.goldCost} ทอง`;
    return needAP(id);
  },
  tribute(id, target) {
    const err = this.checkTribute(id, target); if (err) return { error: err };
    const c = ACT.diplomacy.tribute;
    spendAP(id); F(id).gold -= c.goldCost; addRel(id, target, c.relationGain);
    if (isAllied(id, target)) addRep(id, REP.changes.tributeToAlly);
    addLog(`🎁 ${factionName(id)} ส่งบรรณาการแด่${factionName(target)}`, '', [id, target]);
    return { ok: true };
  },

  allianceChance(proposer, target) {
    const r = rel(proposer, target);
    if (r < ACT.diplomacy.proposeAlliance.minRelation) return 0;
    const ratioBonus = clamp(((troopsOf(proposer) / Math.max(1, troopsOf(target))) - 1) * 20, -20, 20);
    const t = repTier(proposer);
    const repMod = t === 'honor' ? REP.honor.diplomacyBonus * 100 : t === 'dread' ? REP.dread.diplomacyPenalty * 100 : 0;
    return clamp(20 + r + ratioBonus + FACTION[target].ai.diplomacy * 20 + repMod, 5, 95) / 100;
  },
  checkAlliance(id, target) {
    const c = ACT.diplomacy.proposeAlliance;
    if (!F(target).alive) return 'ตระกูลนี้ล่มสลายแล้ว';
    if (isAllied(id, target)) return 'เป็นพันธมิตรอยู่แล้ว';
    if (rel(id, target) < c.minRelation) return `ความสัมพันธ์ต้องไม่ต่ำกว่า ${c.minRelation}`;
    if (alliesOf(id).length >= META.maxAlliancesPerFaction) return `มีพันธมิตรครบ ${META.maxAlliancesPerFaction} แล้ว`;
    if (alliesOf(target).length >= META.maxAlliancesPerFaction) return 'อีกฝ่ายมีพันธมิตรเต็มแล้ว';
    if (F(id).influence < c.influenceCost) return `ต้องใช้อิทธิพล ${c.influenceCost}`;
    return needAP(id);
  },
  // AI→ผู้เล่น จะเข้าคิวรอผู้เล่นตัดสินใจ
  proposeAlliance(id, target) {
    const err = this.checkAlliance(id, target); if (err) return { error: err };
    spendAP(id); F(id).influence -= ACT.diplomacy.proposeAlliance.influenceCost;
    if (target === G.player) { G.pendingOffers.push({ from: id }); return { ok: true, pending: true }; }
    const p = this.allianceChance(id, target);
    if (chance(p)) {
      formAlliance(id, target);
      addLog(`🤝 ${factionName(id)} และ${factionName(target)} ลงนามเป็นพันธมิตร`, id === G.player ? 'good' : '', [id, target]);
      return { ok: true, accepted: true };
    }
    addLog(`✋ ${factionName(target)} ปฏิเสธข้อเสนอพันธมิตรของ${factionName(id)}`, id === G.player ? 'bad' : '', [id, target]);
    return { ok: true, accepted: false };
  },
  answerOffer(from, accept) {
    const c = ACT.diplomacy.proposeAlliance;
    if (accept) {
      if (alliesOf(G.player).length >= META.maxAlliancesPerFaction || alliesOf(from).length >= META.maxAlliancesPerFaction || !F(from).alive) {
        addLog(`ไม่อาจเป็นพันธมิตรกับ${factionName(from)}ได้ (พันธมิตรเต็ม)`, 'warn', [G.player]);
        return false;
      }
      formAlliance(from, G.player);
      addLog(`🤝 คุณตอบรับเป็นพันธมิตรกับ${factionName(from)}`, 'good', [G.player]);
      return true;
    }
    addRel(from, G.player, c.rejectRelationPenalty);
    F(from).offerCooldown = c.rejectCooldownTurns;
    addLog(`✋ คุณปฏิเสธทูตจาก${factionName(from)}`, '', [G.player]);
    return false;
  },

  checkMarriage(id, target) {
    const c = ACT.diplomacy.royalMarriage;
    if (!F(target).alive) return 'ตระกูลนี้ล่มสลายแล้ว';
    if (G.marriages[pairKey(id, target)]) return 'อภิเษกได้ครั้งเดียวต่อคู่ตระกูล';
    if (rel(id, target) < c.minRelation) return `ความสัมพันธ์ต้องไม่ต่ำกว่า ${c.minRelation}`;
    if (!isAllied(id, target)) {
      if (alliesOf(id).length >= META.maxAlliancesPerFaction) return `มีพันธมิตรครบ ${META.maxAlliancesPerFaction} แล้ว`;
      if (alliesOf(target).length >= META.maxAlliancesPerFaction) return 'อีกฝ่ายมีพันธมิตรเต็มแล้ว';
    }
    if (F(id).influence < c.influenceCost) return `ต้องใช้อิทธิพล ${c.influenceCost}`;
    return needAP(id);
  },
  marriage(id, target) {
    const err = this.checkMarriage(id, target); if (err) return { error: err };
    const c = ACT.diplomacy.royalMarriage;
    spendAP(id); F(id).influence -= c.influenceCost;
    G.marriages[pairKey(id, target)] = true;
    if (!isAllied(id, target)) formAlliance(id, target);
    addRep(id, REP.changes.marriage);
    addRel(id, target, c.relationGain);
    addLog(`💍 งานอภิเษกระหว่าง${factionName(id)}และ${factionName(target)} สองตระกูลผูกพันเป็นพันธมิตร`, 'good', [id, target]);
    addChronicle(`อภิเษกสมรสระหว่าง${factionName(id)}และ${factionName(target)}`);
    return { ok: true };
  },

  checkBreak(id, target) {
    if (!isAllied(id, target)) return 'ไม่ได้เป็นพันธมิตรกัน';
    if (F(id).influence < ACT.diplomacy.breakAlliance.influenceCost) return `ต้องใช้อิทธิพล ${ACT.diplomacy.breakAlliance.influenceCost}`;
    return needAP(id);
  },
  breakAlliance(id, target) {
    const err = this.checkBreak(id, target); if (err) return { error: err };
    const c = ACT.diplomacy.breakAlliance;
    spendAP(id); F(id).influence -= c.influenceCost;
    dropAlliance(id, target); addRel(id, target, c.relationPenalty);
    addLog(`📜 ${factionName(id)} ยกเลิกพันธมิตรกับ${factionName(target)}`, id === G.player ? 'warn' : target === G.player ? 'bad' : '', [id, target]);
    return { ok: true };
  },

  // ---------- แผนลับ
  // opts: { faction, region, faction2 }
  checkEspionage(id, type, opts) {
    const cost = espionageCost(id, type);
    if (type === 'scout') {
      // สอดแนมได้ทุกเมืองที่ไม่ใช่ของเราหรือพันธมิตร รวมเมืองของลอร์ดอิสระ
      if (!opts.region) return 'ยังไม่ได้เลือกเป้าหมาย';
      const r = R(opts.region);
      if (r.owner === id) return 'เป็นเมืองของคุณเอง';
      if (!isNeutral(r.owner) && isAllied(id, r.owner)) return 'เมืองพันธมิตรเห็นข้อมูลชัดอยู่แล้ว';
      if (intelTurns(id, opts.region) > 0) return `มีสายลับส่องเมืองนี้อยู่แล้ว (${intelTurns(id, opts.region)} ฤดู)`;
      if (F(id).espionageTargetsUsed.includes(`R:${opts.region}`)) return 'ส่งสายลับไปเมืองนี้แล้วในฤดูนี้';
      if (F(id).gold < cost.gold) return `ต้องใช้ ${cost.gold} ทอง`;
      return needAP(id);
    }
    const targets = espionageTargetsOf(type, opts);
    if (!targets.length) return 'ยังไม่ได้เลือกเป้าหมาย';
    for (const t of targets) {
      if (t === id) return 'เป้าหมายต้องไม่ใช่ตัวเอง';
      if (isNeutral(t) || !F(t).alive) return 'เป้าหมายต้องเป็นตระกูลที่ยังอยู่';
      if (F(id).espionageTargetsUsed.includes(t)) return `ใช้แผนลับใส่${shortName(t)}แล้วในฤดูนี้`;
    }
    if (type === 'spreadRumors' && opts.faction === opts.faction2) return 'ต้องเลือกสองตระกูลที่ต่างกัน';
    if (type === 'assassinateAdvisor') {
      const role = opts.role;
      if (!ADV.council.roles[role]) return 'เลือกตำแหน่งที่ปรึกษา';
      if (F(opts.faction).council[role].status === 'vacant') return 'ตำแหน่งนี้ว่างอยู่แล้ว';
    }
    if (type === 'assassinate' && F(opts.faction).leaderDeadTurns > 0) return 'ประมุขของตระกูลนี้เพิ่งเสียชีวิต';
    if (type === 'sabotageWall' && R(opts.region).wall - (R(opts.region).wallSabotagedTurns > 0 ? 1 : 0) <= 0) return 'เมืองนี้ไม่มีกำแพงให้บ่อนทำลาย';
    if (F(id).gold < cost.gold) return `ต้องใช้ ${cost.gold} ทอง`;
    if (F(id).influence < cost.influence) return `ต้องใช้อิทธิพล ${cost.influence}`;
    return needAP(id);
  },
  espionage(id, type, opts) {
    const err = this.checkEspionage(id, type, opts); if (err) return { error: err };
    const c = ACT.espionage[type];
    const cost = espionageCost(id, type);
    const targets = espionageTargetsOf(type, opts);
    const main = targets[0];
    const p = espionageChance(id, type, main);
    spendAP(id); F(id).gold -= cost.gold; F(id).influence -= cost.influence;
    F(id).buffs.nextEspionageBonus = 0;
    F(id).espionageTargetsUsed.push(...(type === 'scout' ? [`R:${opts.region}`] : targets));
    if (cost.free) F(id).freeScoutYear = year();
    // ชื่อเสียง: แผนลับสายทำลายและการลอบสังหารทำให้เสื่อมเสีย
    if (['burnGranary', 'sabotageWall', 'inciteRevolt'].includes(type)) addRep(id, REP.changes.destructivePlot);
    if (type === 'assassinate' || type === 'assassinateAdvisor') addRep(id, REP.changes.assassination);
    const success = chance(p);
    const res = { ok: true, success, detected: false, leaked: false, type, chance: p };
    const me = factionName(id);
    const isMe = id === G.player;
    const tName = factionName(main);
    if (success) {
      if (isMe) G.stats.plotsSucceeded++;
      switch (type) {
        case 'burnGranary': {
          const lost = Math.floor(F(main).food * 0.5);
          F(main).food -= lost; res.detail = `เสบียงของ${tName}หายไป ${lost}`;
          addLog(isMe ? `🔥 สายลับเผายุ้งฉางของ${tName} เสบียงหายไป ${lost}` : `🔥 ยุ้งฉางของ${tName}ถูกเผาโดยมือมืด (เสียเสบียง ${lost})`,
            isMe ? 'good' : main === G.player ? 'bad' : '', [id, main]);
          break;
        }
        case 'scout': {
          const r = R(opts.region);
          const turns = c.revealTurns + (FACTION[id].bonuses.scoutExtraTurns || 0);
          revealIntel(id, opts.region, turns);
          res.detail = `${REGION[opts.region].name}: ทหาร ${r.troops} · กำแพง ${r.wall} · ${TAC.defense[effectiveStance(r)].name} — เห็นชัด ${turns} ฤดู${FOG.scoutAction.revealNeighborsAsScouted ? ' และเห็นเมืองรอบข้างคร่าว ๆ' : ''}`;
          if (isMe) addLog(`🔍 สายลับฝังตัวที่ ${REGION[opts.region].name}: ทหาร ${r.troops} ตั้ง${TAC.defense[effectiveStance(r)].name}`, 'good', [id]);
          break;
        }
        case 'sabotageWall': {
          R(opts.region).wallSabotagedTurns = 2;
          blockHold(R(opts.region));
          res.detail = `กำแพง${REGION[opts.region].name}อ่อนแอลง 1 ระดับจนถึงสิ้นฤดูหน้า และปักหลักหลังกำแพงไม่ได้ฤดูนี้`;
          addLog(isMe ? `⛏ บ่อนทำลายกำแพง ${REGION[opts.region].name} สำเร็จ` : `⛏ กำแพง ${REGION[opts.region].name} ถูกบ่อนทำลายโดยไม่ทราบผู้ก่อเหตุ`,
            isMe ? 'good' : main === G.player ? 'bad' : '', [id, main]);
          break;
        }
        case 'inciteRevolt': {
          const r = R(opts.region); r.unrest = clamp(r.unrest + c.unrestGain, 0, 100);
          blockHold(r);
          res.detail = `ความไม่สงบที่${REGION[opts.region].name} +${c.unrestGain} และปักหลักหลังกำแพงไม่ได้ฤดูนี้`;
          addLog(isMe ? `📣 ปลุกปั่นชาว ${REGION[opts.region].name} ได้สำเร็จ` : `📣 มีผู้ปลุกปั่นราษฎรที่ ${REGION[opts.region].name}`,
            isMe ? 'good' : main === G.player ? 'bad' : '', [id, main]);
          if (abilityOf(id, 'flaglessRevolt')) res.revolt = flaglessRevolt(id, opts.region);
          if (res.revolt) res.detail += ` · ${res.revolt.text}`;
          break;
        }
        case 'spreadRumors': {
          addRel(opts.faction, opts.faction2, c.relationDamage);
          res.detail = `${tName}และ${factionName(opts.faction2)}เริ่มระแวงกัน (${c.relationDamage})`;
          addLog(isMe ? `🗣 ข่าวลือของคุณทำให้${tName}และ${factionName(opts.faction2)}บาดหมางกัน` : `🗣 ข่าวลือทำให้${tName}และ${factionName(opts.faction2)}บาดหมางกัน`,
            isMe ? 'good' : '', [id, opts.faction, opts.faction2]);
          break;
        }
        case 'assassinateAdvisor': {
          const roleName = ADV.council.roles[opts.role].name;
          F(main).council[opts.role] = { status: 'vacant', readyTurn: 0 };
          G.advStats.advisorsKilled++;
          res.detail = `${roleName}ของ${tName}สิ้นชีพ ตำแหน่งว่างจนกว่าจะแต่งตั้งใหม่`;
          addLog(`🗡 ${roleName}ของ${tName}ถูกลอบสังหาร!${isMe ? '' : ' ไม่มีใครรู้ว่าใครอยู่เบื้องหลัง'}`, main === G.player ? 'bad' : isMe ? 'good' : '', [id, main]);
          break;
        }
        case 'assassinate': {
          const t = F(main);
          t.leaderDeadTurns = META.leaderDeadDuration; t.leadersLost++;
          regionsOf(main).forEach(r => { r.unrest = clamp(r.unrest + c.targetUnrestGainAll, 0, 100); });
          const old = t.leaderName;
          t.leaderName = successorName(main);
          if (chance(c.successLeakChance)) { res.leaked = true; addRel(id, main, c.successLeakPenalty); }
          res.detail = `${old} สิ้นใจ — ${tName}ระส่ำระสาย${res.leaked ? ' (แต่ข่าวรั่วว่าเป็นฝีมือของคุณ!)' : ''}`;
          addLog(`☠ ${old} แห่ง${tName} ถูกลอบสังหาร! ${res.leaked || isMe ? `ผู้อยู่เบื้องหลังคือ${me}` : 'ไม่มีผู้ใดรู้ว่าใครอยู่เบื้องหลัง'}`, 'big', [id, main]);
          addChronicle(`${old} แห่ง${tName} ถูกลอบสังหาร`);
          break;
        }
        default:
      }
    } else {
      res.detected = chance(c.failDetectChance);
      if (res.detected) {
        if (type === 'spreadRumors') { addRel(id, opts.faction, c.failRelationPenalty); addRel(id, opts.faction2, c.failRelationPenalty); }
        else addRel(id, main, c.failRelationPenalty);
        if (type === 'assassinate') aliveMain().forEach(o => { if (o !== id && o !== main) addRel(id, o, c.failGlobalPenalty); });
      }
      res.detail = res.detected ? `สายลับถูกจับได้! ${targets.map(factionName).join('และ')}รู้ว่าเป็นฝีมือของ${me}` : 'แผนล้มเหลว แต่ไม่มีใครรู้ว่าเป็นฝีมือใคร';
      if (isMe || res.detected) addLog(`⛓ แผน${ESPIONAGE_LABEL[type]}ของ${me}ล้มเหลว${res.detected ? ' และถูกจับได้' : ''}`, isMe ? 'bad' : targets.includes(G.player) ? 'warn' : '', [id, ...targets]);
    }
    return res;
  },
};

// เพลิงสุริยา: กบฏไร้ธง — ทหารส่วนหนึ่งแปรพักตร์ไปรวมกับม็อบ แล้วลุกฮือตีกองทหารที่เหลือทันที
// ไม่มีธงของผู้ยุยง: ถ้าม็อบชนะ เมืองตกเป็นของลอร์ดอิสระ และไม่นับเป็นการประกาศสงคราม (ความสัมพันธ์ไม่เปลี่ยน)
function flaglessRevolt(instigator, rid) {
  const a = abilityOf(instigator, 'flaglessRevolt'), r = R(rid), owner = r.owner;
  const defectors = Math.min(r.troops - 1, Math.floor(r.troops * a.defectRate));
  r.troops -= defectors;
  const mob = defectors + a.mobBase + Math.round(r.unrest * a.mobPerUnrest);
  const mp = mob * rand(...TAC.battleRoll);
  const gp = r.troops * (1 + FACTION[owner].bonuses.defenseMultBonus - (leaderDead(owner) ? 0.1 : 0)) * rand(...TAC.battleRoll);
  const out = { defectors, mob, won: mp > gp };
  const name = REGION[rid].name;
  if (out.won) {
    const survivors = Math.max(1, Math.round(mob * (1 - clamp((gp / mp) * 0.65, 0.05, 0.70))));
    setOwner(r, rid === THRONE_ID ? 'neutral_royal' : 'neutral_lord');
    r.troops = survivors; r.unrest = 0;
    out.text = `ทหาร ${defectors} นายแปรพักตร์ ม็อบ ${mob} คนยึด${name}ได้ เมืองตกเป็นของฝ่ายอิสระ`;
    addLog(`🔥 กบฏไร้ธงที่ <b>${name}</b>: ทหาร${factionName(owner)} ${defectors} นายแปรพักตร์ ราษฎรยึดเมืองได้`, owner === G.player ? 'bad' : instigator === G.player ? 'good' : 'big', [owner, instigator]);
    addChronicle(`กบฏไร้ธงขับไล่${factionName(owner)}ออกจาก${name}`);
    eliminateIfEmpty(owner);
  } else {
    const loss = Math.min(r.troops - 1, Math.round(r.troops * clamp((mp / gp) * 0.65, 0.05, 0.75)));
    r.troops -= loss; out.loss = loss;
    out.text = `ทหาร ${defectors} นายแปรพักตร์ ม็อบถูกปราบแต่กองทหารเสียอีก ${loss} นาย`;
    addLog(`🔥 กบฏไร้ธงที่ <b>${name}</b> ถูกปราบ ทหาร${factionName(owner)}แปรพักตร์ ${defectors} และเสียชีวิต ${loss} นาย`, owner === G.player ? 'warn' : instigator === G.player ? 'good' : '', [owner, instigator]);
  }
  return out;
}

// แผนลับที่ทำให้เมืองตั้งปักหลักไม่ได้ 1 ฤดู (ถ้าตั้งอยู่จะเปลี่ยนเป็นซุ่มตีสวน)
function blockHold(r) {
  r.cannotHoldTurns = Math.max(r.cannotHoldTurns || 0, 1);
  if (r.defenseStance === 'hold') r.defenseStance = 'ambush';
}
const ESPIONAGE_LABEL = { assassinateAdvisor: 'ลอบสังหารที่ปรึกษา', scout: 'ส่งสายลับสอดแนม', burnGranary: 'เผายุ้งฉาง', sabotageWall: 'บ่อนทำลายกำแพง', inciteRevolt: 'ปลุกปั่นกบฏ', spreadRumors: 'ปล่อยข่าวลือ', assassinate: 'ลอบสังหาร' };
function espionageTargetsOf(type, opts = {}) {
  if (type === 'sabotageWall' || type === 'inciteRevolt' || type === 'scout') return opts.region ? [R(opts.region).owner] : [];
  if (type === 'spreadRumors') return opts.faction && opts.faction2 ? [opts.faction, opts.faction2] : [];
  return opts.faction ? [opts.faction] : [];
}
const SUCCESSOR_FIRST = ['ลอร์ดอัลริก', 'เลดี้อิซาเบล', 'เจ้าชายเอเดรียน', 'เลดี้เอเลนอร์', 'ลอร์ดแกเร็ธ', 'เลดี้โรซาลินด์', 'ลอร์ดเซดริก', 'เลดี้วิเวียน'];
function successorName(id) { return `${pick(SUCCESSOR_FIRST)} ${FACTION[id].shortName}`; }

// ---------------------------------------------------------------- เหตุการณ์สุ่ม
function eventEligible(ev) {
  const c = ev.condition;
  const mine = regionsOf(G.player);
  if (!mine.length) return false;
  if (G.recentEvents.some(r => r.id === ev.id && G.turn - r.turn <= META.eventNoRepeatWindow)) return false;
  if (c.oncePerGame && G.usedOnceEvents.includes(ev.id)) return false;
  switch (c.type) {
    case 'always': return true;
    case 'season': return season().id === c.season;
    case 'notSeason': return season().id !== c.season;
    case 'minRegionTroops': return mine.some(r => r.troops >= c.minTroops);
    case 'minRegionUnrest': return mine.some(r => r.unrest >= c.minUnrest);
    case 'hasAlliance': return alliesOf(G.player).length > 0;
    case 'secretTunnelEligible': return R(THRONE_ID).owner !== G.player && year() >= c.minYear;
    default: return false;
  }
}
function rollEvent() {
  if (G.lesson && G.lesson.noEvents) return null; // บทเรียน: ไม่มีเหตุการณ์สุ่มมาขัดจังหวะ
  if (G.turn === 1 || !chance(META.eventChance)) return null;
  const pool = DATA.events.filter(eventEligible);
  if (!pool.length) return null;
  const ev = pick(pool);
  const c = ev.condition;
  const mine = regionsOf(G.player);
  const ctx = { id: ev.id };
  if (c.type === 'minRegionTroops') ctx.region = pick(mine.filter(r => r.troops >= c.minTroops)).id;
  else if (c.needsTargetHighUnrestRegion) ctx.region = mine.filter(r => r.unrest >= c.minUnrest).sort((a, b) => b.unrest - a.unrest)[0].id;
  else if (c.needsRandomPlayerRegion) ctx.region = pick(mine).id;
  if (c.needsRandomAlly) ctx.ally = pick(alliesOf(G.player));
  G.recentEvents.push({ id: ev.id, turn: G.turn });
  G.recentEvents = G.recentEvents.filter(r => G.turn - r.turn <= META.eventNoRepeatWindow);
  if (c.oncePerGame) G.usedOnceEvents.push(ev.id);
  G.currentEvent = ctx;
  return ctx;
}
function canAffordCost(cost = {}) {
  const f = F(G.player);
  return (cost.gold || 0) <= f.gold && (cost.food || 0) <= f.food && (cost.influence || 0) <= f.influence;
}
// ถ้าจ่ายไม่ไหวทั้งสองทาง ให้เลือกได้ทั้งคู่และตัดทรัพยากรที่ 0
function eventChoiceEnabled(ctx, choiceIdx) {
  const ev = EVENT[ctx.id];
  const affordable = ev.choices.map(ch => canAffordCost(ch.cost));
  if (!affordable.some(Boolean)) return true;
  return affordable[choiceIdx];
}
function applyEffect(e, ctx, out) {
  const p = F(G.player);
  const region = ctx.region ? R(ctx.region) : null;
  const factionOf = fid => (fid === 'selectedAlly' ? ctx.ally : fid);
  switch (e.type) {
    case 'gold': p.gold = Math.max(0, p.gold + e.amount); break;
    case 'food': p.food = Math.max(0, p.food + e.amount); break;
    case 'influence': p.influence = Math.max(0, p.influence + e.amount); break;
    case 'regionUnrest': if (region) region.unrest = clamp(region.unrest + e.amount, 0, 100); break;
    case 'allRegionsUnrest': regionsOf(G.player).forEach(r => { r.unrest = clamp(r.unrest + e.amount, 0, 100); }); break;
    case 'regionTroops': if (region) region.troops = Math.max(1, region.troops + e.amount); break;
    case 'regionTroopsPercent': if (region) region.troops = Math.max(1, region.troops - Math.floor(region.troops * -e.percent)); break;
    case 'regionBaseGoldPermanent': if (region) region.baseGold += e.amount; break;
    case 'blockRegionGold': if (region) region.goldBlockedThisTurn = true; break;
    case 'allRelations': aliveMain().forEach(o => addRel(G.player, o, e.amount)); break;
    case 'relation': { const fid = factionOf(e.factionId); if (fid && F(fid).alive) addRel(G.player, fid, e.amount); break; }
    case 'randomEnemyTroops': {
      const ai = aliveMain().filter(o => o !== G.player);
      if (ai.length) { const t = pick(ai); const r = pick(regionsOf(t)); r.troops += e.amount; out.push(`อัศวินพเนจรไปสวามิภักดิ์${factionName(t)}ที่ ${REGION[r.id].name}`); }
      break;
    }
    case 'rivalInfluence': {
      const ai = aliveMain().filter(o => o !== G.player).sort((a, b) => rel(G.player, a) - rel(G.player, b));
      if (ai.length) { F(ai[0]).influence = Math.max(0, F(ai[0]).influence + e.amount); out.push(`${factionName(ai[0])}เสียหน้า (อิทธิพล ${e.amount})`); }
      break;
    }
    case 'assassinationResistBuff': p.buffs.assassinResist = e.turns; p.buffs.assassinResistAmount = e.amount; break;
    case 'nextEspionageBonus': p.buffs.nextEspionageBonus = e.amount; break;
    case 'betrayalPrepBuff': p.buffs.betrayalPrep = e.turns + 1; break;
    case 'secretTunnelBuff': p.buffs.secretTunnel = e.turns + 1; break;
    case 'goldIncomePenaltyThisTurn': p.goldIncomePenalty = e.percent; break;
    case 'gamble': {
      const ok = chance(e.chance);
      out.push(ok ? 'โชคเข้าข้างคุณ!' : 'โชคไม่เข้าข้าง...');
      (ok ? e.success : e.fail).forEach(x => applyEffect(x, ctx, out));
      break;
    }
    case 'reportTunnelToThroneHolder': {
      const owner = R(THRONE_ID).owner;
      if (isNeutral(owner)) { p.influence += 12; out.push('องครักษ์หลวงจดจำความภักดีของคุณ (อิทธิพล +12)'); }
      else { addRel(G.player, owner, 25); p.influence += 15; out.push(`${factionName(owner)}ซาบซึ้งใจ (ความสัมพันธ์ +25, อิทธิพล +15)`); }
      break;
    }
    default:
  }
}
function resolveEvent(choiceIdx) {
  const ctx = G.currentEvent;
  if (!ctx) return null;
  const ev = EVENT[ctx.id];
  const ch = ev.choices[choiceIdx];
  if (!eventChoiceEnabled(ctx, choiceIdx)) return null;
  const out = [];
  ch.effects.forEach(e => applyEffect(e, ctx, out));
  if (ch.reputation) { addRep(G.player, ch.reputation); out.push(`ชื่อเสียง ${ch.reputation > 0 ? '+' : ''}${ch.reputation}`); }
  G.currentEvent = null;
  addLog(`📜 ${ev.title}: เลือก “${ch.label}”${out.length ? ' — ' + out.join(', ') : ''}`, '', []);
  return out;
}
function eventSubject(ctx) {
  const parts = [];
  if (ctx.region) parts.push(`เมือง: ${REGION[ctx.region].name}`);
  if (ctx.ally) parts.push(`พันธมิตร: ${factionName(ctx.ally)}`);
  if (ctx.id === 'E15') parts.push(`ผู้ครองนครบัลลังก์: ${factionName(R(THRONE_ID).owner)}`);
  return parts.join(' · ');
}

// ---------------------------------------------------------------- คะแนนและผลแพ้ชนะ
// คะแนนอำนาจแยกที่มา: ดินแดนและกองทัพเป็นหลัก ทองกับอิทธิพลที่กองเก็บไว้นับได้แค่ถึงเพดาน
// (กันการชนะด้วยการกดข้ามฤดูเฉย ๆ ให้ทองพอกพูน)
function scoreParts(id) {
  const S = META.scoring;
  if (!F(id).alive) return { regions: 0, troops: 0, gold: 0, influence: 0, throne: 0, total: 0 };
  const p = {
    regions: regionsOf(id).length * S.perRegion,
    troops: Math.floor(troopsOf(id) * S.perTroop),
    gold: Math.floor(Math.min(F(id).gold, S.goldCap) * S.goldRate),
    influence: Math.floor(Math.min(F(id).influence, S.influenceCap) * S.influenceRate),
    throne: R(THRONE_ID).owner === id ? S.throne : 0,
  };
  p.total = p.regions + p.troops + p.gold + p.influence + p.throne;
  return p;
}
function score(id) { return scoreParts(id).total; }
function ranking() {
  return MAIN_IDS.slice().sort((a, b) => score(b) - score(a)
    || (R(THRONE_ID).owner === b) - (R(THRONE_ID).owner === a)
    || regionsOf(b).length - regionsOf(a).length
    || troopsOf(b) - troopsOf(a)
    || F(b).gold - F(a).gold);
}
// บันทึกคะแนน ณ สิ้นฤดู (turn 0 = ตอนเริ่มเกม)
function recordPower(turn = G.turn) { G.powerHistory.push({ turn, scores: Object.fromEntries(MAIN_IDS.map(id => [id, score(id)])) }); }

function endGame(win, reason, text, winner) {
  G.over = true;
  G.result = { win, reason, text, winner };
  addLog((win ? '🏆 ' : '☠ ') + text, 'big', [G.player]);
  addChronicle(text);
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ไม่มี storage */ }
  return true;
}
function checkConquest() {
  const alive = aliveMain();
  if (alive.length === 1) {
    const w = alive[0];
    if (w === G.player) return endGame(true, 'conquest', `ทุกตระกูลล้วนล่มสลาย ${factionName(w)}คือผู้ปกครองเพียงหนึ่งเดียวแห่งอัสดง`, w);
    return endGame(false, 'conquest', `${factionName(w)} พิชิตทั้งแผ่นดิน`, w);
  }
  return false;
}
function checkGameOver() {
  if (G.over) return true;
  if (G.throneHolder && G.throneHoldSeasons >= META.throneWinSeasons) {
    const w = G.throneHolder;
    if (w === G.player) return endGame(true, 'throne', `${F(w).leaderName} ขึ้นครองราชบัลลังก์แห่งอัสดง! ยุคใหม่ของ${factionName(w)}เริ่มต้นขึ้น`, w);
    return endGame(false, 'throne', `${F(w).leaderName} แห่ง${factionName(w)} ขึ้นครองบัลลังก์ คุณต้องคุกเข่าหรือตาย`, w);
  }
  if (checkConquest()) return true;
  if (!F(G.player).alive) return endGame(false, 'eliminated', `${factionName(G.player)}ถูกลบออกจากประวัติศาสตร์`, null);
  if (G.turn >= META.maxTurns) {
    const w = ranking()[0];
    if (w === G.player) return endGame(true, 'score', `สิบสองปีแห่งสงครามสิ้นสุด สภาขุนนางเลือก${factionName(w)}ซึ่งทรงอำนาจที่สุดขึ้นครองบัลลังก์`, w);
    return endGame(false, 'score', `สภาขุนนางเลือก${factionName(w)}ขึ้นครองบัลลังก์ คุณพ่ายแพ้ทางการเมือง`, w);
  }
  return false;
}

// ---------------------------------------------------------------- เฟสต่าง ๆ
function phaseEconomy() {
  aliveMain().forEach(id => {
    const f = F(id), inc = incomeOf(id);
    f.gold += inc.gold; f.food += inc.food; f.influence += inc.influence;
    if (f.food < 0) {
      f.food = 0;
      const lost = desert(id, 0.15);
      addLog(`🥀 ความอดอยากใน${factionName(id)}! ทหารหนีทัพ ${lost} นาย`, id === G.player ? 'bad' : '', [id]);
    }
    if (f.gold < 0) {
      f.gold = 0;
      const lost = desert(id, 0.10);
      addLog(`💸 ${factionName(id)}ล้มละลาย! ไม่มีเงินจ่ายทหาร หนีทัพ ${lost} นาย`, id === G.player ? 'bad' : '', [id]);
    }
  });
  // ถูกตัดขาดในฤดูหนาว: ทหารอดอยากเพิ่ม
  REGION_IDS.forEach(rid => {
    const r = R(rid);
    if (!r.isolated || isNeutral(r.owner)) return;
    G.advStats.isolatedSeasons++;
    if (season().id !== 'winter') return;
    const lost = Math.min(r.troops - 1, Math.floor(r.troops * ADV.supplyLines.isolatedWinterAttrition));
    r.troops -= lost;
    if (lost) addLog(`❄ ${REGION[rid].name}ถูกตัดขาดกลางเหมันต์ ทหารอดตาย ${lost} นาย`, r.owner === G.player ? 'bad' : '', [r.owner]);
  });
  REGION_IDS.forEach(rid => {
    const r = R(rid);
    if (isNeutral(r.owner)) { r.unrest = 0; if (r.troops < REGION[rid].initialTroops) r.troops = Math.min(REGION[rid].initialTroops, r.troops + META.neutralRegenPerTurn); }
  });
}

function phaseUnrest() {
  REGION_IDS.forEach(rid => {
    const r = R(rid);
    if (isNeutral(r.owner)) return;
    r.unrest = Math.max(0, r.unrest - 5);
    if (r.isolated) r.unrest = clamp(r.unrest - ADV.supplyLines.isolatedUnrestPerSeason, 0, 100);
    const tier = repTier(r.owner);
    if (tier === 'honor') r.unrest = Math.max(0, r.unrest - REP.honor.unrestRecovery);
    // ทรราช: เมืองที่ความไม่สงบเกิน 50% เสี่ยงกบฏเพิ่ม
    const rebelChance = tier === 'dread' && r.unrest > REP.dread.rebelRiskUnrest
      ? Math.max(0, (r.unrest - 60) / 100) + REP.dread.rebelRiskBonus
      : r.unrest > 75 ? (r.unrest - 60) / 100 : 0;
    if (rebelChance > 0 && chance(rebelChance)) {
      const owner = r.owner;
      const rebels = 120 + r.unrest * 2;
      const rp = rebels * rand(0.8, 1.2);
      const gp = r.troops * (1 + FACTION[owner].bonuses.defenseMultBonus - (leaderDead(owner) ? 0.1 : 0)) * rand(0.8, 1.2);
      if (rp > gp) {
        const survivors = Math.max(1, Math.round(rebels * (1 - clamp((gp / rp) * 0.65, 0.05, 0.70))));
        setOwner(r, rid === THRONE_ID ? 'neutral_royal' : 'neutral_lord');
        r.troops = survivors; r.unrest = 0;
        addLog(`🔥 กบฏที่ ${REGION[rid].name} ขับไล่${factionName(owner)}ออกจากเมือง!`, owner === G.player ? 'bad' : '', [owner]);
        addChronicle(`ราษฎร ${REGION[rid].name} ลุกฮือขับไล่${factionName(owner)}`);
        eliminateIfEmpty(owner);
      } else {
        const loss = Math.min(r.troops - 1, Math.round(r.troops * clamp((rp / gp) * 0.65, 0.05, 0.75)));
        r.troops -= loss; r.unrest = 40;
        addLog(`🔥 กบฏที่ ${REGION[rid].name} ถูกปราบลง ทหาร${factionName(owner)}เสียชีวิต ${loss} นาย`, owner === G.player ? 'warn' : '', [owner]);
      }
    }
  });
  Object.keys(G.relations).forEach(k => {
    const v = G.relations[k];
    if (G.alliances[k]) {
      if (v > 20) G.relations[k] = Math.max(20, v - 2);
      else if (v < 0) G.relations[k] = Math.min(0, v + 2);
    } else if (v > 0) G.relations[k] = Math.max(0, v - 2);
    else if (v < 0) G.relations[k] = Math.min(0, v + 2);
  });
}

function phaseThroneAndAdvance() {
  const owner = R(THRONE_ID).owner;
  if (isNeutral(owner)) { G.throneHolder = null; G.throneHoldSeasons = 0; }
  else {
    if (G.throneHolder !== owner) { G.throneHolder = owner; G.throneHoldSeasons = 0; }
    G.throneHoldSeasons++;
    addLog(`👑 ${factionName(owner)} ครองนครบัลลังก์ ${G.throneHoldSeasons}/${META.throneWinSeasons} ฤดู`, owner === G.player ? 'good' : 'big', [owner]);
  }
  recordPower();
  if (checkGameOver()) return false;
  G.turn++;
  return true;
}

function phaseStartSeason() {
  G.ap = META.apPerTurn;
  MAIN_IDS.forEach(id => {
    const f = F(id);
    f.taxLevyUsed = false; f.blackMarketUsed = false; f.espionageTargetsUsed = []; f.goldIncomePenalty = 0;
    if (f.leaderDeadTurns > 0) {
      f.leaderDeadTurns--;
      if (f.leaderDeadTurns === 0 && f.alive) addLog(`👑 ${f.leaderName} ขึ้นเป็นประมุขคนใหม่ของ${factionName(id)}`, id === G.player ? 'good' : '', [id]);
    }
    ['assassinResist', 'betrayalPrep', 'secretTunnel'].forEach(b => { if (f.buffs[b] > 0) f.buffs[b]--; });
    if (f.offerCooldown > 0) f.offerCooldown--;
    if (f.decreeCooldown > 0) f.decreeCooldown--;
    if (f.brandedTurns > 0) f.brandedTurns--;
    COUNCIL_ROLES.forEach(role => {
      const c = f.council[role];
      if (c.status === 'pending' && G.turn >= c.readyTurn) {
        c.status = 'active';
        if (id === G.player) addLog(`🎖 ${ADV.council.roles[role].name}คนใหม่เริ่มปฏิบัติหน้าที่`, 'good', [id]);
      }
    });
  });
  // รักษาสัญญาพันธมิตรครบปี: ชื่อเสียงดีขึ้นทั้งสองฝ่าย
  Object.keys(G.alliances).forEach(k => {
    const age = G.turn - (G.allianceSince[k] ?? G.turn);
    if (age > 0 && age % 4 === 0) k.split('|').forEach(id => addRep(id, REP.changes.allianceKeptYear));
  });
  updateSupplyLines();
  REGION_IDS.forEach(rid => {
    const r = R(rid);
    r.capturedThisTurn = false; r.goldBlockedThisTurn = false;
    if (r.wallSabotagedTurns > 0) r.wallSabotagedTurns--;
    ['scorchedTurns', 'fortBrokenTurns', 'cannotHoldTurns'].forEach(k => { if (r[k] > 0) r[k]--; });
    if (r.mercTurns > 0 && --r.mercTurns === 0) {
      const leave = Math.min(r.mercs, r.troops - 1);
      r.troops -= leave; r.mercs = 0;
      if (leave > 0) addLog(`💰 สัญญาทหารรับจ้างที่ ${REGION[rid].name} หมดลง ${leave} นายเก็บของออกจากเมือง`, r.owner === G.player ? 'warn' : '', [r.owner]);
    }
  });
  // สายลับหมดเวลาทีละฤดู
  Object.values(G.intel).forEach(m => Object.keys(m).forEach(k => { if (--m[k] <= 0) delete m[k]; }));
  addLog(`${seasonIcon()} ฤดู${season().nameTh} ปีที่ ${year()} เริ่มต้น`, 'season', [G.player]);
  rollEvent();
}
function seasonIcon() { return { spring: '🌱', summer: '☀', autumn: '🍂', winter: '❄' }[season().id]; }

// บทเรียน: ศัตรูบุกตามบทที่เขียนไว้ใน G.lesson.attacks = [{ turn, by, from, to, n, tactic }]
// ใช้สูตรการรบจริง (resolveAttack) แต่ข้ามการคิดแต้มของ AI · ข้ามถ้าสถานการณ์เปลี่ยนไปจนบุกไม่ได้
function lessonAttacks() {
  (G.lesson.attacks || []).filter(a => a.turn === G.turn).forEach(a => {
    const from = R(a.from), to = R(a.to);
    if (from.owner !== a.by || to.owner === a.by || from.troops < 2 || !REGION[a.from].neighbors.includes(a.to)) return;
    resolveAttack(a.by, a.from, a.to, Math.min(a.n, from.troops - 1), a.tactic);
  });
}

// กด "จบฤดู": Phase 3 → 4 → 5 → 6 → 1 (ของฤดูถัดไป)
function endSeason() {
  if (G.over) return;
  G.seasonLog = [];
  G.pendingOffers = []; // ข้อเสนอเก่าที่ไม่ได้ตอบถือว่าหมดอายุ
  // บทเรียนแช่แข็งตระกูลอื่นไว้ เพื่อให้ทุกคนเจอสถานการณ์เดียวกัน
  if (!(G.lesson && G.lesson.freezeAI)) shuffle(aliveMain().filter(id => id !== G.player)).forEach(id => { if (F(id).alive && !G.over) aiTakeTurn(id); });
  else lessonAttacks();
  phaseEconomy();
  phaseUnrest();
  if (!phaseThroneAndAdvance()) return;
  phaseStartSeason();
  if (!G.tutorial) saveGame(); // เกมบทเรียนไม่บันทึกทับเซฟจริง
}

// ---------------------------------------------------------------- บันทึก
const SAVE_KEY = 'dusk-of-crowns-save';
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); return true; } catch (e) { return false; } }
function readSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    return s && s.saveVersion === META.saveVersion && !s.over ? s : null;
  } catch (e) { return null; }
}
// เซฟก่อนมีระบบแผนรบ: เติมฟิลด์ที่ขาด
function migrateSave(s) {
  Object.values(s.regions).forEach(r => { Object.entries(REGION_TACTIC_DEFAULTS).forEach(([k, v]) => { if (r[k] === undefined) r[k] = v; }); });
  const d = tacticStateDefaults();
  Object.keys(d).forEach(k => { if (s[k] === undefined) s[k] = d[k]; });
  if (!s.allianceSince) s.allianceSince = Object.fromEntries(Object.keys(s.alliances).map(k => [k, s.turn]));
  if (!s.advStats) s.advStats = { decrees: 0, advisorsKilled: 0, isolatedSeasons: 0 };
  Object.values(s.factions).forEach(f => { Object.entries(advFactionDefaults(f.id)).forEach(([k, v]) => { if (f[k] === undefined) f[k] = v; }); });
  // ข่าวกรองแบบเก่าเก็บไว้ที่เมือง → ย้ายเข้า intel ของผู้เล่น
  Object.values(s.regions).forEach(r => {
    if (r.intelRevealedTurns > 0) { s.intel[s.player] = s.intel[s.player] || {}; s.intel[s.player][r.id] = r.intelRevealedTurns; }
    delete r.intelRevealedTurns;
  });
  return s;
}
function loadGame() { const s = readSave(); if (s) { G = migrateSave(s); delete G.tutorial; delete G.lesson; updateSupplyLines(); } return !!s; }
