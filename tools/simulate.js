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
let turns = 0, captures = 0, betrayals = 0, assassinations = 0, rebellions = 0, starve = 0;
for (let i = 0; i < N; i++) {
  const ctx = { console, Math, JSON, Object, Array, Set, localStorage: { setItem() {}, getItem() { return null; }, removeItem() {} } };
  vm.createContext(ctx);
  vm.runInContext(src + '\n;this.api = { newGame, endSeason, aiTakeTurn, Cmd, resolveEvent, eventChoiceEnabled, get G() { return G; }, MAIN_IDS, REGION_IDS, THRONE_ID };', ctx);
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
    for (const r of Object.values(A.G.regions)) if (!(r.troops >= 1) || !Number.isInteger(r.troops) || r.unrest < 0 || r.unrest > 100 || r.wall < 0 || r.wall > 3) throw new Error('bad region ' + JSON.stringify(r) + ' turn ' + A.G.turn);
    for (const f of Object.values(A.G.factions)) if ([f.gold, f.food, f.influence].some(v => !Number.isFinite(v) || v < 0)) throw new Error('bad faction ' + JSON.stringify(f));
    for (const v of Object.values(A.G.relations)) if (v < -100 || v > 100) throw new Error('bad relation');
  }
  for (const l of A.G.log) { const m = l.text.match(/ความอดอยากใน(\S+?)!/); if (m) famineBy[m[1]] = (famineBy[m[1]] || 0) + 1; const t = l.text.match(/ครองนครบัลลังก์ (\d)\//); if (t) { const who = l.text.split(' ')[1]; maxHold[t[1]] = (maxHold[t[1]] || 0) + 1; } if (/ยึด <b>นครบัลลังก์/.test(l.text)) { const who = l.text.split(' ')[1]; throneTakes[who] = (throneTakes[who] || 0) + 1; } }
  for (const id of A.MAIN_IDS) finalScore[id] = (finalScore[id] || 0) + (A.G.factions[id].alive ? 1 : 0);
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
console.log(`difficulty=${difficulty} games=${N}`);
console.log('winners:', tally);
console.log('how:', reasons);
console.log('famine by faction:', famineBy);
console.log('throne captures:', throneTakes, 'hold-count log lines:', maxHold);
console.log('survived to end:', finalScore);
console.log(`avg turns ${avg(turns)} | per game: captures ${avg(captures)}, betrayals ${avg(betrayals)}, assassinations ${avg(assassinations)}, rebellions ${avg(rebellions)}, famine ${avg(starve)}`);
