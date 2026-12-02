// ทดสอบกติกาเฉพาะจุดของ v2.0 (เฟส 1: ข้อมูล 5 เผ่า · ยูนิต 18 ชนิด · สายพัฒนา/พิธีกรรม · สูตรรบ · เซฟ v2)
// ใช้: node tools/test-rules.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
// ค่าที่มาจาก vm อยู่คนละ realm กับ Node: เทียบผ่าน JSON แทนการเทียบ prototype
const same = (a, b, msg) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), msg);
const root = path.join(__dirname, '..');
const src = ['js/data.js', 'js/engine.js', 'js/heroArt.js', 'js/ai.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n');
const cutsceneSrc = fs.readFileSync(path.join(root, 'js/cutscene.js'), 'utf8');

function memStorage(init = {}) {
  const m = { ...init };
  return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, dump: m };
}
function fresh(player = 'human', difficulty = 'normal', opts = {}, storage = memStorage()) {
  const ctx = { console, Math, JSON, Object, Array, Set, localStorage: storage };
  vm.createContext(ctx);
  vm.runInContext(src + `
    ;this.api = { newGame, endSeason, Cmd, resolveAttack, incomeOf, phaseEconomy, phaseUnrest, phaseThroneAndAdvance, phaseStartSeason,
      checkGameOver, score, Rng, DATA, F, R, REGION, rel, isAllied, alliesOf, battlePreview, aiTakeTurn, getIntelLevel, getVisibleRegionInfo,
      attackMult, troopsOf, regionsOf, citiesOf, mod, unitAvailable, recruitCost, takeProportional, lossPlan, frontlineWeight, counterModifier,
      wallPierceOf, synergyOf, armyStrength, unitBonus, heroesAt, heroesOf, spawnHero, maxAlliancesOf, saveGame, readSave, loadGame,
      consumeLegacySaveNotice, desertRegion, resolveEvent, unitSum, heroSlay, autoEquip, heroCombatBonus, raceHas, migrateSave, freeStrikeReady, chokepointBlock, isConcealed, attackTargets, updateSupplyLines, aiChooseDoctrine, aiPickUnit, suggestArmy, aiCampaign, aiRunawayLeader, gearCraftCost, takeTurnClashes, dominantTagOf, GEAR, HERO_RULES, HeroArt, CITY_IDS, REGION_IDS, MAIN_IDS, THRONE_ID, UNIT, DOCTRINE, SAVE_KEY,
      get G() { return G; } };`, ctx);
  ctx.api.newGame(player, difficulty, opts);
  ctx.api.ctx = ctx;
  return ctx.api;
}
const fixed = (A, v = 0.5) => { A.Rng.random = () => v; };
// ตั้งสายพัฒนาตรง ๆ (ข้ามราคา) — state จริงอยู่ที่ doctrines[] · doctrine = รากขั้น 1
const setDoctrine = (A, id, d) => { A.F(id).doctrine = d; A.F(id).doctrines = [d]; };
let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); } catch (e) { console.log('  ✗ ' + name + '\n    ' + (e.stack || e.message).split('\n').slice(0, 3).join('\n    ')); process.exitCode = 1; }
}

console.log('ข้อมูลและค่าเริ่มต้น');
test('5 เผ่า · 18 ยูนิต · 21 โหนด (เมือง 15) · 15 สายพัฒนา', () => {
  const A = fresh();
  same(A.MAIN_IDS, ['human', 'orc', 'undead', 'dwarf', 'elf']);
  assert.strictEqual(Object.keys(A.UNIT).length, 18);
  assert.strictEqual(A.REGION_IDS.length, 21);
  assert.strictEqual(A.CITY_IDS.length, 15);
  assert.strictEqual(Object.keys(A.DOCTRINE).length, 15);
  A.DATA.factions.forEach(f => f.doctrines.forEach(d => { same(d.nextTierIds, []); assert.strictEqual(d.tier, 1); }));
});
test('เส้นทางบนแผนที่สมมาตรทุกคู่', () => {
  const A = fresh();
  A.REGION_IDS.forEach(a => A.REGION[a].neighbors.forEach(b => assert.ok(A.REGION[b].neighbors.includes(a), `${a}-${b}`)));
});
test('ทรัพยากรเริ่มต้น 120/120/15 และ AP 3 · saveVersion 2', () => {
  const A = fresh();
  same([A.F('human').gold, A.F('human').food, A.F('human').influence, A.G.ap, A.G.saveVersion, A.G.version], [120, 120, 15, 3, 2, 2]);
});
test('ความสัมพันธ์เริ่มต้นตาม diplomacyBase', () => {
  const A = fresh();
  assert.strictEqual(A.rel('human', 'undead'), -35);
  assert.strictEqual(A.rel('orc', 'undead'), -25);
  assert.strictEqual(A.rel('human', 'dwarf'), 0);
  assert.strictEqual(A.rel('dwarf', 'elf'), -15);
});
test('region.units ตาม initialUnits · troopsOf(region/เผ่า) · ค่ายว่างเริ่มที่ 0', () => {
  const A = fresh();
  same({ ...A.R('C00').units }, { vanguard: 220, ranged: 120, human_iron_knight: 60 });
  assert.strictEqual(A.troopsOf(A.R('H_CAP')), 280);
  assert.strictEqual(A.R('H_CAP').troops, 280);
  assert.strictEqual(A.troopsOf('human'), 460);
  assert.strictEqual(A.R('OUT_01').troops, 0);
  assert.strictEqual(A.R('C00').owner, 'neutral_royal');
  assert.strictEqual(A.R('N01').owner, 'neutral_lord');
});
test('region.troops ไม่ถูกบันทึกลงเซฟ (เก็บแค่ units)', () => {
  const A = fresh();
  const s = JSON.parse(JSON.stringify(A.G));
  assert.strictEqual(s.regions.H_CAP.troops, undefined);
  same(s.regions.H_CAP.units, { vanguard: 160, raider: 60, ranged: 60 });
});
test('เขียน region.troops: เพิ่ม = ทหารราบแนวหน้า · ลด = ทุกชนิดตามสัดส่วน', () => {
  const A = fresh();
  const r = A.R('H_CAP');
  r.troops = 300;
  assert.strictEqual(r.units.vanguard, 180);
  r.troops = 150;
  assert.strictEqual(r.troops, 150);
  same({ ...r.units }, { vanguard: 90, raider: 30, ranged: 30 });
});
test('ผู้นำเริ่มต้น 1 ตัวต่อเผ่า ประจำเมืองหลวง', () => {
  const A = fresh();
  assert.strictEqual(Object.keys(A.G.heroes).length, 5);
  assert.strictEqual(A.G.heroes.human_starter_heir.location, 'H_CAP');
  assert.strictEqual(A.G.heroes.undead_starter_fallen_lord.status, 'active');
  assert.strictEqual(A.G.ironman, false);
  assert.strictEqual(fresh('elf', 'normal', { ironman: true }).G.ironman, true);
});

console.log('เซฟ v2');
test('เซฟเก่า v1 (saveVersion 1) → รีเซ็ตอัตโนมัติและแจ้งครั้งเดียว', () => {
  const st = memStorage({ 'dusk-of-crowns-save': JSON.stringify({ saveVersion: 1, turn: 9, player: 'asawar', over: false }) });
  const A = fresh('human', 'normal', {}, st);
  assert.strictEqual(A.readSave(), null);
  assert.strictEqual(st.getItem(A.SAVE_KEY), null);
  assert.strictEqual(A.consumeLegacySaveNotice(), true);
  assert.strictEqual(A.consumeLegacySaveNotice(), false);
});
test('บันทึกแล้วโหลด v2: units และตัวอ่าน troops กลับมาครบ', () => {
  const st = memStorage();
  const A = fresh('dwarf', 'normal', {}, st);
  A.R('D_CAP').units.raider = 77;
  assert.ok(A.saveGame());
  const B = fresh('human', 'normal', {}, st);
  assert.ok(B.loadGame());
  assert.strictEqual(B.G.player, 'dwarf');
  assert.strictEqual(B.R('D_CAP').units.raider, 77);
  assert.strictEqual(B.R('D_CAP').troops, 160 + 77 + 60);
});

console.log('เกณฑ์ทหารและยูนิต');
test('ราคาเกณฑ์ตามเผ่า (ผู้ดูแลพระคลังลด 10%) และจำนวนตาม recruitCountMult', () => {
  const A = fresh();
  same(A.recruitCost('human', 'vanguard'), { unit: 'vanguard', gold: 36, food: 15, count: 80 });
  assert.strictEqual(A.recruitCost('undead', 'vanguard').gold, Math.round(40 * 1.25 * 0.9));
  assert.strictEqual(A.recruitCost('dwarf', 'vanguard').count, Math.round(80 * A.DATA.factions.find(f => f.id === 'dwarf').traits.recruitCountMult));
  assert.strictEqual(A.recruitCost('elf', 'raider').count, 45);
  assert.strictEqual(A.recruitCost('elf', 'raider').gold, Math.round(45 * 1.15 * 0.9));
});
test('เกณฑ์ทหาร: จ่ายทอง/เสบียง ได้ยูนิตเข้าเมือง unrest +10', () => {
  const A = fresh();
  const r = A.Cmd.recruit('human', 'H_CAP', 'ranged');
  assert.ok(r.ok);
  same([A.F('human').gold, A.F('human').food, A.R('H_CAP').units.ranged, A.R('H_CAP').unrest, A.G.ap], [120 - 41, 105, 120, 10, 2]);
});
test('ยูนิตประจำสายต้องปลดล็อกสายก่อน · ยูนิตเผ่าอื่นเกณฑ์ไม่ได้ · ค่ายเกณฑ์ไม่ได้', () => {
  const A = fresh();
  assert.ok(A.Cmd.checkRecruit('human', 'H_CAP', 'human_iron_knight'));
  A.F('human').influence = 40;
  A.Cmd.unlockDoctrine('human', 'human_iron');
  assert.strictEqual(A.Cmd.checkRecruit('human', 'H_CAP', 'human_iron_knight'), null);
  assert.ok(A.Cmd.checkRecruit('human', 'H_CAP', 'human_musketeer'));
  assert.ok(A.Cmd.checkRecruit('human', 'H_CAP', 'orc_ironjaw_brute'));
  A.R('OUT_01').owner = 'human'; A.R('OUT_01').troops = 10;
  assert.ok(A.Cmd.checkRecruit('human', 'OUT_01', 'vanguard'));
});

