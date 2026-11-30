// ทดสอบกติกาเฉพาะจุดตาม docs/RULES.md
// ใช้: node tools/test-rules.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const root = path.join(__dirname, '..');
const src = ['js/data.js', 'js/engine.js', 'js/ai.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n');

function fresh(player = 'asawar', difficulty = 'normal') {
  const ctx = { console, Math, JSON, Object, Array, Set, localStorage: { setItem() {}, getItem() { return null; }, removeItem() {} } };
  vm.createContext(ctx);
  vm.runInContext(src + `
    ;this.api = { newGame, endSeason, Cmd, resolveEvent, eventChoiceEnabled, eventEligible, resolveAttack, incomeOf, phaseEconomy, phaseUnrest,
      phaseThroneAndAdvance, phaseStartSeason, checkGameOver, score, scoreParts, ranking, Rng, EVENT, DATA, F, R, rel, isAllied, alliesOf,
      battlePreview, aiTakeTurn, getIntelLevel, getVisibleRegionInfo, updateSupplyLines, repTier, addRep, attackMult,
      isolationIfLost, espionageCost, get G() { return G; } };`, ctx);
  ctx.api.newGame(player, difficulty);
  return ctx.api;
}
let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); } catch (e) { console.log('  ✗ ' + name + '\n    ' + e.message); process.exitCode = 1; }
}

console.log('ค่าเริ่มต้น');
test('ทรัพยากรเริ่มต้น 120/120/15 และ AP 3', () => {
  const A = fresh();
  assert.deepStrictEqual([A.F('asawar').gold, A.F('asawar').food, A.F('asawar').influence, A.G.ap], [120, 120, 15, 3]);
});
test('ความสัมพันธ์เริ่มต้นตามตำนาน', () => {
  const A = fresh();
  assert.strictEqual(A.rel('asawar', 'silathan'), -35);
  assert.strictEqual(A.rel('kalawari', 'ploengsuriya'), 15);
  assert.strictEqual(A.rel('asawar', 'morakot'), 0);
});

console.log('คำสั่ง');
test('มรกตเกณฑ์ทหาร 44 ทอง (ผู้ดูแลพระคลังลด 10% = 40) + 15 เสบียง ได้ 80 นาย unrest +10', () => {
  const A = fresh('morakot');
  const r = A.R('R09'); const t = r.troops;
  A.Cmd.recruit('morakot', 'R09');
  assert.deepStrictEqual([A.F('morakot').gold, A.F('morakot').food, r.troops - t, r.unrest], [120 - Math.round(40 * 1.1 * 0.9), 105, 80, 10]);
  A.G.factions.morakot.council.treasurer.status = 'vacant'; A.G.ap = 3;
  assert.strictEqual(A.F('morakot').gold - (A.Cmd.recruit('morakot', 'R09'), A.F('morakot').gold), 44);
});
test('ศิลาธารเสริมกำแพงลด 25% (ระดับ 2→3 = 113)', () => {
  const A = fresh('silathan');
  A.F('silathan').gold = 500;
  A.Cmd.wall('silathan', 'R04');
  assert.strictEqual(A.F('silathan').gold, 500 - Math.round(150 * 0.75));
});
test('รีดภาษีได้ฤดูละครั้ง ได้ทองเท่าผลรวม baseGold', () => {
  const A = fresh();
  const res = A.Cmd.tax('asawar');
  assert.strictEqual(res.gold, 55);
  assert.ok(A.Cmd.tax('asawar').error);
});
test('ตลาดมืดเปิดเฉพาะเหมันต์ และไม่ใช้ AP', () => {
  const A = fresh();
  assert.ok(A.Cmd.blackMarket('asawar').error);
  A.G.turn = 4;
  const ap = A.G.ap;
  assert.ok(A.Cmd.blackMarket('asawar').ok);
  assert.strictEqual(A.G.ap, ap);
  assert.ok(A.Cmd.blackMarket('asawar').error);
});
test('ข้ามทะเลเสีย 20 ทอง (วารีทมิฬฟรี)', () => {
  const A = fresh('ploengsuriya');
  A.Rng.random = () => 0.99; // ผู้บุกแพ้
  const g = A.F('ploengsuriya').gold;
  A.Cmd.attack('ploengsuriya', 'R10', 'R06', 50);
  assert.strictEqual(A.F('ploengsuriya').gold, g - 20);
  const B = fresh('kalawari');
  B.Rng.random = () => 0.99;
  const g2 = B.F('kalawari').gold;
  B.Cmd.attack('kalawari', 'R06', 'R10', 50);
  assert.strictEqual(B.F('kalawari').gold, g2);
});
test('เมืองที่เพิ่งยึดได้ บุก/ย้ายต่อในฤดูเดียวกันไม่ได้', () => {
  const A = fresh();
  A.R('R03').troops = 2000;
  A.Rng.random = () => 0.5;
  const res = A.Cmd.attack('asawar', 'R03', 'R12', 1500);
  assert.ok(res.report.win);
  assert.ok(A.Cmd.checkAttack('asawar', 'R12', 'R04'));
  assert.ok(A.Cmd.checkMove('asawar', 'R12', 'R03'));
});
test('ปล้นทองเมื่อชนะ = baseGold × 1.5 (วารีทมิฬ ×3 + เสบียง 25)', () => {
  const A = fresh();
  A.R('R03').troops = 2000; A.Rng.random = () => 0.5;
  const g = A.F('asawar').gold;
  A.Cmd.attack('asawar', 'R03', 'R12', 1500);
  assert.strictEqual(A.F('asawar').gold - g, Math.floor(20 * 1.5));
  const B = fresh('kalawari');
  B.R('R07').troops = 2000; B.Rng.random = () => 0.5;
  const g2 = B.F('kalawari').gold, f2 = B.F('kalawari').food;
  B.Cmd.attack('kalawari', 'R07', 'R13', 1500);
  assert.deepStrictEqual([B.F('kalawari').gold - g2, B.F('kalawari').food - f2], [45 * 3, 25]);
});

