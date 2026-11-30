// AI ของตระกูลคอมพิวเตอร์ — ลำดับความสำคัญตามข้อ 8.2 ใน docs/RULES.md
'use strict';

/* global G, F, R, REGION, REGION_IDS, THRONE_ID, FACTION, ACT, META, Cmd, season, diff, regionsOf, troopsOf,
   aliveMain, rel, isAllied, alliesOf, isNeutral, attackTargets, battlePreview, wallCost, recruitGoldCost,
   espionageCost, incomeOf, chance, rand, pick, clamp */

// ภัยคุกคามต่อเมือง = ทหารของตระกูลที่ไม่ใช่พันธมิตรในเมืองติดกัน (ฝ่ายอิสระไม่บุกใครก่อน)
function aiThreat(id, region) {
  let t = 0;
  REGION[region.id].neighbors.concat(REGION[region.id].seaNeighbors).forEach(n => {
    const o = R(n).owner;
    if (o !== id && !isNeutral(o) && !isAllied(id, o)) t += R(n).troops;
  });
  return t;
}
function aiIsBorder(id, region) {
  return REGION[region.id].neighbors.concat(REGION[region.id].seaNeighbors).some(n => R(n).owner !== id && !isAllied(id, R(n).owner));
}
// ระยะทาง (จำนวนก้าวผ่านเมืองตัวเอง) ไปยังชายแดนที่ใกล้ที่สุด
function aiDistanceToBorder(id) {
  const dist = {};
  const q = [];
  regionsOf(id).forEach(r => { if (aiIsBorder(id, r)) { dist[r.id] = 0; q.push(r.id); } });
  while (q.length) {
    const cur = q.shift();
    REGION[cur].neighbors.forEach(n => {
      if (R(n).owner === id && dist[n] === undefined) { dist[n] = dist[cur] + 1; q.push(n); }
    });
  }
  return dist;
}

// ผลผลิตเฉลี่ยทั้งปี (ฤดูละ x0.9) ต้องพอเลี้ยงทหาร (ค่าบำรุงเฉลี่ย x1.125) และเสบียงต้องพอผ่านเหมันต์ถัดไป
function aiCanFeed(id, extra) {
  const rs = regionsOf(id);
  const mult = FACTION[id].ai ? diff().aiIncomeMult : 1;
  const prod = rs.reduce((t, r) => t + REGION[r.id].baseFood * (1 - r.unrest * 0.005), 0) * 0.9 * mult;
  const troops = troopsOf(id) + extra;
  if (prod < troops * 0.1 * 1.125) return false;
  if (season().id === 'winter') return F(id).food - ACT.recruit.foodCost > troops * 0.15;
  return true;
}

function aiTakeTurn(id) {
  const memo = { betrayRoll: {}, proposed: false };
  const d = diff();
  // 0) ฉุกเฉินหน้าหนาว (0 AP)
  if (season().id === 'winter') {
    const inc = incomeOf(id);
    if (F(id).food + inc.food < 0 && F(id).gold >= 60) Cmd.blackMarket(id);
  }
  let ap = META.apPerTurn;
  let guard = 0;
  while (ap > 0 && guard++ < 12 && F(id).alive && !G.over) {
    const acted = aiAct(id, memo, d);
    if (!acted) break;
    ap--;
  }
}

