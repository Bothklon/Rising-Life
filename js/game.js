// กลไกหลักของเกม: สถานะ, การรบ, เศรษฐกิจ, การทูต, เหตุการณ์ และ AI
'use strict';

let G = null;

const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pairKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

const NEIGHBORS = REGIONS.map(() => []);
EDGES.forEach(([a, b]) => { NEIGHBORS[a].push(b); NEIGHBORS[b].push(a); });

// ---------- สร้างเกมใหม่ ----------
function newGame(playerId) {
  const houses = {};
  HOUSES.forEach(h => {
    houses[h.id] = {
      ...h, gold: 150, food: 120, influence: 30, alive: true,
      lordAlive: true, isPlayer: h.id === playerId,
    };
  });
  const regions = REGIONS.map(r => ({
    ...r, owner: 'neutral', unrest: 10,
  }));
  HOUSES.forEach(h => { regions[h.seat].owner = h.id; regions[h.extra].owner = h.id; });

  const rel = {};
  HOUSES.forEach(a => HOUSES.forEach(b => {
    if (a.id < b.id) rel[pairKey(a.id, b.id)] = randInt(-10, 20);
  }));

  G = {
    turn: 0, player: playerId, houses, regions, rel,
    alliances: {}, ap: CONFIG.apPerTurn,
    throneHolder: null, throneCount: 0,
    log: [], over: false, result: null, pendingOffers: [],
  };
  log(`📜 ยุคแห่งความวุ่นวายเริ่มต้น กษัตริย์องค์สุดท้ายสวรรคตโดยไร้รัชทายาท นครบัลลังก์ว่างลง...`, 'big');
  log(`คุณคือ ${houses[playerId].lord} แห่ง${houses[playerId].name} — ${houses[playerId].motto}`);
  return G;
}

// ---------- ตัวช่วย ----------
function log(text, cls = '') { G.log.unshift({ text, cls, turn: G.turn }); if (G.log.length > 200) G.log.pop(); }
function season() { return SEASONS[G.turn % 4]; }
function year() { return Math.floor(G.turn / 4) + 1; }
function house(id) { return id === 'neutral' ? NEUTRAL : G.houses[id]; }
function regionsOf(id) { return G.regions.filter(r => r.owner === id); }
function troopsOf(id) { return regionsOf(id).reduce((s, r) => s + r.troops, 0); }
function getRel(a, b) { return a === b ? 100 : (G.rel[pairKey(a, b)] ?? 0); }
function addRel(a, b, d) { if (a === b || a === 'neutral' || b === 'neutral') return; const k = pairKey(a, b); G.rel[k] = clamp((G.rel[k] ?? 0) + d, -100, 100); }
function isAllied(a, b) { return !!G.alliances[pairKey(a, b)]; }
function setAlliance(a, b, v) { if (v) G.alliances[pairKey(a, b)] = true; else delete G.alliances[pairKey(a, b)]; }
function aliveHouses() { return Object.values(G.houses).filter(h => h.alive); }

function incomeOf(id) {
  const h = G.houses[id]; const s = season();
  let gold = 0, food = 0;
  regionsOf(id).forEach(r => {
    const eff = 1 - r.unrest / 200;
    gold += r.gold * s.gold * eff;
    food += r.food * s.food * eff;
  });
  if (h.trait === 'gold') gold *= 1.3;
  const troops = troopsOf(id);
  const upFood = troops * CONFIG.foodPerTroop * s.upkeep;
  const upGold = troops * CONFIG.goldPerTroop;
  const influence = 2 + regionsOf(id).length * 0.5 + (G.regions[6].owner === id ? 5 : 0);
  return {
    gold: Math.round(gold - upGold), food: Math.round(food - upFood),
    influence: Math.round(influence), grossGold: Math.round(gold), grossFood: Math.round(food),
    upGold: Math.round(upGold), upFood: Math.round(upFood),
  };
}