console.log('การทูต');
test('พันธมิตรได้ไม่เกิน 2 และอภิเษกได้ครั้งเดียวต่อคู่', () => {
  const A = fresh();
  A.F('asawar').influence = 500;
  assert.ok(A.Cmd.marriage('asawar', 'kalawari').ok); A.G.ap = 3;
  assert.ok(A.Cmd.marriage('asawar', 'morakot').ok); A.G.ap = 3;
  assert.ok(A.Cmd.checkMarriage('asawar', 'ploengsuriya'));
  assert.ok(A.Cmd.checkAlliance('asawar', 'ploengsuriya'));
  A.Cmd.breakAlliance('asawar', 'kalawari'); A.G.ap = 3;
  assert.ok(A.Cmd.checkMarriage('asawar', 'kalawari'), 'อภิเษกซ้ำต้องไม่ได้');
});
test('บุกพันธมิตร = ทรยศ: −60, อิทธิพล −30, ตระกูลอื่น −15', () => {
  const A = fresh();
  A.F('asawar').influence = 100;
  A.Cmd.marriage('asawar', 'ploengsuriya'); A.G.ap = 3;
  const before = A.rel('asawar', 'ploengsuriya');
  const other = A.rel('asawar', 'morakot');
  A.Rng.random = () => 0.99;
  A.R('R14').owner = 'asawar'; A.R('R14').troops = 500; // R14 ติดกับ R11 ของเพลิงสุริยา
  A.Cmd.attack('asawar', 'R14', 'R11', 400);
  assert.ok(!A.isAllied('asawar', 'ploengsuriya'));
  assert.strictEqual(A.F('asawar').influence, 100 - 40 - 30);
  assert.strictEqual(A.rel('asawar', 'ploengsuriya'), Math.max(-100, before - 60));
  assert.strictEqual(A.rel('asawar', 'morakot'), other - 15);
});
test('เดินทัพผ่านแดนพันธมิตรเพื่อบุกเมืองถัดไปได้', () => {
  const A = fresh();
  A.F('asawar').influence = 100;
  A.Cmd.marriage('asawar', 'silathan'); A.G.ap = 3;
  A.R('R12').owner = 'silathan'; // R03 → R12 (พันธมิตร) → R04
  const ok = A.Cmd.checkAttack('asawar', 'R03', 'R04'); // R03→R12(พันธมิตร)→R04 แต่ R04 เป็นของพันธมิตรเอง ห้าม
  assert.ok(ok, 'ห้ามบุกเมืองของพันธมิตรที่เดินผ่าน');
  A.R('R04').owner = 'kalawari';
  assert.strictEqual(A.Cmd.checkAttack('asawar', 'R03', 'R04'), null);
});
test('แผนลับใส่เป้าหมายเดิมได้ฤดูละครั้ง และห้ามลอบสังหารประมุขที่เพิ่งตาย', () => {
  const A = fresh('ploengsuriya');
  A.F('ploengsuriya').gold = 1000;
  A.Rng.random = () => 0.01;
  assert.ok(A.Cmd.espionage('ploengsuriya', 'assassinate', { faction: 'asawar' }).success);
  assert.strictEqual(A.F('asawar').leaderDeadTurns, 3);
  assert.ok(A.Cmd.checkEspionage('ploengsuriya', 'burnGranary', { faction: 'asawar' }));
  A.G.ap = 3; A.F('ploengsuriya').espionageTargetsUsed = [];
  assert.ok(A.Cmd.checkEspionage('ploengsuriya', 'assassinate', { faction: 'asawar' }));
});
test('เพลิงสุริยา: ค่าแผนลับลด 20% โอกาส +20%', () => {
  const A = fresh('ploengsuriya');
  A.F('ploengsuriya').gold = 1000;
  A.Rng.random = () => 0.7; // 0.7 < 0.55+0.2 = สำเร็จ
  const r = A.Cmd.espionage('ploengsuriya', 'burnGranary', { faction: 'morakot' });
  assert.ok(r.success);
  assert.strictEqual(A.F('ploengsuriya').gold, 1000 - 48);
  assert.strictEqual(A.F('morakot').food, 60);
});