console.log('สายพัฒนาและพิธีกรรม');
test('ปลดล็อกสาย: 25 อิทธิพล 0 AP ได้ Hero ประจำสาย · เลือกได้ 1 สายต่อเกม', () => {
  const A = fresh('orc');
  assert.ok(A.Cmd.checkDoctrine('orc', 'orc_raiders'));           // อิทธิพล 15 ไม่พอ
  A.F('orc').influence = 60;
  const res = A.Cmd.unlockDoctrine('orc', 'orc_raiders');
  assert.ok(res.ok);
  same([A.F('orc').influence, A.G.ap, A.F('orc').doctrine], [35, 3, 'orc_raiders']);
  assert.strictEqual(A.G.heroes.orc_hero_raider.location, 'O_CAP');
  assert.ok(A.Cmd.checkDoctrine('orc', 'orc_ironjaw'));
  assert.ok(A.Cmd.checkDoctrine('orc', 'human_iron'));
});
test('Hero ไม่ซ้ำ: สร้างตัวเดิมซ้ำไม่ได้ · ช่อง Hero ต่อโหนดสูงสุด 2', () => {
  const A = fresh();
  assert.strictEqual(A.spawnHero('human', 'human_starter_heir', 'H_SUB'), null);
  A.F('human').influence = 30;
  A.Cmd.unlockDoctrine('human', 'human_iron');
  assert.strictEqual(A.heroesAt('H_CAP', 'human').length, 2);
  assert.strictEqual(A.heroesOf('human').length, 2);
});
test('modifier: set ทับค่าพื้นฐาน · add บวกสะสม', () => {
  const A = fresh();
  assert.strictEqual(A.mod('human', 'capture.unrest', 40), 40);
  setDoctrine(A, 'human', 'human_iron');
  assert.strictEqual(A.mod('human', 'capture.unrest', 40), 25);
  assert.strictEqual(A.mod('human', 'tactic.hold'), 0.15);
  assert.strictEqual(A.mod('human', 'tactic.siege'), 0);
});
test('พิธีชำระล้าง: อิทธิพล 20 · unrest −25 · ป้องกัน +20% 2 ฤดู · คูลดาวน์ 3 ฤดู', () => {
  const A = fresh();
  A.F('human').influence = 100;
  assert.ok(A.Cmd.checkRitual('human', 'H_CAP'));                 // ยังไม่มีสาย
  A.Cmd.unlockDoctrine('human', 'human_faith_arcana');
  A.R('H_SUB').unrest = 40;
  assert.ok(A.Cmd.checkRitual('human', 'N01'));                   // ต้องเป็นเมืองตัวเอง
  const res = A.Cmd.ritual('human', 'H_SUB');
  assert.ok(res.ok);
  same([A.F('human').influence, A.R('H_SUB').unrest, A.R('H_SUB').defBuff.amount, A.F('human').ritualCooldown, A.G.ap], [55, 15, 0.2, 3, 2]);
  const before = A.R('H_SUB').defBuff ? 1 : 0;
  A.phaseStartSeason();
  assert.strictEqual(A.F('human').ritualCooldown, 2);
  assert.ok(before && A.R('H_SUB').defBuff && A.R('H_SUB').defBuff.turns === 1);
  A.phaseStartSeason();
  assert.strictEqual(A.R('H_SUB').defBuff, null);
});
test('คำสาปกาฬโรค: ใส่เมืองศัตรูที่มองเห็น · เสบียงเจ้าของ −35 · unrest +20', () => {
  const A = fresh('undead');
  A.F('undead').influence = 100;
  A.Cmd.unlockDoctrine('undead', 'undead_necromancy');
  assert.ok(A.Cmd.checkRitual('undead', 'U_SUB'));                // เมืองตัวเองไม่ได้
  assert.ok(A.Cmd.checkRitual('undead', 'H_CAP'));                // อยู่ในหมอก
  A.R('N03').owner = 'orc';
  const res = A.Cmd.ritual('undead', 'N03');
  assert.ok(res.ok, res.error);
  same([A.F('orc').food, A.R('N03').unrest], [85, 20]);
});
test('พายุพฤกษา: ทหารเป้าหมาย −15% และป้องกัน −20% 1 ฤดู', () => {
  const A = fresh('elf');
  A.F('elf').influence = 100;
  A.Cmd.unlockDoctrine('elf', 'elf_high_arcana');
  const t0 = A.R('N04').troops;
  assert.ok(A.Cmd.ritual('elf', 'N04').ok);
  assert.strictEqual(A.R('N04').troops, t0 - Math.floor(t0 * 0.15));
  assert.strictEqual(A.R('N04').defBuff.amount, -0.2);
});

console.log('สูตรการรบ');
test('แบ่งกองตามสัดส่วนได้ยอดตรง', () => {
  const A = fresh();
  const p = A.takeProportional({ vanguard: 160, raider: 60, ranged: 60 }, 100);
  assert.strictEqual(A.unitSum(p), 100);
  assert.ok(p.vanguard >= 56 && p.vanguard <= 58);
});
test('กระจายยอดตาย: แนวหน้า (น้ำหนัก 1.5) รับแทนแนวหลัง (0.5)', () => {
  const A = fresh();
  const p = A.lossPlan({ vanguard: 100, ranged: 100 }, 100, A.frontlineWeight);
  same(p, { vanguard: 75, ranged: 25 });
  same(A.lossPlan({ vanguard: 10, ranged: 100 }, 50, A.frontlineWeight), { vanguard: 10, ranged: 40 });
});
test('Tactic Synergy +15% ตามแท็ก', () => {
  const A = fresh();
  assert.strictEqual(A.synergyOf('vanguard', 'assault'), 0.15);
  assert.strictEqual(A.synergyOf('ranged', 'siege'), 0.15);
  assert.strictEqual(A.synergyOf('orc_wolf_raider', 'flank'), 0.15);
  assert.strictEqual(A.synergyOf('vanguard', 'flank'), 0);
  assert.strictEqual(A.synergyOf('human_musketeer', 'siege'), 0.15);
});
test('Counter Modifier จำกัดใน [−20%, +25%]', () => {
  const A = fresh();
  assert.strictEqual(A.counterModifier({ raider: 100 }, { ranged: 100 }), 0.25);
  assert.strictEqual(A.counterModifier({ ranged: 100 }, { raider: 100 }), -0.2);
  assert.strictEqual(A.counterModifier({ vanguard: 50, raider: 50 }, { vanguard: 50, raider: 50 }), 0);
  const half = A.counterModifier({ human_musketeer: 50, vanguard: 50 }, { human_iron_knight: 100 });
  assert.ok(Math.abs(half - 0.225) < 1e-9);
});
test('Wall Pierce: ค่าเฉลี่ยถ่วงน้ำหนัก (เวท/ดินปืน 50%) + magicPenetration', () => {
  const A = fresh();
  assert.strictEqual(A.wallPierceOf('human', { human_battle_mage: 100 }), 0.5);
  assert.strictEqual(A.wallPierceOf('human', { human_musketeer: 50, vanguard: 50 }), 0.25);
  setDoctrine(A, 'orc', 'orc_blood_shaman');
  assert.strictEqual(A.wallPierceOf('orc', { orc_blood_shaman: 100 }), 0.75);
});
test('คนแคระต้านเวท 20% (สายหมอผีเจาะคืนได้ 25%)', () => {
  const A = fresh();
  assert.ok(Math.abs(A.unitBonus('human', 'human_battle_mage', 'dwarf') + 0.2) < 1e-9);
  setDoctrine(A, 'orc', 'orc_blood_shaman');
  assert.ok(Math.abs(A.unitBonus('orc', 'orc_blood_shaman', 'dwarf') + 0.15) < 1e-9);
});
test('ยึดเมือง: ทหารที่รอดย้ายเข้าเมือง · ต้นทางเหลืออย่างน้อย 1 · unrest 40 (สายเหล็กกล้า 25)', () => {
  const A = fresh(); fixed(A);
  A.R('N01').units = { vanguard: 10 };
  const rep = A.Cmd.attack('human', 'H_CAP', 'N01', 279, 'assault').report;
  assert.ok(rep.captured);
  assert.strictEqual(A.R('H_CAP').troops, 1);
  assert.strictEqual(A.R('N01').troops, 279 - rep.atkLoss);
  assert.strictEqual(A.R('N01').unrest, 40);
  const B = fresh(); fixed(B);
  setDoctrine(B, 'human', 'human_iron');
  B.R('N01').units = { vanguard: 10 };
  B.Cmd.attack('human', 'H_CAP', 'N01', 200, 'assault');
  assert.strictEqual(B.R('N01').unrest, 25);
});
test('บุกด้วยกองระบุชนิด { ชนิด: จำนวน }', () => {
  const A = fresh(); fixed(A);
  A.R('OUT_01').units = {};
  const rep = A.Cmd.attack('human', 'H_CAP', 'OUT_01', { raider: 60, ranged: 10 }, 'flank').report;
  assert.ok(rep.captured);
  same({ ...A.R('OUT_01').units }, { raider: 60, ranged: 10 });
  same({ ...A.R('H_CAP').units }, { vanguard: 160, ranged: 50 });
});
test('ปลุกศพ: คนตายได้ทหารราบ = ผู้ตายรวม × (15% + Hero 10%)', () => {
  const A = fresh('undead'); fixed(A);
  A.R('N03').units = { vanguard: 200 };
  const rep = A.Cmd.attack('undead', 'U_CAP', 'N03', 150, 'assault', { heroes: ['undead_starter_fallen_lord'] }).report;
  const dead = rep.atkLoss + rep.defLoss;
  assert.ok(dead > 0);
  assert.strictEqual(rep.raised, Math.floor(dead * 0.25));
});
test('พยากรณ์ศึกใช้สัดส่วนยูนิตของเมืองต้นทาง', () => {
  const A = fresh();
  const p = A.battlePreview('human', 'N01', 200, 'assault', 'hold', 'H_CAP');
  assert.ok(p.atk > 0 && p.def > 0 && Number.isFinite(p.ratio));
  assert.strictEqual(typeof p.counter, 'number');
});

