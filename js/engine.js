// กลไกเกมทั้งหมดตาม docs/RULES.md — ไม่แตะ DOM เพื่อให้ทดสอบด้วย Node ได้
// v2.0: 5 เผ่า · สายพัฒนา (doctrine) + พิธีกรรม · ยูนิต 18 ชนิด (region.units) · Hero ประจำเผ่า · แผนที่ 21 โหนด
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
const NEUTRAL = DATA.neutralFactions;
const UNIT = DATA.units;
const UNIT_IDS = Object.keys(UNIT);
const UR = DATA.unitRules;
const HERO_RULES = DATA.heroRules;
const BASE_UNIT = ACT.recruit.defaultUnit || 'vanguard';
const unitSum = u => Object.values(u || {}).reduce((s, v) => s + (v > 0 ? v : 0), 0);

// ---------------------------------------------------------------- แปลงข้อมูล v2 ให้อยู่ในรูปที่ทั้งเกมใช้
// mapNodes คือข้อมูลจริงของแผนที่ · DATA.regions คือมุมมองเดียวกันที่เติมฟิลด์ให้ ui.js/ai.js เดิมอ่านได้
// (owner "neutral" → องครักษ์หลวงที่นครหลวง / ลอร์ดอิสระที่อื่น · พิกัด x,y ถูกย่อลงกรอบแผนที่ 920×900 ของหน้าจอเดิม
//  ส่วนพิกัดดิบอยู่ที่ mapX/mapY ให้ MapRenderer ของเฟส 3 ใช้)
const LEGACY_MAP = { x0: 120, y0: 75, sx: 760 / 740, sy: 740 / 535, ox: 150, oy: 100 };
const neutralAlias = n => {
  const a = DATA.neutralOwnerAlias[n.owner];
  return a ? (n.isThrone ? a.throne : a.default) : n.owner;
};
DATA.regions = DATA.mapNodes.map(n => ({
  ...n,
  name: n.nameTh,
  initialOwner: neutralAlias(n),
  isThrone: !!n.isThrone,
  isCapital: n.isCapital || (n.isThrone ? true : false),
  wallLevel: n.wall,
  initialTroops: unitSum(n.initialUnits),
  seaNeighbors: [],
  mapX: n.x, mapY: n.y,
  x: Math.round(LEGACY_MAP.ox + (n.x - LEGACY_MAP.x0) * LEGACY_MAP.sx),
  y: Math.round(LEGACY_MAP.oy + (n.y - LEGACY_MAP.y0) * LEGACY_MAP.sy),
}));
// ค่าโบนัสแบบเดิม (bonuses) และนิสัย AI (ai) สร้างจาก traits/aiProfile ที่เดียว
DATA.factions.forEach(f => {
  const t = f.traits;
  f.bonuses = {
    attackMultBonus: 0, defenseMultBonus: 0,
    wallCostMult: t.wallUpgradeCostMult != null ? t.wallUpgradeCostMult : 1,
    goldIncomeMult: 1,
    recruitGoldMult: t.recruitGoldMult != null ? t.recruitGoldMult : 1,
    plunderGoldMult: 1 + (t.plunderGoldMultBonus || 0),
    plunderBonusFood: t.plunderFoodBonus || 0,
    freeSeaCrossing: true,
    espionageChanceBonus: 0, espionageCostMult: 1,
    scoutExtraTurns: t.scoutDurationBonus || 0,
  };
  f.ai = f.aiProfile;
});

const FACTION = Object.fromEntries(DATA.factions.map(f => [f.id, f]));
const MAIN_IDS = DATA.factions.map(f => f.id);
const REGION = Object.fromEntries(DATA.regions.map(r => [r.id, r]));
const REGION_IDS = DATA.regions.map(r => r.id);
const CITY_IDS = DATA.regions.filter(r => r.type === 'city').map(r => r.id);
const THRONE_ID = DATA.regions.find(r => r.isThrone).id;
const EVENT = Object.fromEntries(DATA.events.map(e => [e.id, e]));
const DOCTRINE = {};
const HERO_DEF = {};
DATA.factions.forEach(f => {
  HERO_DEF[f.starterHero.id] = { ...f.starterHero, faction: f.id, kind: 'starter', doctrine: null };
  f.doctrines.forEach(d => {
    DOCTRINE[d.id] = { ...d, faction: f.id };
    if (d.unlockHero) HERO_DEF[d.unlockHero.id] = { ...d.unlockHero, faction: f.id, kind: 'doctrine', doctrine: d.id };
  });
});
// ระยะทาง (จำนวนก้าว) ระหว่างทุกคู่โหนด — ใช้กับรัศมีการมองเห็น
const DIST = (() => {
  const d = {};
  REGION_IDS.forEach(a => {
    d[a] = { [a]: 0 };
    const q = [a];
    while (q.length) {
      const c = q.shift();
      REGION[c].neighbors.forEach(n => { if (d[a][n] === undefined) { d[a][n] = d[a][c] + 1; q.push(n); } });
    }
  });
  return d;
})();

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
// ทหารรับจ้างเป็นสัญญากลางที่ทุกเผ่าจ้างได้ (v2) · กบฏไร้ธงถูกถอดออกพร้อมความสามารถฝ่ายชุด v1
const abilityOf = (id, abilityId) => (abilityId === 'mercenaries' && FACTION[id] ? ACT.mercenaries : null);
const factionName = id => (FACTION[id] ? FACTION[id].nameTh : NEUTRAL[id].nameTh);
const shortName = id => (FACTION[id] ? FACTION[id].shortName : NEUTRAL[id].nameTh);
const factionColor = id => (FACTION[id] ? FACTION[id].color : NEUTRAL[id].color);
const traitOf = (id, key, def = 0) => (FACTION[id] && FACTION[id].traits[key] != null ? FACTION[id].traits[key] : def);
const maxAlliancesOf = id => traitOf(id, 'maxAlliances', META.maxAlliancesPerFaction);
// แท็กเผ่าพันธุ์ (traits.raceTags เช่น undead, living, dwarf) — ใช้แทนการเช็ก id เผ่าตรง ๆ
const raceHas = (id, tag) => (traitOf(id, 'raceTags', []) || []).includes(tag);

// ---------------------------------------------------------------- สายพัฒนา (doctrine) และค่าปรับ (modifiers)
// F(id).doctrines = ทุกสาย/ทุกขั้นที่ปลดล็อก เรียงตามลำดับที่ได้ (ขั้น 1 → ขั้น 2 …) · F(id).doctrine = สายขั้น 1 ที่เลือก (รากของสาย)
const unlockedDoctrines = id => (!G || isNeutral(id) ? [] : (F(id).doctrines || []).map(d => DOCTRINE[d]).filter(Boolean));
// สายล่าสุดที่ปลดล็อก (ขั้นสูงสุด) — ใช้หาพิธีกรรมที่ใช้งานอยู่
function doctrineOf(id) { const list = unlockedDoctrines(id); return list.length ? list[list.length - 1] : null; }
// รวมค่า modifier จากทุกสายที่ปลดล็อก: op "add" บวกสะสมทุกขั้น · op "set" ทับค่า (ขั้นที่ปลดล็อกทีหลังชนะ)
function mod(id, stat, def = 0) {
  let v = def, set;
  unlockedDoctrines(id).forEach(d => d.modifiers.forEach(m => { if (m.stat === stat) { if (m.op === 'set') set = m.value; else v += m.value; } }));
  return set !== undefined ? set : v;
}
const hasDoctrine = (id, did) => !isNeutral(id) && (F(id).doctrines || []).includes(did);
function unitAvailable(id, unitType) {
  const u = UNIT[unitType];
  if (!u || isNeutral(id)) return false;
  if (u.isBase) return true;
  return u.faction === id && hasDoctrine(id, u.doctrine);
}
const availableUnits = id => UNIT_IDS.filter(k => unitAvailable(id, k));

// ---------------------------------------------------------------- ยูนิต: ตัวช่วยจัดการกองทัพ { vanguard: 120, raider: 40, ... }
function cleanUnits(u) { Object.keys(u).forEach(k => { const v = Math.floor(u[k] || 0); if (v > 0) u[k] = v; else delete u[k]; }); return u; }
function addUnits(dst, src) { Object.entries(src || {}).forEach(([k, v]) => { if (v > 0) dst[k] = (dst[k] || 0) + Math.floor(v); }); return dst; }
function subUnits(dst, src) { Object.entries(src || {}).forEach(([k, v]) => { if (dst[k]) dst[k] -= Math.min(dst[k], v); }); return cleanUnits(dst); }
// แบ่งตามสัดส่วน (เศษที่เหลือแจกตามเศษทศนิยมมากสุด) — คืนกองใหม่ ไม่แก้ต้นฉบับ
function takeProportional(units, n) {
  const total = unitSum(units);
  n = clamp(Math.floor(n), 0, total);
  if (!n) return {};
  const keys = Object.keys(units).filter(k => units[k] > 0);
  const out = {};
  let used = 0;
  const frac = keys.map(k => { const raw = units[k] * n / total; out[k] = Math.floor(raw); used += out[k]; return [k, raw - out[k]]; })
    .sort((a, b) => b[1] - a[1]);
  for (let i = 0; used < n && i < frac.length * 3; i++) {
    const k = frac[i % frac.length][0];
    if (out[k] < units[k]) { out[k]++; used++; }
  }
  return cleanUnits(out);
}
// แจกยอดสูญเสียตามน้ำหนัก (count × weight) — แนวหน้ารับดาเมจแทนแนวหลังก่อน · คืนยอดที่ตายแยกชนิด
function lossPlan(units, loss, weightOf) {
  const out = {};
  let left = clamp(Math.floor(loss), 0, unitSum(units));
  let guard = 0;
  while (left > 0 && guard++ < 50) {
    const pool = Object.keys(units).filter(k => units[k] - (out[k] || 0) > 0);
    if (!pool.length) break;
    const w = k => (units[k] - (out[k] || 0)) * Math.max(0.01, weightOf(k));
    const W = pool.reduce((s, k) => s + w(k), 0);
    let given = 0;
    const fr = pool.map(k => {
      const cap = units[k] - (out[k] || 0);
      const want = Math.min(cap, left * w(k) / W);
      const g = Math.floor(want);
      out[k] = (out[k] || 0) + g; given += g;
      return [k, want - g, cap - g];
    }).sort((a, b) => b[1] - a[1]);
    left -= given;
    for (const [k, , capLeft] of fr) { if (left <= 0) break; if (capLeft > 0) { out[k] = (out[k] || 0) + 1; left--; } }
  }
  return cleanUnits(out);
}
const frontlineWeight = k => (UNIT[k] ? UNIT[k].frontlineWeight : 1);
// ตัดยอดตายออกจากกอง (แนวหน้าก่อน) แล้วคืนจำนวนที่ตายจริงแยกชนิด
function applyCasualties(units, loss) { const p = lossPlan(units, loss, frontlineWeight); subUnits(units, p); return p; }
function removeProportional(units, n) { const p = takeProportional(units, n); subUnits(units, p); return p; }
// สร้างกองผสมจากสัดส่วน เช่น กบฏ { vanguard: .6, raider: .25, ranged: .15 }
function unitsFromMix(total, mix) {
  total = Math.max(0, Math.floor(total));
  const scaled = Object.fromEntries(Object.entries(mix).map(([k, v]) => [k, v * 1000]));
  return takeProportional(scaled, Math.min(total, unitSum(scaled)));
}
// ยอดรวมทหาร: troopsOf(region) = ในเมือง · troopsOf(factionId) = ทั้งเผ่า · troopsOf(unitsObj) = กองนั้น
function troopsOf(x) {
  if (typeof x === 'string') return regionsOf(x).reduce((s, r) => s + unitSum(r.units), 0);
  if (x && x.units) return unitSum(x.units);
  return unitSum(x);
}
// ใส่ตัวอ่าน region.troops (ไม่ถูกบันทึกลงเซฟ) ให้โค้ดหน้าจอ/เหตุการณ์เดิมใช้ได้
// อ่าน = ยอดรวม · เขียน = เพิ่มเป็นทหารราบแนวหน้า หรือลดตามสัดส่วนทุกชนิด
function setRegionTroops(r, v) {
  v = Math.max(0, Math.floor(v));
  const cur = unitSum(r.units);
  if (v > cur) addUnits(r.units, { [BASE_UNIT]: v - cur });
  else if (v < cur) removeProportional(r.units, cur - v);
}
function attachRegion(r) {
  if (!r.units) r.units = {};
  Object.defineProperty(r, 'troops', {
    get() { return unitSum(this.units); },
    set(v) { setRegionTroops(this, v); },
    enumerable: false, configurable: true,
  });
  return r;
}
function attachAllRegions(state) { Object.values(state.regions).forEach(attachRegion); }
const hasTag = (k, tag) => !!UNIT[k] && UNIT[k].tags.includes(tag);
// สัดส่วนแต่ละแท็กในกอง (ยูนิตที่มีหลายแท็กนับครบทุกแท็ก)
function tagShares(units) {
  const total = unitSum(units), s = {};
  if (!total) return s;
  Object.entries(units).forEach(([k, n]) => { (UNIT[k] ? UNIT[k].tags : []).forEach(t => { s[t] = (s[t] || 0) + n / total; }); });
  return s;
}
// กองผสมเฉลี่ยของทั้งเผ่า (ใช้ประเมินเมื่อยังไม่รู้ว่าจะส่งกองไหน)
function factionMix(id) { const u = {}; regionsOf(id).forEach(r => addUnits(u, r.units)); return u; }

