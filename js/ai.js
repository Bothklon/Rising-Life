// AI ของตระกูลคอมพิวเตอร์ — ลำดับความสำคัญตามข้อ 8.2 ใน docs/RULES.md
'use strict';

/* global ADV, REP, COUNCIL_ROLES, repTier, isolationIfLost, advisorActive, getVisibleRegionInfo, attackMult, matchupOf, TAC, ATTACK_TACTICS, DEFENSE_STANCES, tacticDiff, effectiveWall, G, F, R, REGION, REGION_IDS, THRONE_ID, FACTION, ACT, META, Cmd, season, diff, regionsOf, troopsOf,
   aliveMain, rel, isAllied, alliesOf, isNeutral, attackTargets, battlePreview, wallCost, recruitGoldCost,
   espionageCost, incomeOf, chance, rand, pick, clamp, abilityOf, heroesAt, heroesOf, HERO_RULES, GEAR,
   availableUnits, recruitCost, UNIT, unitSum, counterModifier, getIntelLevel, freeStrikeReady, troopsOf, citiesOf */

// ---------------------------------------------------------------- สิ่งที่ AI มองเห็น (ผ่านหมอกเหมือนผู้เล่น)
// AI อ่านข้อมูลเมืองของคนอื่นผ่าน getVisibleRegionInfo() เท่านั้น: ระดับ 1 ใช้ค่ากลางของช่วงทัพ ระดับ 0 ใช้ค่าเดาเฉลี่ย
const seen = (id, rid) => getVisibleRegionInfo(id, rid);
function aiDefenseEstimate(id, rid) {
  const info = seen(id, rid), owner = info.owner;
  const wall = info.level === 2 ? info.effWall : info.wall != null ? info.wall : 1;
  let m = 1.1 + 0.3 * wall + (REGION[rid].isThrone ? 0.15 : 0);
  if (!isNeutral(owner)) {
    m += FACTION[owner].bonuses.defenseMultBonus;
    if (F(owner).leaderDeadTurns > 0) m -= 0.1; // ข่าวประมุขตายเป็นที่รู้กันทั่ว
  }
  return info.troopsEst * m;
}
function aiRatio(id, rid, send, betrayal) {
  return (send * attackMult(id, betrayal)) / Math.max(1, aiDefenseEstimate(id, rid));
}