console.log('แผนบุก × แผนรับ');
test('ทิ้งเมือง: เมืองสุดท้าย/โดดเดี่ยวตั้งไม่ได้', () => {
  const A = fresh('silathan');
  A.R('R04').owner = 'neutral_lord';
  assert.ok(A.Cmd.checkStance('silathan', 'R05', 'scorched'));
  const B = fresh('silathan');
  assert.strictEqual(B.Cmd.checkStance('silathan', 'R05', 'scorched'), null);
});
test('ทิ้งเมือง: ถอย 65% อิทธิพล −5 เมืองติด scorchedTurns 2 · โหมตีติดกับดัก 50% · ทัพที่ถอยตีกลับแต่ต้านได้', () => {
  const A = fresh('silathan');
  A.Cmd.setStance('silathan', 'R05', 'scorched');
  A.R('R07').troops = 400; A.G.factions.kalawari.isPlayer = false; A.Rng.random = () => 0.5;
  const rep = A.Cmd.attack('kalawari', 'R07', 'R05', 300, 'assault').report;
  assert.strictEqual(rep.retreated, Math.floor(180 * 0.65));
  assert.strictEqual(rep.trapLoss, Math.floor(300 * 0.5));
  assert.strictEqual(A.F('silathan').influence, 15 - 5);
  assert.strictEqual(rep.counterSent, rep.retreated);
  assert.ok(rep.captured && !rep.counterWon, 'ผู้ยึด 150 นายต้านการตีกลับ 117 นายได้');
  assert.strictEqual(A.R('R05').owner, 'kalawari');
  assert.strictEqual(A.R('R05').scorchedTurns, 2);
  assert.ok(A.R('R05').troops < 150);
  assert.strictEqual(A.R('R05').defenseStance, 'hold');
});
test('ทิ้งเมือง: ทัพที่ยึดเมืองร้างเหลือน้อย โดนตีกลับเสียเมืองคืน (นับเป็นฝ่ายรับต้านได้)', () => {
  const A = fresh('silathan');
  A.Cmd.setStance('silathan', 'R05', 'scorched');
  A.R('R07').troops = 400; A.G.factions.kalawari.isPlayer = false; A.Rng.random = () => 0.5;
  const rep = A.Cmd.attack('kalawari', 'R07', 'R05', 160, 'assault').report;
  assert.ok(rep.counterWon && !rep.win && !rep.captured);
  assert.strictEqual(A.R('R05').owner, 'silathan');
  assert.strictEqual(A.R('R05').scorchedTurns, 2, 'เมืองยังถูกเผาอยู่');
  assert.strictEqual(rep.atkLoss, 160, 'ทัพที่เข้ายึดแตกทั้งกอง');
  assert.strictEqual(A.G.stanceStats.scorched.held, 1);
});
test('ทิ้งเมือง: กับดักไฟตามแผน ตีโอบ 40% ล้อม 30%', () => {
  [['flank', 0.4], ['siege', 0.3]].forEach(([t, rate]) => {
    const A = fresh('silathan');
    A.Cmd.setStance('silathan', 'R05', 'scorched');
    A.R('R07').troops = 400; A.G.factions.kalawari.isPlayer = false; A.Rng.random = () => 0.5;
    const rep = A.Cmd.attack('kalawari', 'R07', 'R05', 300, t).report;
    assert.strictEqual(rep.trapLoss, Math.floor(300 * rate), t);
    assert.ok(rep.captured, t);
  });
});
test('เมืองที่ถูกเผา: ไม่มีผลผลิต และทหารในเมืองกินเสบียง 1.5 เท่า', () => {
  const A = fresh('silathan');
  const before = A.incomeOf('silathan');
  A.R('R05').scorchedTurns = 2;
  const after = A.incomeOf('silathan');
  assert.strictEqual(after.grossFood, before.grossFood - 35);
  assert.strictEqual(after.upFood, Math.round((400 + 180 * 0.5) * 0.1));
});
test('ล้อมตัดเสบียง vs ปักหลัก: ไม่ยึดเมือง เผาเสบียง 45 ไม่สงบ +15 ป้อมพัง ทหารกลับเมืองต้นทาง', () => {
  const A = fresh();
  A.R('R12').owner = 'silathan'; A.R('R12').troops = 220; A.R('R12').wall = 1;
  A.R('R03').troops = 400; A.Rng.random = () => 0.5;
  const rep = A.Cmd.attack('asawar', 'R03', 'R12', 300, 'siege').report;
  assert.ok(rep.raid && !rep.captured);
  assert.strictEqual(A.R('R12').owner, 'silathan');
  assert.strictEqual(A.F('silathan').food, 120 - 45);
  assert.strictEqual(A.R('R12').unrest, 15);
  assert.strictEqual(A.R('R12').fortBrokenTurns, 1);
  assert.strictEqual(A.R('R03').troops, 100 + rep.returned);
  assert.ok(A.Cmd.checkStance('silathan', 'R12', 'hold'), 'ป้อมพังต้องปักหลักไม่ได้');
});
test('ล้อมตัดเสบียง vs ซุ่มตีสวน (กำลังสูสี): พลังล้อมไม่ถึงเกณฑ์ เผาไม่สำเร็จ', () => {
  const A = fresh();
  A.R('R12').owner = 'silathan'; A.R('R12').troops = 220; A.R('R12').wall = 1;
  A.R('R12').defenseStance = 'ambush';
  A.R('R03').troops = 400; A.Rng.random = () => 0.5;
  const rep = A.Cmd.attack('asawar', 'R03', 'R12', 300, 'siege').report;
  assert.ok(!rep.raid && !rep.win);
  assert.strictEqual(A.F('silathan').food, 120);
});
test('ล้อมตัดเสบียง vs ซุ่มตีสวน: ทัพล้อมใหญ่เผาได้บ้าง แต่ซุ่มโฉบค่ายแตกได้ครึ่งหนึ่งเสมอ (raidCap 0.5)', () => {
  const run = roll => {
    const A = fresh();
    A.R('R12').owner = 'silathan'; A.R('R12').troops = 220; A.R('R12').wall = 1;
    A.R('R12').defenseStance = 'ambush';
    A.R('R03').troops = 1600; A.Rng.random = () => roll;
    return { A, rep: A.Cmd.attack('asawar', 'R03', 'R12', 1500, 'siege').report };
  };
  const lucky = run(0.3);
  assert.ok(lucky.rep.raid && !lucky.rep.captured, 'ทอยต่ำกว่า 0.5: เผาสำเร็จ');
  assert.strictEqual(lucky.A.F('silathan').food, 120 - 45);
  const unlucky = run(0.7);
  assert.ok(!unlucky.rep.raid, 'ทอยสูงกว่า 0.5: ถูกโฉบค่ายแตก ทั้งที่ทัพใหญ่กว่า 6 เท่า');
  assert.strictEqual(unlucky.A.F('silathan').food, 120);
});
test('ล้อมตัดเสบียง vs ปักหลัก: ไม่มีเพดาน ทัพใหญ่เผาได้ทุกครั้ง', () => {
  const A = fresh();
  A.R('R12').owner = 'silathan'; A.R('R12').troops = 220; A.R('R12').wall = 1;
  A.R('R03').troops = 1600; A.Rng.random = () => 0.99;
  const rep = A.Cmd.attack('asawar', 'R03', 'R12', 1500, 'siege').report;
  assert.ok(rep.raid);
});
test('วงจรแพ้ทาง: ตีโอบแรงขึ้นเมื่อเจอซุ่ม และอ่อนลงเมื่อเจอปักหลัก', () => {
  const A = fresh();
  A.R('R12').owner = 'silathan'; A.R('R12').troops = 220; A.R('R12').wall = 1;
  const vsAmbush = A.battlePreview('asawar', 'R12', 300, 'flank', 'ambush');
  const vsHold = A.battlePreview('asawar', 'R12', 300, 'flank', 'hold');
  assert.ok(vsAmbush.ratio > vsHold.ratio * 1.5);
  assert.strictEqual(vsAmbush.tag, 'atk_win');
  assert.strictEqual(vsHold.tag, 'def_win');
});
test('หน้าหนาว: โหมตีเสียทหารเพิ่ม 15%', () => {
  const run = turn => {
    const A = fresh();
    A.G.turn = turn;
    A.R('R03').troops = 2000; A.Rng.random = () => 0.5;
    return A.Cmd.attack('asawar', 'R03', 'R12', 1500, 'assault').report;
  };
  const spring = run(1), winter = run(4);
  assert.ok(winter.winterLoss && !spring.winterLoss);
  assert.ok(winter.atkLoss > spring.atkLoss);
});
test('บ่อนทำลายกำแพงสำเร็จ: ศัตรูปักหลักไม่ได้ฤดูนี้ (เปลี่ยนเป็นซุ่ม)', () => {
  const A = fresh('ploengsuriya');
  A.F('ploengsuriya').gold = 500; A.Rng.random = () => 0.01;
  assert.ok(A.Cmd.espionage('ploengsuriya', 'sabotageWall', { region: 'R04' }).success);
  assert.strictEqual(A.R('R04').defenseStance, 'ambush');
  assert.ok(A.Cmd.checkStance('silathan', 'R04', 'hold'));
  A.phaseStartSeason();
  assert.strictEqual(A.Cmd.checkStance('silathan', 'R04', 'hold'), null);
});
test('สอดแนม: เห็นชัด 3 ฤดู และเมืองรอบข้างเป้าหมายเห็นคร่าว ๆ', () => {
  const A = fresh();
  A.F('asawar').gold = 500; A.Rng.random = () => 0.01;
  assert.strictEqual(A.getIntelLevel('asawar', 'R07'), 0);
  const res = A.Cmd.espionage('asawar', 'scout', { region: 'R05' });
  assert.ok(res.success);
  assert.strictEqual(A.getIntelLevel('asawar', 'R05'), 2);
  assert.strictEqual(A.getIntelLevel('asawar', 'R07'), 1, 'เพื่อนบ้านของเป้าหมาย');
  A.phaseStartSeason(); A.phaseStartSeason();
  assert.strictEqual(A.getIntelLevel('asawar', 'R05'), 2);
  A.phaseStartSeason();
  assert.strictEqual(A.getIntelLevel('asawar', 'R05'), 0);
});
test('สอดแนมเมืองลอร์ดอิสระได้ (เช่นนครบัลลังก์)', () => {
  const A = fresh();
  A.F('asawar').gold = 500; A.Rng.random = () => 0.01;
  assert.ok(A.Cmd.espionage('asawar', 'scout', { region: 'R01' }).success);
  assert.strictEqual(A.getVisibleRegionInfo('asawar', 'R01').troopsText, String(A.R('R01').troops));
});
test('วารีทมิฬสอดแนมนานขึ้น 1 ฤดู', () => {
  const A = fresh('kalawari');
  A.F('kalawari').gold = 500; A.Rng.random = () => 0.01;
  A.Cmd.espionage('kalawari', 'scout', { region: 'R04' });
  assert.strictEqual(A.G.intel.kalawari.R04, 4);
});