function strengthAtk(id, troops) {
  const h = G.houses[id];
  return troops * (h && h.trait === 'atk' ? 1.15 : 1) * (h && !h.lordAlive ? 0.9 : 1);
}
function strengthDef(region) {
  const h = G.houses[region.owner];
  let m = 1.1 + 0.3 * region.fort + (region.capital ? 0.15 : 0);
  if (h && h.trait === 'def') m += 0.25;
  return region.troops * m;
}

// ---------- การรบ ----------
// คืนค่า {win, atkLoss, defLoss, plunder}
function battle(attackerId, fromId, toId, amount) {
  const from = G.regions[fromId], to = G.regions[toId];
  const defenderId = to.owner;
  amount = clamp(Math.floor(amount), 1, from.troops - 1);
  from.troops -= amount;

  const A = strengthAtk(attackerId, amount) * rand(0.8, 1.2);
  const D = Math.max(1, strengthDef(to)) * rand(0.8, 1.2);
  const att = house(attackerId), def = house(defenderId);
  const res = { win: false, atkLoss: 0, defLoss: 0, plunder: 0, defenderId };

  if (defenderId !== 'neutral') addRel(attackerId, defenderId, -30);
  if (isAllied(attackerId, defenderId)) betray(attackerId, defenderId);

  if (A > D) {
    res.win = true;
    res.atkLoss = Math.min(amount - 1, Math.round(amount * clamp(0.55 * D / A, 0.05, 0.9)));
    res.defLoss = to.troops;
    const survivors = amount - res.atkLoss;
    to.troops = Math.max(1, survivors);
    to.owner = attackerId;
    to.unrest = 40;
    if (to.fort > 0 && Math.random() < 0.3) to.fort--;
    if (defenderId !== 'neutral') {
      const taken = Math.round(Math.min(def.gold * 0.25, 30 + to.gold * 2));
      def.gold -= taken;
      res.plunder = taken * (att.trait === 'plunder' ? 2 : 1);
      att.gold += res.plunder;
    } else if (att.trait === 'plunder') {
      res.plunder = to.gold * 2; att.gold += res.plunder;
    }
    log(`⚔️ ${att.sigil} ${att.name} ยึด <b>${to.name}</b> จาก${def.name}! (เสียทหาร ${res.atkLoss}${res.plunder ? `, ปล้นได้ ${res.plunder} ทอง` : ''})`,
      attackerId === G.player ? 'good' : defenderId === G.player ? 'bad' : '');
    checkElimination(defenderId);
  } else {
    res.atkLoss = amount;
    res.defLoss = Math.min(to.troops - 1, Math.round(to.troops * clamp(0.5 * A / D, 0.05, 0.9)));
    to.troops = Math.max(1, to.troops - res.defLoss);
    // ผู้รอดชีวิตบางส่วนถอยกลับ
    const back = Math.round(amount * rand(0.1, 0.3));
    from.troops += back; res.atkLoss -= back;
    log(`🛡️ ${def.sigil} ${def.name} ต้านทัพ${att.name}ที่ <b>${to.name}</b> ได้สำเร็จ (ผู้บุกเสีย ${res.atkLoss}, ผู้ตั้งรับเสีย ${res.defLoss})`,
      attackerId === G.player ? 'bad' : defenderId === G.player ? 'good' : '');
  }
  return res;
}

function betray(traitor, victim) {
  setAlliance(traitor, victim, false);
  const t = G.houses[traitor];
  t.influence = Math.max(0, t.influence - 30);
  Object.keys(G.houses).forEach(o => { if (o !== traitor) addRel(traitor, o, -15); });
  addRel(traitor, victim, -60);
  log(`🗡️ การทรยศ! ${t.name} หักหลังพันธมิตร ${G.houses[victim].name} ทั่วทั้งแผ่นดินต่างประณาม`, 'big');
}