console.log('ลักษณะเผ่า');
test('คนตาย: ไม่มีค่าเสบียงทหาร · ไม่หนีทัพตอนอดอยาก · ค่าบำรุงทอง ×1.5', () => {
  const A = fresh('undead');
  const inc = A.incomeOf('undead');
  assert.strictEqual(inc.upFood, 0);
  // ทหารเริ่มต้น: ราบ 290 · จู่โจม 90 · ยิง 80
  assert.strictEqual(inc.upGold, Math.round((290 * 0.05 + 90 * 0.07 + 80 * 0.06) * 1.5));
  A.F('undead').food = -50;
  const t = A.troopsOf('undead');
  A.phaseEconomy();
  assert.strictEqual(A.troopsOf('undead'), t);
});
test('ออร์ค: ชนะศึกแล้วบุก +10% ฤดูถัดไป · ไม่ออกรบเลยทหารแยกฝูง 5%', () => {
  const A = fresh('orc'); fixed(A);
  const base = A.attackMult('orc', false);
  A.R('OUT_04').units = {};
  A.Cmd.attack('orc', 'O_CAP', 'OUT_04', 50, 'assault');
  A.phaseStartSeason();
  assert.ok(Math.abs(A.attackMult('orc', false) - base - 0.1) < 1e-9);
  const B = fresh('orc');
  const t = B.R('O_SUB').troops;
  B.phaseEconomy();
  assert.strictEqual(B.R('O_SUB').troops, t - Math.floor(t * 0.05));
});
test('Hero ประจำเมืองลดยอดหนีทัพ 50% (ลอร์ดมนุษย์ moraleAnchor ลดอีกครึ่ง)', () => {
  const A = fresh();
  A.R('H_SUB').units = { vanguard: 200 };
  assert.strictEqual(A.desertRegion(A.R('H_SUB'), 0.2), 40);
  A.R('H_CAP').units = { vanguard: 200 };
  assert.strictEqual(A.desertRegion(A.R('H_CAP'), 0.2), 10);
});
test('จำนวนพันธมิตรสูงสุด: มนุษย์ 3 · คนตาย 1', () => {
  const A = fresh();
  assert.strictEqual(A.maxAlliancesOf('human'), 3);
  assert.strictEqual(A.maxAlliancesOf('undead'), 1);
});
test('เอลฟ์มองไกล 2 ก้าว · มนุษย์ 1 ก้าว', () => {
  const A = fresh('elf');
  assert.strictEqual(A.getIntelLevel('elf', 'N04'), 1);   // ติดกับ E_SUB
  assert.strictEqual(A.getIntelLevel('elf', 'OUT_01'), 1); // 2 ก้าวผ่าน LM_02
  assert.strictEqual(A.getIntelLevel('human', 'N02'), 0);  // 2 ก้าวผ่าน N01
  assert.strictEqual(A.getIntelLevel('human', 'N01'), 1);
});
test('ดัสก์ฮาร์เบอร์: ทองคงที่ +15 ต่อฤดูให้ผู้ครอง', () => {
  const A = fresh();
  const g0 = A.incomeOf('human').grossGold;
  A.R('LM_02').owner = 'human'; A.R('LM_02').units = { vanguard: 1 };
  const g1 = A.incomeOf('human').grossGold;
  // ฐานทอง 15 × ผู้ดูแลพระคลัง 1.15 + ทองคงที่ 15
  const want = 15 * 1.15 + 15;
  assert.ok(Math.abs((g1 - g0) - want) <= 1, `${g1 - g0} vs ${want}`); // ปัดเศษรายได้รวมได้ ±1
});
test('ทหารรับจ้าง (ทุกเผ่า): กองผสม 100 นาย สัญญา 3 ฤดูแล้วออกไป', () => {
  const A = fresh('dwarf');
  A.F('dwarf').gold = 300;
  assert.ok(A.Cmd.hireMercs('dwarf', 'D_SUB').ok);
  same({ ...A.R('D_SUB').units }, { vanguard: 140, raider: 60, ranged: 70 });
  A.phaseStartSeason(); A.phaseStartSeason(); A.phaseStartSeason();
  same({ ...A.R('D_SUB').units }, { vanguard: 100, raider: 30, ranged: 40 });
});

console.log('Hero ในสนามรบ');
test('เมืองแตก: Hero ถอยไปพักฟื้น 3 ฤดู · Hero ที่พักฟื้นอยู่แล้วตายถาวร', () => {
  const A = fresh('orc'); fixed(A, 0.99);
  const h = A.G.heroes.human_starter_heir;
  A.R('H_CAP').units = { vanguard: 2 };
  A.R('N01').owner = 'orc'; A.R('N01').units = { vanguard: 600 };
  A.Cmd.attack('orc', 'N01', 'H_CAP', 590, 'assault');
  assert.strictEqual(A.R('H_CAP').owner, 'orc');
  same([h.status, h.location, h.recoverTurns], ['injured', 'H_SUB', 3]);
  A.R('H_SUB').units = { vanguard: 2 };
  A.R('OUT_01').owner = 'orc'; A.R('OUT_01').units = { vanguard: 600 };
  A.Cmd.attack('orc', 'OUT_01', 'H_SUB', 590, 'assault');
  assert.strictEqual(h.status, 'slain');
});
test('Hero พักฟื้นครบแล้วกลับมาประจำการ', () => {
  const A = fresh();
  const h = A.G.heroes.human_starter_heir;
  h.status = 'injured'; h.recoverTurns = 1;
  A.phaseStartSeason();
  assert.strictEqual(h.status, 'active');
});