function aiAct(id, memo, d) {
  const f = F(id), p = FACTION[id].ai;
  const mine = regionsOf(id);
  if (!mine.length) return false;
  const aggr = clamp(p.aggression * d.aiAggressionMult, 0, 1.5);

  // 1) ดับความวุ่นวาย
  if (f.gold >= ACT.feast.goldCost) {
    const hot = mine.filter(r => r.unrest >= 60).sort((a, b) => b.unrest - a.unrest)[0];
    if (hot && !Cmd.feast(id, hot.id).error) return true;
  }

  // 2+3) บุกโจมตี (รวมคะแนนรุมผู้ครองบัลลังก์)
  const rushTarget = G.throneHolder && G.throneHolder !== id && G.throneHoldSeasons >= 1 ? G.throneHolder : null;
  const options = [];
  mine.forEach(src => {
    if (src.capturedThisTurn || src.troops < 40) return;
    attackTargets(id, src.id).forEach(t => {
      const tr = R(t.target);
      if (t.sea && !FACTION[id].bonuses.freeSeaCrossing && f.gold < META.seaCrossingCost) return;
      if (t.betrayal) {
        const victim = tr.owner;
        const victimNearWin = G.throneHolder === victim && G.throneHoldSeasons >= 2;
        if (memo.betrayRoll[victim] === undefined) {
          memo.betrayRoll[victim] = victimNearWin || (rel(id, victim) < 10 && chance(p.betrayal * d.aiBetrayalMult));
        }
        if (!memo.betrayRoll[victim]) return;
      }
      const send = Math.floor(src.troops * rand(0.75, 0.85));
      const pv = battlePreview(id, t.target, send);
      const base = isNeutral(tr.owner) ? 1.25 : 1.40;
      const need = base / (0.6 + 0.6 * aggr);
      if (pv.ratio < need) return;
      let s = Math.min(pv.ratio, 3) * 40 + tr.baseGold;
      if (rushTarget && tr.owner === rushTarget) s += 60;
      if (rushTarget && t.target === THRONE_ID) s += 80;
      if (t.target === THRONE_ID) s += 40;
      if (!isNeutral(tr.owner)) s -= rel(id, tr.owner) / 4;
      options.push({ from: src.id, to: t.target, send, s });
    });
  });
  options.sort((a, b) => b.s - a.s);
  if (options.length) {
    const o = options[0];
    if (!Cmd.attack(id, o.from, o.to, o.send).error) return true;
  }

  // 4) แผนลับ
  if (chance(p.intrigue * d.aiAggressionMult * 0.65)) {
    if (aiIntrigue(id, rushTarget)) return true;
  }

  // 5) การทูต
  if (chance(p.diplomacy * 0.45)) {
    if (aiDiplomacy(id, memo)) return true;
  }

  // 6) เสริมกำแพงชายแดน
  if (chance(p.defense)) {
    const border = mine.filter(r => aiIsBorder(id, r) && r.wall <= 2).sort((a, b) => aiThreat(id, b) - aiThreat(id, a));
    const r = border[0];
    if (r && f.gold >= wallCost(id, r) + 40 && !Cmd.wall(id, r.id).error) return true;
  }

  // 7) ย้ายทหารจากด้านในไปชายแดน
  const dist = aiDistanceToBorder(id);
  const interior = mine.filter(r => dist[r.id] > 0 && !r.capturedThisTurn && r.troops - 20 >= 80).sort((a, b) => b.troops - a.troops);
  for (const r of interior) {
    const step = REGION[r.id].neighbors.filter(n => R(n).owner === id && dist[n] < dist[r.id])
      .sort((a, b) => aiThreat(id, R(b)) - aiThreat(id, R(a)))[0];
    if (step && !Cmd.move(id, r.id, step, r.troops - 20).error) return true;
  }

  // 7b) รวมทัพไปยังเมืองที่จ่อนครบัลลังก์ (หรือเสริมนครบัลลังก์ถ้าครองอยู่)
  const stage = R(THRONE_ID).owner === id ? R(THRONE_ID)
    : mine.filter(r => REGION[THRONE_ID].neighbors.includes(r.id)).sort((a, b) => b.troops - a.troops)[0];
  if (stage) {
    const donors = mine.filter(r => r.id !== stage.id && !r.capturedThisTurn && REGION[r.id].neighbors.includes(stage.id))
      .map(r => ({ r, spare: r.troops - Math.max(40, Math.round(aiThreat(id, r) * 0.9)) }))
      .filter(x => x.spare >= 80).sort((a, b) => b.spare - a.spare);
    if (donors.length && !Cmd.move(id, donors[0].r.id, stage.id, donors[0].spare).error) return true;
  }

  // 8) เกณฑ์ทหารที่ชายแดนที่ถูกคุกคามที่สุด (เฉพาะเมื่อเลี้ยงทหารเพิ่มไหว)
  const foodOk = (season().id !== 'autumn' || f.food > troopsOf(id) * 0.15 + 30) && aiCanFeed(id, ACT.recruit.troopsGain);
  if (foodOk && f.food >= ACT.recruit.foodCost + 10 && f.gold >= recruitGoldCost(id)) {
    const border = mine.filter(r => aiIsBorder(id, r));
    const r = (border.length ? border : mine).slice().sort((a, b) => (aiThreat(id, b) - b.troops) - (aiThreat(id, a) - a.troops))[0];
    if (!Cmd.recruit(id, r.id).error) return true;
  }

  // 9) รีดภาษี
  const avgUnrest = mine.reduce((s, r) => s + r.unrest, 0) / mine.length;
  if (f.gold < 30 && avgUnrest < 45 && !Cmd.tax(id).error) return true;

  return false;
}