function checkElimination(id) {
  if (id === 'neutral') return;
  const h = G.houses[id];
  if (h.alive && regionsOf(id).length === 0) {
    h.alive = false;
    Object.keys(G.alliances).forEach(k => { if (k.split('|').includes(id)) delete G.alliances[k]; });
    log(`💀 ${h.sigil} ${h.name} ล่มสลาย! ธงของพวกเขาถูกเผาเป็นเถ้าธุลี`, 'big');
  }
}

function moveTroops(fromId, toId, amount) {
  const from = G.regions[fromId], to = G.regions[toId];
  amount = clamp(Math.floor(amount), 1, from.troops - 1);
  from.troops -= amount; to.troops += amount;
}

// ---------- การกระทำของผู้เล่น (ใช้ AP) ----------
const Actions = {
  canAct() { return !G.over && G.ap > 0; },

  march(fromId, toId, amount) {
    const from = G.regions[fromId], to = G.regions[toId];
    if (!this.canAct() || from.owner !== G.player || !NEIGHBORS[fromId].includes(toId) || from.troops < 2) return false;
    G.ap--;
    if (to.owner === G.player) {
      moveTroops(fromId, toId, amount);
      log(`🚶 เคลื่อนทัพ ${amount} นายจาก ${from.name} ไป ${to.name}`);
    } else {
      battle(G.player, fromId, toId, amount);
    }
    return true;
  },

  recruit(regionId, amount) {
    const r = G.regions[regionId], h = G.houses[G.player];
    const cost = amount * CONFIG.recruitCost;
    if (!this.canAct() || r.owner !== G.player || amount < 1 || h.gold < cost) return false;
    G.ap--; h.gold -= cost; r.troops += amount; r.unrest = clamp(r.unrest + 10, 0, 100);
    log(`🪖 เกณฑ์ทหาร ${amount} นายที่ ${r.name} (−${cost} ทอง)`);
    return true;
  },

  fortify(regionId) {
    const r = G.regions[regionId], h = G.houses[G.player];
    if (!this.canAct() || r.owner !== G.player || r.fort >= 3) return false;
    const cost = CONFIG.fortCost[r.fort];
    if (h.gold < cost) return false;
    G.ap--; h.gold -= cost; r.fort++;
    log(`🏰 เสริมกำแพง ${r.name} เป็นระดับ ${r.fort} (−${cost} ทอง)`);
    return true;
  },

  feast(regionId) {
    const r = G.regions[regionId], h = G.houses[G.player];
    if (!this.canAct() || r.owner !== G.player || h.gold < CONFIG.feastCost) return false;
    G.ap--; h.gold -= CONFIG.feastCost; r.unrest = clamp(r.unrest - 35, 0, 100); h.influence += 3;
    log(`🍖 จัดงานเลี้ยงที่ ${r.name} ชาวเมืองโห่ร้องสรรเสริญ (ความไม่สงบ −35)`);
    return true;
  },

  tax() {
    const h = G.houses[G.player];
    if (!this.canAct()) return false;
    const rs = regionsOf(G.player);
    const g = rs.reduce((s, r) => s + CONFIG.taxGold + Math.round(r.gold * 0.5), 0);
    G.ap--; h.gold += g; rs.forEach(r => { r.unrest = clamp(r.unrest + 18, 0, 100); });
    log(`💰 รีดภาษีพิเศษได้ ${g} ทอง แต่ราษฎรเริ่มก่นด่า (ความไม่สงบ +18 ทุกดินแดน)`, 'warn');
    return true;
  },

  gift(target) {
    const h = G.houses[G.player];
    if (!this.canAct() || h.gold < CONFIG.giftCost) return false;
    G.ap--; h.gold -= CONFIG.giftCost; addRel(G.player, target, 15);
    log(`🎁 ส่งบรรณาการแด่${G.houses[target].name} (ความสัมพันธ์ +15)`);
    return true;
  },

  proposeAlliance(target) {
    const h = G.houses[G.player], t = G.houses[target];
    if (!this.canAct() || h.influence < CONFIG.allianceInfluence || isAllied(G.player, target)) return null;
    G.ap--; h.influence -= CONFIG.allianceInfluence;
    const chance = aiAllianceChance(target, G.player);
    if (Math.random() < chance) {
      setAlliance(G.player, target, true); addRel(G.player, target, 10);
      log(`🤝 ${t.name} ตอบรับการเป็นพันธมิตร!`, 'good');
      return true;
    }
    addRel(G.player, target, -5);
    log(`✋ ${t.name} ปฏิเสธข้อเสนอพันธมิตร`, 'bad');
    return false;
  },

  marriage(target) {
    const h = G.houses[G.player], t = G.houses[target];
    if (!this.canAct() || h.influence < CONFIG.marriageInfluence) return null;
    G.ap--; h.influence -= CONFIG.marriageInfluence;
    const chance = clamp(0.35 + getRel(G.player, target) / 150, 0.1, 0.95);
    if (Math.random() < chance) {
      addRel(G.player, target, 40); setAlliance(G.player, target, true);
      log(`💍 งานอภิเษกระหว่าง${h.name}และ${t.name}! สองตระกูลผูกพันเป็นพันธมิตร`, 'good');
      return true;
    }
    addRel(G.player, target, -10);
    log(`💔 ${t.name} ปฏิเสธการอภิเษกอย่างเย็นชา`, 'bad');
    return false;
  },

  breakAlliance(target) {
    if (!isAllied(G.player, target)) return false;
    setAlliance(G.player, target, false); addRel(G.player, target, -25);
    log(`📜 คุณยกเลิกพันธมิตรกับ${G.houses[target].name} อย่างเป็นทางการ`, 'warn');
    return true;
  },

  sabotage(target) {
    const h = G.houses[G.player], t = G.houses[target];
    if (!this.canAct() || h.gold < CONFIG.sabotageCost) return null;
    G.ap--; h.gold -= CONFIG.sabotageCost;
    const chance = 0.55 + (h.trait === 'spy' ? 0.2 : 0);
    if (Math.random() < chance) {
      const lost = Math.round(t.food * 0.5);
      t.food -= lost;
      log(`🕯️ สายลับเผายุ้งฉางของ${t.name} เสบียงสูญไป ${lost}`, 'good');
      return true;
    }
    addRel(G.player, target, -25);
    log(`⛓️ สายลับถูกจับได้ในดินแดน${t.name}! ความสัมพันธ์เสื่อมทราม`, 'bad');
    return false;
  },

  assassinate(target) {
    const h = G.houses[G.player], t = G.houses[target];
    if (!this.canAct() || h.gold < CONFIG.assassinCost || !t.lordAlive) return null;
    G.ap--; h.gold -= CONFIG.assassinCost;
    const chance = 0.3 + (h.trait === 'spy' ? 0.2 : 0);
    if (Math.random() < chance) {
      t.lordAlive = false; t.influence = Math.max(0, t.influence - 30);
      regionsOf(target).forEach(r => { r.unrest = clamp(r.unrest + 25, 0, 100); });
      log(`☠️ ${t.lord} สิ้นใจกลางงานเลี้ยงด้วยยาพิษ! ${t.name} ระส่ำระสาย`, 'big');
      return true;
    }
    addRel(G.player, target, -50);
    if (isAllied(G.player, target)) betray(G.player, target);
    log(`🗡️ มือสังหารล้มเหลวและสารภาพว่าถูกส่งมาโดยคุณ! ${t.name} ประกาศความแค้น`, 'bad');
    return false;
  },
};