// ---------------------------------------------------------------- Hero: สถานะ ชุดเกราะ นำทัพ บาดเจ็บ ตายถาวร ถ้วยรางวัล ผู้สืบทอด
// สถานะ: active (ประจำการ) · injured (พักฟื้นที่เมืองหลวง) · slain (ตายถาวร)
const GEAR = DATA.gear;
const GEAR_SLOTS = DATA.gearRules.slots;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
function heroList(filter = () => true) { return Object.values((G && G.heroes) || {}).filter(filter); }
const heroesOf = (fid, status = null) => heroList(h => h.faction === fid && (!status || h.status === status));
const heroesAt = (rid, fid = null) => heroList(h => h.location === rid && h.status === 'active' && (!fid || h.faction === fid));
const heroById = id => (G && G.heroes && G.heroes[id]) || null;
// ค่าสถิติของ Hero = ทักษะประจำตัว + ชุดที่สวมอยู่ (ชิ้นละ +2% ถึง +3%)
function heroStat(h, stat) {
  let v = h.skills.filter(k => k.stat === stat).reduce((a, k) => a + k.value, 0);
  Object.values(h.gear || {}).forEach(gid => { const g = GEAR[gid]; if (g && g.bonus.stat === stat) v += g.bonus.value; });
  return v;
}
function heroSkill(heroes, stat) { return heroes.reduce((s, h) => s + heroStat(h, stat), 0); }
function heroSlotFree(rid, fid, ignore = []) {
  return heroList(h => h.location === rid && h.faction === fid && h.status !== 'slain' && !ignore.includes(h.id)).length < (REGION[rid].maxHeroes || HERO_RULES.maxPerNode);
}
function heroHome(fid, exclude = null) {
  const mine = regionsOf(fid).filter(r => r.id !== exclude);
  if (!mine.length) return null;
  const cap = F(fid).capitalId;
  const order = mine.slice().sort((a, b) => (b.id === cap) - (a.id === cap) || (REGION[b.id].type === 'city') - (REGION[a.id].type === 'city') || b.troops - a.troops);
  return (order.find(r => heroSlotFree(r.id, fid)) || order[0]).id;
}
const leaderOf = fid => heroList(h => h.faction === fid && h.isLeader && h.status !== 'slain')[0] || null;
function newHeroRecord(fid, id, def, kind, location, extra = {}) {
  const pal = FACTION[fid].palette;
  return {
    id, defId: def.id, faction: fid, nameTh: def.nameTh, kind, doctrine: def.doctrine || null,
    status: 'active', location, recoverTurns: 0, isLeader: kind === 'starter',
    skills: (def.baseSkills || []).map(s => ({ ...s })), gear: { ...(def.defaultGear || {}) },
    colors: { primary: pal.primary, secondary: pal.secondary, trim: pal.trim },
    joinedTurn: G.turn, battles: 0, kills: 0, ...extra,
  };
}
function spawnHero(fid, defId, location) {
  const def = HERO_DEF[defId];
  if (!def || def.faction !== fid) return null;
  const old = G.heroes[defId];
  if (def.unique && old) return null; // Hero ไม่ซ้ำ: ตัวนี้เคยมีแล้ว (ตายแล้วต้องแต่งตั้งผู้สืบทอด ไม่ใช่สร้างตัวเดิม)
  G.heroes[defId] = newHeroRecord(fid, defId, def, def.kind, location);
  return G.heroes[defId];
}
// โบนัสจาก Hero ในกองทัพเดียวกัน (ทักษะ + ชุด รวมแล้วไม่เกินเพดาน buffCap = +25%)
function heroCombatBonus(heroes, side, tactic, units) {
  if (!heroes.length) return 0;
  const sh = tagShares(units || {});
  let b = side === 'attack' ? heroSkill(heroes, 'hero.armyAtkMult') : heroSkill(heroes, 'hero.armyDefMult');
  if (tactic === 'siege') b += heroSkill(heroes, 'hero.siegeBonus');
  if (tactic === 'flank') b += heroSkill(heroes, 'hero.flankBonus');
  if (tactic === 'ambush') b += heroSkill(heroes, 'hero.ambushBonus');
  b += heroSkill(heroes, 'hero.magicBonus') * (sh.magic || 0) * 2;
  b += heroSkill(heroes, 'hero.rangedBonus') * (sh.ranged || 0) * 2;
  return clamp(b, 0, HERO_RULES.buffCap);
}
// วาง Hero ที่โหนดที่ต้องการ ถ้าเต็ม (2 ตัว) ไปเมืองหลวง/เมืองที่ว่าง
function placeHero(h, preferred) {
  h.location = preferred && R(preferred).owner === h.faction && heroSlotFree(preferred, h.faction, [h.id]) ? preferred : (heroHome(h.faction) || h.location);
}
function heroInjure(h, turns, home) {
  h.status = 'injured'; h.recoverTurns = turns; h.location = home;
  if (h.isLeader) F(h.faction).leaderDeadTurns = Math.max(F(h.faction).leaderDeadTurns, turns); // ประมุขนอนเจ็บ = ราชการสะดุด
}
// ถ้วยรางวัลสงคราม: ชิ้นส่วนชุด 1 ชิ้นของ Hero ที่ตายในสนามรบตกเป็นของฝ่ายที่สังหาร · ชิ้นที่เหลือคนสนิทนำกลับคลังของเผ่า
function lootTrophy(h, killer) {
  const slots = GEAR_SLOTS.filter(s => h.gear[s]);
  let trophy = null;
  if (killer && !isNeutral(killer) && slots.length) {
    const s = pick(slots);
    trophy = h.gear[s]; delete h.gear[s];
    F(killer).armory.push(trophy);
    autoEquip(killer);
  }
  Object.keys(h.gear).forEach(s => { F(h.faction).armory.push(h.gear[s]); delete h.gear[s]; });
  return trophy;
}
// ถ้วยรางวัลที่ถูกยึดในศึกล่าสุด { heroId: gearId } — ให้ BattleReport อ่าน (ไม่อยู่ใน G จึงไม่ลงเซฟ)
let battleTrophies = {};
function heroSlay(h, cause, killer = null) {
  const wasLeader = h.isLeader;
  h.status = 'slain'; h.recoverTurns = 0; h.slainTurn = G.turn; h.slainCause = cause; h.killedBy = killer;
  h.lastGear = { ...h.gear }; // ชุดที่สวมตอนสิ้นชีพ (ให้คัตซีน/หอบัญชาการวาดหุ่นเต็มชุด)
  const f = F(h.faction);
  f.heroesLost = (f.heroesLost || 0) + 1;
  const trophy = lootTrophy(h, killer);
  battleTrophies[h.id] = trophy;
  if (killer && !isNeutral(killer)) { const k = heroList(x => x.faction === killer && x.status === 'active' && x.location === h.diedAt)[0]; if (k) k.kills++; }
  addLog(`⚰ ${h.nameTh} แห่ง${factionName(h.faction)}สิ้นชีพ (${cause})${trophy ? ` — ${factionName(killer)}ได้${GEAR[trophy].nameTh}เป็นถ้วยรางวัล` : ''}`,
    h.faction === G.player ? 'bad' : killer === G.player ? 'good' : 'big', [h.faction, killer].filter(Boolean));
  addChronicle(`${h.nameTh} แห่ง${factionName(h.faction)}สิ้นชีพ${killer && !isNeutral(killer) ? `ด้วยน้ำมือ${factionName(killer)}` : ''}`);
  if (wasLeader) {
    h.isLeader = false;
    f.leadersLost++;
    f.leaderDeadTurns = Math.max(f.leaderDeadTurns, META.leaderDeadDuration);
    // ผู้บัญชาการคนอื่นที่ยังอยู่รับตำแหน่งประมุขชั่วคราว
    const next = heroList(x => x.faction === h.faction && x.status !== 'slain')[0];
    if (next) { next.isLeader = true; f.leaderName = next.nameTh; } else f.leaderName = `ราชบัลลังก์ว่าง (${h.nameTh} สิ้นชีพ)`;
  }
  if (f.isPlayer && G.stats) G.stats.heroesLost = (G.stats.heroesLost || 0) + 1;
  return trophy;
}
// เมืองแตก: Hero ที่ประจำอยู่ถอยไปพักฟื้นที่เมืองหลวง
// ตายถาวรเมื่อ: กำลังพักฟื้นอยู่แล้ว (เมืองที่พักฟื้นแตก) · ไม่มีโหนดฝ่ายเราติดกันให้ถอย (ไร้ทางหนี)
function displaceHeroes(rid, oldOwner, killer = null, encircled = false) {
  if (isNeutral(oldOwner)) return [];
  const out = [];
  heroList(h => h.location === rid && h.faction === oldOwner && h.status !== 'slain').forEach(h => {
    h.diedAt = rid;
    const escape = !encircled && REGION[rid].neighbors.some(n => R(n).owner === oldOwner);
    if (h.status === 'injured') { heroSlay(h, 'เมืองที่พักฟื้นแตก', killer); out.push({ hero: h.id, fate: 'slain', cause: 'injured' }); }
    else if (!escape) { heroSlay(h, encircled ? 'ค่ายถูกวงล้อมจนแตก' : 'ถูกปิดล้อมไร้ทางหนี', killer); out.push({ hero: h.id, fate: 'slain', cause: encircled ? 'encircled' : 'noEscape' }); }
    else {
      const home = heroHome(oldOwner, rid);
      heroInjure(h, HERO_RULES.injuredSeasons, home);
      out.push({ hero: h.id, fate: 'injured', to: home });
      addLog(`🩸 ${h.nameTh} บาดเจ็บถอยไปพักฟื้นที่ ${REGION[home].name} ${HERO_RULES.injuredSeasons} ฤดู`, oldOwner === G.player ? 'bad' : '', [oldOwner]);
    }
  });
  return out;
}
// Hero ที่เลือกนำทัพออกจากเมือง (ต้องประจำการอยู่ที่เมืองนั้น)
function leadersFrom(id, fromId, heroIds) {
  return (heroIds || []).map(heroById).filter(h => h && h.faction === id && h.status === 'active' && h.location === fromId);
}
function checkLeaders(id, fromId, heroIds) {
  for (const hid of heroIds || []) {
    const h = heroById(hid);
    if (!h || h.faction !== id) return 'ไม่พบผู้บัญชาการคนนี้';
    if (h.status !== 'active') return `${h.nameTh}ยังพักฟื้นอยู่`;
    if (h.location !== fromId) return `${h.nameTh}ไม่ได้อยู่ที่${REGION[fromId].name}`;
  }
  return null;
}
// สวมชิ้นที่ดีกว่าจากคลังให้ Hero ทุกตัว (AI และ Hero ใหม่ของ AI)
function autoEquip(fid) {
  if (isNeutral(fid) || F(fid).isPlayer) return;
  heroesOf(fid).filter(h => h.status !== 'slain').forEach(h => {
    GEAR_SLOTS.forEach(slot => {
      if (h.gear[slot]) return;
      const i = F(fid).armory.findIndex(gid => GEAR[gid].slot === slot);
      if (i >= 0) { h.gear[slot] = F(fid).armory[i]; F(fid).armory.splice(i, 1); }
    });
  });
}
const gearOwned = (fid, gid) => F(fid).armory.includes(gid) || heroesOf(fid).some(h => h.status !== 'slain' && Object.values(h.gear).includes(gid));
function gearCraftCost(fid, gid) {
  const g = GEAR[gid];
  return g && g.craftGold != null ? Math.round(g.craftGold * traitOf(fid, 'gearCraftCostMult', 1)) : null;
}

// ---------------------------------------------------------------- ระบบขั้นสูง (DATA.advancedSystems)
const ADV = DATA.advancedSystems;
const REP = ADV.reputation;
const COUNCIL_ROLES = Object.keys(ADV.council.roles);
const REP_TIER_NAME = { honor: 'ผู้ทรงธรรม', neutral: 'เป็นกลาง', dread: 'ทรราช' };