console.log('หมอกสงคราม 3 ระดับ');
test('ระดับ 2: เมืองตัวเองและพันธมิตร · ระดับ 1: ติดชายแดน/ทะเล · ระดับ 0: เมืองไกล', () => {
  const A = fresh('ploengsuriya');
  assert.strictEqual(A.getIntelLevel('ploengsuriya', 'R10'), 2);
  assert.strictEqual(A.getIntelLevel('ploengsuriya', 'R14'), 1);
  assert.strictEqual(A.getIntelLevel('ploengsuriya', 'R06'), 1, 'ติดเส้นทางทะเล');
  assert.strictEqual(A.getIntelLevel('ploengsuriya', 'R04'), 0);
  A.F('ploengsuriya').influence = 100;
  A.Cmd.marriage('ploengsuriya', 'silathan');
  assert.strictEqual(A.getIntelLevel('ploengsuriya', 'R04'), 2);
});
test('ระดับ 1 บอกขนาดทัพคร่าว ๆ และป้อม แต่ไม่บอกตัวเลข ความสงบ และแผนรับ', () => {
  const A = fresh('ploengsuriya');
  const band = n => { A.R('R06').troops = n; return A.getVisibleRegionInfo('ploengsuriya', 'R06'); };
  assert.deepStrictEqual([band(79).troopsText, band(80).troopsText, band(159).troopsText, band(160).troopsText, band(299).troopsText, band(300).troopsText], ['น้อย', 'กลาง', 'กลาง', 'ใหญ่', 'ใหญ่', 'มหึมา']);
  assert.strictEqual(band(450).troopsEst, 350, 'ทัพมหึมา AI ประเมิน 350');
  assert.strictEqual(band(450).troopsMax, null);
  const v = band(120);
  assert.strictEqual(v.troopsEst, 120);
  assert.strictEqual(v.wall, 1);
  assert.strictEqual(v.defenseStance, null);
  assert.strictEqual(v.unrest, null);
});
test('ระดับ 0 ซ่อนทุกอย่าง และให้ค่าประเมินกลาง', () => {
  const A = fresh('ploengsuriya');
  const v = A.getVisibleRegionInfo('ploengsuriya', 'R04');
  assert.deepStrictEqual([v.troopsText, v.troopsEst, v.wall, v.defenseStance], ['?', 100, null, null]);
  assert.strictEqual(v.owner, 'silathan', 'เจ้าของเมืองเห็นเสมอ');
});
test('ปะทะกันแล้วทั้งสองฝ่ายเห็นเมืองนั้นชัดไปอีกฤดู', () => {
  const A = fresh();
  A.R('R12').owner = 'silathan';
  A.Rng.random = () => 0.99;
  A.Cmd.attack('asawar', 'R03', 'R12', 50, 'flank');
  assert.strictEqual(A.getIntelLevel('asawar', 'R12'), 2);
  assert.strictEqual(A.G.intel.silathan.R12, 2);
});
test('ปิดหมอก (fogOfWar.enabled = false) เห็นทุกอย่าง', () => {
  const A = fresh();
  A.DATA.fogOfWar.enabled = false;
  assert.strictEqual(A.getIntelLevel('asawar', 'R08'), 2);
});
test('โหมดง่าย: AI ไม่บุกเมืองผู้เล่นใน 4 ฤดูแรก', () => {
  const A = fresh('asawar', 'easy');
  A.G.regions.R12.owner = 'silathan'; A.G.regions.R12.troops = 3000;
  A.R('R03').troops = 10; A.R('R03').wall = 0;
  for (let i = 0; i < 4; i++) { A.G.turn = 1 + i; A.aiTakeTurn('silathan'); }
  assert.strictEqual(A.R('R03').owner, 'asawar');
});
test('โหมดง่าย: AI ไม่ใช้แผนทิ้งเมือง', () => {
  const A = fresh('asawar', 'easy');
  assert.ok(A.Cmd.checkStance('morakot', 'R09', 'scorched'));
});


console.log('สายเสบียง');
test('เมืองที่ต่อกลับเมืองหลวงไม่ได้ถูกตัดขาด: ผลผลิตครึ่งเดียว เกณฑ์ไม่ได้', () => {
  const A = fresh();
  A.R('R12').owner = 'asawar'; A.R('R03').owner = 'silathan';
  A.updateSupplyLines();
  assert.strictEqual(A.R('R12').isolated, true);
  assert.strictEqual(A.R('R02').isolated, false);
  assert.ok(A.Cmd.checkRecruit('asawar', 'R12'));
  const inc = A.incomeOf('asawar');
  assert.strictEqual(inc.grossFood, Math.round(30 + 50 * 0.5));
});
test('ถูกตัดขาด: ความไม่สงบ +10/ฤดู และหน้าหนาวทหารอดตาย 15%', () => {
  const A = fresh();
  A.R('R12').owner = 'asawar'; A.R('R12').troops = 200; A.R('R03').owner = 'silathan';
  A.updateSupplyLines();
  A.phaseUnrest();
  assert.strictEqual(A.R('R12').unrest, 10);
  A.G.turn = 4;
  A.phaseEconomy();
  assert.strictEqual(A.R('R12').troops, 200 - 30);
});
test('สายเสบียงเดินผ่านเมืองพันธมิตรได้', () => {
  const A = fresh();
  A.R('R12').owner = 'asawar'; A.R('R03').owner = 'silathan';
  A.F('asawar').influence = 100;
  A.Cmd.marriage('asawar', 'silathan');
  assert.strictEqual(A.R('R12').isolated, false);
});
test('เมืองหลวงแตก: ย้ายไปเมืองที่ทหารมากที่สุด', () => {
  const A = fresh();
  A.R('R03').troops = 5000; A.G.factions.silathan.isPlayer = false;
  A.R('R14').owner = 'silathan'; A.R('R14').troops = 9000;
  A.Rng.random = () => 0.5;
  A.Cmd.attack('silathan', 'R14', 'R02', 8000, 'assault');
  assert.strictEqual(A.F('asawar').capitalId, 'R03');
});
test('AI ประเมินได้ว่ายึดเมืองไหนแล้วตัดสายเสบียงศัตรู', () => {
  const A = fresh();
  A.R('R12').owner = 'asawar';
  A.updateSupplyLines();
  assert.strictEqual(A.isolationIfLost('asawar', 'R03'), 1);
});

