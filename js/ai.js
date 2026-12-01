// AI ของตระกูลคอมพิวเตอร์ — ลำดับความสำคัญตามข้อ 8.2 ใน docs/RULES.md
'use strict';

/* global ADV, REP, COUNCIL_ROLES, repTier, isolationIfLost, advisorActive, getVisibleRegionInfo, attackMult, matchupOf, TAC, ATTACK_TACTICS, DEFENSE_STANCES, tacticDiff, effectiveWall, G, F, R, REGION, REGION_IDS, THRONE_ID, FACTION, ACT, META, Cmd, season, diff, regionsOf, troopsOf,
   aliveMain, rel, isAllied, alliesOf, isNeutral, attackTargets, battlePreview, wallCost, recruitGoldCost,
   espionageCost, incomeOf, chance, rand, pick, clamp, abilityOf, heroesAt, heroesOf, HERO_RULES, GEAR */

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
  if (id === 'undead' && season().id === 'autumn') w.siege *= 2.5;           // ก่อนเข้าหน้าหนาว ล้อมหนักมาก (คนตายไม่หิว)
  if (id === 'human') {                                                      // อ่านจำนวนทหารก่อนเลือก
    if (aiRatio(id, toId, Math.floor(R(fromId).troops * 0.8), false) > 1.6) w.assault += 0.25; else w.flank += 0.2;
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
    if (id === 'dwarf' && (r.wall === 0 || r.fortBrokenTurns > 0)) { w.ambush += w.hold; w.hold = 0; }
    if (id === 'elf' && aiThreat(id, r) > r.troops * 2) w.scorched += 0.5;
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

function aiTakeTurn(id) {
  const memo = { betrayRoll: {}, proposed: false };
  const d = diff();
  aiHeroUpkeep(id);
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
}

function aiAct(id, memo, d) {
  const f = F(id), p = FACTION[id].ai;
  const mine = regionsOf(id);
  if (!mine.length) return false;
  const aggr = clamp(p.aggression * d.aiAggressionMult, 0, 1.5);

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
  // แรงต้านทั่วแผ่นดิน: ทันทีที่มีผู้ครองบัลลังก์ ตระกูลที่ไม่ใช่พันธมิตรหันมารุมผู้ครองและตีกันเองน้อยลง
  const CO = ADV.throneCoalition;
  const holder = G.throneHolder && G.throneHolder !== id && !isAllied(id, G.throneHolder) ? G.throneHolder : null;
  let coScale = holder ? 1 : 0;
  if (holder && G.difficulty === 'easy' && holder === G.player) coScale *= CO.easyScale;
  if (holder && repTier(holder) === 'honor') coScale *= 1 - REP.honor.coalitionReduction;
  const options = [];
  mine.forEach(src => {
    if (src.capturedThisTurn || src.troops < 40) return;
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
      const send = Math.floor(src.troops * rand(0.75, 0.85));
      const ratio = aiRatio(id, t.target, send, t.betrayal);
      const base = isNeutral(tr.owner) ? 1.25 : 1.40;
      const need = base / (0.6 + 0.6 * aggr);
      if (ratio < need) return;
      let s = Math.min(ratio, 3) * 40 + tr.baseGold;
      if (holder && tr.owner === holder) {
        s += CO.threatWeight * coScale;
        if (t.target === THRONE_ID) s += (CO.threatWeight + 30) * coScale;
        s += CO.supplyCutBonus * isolationIfLost(holder, t.target) * coScale; // ตัดสายเสบียงผู้ครองบัลลังก์
      } else if (holder && !isNeutral(tr.owner)) s *= 1 - CO.infightReduction * coScale;
      if (t.target === THRONE_ID) s += 40;
      if (!isNeutral(tr.owner)) s -= rel(id, tr.owner) / 4;
      options.push({ from: src.id, to: t.target, send, s, ratio });
    });
  });
  options.sort((a, b) => b.s - a.s);
  if (options.length) {
    const o = options[0];
    // Hero นำทัพเฉพาะศึกที่ได้เปรียบชัด (แพ้แล้วเสี่ยงบาดเจ็บ/ตายถาวร)
    const leaders = o.ratio >= 1.7 ? heroesAt(o.from, id).map(h => h.id) : [];
    if (!Cmd.attack(id, o.from, o.to, o.send, chooseAttackTactic(id, o.from, o.to), { heroes: leaders }).error) return true;
  }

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
    const r = (border.length ? border : cities).slice().sort((a, b) => (aiThreat(id, b) - b.troops) - (aiThreat(id, a) - a.troops))[0];
    if (r && !Cmd.recruit(id, r.id).error) return true;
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