// ---------- AI ----------
function aiAllianceChance(aiId, otherId) {
  const r = getRel(aiId, otherId);
  const myPower = troopsOf(aiId), other = troopsOf(otherId);
  let c = 0.25 + r / 120;
  if (other > myPower * 1.5) c += 0.15;          // กลัวคนแข็งแกร่ง
  if (G.regions[6].owner === otherId) c -= 0.2;   // ไม่อยากช่วยผู้ครองบัลลังก์
  return clamp(c, 0.05, 0.9);
}

function aiTurn(id) {
  const h = G.houses[id];
  if (!h.alive) return;
  const mine = regionsOf(id);
  const border = mine.filter(r => NEIGHBORS[r.id].some(n => G.regions[n].owner !== id));
  const interior = mine.filter(r => !border.includes(r));

  // 1) ระงับความไม่สงบ
  mine.forEach(r => { if (r.unrest > 65 && h.gold > CONFIG.feastCost + 40) { h.gold -= CONFIG.feastCost; r.unrest -= 35; } });

  // 2) เคลื่อนทหารจากด้านในไปชายแดน
  interior.forEach(r => {
    if (r.troops > 10 && border.length) {
      const dest = border.filter(b => NEIGHBORS[r.id].includes(b.id)).sort((a, b) => a.troops - b.troops)[0];
      if (dest) moveTroops(r.id, dest.id, r.troops - 5);
    }
  });

  // 3) เกณฑ์ทหารที่ชายแดนที่ถูกคุกคามมากที่สุด
  const threat = r => NEIGHBORS[r.id].reduce((s, n) => {
    const nr = G.regions[n];
    return nr.owner !== id && nr.owner !== 'neutral' && !isAllied(id, nr.owner) ? s + nr.troops : s;
  }, 0) - r.troops;
  const targets = (border.length ? border : mine).slice().sort((a, b) => threat(b) - threat(a));
  const winter = G.turn % 4 === 3;
  if (targets.length && h.gold > 60 && (h.food > 40 || !winter)) {
    const spend = Math.floor((h.gold - 40) * 0.5);
    const n = Math.floor(spend / CONFIG.recruitCost);
    if (n > 0) { h.gold -= n * CONFIG.recruitCost; targets[0].troops += n; }
  }

  // 4) เสริมป้อม (ถ้ารวย)
  if (h.gold > 220) {
    const r = targets.find(r => r.fort < 3);
    if (r) { h.gold -= CONFIG.fortCost[r.fort]; r.fort++; }
  }

  // 5) โจมตี
  let attacks = 0;
  const maxAttacks = winter ? 1 : 2;
  const options = [];
  border.forEach(r => NEIGHBORS[r.id].forEach(n => {
    const t = G.regions[n];
    if (t.owner === id) return;
    if (t.owner !== 'neutral' && isAllied(id, t.owner)) return;
    const avail = r.troops - Math.max(5, Math.round(threat(r) * 0.3));
    if (avail < 10) return;
    const ratio = strengthAtk(id, avail) / Math.max(1, strengthDef(t));
    let score = ratio + (t.capital ? 0.6 : 0) + t.gold / 40;
    if (t.owner === 'neutral') score += 0.2;
    if (t.owner !== 'neutral') score -= getRel(id, t.owner) / 100;
    if (G.throneHolder && t.owner === G.throneHolder && G.throneCount >= 2) score += 0.8; // หยุดผู้กำลังจะชนะ
    options.push({ from: r.id, to: n, avail, ratio, score });
  }));
  options.sort((a, b) => b.score - a.score);
  for (const o of options) {
    if (attacks >= maxAttacks) break;
    const from = G.regions[o.from], to = G.regions[o.to];
    if (from.owner !== id || to.owner === id || from.troops < 12) continue;
    const avail = Math.min(o.avail, from.troops - 3);
    if (strengthAtk(id, avail) / Math.max(1, strengthDef(to)) < (to.owner === 'neutral' ? 1.25 : 1.4)) continue;
    battle(id, o.from, o.to, avail);
    attacks++;
    if (!h.alive) return;
  }

  // 6) การทูต/แผนการลับ
  const others = aliveHouses().filter(o => o.id !== id);
  // ทรยศถ้าความสัมพันธ์ต่ำ
  others.forEach(o => {
    if (isAllied(id, o.id) && getRel(id, o.id) < -10 && Math.random() < 0.5) {
      setAlliance(id, o.id, false); addRel(id, o.id, -20);
      log(`📜 ${h.name} ยกเลิกพันธมิตรกับ${o.name}`, o.id === G.player ? 'bad' : '');
    }
  });
  if (Math.random() < 0.25 && h.influence >= 20) {
    const o = pick(others);
    if (o && !isAllied(id, o.id)) {
      if (o.id === G.player) {
        if (getRel(id, o.id) > 15) G.pendingOffers.push({ from: id, type: 'alliance' });
      } else if (Math.random() < aiAllianceChance(o.id, id)) {
        h.influence -= 20; setAlliance(id, o.id, true); addRel(id, o.id, 10);
        log(`🤝 ${h.name} และ${o.name} ลงนามเป็นพันธมิตร`);
      }
    }
  }
  if (Math.random() < 0.12 && h.gold > CONFIG.assassinCost + 50) {
    const enemies = others.filter(o => o.lordAlive && getRel(id, o.id) < -30);
    const t = enemies.length ? pick(enemies) : null;
    if (t) {
      h.gold -= CONFIG.assassinCost;
      if (Math.random() < 0.25 + (h.trait === 'spy' ? 0.2 : 0)) {
        t.lordAlive = false; t.influence = Math.max(0, t.influence - 30);
        regionsOf(t.id).forEach(r => { r.unrest = clamp(r.unrest + 25, 0, 100); });
        log(`☠️ ${t.lord} แห่ง${t.name} ถูกลอบสังหาร! ไม่มีผู้ใดรู้ว่าใครอยู่เบื้องหลัง...`, t.id === G.player ? 'bad' : 'big');
      } else {
        addRel(id, t.id, -30);
        log(`🗡️ จับมือสังหารได้ในราชสำนัก${t.name} — เป็นคนของ${h.name}!`, t.id === G.player ? 'warn' : '');
      }
    }
  }
}