console.log('เกียรติยศ vs ทรราช');
test('ทรยศ −30 · แผนลับสายทำลาย −5 · อภิเษก +5', () => {
  const A = fresh();
  A.F('asawar').influence = 100; A.F('asawar').gold = 500;
  A.Cmd.marriage('asawar', 'ploengsuriya');
  assert.strictEqual(A.F('asawar').reputation, 5);
  A.Rng.random = () => 0.01; A.G.ap = 3;
  A.Cmd.espionage('asawar', 'burnGranary', { faction: 'morakot' });
  assert.strictEqual(A.F('asawar').reputation, 0);
  A.R('R14').owner = 'asawar'; A.R('R14').troops = 500; A.G.ap = 3; A.Rng.random = () => 0.99;
  A.Cmd.attack('asawar', 'R14', 'R11', 100, 'flank');
  assert.strictEqual(A.F('asawar').reputation, -30);
});
test('เหตุการณ์ช่วยประชาชน: แจกเสบียงช่วงพายุหิมะ +12', () => {
  const A = fresh();
  A.G.currentEvent = { id: 'E09' };
  A.resolveEvent(0);
  assert.strictEqual(A.F('asawar').reputation, 12);
});
test('ผู้ทรงธรรมเจรจาง่ายขึ้น 20% · ทรราชยากขึ้น 30% และรีดภาษีได้ +15%', () => {
  const A = fresh();
  const base = A.Cmd.allianceChance('asawar', 'morakot');
  A.F('asawar').reputation = 50;
  assert.ok(Math.abs(A.Cmd.allianceChance('asawar', 'morakot') - Math.min(0.95, base + 0.2)) < 1e-9);
  A.F('asawar').reputation = -50;
  assert.ok(Math.abs(A.Cmd.allianceChance('asawar', 'morakot') - Math.max(0.05, base - 0.3)) < 1e-9);
  assert.strictEqual(A.Cmd.taxAmount('asawar'), Math.round(55 * 1.15));
});
test('ผู้ทรงธรรม: ความไม่สงบลดเพิ่ม 5 ต่อฤดู', () => {
  const A = fresh();
  A.F('asawar').reputation = 60; A.R('R03').unrest = 30;
  A.phaseUnrest();
  assert.strictEqual(A.R('R03').unrest, 20);
});

console.log('พระราชโองการ');
test('ใช้ได้เฉพาะผู้ครองนครบัลลังก์ คูลดาวน์ 4 ฤดู', () => {
  const A = fresh();
  assert.ok(A.Cmd.checkDecree('asawar', 'imperialTax'));
  A.R('R01').owner = 'asawar';
  const g = A.F('asawar').gold;
  assert.ok(A.Cmd.decree('asawar', 'imperialTax').ok);
  assert.strictEqual(A.F('asawar').gold, g + 150);
  assert.strictEqual(A.rel('asawar', 'morakot'), -15);
  A.G.ap = 3;
  assert.ok(A.Cmd.checkDecree('asawar', 'royalLevy'));
  for (let i = 0; i < 4; i++) A.phaseStartSeason();
  assert.strictEqual(A.Cmd.checkDecree('asawar', 'royalLevy'), null);
});
test('ระดมพลหลวง +80 ทหาร (เสบียง 60) · ตราหน้ากบฏให้ทุกคนตีได้ +15%', () => {
  const A = fresh();
  A.R('R01').owner = 'asawar';
  const t0 = A.R('R01').troops;
  A.Cmd.decree('asawar', 'royalLevy');
  assert.deepStrictEqual([A.R('R01').troops, A.F('asawar').food], [t0 + 80, 60]);
  A.F('asawar').decreeCooldown = 0; A.G.ap = 3;
  const before = A.attackMult('morakot', false, 'silathan');
  A.Cmd.decree('asawar', 'brandTraitor', { faction: 'silathan' });
  assert.ok(Math.abs(A.attackMult('morakot', false, 'silathan') - before - 0.15) < 1e-9);
  assert.strictEqual(A.F('silathan').brandedTurns, 2);
});

console.log('สภาที่ปรึกษา');
test('ลอบสังหารแม่ทัพ: ตำแหน่งว่าง พลังรบจาก +10% เป็น −10%', () => {
  const A = fresh('ploengsuriya');
  A.F('ploengsuriya').gold = 500; A.Rng.random = () => 0.01;
  const before = A.attackMult('asawar', false);
  assert.ok(A.Cmd.espionage('ploengsuriya', 'assassinateAdvisor', { faction: 'asawar', role: 'general' }).success);
  assert.strictEqual(A.F('asawar').council.general.status, 'vacant');
  assert.ok(Math.abs(before - A.attackMult('asawar', false) - 0.2) < 1e-9);
  assert.strictEqual(A.F('ploengsuriya').reputation, -10, 'ลอบสังหาร −10');
});
test('แต่งตั้งใหม่ 80 ทอง 1 แต้ม เริ่มงานฤดูหน้า', () => {
  const A = fresh();
  A.F('asawar').council.treasurer = { status: 'vacant', readyTurn: 0 };
  const vacantGold = A.incomeOf('asawar').grossGold;
  assert.strictEqual(vacantGold, Math.round(55 * 0.85));
  assert.ok(A.Cmd.appointAdvisor('asawar', 'treasurer').ok);
  assert.strictEqual(A.F('asawar').council.treasurer.status, 'pending');
  A.G.turn++; A.phaseStartSeason();
  assert.strictEqual(A.F('asawar').council.treasurer.status, 'active');
});
test('หัวหน้าสายลับ: สอดแนมฟรีปีละครั้ง', () => {
  const A = fresh();
  assert.strictEqual(A.espionageCost('asawar', 'scout').gold, 0);
  A.Rng.random = () => 0.01;
  A.Cmd.espionage('asawar', 'scout', { region: 'R05' });
  assert.strictEqual(A.F('asawar').gold, 120);
  assert.strictEqual(A.espionageCost('asawar', 'scout').gold, 30);
});

console.log('เศรษฐกิจ / ฤดูกาล');
test('รายได้ใบไม้ผลิของอัศวาร = 55 ทอง × ผู้ดูแลพระคลัง 1.15 − ค่าบำรุง 22.5', () => {
  const A = fresh();
  const inc = A.incomeOf('asawar');
  assert.strictEqual(inc.gold, Math.round(55 * 1.15 - 450 * 0.05));
  assert.strictEqual(inc.food, Math.round(65 - 45));
  assert.strictEqual(inc.influence, 3);
});
test('เสบียงติดลบ: food=0 ทหารหนี 15% unrest +10', () => {
  const A = fresh();
  A.F('asawar').food = -1000;
  A.phaseEconomy();
  assert.strictEqual(A.F('asawar').food, 0);
  assert.strictEqual(A.R('R02').troops, 250 - Math.floor(250 * 0.15));
  assert.strictEqual(A.R('R02').unrest, 10);
});
test('ฝ่ายอิสระฟื้นทหาร +15 ไม่เกินค่าเริ่ม', () => {
  const A = fresh();
  A.R('R12').troops = 100; A.R('R14').troops = 275;
  A.phaseEconomy();
  assert.deepStrictEqual([A.R('R12').troops, A.R('R14').troops], [115, 280]);
});
test('ความสัมพันธ์ไหลเข้า 0 ทีละ 2 พันธมิตรหยุดที่ +20', () => {
  const A = fresh();
  A.G.relations['asawar|silathan'] = -35;
  A.G.relations['asawar|morakot'] = 21; A.G.alliances['asawar|morakot'] = true;
  A.G.relations['kalawari|morakot'] = -30;
  A.phaseUnrest();
  assert.strictEqual(A.rel('asawar', 'silathan'), -33);
  assert.strictEqual(A.rel('asawar', 'morakot'), 20);
});