function aiIntrigue(id, rushTarget) {
  const f = F(id);
  const enemies = aliveMain().filter(o => o !== id && !f.espionageTargetsUsed.includes(o));
  if (!enemies.length) return false;
  let target = rushTarget && enemies.includes(rushTarget) ? rushTarget : enemies.slice().sort((a, b) => rel(id, a) - rel(id, b))[0];
  if (isAllied(id, target) && target !== rushTarget) {
    const others = enemies.filter(o => !isAllied(id, o));
    if (!others.length) return false;
    target = others.sort((a, b) => rel(id, a) - rel(id, b))[0];
  }
  const s = season().id;
  const tRegions = regionsOf(target);
  const tries = [];
  if (s === 'autumn' || s === 'winter') tries.push(['burnGranary', { faction: target }]);
  const walled = tRegions.filter(r => r.wall >= 2 && r.wallSabotagedTurns === 0).sort((a, b) => b.wall - a.wall)[0];
  if (walled) tries.push(['sabotageWall', { region: walled.id }]);
  if (f.gold >= 140) tries.push(['assassinate', { faction: target }]);
  const hot = tRegions.slice().sort((a, b) => b.unrest - a.unrest)[0];
  const rumorPartner = aliveMain().filter(o => o !== id && o !== target && !f.espionageTargetsUsed.includes(o))
    .sort((a, b) => (isAllied(target, b) - isAllied(target, a)) || rel(target, b) - rel(target, a))[0];
  const tail = [];
  if (hot) tail.push(['inciteRevolt', { region: hot.id }]);
  if (rumorPartner) tail.push(['spreadRumors', { faction: target, faction2: rumorPartner }]);
  if (chance(0.5)) tail.reverse();
  tries.push(...tail, ['burnGranary', { faction: target }]);
  for (const [type, opts] of tries) {
    if (f.gold < espionageCost(id, type).gold + 30) continue;
    const r = Cmd.espionage(id, type, opts);
    if (!r.error) return true;
  }
  return false;
}

function aiDiplomacy(id, memo) {
  const f = F(id);
  const friends = aliveMain().filter(o => o !== id && rel(id, o) >= 10 && !isAllied(id, o))
    .sort((a, b) => rel(id, b) - rel(id, a));
  for (const o of friends) {
    if (memo.proposed) break;
    if (o === G.player && F(id).offerCooldown > 0) continue;
    if (o === G.player && G.pendingOffers.some(x => x.from === id)) continue;
    if (!Cmd.checkAlliance(id, o)) { memo.proposed = true; Cmd.proposeAlliance(id, o); return true; }
  }
  // บรรณาการให้ตระกูลที่อยากผูกมิตร (ยังไม่ถึงเกณฑ์) หรือพันธมิตรที่ความสัมพันธ์เริ่มจืดจาง
  const candidates = aliveMain().filter(o => o !== id && rel(id, o) >= -20 && rel(id, o) < 40 && G.throneHolder !== o)
    .sort((a, b) => rel(id, b) - rel(id, a));
  const t = candidates[0];
  if (t && f.gold >= ACT.diplomacy.tribute.goldCost + 60 && !Cmd.tribute(id, t).error) return true;
  return false;
}