// ---------- ระหว่างฤดู ----------
function upkeep() {
  aliveHouses().forEach(h => {
    const inc = incomeOf(h.id);
    h.gold = Math.max(0, h.gold + inc.gold);
    h.food += inc.food;
    h.influence += inc.influence;
    if (h.food < 0) {
      const lossFrac = clamp(-h.food / Math.max(1, troopsOf(h.id) * CONFIG.foodPerTroop * 2), 0.05, 0.3);
      let lost = 0;
      regionsOf(h.id).forEach(r => { const l = Math.floor(r.troops * lossFrac); r.troops = Math.max(1, r.troops - l); lost += l; r.unrest = clamp(r.unrest + 10, 0, 100); });
      h.food = 0;
      log(`🥀 ความอดอยากในดินแดน${h.name}! ทหารหนีทัพ ${lost} นาย`, h.isPlayer ? 'bad' : '');
    }
    // ผู้สืบทอดขึ้นครองเมื่อลอร์ดตาย
    if (!h.lordAlive && Math.random() < 0.5) {
      h.lordAlive = true;
      h.lord = pick(['ลอร์ด', 'ท่านหญิง', 'เจ้าชาย', 'เจ้าหญิง']) + pick(['ธนา', 'พิมพ์ลดา', 'กฤษณ์', 'นภัส', 'ศิวัช', 'ปรางค์', 'ภูริ', 'มณีรัตน์']) + ' ' + h.name.replace('ตระกูล', '');
      log(`👑 ${h.lord} ขึ้นเป็นประมุขคนใหม่ของ${h.name}`, h.isPlayer ? 'good' : '');
    }
  });

  // ความไม่สงบ & กบฏ
  G.regions.forEach(r => {
    if (r.owner === 'neutral') { r.troops = Math.min(r.troops + 2, 80); return; }
    r.unrest = clamp(r.unrest - 5, 0, 100);
    if (r.unrest >= 75 && Math.random() < (r.unrest - 60) / 100) {
      const owner = r.owner;
      const rebels = Math.round(r.troops * 0.5 + 15);
      if (rebels > strengthDef(r)) {
        r.owner = 'neutral'; r.troops = rebels; r.unrest = 20;
        log(`🔥 ประชาชนที่ ${r.name} ลุกฮือขับไล่${G.houses[owner].name}!`, owner === G.player ? 'bad' : '');
        checkElimination(owner);
      } else {
        r.troops = Math.max(1, r.troops - Math.round(rebels * 0.6)); r.unrest = 50;
        log(`🔥 กบฏที่ ${r.name} ถูกปราบลง แต่ทหารล้มตายไม่น้อย`, owner === G.player ? 'warn' : '');
      }
    }
  });

  // ความสัมพันธ์ค่อยๆ กลับสู่ศูนย์ พันธมิตรค่อยๆ ใกล้ชิด
  Object.keys(G.rel).forEach(k => {
    if (G.alliances[k]) G.rel[k] = clamp(G.rel[k] + 2, -100, 100);
    else G.rel[k] += G.rel[k] > 0 ? -1 : G.rel[k] < 0 ? 1 : 0;
  });
}