console.log('Hero: นำทัพ บาดเจ็บ ตายถาวร ถ้วยรางวัล');
const H = 'dwarf_starter_high_king';
test('ชุดเกราะ 85 ชิ้น +2%–3% และทุกชิ้นวาดเป็น SVG ได้', () => {
  const A = fresh();
  const ids = Object.keys(A.GEAR);
  assert.strictEqual(ids.length, 85);
  ids.forEach(gid => {
    const g = A.GEAR[gid];
    assert.ok(g.bonus.value >= 0.02 && g.bonus.value <= 0.03, gid);
    assert.ok(A.HeroArt.ARTS[g.slot].includes(g.art), `${gid} → ${g.art}`);
    const svg = A.HeroArt.renderGearIcon(gid, { primary: '#111111', secondary: '#222222', trim: '#333333' }, 'standard');
    assert.ok(svg.includes('layer-back') && !/undefined|NaN/.test(svg), gid);
  });
  A.DATA.factions.forEach(f => {
    const svg = A.HeroArt.render(A.G.heroes[f.starterHero.id]);
    ['layer-back', 'layer-body', 'layer-armor', 'layer-head', 'layer-hands', '--hero-primary', '--hero-secondary', '--hero-trim'].forEach(k => assert.ok(svg.includes(k), `${f.id} ${k}`));
    assert.ok(svg.indexOf('layer-back') < svg.indexOf('layer-body') && svg.indexOf('layer-body') < svg.indexOf('layer-armor')
      && svg.indexOf('layer-armor') < svg.indexOf('layer-head') && svg.indexOf('layer-head') < svg.indexOf('layer-hands'));
    assert.ok(!/undefined|NaN/.test(svg), f.id);
  });
});
test('ชุดที่สวมนับเข้าโบนัสในศึก และรวมไม่เกิน +25%', () => {
  const A = fresh('dwarf');
  const h = A.G.heroes[H];
  assert.ok(Math.abs(A.heroCombatBonus([h], 'defense', 'hold', {}) - (0.10 + 0.02 * 3)) < 1e-9); // หมวก เกราะ โล่ = รับ
  h.skills.push({ stat: 'hero.armyDefMult', value: 0.5 });
  assert.strictEqual(A.heroCombatBonus([h], 'defense', 'hold', {}), 0.25);
});
test('ไม่เลือกนำทัพ = Hero อยู่ที่เดิมและไม่ให้โบนัส', () => {
  const A = fresh('dwarf'); fixed(A);
  A.R('N02').units = { vanguard: 5 };
  const rep = A.Cmd.attack('dwarf', 'D_CAP', 'N02', 100, 'assault').report;
  assert.ok(rep.captured);
  same(rep.heroes, []);
  assert.strictEqual(A.G.heroes[H].location, 'D_CAP');
});
test('นำทัพยึดเมืองได้ → Hero เข้าประจำเมืองใหม่', () => {
  const A = fresh('dwarf'); fixed(A);
  A.R('N02').units = { vanguard: 5 };
  const rep = A.Cmd.attack('dwarf', 'D_CAP', 'N02', 100, 'assault', { heroes: [H] }).report;
  assert.strictEqual(A.G.heroes[H].location, 'N02');
  assert.strictEqual(rep.heroFates[0].fate, 'advance');
  assert.ok(A.Cmd.attack('dwarf', 'D_SUB', 'N01', 10, 'assault', { heroes: [H] }).error); // Hero ไม่ได้อยู่เมืองต้นทาง
});
test('แพ้ศึกทั่วไป → บาดเจ็บพักฟื้น 3 ฤดูที่เมืองหลวง', () => {
  const A = fresh('dwarf'); fixed(A, 0.5);
  A.R('D_SUB').units = { vanguard: 300 };
  A.G.heroes[H].location = 'D_SUB';
  A.R('N01').units = { vanguard: 400 }; A.R('N01').wall = 3;
  const rep = A.Cmd.attack('dwarf', 'D_SUB', 'N01', 200, 'flank', { heroes: [H] }).report;
  assert.ok(!rep.win && rep.atkLossRatio <= 0.85, `${rep.atkLossRatio}`);
  const h = A.G.heroes[H];
  same([h.status, h.recoverTurns, h.location], ['injured', 3, 'D_CAP']);
  assert.ok(A.F('dwarf').leaderDeadTurns >= 3); // ประมุขนอนเจ็บ
});
test('ล้างบาง: แพ้โดยทัพตายเกิน 85% → ตายถาวร · ถ้วยรางวัล 1 ชิ้นไปผู้สังหาร · ที่เหลือกลับคลังเรา', () => {
  const A = fresh('dwarf'); fixed(A, 0.01); // ทัพที่หนีกลับได้น้อยสุด → เสียเกิน 85%
  A.R('N02').owner = 'undead'; A.R('N02').units = { vanguard: 900 }; A.R('N02').wall = 3;
  const rep = A.Cmd.attack('dwarf', 'D_CAP', 'N02', 100, 'assault', { heroes: [H] }).report;
  const h = A.G.heroes[H];
  assert.ok(rep.atkLossRatio > 0.85, `${rep.atkLossRatio}`);
  assert.strictEqual(h.status, 'slain');
  same(Object.keys(h.gear), []);
  assert.strictEqual(A.F('undead').armory.length + Object.values(A.heroesOf('undead').reduce((o, x) => Object.assign(o, x.gear), {})).filter(g => A.GEAR[g].faction === 'dwarf').length, 1);
  assert.strictEqual(A.F('dwarf').armory.length, 4);
  assert.strictEqual(A.F('dwarf').leadersLost, 1);
});
test('ไร้ทางหนี: เมืองถูกตัดขาดทุกด้านแตก → Hero ตายถาวร ผู้ยึดได้ถ้วยรางวัล', () => {
  const A = fresh('orc'); fixed(A, 0.5);
  A.R('E_SUB').owner = 'orc'; A.R('LM_02').owner = 'orc';
  A.R('E_CAP').units = { vanguard: 2 };
  A.R('LM_02').units = { vanguard: 500 };
  A.Cmd.attack('orc', 'LM_02', 'E_CAP', 400, 'assault');
  const h = A.G.heroes.elf_starter_warden;
  assert.strictEqual(h.status, 'slain');
  assert.strictEqual(h.killedBy, 'orc');
  assert.strictEqual(A.F('orc').armory.length, 1);       // ผู้เล่นได้ถ้วยรางวัลเข้าคลัง (ไม่สวมอัตโนมัติ)
  assert.strictEqual(A.GEAR[A.F('orc').armory[0]].faction, 'elf');
});
test('ย้าย Hero เดี่ยว 1 AP เฉพาะโหนดเราที่ติดกัน · โหนดละไม่เกิน 2', () => {
  const A = fresh('dwarf');
  assert.ok(A.Cmd.checkMoveHero('dwarf', H, 'N02'));            // ไม่ใช่ของเรา
  assert.ok(A.Cmd.moveHero('dwarf', H, 'D_SUB').ok);
  same([A.G.heroes[H].location, A.G.ap], ['D_SUB', 2]);
  A.F('dwarf').influence = 99;
  A.Cmd.unlockDoctrine('dwarf', 'dwarf_slayer');
  A.Cmd.moveHero('dwarf', 'dwarf_hero_slayer', 'D_SUB');
  A.G.heroes.extra = { ...A.G.heroes[H], id: 'extra', location: 'D_CAP', isLeader: false };
  assert.ok(/ครบ/.test(A.Cmd.checkMoveHero('dwarf', 'extra', 'D_SUB')));
});
test('ย้ายทัพพร้อม Hero (0 AP เพิ่ม) และเช็กช่องปลายทาง', () => {
  const A = fresh('dwarf');
  assert.ok(A.Cmd.move('dwarf', 'D_CAP', 'D_SUB', 50, { heroes: [H] }).ok);
  same([A.G.heroes[H].location, A.G.ap], ['D_SUB', 2]);
});
test('ลอบสังหาร: สำเร็จ = พักฟื้น 4 ฤดู · ซ้ำขณะพักฟื้น = ตายถาวร', () => {
  const A = fresh('human'); fixed(A, 0.01);
  A.F('human').gold = 999;
  const r1 = A.Cmd.espionage('human', 'assassinate', { faction: 'orc' });
  assert.ok(r1.success);
  const h = A.G.heroes.orc_starter_warlord;
  same([h.status, h.recoverTurns, r1.heroFate], ['injured', 4, 'injured']);
  A.F('human').espionageTargetsUsed = []; A.G.ap = 3;
  const r2 = A.Cmd.espionage('human', 'assassinate', { faction: 'orc', hero: h.id });
  same([r2.heroFate, h.status], ['slain', 'slain']);
});
test('แต่งตั้งผู้สืบทอด: 120 ทอง + 25 อิทธิพล · ไม่มีทักษะเดิม · รับตำแหน่งประมุข', () => {
  const A = fresh('human');
  const h = A.G.heroes.human_starter_heir;
  A.heroSlay(h, 'ทดสอบ');
  assert.ok(A.Cmd.checkSuccessor('human', h.id));             // อิทธิพลไม่พอ
  A.F('human').influence = 30;
  const res = A.Cmd.appointSuccessor('human', h.id);
  assert.ok(res.ok, res.error);
  const n = A.G.heroes[res.hero];
  same([A.F('human').gold, A.F('human').influence, n.skills.length, n.isLeader, n.status], [0, 5, 0, true, 'active']);
  assert.strictEqual(A.F('human').leaderName, n.nameTh);
  assert.ok(A.Cmd.checkSuccessor('human', h.id));             // แต่งตั้งซ้ำไม่ได้
});
test('Ironman: ผู้เล่นแต่งตั้งผู้สืบทอดไม่ได้ (AI ยังทำได้)', () => {
  const A = fresh('human', 'normal', { ironman: true });
  A.F('human').gold = A.F('orc').gold = 500; A.F('human').influence = A.F('orc').influence = 50;
  A.heroSlay(A.G.heroes.human_starter_heir, 'ทดสอบ');
  A.heroSlay(A.G.heroes.orc_starter_warlord, 'ทดสอบ');
  assert.ok(/Ironman/.test(A.Cmd.checkSuccessor('human', 'human_starter_heir')));
  assert.strictEqual(A.Cmd.checkSuccessor('orc', 'orc_starter_warlord'), null);
});
test('ตีชุด: ต้องเลือกสายนั้น · คนแคระราคา ×0.7 · ได้ชิ้นละ 1 · Hero ประจำสายถืออาวุธประจำสาย', () => {
  const A = fresh('dwarf');
  A.F('dwarf').gold = 500; A.F('dwarf').influence = 50;
  assert.ok(A.Cmd.checkCraft('dwarf', 'helm_engineer_goggles'));
  A.Cmd.unlockDoctrine('dwarf', 'dwarf_runesmith');
  assert.strictEqual(A.G.heroes.dwarf_hero_runesmith.gear.weapon, 'wpn_heavy_cannon');
  assert.ok(A.Cmd.checkCraft('dwarf', 'wpn_heavy_cannon'));     // มีแล้ว
  assert.strictEqual(A.gearCraftCost('dwarf', 'helm_engineer_goggles'), 42);
  assert.ok(A.Cmd.craftGear('dwarf', 'helm_engineer_goggles').ok);
  assert.strictEqual(A.F('dwarf').gold, 458);
  assert.ok(A.Cmd.checkCraft('dwarf', 'wpn_longsword'));        // ชุดเริ่มต้นตีไม่ได้
});
test('สวม/ถอดชุด: ชิ้นเก่ากลับคลัง · ย้อมสี 3 ช่องตรวจรูปแบบ', () => {
  const A = fresh('dwarf');
  A.F('dwarf').armory.push('helm_great');
  assert.ok(A.Cmd.equipGear('dwarf', H, 'helm_great').ok);
  same(A.F('dwarf').armory, ['helm_iron_cap']);
  assert.ok(A.Cmd.unequipGear('dwarf', H, 'helm').ok);
  same(A.F('dwarf').armory.sort(), ['helm_great', 'helm_iron_cap']);
  assert.ok(A.Cmd.setHeroColors('dwarf', H, { primary: 'red' }).error);
  assert.ok(A.Cmd.setHeroColors('dwarf', H, { trim: '#00ff88' }).ok);
  assert.strictEqual(A.G.heroes[H].colors.trim, '#00FF88');
});
test('เซฟแล้วโหลด: Hero ชุด สี และคลังกลับมาครบ', () => {
  const st = memStorage();
  const A = fresh('elf', 'normal', { ironman: true }, st);
  A.F('elf').armory.push('wpn_greatsword');
  A.Cmd.setHeroColors('elf', 'elf_starter_warden', { primary: '#123456' });
  A.saveGame();
  const B = fresh('human', 'normal', {}, st);
  B.loadGame();
  same([B.G.ironman, B.F('elf').armory, B.G.heroes.elf_starter_warden.colors.primary], [true, ['wpn_greatsword'], '#123456']);
});


console.log('ค่ายและแลนด์มาร์ก (Type B)');
test('ตั้งค่าย: เดินทัพเข้าค่าย 1 AP · ฤดูถัดไปบุกฟรีได้ 1 ครั้ง · ครั้งที่สองใช้ AP', () => {
  const A = fresh(); fixed(A);
  A.R('OUT_01').owner = 'human';
  A.Cmd.move('human', 'H_CAP', 'OUT_01', 150);
  assert.strictEqual(A.G.ap, 2);
  assert.strictEqual(A.freeStrikeReady('human', 'OUT_01'), false); // ฤดูเดียวกันยังไม่พร้อม
  A.phaseStartSeason(); A.G.turn++;
  assert.strictEqual(A.freeStrikeReady('human', 'OUT_01'), true);
  A.R('LM_02').units = { vanguard: 5 };
  const r1 = A.Cmd.attack('human', 'OUT_01', 'LM_02', 40, 'assault');
  assert.ok(r1.report.freeStrike);
  assert.strictEqual(A.G.ap, 3);
  A.R('N01').units = { vanguard: 5 };
  const r2 = A.Cmd.attack('human', 'OUT_01', 'N01', 40, 'assault');
  assert.ok(!r2.report.freeStrike);
  assert.strictEqual(A.G.ap, 2);
});
test('ยึดค่ายว่าง = ตั้งค่ายทันที · ค่ายเกณฑ์ทหารไม่ได้', () => {
  const A = fresh(); fixed(A);
  A.Cmd.attack('human', 'H_CAP', 'OUT_01', 60, 'assault');
  assert.strictEqual(A.R('OUT_01').owner, 'human');
  same(A.R('OUT_01').encamp, { since: 1, usedTurn: 0 });
  assert.ok(A.Cmd.checkRecruit('human', 'OUT_01'));
});
test('Chokepoint: ค่ายที่มีทัพ ≥ 30 ปิดเส้นทางรอบค่ายสำหรับศัตรู ต้องตีค่ายก่อน', () => {
  const A = fresh('dwarf');
  A.R('N01').owner = 'dwarf'; A.R('N01').units = { vanguard: 300 };
  A.R('OUT_01').owner = 'human'; A.R('OUT_01').units = { vanguard: 40 };
  assert.strictEqual(A.chokepointBlock('dwarf', 'N01', 'H_CAP'), 'OUT_01');
  assert.ok(!A.attackTargets('dwarf', 'N01').some(t => t.target === 'H_CAP'));
  assert.ok(/ขวางทาง/.test(A.Cmd.checkAttack('dwarf', 'N01', 'H_CAP')));
  assert.strictEqual(A.Cmd.checkAttack('dwarf', 'N01', 'OUT_01'), null);  // ตีค่ายได้
  A.R('OUT_01').units = { vanguard: 20 };
  assert.strictEqual(A.chokepointBlock('dwarf', 'N01', 'H_CAP'), null);
});
test('ซ่อนทัพ: ค่ายซุ่มตีสวนดูเป็นค่ายเปล่าที่ข่าวชายแดน · สอดแนมแล้วเห็นจริง · บุกเข้าไป = ติดกับดัก', () => {
  const A = fresh('dwarf'); fixed(A);
  A.R('OUT_02').owner = 'human'; A.R('OUT_02').units = { vanguard: 200 }; A.R('OUT_02').defenseStance = 'ambush';
  assert.ok(A.isConcealed(A.R('OUT_02')));
  const v = A.getVisibleRegionInfo('dwarf', 'OUT_02');
  same([v.level, v.troopsText, v.troopsEst, v.concealed], [1, 'ค่ายเปล่า', 0, true]);
  const rep = A.Cmd.attack('dwarf', 'D_SUB', 'OUT_02', 60, 'assault').report;
  assert.ok(rep.ambushTrap && !rep.captured);
  assert.strictEqual(A.getVisibleRegionInfo('dwarf', 'OUT_02').troopsText, String(A.R('OUT_02').troops)); // ศึกเปิดเผยแล้ว
});
test('วงล้อม: ค่ายที่ถูกตัดขาดเสียทหาร 10%/ฤดู · แตกขณะถูกวงล้อม = Hero ตายถาวร', () => {
  const A = fresh('orc'); fixed(A, 0.5);
  // มนุษย์เหลือแค่ค่ายดราก้อนพาสกับเมืองหลวงสำรองที่มิสต์วูด · โหนดรอบค่ายเป็นของออร์คทั้งหมด
  ['H_CAP', 'H_SUB', 'N01', 'LM_02'].forEach(id => { A.R(id).owner = 'orc'; });
  A.R('OUT_01').owner = 'human'; A.R('OUT_01').units = { vanguard: 100 };
  A.R('E_SUB').owner = 'human'; A.R('E_SUB').units = { vanguard: 50 };
  A.F('human').capitalId = 'E_SUB';
  A.updateSupplyLines();
  assert.ok(A.R('OUT_01').isolated);
  A.phaseEconomy();
  assert.strictEqual(A.R('OUT_01').troops, 90);
  const h = A.G.heroes.human_starter_heir;
  h.location = 'OUT_01';
  A.R('N01').units = { vanguard: 600 };
  A.Cmd.attack('orc', 'N01', 'OUT_01', 500, 'assault');
  assert.strictEqual(A.R('OUT_01').owner, 'orc');
  same([h.status, h.slainCause], ['slain', 'ค่ายถูกวงล้อมจนแตก']);
});