console.log('บัลลังก์และการชนะ');
test('ยึด R01 แล้วนับ 1/4 และรีเซ็ตเมื่อเปลี่ยนมือ', () => {
  const A = fresh();
  A.R('R03').troops = 5000; A.Rng.random = () => 0.5;
  assert.ok(A.Cmd.attack('asawar', 'R03', 'R01', 4000).report.win);
  A.phaseThroneAndAdvance();
  assert.deepStrictEqual([A.G.throneHolder, A.G.throneHoldSeasons], ['asawar', 1]);
  A.R('R05').troops = 9000; A.G.ap = 3;
  A.G.factions.silathan.isPlayer = false;
  A.Cmd.attack('silathan', 'R05', 'R01', 8000);
  assert.deepStrictEqual([A.G.throneHolder, A.G.throneHoldSeasons], ['silathan', 0]);
});
test('ครองครบ 4 ฤดูชนะ', () => {
  const A = fresh();
  A.R('R01').owner = 'asawar';
  for (let i = 0; i < 4 && !A.G.over; i++) A.phaseThroneAndAdvance();
  assert.ok(A.G.over && A.G.result.win && A.G.result.reason === 'throne');
});
test('สูตรคะแนน', () => {
  const A = fresh();
  assert.strictEqual(A.score('asawar'), 2 * 80 + 450 + Math.floor(120 * 0.25) + Math.floor(15 * 0.5));
  A.R('R01').owner = 'asawar';
  assert.strictEqual(A.scoreParts('asawar').throne, 200);
});
test('ทองและอิทธิพลที่กองเก็บไว้นับคะแนนได้แค่ถึงเพดาน (กันชนะด้วยการกดข้ามฤดู)', () => {
  const A = fresh();
  A.F('asawar').gold = 5000; A.F('asawar').influence = 900;
  const p = A.scoreParts('asawar');
  assert.strictEqual(p.gold, 100);
  assert.strictEqual(p.influence, 100);
});
test('ผู้เล่นที่กดจบฤดูอย่างเดียว 48 ฤดู แทบไม่มีทางชนะด้วยคะแนน', () => {
  let wins = 0;
  for (let i = 0; i < 20; i++) {
    const A = fresh(['asawar', 'silathan', 'kalawari', 'morakot', 'ploengsuriya'][i % 5], 'easy');
    let g = 0;
    while (!A.G.over && g++ < 60) {
      if (A.G.currentEvent) A.resolveEvent(A.eventChoiceEnabled(A.G.currentEvent, 0) ? 0 : 1);
      A.G.pendingOffers = [];
      A.endSeason();
    }
    if (A.G.result && A.G.result.win) wins++;
  }
  assert.ok(wins <= 3, `ชนะ ${wins}/20 เกม`);
});

console.log('บทเรียนสอนเล่น');
test('บทที่ 1 ก้าวแรก: เกณฑ์ · ซุ่ม · ย้ายทัพ ผ่านเงื่อนไขของบท และทัพที่รวมแล้วยึดทุ่งรวงทองได้แน่นอน', () => {
  for (const roll of [0.01, 0.5, 0.99]) {
    const A = fresh('asawar', 'easy');
    const orig = A.Rng.random;
    assert.ok(!A.Cmd.recruit('asawar', 'R03').error);
    assert.ok(!A.Cmd.setStance('asawar', 'R03', 'ambush').error);
    assert.ok(!A.Cmd.move('asawar', 'R02', 'R03', 249).error);
    assert.ok(A.R('R03').troops >= 280 && A.R('R02').troops < 250, 'เงื่อนไขผ่านขั้นของบทเรียน');
    A.endSeason();
    if (A.G.currentEvent) A.resolveEvent(A.eventChoiceEnabled(A.G.currentEvent, 0) ? 0 : 1);
    assert.strictEqual(A.G.turn, 2);
    assert.strictEqual(A.R('R03').owner, 'asawar', 'ระดับง่าย AI ยังไม่บุกผู้เล่นช่วงแรก');
    A.Rng.random = () => roll;
    const rep = A.Cmd.attack('asawar', 'R03', 'R12', A.R('R03').troops - 1, 'assault');
    A.Rng.random = orig;
    assert.ok(!rep.error && A.R('R12').owner === 'asawar', 'โหมตีทุ่งรวงทองต้องชนะแม้สุ่มแย่สุด');
  }
});
test('เกมบทเรียนไม่บันทึกอัตโนมัติ และโหลดเซฟแล้วธงบทเรียนหาย', () => {
  const store = {};
  const ctxLS = { setItem(k, v) { store[k] = v; }, getItem(k) { return store[k] || null; }, removeItem(k) { delete store[k]; } };
  // ใช้ vm ใหม่ที่มี localStorage จริง
  const ctx = { console, Math, JSON, Object, Array, Set, localStorage: ctxLS };
  vm.createContext(ctx);
  vm.runInContext(src + ';this.api = { newGame, endSeason, loadGame, get G() { return G; } };', ctx);
  ctx.api.newGame('asawar', 'easy');
  ctx.api.G.tutorial = true;
  ctx.api.endSeason();
  assert.strictEqual(Object.keys(store).length, 0, 'บทเรียนต้องไม่เขียนเซฟ');
  ctx.api.G.tutorial = false;
  ctx.api.endSeason();
  assert.strictEqual(Object.keys(store).length, 1, 'เล่นต่อหลังจบบทเรียนแล้วบันทึกตามปกติ');
  assert.ok(ctx.api.loadGame() && !ctx.api.G.tutorial);
});

