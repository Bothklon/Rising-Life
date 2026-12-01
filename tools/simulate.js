// จำลองเกมแบบ AI ล้วนเพื่อตรวจบั๊กและสมดุล
// ใช้: node tools/simulate.js [จำนวนเกม] [easy|normal|hard]
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
// ทดลองค่าอื่นโดยไม่แก้ JSON: OVERRIDE='DATA.regions[0].initialTroops=350' node tools/simulate.js
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const src = [read('js/data.js'), process.env.OVERRIDE || '', read('js/engine.js'), read('js/ai.js')].join('\n;\n');
const N = +process.argv[2] || 200;
const difficulty = process.argv[3] || 'normal';

const tally = {}, reasons = {};
const famineBy = {}, throneTakes = {}, maxHold = {}, finalScore = {};
const tacTot = {}, stanceTot = {};
const adv = { decrees: 0, advisorsKilled: 0, isolatedSeasons: 0 }, repTiers = { honor: 0, neutral: 0, dread: 0 };
// สมดุลรายเผ่า (ไม่ขึ้นกับว่าเกมจบเพราะเผ่าที่สมมติเป็นผู้เล่นล่มสลาย): อันดับ 1 ตอนจบ · รอด · คะแนน · เมือง · ทหาร
const per = {};
const heroStat = { slain: 0, injured: 0, successors: 0, trophies: 0, overrun: 0, noEscape: 0, assassinated: 0 };
let turns = 0, captures = 0, betrayals = 0, assassinations = 0, rebellions = 0, starve = 0;
for (let i = 0; i < N; i++) {
  const ctx = { console, Math, JSON, Object, Array, Set, localStorage: { setItem() {}, getItem() { return null; }, removeItem() {} } };
  vm.createContext(ctx);
  vm.runInContext(src + '\n;this.api = { newGame, endSeason, aiTakeTurn, Cmd, resolveEvent, eventChoiceEnabled, get G() { return G; }, MAIN_IDS, REGION_IDS, THRONE_ID, ranking, score, citiesOf, troopsOf };', ctx);
  const A = ctx.api;
  const pid = A.MAIN_IDS[i % 5];
  A.newGame(pid, difficulty);
  A.G.factions[pid].isPlayer = false;
  let guard = 0;
  while (!A.G.over && guard++ < 200) {
    if (A.G.currentEvent) { const c = A.eventChoiceEnabled(A.G.currentEvent, 0) && Math.random() < 0.5 ? 0 : 1; A.resolveEvent(A.eventChoiceEnabled(A.G.currentEvent, c) ? c : 0); }
    A.G.pendingOffers.forEach(o => A.Cmd.answerOffer(o.from, Math.random() < A.Cmd.allianceChance(o.from, pid)));
    A.G.pendingOffers = [];
    A.aiTakeTurn(pid);
    A.endSeason();
    // ตรวจค่าคงที่
    // ค่ายและหอคอยฝ่ายอิสระเริ่มว่างเปล่าได้ (ทหาร 0) · เมืองที่มีเจ้าของต้องมีทหารอย่างน้อย 1
    for (const r of Object.values(A.G.regions)) {
      const bad = !(r.troops >= 0) || !Number.isInteger(r.troops) || Object.values(r.units).some(v => !Number.isInteger(v) || v <= 0)
        || (A.MAIN_IDS.includes(r.owner) && r.troops < 1) || r.unrest < 0 || r.unrest > 100 || r.wall < 0 || r.wall > 3;
      if (bad) throw new Error('bad region ' + JSON.stringify(r) + ' turn ' + A.G.turn);
    }
    for (const h of Object.values(A.G.heroes)) if (h.status !== 'slain' && !A.G.regions[h.location]) throw new Error('bad hero ' + JSON.stringify(h));
    for (const f of Object.values(A.G.factions)) if ([f.gold, f.food, f.influence].some(v => !Number.isFinite(v) || v < 0)) throw new Error('bad faction ' + JSON.stringify(f));
    for (const v of Object.values(A.G.relations)) if (v < -100 || v > 100) throw new Error('bad relation');
  }
  for (const l of A.G.log) { const m = l.text.match(/ความอดอยากใน(\S+?)!/); if (m) famineBy[m[1]] = (famineBy[m[1]] || 0) + 1; const t = l.text.match(/ครองนครหลวงอัสดง (\d)\//); if (t) { const who = l.text.split(' ')[1]; maxHold[t[1]] = (maxHold[t[1]] || 0) + 1; } if (/ยึด <b>นครหลวงอัสดง/.test(l.text)) { const who = l.text.split(' ')[1]; throneTakes[who] = (throneTakes[who] || 0) + 1; } }
  for (const id of A.MAIN_IDS) finalScore[id] = (finalScore[id] || 0) + (A.G.factions[id].alive ? 1 : 0);
  Object.entries(A.G.tacticStats).forEach(([k, v]) => { tacTot[k] = tacTot[k] || { used: 0, won: 0 }; tacTot[k].used += v.used; tacTot[k].won += v.won; });
  Object.entries(A.G.stanceStats).forEach(([k, v]) => { stanceTot[k] = stanceTot[k] || { used: 0, held: 0 }; stanceTot[k].used += v.used; stanceTot[k].held += v.held; });
  Object.keys(adv).forEach(k => { adv[k] += A.G.advStats[k]; });
  A.MAIN_IDS.forEach(id => { if (A.G.factions[id].alive) { const v = A.G.factions[id].reputation; repTiers[v >= 40 ? 'honor' : v <= -40 ? 'dread' : 'neutral']++; } });
  Object.values(A.G.heroes).forEach(h => {
    if (h.status === 'slain') heroStat.slain++;
    if (h.kind === 'successor') heroStat.successors++;
    if (/ล้างบาง/.test(h.slainCause || '')) heroStat.overrun++;
    if (/ไร้ทางหนี/.test(h.slainCause || '')) heroStat.noEscape++;
    if (/ลอบสังหาร/.test(h.slainCause || '')) heroStat.assassinated++;
  });
  heroStat.trophies += A.G.log.filter(l => /เป็นถ้วยรางวัล/.test(l.text)).length;
  heroStat.injured += A.G.log.filter(l => /บาดเจ็บ/.test(l.text)).length;
  const lead = A.ranking()[0];
  A.MAIN_IDS.forEach(id => {
    const x = per[id] = per[id] || { first: 0, alive: 0, score: 0, cities: 0, troops: 0, asPlayerWin: 0, asPlayer: 0 };
    if (id === lead) x.first++;
    if (A.G.factions[id].alive) x.alive++;
    x.score += A.score(id); x.cities += A.citiesOf(id).length; x.troops += A.troopsOf(id);
  });
  const res = A.G.result;
  tally[res.winner || 'none'] = (tally[res.winner || 'none'] || 0) + 1;
  reasons[res.reason] = (reasons[res.reason] || 0) + 1;
  turns += A.G.turn;
  const log = A.G.log.map(l => l.text).join('\n');
  captures += (log.match(/⚔/g) || []).length;
  betrayals += (log.match(/การทรยศ/g) || []).length;
  assassinations += (log.match(/ถูกลอบสังหาร/g) || []).length;
  rebellions += (log.match(/ขับไล่/g) || []).length;
  starve += (log.match(/อดอยาก/g) || []).length;
}
const avg = v => (v / N).toFixed(1);
{
  const rows = Object.entries(per).map(([id, x]) => `${id.padEnd(7)} อันดับ1 ${String(Math.round(x.first / N * 100)).padStart(3)}% · รอด ${String(Math.round(x.alive / N * 100)).padStart(3)}% · คะแนน ${Math.round(x.score / N)} · เมือง ${(x.cities / N).toFixed(1)} · ทหาร ${Math.round(x.troops / N)}`);
  console.log('สมดุลรายเผ่า (ตอนจบเกม):\n  ' + rows.join('\n  '));
}
console.log(`difficulty=${difficulty} games=${N}`);
console.log('winners:', tally);
console.log('how:', reasons);
console.log('famine by faction:', famineBy);
console.log('throne captures:', throneTakes, 'hold-count log lines:', maxHold);
console.log('survived to end:', finalScore);
console.log(`avg turns ${avg(turns)} | per game: captures ${avg(captures)}, betrayals ${avg(betrayals)}, assassinations ${avg(assassinations)}, rebellions ${avg(rebellions)}, famine ${avg(starve)}`);
console.log(`ระบบขั้นสูง ต่อเกม: พระราชโองการ ${avg(adv.decrees)} · ที่ปรึกษาถูกลอบสังหาร ${avg(adv.advisorsKilled)} · เมือง×ฤดูที่ถูกตัดขาด ${avg(adv.isolatedSeasons)}`);
console.log('ชื่อเสียงตอนจบ (ตระกูลที่รอด):', repTiers);
console.log('Hero ต่อเกม:', Object.fromEntries(Object.entries(heroStat).map(([k, v]) => [k, avg(v)])));
// สถิติแผนรบ: ถ้าแผนไหนถูกใช้หรือชนะเกิน 60–70% ให้กลับไปปรับตัวเลขใน docs/dusk_of_crowns_data.json
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '-');
const tacUsed = Object.values(tacTot).reduce((t, v) => t + v.used, 0);
const stUsed = Object.values(stanceTot).reduce((t, v) => t + v.used, 0);
console.log('แผนบุก (ใช้ / สำเร็จ):', Object.entries(tacTot).map(([k, v]) => `${k} ${pct(v.used, tacUsed)} / ${pct(v.won, v.used)}`).join(' · '));
console.log('แผนรับ (เจอศึก / ต้านได้):', Object.entries(stanceTot).map(([k, v]) => `${k} ${pct(v.used, stUsed)} / ${pct(v.held, v.used)}`).join(' · '));

// ศึกทดลองแบบสูสี: ทุกคู่แผนบุก × แผนรับ ด้วยกำลังใกล้เคียงกัน (ตัดผลจากการเลือกเป้าหมายของ AI ออก)
// ทัพบุก 300 (ราบ 180 / จู่โจม 60 / ยิง 60) จาก N01 ใส่ D_SUB ที่มี 220 (ราบ 130 / จู่โจม 40 / ยิง 50) กำแพง 1
{
  const ctx = { console, Math, JSON, Object, Array, Set, localStorage: { setItem() {}, getItem() { return null; }, removeItem() {} } };
  vm.createContext(ctx);
  vm.runInContext(src + '\n;this.api = { newGame, resolveAttack, get G() { return G; }, DATA };', ctx);
  const A = ctx.api;
  const tactics = Object.keys(A.DATA.combatTactics.attack), stances = Object.keys(A.DATA.combatTactics.defense);
  const rows = [];
  for (const t of tactics) {
    const row = [t];
    for (const st of stances) {
      let wins = 0, loss = 0;
      const N2 = 600;
      for (let i = 0; i < N2; i++) {
        A.newGame('human', difficulty);
        const G = A.G;
        G.regions.N01.owner = 'human'; G.regions.N01.units = { vanguard: 220, raider: 70, ranged: 70 };
        G.regions.D_SUB.owner = 'orc'; G.regions.D_SUB.units = { vanguard: 130, raider: 40, ranged: 50 }; G.regions.D_SUB.wall = 1;
        G.regions.OUT_02.owner = 'orc';
        G.regions.D_SUB.defenseStance = st;
        const rep = A.resolveAttack('human', 'N01', 'D_SUB', { vanguard: 180, raider: 60, ranged: 60 }, t);
        if (rep.win) wins++;
        loss += rep.atkLoss / rep.sent;
      }
      row.push(`${pct(wins, N2)} (เสีย ${Math.round((loss / N2) * 100)}%)`);
    }
    rows.push(row);
  }
  console.log(`ศึกทดลองแบบสูสี (300 บุก vs 220 กำแพง 1) — อัตราสำเร็จของฝ่ายบุก (และสัดส่วนทหารที่เสีย):`);
  console.log(['', ...stances].join(' | '));
  rows.forEach(r => console.log(r.join(' | ')));
}