function randomEvent() {
  if (Math.random() > 0.4) return null;
  const p = G.houses[G.player];
  const mine = regionsOf(G.player);
  if (!mine.length) return null;
  const r = pick(mine);
  const events = [
    () => { const f = randInt(30, 60); p.food += f; return { title: 'ฤดูเก็บเกี่ยวอุดมสมบูรณ์', icon: '🌾', text: `ทุ่งนาที่ ${r.name} ให้ผลผลิตล้นยุ้ง ได้เสบียง +${f}` }; },
    () => { const l = Math.round(r.troops * 0.2); r.troops = Math.max(1, r.troops - l); return { title: 'โรคระบาด', icon: '🦠', text: `ไข้เลือดดำระบาดที่ ${r.name} ทหารเสียชีวิต ${l} นาย` }; },
    () => { const g = randInt(40, 90); p.gold += g; return { title: 'กองคาราวานพ่อค้า', icon: '🐫', text: `คาราวานจากแดนไกลผ่าน ${r.name} จ่ายค่าผ่านทาง ${g} ทอง` }; },
    () => { const l = Math.min(p.gold, randInt(20, 60)); p.gold -= l; return { title: 'โจรภูเขา', icon: '🏴', text: `โจรปล้นขบวนส่งภาษีใกล้ ${r.name} สูญทอง ${l}` }; },
    () => { const t = randInt(15, 35); r.troops += t; return { title: 'อัศวินพเนจร', icon: '🐴', text: `อัศวินพเนจรและบริวาร ${t} คนขอสวามิภักดิ์ที่ ${r.name}` }; },
    () => { r.unrest = clamp(r.unrest + 25, 0, 100); return { title: 'นักบวชปลุกระดม', icon: '🕯️', text: `นักบวชผู้คลั่งศรัทธาเทศนาต่อต้านคุณที่ ${r.name} (ความไม่สงบ +25)` }; },
    () => { p.influence += 15; return { title: 'กวีขับขาน', icon: '🎻', text: `บทเพลงสรรเสริญ${p.name}แพร่ไปทั่วแผ่นดิน (อิทธิพล +15)` }; },
    () => {
      const others = aliveHouses().filter(h => h.id !== G.player);
      if (!others.length) return null;
      const o = pick(others); addRel(G.player, o.id, -15);
      return { title: 'ข่าวลือในราชสำนัก', icon: '🗣️', text: `มีคนปล่อยข่าวลือว่าคุณดูหมิ่น${o.name} (ความสัมพันธ์ −15)` };
    },
  ];
  if (season().name === 'เหมันต์') {
    events.push(() => { const f = Math.round(p.food * 0.25); p.food -= f; return { title: 'พายุหิมะ', icon: '🌨️', text: `พายุหิมะถล่มเส้นทางเสบียง สูญเสียอาหาร ${f}` }; });
  }
  return pick(events)();
}