console.log('AI (เฟส 3)');
test('AI เลือกสายพัฒนาตามน้ำหนักเมื่ออิทธิพลถึง', () => {
  const A = fresh('human');
  A.F('orc').influence = 40;
  assert.ok(A.aiChooseDoctrine('orc'));
  assert.ok(['orc_ironjaw', 'orc_raiders', 'orc_blood_shaman'].includes(A.F('orc').doctrine));
  assert.strictEqual(A.F('orc').influence, 15);
});
test('AI เกณฑ์ยูนิตที่ชนะทางกองศัตรูที่มองเห็น', () => {
  const A = fresh('human'); fixed(A, 0.5);
  A.F('elf').gold = 999; A.F('elf').food = 999;
  A.R('N04').owner = 'orc'; A.R('N04').units = { raider: 300 };
  A.G.intel.elf = { N04: 3 };
  assert.strictEqual(A.aiPickUnit('elf', A.R('E_SUB')), 'vanguard'); // ราบชนะทางจู่โจม
  A.R('N04').units = { ranged: 300 };
  assert.strictEqual(A.aiPickUnit('elf', A.R('E_SUB')), 'raider');   // จู่โจมชนะทางพลยิง
});
test('AI ใช้ระบบใหม่จริงในเกม: เลือกสาย · ยึดค่าย · เกณฑ์ยูนิตประจำสาย', () => {
  let doctrine = 0, camps = 0, special = 0;
  for (let g = 0; g < 4; g++) {
    const A = fresh('human');
    A.F('human').isPlayer = false;
    for (let i = 0; i < 16 && !A.G.over; i++) { A.G.currentEvent = null; A.G.pendingOffers = []; A.aiTakeTurn('human'); A.endSeason(); }
    A.MAIN_IDS.forEach(id => { if (A.F(id).doctrine) doctrine++; });
    camps += ['OUT_01', 'OUT_02', 'OUT_03', 'OUT_04', 'LM_01', 'LM_02'].filter(id => A.MAIN_IDS.includes(A.R(id).owner)).length;
    Object.values(A.G.regions).forEach(r => Object.keys(r.units).forEach(k => { if (A.UNIT[k].doctrine) special++; }));
  }
  assert.ok(doctrine >= 12, `doctrine ${doctrine}/20`);
  assert.ok(camps >= 8, `camps ${camps}/24`);
  assert.ok(special >= 4, `special unit stacks ${special}`);
});


console.log('จัดทัพอัตโนมัติ (ปุ่มทัพหลัก)');
test('ทัพหลัก: เหลือเฝ้าเมืองครึ่งหนึ่งของศัตรูรอบเมืองที่มองเห็น ส่งที่เหลือ', () => {
  const A = fresh();
  A.R('H_SUB').owner = 'orc'; A.R('H_SUB').units = { vanguard: 200 };
  A.G.intel.human = { H_SUB: 3 };
  const sg = A.suggestArmy('human', 'H_CAP', 'N01');
  same([sg.garrison, sg.n], [100, 180]);
  same(A.suggestArmy('human', 'H_CAP', 'N01', 'move').tactic, null);
});
test('ทัพหลัก: เลือกแผนที่ชนะทางและยึดเมืองได้ (ไม่เลือกล้อมตัดเสบียงที่ไม่ยึดเมือง)', () => {
  const A = fresh();
  A.R('N01').owner = 'orc';
  A.G.intel.human = { N01: 3 };
  A.R('N01').defenseStance = 'ambush';
  assert.strictEqual(A.suggestArmy('human', 'H_CAP', 'N01').tactic, 'flank');
  A.R('N01').defenseStance = 'hold';
  assert.strictEqual(A.suggestArmy('human', 'H_CAP', 'N01').tactic, 'assault');
  A.R('N01').owner = 'neutral_lord';
  assert.strictEqual(A.suggestArmy('human', 'H_CAP', 'N01').tactic, 'assault');
});
test('ทัพหลัก: ผู้บัญชาการนำทัพเฉพาะเมื่อได้เปรียบมาก', () => {
  const A = fresh();
  A.R('N01').units = { vanguard: 20 };
  same(A.suggestArmy('human', 'H_CAP', 'N01').heroes, ['human_starter_heir']);
  A.R('N01').units = { vanguard: 600 };
  same(A.suggestArmy('human', 'H_CAP', 'N01').heroes, []);
});
test('ผู้บัญชาการที่สิ้นชีพเก็บชุดตอนตายไว้ให้คัตซีนวาด', () => {
  const A = fresh();
  const h = A.G.heroes.human_starter_heir, g = { ...h.gear };
  A.heroSlay(h, 'ทดสอบ', 'orc');
  same(h.lastGear, g);
  assert.ok(A.HeroArt.render(h).includes('is-slain'));
});