test('บทเรียนแช่แข็งโลก: AI ไม่เดิน และไม่มีเหตุการณ์สุ่ม', () => {
  const A = fresh('asawar', 'easy');
  A.G.lesson = { freezeAI: true, noEvents: true };
  const owners = () => JSON.stringify(Object.values(A.G.regions).map(r => r.owner));
  const before = owners();
  A.Rng.random = () => 0; // ถ้าไม่ปิดไว้ เหตุการณ์จะเกิดแน่นอน
  for (let i = 0; i < 3; i++) { A.endSeason(); assert.strictEqual(A.G.currentEvent, null); }
  A.Rng.random = Math.random;
  assert.strictEqual(owners(), before, 'ไม่มีเมืองไหนเปลี่ยนมือ');
  assert.strictEqual(A.G.stats.battlesWon + A.G.stats.battlesLost, 0);
});
test('บทที่ 2 ศิลปะการรบ: โหมตี 300 ใส่ซุ่มแพ้ → ตีโอบยึดได้ → ล้อมเมืองปักหลักได้แค่เผาเสบียง (ล็อกผลสุ่ม 0.5)', () => {
  const A = fresh('asawar', 'easy');
  A.Rng.random = () => 0.5;
  Object.assign(A.R('R03'), { troops: 600 }); Object.assign(A.R('R02'), { troops: 300 });
  Object.assign(A.R('R12'), { owner: 'silathan', troops: 280, wall: 0, defenseStance: 'ambush' });
  Object.assign(A.R('R14'), { owner: 'ploengsuriya', troops: 220, wall: 1, defenseStance: 'hold' });
  const a = A.Cmd.attack('asawar', 'R03', 'R12', 300, 'assault').report;
  assert.ok(!a.win && a.tag === 'def_win', 'โหมตีแพ้ทางซุ่ม');
  const b = A.Cmd.attack('asawar', 'R03', 'R12', A.R('R03').troops - 1, 'flank').report;
  assert.ok(b.captured && A.R('R12').owner === 'asawar', 'ตีโอบยึดได้');
  const c = A.Cmd.attack('asawar', 'R02', 'R14', A.R('R02').troops - 1, 'siege').report;
  assert.ok(c.raid && !c.captured && A.R('R14').owner === 'ploengsuriya', 'ล้อมได้แค่เผาเสบียง');
});
const lessonGame = () => {
  const ctx = { console, Math, JSON, Object, Array, Set, localStorage: { setItem() {}, getItem() { return null; }, removeItem() {} } };
  vm.createContext(ctx);
  vm.runInContext(src + ';this.api = { newGame, endSeason, Cmd, R, F, Rng, incomeOf, updateSupplyLines, get G() { return G; } };', ctx);
  const A = ctx.api;
  A.newGame('asawar', 'easy');
  A.G.tutorial = true; A.G.lesson = { freezeAI: true, noEvents: true };
  A.Rng.random = () => 0.5;
  return A;
};
test('บทที่ 3 ตั้งรับ: ซุ่มต้านโหมตีได้ (ปักหลักแตก) → เสริมทัพแล้วปักหลักต้านตีโอบได้ (ซุ่มแตก)', () => {
  const play = (s1, s2) => {
    const A = lessonGame();
    Object.assign(A.R('R03'), { troops: 300, wall: 1 });
    Object.assign(A.R('R12'), { owner: 'silathan', troops: 400, wall: 0 });
    Object.assign(A.R('R14'), { owner: 'ploengsuriya', troops: 510, wall: 1 });
    A.G.lesson.attacks = [{ turn: 1, by: 'silathan', from: 'R12', to: 'R03', n: 385, tactic: 'assault' }, { turn: 2, by: 'ploengsuriya', from: 'R14', to: 'R03', n: 450, tactic: 'flank' }];
    A.Cmd.setStance('asawar', 'R03', s1); A.endSeason();
    const r1 = A.R('R03').owner === 'asawar';
    if (!s2) return r1;
    A.Cmd.move('asawar', 'R02', 'R03', A.R('R02').troops - 1); A.Cmd.setStance('asawar', 'R03', s2); A.endSeason();
    return A.R('R03').owner === 'asawar';
  };
  assert.ok(play('ambush'), 'ซุ่มต้านโหมตี');
  assert.ok(!play('hold'), 'ปักหลักต้านโหมตีไม่อยู่');
  assert.ok(play('ambush', 'hold'), 'ปักหลักต้านตีโอบ');
  assert.ok(!play('ambush', 'ambush'), 'ซุ่มต้านตีโอบไม่อยู่');
});
test('บทที่ 4 เหมันต์: ยึดที่ราบสายลมคืนแล้วหายตัดขาด เสบียงพอผ่านหน้าหนาว (ไม่ยึดคืนจะอดอยาก)', () => {
  const play = retake => {
    const A = lessonGame();
    A.G.turn = 3;
    Object.assign(A.R('R02'), { troops: 150 });
    Object.assign(A.R('R03'), { owner: 'silathan', troops: 120, wall: 0, defenseStance: 'hold' });
    Object.assign(A.R('R12'), { owner: 'asawar', troops: 320, wall: 0 });
    A.F('asawar').food = 10; A.F('asawar').gold = 150; A.updateSupplyLines();
    assert.ok(A.R('R12').isolated);
    if (retake) { const r = A.Cmd.attack('asawar', 'R12', 'R03', A.R('R12').troops - 1, 'assault').report; assert.ok(r.captured && !A.R('R12').isolated); }
    A.endSeason();
    assert.strictEqual(A.G.turn, 4);
    const winterNet = A.incomeOf('asawar').food;
    return A.F('asawar').food + winterNet;
  };
  assert.ok(play(true) > 0, 'ยึดคืนแล้วเสบียงพอ');
  assert.ok(play(false) < 0, 'ไม่ยึดคืนเสบียงหมดกลางหน้าหนาว');
});
test('บทที่ 5 ชิงบัลลังก์: โหมตียึดนครบัลลังก์ → ซุ่ม + ระดมพลหลวงต้านวารีทมิฬ ครอง 2/4', () => {
  const A = lessonGame();
  Object.assign(A.R('R03'), { troops: 700 }); Object.assign(A.R('R07'), { troops: 420 }); A.F('asawar').food = 220;
  A.G.lesson.attacks = [{ turn: 2, by: 'kalawari', from: 'R07', to: 'R01', n: 400, tactic: 'assault' }];
  assert.ok(A.Cmd.attack('asawar', 'R03', 'R01', 699, 'assault').report.captured);
  A.endSeason();
  assert.strictEqual(A.G.throneHoldSeasons, 1);
  assert.ok(!A.Cmd.setStance('asawar', 'R01', 'ambush').error);
  assert.ok(!A.Cmd.decree('asawar', 'royalLevy').error);
  A.endSeason();
  assert.strictEqual(A.R('R01').owner, 'asawar');
  assert.strictEqual(A.G.throneHoldSeasons, 2);
});
test('เวอร์ชัน: version.json และเลขท้ายไฟล์ใน index.html ตรงกับ js/version.js', () => {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/version.js'), 'utf8') + ';this.v = GAME_VERSION; this.c = CHANGELOG;', ctx);
  const vj = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
  assert.strictEqual(vj.version, ctx.v, 'รัน node tools/build-data.js หลังแก้ js/version.js');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const tags = html.match(/(?:src|href)="(?:js|css)\/[^"]+"/g);
  assert.ok(tags.length >= 10 && tags.every(t => t.includes(`?v=${ctx.v}`)), 'ทุกไฟล์ js/css ต้องติด ?v=เวอร์ชัน');
  const vs = JSON.parse(JSON.stringify(ctx.c.map(e => e.version)));
  assert.deepStrictEqual(vs, [...vs].sort((x, y) => y.localeCompare(x, undefined, { numeric: true })), 'CHANGELOG เรียงใหม่สุดก่อน');
});