// ภัยคุกคามต่อเมือง = ทหารของตระกูลที่ไม่ใช่พันธมิตรในเมืองติดกัน (ฝ่ายอิสระไม่บุกใครก่อน)
function aiThreat(id, region) {
  let t = 0;
  REGION[region.id].neighbors.concat(REGION[region.id].seaNeighbors).forEach(n => {
    const o = R(n).owner;
    if (o !== id && !isNeutral(o) && !isAllied(id, o)) t += seen(id, n).troopsEst;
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
const UNIT_GOLD_UPKEEP_EST = 0.06; // ค่าบำรุงทองเฉลี่ยต่อทหาร 1 นาย (ราบ 0.05 · จู่โจม 0.07 · ยิง 0.06)
function aiCanFeed(id, extra) {
  const rs = regionsOf(id);
  const mult = FACTION[id].ai ? diff().aiIncomeMult : 1;
  const prod = rs.reduce((t, r) => t + REGION[r.id].baseFood * (1 - r.unrest * 0.005), 0) * 0.9 * mult;
  const troops = troopsOf(id) + extra;
  // คนตายไม่กินเสบียง — เพดานกองทัพจึงเป็นค่าบำรุงทอง: เกณฑ์เพิ่มเมื่อรายได้สุทธิหลังจ่ายค่าบำรุงทหารใหม่ยังเหลือพอ
  // เพดานเทียบเท่าเผ่าอื่น (ที่ถูกผลผลิตเสบียงจำกัด): ค่าบำรุงทองของทั้งกองต้องไม่เกินครึ่งหนึ่งของรายได้ทองรวม
  if (FACTION[id].traits.foodUpkeepMult === 0) {
    return troops * UNIT_GOLD_UPKEEP_EST * (FACTION[id].traits.goldUpkeepMult || 1) <= incomeOf(id).grossGold * 0.4;
  }
  if (prod < troops * 0.1 * 1.125) return false;
  if (season().id === 'winter') return F(id).food - ACT.recruit.foodCost > troops * 0.15;
  return true;
}

// ---------------------------------------------------------------- แผนรบของ AI (น้ำหนักจาก FACTION[id].ai.tactics)
function weightedPick(weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((t, [, w]) => t + w, 0);
  let x = rand(0, total);
  for (const [k, w] of entries) { if ((x -= w) <= 0) return k; }
  return entries.length ? entries[entries.length - 1][0] : null;
}

// เลือกแผนบุก: นิสัยตระกูล + เช็กพื้นฐาน · ง่าย = เลือกพลาดบ่อย
function chooseAttackTactic(id, fromId, toId) {
  const td = tacticDiff(), tr = R(toId);
  if (chance(td.aiBlunderChance)) return pick(ATTACK_TACTICS);
  // ฝ่ายอิสระปักหลักเสมอ และไม่มีเสบียงให้เผา: ล้อมไม่ได้ประโยชน์ ตีโอบแพ้ทาง จึงโหมตี
  if (isNeutral(tr.owner)) return 'assault';
  const info = seen(id, toId);
  // สายลับส่องเห็นแผนรับแล้ว: เลือกแผนที่ชนะทาง (ยากเชื่อเสมอ ปกติเชื่อ 75%)
  if (info.level === 2 && info.defenseStance && chance(td.counterPlayerMemory ? 1 : 0.75)) {
    const best = ATTACK_TACTICS.filter(t => matchupOf(t, info.defenseStance).tag === 'atk_win');
    if (best.length) return best.includes('flank') ? 'flank' : best[0];
  }
  const w = { ...FACTION[id].ai.tactics.attack };
  if ((info.wall || 0) >= 2) w.siege += 0.25;                               // ป้อมสูง → ล้อมตัดเสบียง
  // นิสัยเฉพาะเผ่า (aiProfile.tactics ใน JSON): ตัวคูณแผนตามฤดู · อ่านอัตรากำลังก่อนเลือกแผน
  const tp = FACTION[id].ai.tactics;
  const seasonal = tp.seasonAttackMult && tp.seasonAttackMult[season().id];
  if (seasonal) Object.entries(seasonal).forEach(([k, m]) => { w[k] = (w[k] || 0) * m; });
  if (tp.readRatio) {
    const above = aiRatio(id, toId, Math.floor(R(fromId).troops * 0.8), false) > tp.readRatio.threshold;
    Object.entries(above ? tp.readRatio.above : tp.readRatio.below).forEach(([k, add]) => { w[k] = (w[k] || 0) + add; });
  }
  if (season().id === 'winter') w.assault *= 0.6;                           // หน้าหนาวโหมตีเสียทหารเพิ่ม
  if (toId === THRONE_ID) w.siege *= 0.4;                                    // อยากยึดบัลลังก์จริง ไม่ใช่แค่ล้อม
  return weightedPick(w) || 'assault';
}

// ตั้งแผนรับที่เมืองชายแดน · ยาก = จำแผนบุกล่าสุดของผู้เล่นแล้วตั้งดักทาง
function aiUpdateStances(id) {
  const td = tacticDiff(), base = FACTION[id].ai.tactics.defense;
  const counterOf = { assault: 'ambush', flank: 'hold', siege: 'ambush' };
  regionsOf(id).forEach(r => {
    if (!aiIsBorder(id, r)) return;
    const w = { ...base };
    if (!td.allowScorched) w.scorched = 0;
    // นิสัยเฉพาะเผ่า (aiProfile.tactics): ไม่มีกำแพง → ย้ายน้ำหนักปักหลักไปแผนอื่น · ถูกคุกคามหนัก → แผนสิ้นหวัง
    const tp = FACTION[id].ai.tactics;
    if (tp.noWallStance && (r.wall === 0 || r.fortBrokenTurns > 0)) { w[tp.noWallStance] = (w[tp.noWallStance] || 0) + w.hold; w.hold = 0; }
    if (tp.desperateStance && aiThreat(id, r) > r.troops * tp.desperateStance.threatRatio) w[tp.desperateStance.stance] = (w[tp.desperateStance.stance] || 0) + tp.desperateStance.add;
    if (REGION[r.id].type === 'outpost') w.ambush += 0.6; // ค่ายซุ่ม = ซ่อนทัพจากข่าวชายแดน
    if (td.counterPlayerMemory && G.playerTactics.length && REGION[r.id].neighbors.some(n => R(n).owner === G.player)) {
      G.playerTactics.forEach((t, i) => { w[counterOf[t]] += i === G.playerTactics.length - 1 ? 1.5 : 0.75; });
    }
    const want = chance(td.aiBlunderChance) ? pick(DEFENSE_STANCES) : weightedPick(w);
    for (const st of [want, 'ambush', 'hold']) {
      if (st && !Cmd.checkStance(id, r.id, st)) { Cmd.setStance(id, r.id, st); break; }
    }
  });
}

// มรกต: จ้างทหารรับจ้างเข้าเมืองชายแดนที่ถูกคุกคามหนักสุด (ไม่ใช้แต้ม) เมื่อทองพอจ่ายค่าจ้างต่อ
function aiHireMercs(id) {
  const a = abilityOf(id, 'mercenaries');
  if (!a || F(id).gold < a.goldCost + a.upkeepGold * 2) return false;
  if (!aiCanFeed(id, a.troops)) return false; // v2: ทุกเผ่าจ้างได้ — จ้างเฉพาะเมื่อเลี้ยงไหวและถูกคุกคามจริง
  const r = regionsOf(id).filter(x => aiIsBorder(id, x)).map(x => ({ x, gap: aiThreat(id, x) - x.troops }))
    .filter(o => o.gap > 0).sort((p, q) => q.gap - p.gap)[0];
  return !!r && !Cmd.hireMercs(id, r.x.id).error;
}

// Hero: แต่งตั้งผู้สืบทอดแทนคนที่ตายเมื่อมีเงินเหลือ · ตีชุดประจำสายเมื่อทองล้น (0 AP ทั้งคู่)
function aiHeroUpkeep(id) {
  const f = F(id), c = HERO_RULES.successorCost;
  heroesOf(id, 'slain').filter(h => !h.succeededBy).forEach(h => {
    if (f.gold >= c.gold + 80 && f.influence >= c.influence + 10) Cmd.appointSuccessor(id, h.id);
  });
  if (f.doctrine && f.gold >= 260) {
    const g = Object.keys(GEAR).find(gid => !Cmd.checkCraft(id, gid));
    if (g) Cmd.craftGear(id, g);
  }
}

// ---------------------------------------------------------------- v2: สายพัฒนา ยูนิตผสม พิธีกรรม ค่าย Hero (เฟส 3)
// เลือกสายพัฒนาตามน้ำหนักนิสัยเผ่า (aiProfile.doctrineWeights) เมื่ออิทธิพลถึง
function aiChooseDoctrine(id) {
  const f = F(id), cost = FACTION[id].doctrineUnlockCost;
  if (f.doctrine || f.influence < cost.influence + 3) return false;
  const pickId = weightedPick(FACTION[id].ai.doctrineWeights);
  return !!pickId && !Cmd.unlockDoctrine(id, pickId).error;
}
// เลือกชนิดยูนิตที่จะเกณฑ์: ชนะทางกองศัตรูรอบเมือง (ที่มองเห็น) + ความคุ้มค่า + ยูนิตประจำสาย
function aiPickUnit(id, region) {
  const enemy = {};
  REGION[region.id].neighbors.forEach(n => {
    const o = R(n).owner;
    if (o === id || isAllied(id, o)) return;
    const info = seen(id, n);
    if (info.units) Object.entries(info.units).forEach(([k, v]) => { enemy[k] = (enemy[k] || 0) + v; });
    else if (info.level >= 1) enemy.vanguard = (enemy.vanguard || 0) + info.troopsEst * 0.6, enemy.raider = (enemy.raider || 0) + info.troopsEst * 0.2, enemy.ranged = (enemy.ranged || 0) + info.troopsEst * 0.2;
  });
  const f = F(id);
  const scored = availableUnits(id).map(k => {
    const u = UNIT[k], c = recruitCost(id, k);
    if (f.gold < c.gold || f.food < c.food + 5) return null;
    const counter = unitSum(enemy) ? counterModifier({ [k]: 1 }, enemy) : 0;
    const value = ((u.atk + u.def) * c.count) / Math.max(1, c.gold);
    return { k, s: value * (1 + counter * 2) * (u.doctrine ? 1.25 : 1) * rand(0.85, 1.15) };
  }).filter(Boolean).sort((a, b) => b.s - a.s);
  return scored.length ? scored[0].k : 'vanguard';
}
// พิธีกรรม: เมืองเราที่ร้อนระอุ/ถูกคุกคาม/ทัพบุกหลัก · เมืองศัตรูที่ติดกันและแข็งที่สุด
function aiRitual(id) {
  const rt = Cmd.ritualOf(id), f = F(id);
  if (!rt || f.ritualCooldown > 0 || f.influence < rt.costInfluence + 8) return false;
  const types = rt.effects.map(e => e.type);
  let target = null;
  if (rt.targetType === 'own_region') {
    const mine = regionsOf(id);
    if (types.includes('regionUnrest') && rt.effects.find(e => e.type === 'regionUnrest').amount < 0) target = mine.filter(r => r.unrest >= 45).sort((a, b) => b.unrest - a.unrest)[0];
    if (!target && types.includes('regionAtkBuff')) target = mine.filter(r => aiIsBorder(id, r) && r.troops >= 200 && !r.capturedThisTurn).sort((a, b) => b.troops - a.troops)[0];
    if (!target && types.includes('regionDefBuff')) target = mine.filter(r => aiThreat(id, r) > r.troops * 0.8).sort((a, b) => aiThreat(id, b) - aiThreat(id, a))[0];
  } else {
    const foes = REGION_IDS.map(R).filter(r => r.owner !== id && !isNeutral(r.owner) && !isAllied(id, r.owner) && getIntelLevel(id, r.id) >= 1
      && REGION[r.id].neighbors.some(n => R(n).owner === id));
    target = foes.sort((a, b) => seen(id, b.id).troopsEst - seen(id, a.id).troopsEst)[0];
  }
  return !!target && !Cmd.ritual(id, target.id).error;
}
// บุกฟรีจากค่ายที่ตั้งมาแล้ว (ไม่นับแต้ม)
function aiFreeStrikes(id, memo, d) {
  for (let i = 0; i < 4; i++) {
    const o = aiAttackOptions(id, memo, d, true)[0];
    if (!o || !aiLaunch(id, o)) return;
  }
}
// Hero ที่อยู่ด้านในขยับไปเมืองชายแดนที่ติดกัน (1 แต้ม)
function aiMoveHeroes(id) {
  const dist = aiDistanceToBorder(id);
  for (const h of heroesOf(id, 'active')) {
    if (!(dist[h.location] > 0)) continue;
    const step = REGION[h.location].neighbors.filter(n => R(n).owner === id && dist[n] < dist[h.location] && !Cmd.checkMoveHero(id, h.id, n))
      .sort((a, b) => R(b).troops - R(a).troops)[0];
    if (step && !Cmd.moveHero(id, h.id, step).error) return true;
  }
  return false;
}

function aiSkirmish(id) {
  const opts = [];
  regionsOf(id).forEach(src => {
    if (src.capturedThisTurn || src.troops < 80) return;
    attackTargets(id, src.id).forEach(t => {
      if (t.betrayal) return;
      const n = Math.min(Math.floor(src.troops * 0.3), 120);
      opts.push({ from: src.id, to: t.target, n, est: seen(id, t.target).troopsEst });
    });
  });
  const o = opts.sort((a, b) => a.est - b.est)[0];
  return !!o && !Cmd.attack(id, o.from, o.to, o.n, 'siege').error;
}

const LEADER_GAP = 2, LEADER_BONUS = 45, LEADER_INFIGHT = 0.5;
// ผู้นำที่ทิ้งห่าง: มีเมืองมากกว่าเผ่าอันดับ 2 ตั้งแต่ LEADER_GAP เมือง (ไม่ใช่ตัวเอง และไม่ใช่พันธมิตร)
function aiRunawayLeader(id) {
  const c = aliveMain().map(o => ({ o, n: citiesOf(o).length })).sort((a, b) => b.n - a.n);
  if (c.length < 2 || c[0].n - c[1].n < LEADER_GAP || c[0].o === id || isAllied(id, c[0].o)) return null;
  return c[0].o;
}
const AGGR_NEED_HI = 1.2, AGGR_NEED_SPAN = 0.25; // need = base × (1.2 − 0.25 × aggression)
const CAMPAIGN_NEED = 1.2;        // อัตรากำลังที่ต้องถึงก่อนตีเป้าตามแผน (ทุกเผ่าเท่ากัน)
const CAMPAIGN_SIEGE_FROM = 0.7;  // ต่ำกว่าเกณฑ์แต่ถึงค่านี้ → ล้อมทุบป้อมก่อน
// ---------- แผนยึดเมือง (เก็บใน F(id).aiPlan = { target, stage, since }) — แก้ปัญหา AI ไม่กล้าตีเมืองอิสระเพราะกำลังในเมืองเดียวไม่พอ
// เป้าหมาย: โหนดที่ไม่ใช่ของเรา/พันธมิตร ติดกับโหนดเรา · ให้คะแนนเมือง (นับชัยชนะแบบพิชิต) + ทอง − กำลังป้องกันที่ประเมินผ่านหมอก
// นครหลวงเป็นเป้าได้เมื่อเผ่าเรามีทหารรวมมากพอ · แผนหมดอายุใน 8 ฤดู กันค้างเป้าที่แข็งเกิน
// เปิดตามระดับความยาก (combatTactics.difficulty[x].aiCampaign) — ระดับโหด: AI ขยายดินแดนจริงจัง
function aiCampaign(id) {
  if (!tacticDiff().aiCampaign) return null;
  const f = F(id), p = f.aiPlan;
  const ok = p && R(p.target).owner !== id && !isAllied(id, R(p.target).owner) && R(p.stage).owner === id
    && REGION[p.stage].neighbors.includes(p.target) && G.turn - p.since < 8;
  if (ok) return p;
  const total = troopsOf(id);
  let best = null;
  regionsOf(id).forEach(src => REGION[src.id].neighbors.forEach(t => {
    const tr = R(t);
    if (tr.owner === id || (!isNeutral(tr.owner) && isAllied(id, tr.owner))) return;
    if (t === THRONE_ID && total < 900) return;
    const est = aiDefenseEstimate(id, t);
    const s = (REGION[t].type === 'city' ? 60 : 20) + tr.baseGold - est * 0.12 + src.troops * 0.05 + (t === THRONE_ID ? 60 : 0);
    if (!best || s > best.s) best = { target: t, stage: src.id, s };
  }));
  f.aiPlan = best ? { target: best.target, stage: best.stage, since: G.turn } : null;
  return f.aiPlan;
}

function aiTakeTurn(id) {
  const memo = { betrayRoll: {}, proposed: false };
  const d = diff();
  aiHeroUpkeep(id);
  aiChooseDoctrine(id);
  aiFreeStrikes(id, memo, d);
  aiUpdateStances(id);
  aiHireMercs(id);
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
  // ออร์ค: ฤดูไหนไม่ได้ออกรบ นักรบแยกฝูง → ใช้แต้มที่เหลือปะทะเล็ก ๆ (ล้อมด้วยทัพน้อย เสียน้อย)
  if (ap > 0 && F(id).alive && !G.over && FACTION[id].traits.idleDesertRate && !F(id).attackedThisTurn) aiSkirmish(id);
}

// ตัวเลือกการบุกทั้งหมดของ AI (onlyFree = เฉพาะการบุกฟรีจากค่ายที่พร้อม)
function aiAttackOptions(id, memo, d, onlyFree = false) {
  const f = F(id), p = FACTION[id].ai, mine = regionsOf(id);
  const aggr = clamp(p.aggression * d.aiAggressionMult, 0, 1.5);
  // แรงต้านทั่วแผ่นดิน: ทันทีที่มีผู้ครองบัลลังก์ ตระกูลที่ไม่ใช่พันธมิตรหันมารุมผู้ครองและตีกันเองน้อยลง
  const CO = ADV.throneCoalition;
  const holder = G.throneHolder && G.throneHolder !== id && !isAllied(id, G.throneHolder) ? G.throneHolder : null;
  let coScale = holder ? 1 : 0;
  if (holder && G.difficulty === 'easy' && holder === G.player) coScale *= CO.easyScale;
  if (holder && repTier(holder) === 'honor') coScale *= 1 - REP.honor.coalitionReduction;
  // รุมผู้นำ (กัน snowball): เผ่าที่ครองเมืองนำเผ่าที่ 2 ตั้งแต่ LEADER_GAP เมือง → เผ่าอื่นให้ค่าการตีเผ่านั้นมากขึ้น ตีกันเองน้อยลง
  const lead = aiRunawayLeader(id);
  let leadScale = lead ? 1 : 0;
  if (lead && G.difficulty === 'easy' && lead === G.player) leadScale *= CO.easyScale;
  const options = [];
  mine.forEach(src => {
    if (src.capturedThisTurn || src.troops < 40) return;
    if (onlyFree && !freeStrikeReady(id, src.id)) return;
    attackTargets(id, src.id).forEach(t => {
      const tr = R(t.target);
      // โหมดง่าย: ช่วงแรกของเกมไม่บุกเมืองผู้เล่นก่อน
      const grace = tacticDiff().playerGraceSeasons;
      if (grace && G.turn <= grace && tr.owner === G.player) return;
      if (t.sea && !FACTION[id].bonuses.freeSeaCrossing && f.gold < META.seaCrossingCost) return;
      if (t.betrayal) {
        const victim = tr.owner;
        const victimNearWin = G.throneHolder === victim && G.throneHoldSeasons >= 2;
        if (memo.betrayRoll[victim] === undefined) {
          memo.betrayRoll[victim] = victimNearWin || (rel(id, victim) < 10 && chance(p.betrayal * d.aiBetrayalMult));
        }
        if (!memo.betrayRoll[victim]) return;
      }
      // ส่งทัพพอดีกับเป้า (เป้าเล็ก/ค่ายว่างไม่ต้องทิ้งเมืองต้นทาง) แต่ไม่เกิน 85%
      const maxSend = Math.floor(src.troops * rand(0.75, 0.85));
      const est = aiDefenseEstimate(id, t.target) / Math.max(0.5, attackMult(id, t.betrayal));
      const send = clamp(Math.ceil(est * 2.2), Math.min(maxSend, 40), maxSend);
      const ratio = aiRatio(id, t.target, send, t.betrayal);
      const base = isNeutral(tr.owner) ? 1.25 : 1.40;
      // แผนยึดเมือง: เกณฑ์เดียวกันทุกเผ่า (นิสัยก้าวร้าวมีผลกับการบุกฉวยโอกาสเท่านั้น)
      const plan = f.aiPlan, isPlan = !!plan && plan.target === t.target && plan.stage === src.id;
      // นิสัยก้าวร้าวลดเกณฑ์ได้ไม่เกิน ~25% (เดิม base/(0.6+0.6·aggr) ทำให้ออร์คบุกที่ 1.10 เท่า ขณะคนแคระ 1.44 → ออร์คกลืนทั้งแผนที่)
      const need = isPlan ? CAMPAIGN_NEED : base * (AGGR_NEED_HI - AGGR_NEED_SPAN * Math.min(aggr, 1));
      if (ratio < need) {
        // รวมพลแล้วยังไม่พอ: ล้อมตัดเสบียงทุบป้อมก่อน (ป้อมพัง 1 ฤดู + ปะทะแล้วได้ข่าวชัด) แล้วค่อยตีจริงฤดูหน้า
        if (isPlan && ratio >= CAMPAIGN_SIEGE_FROM && tr.wall > 0 && !tr.fortBrokenTurns && !onlyFree) {
          options.push({ from: src.id, to: t.target, send: Math.floor(src.troops * 0.6), s: 25 + tr.baseGold, ratio, tactic: 'siege' });
        }
        return;
      }
      let s = Math.min(ratio, 3) * 40 + tr.baseGold;
      if (holder && tr.owner === holder) {
        s += CO.threatWeight * coScale;
        if (t.target === THRONE_ID) s += (CO.threatWeight + 30) * coScale;
        s += CO.supplyCutBonus * isolationIfLost(holder, t.target) * coScale; // ตัดสายเสบียงผู้ครองบัลลังก์
      } else if (holder && !isNeutral(tr.owner)) s *= 1 - CO.infightReduction * coScale;
      if (lead) { if (tr.owner === lead) s += LEADER_BONUS * leadScale; else if (!isNeutral(tr.owner)) s *= 1 - LEADER_INFIGHT * leadScale; }
      if (t.target === THRONE_ID) s += 40;
      if (isPlan) s += 40; // เป้าหมายตามแผนที่รวมพลมาแล้ว
      // Type B: ค่ายช่องเขาและแลนด์มาร์กเป็นฐานหน้า (บุกฟรี ปิดเส้นทาง) · หอคอยมองไกล · ท่าเรือได้ทอง
      const tst = REGION[t.target];
      if (tst.chokepoint) s += 25 + (aiIsBorder(id, tr) ? 10 : 0);
      if (tst.type === 'landmark') s += 20;
      if (tst.type === 'city') s += 15; // เมืองนับเข้าชัยชนะแบบพิชิต
      if (!isNeutral(tr.owner)) s -= rel(id, tr.owner) / 4;
      options.push({ from: src.id, to: t.target, send, s, ratio });
    });
  });
  return options.sort((a, b) => b.s - a.s);
}
// ยิงคำสั่งบุก: เลือกยูนิตตามแผน และให้ Hero นำทัพเฉพาะศึกที่ได้เปรียบชัด (แพ้แล้วเสี่ยงบาดเจ็บ/ตายถาวร)
function aiLaunch(id, o) {
  const leaders = o.ratio >= 1.7 ? heroesAt(o.from, id).map(h => h.id) : [];
  return !Cmd.attack(id, o.from, o.to, o.send, o.tactic || chooseAttackTactic(id, o.from, o.to), { heroes: o.tactic === 'siege' ? [] : leaders }).error;
}

function aiAct(id, memo, d) {
  const f = F(id), p = FACTION[id].ai;
  const mine = regionsOf(id);
  if (!mine.length) return false;

  // 0.5) พระราชโองการ (เมื่อครองนครหลวงอัสดง)
  if (R(THRONE_ID).owner === id && f.decreeCooldown === 0) {
    const throne = R(THRONE_ID);
    const D = ADV.royalDecrees.list;
    let pick1 = null, opts = {};
    if (aiThreat(id, throne) > throne.troops * 0.8 && f.food >= D.royalLevy.foodCost + 20) pick1 = 'royalLevy';
    else if (f.gold < 120) pick1 = 'imperialTax';
    else {
      // ตราหน้าตระกูลที่คุกคามเราหนักที่สุด (ประเมินผ่านหมอก)
      const foes = aliveMain().filter(o => o !== id && !isAllied(id, o) && F(o).brandedTurns === 0).map(o => ({
        o, w: regionsOf(id).reduce((t, r) => t + REGION[r.id].neighbors.filter(n => R(n).owner === o).reduce((a, n) => a + seen(id, n).troopsEst, 0), 0),
      })).sort((a, b) => b.w - a.w);
      if (foes.length && foes[0].w > 0) { pick1 = 'brandTraitor'; opts = { faction: foes[0].o }; } else pick1 = 'imperialTax';
    }
    if (pick1 && !Cmd.decree(id, pick1, opts).error) return true;
  }

  // 0.6) แต่งตั้งที่ปรึกษาแทนตำแหน่งว่าง (แม่ทัพก่อน)
  for (const role of ['general', 'treasurer', 'spymaster']) {
    if (f.council[role].status === 'vacant' && f.gold >= ADV.council.recruitGoldCost + 40 && !Cmd.appointAdvisor(id, role).error) return true;
  }

  // 1) ดับความวุ่นวาย
  if (f.gold >= ACT.feast.goldCost) {
    const hot = mine.filter(r => r.unrest >= 60).sort((a, b) => b.unrest - a.unrest)[0];
    if (hot && !Cmd.feast(id, hot.id).error) return true;
  }

  // 2+3) บุกโจมตี (รวมคะแนนรุมผู้ครองบัลลังก์)
  const rushTarget = G.throneHolder && G.throneHolder !== id && G.throneHoldSeasons >= 1 ? G.throneHolder : null;
  const options = aiAttackOptions(id, memo, d);
  options.sort((a, b) => b.s - a.s);
  if (options.length) {
    const o = options[0];
    // Hero นำทัพเฉพาะศึกที่ได้เปรียบชัด (แพ้แล้วเสี่ยงบาดเจ็บ/ตายถาวร)
    if (aiLaunch(id, o)) return true;
  }

  // 3.5) พิธีกรรมประจำสาย
  if (aiRitual(id)) return true;

  // 4) แผนลับ
  if (chance(p.intrigue * d.aiAggressionMult * 0.5)) {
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

  // 6.5) แผนยึดเมือง: รวมพลที่โหนดต้นทางของเป้าหมาย (ข้ามหลายฤดู) จนกำลังพอแล้วการบุกด้านบนจะเลือกเอง
  const plan = aiCampaign(id);
  if (plan) {
    const donors = mine.filter(r => r.id !== plan.stage && !r.capturedThisTurn && REGION[r.id].neighbors.includes(plan.stage))
      .map(r => ({ r, spare: r.troops - Math.max(40, Math.round(aiThreat(id, r) * 0.9)) })).filter(x => x.spare >= 60).sort((a, b) => b.spare - a.spare);
    if (donors.length && !Cmd.move(id, donors[0].r.id, plan.stage, donors[0].spare).error) return true;
  }

  // 7) ย้ายทหารจากด้านในไปชายแดน
  const dist = aiDistanceToBorder(id);
  const interior = mine.filter(r => dist[r.id] > 0 && !r.capturedThisTurn && r.troops - 20 >= 80).sort((a, b) => b.troops - a.troops);
  for (const r of interior) {
    const step = REGION[r.id].neighbors.filter(n => R(n).owner === id && dist[n] < dist[r.id])
      .sort((a, b) => aiThreat(id, R(b)) - aiThreat(id, R(a)))[0];
    if (step && !Cmd.move(id, r.id, step, r.troops - 20).error) return true;
  }

  // 7b) รวมทัพไปยังเมืองที่จ่อนครหลวงอัสดง (หรือเสริมนครหลวงอัสดงถ้าครองอยู่)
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
    const cities = mine.filter(r => REGION[r.id].type === 'city' && !r.isolated); // เกณฑ์ได้เฉพาะในเมือง
    const border = cities.filter(r => aiIsBorder(id, r));
    // มีแผนยึดเมืองและโหนดรวมพลเป็นเมือง: เกณฑ์ที่นั่นก่อน
    const stageCity = plan && cities.find(r => r.id === plan.stage);
    const r = stageCity || (border.length ? border : cities).slice().sort((a, b) => (aiThreat(id, b) - b.troops) - (aiThreat(id, a) - a.troops))[0];
    if (r && (!Cmd.recruit(id, r.id, aiPickUnit(id, r)).error || !Cmd.recruit(id, r.id).error)) return true;
  }

  // 8.5) ขยับผู้บัญชาการไปแนวหน้า
  if (aiMoveHeroes(id)) return true;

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
  const tRegions = regionsOf(target).map(r => ({ r, info: seen(id, r.id) }));
  const tries = [];
  // สายลับสอดแนม: ราคาเบา ส่องเมืองที่ติดกันซึ่งยังเห็นไม่ชัด (เน้นนครหลวงอัสดงและเมืองรวย)
  const scoutable = regionsOf(id).flatMap(own => attackTargets(id, own.id).map(t => t.target))
    .filter((rid, i, arr) => arr.indexOf(rid) === i && seen(id, rid).level < 2 && !isAllied(id, R(rid).owner))
    .sort((a, b) => (b === THRONE_ID) - (a === THRONE_ID) || R(b).baseGold - R(a).baseGold);
  if (scoutable.length && chance(0.4)) tries.push(['scout', { region: scoutable[0] }]);
  if (s === 'autumn' || s === 'winter') tries.push(['burnGranary', { faction: target }]);
  const walled = tRegions.filter(x => (x.info.wall || 0) >= 2).sort((a, b) => b.info.wall - a.info.wall)[0];
  if (walled) tries.push(['sabotageWall', { region: walled.r.id }]);
  if (f.gold >= 140) tries.push(['assassinate', { faction: target }]);
  // เก็บแม่ทัพของศัตรูที่อยู่ติดกันก่อนเปิดศึกใหญ่
  if (advisorActive(target, 'general') && f.gold >= ADV.council.assassinate.goldCost + 60 && (target === rushTarget || chance(0.2))) tries.unshift(['assassinateAdvisor', { faction: target, role: 'general' }]);
  // ปลุกปั่นเมืองที่รู้ว่าวุ่นวายที่สุด ถ้าไม่รู้ก็เลือกเมืองที่เห็นอยู่
  const hot = tRegions.filter(x => x.info.level >= 1).sort((a, b) => (b.info.unrest || 0) - (a.info.unrest || 0))[0];
  const rumorPartner = aliveMain().filter(o => o !== id && o !== target && !f.espionageTargetsUsed.includes(o))
    .sort((a, b) => (isAllied(target, b) - isAllied(target, a)) || rel(target, b) - rel(target, a))[0];
  const tail = [];
  // เพลิงสุริยา: ยุยงกบฏไร้ธงที่เมืองติดชายแดนซึ่งทหารน้อย แล้วตามไปตีเมืองที่ว่าง
  if (abilityOf(id, 'flaglessRevolt')) {
    const soft = tRegions.filter(x => x.info.level >= 1 && REGION[x.r.id].neighbors.some(n => R(n).owner === id))
      .sort((p, q) => (p.info.troopsEst || 999) - (q.info.troopsEst || 999))[0];
    if (soft) tries.unshift(['inciteRevolt', { region: soft.r.id }]);
  }
  if (hot) tail.push(['inciteRevolt', { region: hot.r.id }]);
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