console.log('รีแฟกเตอร์: สายหลายขั้น · แท็กเผ่า · นิสัย AI จาก JSON');
test('mod() รวมค่าจากทุกสายที่ปลดล็อก (ขั้น 1 + ขั้น 2) · set ของขั้นหลังชนะ', () => {
  const A = fresh();
  // สายขั้น 2 สมมติ ต่อจากสายเหล็กกล้า
  A.DOCTRINE.human_iron_t2 = { id: 'human_iron_t2', faction: 'human', tier: 2, nameTh: 'เหล็กกล้าขั้น 2', unlockCost: { influence: 40, ap: 0 },
    modifiers: [{ stat: 'tactic.hold', op: 'add', value: 0.05 }, { stat: 'capture.unrest', op: 'set', value: 10 }], unlockUnit: 'human_iron_knight', unlockGear: [], nextTierIds: [] };
  A.DOCTRINE.human_iron.nextTierIds = ['human_iron_t2'];
  A.F('human').influence = 200;
  assert.ok(/ขั้นก่อนหน้า/.test(A.Cmd.checkDoctrine('human', 'human_iron_t2')));
  A.Cmd.unlockDoctrine('human', 'human_iron');
  assert.ok(A.Cmd.unlockDoctrine('human', 'human_iron_t2').ok);
  same([A.F('human').doctrine, A.F('human').doctrines, A.F('human').influence], ['human_iron', ['human_iron', 'human_iron_t2'], 135]);
  assert.ok(Math.abs(A.mod('human', 'tactic.hold') - 0.20) < 1e-9);
  assert.strictEqual(A.mod('human', 'capture.unrest', 40), 10);
  assert.ok(A.Cmd.checkDoctrine('human', 'human_blackpowder'));   // ขั้น 1 ยังได้แค่สายเดียว
});
test('เซฟเก่าในซีรีส์ v2 ที่มีแค่ doctrine เดียว → เติม doctrines[] ตอนโหลด', () => {
  const A = fresh();
  const s = JSON.parse(JSON.stringify(A.G));
  s.factions.orc.doctrine = 'orc_raiders'; delete s.factions.orc.doctrines;
  const m = A.migrateSave(s);
  same(m.factions.orc.doctrines, ['orc_raiders']);
});
test('สู้คนตาย (combat.vsUndead) เช็กแท็กเผ่า undead ไม่ใช่ id', () => {
  const A = fresh();
  assert.ok(A.raceHas('undead', 'undead') && !A.raceHas('human', 'undead') && A.raceHas('dwarf', 'living'));
  setDoctrine(A, 'human', 'human_faith_arcana');
  const vsOrc = A.attackMult('human', false, 'orc'), vsUndead = A.attackMult('human', false, 'undead');
  assert.ok(Math.abs(vsUndead - vsOrc - 0.15) < 1e-9);
  A.DATA.factions.find(f => f.id === 'orc').traits.raceTags.push('undead'); // เผ่าไหนติดแท็กก็โดนผลเดียวกัน
  assert.ok(Math.abs(A.attackMult('human', false, 'orc') - vsUndead) < 1e-9);
});
test('ตารางรายเผ่าอยู่ใน JSON ครบทุกเผ่า (ชื่อผู้สืบทอด สีกราฟ ตรา แท็กเผ่า นิสัย AI)', () => {
  const A = fresh();
  A.DATA.factions.forEach(f => {
    assert.ok(f.successorNames.length >= 4 && f.chartStyle.color && f.emblemKey && f.traits.raceTags.length, f.id);
  });
  Object.values(A.DATA.neutralFactions).forEach(n => assert.ok(n.color && n.edge && n.emblemKey, n.id));
  const tp = id => A.DATA.factions.find(f => f.id === id).aiProfile.tactics;
  assert.strictEqual(tp('undead').seasonAttackMult.autumn.siege, 2.5);
  assert.strictEqual(tp('dwarf').noWallStance, 'ambush');
});
test('ไม่มี id เผ่าเขียนตายในตรรกะ engine/ai อีก', () => {
  const src = ['js/engine.js', 'js/ai.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n')
    .split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
  // เปรียบเทียบกับ id เผ่าตรง ๆ (=== 'dwarf' / F('elf') / FACTION.human) · ชื่อแท็กอย่าง raceHas(x, 'undead') ไม่นับ
  const hit = src.match(/(?:[!=]==?\s*['"](?:human|orc|undead|dwarf|elf)['"])|(?:\b(?:F|R)\(['"](?:human|orc|undead|dwarf|elf)['"]\))|(?:FACTION\.(?:human|orc|undead|dwarf|elf)\b)/g);
  assert.ok(!hit, `เจอ ${hit}`);
});


test('แผนยึดเมืองของ AI เปิดเฉพาะระดับโหด (ตั้งใน combatTactics.difficulty)', () => {
  assert.strictEqual(fresh('human', 'normal').aiCampaign('dwarf'), null);
  const H = fresh('human', 'hard');
  const plan = H.aiCampaign('dwarf');
  assert.ok(plan && ['D_CAP', 'D_SUB', 'OUT_02'].includes(plan.stage) && H.REGION[plan.stage].neighbors.includes(plan.target));
});
test('รุมผู้นำ: เผ่าที่มีเมืองนำอันดับ 2 ตั้งแต่ 2 เมือง ถูกนับเป็นผู้นำที่ทิ้งห่าง (ยกเว้นตัวเองและพันธมิตร)', () => {
  const A = fresh();
  assert.strictEqual(A.aiRunawayLeader('human'), null);
  ['N03', 'N04'].forEach(r => { A.R(r).owner = 'orc'; });
  assert.strictEqual(A.aiRunawayLeader('human'), 'orc');
  assert.strictEqual(A.aiRunawayLeader('orc'), null);
  A.G.alliances['human|orc'] = true;
  assert.strictEqual(A.aiRunawayLeader('human'), null);
});

console.log('เงื่อนไขชนะ');
test('พิชิตแผ่นดิน: ครอง 11 จาก 15 เมือง', () => {
  const A = fresh();
  const cities = A.CITY_IDS.filter(id => id !== 'C00').slice(0, 10);
  cities.forEach(id => { A.R(id).owner = 'human'; A.R(id).units = { vanguard: 10 }; });
  assert.strictEqual(A.checkGameOver(), false);
  A.R('C00').owner = 'human';
  assert.ok(A.checkGameOver());
  same([A.G.result.win, A.G.result.reason], [true, 'conquest']);
});
test('ชิงบัลลังก์: ครองนครหลวง 6 ฤดูติดกัน', () => {
  const A = fresh();
  A.R('C00').owner = 'human';
  for (let i = 0; i < 5; i++) { assert.ok(A.phaseThroneAndAdvance()); }
  assert.strictEqual(A.phaseThroneAndAdvance(), false);
  same([A.G.result.win, A.G.result.reason], [true, 'throne']);
});
test('สงครามชิงบัลลังก์: ทุกเผ่าฉีกสัญญากับผู้ครองนครหลวง ความสัมพันธ์ไม่เกิน −40 และเป็นพันธมิตรใหม่ไม่ได้', () => {
  const A = fresh();
  A.G.alliances['dwarf|human'] = true;
  A.G.relations['dwarf|human'] = 60;
  A.R('C00').owner = 'human';
  A.phaseThroneAndAdvance();
  assert.strictEqual(A.isAllied('human', 'dwarf'), false);
  assert.strictEqual(A.rel('human', 'dwarf'), -40);
  A.G.relations['elf|human'] = 50;
  A.F('human').influence = 99;
  assert.ok(A.Cmd.checkAlliance('human', 'elf'));
});

console.log('เหตุการณ์และ AI');
test('เหตุการณ์ "ปล่อยผ่าน" (เสียทหาร 15%) ลดทุกชนิดตามสัดส่วน', () => {
  const A = fresh();
  A.G.currentEvent = { id: 'E01', region: 'H_CAP' };
  A.resolveEvent(1);
  assert.strictEqual(A.R('H_CAP').troops, 280 - Math.floor(280 * 0.15));
});
test('AI เล่นครบ 48 ฤดูได้ทุกเผ่า (ไม่มีข้อผิดพลาด)', () => {
  ['human', 'orc', 'undead', 'dwarf', 'elf'].forEach(p => {
    const A = fresh(p);
    A.F(p).isPlayer = false;
    let g = 0;
    while (!A.G.over && g++ < 60) {
      A.G.currentEvent = null; A.G.pendingOffers = [];
      A.aiTakeTurn(p); A.endSeason();
      Object.values(A.G.regions).forEach(r => Object.values(r.units).forEach(v => assert.ok(Number.isInteger(v) && v > 0)));
    }
    assert.ok(A.G.over);
  });
});

test('ข้อมูลบาลานซ์ก่อน merge: OUT_04 ไม่ติด N03 · เหตุการณ์ใช้ id/ชื่อเผ่า v2', () => {
  const A = fresh();
  const N = id => A.DATA.mapNodes.find(n => n.id === id);
  assert.ok(!N('OUT_04').neighbors.includes('N03') && !N('N03').neighbors.includes('OUT_04'));
  A.DATA.mapNodes.forEach(a => a.neighbors.forEach(b => assert.ok(N(b).neighbors.includes(a.id), a.id + '→' + b)));
  const ids = new Set([...A.DATA.factions.map(f => f.id), 'selectedAlly']);
  A.DATA.events.forEach(e => e.choices.forEach(c => c.effects.forEach(x => { if (x.factionId) assert.ok(ids.has(x.factionId), e.id); })));
  const txt = JSON.stringify(A.DATA.events);
  assert.ok(!/ตระกูล|เพลิงสุริยา/.test(txt));
  assert.strictEqual(A.DATA.events.find(e => e.id === 'E05').choices[0].effects.find(x => x.type === 'relation').factionId, 'human');
});

test('คำศัพท์ v2: ไม่มี "ตระกูล" ในโค้ด/หน้าจอ/ข้อมูล (ยกเว้นชื่อไอเทมและบันทึกเวอร์ชันเก่า)', () => {
  const ALLOW = ['ผ้าคลุมตระกูล'];
  const files = ['index.html', 'README.md', 'tools/simulate.js', 'docs/dusk_of_crowns_data.json']
    .concat(fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js') && f !== 'data.js').map(f => 'js/' + f))
    .concat(fs.readdirSync(path.join(root, 'css')).filter(f => f.endsWith('.css')).map(f => 'css/' + f));
  const bad = [];
  files.forEach(f => {
    let txt = fs.readFileSync(path.join(root, f), 'utf8');
    // CHANGELOG ของเวอร์ชันก่อน 2.0 เป็นประวัติ คงข้อความเดิมไว้
    if (f === 'js/version.js') txt = txt.slice(0, txt.indexOf("version: '1."));
    ALLOW.forEach(a => { txt = txt.split(a).join(''); });
    txt.split('\n').forEach((l, i) => { if (l.includes('ตระกูล')) bad.push(`${f}:${i + 1}`); });
  });
  assert.deepStrictEqual(bad.join(' '), '');
});

console.log('คัตซีนปะทะ (v2.1): BattleReport');
const CLASH_KEYS = ['regionId', 'regionName', 'nodeType', 'isThrone', 'isCapital', 'wallBefore', 'wallBroken', 'ambushTriggered', 'winner', 'captured', 'highlightTag', 'highlightLabel', 'attacker', 'defender'];
const SIDE_KEYS = ['factionId', 'troopsBefore', 'losses', 'raisedDead', 'dominantTag', 'heroIds', 'heroOutcomes'];
test('Cmd.attack คืน BattleReport ครบฟิลด์ (clash) แยกจากรายงานเดิม', () => {
  const A = fresh('dwarf'); fixed(A);
  A.R('N02').units = { vanguard: 5 };
  const res = A.Cmd.attack('dwarf', 'D_CAP', 'N02', 100, 'assault', { heroes: [H] });
  const c = res.clash;
  assert.ok(c && res.report.clash === c);
  CLASH_KEYS.forEach(k => assert.ok(k in c, k));
  ['attacker', 'defender'].forEach(sd => SIDE_KEYS.forEach(k => assert.ok(k in c[sd], `${sd}.${k}`)));
  same([c.attacker.tactic, c.attacker.tacticLabel, c.defender.stance, c.defender.stanceLabel], ['assault', 'โหมตีแตกหัก', 'hold', 'ปักหลักหลังกำแพง']);
  same([c.regionId, c.nodeType, c.isThrone, c.winner, c.captured, c.attacker.troopsBefore, c.defender.troopsBefore], ['N02', 'city', false, 'attacker', true, 100, 5]);
  same(c.attacker.heroIds, [H]);
  same(c.attacker.heroOutcomes, [{ heroId: H, nameTh: A.G.heroes[H].nameTh, status: 'survived', trophyGearId: null, trophyGearName: null }]);
  assert.ok(['gunpowder', 'magic', 'ranged', 'raider', 'heavy', 'infantry'].includes(c.attacker.dominantTag));
  assert.ok(c.highlightTag === null || typeof c.highlightLabel === 'string');
});
test('dominantTag: นับทหารตามแท็ก เสมอกันใช้ gunpowder > magic > ranged > raider > heavy > infantry', () => {
  const A = fresh();
  assert.strictEqual(A.dominantTagOf({ vanguard: 50, human_musketeer: 50 }), 'gunpowder');
  assert.strictEqual(A.dominantTagOf({ ranged: 30, raider: 30 }), 'ranged');
  assert.strictEqual(A.dominantTagOf({ dwarf_ironbreaker: 40, raider: 10 }), 'heavy'); // heavy = infantry 40 เท่ากัน → heavy ชนะ
  assert.strictEqual(A.dominantTagOf({ vanguard: 90, elf_arcanist: 10 }), 'infantry');
  assert.strictEqual(A.dominantTagOf({}), 'infantry');
});
test('highlight: ดินปืนทะลุกำแพง · ติดกับดักซุ่ม (ชนะลำดับ) · กำแพงพังเมื่อระดับลด', () => {
  const A = fresh('human'); fixed(A);
  A.R('H_CAP').units = { human_musketeer: 300 };
  A.R('N01').units = { vanguard: 40 }; A.R('N01').wall = 2;
  const c = A.Cmd.attack('human', 'H_CAP', 'N01', 200, 'assault').clash;
  same([c.attacker.dominantTag, c.wallBefore, c.highlightTag, c.highlightLabel], ['gunpowder', 2, 'wall_pierce', 'ดินปืนทะลุกำแพง!']);
  assert.strictEqual(c.wallBroken, A.R('N01').wall < 2);
  const B = fresh('dwarf'); fixed(B);
  B.R('OUT_02').owner = 'human'; B.R('OUT_02').units = { vanguard: 200 }; B.R('OUT_02').defenseStance = 'ambush';
  const t = B.Cmd.attack('dwarf', 'D_SUB', 'OUT_02', 60, 'assault').clash;
  same([t.nodeType, t.ambushTriggered, t.highlightTag, t.highlightLabel, t.winner], ['outpost', true, 'ambush', 'ติดกับดักซุ่มโจมตี!', 'defender']);
});
test('Hero ตายถาวร → heroOutcomes slain + ถ้วยรางวัล · ปลุกศพแยกฝั่ง · ตีเมืองหลวง isCapital', () => {
  const A = fresh('dwarf'); fixed(A, 0.01);
  A.R('N02').owner = 'undead'; A.R('N02').units = { vanguard: 900 }; A.R('N02').wall = 3;
  const c = A.Cmd.attack('dwarf', 'D_CAP', 'N02', 100, 'assault', { heroes: [H] }).clash;
  const o = c.attacker.heroOutcomes[0];
  same([o.heroId, o.status], [H, 'slain']);
  assert.ok(o.trophyGearId && A.GEAR[o.trophyGearId] && o.trophyGearName === A.GEAR[o.trophyGearId].nameTh);
  assert.ok(A.F('undead').armory.includes(o.trophyGearId) || A.heroesOf('undead').some(h => Object.values(h.gear).includes(o.trophyGearId)));
  const U = fresh('undead'); fixed(U);
  U.R('N03').units = { vanguard: 200 };
  const u = U.Cmd.attack('undead', 'U_CAP', 'N03', 150, 'assault', { heroes: ['undead_starter_fallen_lord'] });
  assert.ok(u.clash.attacker.raisedDead > 0 && u.clash.attacker.raisedDead === u.report.raised - (u.report.raisedDef || 0));
  assert.strictEqual(u.clash.defender.raisedDead, 0);
  const C = fresh('orc'); fixed(C);
  C.R('N01').owner = 'orc'; C.R('N01').units = { vanguard: 900 };
  const k = C.Cmd.attack('orc', 'N01', 'H_CAP', 590, 'assault').clash;
  same([k.isCapital, k.isThrone, k.defender.factionId], [true, false, 'human']);
});
test('คิวศึกตา AI ไม่หลุดเข้าเซฟ: _turnClashes ซ่อน + saveGame กรองทิ้ง · takeTurnClashes อ่านครั้งเดียว', () => {
  const store = memStorage();
  const A = fresh('human', 'hard', {}, store); fixed(A);
  Object.defineProperty(A.G, 'inEndSeason', { value: true, writable: true, configurable: true, enumerable: false });
  A.R('N01').owner = 'orc'; A.R('N01').units = { vanguard: 900 };
  A.Cmd.attack('orc', 'N01', 'H_CAP', 590, 'assault');
  assert.strictEqual(A.G._turnClashes.length, 1);
  delete A.G.inEndSeason;
  assert.ok(A.saveGame());
  const json = store.dump[A.SAVE_KEY];
  assert.ok(!/_turnClashes|inEndSeason|highlightTag|"clash"/.test(json));
  same(Object.keys(JSON.parse(json)).filter(k => /clash/i.test(k)), []);
  assert.strictEqual(A.takeTurnClashes().length, 1);
  same(A.takeTurnClashes(), []);
  // เล่นจริงหลายฤดู: คิวมีเฉพาะศึกที่ AI ตีผู้เล่น และเซฟไม่บวมด้วยข้อมูลคัตซีน
  const B = fresh('human', 'hard', {}, store);
  B.regionsOf('human').forEach(r => { r.units = { vanguard: 4 }; }); // ผู้เล่นอ่อนแอ → AI บุกแน่
  const attack = B.Cmd.attack;
  let vsPlayer = 0, n = 0;
  B.Cmd.attack = function (...a) { const r = attack.apply(this, a); if (r.ok && r.report.defender === 'human') vsPlayer++; return r; };
  for (let i = 0; i < 6 && !B.G.over; i++) {
    B.endSeason();
    B.takeTurnClashes().forEach(c => { n++; assert.ok(c.defender.factionId === 'human' && c.attacker.factionId !== 'human'); });
    const j = store.dump[B.SAVE_KEY];
    if (j) assert.ok(!/highlightTag|_turnClashes/.test(j));
  }
  assert.ok(vsPlayer > 0, 'AI ควรบุกผู้เล่นที่อ่อนแอ');
  assert.strictEqual(n, vsPlayer); // ทุกศึกที่ AI ตีผู้เล่นเข้าคิวครบ ไม่มีศึก AI กันเอง
});
test('shouldPlayClash / pickSeasonClashes: โหมด major · heroes · off · ไม่เล่นศึก AI กันเอง · บทเรียนปิด · คัดสูงสุด 2', () => {
  const store = memStorage();
  const A = fresh('human', 'normal', {}, store);
  vm.runInContext(cutsceneSrc + ';this.Cut = Cutscene;', A.ctx);
  const Cut = A.ctx.Cut;
  const side = (f, heroes = [], slain = false) => ({ factionId: f, heroIds: heroes, heroOutcomes: heroes.map((h, i) => ({ heroId: h, status: slain && i === 0 ? 'slain' : 'survived' })) });
  const rep = (o = {}) => ({ isThrone: false, isCapital: false, ambushTriggered: false, attacker: side('human'), defender: side('orc'), ...o });
  assert.strictEqual(Cut.clashMode(), 'major');
  assert.ok(!Cut.shouldPlayClash(rep(), 'human'));                                                   // ศึกเล็ก
  assert.ok(Cut.shouldPlayClash(rep({ attacker: side('human', ['a']), defender: side('orc', ['b']) }), 'human')); // Hero ชน Hero
  assert.ok(Cut.shouldPlayClash(rep({ isCapital: true }), 'human'));
  assert.ok(Cut.shouldPlayClash(rep({ isThrone: true }), 'human'));
  assert.ok(Cut.shouldPlayClash(rep({ ambushTriggered: true }), 'human'));
  assert.ok(Cut.shouldPlayClash(rep({ defender: side('orc', ['b'], true) }), 'human'));                // Hero ตายถาวร
  assert.ok(!Cut.shouldPlayClash(rep({ isThrone: true, attacker: side('elf'), defender: side('orc') }), 'human')); // AI รบกันเอง
  Cut.setClashMode('heroes');
  assert.ok(Cut.shouldPlayClash(rep({ attacker: side('human', ['a']) }), 'human'));
  assert.ok(!Cut.shouldPlayClash(rep({ isThrone: true }), 'human'));
  Cut.setClashMode('off');
  assert.ok(!Cut.shouldPlayClash(rep({ isThrone: true, defender: side('orc', ['b'], true) }), 'human'));
  Cut.setClashMode('bogus'); // ค่าแปลกถูกปฏิเสธ คงค่าเดิม
  assert.strictEqual(store.dump['dusk-clash-mode'], 'off');
  Cut.setClashMode('major');
  store.setItem('dusk-cutscenes', '0');
  assert.ok(!Cut.shouldPlayClash(rep({ isThrone: true }), 'human'));
  store.setItem('dusk-cutscenes', '1');
  A.G.tutorial = true;
  assert.ok(!Cut.shouldPlayClash(rep({ isThrone: true }), 'human'));
  delete A.G.tutorial;
  // คัด 2 ศึก: ตายถาวร > เมืองหลวง > Hero ชน Hero > กับดัก · เล่นตามลำดับเวลา
  const amb = rep({ ambushTriggered: true, id: 'amb' }), duel = rep({ attacker: side('orc', ['a']), defender: side('human', ['b']), id: 'duel' });
  const cap = rep({ isCapital: true, id: 'cap' }), dead = rep({ defender: side('human', ['b'], true), attacker: side('orc'), id: 'dead' });
  same(Cut.pickSeasonClashes([amb, duel, cap, rep({ id: 'small' }), dead], 'human').map(r => r.id), ['cap', 'dead']);
  same(Cut.pickSeasonClashes([amb, duel], 'human').map(r => r.id), ['amb', 'duel']);
});
test('งานภาพ: ชุดทุกชิ้นวาด SVG ได้ · รอยพับเวกเตอร์บนโล่/ผ้าคลุม/เกราะ · ไม่มี mask · id ไม่ชนเมื่อวางหลายตัว', () => {
  const A = fresh();
  const ids = Object.keys(A.GEAR);
  assert.strictEqual(ids.length, 85);
  const all = ids.map(gid => {
    const g = A.GEAR[gid];
    const svg = A.HeroArt.renderGearIcon(gid, { primary: '#123456', secondary: '#654321', trim: '#ABCDEF' }, 'standard');
    assert.ok(/^<svg[\s\S]*<\/svg>$/.test(svg.trim()) && !/undefined|NaN/.test(svg), gid);
    const creased = (A.HeroArt.CREASE_KEYS[g.slot] || []).includes(g.art);
    assert.strictEqual(/class="crease-sh"/.test(svg), creased, `${gid} (${g.slot}/${g.art})`);
    if (creased) assert.strictEqual((svg.match(/class="crease-sh"/g) || []).length, 1, gid);
    return svg;
  }).join('');
  assert.ok(!/<mask|<image|<clipPath/.test(all));
  const two = A.HeroArt.render(A.G.heroes.human_starter_heir) + A.HeroArt.render(A.G.heroes.human_starter_heir);
  const defs = two.match(/id="([^"]+)"/g);
  assert.strictEqual(new Set(defs).size, defs.length);
  ['offhand', 'back', 'armor'].forEach(slot => assert.ok(A.HeroArt.CREASE_KEYS[slot].length > 0));
});

console.log('รีแบรนด์ DUSK OF CROWNS (v2.2)');
const OLD_NAMES = ["อัสดง", "ขุนพลผู้ล่วงลับแห่งอาณาจักรคนตาย", "กษัตริย์ขุนเขาแห่งกลุ่มอาณาจักร", "สายช่างกลและปืนใหญ่ขุนเขา", "หัวหน้าฝูงหมาป่าล่าเหยื่อ", "ขุนศึกใหญ่แห่งเขี้ยวอสูร", "ผู้พิทักษ์แห่งพงไพรโบราณ", "สายป้อมปราการเหล็กกล้า", "จอมเวทชั้นสูงแห่งเอลฟ์", "ลอร์ดผู้สืบทอดแห่งภาคี", "ผู้บัญชาการเกราะเหล็ก", "โองการเก็บส่วยแผ่นดิน", "เมืองหน้าด่านตะวันตก", "ผู้พิทักษ์ป้อมขุนเขา", "ศึกชิงบัลลังก์อัสดง", "จอมนักล่าสาบานเลือด", "กลุ่มอาณาจักรขุนเขา", "ออร์คเกราะเหล็กหนัก", "ลอร์ดกระดูกนิรันดร์", "ค่ายช่องแคบเถ้าถ่าน", "สายกองทัพโครงกระดูก", "นักรบหมอผีคลั่งอาคม", "พลเกราะเหล็กทลายทัพ", "เมืองปราการตะวันออก", "ภาคีพงไพรและมหาเวท", "สายนักดาบระบำคมมีด", "สายนักรบสาบานเลือด", "องครักษ์โครงกระดูก", "นักรบศรัทธาและอาคม", "ท่าเรือการค้าโบราณ", "ปรมาจารย์ระบำคมมีด", "ปรมาจารย์ช่างกลรูน", "แม่ทัพวิญญาณอาฆาต", "พลธนูซุ่มยิงพงไพร", "พลขี่หมาป่าจู่โจม", "จอมธนูเนตรเหยี่ยว", "จอมเวทเนโครอาวุโส", "เปลวเพลิงชำระล้าง", "จอมทัพเขี้ยวเหล็ก", "สายมหาเวทชั้นสูง", "จอมขมังเวทปลุกศพ", "พายุพฤกษาและอาคม", "ค่ายช่องเขามังกร", "โองการตราหน้ากบฏ", "สายศรัทธาและอาคม", "ชนเผ่าเขี้ยวอสูร", "อัศวินเกราะเหล็ก", "โองการระดมพลหลวง", "ตีตรารูนพิทักษ์", "เมืองลุ่มน้ำใต้", "ภูตวิญญาณนักล่า", "นักรบสาบานเลือด", "พลปืนหนักขุนเขา", "นักดาบระบำคมมีด", "เมืองท่าชายฝั่ง", "ป้อมขุนเขาเหล็ก", "ค่ายเขี้ยวอสูร", "โรงเรียนนายทัพ", "ปลุกเลือดคลั่ง", "มหาจอมเวทพงไพร", "ทุ่งเถ้ากระดูก", "นครหุบเขาเหนือ", "สายวิญญาณอาฆาต", "ผู้พิพากษาอาคม", "สายพลธนูพงไพร", "อาณาจักรคนตาย", "มหาชาแมนโลหิต", "ค่ายสะพานศิลา", "ค่ายด่านหินผา", "สายหมอผีชาแมน", "เหมืองศิลาแดง", "นายพลปืนใหญ่", "นครหลวงอัสดง", "พลปืนคาบศิลา", "หอคอยเนตรนภา", "หุบเขาหินแดง", "คำสาปโรคร้าย", "มหาสุสานทมิฬ", "ป่าหมอกเงิน", "ภาคีมนุษย์", "นครอัศวาร", "พฤกษานคร"];
test('ชื่อใหม่ตามสเปก: เกม · 5 เผ่า (+เผ่าพันธุ์) · เมือง · Hero · สาย · พิธีกรรม · ยูนิต · โองการ · E15 (id เดิมทั้งหมด)', () => {
  const A = fresh(); const D = A.DATA;
  same([D.meta.titleTh, D.meta.taglineTh], ['DUSK OF CROWNS', 'เกมวางแผน 5 เผ่า • ภาษาไทย']);
  same(D.factions.map(f => [f.id, f.nameTh, f.shortName, f.nameEn, f.raceTh, f.leaderName]), [
    ['human', 'จักรวรรดิวัลโดเรีย', 'วัลโดเรีย', 'Valdoria Empire', 'มนุษย์', 'ลอร์ดอัลริค แวนซ์'],
    ['orc', 'พยุหะไอร์ออนแฟง', 'ไอร์ออนแฟง', 'Ironfang Horde', 'ออร์ค', 'กรอมม์ เขี้ยวเหล็ก'],
    ['undead', 'กองทัพมรณะมอธาริส', 'มอธาริส', 'Mortharis Legions', 'อันเดด', 'ลอร์ดมาลาคอร์'],
    ['dwarf', 'มหาป้อมไอร์ออนโฮลด์', 'ไอร์ออนโฮลด์', 'Ironhold Clans', 'คนแคระ', 'กษัตริย์ธอร์กริน'],
    ['elf', 'วงศ์พงไพรซิลวาเรีย', 'ซิลวาเรีย', 'Sylvaria Conclave', 'เอลฟ์', 'เอลารอน ผู้พิทักษ์']]);
  D.factions.forEach(f => assert.strictEqual(f.starterHero.nameTh, f.leaderName));
  same(D.mapNodes.map(n => n.nameTh), ['ดัสก์คราวน์', 'นครวัลโดเรีย', 'พอร์ตเวสต์', 'คารัก-ไอร์ออน', 'เรดฟอร์จ', 'มอธาริส', 'แอชเฟล', 'กราซ-ดอร์', 'บลัดร็อก',
    'ซิลวาเรีย', 'มิสต์วูด', 'เวสต์วอช', 'ฟรอสต์เวล', 'อีสต์การ์ด', 'ริเวอร์ฟอล', 'ค่ายดราก้อนพาส', 'ค่ายสโตนบริดจ์', 'ค่ายแอชเกต', 'ค่ายสการ์คลิฟ', 'หอคอยสกายอาย', 'ดัสก์ฮาร์เบอร์']);
  same(D.mapNodes.map(n => n.id), ['C00', 'H_CAP', 'H_SUB', 'D_CAP', 'D_SUB', 'U_CAP', 'U_SUB', 'O_CAP', 'O_SUB', 'E_CAP', 'E_SUB', 'N01', 'N02', 'N03', 'N04', 'OUT_01', 'OUT_02', 'OUT_03', 'OUT_04', 'LM_01', 'LM_02']);
  const docs = D.factions.flatMap(f => f.doctrines);
  same(docs.map(d => [d.id, d.nameTh, d.unlockHero.nameTh, d.ritual ? d.ritual.nameTh : null]).filter(x => x[0] === 'dwarf_runesmith' || x[0] === 'human_faith_arcana'),
    [['human_faith_arcana', 'สายอินควิซิชัน', 'อินควิซิเตอร์ แคสเซียน', 'พิธีชำระล้าง'], ['dwarf_runesmith', 'สายรูนสมิธ', 'ดวาลิน ช่างรูน', 'รูนพิทักษ์']]);
  same(docs.filter(d => d.ritual).map(d => d.ritual.nameTh), ['พิธีชำระล้าง', 'คลั่งโลหิต', 'คำสาปกาฬโรค', 'รูนพิทักษ์', 'พายุอาร์เคน']);
  same(docs.map(d => d.unlockUnit).map(u => D.units[u].nameTh), ['อัศวินเหล็กกล้า', 'พลปืนมัสเก็ต', 'แบทเทิลเมจ', 'บรู๊ตเขี้ยวเหล็ก', 'วูล์ฟไรเดอร์', 'บลัดชาแมน', 'โบนการ์ด', 'เนโครแมนเซอร์', 'เรธเบลด',
    'ไอร์ออนเบรกเกอร์', 'ธันเดอเรอร์', 'สเลเยอร์', 'เวย์วอตเชอร์', 'อาร์คานิสต์', 'วอร์แดนเซอร์']);
  same(Object.values(D.advancedSystems.royalDecrees.list).map(x => x.name), ['ภาษีสงคราม', 'ระดมพลหลวง', 'ประกาศิตกบฏ']);
  assert.ok(/ดัสก์คราวน์/.test(JSON.stringify(D.events.find(e => e.id === 'E15'))));
  same(Object.values(A.G.heroes).filter(h => h.kind === 'starter').map(h => h.nameTh), D.factions.map(f => f.leaderName));
});
test('ไม่มีชื่อเดิม (เกม/เผ่า/เมือง/Hero/สาย/ยูนิต/โองการ/โรงเรียนนายทัพ/อัสดง) หลงเหลือในหน้าจอ โค้ด และข้อมูล', () => {
  const files = ['index.html', 'README.md', 'tools/simulate.js', 'docs/dusk_of_crowns_data.json']
    .concat(fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js') && f !== 'data.js').map(f => 'js/' + f))
    .concat(fs.readdirSync(path.join(root, 'css')).filter(f => f.endsWith('.css')).map(f => 'css/' + f));
  const bad = [];
  files.forEach(f => {
    let txt = fs.readFileSync(path.join(root, f), 'utf8');
    if (f === 'js/version.js') { const i = txt.indexOf("version: '"); txt = txt.slice(0, txt.indexOf("version: '", i + 1)); } // ประวัติเวอร์ชันเก่าคงไว้ ตรวจเฉพาะรายการล่าสุด
    OLD_NAMES.forEach(n => { if (txt.includes(n)) bad.push(`${f}: ${n}`); });
  });
  assert.deepStrictEqual(bad.join(' · '), '');
});
test('เซฟ v2 เก่า: ชื่อ Hero และชื่อประมุขเปลี่ยนเป็นชื่อใหม่ตอนโหลด (ผู้สืบทอดคงชื่อเดิม)', () => {
  const store = memStorage();
  const A = fresh('human', 'normal', {}, store);
  A.G.heroes.human_starter_heir.nameTh = 'ลอร์ดผู้สืบทอดแห่งภาคี';
  A.F('human').leaderName = 'ลอร์ดผู้สืบทอดแห่งภาคี';
  A.G.heroes.orc_starter_warlord.isLeader = false;
  A.G.heroes['orc_starter_warlord~1'] = { ...A.G.heroes.orc_starter_warlord, id: 'orc_starter_warlord~1', kind: 'successor', nameTh: 'ขุนศึกกรอมม์ แห่งออร์ค', isLeader: true };
  assert.ok(A.saveGame());
  const B = fresh('elf', 'normal', {}, store);
  assert.ok(B.loadGame());
  same([B.G.heroes.human_starter_heir.nameTh, B.F('human').leaderName], ['ลอร์ดอัลริค แวนซ์', 'ลอร์ดอัลริค แวนซ์']);
  same([B.G.heroes['orc_starter_warlord~1'].nameTh, B.F('orc').leaderName], ['ขุนศึกกรอมม์ แห่งออร์ค', 'ขุนศึกกรอมม์ แห่งออร์ค']);
});

console.log(`\nผ่าน ${passed} ข้อ`);