// ---------- 1) สายเสบียง: เมืองที่ลากเส้นผ่านเมืองเรา/พันธมิตรกลับเมืองหลวงไม่ได้ = ถูกตัดขาด
function initialCapital(id) {
  const r = DATA.regions.find(x => x.isCapital === id);
  return r ? r.id : null;
}
function supplyReach(id, capitalId, exclude = null) {
  const seen = new Set([capitalId]);
  const q = [capitalId];
  while (q.length) {
    const cur = q.shift();
    REGION[cur].neighbors.forEach(n => {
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
    // เมืองหลวงแตก → ย้ายไปเมืองที่ทหารมากที่สุด (เลือกโหนดเมืองก่อนค่าย)
    if (!f.capitalId || R(f.capitalId).owner !== id) {
      const old = f.capitalId;
      f.capitalId = mine.slice().sort((a, b) => (REGION[b.id].type === 'city') - (REGION[a.id].type === 'city') || b.troops - a.troops)[0].id;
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

function advFactionDefaults(id) {
  return { capitalId: initialCapital(id), reputation: 0, council: newCouncil(), decreeCooldown: 0, brandedTurns: 0, freeScoutYear: 0, mercsHiredTurn: 0 };
}
// ฟิลด์ใหม่ของ v2 ต่อเผ่า
function v2FactionDefaults() {
  return { doctrine: null, doctrines: [], doctrineTurn: 0, ritualCooldown: 0, attackedThisTurn: false, heroesLost: 0, armory: [] };
}

// ---------------------------------------------------------------- ข่าวกรอง 3 ระดับ: 0 = หมอกทึบ, 1 = ข่าวชายแดน, 2 = ข่าวชัด
// ui.js และ ai.js ต้องอ่านข้อมูลเมืองของคนอื่นผ่าน getVisibleRegionInfo() เท่านั้น (บอทห้ามมองทะลุหมอก)
function intelTurns(viewerId, regionId) { return (G.intel && G.intel[viewerId] && G.intel[viewerId][regionId]) || 0; }
function revealIntel(viewerId, regionId, turns) {
  if (isNeutral(viewerId)) return;
  if (!G.intel[viewerId]) G.intel[viewerId] = {};
  G.intel[viewerId][regionId] = Math.max(intelTurns(viewerId, regionId), turns);
}
// รัศมีมองเห็นข่าวชายแดนจากโหนดที่ครอง: 1 ก้าว + โบนัสเผ่า (เอลฟ์ +1) + หอคอยสกายอาย (+1 จากตัวหอคอย)
function visionRadius(viewerId, fromId) {
  const lm = REGION[fromId].landmarkEffect;
  return 1 + traitOf(viewerId, 'visionTierBonus', 0) + (lm && lm.type === 'visionRadiusBonus' ? lm.value : 0);
}
function getIntelLevel(viewerId, regionId) {
  if (!FOG.enabled) return 2;
  const r = R(regionId);
  if (r.owner === viewerId) return 2;
  if (!isNeutral(r.owner) && !isNeutral(viewerId) && isAllied(viewerId, r.owner)) return 2;
  if (intelTurns(viewerId, regionId) > 0) return 2;
  if (isNeutral(viewerId)) return 0;
  const seenNear = REGION_IDS.some(o => R(o).owner === viewerId && DIST[o][regionId] <= visionRadius(viewerId, o));
  if (seenNear) return 1;
  const scoutedNear = FOG.scoutAction.revealNeighborsAsScouted && REGION[regionId].neighbors.some(n => intelTurns(viewerId, n) > 0);
  return scoutedNear ? 1 : 0;
}
function troopBand(troops) { return FOG.troopBands.find(b => troops <= b.max) || FOG.troopBands[FOG.troopBands.length - 1]; }
function getVisibleRegionInfo(viewerId, regionId) {
  const r = R(regionId), level = getIntelLevel(viewerId, regionId);
  const base = { level, owner: r.owner, intelTurns: intelTurns(viewerId, regionId), type: REGION[regionId].type };
  const publicStance = isNeutral(r.owner) ? 'hold' : null; // ฝ่ายอิสระปักหลักเสมอ
  if (level === 2) {
    return { ...base, troopsText: String(r.troops), troopsEst: r.troops, troopsMin: r.troops, troopsMax: r.troops, units: { ...r.units },
      heroes: heroesAt(regionId, r.owner).map(h => h.id),
      encamp: r.encamp ? { since: r.encamp.since, ready: G.turn > r.encamp.since } : null,
      wall: r.wall, effWall: effectiveWall(null, r), defenseStance: effectiveStance(r), unrest: isNeutral(r.owner) ? null : r.unrest };
  }
  if (level === 1 && isConcealed(r) && !(!isNeutral(viewerId) && isAllied(viewerId, r.owner))) {
    return { ...base, troopsText: 'ค่ายเปล่า', troopsEst: 0, troopsMin: 0, troopsMax: 0, units: null, heroes: null, wall: r.wall, effWall: r.wall,
      defenseStance: null, unrest: null, concealed: true };
  }
  if (level === 1) {
    const band = troopBand(r.troops), i = FOG.troopBands.indexOf(band);
    return { ...base, troopsText: band.label, troopsEst: band.aiEstimate, troopsMin: i ? FOG.troopBands[i - 1].max + 1 : 0,
      troopsMax: i === FOG.troopBands.length - 1 ? null : band.max, units: null, heroes: null, wall: r.wall, effWall: r.wall, defenseStance: publicStance, unrest: null };
  }
  return { ...base, troopsText: '?', troopsEst: FOG.fogTroopEstimate, troopsMin: null, troopsMax: null, units: null, heroes: null,
    wall: null, effWall: null, defenseStance: publicStance, unrest: null };
}

// ---------------------------------------------------------------- สร้างเกม
const REGION_TACTIC_DEFAULTS = { defenseStance: 'hold', scorchedTurns: 0, fortBrokenTurns: 0, cannotHoldTurns: 0, mercUnits: {}, mercTurns: 0, defBuff: null, atkBuff: null, encamp: null };
function tacticStateDefaults() {
  return {
    intel: {},           // intel[ผู้มอง][เมือง] = จำนวนฤดูที่สายลับยังส่องอยู่ (หมอกแยกของใครของมัน)
    playerTactics: [],
    tacticStats: Object.fromEntries(Object.keys(DATA.combatTactics.attack).map(k => [k, { used: 0, won: 0 }])),
    stanceStats: Object.fromEntries(Object.keys(DATA.combatTactics.defense).map(k => [k, { used: 0, held: 0 }])),
  };
}
function initialRelation(a, b) {
  const t = DATA.diplomacyBase;
  if (t[a] && t[a][b] != null) return t[a][b];
  if (t[b] && t[b][a] != null) return t[b][a];
  return 0;
}
// opts: { ironman: true } = ปิดระบบแต่งตั้งผู้สืบทอดเมื่อ Hero ตายถาวร
function newGame(playerId, difficulty = 'normal', opts = {}) {
  const factions = {};
  DATA.factions.forEach(f => {
    factions[f.id] = {
      id: f.id, isPlayer: f.id === playerId, alive: true, eliminated: false,
      gold: META.startingResources.gold, food: META.startingResources.food, influence: META.startingResources.influence,
      leaderName: f.leaderName, leaderDeadTurns: 0,
      ...advFactionDefaults(f.id),
      ...v2FactionDefaults(),
      taxLevyUsed: false, blackMarketUsed: false, espionageTargetsUsed: [], goldIncomePenalty: 0,
      buffs: { assassinResist: 0, assassinResistAmount: 0, nextEspionageBonus: 0, betrayalPrep: 0, secretTunnel: 0, warcry: 0 },
      offerCooldown: 0, leadersLost: 0,
    };
  });
  const regions = {};
  DATA.regions.forEach(r => {
    regions[r.id] = {
      id: r.id, owner: r.initialOwner, units: { ...r.initialUnits }, wall: r.wallLevel, unrest: 0,
      baseGold: r.baseGold, capturedThisTurn: false, wallSabotagedTurns: 0, goldBlockedThisTurn: false,
      ...REGION_TACTIC_DEFAULTS, mercUnits: {},
    };
  });
  const relations = {};
  MAIN_IDS.forEach(a => MAIN_IDS.forEach(b => { if (a < b) relations[pairKey(a, b)] = initialRelation(a, b); }));

  G = {
    saveVersion: META.saveVersion, version: META.saveVersion, turn: 1, difficulty, player: playerId, ironman: !!opts.ironman,
    factions, regions, relations, alliances: {}, marriages: {},
    throneHolder: null, throneHoldSeasons: 0, throneWar: null,
    ap: META.apPerTurn, pendingOffers: [], currentEvent: null,
    recentEvents: [], usedOnceEvents: [],
    seasonLog: [], log: [], chronicle: [], powerHistory: [],
    over: false, result: null, stats: { battlesWon: 0, battlesLost: 0, plotsSucceeded: 0, unitsRaised: 0 },
    ...tacticStateDefaults(),
    allianceSince: {},
    advStats: { decrees: 0, advisorsKilled: 0, isolatedSeasons: 0, rituals: 0, doctrines: 0 },
    heroes: {},
  };
  attachAllRegions(G);
  // ผู้นำเริ่มต้น 1 ตัวต่อเผ่า ประจำเมืองหลวง
  DATA.factions.forEach(f => spawnHero(f.id, f.starterHero.id, G.factions[f.id].capitalId));
  updateSupplyLines();
  recordPower(0);
  addLog(`ปีที่ 1 ฤดูใบไม้ผลิ — ${META.introLore}`, 'big');
  addChronicle(`${FACTION[playerId].leaderName} แห่ง${FACTION[playerId].nameTh} ประกาศอ้างสิทธิ์เหนือบัลลังก์${G.ironman ? ' (โหมด Ironman)' : ''}`);
  return G;
}

// ---------------------------------------------------------------- ตัวช่วยสถานะ
const F = id => G.factions[id];
const R = id => G.regions[id];
const season = () => DATA.seasons[(G.turn - 1) % 4];
const year = () => Math.floor((G.turn - 1) / 4) + 1;
const diff = () => DATA.difficulties[G.difficulty];
const regionsOf = id => REGION_IDS.filter(r => G.regions[r].owner === id).map(R);
const citiesOf = id => CITY_IDS.filter(r => G.regions[r].owner === id).map(R);
const aliveMain = () => MAIN_IDS.filter(id => G.factions[id].alive);
const rel = (a, b) => (a === b ? 100 : isNeutral(a) || isNeutral(b) ? 0 : G.relations[pairKey(a, b)]);
function addRel(a, b, d) {
  if (a === b || isNeutral(a) || isNeutral(b)) return;
  const k = pairKey(a, b);
  G.relations[k] = clamp(Math.round(G.relations[k] + d), -100, 100);
}
const isAllied = (a, b) => a !== b && !!G.alliances[pairKey(a, b)];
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
// ค่าเกณฑ์ทหาร 1 ครั้ง: ราคาทองคูณตัวคูณเผ่า (ลดด้วยผู้ดูแลพระคลัง) · จำนวนคูณ recruitCountMult
function recruitCost(id, unitType = BASE_UNIT) {
  const u = UNIT[unitType];
  if (!u) return null;
  const disc = advisorActive(id, 'treasurer') ? 1 - ADV.council.roles.treasurer.recruitDiscount : 1;
  return {
    unit: unitType,
    gold: Math.round(u.goldCost * traitOf(id, 'recruitGoldMult', 1) * disc),
    food: u.foodCost,
    count: Math.max(1, Math.round(u.recruitCount * traitOf(id, 'recruitCountMult', 1))),
  };
}
function recruitGoldCost(id, unitType = BASE_UNIT) { return recruitCost(id, unitType).gold; }
function wallCost(id, region) {
  const next = region.wall + 1;
  const max = Math.min(ACT.upgradeWall.maxLevel, REGION[region.id].maxWall != null ? REGION[region.id].maxWall : ACT.upgradeWall.maxLevel);
  if (next > max) return null;
  return Math.round(ACT.upgradeWall.costsByNextLevel[next] * FACTION[id].bonuses.wallCostMult);
}
function freeScoutAvailable(id) { return advisorActive(id, 'spymaster') && F(id).freeScoutYear !== year(); }
function espionageCost(id, type) {
  const c = ACT.espionage[type];
  if (type === 'scout' && freeScoutAvailable(id)) return { gold: 0, influence: 0, free: true }; // หัวหน้าสายลับ: สอดแนมฟรีปีละครั้ง
  return { gold: Math.floor(c.goldCost * FACTION[id].bonuses.espionageCostMult), influence: c.influenceCost };
}
// ฝ่ายป้องกันแผนลับ: สายศรัทธา (espionage.defense) + Hero ที่มีทักษะต่อต้านสายลับ (รวมไม่เกินเพดาน Hero)
function espionageDefense(targetFaction) {
  if (!targetFaction || isNeutral(targetFaction)) return 0;
  return mod(targetFaction, 'espionage.defense') + Math.min(HERO_RULES.buffCap, heroSkill(heroesOf(targetFaction, 'active'), 'hero.espionageDef'));
}
function espionageChance(actor, type, targetFaction) {
  const c = ACT.espionage[type];
  let p = c.baseChance + FACTION[actor].bonuses.espionageChanceBonus + F(actor).buffs.nextEspionageBonus + mod(actor, 'espionage.chanceBonus');
  const sm = ADV.council.roles.spymaster;
  if (advisorActive(actor, 'spymaster')) p += sm.spyBonus;
  if (targetFaction && advisorVacant(targetFaction, 'spymaster')) p += sm.vacantSpyVuln; // ไม่มีหัวหน้าสายลับคอยกัน
  if (type !== 'scout') p -= espionageDefense(targetFaction);
  if (type === 'assassinate' && targetFaction && F(targetFaction).buffs.assassinResist > 0) p -= F(targetFaction).buffs.assassinResistAmount;
  return clamp(p, 0.05, 0.95);
}

// ---------------------------------------------------------------- เศรษฐกิจ
// ค่าบำรุงคิดรายชนิดยูนิต: ทอง Σ n×goldUpkeep · เสบียง Σ n×foodUpkeep × foodUpkeepMult ของเผ่า × ฤดู
function unitsUpkeep(id, units, foodSeasonMult = 1) {
  let gold = 0, food = 0;
  Object.entries(units).forEach(([k, n]) => { const u = UNIT[k]; if (!u) return; gold += n * u.goldUpkeep; food += n * u.foodUpkeep; });
  return { gold: gold * traitOf(id, 'goldUpkeepMult', 1), food: food * traitOf(id, 'foodUpkeepMult', 1) * foodSeasonMult };
}
function incomeOf(id) {
  const f = F(id), fac = FACTION[id], s = season();
  const isAI = !f.isPlayer;
  const aiMult = isAI ? diff().aiIncomeMult : 1;
  const rs = regionsOf(id);
  const goldMult = fac.bonuses.goldIncomeMult + mod(id, 'economy.goldIncomeMult');
  let gold = 0, food = 0, landmarkGold = 0;
  rs.forEach(r => {
    const uf = 1 - r.unrest * 0.005;
    const lm = REGION[r.id].landmarkEffect;
    if (lm && lm.type === 'goldIncomeBonus') landmarkGold += lm.value; // ท่าเรือการค้า: ทองคงที่ต่อฤดู
    if (r.scorchedTurns > 0) return; // เมืองที่ถูกเผา: ไม่มีผลผลิต
    const iso = r.isolated ? ADV.supplyLines.isolatedYieldMult : 1;
    if (!r.goldBlockedThisTurn) gold += r.baseGold * s.goldMult * uf * goldMult * iso;
    food += REGION[r.id].baseFood * s.foodMult * uf * iso;
  });
  const allies = alliesOf(id).length;
  const tr = ADV.council.roles.treasurer;
  gold *= advisorActive(id, 'treasurer') ? 1 + tr.goldBonus : 1 + tr.vacantPenalty;
  gold = (gold * (1 - f.goldIncomePenalty) + allies * 5 + landmarkGold) * aiMult;
  food *= aiMult;
  let upGold = 0, upFood = 0;
  rs.forEach(r => {
    const scorchedMult = r.scorchedTurns > 0 ? TAC.defense.scorched.scorchedUpkeepMult : 1;
    const u = unitsUpkeep(id, r.units, s.foodUpkeepMult * scorchedMult);
    upGold += u.gold; upFood += u.food;
  });
  // ค่าจ้างทหารรับจ้างตามสัญญาที่ยังเหลือ
  const ma = ACT.mercenaries;
  const upMerc = rs.reduce((t, r) => t + (r.mercTurns > 0 ? ma.upkeepGold * (unitSum(r.mercUnits) / ma.troops) : 0), 0);
  upGold += upMerc;
  const influence = Math.floor(2 + 0.5 * rs.length + (R(THRONE_ID).owner === id ? 5 : 0));
  return {
    grossGold: Math.round(gold), grossFood: Math.round(food), upGold: Math.round(upGold), upFood: Math.round(upFood),
    gold: Math.round(gold - upGold), food: Math.round(food - upFood), influence, allies, upMerc: Math.round(upMerc),
  };
}

// ทหารหนีทัพ: ยูนิต fearless/undead ไม่หนี · เผ่าที่ภูมิคุ้มกันไม่หนีเลย · Hero ประจำเมืองลดยอดหนี 50% (+ ทักษะ moraleAnchor)
function desertionImmune(id) { return !!traitOf(id, 'immuneToDesertion', false) || mod(id, 'unit.immuneToDesertion', false) === true; }
function desertRegion(r, pct) {
  const id = r.owner;
  if (desertionImmune(id)) return 0;
  const heroes = heroesAt(r.id, id);
  if (heroes.length) pct *= (1 - HERO_RULES.desertionReduction) * (1 - clamp(heroSkill(heroes, 'hero.moraleAnchor'), 0, 0.9));
  const loyal = k => hasTag(k, 'fearless') || hasTag(k, 'undead');
  const pool = Object.fromEntries(Object.entries(r.units).filter(([k]) => !loyal(k)));
  const total = unitSum(r.units);
  const n = Math.min(Math.max(0, total - 1), unitSum(pool), Math.floor(total * pct));
  if (n <= 0) return 0;
  subUnits(r.units, takeProportional(pool, n));
  return n;
}
function desert(id, pct) {
  let lost = 0;
  regionsOf(id).forEach(r => {
    const l = desertRegion(r, pct);
    lost += l;
    if (l > 0) r.unrest = clamp(r.unrest + 10, 0, 100);
  });
  return lost;
}

// ---------------------------------------------------------------- เส้นทาง
// เป้าหมายการบุกจากเมือง from: เพื่อนบ้าน และเมืองที่ไปถึงได้โดยเดินผ่านดินแดนพันธมิตร 1 เมือง
function attackTargets(id, fromId) {
  const out = [];
  const seen = new Set();
  const add = (target, via, sea) => {
    if (seen.has(target)) return;
    const owner = R(target).owner;
    if (owner === id) return;
    if (!via && chokepointBlock(id, fromId, target)) return;
    seen.add(target);
    out.push({ target, via, sea, betrayal: isAllied(id, owner) });
  };
  REGION[fromId].neighbors.forEach(n => add(n, null, false));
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
  return REGION[fromId].neighbors.filter(n => R(n).owner === id).map(n => ({ target: n, sea: false }));
}
function seaCost() { return 0; }

// ---------------------------------------------------------------- ค่ายและแลนด์มาร์ก (Type B: DATA.typeBRules)
const TB = DATA.typeBRules;
const isCamp = rid => TB.campTypes.includes(REGION[rid].type);
// ตั้งค่าย: ทัพของเผ่าหลักเข้าประจำค่าย/แลนด์มาร์ก → บันทึกฤดูที่ตั้ง (บุกฟรีได้ตั้งแต่ฤดูถัดไป)
function markEncamp(r) {
  if (!isCamp(r.id) || isNeutral(r.owner) || r.troops < 1) { if (r.troops < 1) r.encamp = null; return; }
  if (!r.encamp) r.encamp = { since: G.turn, usedTurn: 0 };
}
function freeStrikeReady(id, fromId) {
  const r = R(fromId);
  return isCamp(fromId) && r.owner === id && !!r.encamp && G.turn > r.encamp.since && r.encamp.usedTurn !== G.turn;
}
// Chokepoint: ค่ายที่มีทัพประจำ (≥ chokepointMinTroops) ปิดเส้นทางระหว่างโหนดรอบค่ายสำหรับศัตรู — ต้องตีค่ายให้แตกก่อน
function chokepointBlock(attacker, fromId, targetId) {
  if (isCamp(targetId) && REGION[targetId].chokepoint) return null;
  const owner = R(targetId).owner;
  if (isNeutral(owner) || owner === attacker) return null;
  return REGION_IDS.find(c => {
    const st = REGION[c], r = R(c);
    return st.chokepoint && c !== fromId && r.owner === owner && r.troops >= TB.chokepointMinTroops
      && st.neighbors.includes(fromId) && st.neighbors.includes(targetId);
  }) || null;
}
// ซ่อนทัพ: ค่ายที่ตั้งซุ่มตีสวนดูเป็นค่ายเปล่าสำหรับผู้ที่ยังไม่ได้ข่าวชัด
function isConcealed(r) {
  return TB.concealTypes.includes(REGION[r.id].type) && !isNeutral(r.owner) && r.troops > 0 && effectiveStance(r) === TB.concealStance;
} // แผนที่ v2 ไม่มีเส้นทางทะเล (คงฟังก์ชันไว้ให้หน้าจอเดิมเรียกได้)

// ---------------------------------------------------------------- การรบ: 3 แผนบุก × 3 แผนรับ (DATA.combatTactics) × ยูนิต 18 ชนิด (DATA.unitRules)
const TAC = DATA.combatTactics;
const ATTACK_TACTICS = Object.keys(TAC.attack);    // assault, flank, siege
const DEFENSE_STANCES = Object.keys(TAC.defense);  // hold, ambush, scorched
const tacticDiff = () => TAC.difficulty[G.difficulty];
const MATCHUP_TEXT = { atk_win: 'บุกชนะทาง!', def_win: 'รับชนะทาง!', neutral: 'สูสี' };

function attackMult(attacker, betrayal, defender = null) {
  let m = 1 + FACTION[attacker].bonuses.attackMultBonus + (betrayal ? ACT.betrayal.attackBonus : 0) - (leaderDead(attacker) ? 0.1 : 0);
  const g = ADV.council.roles.general;
  if (advisorActive(attacker, 'general')) m += g.atkBonus; else if (advisorVacant(attacker, 'general')) m += g.vacantPenalty;
  // ทุกเผ่าได้โบนัสเมื่อตีเผ่าที่ถูกประกาศิตกบฏ
  if (defender && defender !== attacker && !isNeutral(defender) && F(defender).brandedTurns > 0) m += ADV.royalDecrees.list.brandTraitor.atkBonusAgainst;
  // ออร์ค: ชนะศึกแล้วฮึกเหิม บุกฤดูถัดไป +10%
  if (F(attacker).buffs.warcry > 0) m += traitOf(attacker, 'winAttackBuffNextTurn', 0);
  if (raceHas(defender, 'undead')) m += mod(attacker, 'combat.vsUndead');
  return m;
}
function effectiveWall(attacker, region) {
  if (region.fortBrokenTurns > 0) return 0; // ป้อมพังจากการล้อมตัดเสบียง
  if (region.id === THRONE_ID && attacker && !isNeutral(attacker) && F(attacker).buffs.secretTunnel > 0) return 0;
  return Math.max(0, region.wall - (region.wallSabotagedTurns > 0 ? 1 : 0));
}
// ค่าเจาะกำแพงเฉลี่ยถ่วงน้ำหนักของกองบุก (เวทมนตร์/ดินปืน 50% · สายหมอผี/เนโครเพิ่มให้เวทมนตร์)
function wallPierceOf(attacker, units) {
  const total = unitSum(units);
  if (!total) return 0;
  const magicPen = isNeutral(attacker) ? 0 : mod(attacker, 'combat.magicPenetration');
  let s = 0;
  Object.entries(units).forEach(([k, n]) => {
    const best = (UNIT[k] ? UNIT[k].tags : []).reduce((m, t) => Math.max(m, (UR.wallPierceByTag[t] || 0) + (t === 'magic' ? magicPen : 0)), 0);
    s += n * best;
  });
  return clamp(s / total, 0, 0.9);
}
// ทิ้งเมืองได้เฉพาะเมื่อมีเมืองของตัวเองติดกันให้ถอยไป
function canScorch(region) {
  const o = region.owner;
  if (isNeutral(o)) return false;
  return REGION[region.id].neighbors.some(n => R(n).owner === o);
}
function holdBlocked(region) { return region.cannotHoldTurns > 0 || region.fortBrokenTurns > 0; }
function effectiveStance(region) {
  if (isNeutral(region.owner)) return 'hold';
  let s = region.defenseStance || 'hold';
  if (s === 'scorched' && !canScorch(region)) s = 'hold';
  if (s === 'hold' && holdBlocked(region)) s = 'ambush';
  return s;
}
const terrainIgnored = attacker => !!attacker && !isNeutral(attacker) && mod(attacker, 'movement.terrainPenaltyIgnore', false) === true;
// ตัวคูณป้องกัน · stance = null คือสูตรประเมินคร่าว ๆ · opts.pierce = ค่าเจาะกำแพงของกองบุก
function defenseMult(region, attacker, betrayal, stance = null, opts = {}) {
  const d = region.owner;
  const ds = stance && TAC.defense[stance];
  const fortMult = ds && ds.fortMult != null ? ds.fortMult : 1;
  const wallDmg = attacker && !isNeutral(attacker) ? mod(attacker, 'siege.wallDamage') : 0;
  const wallBonus = isNeutral(d) ? 0 : mod(d, 'wall.defenseBonus');
  const wallF = effectiveWall(attacker, region) * (1 - (opts.pierce || 0)) * (1 - wallDmg) * (1 + wallBonus);
  let m = 1.1 + 0.3 * wallF * fortMult + (region.id === THRONE_ID ? 0.15 : 0) + (ds && ds.flatDef ? ds.flatDef : 0);
  // ภูมิประเทศค่าย (Type B): ซุ่มตีสวนในค่ายได้โบนัส เว้นผู้บุกที่ไม่สนภูมิประเทศ
  if (stance === 'ambush' && REGION[region.id].ambushBonus && !terrainIgnored(attacker)) m += REGION[region.id].ambushBonus;
  if (!isNeutral(d)) {
    m += FACTION[d].bonuses.defenseMultBonus;
    if (leaderDead(d)) m -= 0.1;
    if (betrayal && F(d).buffs.betrayalPrep > 0) m += 0.15;
    if (stance === 'hold' || stance === 'ambush') m *= 1 + mod(d, 'tactic.' + stance) + (stance === 'ambush' ? traitOf(d, 'tacticAmbushBonus', 0) : 0);
    if (raceHas(attacker, 'undead')) m *= 1 + mod(d, 'combat.vsUndead');
  }
  if (region.defBuff && region.defBuff.turns > 0) m *= 1 + region.defBuff.amount; // พิธีกรรม (ติดลบได้)
  return Math.max(0.3, m);
}
function matchupOf(tactic, stance) {
  return TAC.matchups[`${tactic}_${stance}`] || { tag: 'neutral', atkMod: 0, atkLossMod: 0, defLossMod: 0 };
}
function tacticAttackMult(attacker, betrayal, tactic, stance, defender = null) {
  const tb = (tactic === 'assault' || tactic === 'flank') && advisorActive(attacker, 'general') ? ADV.council.roles.general.tacticBonus : 0;
  return attackMult(attacker, betrayal, defender) * (TAC.attack[tactic].atkMult + tb + mod(attacker, 'tactic.' + tactic)) * (1 + (matchupOf(tactic, stance).atkMod || 0));
}
function tacticLossMults(tactic, stance, attacker = null) {
  const AT = TAC.attack[tactic], m = matchupOf(tactic, stance), DS = TAC.defense[stance] || {};
  const winter = season().id === 'winter' && AT.winterExtraLoss && !terrainIgnored(attacker) ? 1 + AT.winterExtraLoss : 1;
  return {
    atk: AT.atkLossMult * (1 + (m.atkLossMod || 0)) * winter,
    def: AT.defLossMult * (DS.defLossMult != null ? DS.defLossMult : 1) * (1 + (m.defLossMod || 0)),
    winter: winter > 1,
  };
}

// ---------- พลังของกองทัพตามชนิดยูนิต
// Synergy: แผนที่เข้ากับแท็กยูนิต +15% (โหมตี/ปักหลัก → ราบ/หนัก · ตีโอบ/ซุ่ม → จู่โจม/เร็ว · ล้อม → ยิงไกล/ดินปืน/เวท)
function synergyOf(unitType, plan) {
  const list = UR.tacticSynergy[plan] || [];
  return UNIT[unitType] && UNIT[unitType].tags.some(t => list.includes(t)) ? UR.tacticSynergyBonus : 0;
}
// โบนัสรายยูนิตจากสายพัฒนา และเกราะต้านเวทของคนแคระ
function unitBonus(owner, unitType, opponent) {
  if (isNeutral(owner)) return 0;
  let b = 0;
  if (hasTag(unitType, 'ranged')) b += mod(owner, 'unit.rangedAtkBonus');
  if (hasTag(unitType, 'magic')) {
    b += mod(owner, 'unit.magicAtkBonus');
    const resist = 1 - traitOf(opponent, 'magicDamageTakenMult', 1);
    if (resist > 0) b -= resist * (1 - clamp(mod(owner, 'combat.magicPenetration'), 0, 1));
  }
  if (hasTag(unitType, 'armor_pierce')) b += mod(owner, 'combat.armorPierceBonus');
  return b;
}
function armyStrength(owner, units, stat, plan, opponent) {
  return Object.entries(units).reduce((s, [k, n]) => s + n * (UNIT[k] ? UNIT[k][stat] : 1) * (1 + synergyOf(k, plan) + unitBonus(owner, k, opponent)), 0);
}
// Counter: สัดส่วนยูนิตที่ชนะทางปะทะยูนิตที่แพ้ทาง (สองทิศ) จำกัดใน [-20%, +25%]
function counterModifier(atkUnits, defUnits) {
  const a = tagShares(atkUnits), d = tagShares(defUnits);
  let net = 0;
  UR.counters.forEach(c => {
    net += c.bonus * (a[c.attackerTag] || 0) * (d[c.defenderTag] || 0);
    net -= c.bonus * (d[c.attackerTag] || 0) * (a[c.defenderTag] || 0);
  });
  return clamp(net, UR.counterClamp.min, UR.counterClamp.max);
}
// คนแคระสายสาบานเลือด: ได้เปรียบเกราะหนักและกองที่มี Hero
function vsHeavyHeroBonus(owner, oppUnits, oppHasHero) {
  if (isNeutral(owner)) return 0;
  const v = mod(owner, 'combat.vsHeavyAndHero');
  return v ? v * ((tagShares(oppUnits).heavy || 0) + (oppHasHero ? UR.vsHeavyAndHeroHeroShare : 0)) : 0;
}
// พลังสองฝ่ายก่อนทอยเต๋า (ใช้ทั้งพยากรณ์และการรบจริง)
function battlePowers(c) {
  const { attacker, defender, to, army, tactic, stance, betrayal, atkHeroes } = c;
  const defHeroes = heroesAt(to.id, defender);
  const pierce = wallPierceOf(attacker, army);
  const counter = counterModifier(army, to.units);
  const atkPlan = tactic, defPlan = stance;
  let atk = armyStrength(attacker, army, 'atk', atkPlan, defender) * tacticAttackMult(attacker, betrayal, tactic, stance, defender);
  atk *= 1 + counter + vsHeavyHeroBonus(attacker, to.units, defHeroes.length > 0);
  atk *= 1 + heroCombatBonus(atkHeroes || [], 'attack', tactic, army);
  if (c.from && c.from.atkBuff && c.from.atkBuff.turns > 0) atk *= 1 + c.from.atkBuff.amount;
  let def = armyStrength(defender, to.units, 'def', defPlan, attacker) * defenseMult(to, attacker, betrayal, stance, { pierce });
  def *= 1 + vsHeavyHeroBonus(defender, army, (atkHeroes || []).length > 0);
  def *= 1 + heroCombatBonus(defHeroes, 'defense', stance, to.units);
  return { atk, def, counter, pierce, defHeroes };
}
// ตัวคูณยอดเสียทหารของแต่ละฝ่ายจากสายพัฒนา (ลดดาเมจ/หลบหลีก) และห่าธนูของฝ่ายรับ
function lossTakenMult(owner, side, oppOwner, oppUnits) {
  if (isNeutral(owner)) return 1;
  let m = 1 + mod(owner, 'combat.damageTakenMult') - mod(owner, 'combat.evasionChance');
  if (side === 'defense') m += mod(owner, 'combat.defenseDamageTakenMult');
  if (side === 'attack' && oppOwner && !isNeutral(oppOwner) && mod(oppOwner, 'defense.rangedVolley', false) === true) {
    m += UR.rangedVolleyLossPerShare * (tagShares(oppUnits).ranged || 0);
  }
  return Math.max(0.3, m);
}
const roll = () => rand(...UR.combatRandomRange);
// เลือกกองที่จะส่งออกจากเมือง: ตัวเลข = แบ่งตามสัดส่วน · object = ระบุชนิด (ต้องเหลือเฝ้าเมืองอย่างน้อย 1)
function planArmy(region, spec) {
  const total = unitSum(region.units);
  if (total < 2) return {};
  let army;
  if (spec && typeof spec === 'object') {
    army = cleanUnits(Object.fromEntries(Object.entries(spec).map(([k, v]) => [k, Math.min(Math.floor(v) || 0, region.units[k] || 0)])));
    if (unitSum(army) >= total) { const k = Object.keys(army).sort((a, b) => army[b] - army[a])[0]; army[k]--; cleanUnits(army); }
    if (!unitSum(army)) army = takeProportional(region.units, 1);
  } else army = takeProportional(region.units, clamp(Math.floor(spec) || 1, 1, total - 1));
  return army;
}
function takeArmy(region, spec) { const a = planArmy(region, spec); subUnits(region.units, a); return a; }

// tactic/stance ไม่ใส่ = ประเมินแบบเดิม · ใส่ = ประเมินตามแผน (ไม่รู้แผนรับให้สมมติว่า hold)
// fromId (ถ้ามี) = ใช้สัดส่วนยูนิตและ Hero ของเมืองต้นทาง · ไม่มี = ใช้สัดส่วนเฉลี่ยของทั้งเผ่า
// heroIds = Hero ที่จะนำทัพไปด้วย (ต้องประจำการอยู่ที่เมืองต้นทาง)
function battlePreview(attacker, targetId, troops, tactic = null, stance = null, fromId = null, heroIds = []) {
  const t = R(targetId);
  const betrayal = isAllied(attacker, t.owner);
  if (tactic && stance === 'scorched') {
    const mu = matchupOf(tactic, 'scorched');
    const left = Math.round(troops * (1 - (mu.trapLoss || 0)));
    return { atk: left, def: 0, ratio: Infinity, verdict: 'strong', betrayal, empty: true, tag: mu.tag, trapLoss: mu.trapLoss || 0 };
  }
  const st = tactic ? (stance || 'hold') : 'hold';
  const src = fromId ? R(fromId).units : factionMix(attacker);
  const army = unitSum(src) ? takeProportional(src, Math.min(troops, unitSum(src))) : { [BASE_UNIT]: troops };
  if (unitSum(army) < troops) addUnits(army, { [BASE_UNIT]: troops - unitSum(army) });
  const P = battlePowers({ attacker, defender: t.owner, to: t, army, tactic: tactic || 'assault', stance: st, betrayal,
    atkHeroes: fromId ? leadersFrom(attacker, fromId, heroIds) : [], from: fromId ? R(fromId) : null });
  const atk = tactic ? P.atk : P.atk / (TAC.attack.assault.atkMult + mod(attacker, 'tactic.assault'));
  const ratio = P.def <= 0 ? Infinity : atk / P.def;
  const verdict = ratio >= 1.35 ? 'strong' : ratio >= 1.05 ? 'edge' : ratio >= 0.8 ? 'even' : 'weak';
  return { atk: Math.round(atk), def: Math.round(P.def), ratio, verdict, betrayal, tag: tactic ? matchupOf(tactic, st).tag : null, counter: P.counter, pierce: P.pierce,
    heroAtk: heroCombatBonus(fromId ? leadersFrom(attacker, fromId, heroIds) : [], 'attack', tactic || 'assault', army), heroDef: heroCombatBonus(P.defHeroes, 'defense', st, t.units) };
}

// ---------- จัดทัพอัตโนมัติ (ปุ่ม "ทัพหลัก" บนมือถือ): เหลือเฝ้าเมืองครึ่งหนึ่งของภัยคุกคามรอบเมืองที่มองเห็น ส่งที่เหลือ
// แผนบุก: รู้แผนรับ → แผนที่ชนะทาง (ตีโอบก่อน) · ฝ่ายอิสระ → โหมตี · ไม่รู้ → ตีโอบ (เสียทหารน้อย)
// Hero: นำทัพเมื่อพยากรณ์ได้เปรียบมาก (≥ 1.35 เท่า)
function suggestArmy(id, fromId, targetId, type = 'attack') {
  const from = R(fromId), total = from.troops;
  if (total < 2) return { n: 0, garrison: total, tactic: 'assault', heroes: [] };
  const threat = REGION[fromId].neighbors.filter(n => n !== targetId).reduce((t, n) => {
    const o = R(n).owner;
    return o === id || isNeutral(o) || isAllied(id, o) ? t : t + getVisibleRegionInfo(id, n).troopsEst;
  }, 0);
  const garrison = clamp(Math.round(threat * 0.5), 1, total - 1);
  const n = total - garrison;
  if (type !== 'attack') return { n, garrison, tactic: null, heroes: [] };
  const info = getVisibleRegionInfo(id, targetId);
  // เลือกเฉพาะแผนที่ยึดเมืองได้ (ล้อมตัดเสบียงไม่ยึดเมือง เว้นฝ่ายรับทิ้งเมือง)
  let tactic = 'flank';
  const st = isNeutral(info.owner) ? 'hold' : info.defenseStance;
  if (st) {
    const capturing = ATTACK_TACTICS.filter(t => !TAC.attack[t].noCapture || st === 'scorched');
    const wins = capturing.filter(t => matchupOf(t, st).tag === 'atk_win');
    const even = capturing.filter(t => matchupOf(t, st).tag === 'neutral');
    tactic = wins.includes('flank') ? 'flank' : wins[0] || (even.includes('assault') ? 'assault' : even[0]) || 'assault';
  }
  const all = heroesAt(fromId, id).map(h => h.id);
  const pv = all.length ? battlePreview(id, targetId, n, tactic, info.defenseStance || 'hold', fromId, all) : null;
  const heroes = pv && pv.ratio >= 1.35 && info.level >= 1 ? all : [];
  return { n, garrison, tactic, heroes, threat };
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

let lastDisplaced = []; // ชะตา Hero ของฝ่ายที่เสียเมืองล่าสุด (ให้รายงานการรบอ่าน)
function setOwner(region, newOwner) {
  lastDisplaced = [];
  const old = region.owner;
  const encircled = isCamp(region.id) && !!region.isolated; // ค่ายที่ถูกตัดขาดจากเมืองฝ่ายเรา
  region.owner = newOwner;
  if (old !== newOwner) {
    resetRegionTactics(region);
    updateSupplyLines();
    lastDisplaced = displaceHeroes(region.id, old, newOwner, encircled);
  }
  if (region.id === THRONE_ID && old !== newOwner) { G.throneHoldSeasons = 0; G.throneHolder = isNeutral(newOwner) ? null : newOwner; }
  return old;
}
// เมืองเปลี่ยนมือ: แผนรับกลับเป็นปักหลัก ทหารรับจ้างและบัฟพิธีกรรมหมดสัญญา
function resetRegionTactics(region) {
  region.defenseStance = 'hold';
  region.cannotHoldTurns = 0;
  region.mercUnits = {}; region.mercTurns = 0;
  region.defBuff = null; region.atkBuff = null;
  region.encamp = null;
}

function eliminateIfEmpty(id) {
  if (isNeutral(id)) return;
  const f = F(id);
  if (f.alive && regionsOf(id).length === 0) {
    f.alive = false; f.eliminated = true;
    Object.keys(G.alliances).forEach(k => { if (k.split('|').includes(id)) { delete G.alliances[k]; delete G.allianceSince[k]; } });
    heroesOf(id).forEach(h => { if (h.status !== 'slain') heroSlay(h, 'เผ่าล่มสลาย'); });
    updateSupplyLines();
    addLog(`☠ ${factionName(id)} ล่มสลาย! ธงของพวกเขาถูกเผาเป็นเถ้าธุลี`, 'big', [id]);
    addChronicle(`${factionName(id)} ล่มสลาย`);
  }
}

// กองทัพมรณะมอธาริส: ปลุกศพผู้ตายของทั้งสองฝ่ายขึ้นเป็นทหารราบแนวหน้า (อัตราเผ่า + สายกระดูก + Hero)
function raiseRate(id, heroes) {
  if (isNeutral(id) || !traitOf(id, 'raiseDeadBaseRate', 0)) return 0;
  return traitOf(id, 'raiseDeadBaseRate', 0) + mod(id, 'undead.raiseRateBonus') + Math.min(HERO_RULES.buffCap, heroSkill(heroes, 'undead.raiseRateBonus'));
}
function raiseDead(id, dead, region, heroes) {
  const n = Math.floor(dead * raiseRate(id, heroes));
  if (n <= 0 || !region || region.owner !== id) return 0;
  addUnits(region.units, { [BASE_UNIT]: n });
  if (id === G.player) G.stats.unitsRaised += n;
  return n;
}

// คืนรายงานการรบเพื่อแสดงผล · troops = จำนวน (แบ่งตามสัดส่วน) หรือ { ชนิด: จำนวน }
// heroIds = Hero ที่นำทัพ (0 AP เพิ่ม): ชนะยึดเมือง → ย้ายตามทัพ · แพ้ → บาดเจ็บกลับเมืองหลวง 3 ฤดู · แพ้โดยทัพตายเกิน 85% → ตายถาวร (ล้างบาง)
function resolveAttack(attacker, fromId, targetId, troops, tactic = 'assault', heroIds = []) {
  const from = R(fromId), to = R(targetId);
  const defender = to.owner;
  if (!TAC.attack[tactic]) tactic = 'assault';
  const atkHeroes = leadersFrom(attacker, fromId, heroIds);
  const army = takeArmy(from, troops);
  const sent = unitSum(army);
  const stance = effectiveStance(to);
  const betrayal = isAllied(attacker, defender);
  if (betrayal) betray(attacker, defender);
  else if (!isNeutral(defender)) addRel(attacker, defender, -20);
  F(attacker).attackedThisTurn = true;

  const AT = TAC.attack[tactic];
  const m = matchupOf(tactic, stance);
  const loss = tacticLossMults(tactic, stance, attacker);
  if (repTier(attacker) === 'dread') loss.def *= 1 + REP.dread.enemyCasualtyBonus; // ทรราชข่มขวัญ
  if (repTier(defender) === 'dread') loss.atk *= 1 + REP.dread.enemyCasualtyBonus;
  const defUnitsBefore = { ...to.units };
  const wallBefore = to.wall;
  const defHeroIdsBefore = heroesAt(targetId, defender).map(h => h.id);
  const heroStatusBefore = Object.fromEntries([...atkHeroes.map(h => h.id), ...defHeroIdsBefore].map(id => [id, G.heroes[id].status]));
  battleTrophies = {};
  // ติดกับดัก: บุกค่ายซุ่มที่ดูเหมือนค่ายเปล่า (ยังไม่มีข่าวชัด) → เสียทหารเพิ่ม
  const ambushTrap = isConcealed(to) && getIntelLevel(attacker, targetId) < 2;
  if (ambushTrap) loss.atk *= TB.ambushTrapLossMult;
  loss.atk *= lossTakenMult(attacker, 'attack', defender, defUnitsBefore);
  loss.def *= lossTakenMult(defender, 'defense', attacker, army);
  if (to.id === THRONE_ID && F(attacker).buffs.secretTunnel > 0) {
    F(attacker).buffs.secretTunnel = 0;
    addLog(`🕳 ทัพ${factionName(attacker)} ลอบเข้าทางท่อระบายน้ำ กำแพงนครหลวงไร้ความหมาย`, 'big', [attacker]);
  }
  const report = {
    attacker, defender, fromId, targetId, sent, army: { ...army }, defTroops: unitSum(to.units), defUnits: defUnitsBefore, betrayal, tactic, stance, tag: m.tag,
    win: false, captured: false, raid: null, atkLoss: 0, defLoss: 0, plunderGold: 0, plunderFood: 0, returned: 0,
    trapLoss: 0, retreated: 0, retreatTo: null, ambushTrap, foodBurned: 0, fortBroken: false, winterLoss: loss.winter,
    atkLossUnits: {}, defLossUnits: {}, raised: 0, counter: 0, pierce: 0, heroes: atkHeroes.map(h => h.id), heroFates: [],
  };
  const tn = AT.name, sn = TAC.defense[stance].name;
  const cls = attacker === G.player ? 'good' : defender === G.player ? 'bad' : '';
  const clsLose = attacker === G.player ? 'bad' : defender === G.player ? 'good' : '';
  const killAtk = (units, n) => { const p = applyCasualties(units, n); addUnits(report.atkLossUnits, p); report.atkLoss += unitSum(p); return p; };
  const killDef = (units, n) => { const p = applyCasualties(units, n); addUnits(report.defLossUnits, p); report.defLoss += unitSum(p); return p; };
  let backRegion = null;

  if (stance === 'scorched') {
    // ฝ่ายรับทิ้งเมือง: ถอยทัพไปเมืองข้างเคียงที่มีทหารมากที่สุด เผาเสบียงและวางกับดักไฟ
    // แล้วกองที่ถอยออกไปตีกลับทันทีถ้าทัพที่ยึดเมืองร้างอ่อนแรงพอ
    const SD = TAC.defense.scorched;
    const back = REGION[targetId].neighbors.map(R).filter(r => r.owner === defender).sort((a, b) => b.troops - a.troops)[0];
    backRegion = back;
    const retreating = takeProportional(to.units, Math.floor(unitSum(to.units) * SD.retreatRate));
    subUnits(to.units, retreating);
    report.retreated = unitSum(retreating);
    killDef(to.units, unitSum(to.units));
    addUnits(back.units, retreating);
    report.retreatTo = back.id;
    // Hero ที่ประจำเมืองถอยไปพร้อมทัพ (ไม่บาดเจ็บ)
    heroesAt(targetId, defender).forEach(h => { placeHero(h, back.id); report.heroFates.push({ hero: h.id, fate: 'retreat', to: h.location }); });
    F(defender).influence = Math.max(0, F(defender).influence - SD.influenceCost);
    addRep(defender, REP.changes.scorchedEarth);
    report.trapLoss = unitSum(killAtk(army, Math.min(sent - 1, Math.floor(sent * (m.trapLoss || 0)))));
    setOwner(to, attacker); report.heroFates.push(...lastDisplaced);
    to.units = army;
    to.scorchedTurns = SD.scorchedTurns;
    // ตีกลับ: ใช้เฉพาะทหารที่ถอยออกไป เมืองถูกเผาจึงไม่มีกำแพงให้ผู้ยึดใช้
    const counterN = Math.min(report.retreated, back.troops - 1);
    let retaken = false;
    if (counterN > 0) {
      const strike = takeArmy(back, counterN);
      const cPow = armyStrength(defender, strike, 'atk', 'assault', attacker) * attackMult(defender, false, attacker) * SD.counterMult * roll();
      const oPow = Math.max(1, armyStrength(attacker, to.units, 'def', 'hold', defender)) * roll();
      report.counterSent = unitSum(strike);
      if (cPow >= oPow) {
        killAtk(to.units, unitSum(to.units));
        killDef(strike, Math.min(unitSum(strike) - 1, Math.round(unitSum(strike) * clamp((oPow / cPow) * 0.65, 0.05, 0.70))));
        setOwner(to, defender);
        to.units = strike;
        to.scorchedTurns = SD.scorchedTurns;
        retaken = true;
      } else {
        killAtk(to.units, Math.min(unitSum(to.units) - 1, Math.round(unitSum(to.units) * clamp((cPow / oPow) * 0.65, 0.05, 0.70))));
        const home = takeProportional(strike, Math.round(unitSum(strike) * rand(0.15, 0.35)));
        subUnits(strike, home);
        killDef(strike, unitSum(strike));
        addUnits(back.units, home);
      }
    }
    report.counterWon = retaken;
    report.win = !retaken; report.captured = !retaken;
    if (!retaken) { to.unrest = captureUnrest(attacker); to.capturedThisTurn = true; }
    addLog(retaken
      ? `🔥 ${factionName(defender)}ทิ้ง <b>${REGION[targetId].name}</b> วางกับดักไฟ แล้วตีกลับยึดคืนได้ — ${factionName(attacker)}เสียทัพทั้งกอง (${report.atkLoss})`
      : `🔥 ${factionName(defender)}ทิ้ง <b>${REGION[targetId].name}</b> เผาเสบียงแล้วถอยไป ${REGION[back.id].name} — ${factionName(attacker)}ได้เมืองร้าง เสียทหาร ${report.atkLoss}${report.counterSent ? ' (ต้านการตีกลับได้)' : ''}`,
    retaken ? clsLose : cls, [attacker, defender]);
  } else {
    if (unitSum(to.units) <= 0) {
      report.win = true; report.captured = true;
    } else {
      const P = battlePowers({ attacker, defender, from, to, army, tactic, stance, betrayal, atkHeroes });
      report.counter = P.counter; report.pierce = P.pierce;
      const atkPower = P.atk * roll();
      const defPower = P.def * roll();
      report.atkPower = Math.round(atkPower); report.defPower = Math.round(defPower);
      const defN = unitSum(to.units);
      if (AT.noCapture) {
        // ล้อมตัดเสบียง: ปะทะเบา ไม่ยึดเมือง (เว้นฝ่ายรับตายหมด) ทัพที่เหลือกลับเมืองต้นทาง
        killAtk(army, Math.min(sent, Math.round(sent * clamp((defPower / atkPower) * 0.65, 0.05, 0.70) * loss.atk)));
        killDef(to.units, Math.min(defN, Math.round(defN * clamp((atkPower / defPower) * 0.65, 0.05, 0.75) * loss.def)));
        // ซุ่มตีสวนโฉบค่ายล้อมได้เสมอไม่ว่าทัพล้อมใหญ่แค่ไหน (raidCap = โอกาสเผาสำเร็จสูงสุดของคู่แผนนั้น)
        report.raid = atkPower >= defPower * AT.raidThreshold && chance(m.raidCap != null ? m.raidCap : 1);
        if (unitSum(to.units) <= 0 && unitSum(army) >= 1) { report.win = true; report.captured = true; } else {
          if (unitSum(to.units) <= 0) addUnits(to.units, { [BASE_UNIT]: 1 });
          report.returned = unitSum(army);
          addUnits(from.units, army);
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
          // สายดินปืน: ระเบิดกำแพงพังถาวร 1 ระดับ
          const wb = isNeutral(attacker) ? 0 : mod(attacker, 'siege.wallBreakChance');
          if (wb > 0 && to.wall > 0 && chance(wb)) { to.wall--; report.wallBroken = true; }
        }
        if (!report.captured) {
          addLog(report.raid
            ? `🔥 ${factionName(attacker)}${tn}ที่ <b>${REGION[targetId].name}</b> — ${MATCHUP_TEXT.atk_win} เผาเสบียง ${report.foodBurned} ป้อมพัง 1 ฤดู${report.wallBroken ? ' กำแพงถล่มถาวร 1 ระดับ' : ''} (เสียทหาร ${report.atkLoss})`
            : `⚡ ${factionName(defender)}${sn} โฉบค่ายล้อมของ${factionName(attacker)}ที่ <b>${REGION[targetId].name}</b> — ${MATCHUP_TEXT.def_win} (ผู้บุกเสีย ${report.atkLoss})`,
          report.raid ? cls : clsLose, [attacker, defender]);
        }
      } else if (atkPower >= defPower) {
        report.win = true; report.captured = true;
        killAtk(army, Math.min(sent - 1, Math.round(sent * clamp((defPower / atkPower) * 0.65, 0.05, 0.70) * loss.atk)));
      } else {
        killDef(to.units, Math.min(defN - 1, Math.round(defN * clamp((atkPower / defPower) * 0.65, 0.05, 0.75) * loss.def)));
        const back = takeProportional(army, Math.min(sent, Math.round(sent * rand(0.10, 0.30) * clamp(2 - loss.atk, 0.2, 1.5))));
        subUnits(army, back);
        killAtk(army, unitSum(army));
        report.returned = unitSum(back);
        addUnits(from.units, back);
      }
    }
    if (report.captured) {
      killDef(to.units, unitSum(to.units));
      setOwner(to, attacker); report.heroFates.push(...lastDisplaced);
      to.units = army;
      if (!unitSum(to.units)) addUnits(to.units, { [BASE_UNIT]: 1 });
      to.unrest = captureUnrest(attacker);
      to.capturedThisTurn = true;
      const wl = isNeutral(attacker) ? 0.5 : mod(attacker, 'capture.wallLossChance', 0.5);
      if (to.wall > 0 && chance(wl)) { to.wall--; report.wallDamaged = true; }
      const b = FACTION[attacker].bonuses;
      report.plunderGold = Math.floor(to.baseGold * (b.plunderGoldMult + mod(attacker, 'plunder.goldMult')));
      report.plunderFood = b.plunderBonusFood + mod(attacker, 'plunder.foodBonus');
      F(attacker).gold += report.plunderGold;
      F(attacker).food += report.plunderFood;
      // สายหมอผี: ข่าวการยึดเมืองสร้างความหวาดกลัวทั่วดินแดนของผู้แพ้
      const terror = mod(attacker, 'capture.unrestBonus');
      if (terror && !isNeutral(defender)) regionsOf(defender).forEach(r => { r.unrest = clamp(r.unrest + terror, 0, 100); });
      addLog(`⚔ ${factionName(attacker)}${tn}ยึด <b>${REGION[targetId].name}</b> จาก${factionName(defender)}${m.tag !== 'neutral' ? ` (${MATCHUP_TEXT[m.tag]})` : ''} เสียทหาร ${report.atkLoss}${report.plunderGold || report.plunderFood ? `, ปล้นได้ ${report.plunderGold} ทอง${report.plunderFood ? ` และเสบียง ${report.plunderFood}` : ''}` : ''}`,
        cls, [attacker, defender]);
    } else if (!AT.noCapture) {
      addLog(`🛡 ${factionName(defender)}${sn}ต้าน${factionName(attacker)}ที่ <b>${REGION[targetId].name}</b> ได้${m.tag !== 'neutral' ? ` (${MATCHUP_TEXT[m.tag]})` : ''} ผู้บุกเสีย ${report.atkLoss}, ผู้ตั้งรับเสีย ${report.defLoss}`,
        clsLose, [attacker, defender]);
    }
  }
  // ปลุกศพ: ผู้ตายรวมทั้งสองฝ่าย → ทหารราบแนวหน้าของฝ่ายคนตายที่ยังยืนอยู่ในสนาม
  const dead = report.atkLoss + report.defLoss;
  if (dead > 0) {
    const atkField = report.captured ? to : from;
    report.raised += raiseDead(attacker, dead, atkField, atkHeroes);
    const defField = to.owner === defender ? to : backRegion;
    report.raisedDef = raiseDead(defender, dead, defField, heroesAt(targetId, defender));
    report.raised += report.raisedDef;
    if (report.raised > 0) {
      const undeadSide = report.raisedDef ? defender : attacker;
      const cl = undeadSide === G.player ? 'good' : [attacker, defender].includes(G.player) ? 'warn' : '';
      addLog(`💀 ศพจากสนามรบที่ <b>${REGION[targetId].name}</b> ลุกขึ้นรับใช้${factionName(undeadSide)} ${report.raised} ร่าง`, cl, [attacker, defender]);
    }
  }
  if (report.win && traitOf(attacker, 'winAttackBuffNextTurn', 0)) F(attacker).buffs.warcry = 2;
  // ชะตาของ Hero ที่นำทัพ
  report.atkLossRatio = sent ? report.atkLoss / sent : 0;
  atkHeroes.forEach(h => {
    h.battles++;
    if (report.captured && to.owner === attacker) { placeHero(h, targetId); report.heroFates.push({ hero: h.id, fate: 'advance', to: h.location }); return; }
    if (report.win) return; // ล้อมสำเร็จ: กลับเมืองต้นทางพร้อมทัพ
    if (report.atkLossRatio > HERO_RULES.overrunLossThreshold) {
      h.diedAt = targetId;
      heroSlay(h, 'ทัพที่นำถูกล้างบาง', defender);
      report.heroFates.push({ hero: h.id, fate: 'slain', cause: 'overrun' });
    } else {
      const home = heroHome(attacker) || fromId;
      heroInjure(h, HERO_RULES.injuredSeasons, home);
      report.heroFates.push({ hero: h.id, fate: 'injured', to: home });
      addLog(`🩸 ${h.nameTh} บาดเจ็บจากศึกที่ ${REGION[targetId].name} กลับไปพักฟื้นที่ ${REGION[home].name} ${HERO_RULES.injuredSeasons} ฤดู`, attacker === G.player ? 'bad' : '', [attacker]);
    }
  });
  if (ambushTrap) addLog(`🏕 ทัพ${factionName(attacker)}เดินเข้าค่าย <b>${REGION[targetId].name}</b> ที่ดูว่างเปล่า — ติดกับดักซุ่มของ${factionName(defender)}!`, attacker === G.player ? 'bad' : defender === G.player ? 'good' : '', [attacker, defender]);
  if (to.owner === attacker) markEncamp(to);
  if (report.returned) markEncamp(from);
  if (report.captured) {
    if (targetId === THRONE_ID) addChronicle(`${factionName(attacker)} ยึดดัสก์คราวน์`);
    eliminateIfEmpty(defender);
  }
  // ศึกที่เพิ่งปะทะ: ทั้งสองฝ่ายเห็นเมืองนี้ชัดไปอีกฤดู (ม้าเร็วกลับมารายงาน)
  revealIntel(attacker, targetId, FOG.battleRevealTurns);
  if (!isNeutral(defender)) revealIntel(defender, targetId, FOG.battleRevealTurns);
  const ts = G.tacticStats[tactic]; ts.used++; if (report.win) ts.won++;
  const ss = G.stanceStats[stance]; ss.used++; if (!report.win) ss.held++;
  if (attacker === G.player) {
    G.stats[report.win ? 'battlesWon' : 'battlesLost']++;
    G.playerTactics = G.playerTactics.concat(tactic).slice(-2);
  }
  report.clash = battleReportOf(report, { wallBefore, atkHeroIds: atkHeroes.map(h => h.id), defHeroIds: defHeroIdsBefore, heroStatusBefore, matchup: m });
  return report;
}

// ---------------------------------------------------------------- BattleReport (v2.1): ข้อมูลล้วนให้คัตซีนปะทะ
// ไม่เก็บใน G (ไม่ลงเซฟ) · คืนผ่าน report.clash / Cmd.attack().clash · ศึกที่ AI ตีผู้เล่นระหว่างจบฤดูเข้าคิว takeTurnClashes()
const CLASH_TAG_ORDER = ['gunpowder', 'magic', 'ranged', 'raider', 'heavy', 'infantry'];
const CLASH_HIGHLIGHT = {
  ambush: 'ติดกับดักซุ่มโจมตี!', wall_pierce_magic: 'อาคมทะลุกำแพง!', wall_pierce_gunpowder: 'ดินปืนทะลุกำแพง!',
  tactic_win: 'กลยุทธ์ชนะทาง!', counter_win: 'จัดทัพแก้ทาง!',
};
function clashTagCounts(units) {
  const c = Object.fromEntries(CLASH_TAG_ORDER.map(t => [t, 0]));
  Object.entries(units || {}).forEach(([k, n]) => { (UNIT[k] ? UNIT[k].tags : []).forEach(t => { if (t in c) c[t] += n; }); });
  return c;
}
// แท็กที่มีทหารมากที่สุด · เสมอกันใช้ลำดับ gunpowder > magic > ranged > raider > heavy > infantry
function dominantTagOf(units) {
  const c = clashTagCounts(units);
  if (!Object.values(c).some(Boolean)) return 'infantry';
  return CLASH_TAG_ORDER.reduce((best, t) => (c[t] > c[best] ? t : best), CLASH_TAG_ORDER[0]);
}
function heroOutcomesOf(ids, before) {
  return ids.map(id => {
    const h = G.heroes[id];
    const status = h.status === 'slain' ? 'slain' : h.status === 'injured' && before[id] !== 'injured' ? 'injured' : 'survived';
    const t = status === 'slain' ? battleTrophies[id] || null : null;
    return { heroId: id, nameTh: h.nameTh, status, trophyGearId: t, trophyGearName: t && GEAR[t] ? GEAR[t].nameTh : null };
  });
}
function battleReportOf(rep, x) {
  const node = REGION[rep.targetId], to = R(rep.targetId);
  const winner = rep.win ? 'attacker' : 'defender';
  const m = x.matchup;
  const atkTag = dominantTagOf(rep.army);
  const ambushTriggered = !!rep.ambushTrap || (rep.stance === 'ambush' && m.tag === 'def_win' && winner === 'defender');
  const pierceCounts = clashTagCounts(rep.army);
  let highlightTag = null, highlightLabel = null;
  if (ambushTriggered) highlightTag = 'ambush';
  else if (x.wallBefore > 0 && rep.pierce > 0) highlightTag = 'wall_pierce';
  else if ((winner === 'attacker' && (m.atkMod || 0) >= 0.15) || (winner === 'defender' && m.tag === 'def_win')) highlightTag = 'tactic_win';
  else if (Math.abs(rep.counter || 0) >= 0.10) highlightTag = 'counter_win';
  if (highlightTag === 'wall_pierce') {
    const kind = atkTag === 'magic' || atkTag === 'gunpowder' ? atkTag : pierceCounts.magic > pierceCounts.gunpowder ? 'magic' : 'gunpowder';
    highlightLabel = CLASH_HIGHLIGHT['wall_pierce_' + kind];
  } else if (highlightTag) highlightLabel = CLASH_HIGHLIGHT[highlightTag];
  const raisedDef = rep.raisedDef || 0;
  return {
    regionId: rep.targetId, regionName: node.name, nodeType: node.type,
    isThrone: rep.targetId === THRONE_ID,
    isCapital: !isNeutral(rep.defender) && (node.isCapital === rep.defender || F(rep.defender).capitalId === rep.targetId),
    wallBefore: x.wallBefore, wallBroken: to.wall < x.wallBefore || !!rep.fortBroken,
    ambushTriggered, winner, captured: !!rep.captured, highlightTag, highlightLabel,
    attacker: {
      factionId: rep.attacker, tactic: rep.tactic, tacticLabel: TAC.attack[rep.tactic].name, dominantTag: atkTag,
      troopsBefore: rep.sent, losses: rep.atkLoss, raisedDead: Math.max(0, (rep.raised || 0) - raisedDef),
      heroIds: x.atkHeroIds, heroOutcomes: heroOutcomesOf(x.atkHeroIds, x.heroStatusBefore),
    },
    defender: {
      factionId: rep.defender, stance: rep.stance, stanceLabel: TAC.defense[rep.stance].name, dominantTag: dominantTagOf(rep.defUnits),
      troopsBefore: rep.defTroops, losses: rep.defLoss, raisedDead: raisedDef,
      heroIds: x.defHeroIds, heroOutcomes: heroOutcomesOf(x.defHeroIds, x.heroStatusBefore),
    },
  };
}
// คิวศึกที่ AI ตีผู้เล่นในฤดูนี้: property ซ่อน (non-enumerable) บน G → JSON.stringify/saveGame มองไม่เห็น
function queueTurnClash(clash) {
  if (!Object.prototype.hasOwnProperty.call(G, '_turnClashes')) Object.defineProperty(G, '_turnClashes', { value: [], writable: true, configurable: true, enumerable: false });
  G._turnClashes.push(clash);
}
// หน้าจออ่านครั้งเดียวหลัง endSeason() แล้วคิวถูกล้าง
function takeTurnClashes() {
  if (!G || !G._turnClashes) return [];
  const list = G._turnClashes;
  delete G._turnClashes;
  return list;
}
// ความไม่สงบของเมืองที่เพิ่งยึด (สายเหล็กกล้าตั้งเป็น 25)
function captureUnrest(attacker) { return isNeutral(attacker) ? 40 : mod(attacker, 'capture.unrest', 40); }

// ---------------------------------------------------------------- คำสั่ง (ใช้ร่วมกันทั้งผู้เล่นและ AI)
// ทุกฟังก์ชัน check* คืน null ถ้าทำได้ หรือข้อความเหตุผลถ้าทำไม่ได้
function needAP(id, ap = 1) { return F(id).isPlayer && G.ap < ap ? 'แต้มคำสั่งไม่พอ' : null; }
function spendAP(id, ap = 1) { if (F(id).isPlayer) G.ap -= ap; }
const armyLabel = units => Object.entries(units).map(([k, n]) => `${UNIT[k] ? UNIT[k].nameTh : k} ${n}`).join(', ');

const Cmd = {
  checkMove(id, fromId, toId) {
    const from = R(fromId);
    if (from.owner !== id) return 'ไม่ใช่เมืองของคุณ';
    if (from.capturedThisTurn) return 'เพิ่งยึดได้ในฤดูนี้ ยังเคลื่อนทัพออกไม่ได้';
    if (from.troops < 2) return 'ต้องเหลือทหารเฝ้าเมืองอย่างน้อย 1 นาย';
    if (!moveTargets(id, fromId).some(m => m.target === toId)) return 'ย้ายได้เฉพาะเมืองของตัวเองที่ติดกัน';
    return needAP(id);
  },
  // n = จำนวน (แบ่งตามสัดส่วน) หรือ { ชนิด: จำนวน } · opts.heroes = Hero ที่ย้ายไปพร้อมทัพ (0 AP เพิ่ม)
  move(id, fromId, toId, n, opts = {}) {
    const err = this.checkMove(id, fromId, toId) || this.checkHeroEscort(id, fromId, toId, opts.heroes); if (err) return { error: err };
    spendAP(id);
    const army = takeArmy(R(fromId), n);
    addUnits(R(toId).units, army);
    const hs = leadersFrom(id, fromId, opts.heroes);
    hs.forEach(h => { h.location = toId; });
    markEncamp(R(toId));
    if (id === G.player) addLog(`🚶 ย้ายทัพ ${unitSum(army)} นายจาก ${REGION[fromId].name} ไป ${REGION[toId].name}${hs.length ? ` นำโดย${hs.map(h => h.nameTh).join(' และ ')}` : ''}`);
    return { ok: true, army, heroes: hs.map(h => h.id) };
  },
  // Hero ที่ติดตามทัพต้องประจำการที่ต้นทาง และปลายทางต้องมีช่องว่าง (สูงสุด 2 ตัวต่อโหนด)
  checkHeroEscort(id, fromId, toId, heroIds) {
    if (!heroIds || !heroIds.length) return null;
    const e = checkLeaders(id, fromId, heroIds); if (e) return e;
    const here = heroList(h => h.location === toId && h.faction === id && h.status !== 'slain' && !heroIds.includes(h.id)).length;
    if (toId && R(toId).owner === id && here + heroIds.length > (REGION[toId].maxHeroes || HERO_RULES.maxPerNode)) return `${REGION[toId].name}รับผู้บัญชาการได้ไม่เกิน ${REGION[toId].maxHeroes || HERO_RULES.maxPerNode} คน`;
    return null;
  },

  checkAttack(id, fromId, targetId) {
    const from = R(fromId);
    if (from.owner !== id) return 'ไม่ใช่เมืองของคุณ';
    if (from.capturedThisTurn) return 'เพิ่งยึดได้ในฤดูนี้ ยังบุกต่อไม่ได้';
    if (from.troops < 2) return 'ต้องเหลือทหารเฝ้าเมืองอย่างน้อย 1 นาย';
    const camp = chokepointBlock(id, fromId, targetId);
    if (camp) return `ถูก${REGION[camp].name}ขวางทาง ต้องตีค่ายให้แตกก่อน`;
    if (!attackTargets(id, fromId).some(a => a.target === targetId)) return 'เป้าหมายไม่ติดกัน';
    return freeStrikeReady(id, fromId) ? null : needAP(id);
  },
  // opts.heroes = Hero ที่นำทัพ (0 AP เพิ่ม · เสี่ยงบาดเจ็บ/ตายถาวรถ้าแพ้)
  attack(id, fromId, targetId, n, tactic = 'assault', opts = {}) {
    const err = this.checkAttack(id, fromId, targetId) || checkLeaders(id, fromId, opts.heroes); if (err) return { error: err };
    const free = freeStrikeReady(id, fromId);
    if (free) R(fromId).encamp.usedTurn = G.turn; else spendAP(id);
    const report = resolveAttack(id, fromId, targetId, n, tactic, opts.heroes || []);
    report.freeStrike = free;
    if (G.inEndSeason && id !== G.player && report.defender === G.player) queueTurnClash(report.clash);
    return { ok: true, report, clash: report.clash };
  },

  // ---------- Hero: ย้ายเดี่ยวข้ามโหนดฝ่ายเราที่ติดกัน (1 AP)
  checkMoveHero(id, heroId, toId) {
    const h = heroById(heroId);
    if (!h || h.faction !== id) return 'ไม่พบผู้บัญชาการคนนี้';
    if (h.status === 'slain') return 'ผู้บัญชาการคนนี้สิ้นชีพแล้ว';
    if (h.status !== 'active') return `กำลังพักฟื้นอีก ${h.recoverTurns} ฤดู`;
    if (!toId || !R(toId) || R(toId).owner !== id) return 'ย้ายได้เฉพาะโหนดของคุณ';
    if (!REGION[h.location].neighbors.includes(toId)) return 'ย้ายได้เฉพาะโหนดที่ติดกัน';
    if (!heroSlotFree(toId, id, [h.id])) return `${REGION[toId].name}มีผู้บัญชาการครบ ${REGION[toId].maxHeroes || HERO_RULES.maxPerNode} คนแล้ว`;
    return needAP(id, HERO_RULES.soloMoveAp);
  },
  moveHero(id, heroId, toId) {
    const err = this.checkMoveHero(id, heroId, toId); if (err) return { error: err };
    spendAP(id, HERO_RULES.soloMoveAp);
    const h = heroById(heroId), from = h.location;
    h.location = toId;
    if (id === G.player) addLog(`🐎 ${h.nameTh} ย้ายจาก ${REGION[from].name} ไป ${REGION[toId].name}`);
    return { ok: true };
  },

  // ---------- แต่งตั้งผู้สืบทอด: 120 ทอง + 25 อิทธิพล แทน Hero ที่ตายถาวร (ไม่มีทักษะเฉพาะของคนเก่า · ปิดในโหมด Ironman)
  checkSuccessor(id, slainId) {
    const h = heroById(slainId), c = HERO_RULES.successorCost;
    if (!h || h.faction !== id) return 'ไม่พบผู้บัญชาการคนนี้';
    if (h.status !== 'slain') return 'ผู้บัญชาการคนนี้ยังมีชีวิตอยู่';
    if (h.succeededBy) return 'แต่งตั้งผู้สืบทอดไปแล้ว';
    if (G.ironman && (HERO_RULES.ironmanAppliesTo !== 'player' || F(id).isPlayer)) return 'โหมด Ironman: ไม่มีการแต่งตั้งผู้สืบทอด';
    if (!regionsOf(id).length) return 'ไม่มีเมืองให้ผู้สืบทอดประจำการ';
    if (F(id).gold < c.gold) return `ต้องใช้ ${c.gold} ทอง`;
    if (F(id).influence < c.influence) return `ต้องใช้อิทธิพล ${c.influence}`;
    return c.ap ? needAP(id, c.ap) : null;
  },
  appointSuccessor(id, slainId) {
    const err = this.checkSuccessor(id, slainId); if (err) return { error: err };
    const old = heroById(slainId), c = HERO_RULES.successorCost;
    if (c.ap) spendAP(id, c.ap);
    F(id).gold -= c.gold; F(id).influence -= c.influence;
    const n = heroList(h => h.faction === id).length + 1;
    const newId = `${old.defId}~${n}`;
    const name = successorName(id);
    const rec = newHeroRecord(id, newId, { id: old.defId, nameTh: name, baseSkills: HERO_RULES.successorSkills, defaultGear: {} }, 'successor', heroHome(id),
      { successorOf: old.id, colors: { ...old.colors }, isLeader: false, doctrine: old.doctrine });
    G.heroes[newId] = rec;
    old.succeededBy = newId;
    // ประมุขที่ตายไป: ผู้สืบทอดรับตำแหน่งประมุขทันที (ถ้ายังว่าง)
    if (!leaderOf(id)) { rec.isLeader = true; F(id).leaderName = name; }
    autoEquip(id);
    addLog(`🎖 ${factionName(id)}แต่งตั้ง${name}สืบทอดตำแหน่งต่อจาก${old.nameTh} ประจำ ${REGION[rec.location].name}`, id === G.player ? 'good' : '', [id]);
    addChronicle(`${name} สืบทอดตำแหน่งต่อจาก${old.nameTh}`);
    return { ok: true, hero: newId };
  },

  // ---------- คลังสรรพาวุธ: ตีชุดประจำสาย (ทอง · 0 AP) · สวม/ถอด (0 AP) · ย้อมสี 3 ช่อง (ฟรี)
  checkCraft(id, gearId) {
    const g = GEAR[gearId];
    if (!g) return 'ไม่มีชิ้นส่วนนี้';
    if (g.craftGold == null) return 'ชิ้นนี้ตีเองไม่ได้ (ได้จากถ้วยรางวัลเท่านั้น)';
    if (g.faction !== id || !hasDoctrine(id, g.doctrine)) return 'ต้องเลือกสายพัฒนาของชิ้นนี้ก่อน';
    if (gearOwned(id, gearId)) return 'มีชิ้นนี้อยู่แล้ว';
    const cost = gearCraftCost(id, gearId);
    if (F(id).gold < cost) return `ต้องใช้ ${cost} ทอง`;
    return DATA.gearRules.craftAp ? needAP(id, DATA.gearRules.craftAp) : null;
  },
  craftGear(id, gearId) {
    const err = this.checkCraft(id, gearId); if (err) return { error: err };
    const cost = gearCraftCost(id, gearId);
    if (DATA.gearRules.craftAp) spendAP(id, DATA.gearRules.craftAp);
    F(id).gold -= cost; F(id).armory.push(gearId);
    if (id === G.player) addLog(`⚒ ตี${GEAR[gearId].nameTh}เสร็จ (${cost} ทอง) เก็บเข้าคลังสรรพาวุธ`);
    autoEquip(id);
    return { ok: true };
  },
  checkEquip(id, heroId, gearId) {
    const h = heroById(heroId);
    if (!h || h.faction !== id) return 'ไม่พบผู้บัญชาการคนนี้';
    if (h.status === 'slain') return 'ผู้บัญชาการคนนี้สิ้นชีพแล้ว';
    if (!GEAR[gearId]) return 'ไม่มีชิ้นส่วนนี้';
    if (!F(id).armory.includes(gearId)) return 'ชิ้นนี้ไม่อยู่ในคลัง';
    return null;
  },
  equipGear(id, heroId, gearId) {
    const err = this.checkEquip(id, heroId, gearId); if (err) return { error: err };
    const h = heroById(heroId), slot = GEAR[gearId].slot, a = F(id).armory;
    a.splice(a.indexOf(gearId), 1);
    if (h.gear[slot]) a.push(h.gear[slot]);
    h.gear[slot] = gearId;
    return { ok: true, slot };
  },
  unequipGear(id, heroId, slot) {
    const h = heroById(heroId);
    if (!h || h.faction !== id || h.status === 'slain') return { error: 'ไม่พบผู้บัญชาการคนนี้' };
    if (!h.gear[slot]) return { error: 'ช่องนี้ว่างอยู่แล้ว' };
    F(id).armory.push(h.gear[slot]); delete h.gear[slot];
    return { ok: true };
  },
  setHeroColors(id, heroId, colors = {}) {
    const h = heroById(heroId);
    if (!h || h.faction !== id) return { error: 'ไม่พบผู้บัญชาการคนนี้' };
    for (const k of ['primary', 'secondary', 'trim']) if (colors[k] != null && !HEX_RE.test(colors[k])) return { error: 'สีต้องอยู่ในรูป #RRGGBB' };
    Object.assign(h.colors, Object.fromEntries(['primary', 'secondary', 'trim'].filter(k => colors[k]).map(k => [k, colors[k].toUpperCase()])));
    return { ok: true };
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

  checkRecruit(id, regionId, unitType = BASE_UNIT) {
    if (R(regionId).owner !== id) return 'ไม่ใช่เมืองของคุณ';
    if (R(regionId).isolated) return 'ถูกตัดขาดจากเมืองหลวง เกณฑ์ทหารไม่ได้';
    if (REGION[regionId].type !== 'city') return 'เกณฑ์ทหารได้เฉพาะในเมือง';
    if (!UNIT[unitType]) return 'ไม่มียูนิตชนิดนี้';
    if (!unitAvailable(id, unitType)) return 'ต้องปลดล็อกสายพัฒนาของยูนิตนี้ก่อน';
    const c = recruitCost(id, unitType);
    if (F(id).gold < c.gold) return `ต้องใช้ ${c.gold} ทอง`;
    if (F(id).food < c.food) return `ต้องใช้เสบียง ${c.food}`;
    return needAP(id, ACT.recruit.ap);
  },
  recruit(id, regionId, unitType = BASE_UNIT) {
    const err = this.checkRecruit(id, regionId, unitType); if (err) return { error: err };
    const r = R(regionId), c = recruitCost(id, unitType);
    spendAP(id, ACT.recruit.ap); F(id).gold -= c.gold; F(id).food -= c.food;
    addUnits(r.units, { [unitType]: c.count });
    r.unrest = clamp(r.unrest + ACT.recruit.unrestDelta, 0, 100);
    if (id === G.player) addLog(`🪖 เกณฑ์${UNIT[unitType].nameTh} ${c.count} นายที่ ${REGION[regionId].name}`);
    return { ok: true, count: c.count, unit: unitType };
  },

  // ทหารรับจ้าง (ทุกเผ่า): กองผสมเข้าเมืองไหนก็ได้ทันที ฤดูละครั้ง สัญญามีอายุ
  checkMercs(id, regionId) {
    const a = abilityOf(id, 'mercenaries');
    if (!a) return 'ไม่มีสัญญาทหารรับจ้าง';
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
    addUnits(r.units, a.units); addUnits(r.mercUnits, a.units); r.mercTurns = a.contractSeasons;
    addLog(`💰 ${factionName(id)}จ้างทหารรับจ้าง ${unitSum(a.units)} นาย (${armyLabel(a.units)}) เข้า ${REGION[regionId].name}`, id === G.player ? 'good' : '', [id]);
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
    if (season().id !== 'winter') return 'ตลาดมืดเปิดเฉพาะฤดูหนาว';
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

  // ---------- สายพัฒนา: ขั้น 1 เลือกได้ 1 สายต่อเกม · ขั้นถัดไปปลดได้เมื่ออยู่ใน nextTierIds ของสายที่ปลดแล้ว
  //            ราคา = d.unlockCost (ถ้ามี) หรือ doctrineUnlockCost ของเผ่า · ได้ยูนิตพิเศษ + Hero ประจำสาย
  doctrineCost(id, doctrineId) { const d = DOCTRINE[doctrineId]; return (d && d.unlockCost) || FACTION[id].doctrineUnlockCost; },
  checkDoctrine(id, doctrineId) {
    const d = DOCTRINE[doctrineId];
    if (!d || d.faction !== id) return 'ไม่มีสายพัฒนานี้ในเผ่าของคุณ';
    if (hasDoctrine(id, doctrineId)) return 'ปลดล็อกสายนี้แล้ว';
    if ((d.tier || 1) === 1 && F(id).doctrine) return `เลือก${DOCTRINE[F(id).doctrine].nameTh}ไปแล้ว (ได้ 1 สายต่อเกม)`;
    if ((d.tier || 1) > 1 && !unlockedDoctrines(id).some(p => (p.nextTierIds || []).includes(doctrineId))) return 'ต้องปลดล็อกสายขั้นก่อนหน้าก่อน';
    const cost = this.doctrineCost(id, doctrineId);
    if (F(id).influence < cost.influence) return `ต้องใช้อิทธิพล ${cost.influence}`;
    return cost.ap ? needAP(id, cost.ap) : null;
  },
  unlockDoctrine(id, doctrineId) {
    const err = this.checkDoctrine(id, doctrineId); if (err) return { error: err };
    const d = DOCTRINE[doctrineId], cost = this.doctrineCost(id, doctrineId);
    if (cost.ap) spendAP(id, cost.ap);
    F(id).influence -= cost.influence;
    F(id).doctrines.push(doctrineId);
    if ((d.tier || 1) === 1) F(id).doctrine = doctrineId;
    F(id).doctrineTurn = G.turn;
    G.advStats.doctrines++;
    const home = heroHome(id);
    const hero = d.unlockHero && home ? spawnHero(id, d.unlockHero.id, home) : null;
    // Hero ประจำสายมาพร้อมอาวุธประจำสาย 1 ชิ้น (ชิ้นอื่นตีเพิ่มในคลังสรรพาวุธ)
    const sig = d.unlockGear.find(g => GEAR[g].slot === 'weapon') || d.unlockGear[0];
    if (hero && sig && !gearOwned(id, sig)) hero.gear[GEAR[sig].slot] = sig;
    addLog(`📘 ${factionName(id)}ปลดล็อก${d.nameTh}: เกณฑ์${UNIT[d.unlockUnit].nameTh}ได้${hero ? ` · ${hero.nameTh}เข้าร่วมทัพที่ ${REGION[home].name}` : ''}`, id === G.player ? 'good' : '', [id]);
    addChronicle(`${factionName(id)}เลือก${d.nameTh}`);
    return { ok: true, doctrine: doctrineId, hero: hero ? hero.id : null };
  },

  // ---------- พิธีกรรมประจำสาย: อิทธิพล 20 คูลดาวน์ 3 ฤดู · own_region = เมืองตัวเอง · enemy_region = เมืองที่ไม่ใช่ของเรา/พันธมิตร (ต้องเห็นอย่างน้อยข่าวชายแดน)
  ritualOf(id) { const d = doctrineOf(id); return d && d.ritual ? d.ritual : null; },
  checkRitual(id, regionId) {
    const rt = this.ritualOf(id);
    if (!rt) return 'สายพัฒนาของคุณไม่มีพิธีกรรม';
    if (F(id).ritualCooldown > 0) return `ประกอบพิธีได้อีกใน ${F(id).ritualCooldown} ฤดู`;
    if (F(id).influence < rt.costInfluence) return `ต้องใช้อิทธิพล ${rt.costInfluence}`;
    if (!regionId || !R(regionId)) return 'ยังไม่ได้เลือกเป้าหมาย';
    const r = R(regionId);
    if (rt.targetType === 'own_region' && r.owner !== id) return 'ต้องเลือกเมืองของคุณ';
    if (rt.targetType === 'enemy_region') {
      if (r.owner === id) return 'ต้องเลือกเมืองของศัตรู';
      if (!isNeutral(r.owner) && isAllied(id, r.owner)) return 'ใช้กับเมืองพันธมิตรไม่ได้';
      if (getIntelLevel(id, regionId) < 1) return 'มองไม่เห็นเมืองนี้ (ต้องอยู่ในรัศมีข่าวชายแดน)';
    }
    return needAP(id, ACT.ritual.ap);
  },
  ritual(id, regionId) {
    const err = this.checkRitual(id, regionId); if (err) return { error: err };
    const rt = this.ritualOf(id), r = R(regionId), owner = r.owner;
    spendAP(id, ACT.ritual.ap);
    F(id).influence -= rt.costInfluence; F(id).ritualCooldown = rt.cooldown;
    G.advStats.rituals++;
    const out = [];
    rt.effects.forEach(e => {
      switch (e.type) {
        case 'regionUnrest': if (!isNeutral(owner)) { r.unrest = clamp(r.unrest + e.amount, 0, 100); out.push(`ความไม่สงบ ${e.amount > 0 ? '+' : ''}${e.amount}`); } break;
        case 'regionDefBuff': r.defBuff = { amount: e.amount, turns: e.duration }; out.push(`ป้องกัน ${e.amount > 0 ? '+' : ''}${Math.round(e.amount * 100)}% ${e.duration} ฤดู`); break;
        case 'regionAtkBuff': r.atkBuff = { amount: e.amount, turns: e.duration }; out.push(`ทัพที่ออกจากเมืองนี้บุก +${Math.round(e.amount * 100)}% ${e.duration} ฤดู`); break;
        case 'regionFoodLoss': if (!isNeutral(owner)) { const l = Math.min(F(owner).food, e.amount); F(owner).food -= l; out.push(`เสบียง${shortName(owner)} −${l}`); } break;
        case 'regionTroopsPercent': {
          const n = Math.min(Math.max(0, r.troops - 1), Math.floor(r.troops * -e.amount));
          if (n > 0) { removeProportional(r.units, n); out.push(`ทหารตาย ${n}`); }
          break;
        }
        default:
      }
    });
    if (rt.targetType === 'enemy_region' && !isNeutral(owner)) { addRel(id, owner, -15); revealIntel(owner, regionId, 1); }
    addLog(`🔮 ${factionName(id)}ประกอบพิธี${rt.nameTh}ที่ <b>${REGION[regionId].name}</b> — ${out.join(' · ')}`,
      id === G.player ? 'good' : owner === G.player ? 'bad' : '', [id, owner]);
    return { ok: true, effects: out };
  },

  // ---------- พระราชโองการ (เฉพาะผู้ครองนครหลวง)
  checkDecree(id, type, opts = {}) {
    const D = ADV.royalDecrees, d = D.list[type];
    if (!d) return 'ไม่มีโองการนี้';
    if (R(THRONE_ID).owner !== id) return 'ต้องครองดัสก์คราวน์';
    if (F(id).decreeCooldown > 0) return `ออกโองการได้อีกใน ${F(id).decreeCooldown} ฤดู`;
    if (type === 'royalLevy' && F(id).food < d.foodCost) return `ต้องใช้เสบียง ${d.foodCost}`;
    if (type === 'brandTraitor' && (!opts.faction || opts.faction === id || isNeutral(opts.faction) || !F(opts.faction).alive)) return 'เลือกเผ่าที่จะประกาศเป็นกบฏ';
    return needAP(id, D.apCost);
  },
  decree(id, type, opts = {}) {
    const err = this.checkDecree(id, type, opts); if (err) return { error: err };
    const D = ADV.royalDecrees, d = D.list[type];
    spendAP(id, D.apCost);
    F(id).decreeCooldown = traitOf(id, 'decreeCooldown', D.cooldownSeasons);
    G.advStats.decrees++;
    if (type === 'imperialTax') {
      F(id).gold += d.goldGain;
      aliveMain().forEach(o => { if (o !== id) addRel(id, o, d.relationAll); });
      addLog(`📜 ${factionName(id)}ออก${d.name}: รับทอง ${d.goldGain} แต่ทุกเผ่าไม่พอใจ (${d.relationAll})`, 'big', [id]);
    } else if (type === 'royalLevy') {
      F(id).food -= d.foodCost;
      addUnits(R(THRONE_ID).units, { [BASE_UNIT]: d.troopsGain });
      addLog(`📜 ${factionName(id)}ออก${d.name}: ทหารหลวง ${d.troopsGain} นายเข้าประจำนครหลวง`, 'big', [id]);
    } else {
      const t = opts.faction;
      F(t).brandedTurns = d.duration;
      aliveMain().forEach(o => { if (o !== t) addRel(t, o, d.relationDrop); });
      addLog(`📜 ${factionName(id)}ออก${d.name}: ${factionName(t)}เป็นกบฏแผ่นดิน ${d.duration} ฤดู ทุกเผ่าได้พลังโจมตี +${Math.round(d.atkBonusAgainst * 100)}% เมื่อตี`, 'big', [id, t]);
      addChronicle(`${factionName(t)}ถูกประกาศิตเป็นกบฏแผ่นดิน`);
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
    if (!F(target).alive) return 'เผ่านี้ล่มสลายแล้ว';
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
    if (G.throneWar && (proposer === G.throneWar || target === G.throneWar)) return 0;
    const ratioBonus = clamp(((troopsOf(proposer) / Math.max(1, troopsOf(target))) - 1) * 20, -20, 20);
    const t = repTier(proposer);
    const repMod = t === 'honor' ? REP.honor.diplomacyBonus * 100 : t === 'dread' ? REP.dread.diplomacyPenalty * 100 : 0;
    return clamp(20 + r + ratioBonus + FACTION[target].ai.diplomacy * 20 + repMod, 5, 95) / 100;
  },
  checkAlliance(id, target) {
    const c = ACT.diplomacy.proposeAlliance;
    if (!F(target).alive) return 'เผ่านี้ล่มสลายแล้ว';
    if (isAllied(id, target)) return 'เป็นพันธมิตรอยู่แล้ว';
    if (G.throneWar && (id === G.throneWar || target === G.throneWar)) return 'สงครามชิงบัลลังก์: ไม่มีใครยอมเป็นพันธมิตรกับผู้ครองนครหลวง';
    if (rel(id, target) < c.minRelation) return `ความสัมพันธ์ต้องไม่ต่ำกว่า ${c.minRelation}`;
    if (alliesOf(id).length >= maxAlliancesOf(id)) return `มีพันธมิตรครบ ${maxAlliancesOf(id)} แล้ว`;
    if (alliesOf(target).length >= maxAlliancesOf(target)) return 'อีกฝ่ายมีพันธมิตรเต็มแล้ว';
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
      if (alliesOf(G.player).length >= maxAlliancesOf(G.player) || alliesOf(from).length >= maxAlliancesOf(from) || !F(from).alive
        || (G.throneWar && (from === G.throneWar || G.player === G.throneWar))) {
        addLog(`ไม่อาจเป็นพันธมิตรกับ${factionName(from)}ได้ (พันธมิตรเต็ม หรือกำลังรบชิงบัลลังก์)`, 'warn', [G.player]);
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
    if (!F(target).alive) return 'เผ่านี้ล่มสลายแล้ว';
    if (G.marriages[pairKey(id, target)]) return 'อภิเษกได้ครั้งเดียวต่อคู่เผ่า';
    if (G.throneWar && (id === G.throneWar || target === G.throneWar)) return 'สงครามชิงบัลลังก์: ไม่มีใครยอมผูกสัมพันธ์กับผู้ครองนครหลวง';
    if (rel(id, target) < c.minRelation) return `ความสัมพันธ์ต้องไม่ต่ำกว่า ${c.minRelation}`;
    if (!isAllied(id, target)) {
      if (alliesOf(id).length >= maxAlliancesOf(id)) return `มีพันธมิตรครบ ${maxAlliancesOf(id)} แล้ว`;
      if (alliesOf(target).length >= maxAlliancesOf(target)) return 'อีกฝ่ายมีพันธมิตรเต็มแล้ว';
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
    addLog(`💍 งานอภิเษกระหว่าง${factionName(id)}และ${factionName(target)} สองเผ่าผูกพันเป็นพันธมิตร`, 'good', [id, target]);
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
  // opts: { faction, region, faction2, role }
  checkEspionage(id, type, opts) {
    const cost = espionageCost(id, type);
    if (type === 'scout') {
      // สอดแนมได้ทุกเมืองที่ไม่ใช่ของเราหรือพันธมิตร รวมเมืองของฝ่ายอิสระ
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
      if (isNeutral(t) || !F(t).alive) return 'เป้าหมายต้องเป็นเผ่าที่ยังอยู่';
      if (F(id).espionageTargetsUsed.includes(t)) return `ใช้แผนลับใส่${shortName(t)}แล้วในฤดูนี้`;
    }
    if (type === 'spreadRumors' && opts.faction === opts.faction2) return 'ต้องเลือกสองเผ่าที่ต่างกัน';
    if (type === 'assassinateAdvisor') {
      const role = opts.role;
      if (!ADV.council.roles[role]) return 'เลือกตำแหน่งที่ปรึกษา';
      if (F(opts.faction).council[role].status === 'vacant') return 'ตำแหน่งนี้ว่างอยู่แล้ว';
    }
    if (type === 'assassinate' && !assassinTarget(opts.faction, opts.hero)) return 'เผ่านี้ไม่มีผู้บัญชาการให้ลอบสังหาร';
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
          res.detail = `${REGION[opts.region].name}: ${armyLabel(r.units) || 'ไม่มีทหาร'} · กำแพง ${r.wall} · ${TAC.defense[effectiveStance(r)].name} — เห็นชัด ${turns} ฤดู${FOG.scoutAction.revealNeighborsAsScouted ? ' และเห็นเมืองรอบข้างคร่าว ๆ' : ''}`;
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
          // เป้าหมาย = Hero ที่ระบุ (หรือประมุข) · สำเร็จ: พักฟื้น 4 ฤดู · ถ้ากำลังพักฟื้นอยู่แล้ว = ตายถาวร
          const h = assassinTarget(main, opts.hero);
          regionsOf(main).forEach(r => { r.unrest = clamp(r.unrest + c.targetUnrestGainAll, 0, 100); });
          if (chance(c.successLeakChance)) { res.leaked = true; addRel(id, main, c.successLeakPenalty); }
          res.hero = h.id;
          if (h.status === 'injured') {
            heroSlay(h, 'ถูกลอบสังหารซ้ำขณะพักฟื้น');
            res.heroFate = 'slain';
            res.detail = `${h.nameTh} สิ้นชีพบนเตียงพักฟื้น — ${tName}ระส่ำระสาย${res.leaked ? ' (แต่ข่าวรั่วว่าเป็นฝีมือของคุณ!)' : ''}`;
          } else {
            heroInjure(h, HERO_RULES.assassinatedInjuredSeasons, heroHome(main) || h.location);
            res.heroFate = 'injured';
            res.detail = `${h.nameTh} บาดเจ็บสาหัส ต้องพักฟื้น ${HERO_RULES.assassinatedInjuredSeasons} ฤดู${res.leaked ? ' (แต่ข่าวรั่วว่าเป็นฝีมือของคุณ!)' : ''}`;
          }
          addLog(`☠ ${h.nameTh} แห่ง${tName} ถูกลอบสังหาร${res.heroFate === 'slain' ? 'จนสิ้นชีพ' : ' บาดเจ็บสาหัส'}! ${res.leaked || isMe ? `ผู้อยู่เบื้องหลังคือ${me}` : 'ไม่มีผู้ใดรู้ว่าใครอยู่เบื้องหลัง'}`, 'big', [id, main]);
          if (res.heroFate === 'slain') addChronicle(`${h.nameTh} แห่ง${tName} ถูกลอบสังหาร`);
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

// แผนลับที่ทำให้เมืองตั้งปักหลักไม่ได้ 1 ฤดู (ถ้าตั้งอยู่จะเปลี่ยนเป็นซุ่มตีสวน)
function blockHold(r) {
  r.cannotHoldTurns = Math.max(r.cannotHoldTurns || 0, 1);
  if (r.defenseStance === 'hold') r.defenseStance = 'ambush';
}
const ESPIONAGE_LABEL = { assassinateAdvisor: 'ลอบสังหารที่ปรึกษา', scout: 'ส่งสายลับสอดแนม', burnGranary: 'เผายุ้งฉาง', sabotageWall: 'บ่อนทำลายกำแพง', inciteRevolt: 'ปลุกปั่นกบฏ', spreadRumors: 'ปล่อยข่าวลือ', assassinate: 'ลอบสังหาร' };
// เป้าหมายลอบสังหาร: Hero ที่ระบุ (ยังไม่ตาย) หรือประมุข หรือ Hero ตัวแรกที่ยังมีชีวิต
function assassinTarget(fid, heroId) {
  if (!fid || isNeutral(fid)) return null;
  const h = heroId && heroById(heroId);
  if (h && h.faction === fid && h.status !== 'slain') return h;
  return leaderOf(fid) || heroList(x => x.faction === fid && x.status !== 'slain')[0] || null;
}
function espionageTargetsOf(type, opts = {}) {
  if (type === 'sabotageWall' || type === 'inciteRevolt' || type === 'scout') return opts.region ? [R(opts.region).owner] : [];
  if (type === 'spreadRumors') return opts.faction && opts.faction2 ? [opts.faction, opts.faction2] : [];
  return opts.faction ? [opts.faction] : [];
}
// ชื่อผู้สืบทอด: DATA.factions[].successorNames (ไม่ซ้ำกับผู้บัญชาการที่เผ่าเคยมี)
function successorName(id) {
  const used = new Set(heroList(h => h.faction === id).map(h => h.nameTh));
  const pool = ((FACTION[id] && FACTION[id].successorNames) || ['ผู้นำคนใหม่']).map(n => `${n} แห่ง${FACTION[id].shortName}`);
  const free = pool.filter(n => !used.has(n));
  return free.length ? pick(free) : `${pick(pool)} ที่ ${used.size + 1}`;
}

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
    // บวก = ทหารราบแนวหน้าเข้าเมือง · ลบ = เสียทุกชนิดตามสัดส่วน (เหลืออย่างน้อย 1)
    case 'regionTroops': if (region) region.troops = Math.max(1, region.troops + e.amount); break;
    case 'regionTroopsPercent': if (region) region.troops = Math.max(1, region.troops - Math.floor(region.troops * -e.percent)); break;
    case 'regionBaseGoldPermanent': if (region) region.baseGold += e.amount; break;
    case 'blockRegionGold': if (region) region.goldBlockedThisTurn = true; break;
    case 'allRelations': aliveMain().forEach(o => addRel(G.player, o, e.amount)); break;
    case 'relation': { const fid = factionOf(e.factionId); if (fid && F(fid) && F(fid).alive) addRel(G.player, fid, e.amount); break; }
    case 'randomEnemyTroops': {
      const ai = aliveMain().filter(o => o !== G.player);
      if (ai.length) { const t = pick(ai); const r = pick(regionsOf(t)); addUnits(r.units, { [BASE_UNIT]: e.amount }); out.push(`อัศวินพเนจรไปสวามิภักดิ์${factionName(t)}ที่ ${REGION[r.id].name}`); }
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
  if (ctx.id === 'E15') parts.push(`ผู้ครองนครหลวง: ${factionName(R(THRONE_ID).owner)}`);
  return parts.join(' · ');
}

// ---------------------------------------------------------------- คะแนนและผลแพ้ชนะ
// คะแนนอำนาจแยกที่มา: ดินแดนและกองทัพเป็นหลัก ทองกับอิทธิพลที่กองเก็บไว้นับได้แค่ถึงเพดาน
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
function recordPower(turn = G.turn) { G.powerHistory.push({ turn, scores: Object.fromEntries(MAIN_IDS.map(id => [id, score(id)])) }); }

function endGame(win, reason, text, winner) {
  G.over = true;
  G.result = { win, reason, text, winner };
  addLog((win ? '🏆 ' : '☠ ') + text, 'big', [G.player]);
  addChronicle(text);
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ไม่มี storage */ }
  return true;
}
// พิชิตแผ่นดิน: ครองเมือง (type city) ครบ conquestCityGoal จาก 15 · หรือเหลือเผ่าเดียว
function checkConquest() {
  const goal = META.conquestCityGoal;
  const w = aliveMain().find(id => citiesOf(id).length >= goal);
  if (w) {
    if (w === G.player) return endGame(true, 'conquest', `${factionName(w)}ครองเมือง ${citiesOf(w).length}/${CITY_IDS.length} แห่ง พิชิตแผ่นดินดัสก์แลนด์ได้สำเร็จ`, w);
    return endGame(false, 'conquest', `${factionName(w)}ครองเมือง ${citiesOf(w).length}/${CITY_IDS.length} แห่ง พิชิตทั้งแผ่นดิน`, w);
  }
  const alive = aliveMain();
  if (alive.length === 1) {
    const l = alive[0];
    if (l === G.player) return endGame(true, 'conquest', `ทุกเผ่าล้วนล่มสลาย ${factionName(l)}คือผู้ปกครองเพียงหนึ่งเดียวแห่งดัสก์แลนด์`, l);
    return endGame(false, 'conquest', `${factionName(l)} พิชิตทั้งแผ่นดิน`, l);
  }
  return false;
}
function checkGameOver() {
  if (G.over) return true;
  if (G.throneHolder && G.throneHoldSeasons >= META.throneWinSeasons) {
    const w = G.throneHolder;
    if (w === G.player) return endGame(true, 'throne', `${F(w).leaderName} ขึ้นครองบัลลังก์ดัสก์คราวน์! ยุคใหม่ของ${factionName(w)}เริ่มต้นขึ้น`, w);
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
      if (!traitOf(id, 'immuneToStarvation', false)) {
        const lost = desert(id, 0.15);
        addLog(`🥀 ความอดอยากใน${factionName(id)}! ทหารหนีทัพ ${lost} นาย`, id === G.player ? 'bad' : '', [id]);
      }
    }
    if (f.gold < 0) {
      f.gold = 0;
      const lost = desert(id, 0.10);
      addLog(`💸 ${factionName(id)}ล้มละลาย! ไม่มีเงินจ่ายทหาร หนีทัพ ${lost} นาย`, id === G.player ? 'bad' : '', [id]);
    }
    // ออร์ค: ฤดูไหนไม่ได้ออกรบ นักรบเบื่อหน่ายแยกฝูง
    const idle = traitOf(id, 'idleDesertRate', 0);
    if (idle && !f.attackedThisTurn && !(G.lesson && G.lesson.freezeAI)) {
      const lost = desert(id, idle);
      if (lost) addLog(`🐺 นักรบ${factionName(id)} ${lost} นายแยกฝูงเพราะไม่ได้ออกรบ`, id === G.player ? 'warn' : '', [id]);
    }
  });
  // ถูกตัดขาดในฤดูหนาว: ทหารอดอยากเพิ่ม (คนตายไม่อดอยาก)
  REGION_IDS.forEach(rid => {
    const r = R(rid);
    if (!r.isolated || isNeutral(r.owner)) return;
    G.advStats.isolatedSeasons++;
    if (season().id !== 'winter' || traitOf(r.owner, 'immuneToStarvation', false)) return;
    const n = Math.min(Math.max(0, r.troops - 1), Math.floor(r.troops * ADV.supplyLines.isolatedWinterAttrition));
    if (n > 0) { removeProportional(r.units, n); addLog(`❄ ${REGION[rid].name}ถูกตัดขาดกลางฤดูหนาว ทหารอดตาย ${n} นาย`, r.owner === G.player ? 'bad' : '', [r.owner]); }
  });
  // วงล้อม: ค่าย/แลนด์มาร์กที่ถูกตัดขาดจากเมืองฝ่ายเรา เสียกำลังพลทุกฤดู
  REGION_IDS.forEach(rid => {
    const r = R(rid);
    if (!isCamp(rid) || !r.isolated || isNeutral(r.owner) || r.troops < 2) return;
    const n = Math.min(r.troops - 1, Math.max(1, Math.floor(r.troops * TB.encircledAttrition)));
    removeProportional(r.units, n);
    addLog(`⛺ ${REGION[rid].name}ถูกวงล้อม ทัพในค่ายเสียกำลังพล ${n} นาย`, r.owner === G.player ? 'bad' : '', [r.owner]);
  });
  // ฝ่ายอิสระฟื้นกำลังกลับสู่กองเริ่มต้น (แจกตามชนิดที่ขาด)
  REGION_IDS.forEach(rid => {
    const r = R(rid);
    if (!isNeutral(r.owner)) return;
    r.unrest = 0;
    const init = REGION[rid].initialUnits || {};
    const deficit = cleanUnits(Object.fromEntries(Object.entries(init).map(([k, v]) => [k, v - (r.units[k] || 0)])));
    const need = unitSum(deficit);
    if (need > 0) addUnits(r.units, takeProportional(deficit, Math.min(need, META.neutralRegenPerTurn)));
  });
}

function phaseUnrest() {
  REGION_IDS.forEach(rid => {
    const r = R(rid);
    if (isNeutral(r.owner)) return;
    r.unrest = Math.max(0, r.unrest - traitOf(r.owner, 'unrestDecayPerTurn', 5) - mod(r.owner, 'region.unrestDecay'));
    if (r.isolated) r.unrest = clamp(r.unrest - ADV.supplyLines.isolatedUnrestPerSeason, 0, 100);
    const tier = repTier(r.owner);
    if (tier === 'honor') r.unrest = Math.max(0, r.unrest - REP.honor.unrestRecovery);
    // ทรราช: เมืองที่ความไม่สงบเกิน 50% เสี่ยงกบฏเพิ่ม
    const rebelChance = tier === 'dread' && r.unrest > REP.dread.rebelRiskUnrest
      ? Math.max(0, (r.unrest - 60) / 100) + REP.dread.rebelRiskBonus
      : r.unrest > 75 ? (r.unrest - 60) / 100 : 0;
    if (rebelChance > 0 && chance(rebelChance)) {
      const owner = r.owner;
      const rebels = unitsFromMix(120 + r.unrest * 2, UR.rebelMix); // กบฏเป็นกองผสม
      const rp = armyStrength('neutral_lord', rebels, 'atk', 'assault', owner) * roll();
      const gp = Math.max(1, armyStrength(owner, r.units, 'def', 'hold', 'neutral_lord')) * (1 + FACTION[owner].bonuses.defenseMultBonus - (leaderDead(owner) ? 0.1 : 0))
        * (1 + heroCombatBonus(heroesAt(rid, owner), 'defense', 'hold', r.units)) * roll();
      if (rp > gp) {
        applyCasualties(rebels, Math.round(unitSum(rebels) * clamp((gp / rp) * 0.65, 0.05, 0.70)));
        r.units = {};
        setOwner(r, rid === THRONE_ID ? 'neutral_royal' : 'neutral_lord');
        r.units = unitSum(rebels) ? rebels : { [BASE_UNIT]: 1 };
        r.unrest = 0;
        addLog(`🔥 กบฏที่ ${REGION[rid].name} ขับไล่${factionName(owner)}ออกจากเมือง!`, owner === G.player ? 'bad' : '', [owner]);
        addChronicle(`ราษฎร ${REGION[rid].name} ลุกฮือขับไล่${factionName(owner)}`);
        eliminateIfEmpty(owner);
      } else {
        const loss = Math.min(Math.max(0, r.troops - 1), Math.round(r.troops * clamp((rp / gp) * 0.65, 0.05, 0.75)));
        applyCasualties(r.units, loss); r.unrest = 40;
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

// สงครามชิงบัลลังก์: ระหว่างมีผู้ครองนครหลวง ทุกเผ่าที่เหลือประกาศสงครามกับผู้ครอง (ฉีกสัญญาพันธมิตร ความสัมพันธ์ไม่เกิน −40)
const THRONE_WAR_RELATION = -40;
function enforceThroneWar(holder) {
  const fresh = G.throneWar !== holder;
  G.throneWar = holder;
  aliveMain().forEach(o => {
    if (o === holder) return;
    if (isAllied(o, holder)) {
      dropAlliance(o, holder);
      addLog(`⚔ ${factionName(o)}ฉีกสัญญาพันธมิตรกับ${factionName(holder)}เพื่อร่วมชิงบัลลังก์`, [o, holder].includes(G.player) ? 'warn' : '', [o, holder]);
    }
    const k = pairKey(o, holder);
    G.relations[k] = Math.min(G.relations[k], THRONE_WAR_RELATION);
  });
  if (fresh) addLog(`🔥 ทุกเผ่าประกาศสงครามกับ${factionName(holder)}ผู้ครองดัสก์คราวน์!`, 'big', [holder]);
}
function phaseThroneAndAdvance() {
  const owner = R(THRONE_ID).owner;
  if (isNeutral(owner)) { G.throneHolder = null; G.throneHoldSeasons = 0; G.throneWar = null; }
  else {
    if (G.throneHolder !== owner) { G.throneHolder = owner; G.throneHoldSeasons = 0; }
    G.throneHoldSeasons++;
    enforceThroneWar(owner);
    addLog(`👑 ${factionName(owner)} ครองดัสก์คราวน์ ${G.throneHoldSeasons}/${META.throneWinSeasons} ฤดู`, owner === G.player ? 'good' : 'big', [owner]);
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
    f.attackedThisTurn = false;
    if (f.leaderDeadTurns > 0) {
      f.leaderDeadTurns--;
      if (f.leaderDeadTurns === 0 && f.alive) addLog(`👑 ${f.leaderName} กลับมาว่าราชการ${factionName(id)}เต็มกำลัง`, id === G.player ? 'good' : '', [id]);
    }
    ['assassinResist', 'betrayalPrep', 'secretTunnel', 'warcry'].forEach(b => { if (f.buffs[b] > 0) f.buffs[b]--; });
    if (f.offerCooldown > 0) f.offerCooldown--;
    if (f.decreeCooldown > 0) f.decreeCooldown--;
    if (f.ritualCooldown > 0) f.ritualCooldown--;
    if (f.brandedTurns > 0) f.brandedTurns--;
    COUNCIL_ROLES.forEach(role => {
      const c = f.council[role];
      if (c.status === 'pending' && G.turn >= c.readyTurn) {
        c.status = 'active';
        if (id === G.player) addLog(`🎖 ${ADV.council.roles[role].name}คนใหม่เริ่มปฏิบัติหน้าที่`, 'good', [id]);
      }
    });
  });
  // Hero พักฟื้นครบ → กลับมาประจำการ
  heroList(h => h.status === 'injured').forEach(h => {
    if (--h.recoverTurns <= 0) {
      h.status = 'active'; h.recoverTurns = 0;
      if (R(h.location).owner !== h.faction) placeHero(h, heroHome(h.faction));
      if (h.faction === G.player) addLog(`💪 ${h.nameTh} หายดีและกลับมาบัญชาการที่ ${REGION[h.location].name}`, 'good', [h.faction]);
    }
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
    ['defBuff', 'atkBuff'].forEach(k => { if (r[k] && --r[k].turns <= 0) r[k] = null; });
    if (r.encamp && (r.troops < 1 || isNeutral(r.owner))) r.encamp = null;
    if (r.mercTurns > 0 && --r.mercTurns === 0) {
      // สัญญาหมด: ทหารรับจ้างที่ยังรอดเก็บของออกไป (ไม่เกินที่มีอยู่จริง และเหลือเฝ้าเมืองอย่างน้อย 1)
      const leave = {};
      let budget = Math.max(0, r.troops - 1);
      Object.entries(r.mercUnits).forEach(([k, n]) => { const t = Math.min(n, r.units[k] || 0, budget); if (t > 0) { leave[k] = t; budget -= t; } });
      subUnits(r.units, leave); r.mercUnits = {};
      const n = unitSum(leave);
      if (n > 0) addLog(`💰 สัญญาทหารรับจ้างที่ ${REGION[rid].name} หมดลง ${n} นายเก็บของออกจากเมือง`, r.owner === G.player ? 'warn' : '', [r.owner]);
    }
  });
  Object.values(G.intel).forEach(m => Object.keys(m).forEach(k => { if (--m[k] <= 0) delete m[k]; }));
  addLog(`${seasonIcon()} ฤดู${season().nameTh} ปีที่ ${year()} เริ่มต้น`, 'season', [G.player]);
  rollEvent();
}
function seasonIcon() { return { spring: '🌱', summer: '☀', autumn: '🍂', winter: '❄' }[season().id]; }

// บทเรียน: ศัตรูบุกตามบทที่เขียนไว้ใน G.lesson.attacks = [{ turn, by, from, to, n, tactic }]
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
  delete G._turnClashes;
  Object.defineProperty(G, 'inEndSeason', { value: true, writable: true, configurable: true, enumerable: false });
  try { endSeasonPhases(); } finally { delete G.inEndSeason; }
}
function endSeasonPhases() {
  G.seasonLog = [];
  G.pendingOffers = [];
  if (!(G.lesson && G.lesson.freezeAI)) shuffle(aliveMain().filter(id => id !== G.player)).forEach(id => { if (F(id).alive && !G.over) aiTakeTurn(id); });
  else lessonAttacks();
  phaseEconomy();
  phaseUnrest();
  if (!phaseThroneAndAdvance()) return;
  phaseStartSeason();
  if (!G.tutorial) saveGame(); // เกมบทเรียนไม่บันทึกทับเซฟจริง
}

// ---------------------------------------------------------------- บันทึก (saveVersion 2)
// เซฟจาก v1.x (saveVersion 1 หรือไม่มีเลขเวอร์ชัน) ใช้ข้อมูลคนละชุดกัน → ลบทิ้งอัตโนมัติ แล้วให้หน้าจอแจ้งผู้เล่น
const SAVE_KEY = 'dusk-of-crowns-save';
const SAVE_NOTICE = { legacyReset: false, oldVersion: null };
// ข้อมูลชั่วคราวของคัตซีน (คิวศึก/BattleReport) ไม่ลงเซฟ
const TRANSIENT_SAVE_KEYS = new Set(['_turnClashes', 'inEndSeason', 'clash']);
const saveJSON = () => JSON.stringify(G, (k, v) => (TRANSIENT_SAVE_KEYS.has(k) ? undefined : v));
function saveGame() { try { localStorage.setItem(SAVE_KEY, saveJSON()); return true; } catch (e) { return false; } }
function isCurrentSave(s) { return !!s && s.saveVersion === META.saveVersion && s.version === META.saveVersion; }
function readSave() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { s = null; }
  if (!s) return null;
  if (!isCurrentSave(s)) {
    SAVE_NOTICE.legacyReset = true;
    SAVE_NOTICE.oldVersion = s.saveVersion || s.version || 1;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ไม่มี storage */ }
    return null;
  }
  return s.over ? null : s;
}
// หน้าจอเรียกครั้งเดียวเพื่อแจ้ง "เซฟเก่าถูกรีเซ็ต" (คืน true ครั้งแรกหลังพบเซฟเก่า)
function consumeLegacySaveNotice() { const v = SAVE_NOTICE.legacyReset; SAVE_NOTICE.legacyReset = false; return v; }
// เซฟ v2 รุ่นก่อนหน้าในซีรีส์เดียวกัน: เติมฟิลด์ที่อาจขาด
function migrateSave(s) {
  Object.values(s.regions).forEach(r => {
    Object.entries(REGION_TACTIC_DEFAULTS).forEach(([k, v]) => { if (r[k] === undefined) r[k] = v && typeof v === 'object' ? { ...v } : v; });
    if (!r.units) r.units = {};
  });
  const d = tacticStateDefaults();
  Object.keys(d).forEach(k => { if (s[k] === undefined) s[k] = d[k]; });
  if (!s.allianceSince) s.allianceSince = {};
  if (!s.heroes) s.heroes = {};
  Object.values(s.heroes).forEach(h => {
    const pal = FACTION[h.faction].palette;
    if (!h.colors) h.colors = { primary: pal.primary, secondary: pal.secondary, trim: pal.trim };
    if (h.isLeader === undefined) h.isLeader = h.kind === 'starter';
    if (h.kills === undefined) h.kills = 0;
    if (!h.defId) h.defId = h.id;
    // ชื่อที่แสดงตามข้อมูลปัจจุบัน (เช่น v2.2 รีแบรนด์) — id ไม่เปลี่ยน · ผู้สืบทอดใช้ชื่อที่สุ่มไว้ตอนแต่งตั้ง
    if (h.kind !== 'successor' && HERO_DEF[h.id]) h.nameTh = HERO_DEF[h.id].nameTh;
  });
  Object.values(s.factions).forEach(f => {
    const lead = Object.values(s.heroes).find(h => h.faction === f.id && h.isLeader && h.status !== 'slain');
    if (lead) f.leaderName = lead.nameTh;
  });
  if (!s.advStats) s.advStats = { decrees: 0, advisorsKilled: 0, isolatedSeasons: 0, rituals: 0, doctrines: 0 };
  Object.values(s.factions).forEach(f => {
    Object.entries(advFactionDefaults(f.id)).forEach(([k, v]) => { if (f[k] === undefined) f[k] = v; });
    Object.entries(v2FactionDefaults()).forEach(([k, v]) => { if (f[k] === undefined) f[k] = v; });
    if (f.buffs.warcry === undefined) f.buffs.warcry = 0;
    if (!Array.isArray(f.doctrines) || (f.doctrine && !f.doctrines.length)) f.doctrines = f.doctrine ? [f.doctrine] : [];
  });
  attachAllRegions(s);
  return s;
}
function loadGame() { const s = readSave(); if (s) { G = migrateSave(s); delete G.tutorial; delete G.lesson; updateSupplyLines(); } return !!s; }