function updateThrone() {
  const owner = G.regions[6].owner;
  if (owner === 'neutral') { G.throneHolder = null; G.throneCount = 0; return; }
  if (owner === G.throneHolder) G.throneCount++;
  else {
    G.throneHolder = owner; G.throneCount = 1;
    log(`👑 ${G.houses[owner].name} ยึดครองนครบัลลังก์! หากครองไว้ได้ ${CONFIG.throneHoldToWin} ฤดู จะได้ขึ้นครองราชย์`, 'big');
  }
}

function checkGameOver() {
  const p = G.houses[G.player];
  if (!p.alive) return endGame('lose', `${p.name}ถูกลบออกจากประวัติศาสตร์ ไม่มีใครจดจำชื่อของคุณอีกต่อไป`);
  if (G.throneHolder && G.throneCount >= CONFIG.throneHoldToWin) {
    const w = G.houses[G.throneHolder];
    if (w.isPlayer) return endGame('win', `${p.lord} ขึ้นครองราชบัลลังก์แห่งอัสดง! ยุคใหม่ของ${p.name}เริ่มต้นขึ้น`);
    return endGame('lose', `${w.lord} แห่ง${w.name} ขึ้นครองบัลลังก์ คุณต้องคุกเข่าหรือตาย...`);
  }
  const alive = aliveHouses();
  if (alive.length === 1 && alive[0].isPlayer) return endGame('win', `ทุกตระกูลล้วนล่มสลาย ${p.name}คือผู้ปกครองเพียงหนึ่งเดียว`);
  if (G.turn >= CONFIG.maxTurns) {
    const ranked = alive.slice().sort((a, b) => score(b.id) - score(a.id));
    if (ranked[0].isPlayer) return endGame('win', `สิบห้าปีแห่งสงครามสิ้นสุด สภาขุนนางเลือก${p.name}ซึ่งทรงอำนาจที่สุดขึ้นครองบัลลังก์`);
    return endGame('lose', `สภาขุนนางเลือก${ranked[0].name}ขึ้นครองบัลลังก์ คุณพ่ายแพ้ทางการเมือง`);
  }
  return false;
}