console.log('เหตุการณ์สุ่มทั้ง 15 แบบ × 2 ทางเลือก');
const A0 = fresh();
A0.DATA.events.forEach(ev => {
  [0, 1].forEach(ci => test(`${ev.id} ${ev.title} — ${ev.choices[ci].id}`, () => {
    const A = fresh();
    A.F('asawar').influence = 50;
    A.Cmd.marriage('asawar', 'morakot'); // เผื่อ E13
    A.R('R03').unrest = 60; // เผื่อ E14
    A.G.turn = ev.condition.season === 'winter' ? 12 : 10; // ปี 3
    const ctx = { id: ev.id, region: 'R03', ally: 'morakot' };
    A.G.currentEvent = ctx;
    const out = A.resolveEvent(ci);
    assert.ok(out, 'resolveEvent ต้องคืนผล');
    assert.strictEqual(A.G.currentEvent, null);
    const f = A.F('asawar');
    [f.gold, f.food, f.influence].forEach(v => assert.ok(v >= 0 && Number.isFinite(v)));
    Object.values(A.G.regions).forEach(r => assert.ok(r.troops >= 1 && r.unrest >= 0 && r.unrest <= 100));
  }));
});
test('ตัวเลือกที่จ่ายไม่ไหวถูกล็อก แต่ถ้าจ่ายไม่ไหวทั้งสองทางให้เลือกได้', () => {
  const A = fresh();
  A.F('asawar').gold = 0;
  A.G.currentEvent = { id: 'E05', region: 'R03' };
  assert.strictEqual(A.eventChoiceEnabled(A.G.currentEvent, 1), false);
  assert.strictEqual(A.eventChoiceEnabled(A.G.currentEvent, 0), true);
  A.F('asawar').food = 0; A.G.turn = 4;
  A.G.currentEvent = { id: 'E10', region: 'R03' };
  assert.strictEqual(A.eventChoiceEnabled(A.G.currentEvent, 0), false);
  A.G.currentEvent = { id: 'E04', region: 'R03' };
  assert.strictEqual(A.eventChoiceEnabled(A.G.currentEvent, 0), false);
});
test('E15 ซื้อแผนที่ลับ: บุก R01 ไม่คิดกำแพง และใช้ได้ครั้งเดียว', () => {
  const A = fresh();
  A.G.currentEvent = { id: 'E15' };
  A.F('asawar').gold = 200;
  A.resolveEvent(0);
  A.phaseStartSeason(); // บัฟลดลง 1 แต่ยังเหลือ
  assert.ok(A.F('asawar').buffs.secretTunnel > 0);
  A.R('R03').troops = 2000; A.Rng.random = () => 0.5; A.G.ap = 3;
  const rep = A.Cmd.attack('asawar', 'R03', 'R01', 1200).report;
  assert.strictEqual(rep.defPower, Math.round(rep.defTroops * (1.1 + 0.15 + A.DATA.combatTactics.defense.hold.flatDef)));
  assert.strictEqual(A.F('asawar').buffs.secretTunnel, 0);
});

console.log('ความสามารถเฉพาะตระกูล');
test('มรกต จ้างทหารรับจ้าง: +100 ทันที 70 ทอง ไม่ใช้แต้ม ฤดูละครั้ง ตระกูลอื่นจ้างไม่ได้', () => {
  const A = fresh('morakot');
  const before = A.R('R09').troops, ap = A.G.ap, gold = A.F('morakot').gold;
  assert.ok(!A.Cmd.hireMercs('morakot', 'R09').error);
  assert.strictEqual(A.R('R09').troops, before + 100);
  assert.strictEqual(A.F('morakot').gold, gold - 70);
  assert.strictEqual(A.G.ap, ap, 'ไม่ใช้แต้ม');
  assert.ok(A.Cmd.checkMercs('morakot', 'R08'), 'ฤดูละครั้ง');
  const B = fresh('asawar');
  assert.ok(B.Cmd.checkMercs('asawar', 'R03'));
});
test('มรกต ทหารรับจ้าง: ค่าจ้าง 20 ทอง/ฤดู และออกจากเมืองเมื่อครบ 3 ฤดู', () => {
  const A = fresh('morakot');
  const up0 = A.incomeOf('morakot').upGold;
  A.Cmd.hireMercs('morakot', 'R09');
  const inc = A.incomeOf('morakot');
  assert.strictEqual(inc.upMerc, 20);
  assert.strictEqual(inc.upGold, Math.round(up0 + 100 * 0.05 + 20));
  A.R('R09').troops = 500;
  A.phaseStartSeason(); A.phaseStartSeason();
  assert.strictEqual(A.R('R09').mercTurns, 1);
  A.phaseStartSeason();
  assert.strictEqual(A.R('R09').mercTurns, 0);
  assert.strictEqual(A.R('R09').troops, 400);
  assert.strictEqual(A.incomeOf('morakot').upMerc, 0);
});
test('มรกต ทหารรับจ้าง: เมืองเปลี่ยนมือ สัญญาจบทันที', () => {
  const A = fresh('morakot');
  A.Cmd.hireMercs('morakot', 'R09');
  A.R('R11').troops = 2000; A.G.factions.ploengsuriya.isPlayer = false; A.Rng.random = () => 0.5;
  A.resolveAttack('ploengsuriya', 'R11', 'R09', 1900, 'assault');
  assert.strictEqual(A.R('R09').owner, 'ploengsuriya');
  assert.strictEqual(A.R('R09').mercs, 0);
  assert.strictEqual(A.R('R09').mercTurns, 0);
});
const revoltGame = troops => {
  const A = fresh('ploengsuriya');
  A.Rng.random = () => 0.01; // ปลุกปั่นสำเร็จแน่นอน และผลสุ่มศึกต่ำสุดทั้งสองฝ่าย
  A.R('R09').troops = troops; A.R('R09').unrest = 0;
  const rel = A.rel('ploengsuriya', 'morakot');
  const res = A.Cmd.espionage('ploengsuriya', 'inciteRevolt', { region: 'R09' });
  return { A, res, rel };
};
test('เพลิงสุริยา กบฏไร้ธง: เมืองทหารน้อย ทหาร 15% แปรพักตร์ ม็อบยึดเมือง → ลอร์ดอิสระ ความสัมพันธ์ไม่เปลี่ยน', () => {
  const { A, res, rel } = revoltGame(40);
  assert.ok(res.success && res.revolt && res.revolt.won);
  assert.strictEqual(res.revolt.defectors, 6);
  assert.strictEqual(A.R('R09').owner, 'neutral_lord');
  assert.strictEqual(A.rel('ploengsuriya', 'morakot'), rel);
});
test('เพลิงสุริยา กบฏไร้ธง: เมืองทหารมาก ม็อบถูกปราบ แต่กองทหารเสียทั้งคนแปรพักตร์และคนตาย', () => {
  const { A, res } = revoltGame(300);
  assert.ok(res.success && res.revolt && !res.revolt.won);
  assert.strictEqual(A.R('R09').owner, 'morakot');
  assert.strictEqual(A.R('R09').troops, 300 - 45 - res.revolt.loss);
  assert.ok(res.revolt.loss > 0);
});
test('ตระกูลอื่นปลุกปั่นสำเร็จ: ไม่มีกบฏไร้ธง', () => {
  const A = fresh('asawar');
  A.Rng.random = () => 0.01;
  A.R('R12').owner = 'silathan'; A.R('R12').troops = 60;
  const res = A.Cmd.espionage('asawar', 'inciteRevolt', { region: 'R12' });
  assert.ok(res.success && !res.revolt);
  assert.strictEqual(A.R('R12').troops, 60);
});

console.log(`\nผ่าน ${passed} ข้อ`);