function score(id) {
  const h = G.houses[id];
  return regionsOf(id).length * 50 + troopsOf(id) + h.gold * 0.3 + h.influence + (G.regions[6].owner === id ? 150 : 0);
}

function endGame(result, text) {
  G.over = true; G.result = { result, text };
  log((result === 'win' ? '🏆 ' : '☠️ ') + text, 'big');
  return true;
}

// จบฤดูของผู้เล่น -> AI เดิน -> ค่าบำรุง -> ฤดูถัดไป
function endTurn() {
  if (G.over) return { events: [] };
  const order = aliveHouses().filter(h => !h.isPlayer).map(h => h.id).sort(() => Math.random() - 0.5);
  order.forEach(id => { if (!G.over) aiTurn(id); });
  if (checkGameOver()) return { events: [] };
  upkeep();
  updateThrone();
  G.turn++;
  G.ap = CONFIG.apPerTurn;
  if (checkGameOver()) return { events: [] };
  const s = season();
  log(`${s.icon} ฤดู${s.name} ปีที่ ${year()} เริ่มต้น`, 'season');
  if (s.name === 'เหมันต์') log('❄️ เหมันต์มาเยือน — ไร่นาไม่ให้ผลผลิต และทหารกินเสบียงมากขึ้น', 'warn');
  const events = [];
  const ev = randomEvent();
  if (ev) { events.push(ev); log(`${ev.icon} ${ev.title}: ${ev.text}`); }
  return { events };
}

// ---------- บันทึก/โหลด ----------
const SAVE_KEY = 'asdong-throne-save-v1';
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); return true; } catch (e) { return false; } }
function loadGame() { try { const s = localStorage.getItem(SAVE_KEY); if (!s) return false; G = JSON.parse(s); return true; } catch (e) { return false; } }
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
