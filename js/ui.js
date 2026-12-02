// ส่วนติดต่อผู้ใช้: หน้าเริ่ม, HUD, แผนที่ SVG, แผงคำสั่งเมือง, หน้าต่างต่าง ๆ
'use strict';

/* global ADV, REP, COUNCIL_ROLES, REP_TIER_NAME, repTier, advisorActive, freeScoutAvailable, getVisibleRegionInfo, getIntelLevel, FOG, defenseMult, TAC, ATTACK_TACTICS, DEFENSE_STANCES, effectiveStance, matchupOf, tacticLossMults, tacticAttackMult, DATA, META, ACT, FACTION, MAIN_IDS, REGION, REGION_IDS, THRONE_ID, EVENT, ESPIONAGE_TYPES, ESPIONAGE_LABEL,
   G, F, R, Cmd, newGame, endSeason, loadGame, readSave, saveGame, season, year, diff, regionsOf, troopsOf, aliveMain,
   rel, isAllied, alliesOf, isNeutral, factionName, shortName, incomeOf, attackTargets, moveTargets,
   MapRenderer, nodeStandeeSVG, campBadgesSVG, suggestArmy, takeProportional, UNIT, isCamp,
   battlePreview, seaCost, abilityOf, recruitGoldCost, recruitCost, maxAlliancesOf, consumeLegacySaveNotice, heroesAt, heroesOf, heroById, HeroArt, DOCTRINE, unitSum, HERO_RULES, wallCost, espionageCost, espionageChance, effectiveWall, defenseMult,
   resolveEvent, eventChoiceEnabled, eventSubject, ranking, score, checkConquest, seasonIcon,
   icon, FACTION_ICON, ICON_PATHS, powerChartHTML, bindPowerChart, clamp */

// ---------------------------------------------------------------- ชุดสี Imperial War Table
// สีเผ่าสำหรับหน้าจอ (แทนสีใน JSON) — fill = พื้นเหรียญ/ตรา, edge = ขอบและตัวอักษรเข้ม
// v2: สีพื้นตรา = palette.primary ของเผ่า · ขอบ = เฉดเข้มของสีเดียวกัน (secondary/trim ใช้กับหุ่น Hero ในเฟส 2)
const darkenHex = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('');
// ฝ่ายอิสระ: สี/ขอบจาก DATA.neutralFactions[].color / edge
const NEUTRAL_LIST = Object.values(DATA.neutralFactions);
const THEME = {
  fill: {
    ...Object.fromEntries(DATA.factions.map(f => [f.id, f.palette.primary])),
    ...Object.fromEntries(NEUTRAL_LIST.map(n => [n.id, n.color])),
  },
  edge: {
    ...Object.fromEntries(DATA.factions.map(f => [f.id, darkenHex(f.palette.primary, 0.42)])),
    ...Object.fromEntries(NEUTRAL_LIST.map(n => [n.id, n.edge || darkenHex(n.color, 0.42)])),
  },
  map: {
    parch: '#E8D8B5', parchEdge: '#CBB489', ink: '#2E241B', inkMuted: '#5A4A38', sea: '#4A6B82',
    gold: '#9E824C', crown: '#D4A017', danger: '#E05252', warn: '#E39A4B',
    ringMove: '#1F7A4D', ringAttack: '#9E1F1F', ringBetray: '#C2410C', select: '#7A5600',
  },
};
const fcolor = id => THEME.fill[id] || '#847B6E';
// สีพื้นเขตแดนที่ต่างจากสีตรา (ตั้งใน JSON: factions[].territory / neutralFactions[].territory) · ไม่ตั้ง = สีตรา โปร่ง .38
const TERRITORY_FILL = Object.fromEntries([...DATA.factions, ...NEUTRAL_LIST].filter(f => f.territory).map(f => [f.id, f.territory]));
const fedge = id => THEME.edge[id] || '#4A443C';

// ---------------------------------------------------------------- แผนรบ: ไอคอน คำอธิบาย และสิ่งที่ผู้เล่นรู้
const TACTIC_ICON = { assault: 'sword', flank: 'bow', siege: 'camp', hold: 'shield', ambush: 'bolt', scorched: 'torch' };
const STANCE_SHORT_NAME = { hold: 'ปักหลัก', ambush: 'ซุ่มตีสวน', scorched: 'ทิ้งเมือง' };
const TACTIC_SHORT = {
  assault: 'พลัง +15% เสียทหารมาก', flank: 'เสียทหารน้อย', siege: 'ไม่ยึดเมือง เผาเสบียง/ป้อม',
  hold: 'ป้อม ×1.5 · ได้เปรียบตีโอบ', ambush: 'ชนะทางโหมตีและล้อม', scorched: 'ถอย 65% กับดักไฟ ตีกลับ',
};
const TACTIC_DESC = {
  assault: 'โหมตีแตกหัก: พลังบุก +15% แต่เสียทหารเพิ่ม 30% · แพ้ทางซุ่มตีสวน (−20%) · หน้าหนาวเสียทหารเพิ่มอีก 15%',
  flank: 'ตีโอบคุมเชิง: เสียทหารน้อย · ชนะทางซุ่มตีสวน (+25%) · เสียเปรียบปักหลักเล็กน้อย (−5%)',
  siege: 'ล้อมตัดเสบียง: ไม่ยึดเมือง (เว้นทหารฝ่ายรับตายหมด) · ถ้าพลังล้อมถึง 65% ของฝ่ายรับ: เผาเสบียง −45 ไม่สงบ +15 ป้อมพัง 1 ฤดู · ชนะทางปักหลัก (+25%) · แพ้ทางซุ่มตีสวน (−20%)',
  hold: 'ปักหลักหลังกำแพง: โบนัสป้อม ×1.5 ตั้งรับ +10% เสียทหารน้อยลง · ได้เปรียบตีโอบ · แพ้ทางล้อมตัดเสบียง',
  ambush: 'ซุ่มตีสวนกลับ: ใช้ป้อมได้ 70% ตั้งรับ +10% · ชนะทางโหมตีและล้อม · แพ้ทางตีโอบ',
  scorched: 'ทิ้งเมืองเผาเสบียง: ถอยทหาร 65% (อิทธิพล −5) เมืองไม่มีผลผลิต 2 ฤดู · ผู้บุกติดกับดักไฟ (โหมตี 50% ตีโอบ 40% ล้อม 30%) แล้วทัพที่ถอยตีกลับทันที',
};
const TAG_UI = { atk_win: ['ชนะทาง', 'v-strong'], def_win: ['แพ้ทาง', 'v-weak'], neutral: ['สูสี', 'v-even'] };
// แผนรับที่ผู้เล่นรู้: เมืองตัวเอง / ฝ่ายอิสระ (ปักหลักเสมอ) / เมืองที่สอดแนมแล้ว
function knownStance(rid) {
  return getVisibleRegionInfo(G.player, rid).defenseStance;
}
// สิ่งที่ผู้เล่นเห็นของเมือง (ผ่านหมอก) — ใช้แทนการอ่าน R(rid) ตรง ๆ ทุกที่ที่เป็นเมืองของคนอื่น
const view = rid => getVisibleRegionInfo(G.player, rid);
const INTEL_LABEL = ['หมอกทึบ', 'ข่าวชายแดน', 'ข่าวชัด'];
// พลังป้องกันที่ผู้เล่นประเมินได้: ข่าวชัด = ตัวเลขจริง · ข่าวชายแดน = ช่วงจากขนาดทัพ · หมอก = ไม่รู้
function defenseView(rid, attacker, betrayal, stance) {
  const v = view(rid), r = R(rid);
  let mult;
  if (v.level === 2) mult = defenseMult(r, attacker, betrayal, stance);
  else {
    const fm = stance && TAC.defense[stance] && TAC.defense[stance].fortMult != null ? TAC.defense[stance].fortMult : 1;
    const fd = stance && TAC.defense[stance] && TAC.defense[stance].flatDef ? TAC.defense[stance].flatDef : 0;
    mult = 1.1 + 0.3 * (v.wall != null ? v.wall : 1) * fm + (REGION[rid].isThrone ? 0.15 : 0) + fd;
    if (!isNeutral(v.owner)) { mult += FACTION[v.owner].bonuses.defenseMultBonus; if (F(v.owner).leaderDeadTurns > 0) mult -= 0.1; }
  }
  const lo = v.troopsMin != null ? v.troopsMin * mult : null;
  const hi = v.troopsMax != null ? v.troopsMax * mult : null;
  return { level: v.level, mult, est: Math.round(v.troopsEst * mult), lo: lo && Math.round(lo), hi: hi && Math.round(hi), info: v };
}
function verdictOf(ratio) { return ratio >= 1.35 ? 'strong' : ratio >= 1.05 ? 'edge' : ratio >= 0.8 ? 'even' : 'weak'; }
function stanceHint(owner) {
  if (isNeutral(owner)) return 'ลอร์ดอิสระปักหลักหลังกำแพงเสมอ';
  const t = FACTION[owner].ai.tactics;
  const likely = Object.entries(t.defense).filter(([, v]) => v >= 0.25).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${TAC.defense[k].name} ${Math.round(v * 100)}%`).join(' · ');
  return `${FACTION[owner].shortName}มักตั้ง ${likely} — ${t.note}`;
}

const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const signed = v => `<span class="delta ${v >= 0 ? 'good' : 'bad'}">${v >= 0 ? '+' : ''}${v}</span>`;
const emblem = (id, size = 40) => `<span class="emblem" style="background:${fcolor(id)};box-shadow:inset 0 0 0 2px ${fedge(id)};width:${size}px;height:${size}px">${icon(FACTION_ICON[id])}</span>`;
const VERDICT = { strong: ['ได้เปรียบมาก', 'v-strong'], edge: ['ได้เปรียบเล็กน้อย', 'v-edge'], even: ['สูสี / เสี่ยงสูง', 'v-even'], weak: ['เสียเปรียบหนัก', 'v-weak'] };
const verdictTag = v => `<span class="verdict ${VERDICT[v][1]}">${VERDICT[v][0]}</span>`;
const isMobile = () => window.matchMedia('(max-width: 899px)').matches;


// ---------------------------------------------------------------- ซูม/เลื่อนแผนที่ (pinch, ลาก, ล้อเมาส์)
const MapView = {
  full: { x: 40, y: 40, w: 920, h: 900 },
  st: null,              // { cx, cy, s } — จุดกึ่งกลางจอ (หน่วยแผนที่) และพิกเซลต่อหน่วยแผนที่
  vb: null,
  pointers: new Map(),
  start: null,
  moved: false,
  svg: () => $('#map'),
  // ใช้กรอบของพื้นที่แผนที่ (ไม่เอียง) — กระดาน 2.5D เอียงด้วย CSS 3D ทำให้กรอบของ <svg> เองหดตามมุมมอง
  rect: () => MapView.svg().parentElement.getBoundingClientRect(),
  // ส่วนของจอที่ HUD/แผงคำสั่งบังอยู่ (px) — ใช้จัดแผนที่ให้อยู่ในพื้นที่ที่มองเห็นจริง
  insets() {
    if (isMobile()) {
      const tut = $('#tut'); // การ์ดบทเรียนบังด้านบนของจอ
      const tutH = tut && !tut.classList.contains('hidden') ? tut.offsetHeight + 4 : 0;
      return { top: 60 + tutH, right: 8, bottom: UI.sheetHeight() + 8, left: 8 };
    }
    const collapsed = $('#sheet').classList.contains('collapsed');
    const lg = $('#legend'); // ป้ายใครเป็นใคร: เลื่อนแผนที่หลบเมื่อกางอยู่
    const lw = lg && !lg.classList.contains('hidden') && UI.legendOpen ? lg.offsetWidth + 28 : 0;
    return { top: 64, right: collapsed ? 76 : 344, bottom: 12, left: Math.max(72, lw) };
  },
  fitScale() {
    const r = MapView.rect(), i = MapView.insets();
    return Math.min((r.width - i.left - i.right) / MapView.full.w, (r.height - i.top - i.bottom) / MapView.full.h);
  },
  // จำกัดซูม และไม่ให้เลื่อนจนเห็นพื้นว่างนอกขอบกระดาษ (เมื่อแผนที่ใหญ่กว่าพื้นที่ที่มองเห็น)
  clamp(st) {
    const f = MapView.full, fs = MapView.fitScale();
    const s = clamp(st.s, Math.min(fs * 0.8, 0.3), Math.max(fs * 4, 2.4));
    const r = MapView.rect(), i = MapView.insets();
    const axis = (c, elSize, lo, hi, start, len) => {
      const vis = (elSize - lo - hi) / s;                 // ขนาดพื้นที่มองเห็น (หน่วยแผนที่)
      const off = (lo + (elSize - lo - hi) / 2 - elSize / 2) / s; // ระยะจากกลางจอถึงกลางพื้นที่มองเห็น
      const vc = c + off;
      const vcc = vis >= len ? start + len / 2 : clamp(vc, start + vis / 2, start + len - vis / 2);
      return vcc - off;
    };
    return { s, cx: axis(st.cx, r.width, i.left, i.right, f.x, f.w), cy: axis(st.cy, r.height, i.top, i.bottom, f.y, f.h) };
  },
  set(st) { MapView.st = MapView.clamp(st); MapView.apply(); },
  apply() {
    const r = MapView.rect();
    if (!r.width || !MapView.st) return;
    const { cx, cy, s } = MapView.st;
    const w = r.width / s, h = r.height / s;
    MapView.vb = { x: cx - w / 2, y: cy - h / 2, w, h };
    MapView.svg().setAttribute('viewBox', `${MapView.vb.x.toFixed(1)} ${MapView.vb.y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
    MapView.updateZoomClass();
  },
  // Semantic zoom: สลับคลาสตามขนาดจริงบนจอ เพื่อไม่ให้ตัวหนังสือตีกัน
  updateZoomClass() {
    const s = MapView.st ? MapView.st.s : 1;
    const z = s < 0.55 ? 'far' : s >= 1.0 ? 'near' : 'mid';
    ['far', 'mid', 'near'].forEach(c => MapView.svg().classList.toggle(`zoom-${c}`, c === z));
  },
  toMap(clientX, clientY, st = MapView.st) {
    const r = MapView.rect();
    return { x: st.cx + (clientX - r.left - r.width / 2) / st.s, y: st.cy + (clientY - r.top - r.height / 2) / st.s };
  },
  // ซูมโดยให้จุดใต้ (clientX, clientY) อยู่กับที่ — f > 1 คือซูมเข้า
  zoomAt(clientX, clientY, f, base = MapView.st) {
    const p = MapView.toMap(clientX, clientY, base);
    const r = MapView.rect();
    const s = MapView.clamp({ ...base, s: base.s * f }).s;
    MapView.set({ s, cx: p.x - (clientX - r.left - r.width / 2) / s, cy: p.y - (clientY - r.top - r.height / 2) / s });
  },
  visibleCenter() {
    const r = MapView.rect(), i = MapView.insets();
    return { x: r.left + i.left + (r.width - i.left - i.right) / 2, y: r.top + i.top + (r.height - i.top - i.bottom) / 2 };
  },
  zoomCenter(f) { const c = MapView.visibleCenter(); MapView.zoomAt(c.x, c.y, f); },
  // วางจุด (mx, my) ของแผนที่ไว้กลางพื้นที่ที่มองเห็น ที่สเกล s
  centerOn(mx, my, s) {
    const r = MapView.rect(), c = MapView.visibleCenter();
    MapView.set({ s, cx: mx - (c.x - r.left - r.width / 2) / s, cy: my - (c.y - r.top - r.height / 2) / s });
  },
  reset() { if (MapView.rect().width) MapView.centerOn(500, 490, MapView.fitScale()); },
  // มือถือ: ซูมให้แผนที่เต็มความสูงที่มองเห็น แล้วเล็งไปที่เมืองหลวงของผู้เล่น
  focus(rid) {
    const r = MapView.rect(), i = MapView.insets();
    if (!r.width) return;
    const s = Math.max(MapView.fitScale(), (r.height - i.top - i.bottom) / MapView.full.h);
    MapView.centerOn(REGION[rid].x, REGION[rid].y, s);
  },
  // มุมเริ่มเกมบนมือถือแนวตั้ง: ใกล้กว่า focus() ราว 18% และจัดกึ่งกลางระหว่างเมืองหลวงกับดัสก์คราวน์
  focusStart(rid) {
    const r = MapView.rect(), i = MapView.insets();
    if (!r.width) return;
    const base = Math.max(MapView.fitScale(), (r.height - i.top - i.bottom) / MapView.full.h);
    const a = REGION[rid], t = REGION[THRONE_ID];
    MapView.centerOn((a.x + t.x) / 2, (a.y + t.y) / 2, base * 1.18);
  },
  init() {
    const svg = MapView.svg();
    svg.addEventListener('pointerdown', e => {
      MapView.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      MapView.moved = false;
      MapView.begin();
    });
    window.addEventListener('pointermove', e => {
      if (!MapView.pointers.has(e.pointerId)) return;
      MapView.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const st = MapView.start;
      if (!st) return;
      const pts = [...MapView.pointers.values()];
      const r = MapView.rect();
      if (pts.length >= 2 && st.dist) {
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const c = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        MapView.moved = true;
        const p0 = MapView.toMap(st.c.x, st.c.y, st.st);
        const s = MapView.clamp({ ...st.st, s: st.st.s * (d / Math.max(st.dist, 1)) }).s;
        MapView.set({ s, cx: p0.x - (c.x - r.left - r.width / 2) / s, cy: p0.y - (c.y - r.top - r.height / 2) / s });
      } else if (pts.length === 1) {
        const dx = pts[0].x - st.p.x, dy = pts[0].y - st.p.y;
        if (!MapView.moved && Math.hypot(dx, dy) < 8) return;
        MapView.moved = true;
        svg.classList.add('dragging');
        MapView.set({ ...st.st, cx: st.st.cx - dx / st.st.s, cy: st.st.cy - dy / st.st.s });
      }
    });
    const up = e => {
      if (!MapView.pointers.has(e.pointerId)) return;
      MapView.pointers.delete(e.pointerId);
      svg.classList.remove('dragging');
      MapView.begin();
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    svg.addEventListener('wheel', e => { e.preventDefault(); MapView.zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 1 / 1.15 : 1.15); }, { passive: false });
  },
  begin() {
    const pts = [...MapView.pointers.values()];
    if (!pts.length || !MapView.st) { MapView.start = null; return; }
    MapView.start = { st: { ...MapView.st }, p: pts[0] };
    if (pts.length >= 2) {
      MapView.start.dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      MapView.start.c = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
    }
  },
};

// ---------------------------------------------------------------- โครงแผนที่ (คงที่)
const SEA_PATH = 'M40 300 C 95 380, 105 560, 100 740 C 100 850, 160 870, 330 872 C 560 875, 700 870, 760 850 C 860 820, 900 760, 960 700 L 960 940 L 40 940 Z';

// เส้นทางถนนและทะเลจาก DATA (คีย์ = คู่เมืองเรียงตามตัวอักษร)
const ROUTES = (() => {
  const out = [];
  DATA.regions.forEach(a => {
    a.neighbors.forEach(n => { if (a.id < n) { const b = REGION[n]; out.push({ key: `${a.id}|${n}`, sea: false, d: `M${a.x} ${a.y} L${b.x} ${b.y}` }); } });
    a.seaNeighbors.forEach(n => {
      if (a.id < n) {
        const b = REGION[n];
        out.push({ key: `${a.id}|${n}`, sea: true, d: `M${a.x} ${a.y} C ${a.x - 10} ${a.y + 120}, ${a.x - 120} 905, ${a.x - 260} 905 L 190 905 C 95 905, 72 860, 72 760 L 72 500 C 72 420, ${b.x - 40} ${b.y}, ${b.x} ${b.y}` });
      }
    });
  });
  return out;
})();

// ขอบดินแดนแบบกระดาษฉีก: แบ่งแต่ละขอบเป็นช่วงสั้น ๆ แล้วเยื้องตั้งฉากแบบสุ่มคงที่
// สุ่มจากพิกัดปลายขอบที่เรียงแล้ว ขอบที่สองดินแดนใช้ร่วมกันจึงหยักเหมือนกันทุกจุด (ไม่มีรูรั่วระหว่างเขต)
function tornPath(poly) {
  const key = p => `${Math.round(p[0])},${Math.round(p[1])}`;
  const hash = str => { let h = 2166136261; for (let k = 0; k < str.length; k++) { h ^= str.charCodeAt(k); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x6D2B79F5) >>> 0; return (seed >>> 8) / 16777216; };
  const pts = [];
  for (let n = 0; n < poly.length; n++) {
    let P = poly[n], Q = poly[(n + 1) % poly.length];
    const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
    pts.push(P);
    if (len < 6) continue;
    // ทิศของขอบมาตรฐาน: จากจุดที่ key น้อยกว่าไปจุดที่มากกว่า แล้วกลับลำดับถ้าเดินสวนทาง
    const flip = key(P) > key(Q);
    const A = flip ? Q : P, B = flip ? P : Q;
    const r = rng(hash(key(A) + '|' + key(B)));
    const seg = Math.max(2, Math.round(len / 11));
    const nx = -(B[1] - A[1]) / len, ny = (B[0] - A[0]) / len;
    const mid = [];
    for (let k = 1; k < seg; k++) {
      const t = k / seg + (r() - 0.5) * 0.5 / seg;
      const amp = (r() - 0.5) * 4.2 * Math.min(1, (k / seg) * 6, ((seg - k) / seg) * 6);
      mid.push([A[0] + (B[0] - A[0]) * t + nx * amp, A[1] + (B[1] - A[1]) * t + ny * amp]);
    }
    pts.push(...(flip ? mid.reverse() : mid));
  }
  return 'M' + pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L') + ' Z';
}

// เขตแดนแบบ power diagram (Voronoi ถ่วงน้ำหนัก ให้ดัสก์คราวน์กว้างกว่าเมืองอื่น) ตัดด้วยกรอบแผนที่
const TERRITORY_PATHS = (() => {
  const rect = [[56, 56], [944, 56], [944, 924], [56, 924]];
  const weight = id => (REGION[id].isThrone ? 5200 : 0);
  const clipHalf = (poly, a, b, c) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const P = poly[i], Q = poly[(i + 1) % poly.length];
      const pIn = a * P[0] + b * P[1] <= c, qIn = a * Q[0] + b * Q[1] <= c;
      if (pIn) out.push(P);
      if (pIn !== qIn) {
        const t = (c - a * P[0] - b * P[1]) / (a * (Q[0] - P[0]) + b * (Q[1] - P[1]));
        out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]);
      }
    }
    return out;
  };
  const paths = {};
  REGION_IDS.forEach(i => {
    const pi = REGION[i];
    let poly = rect;
    REGION_IDS.forEach(j => {
      if (i === j) return;
      const pj = REGION[j];
      const c = (pj.x * pj.x + pj.y * pj.y - pi.x * pi.x - pi.y * pi.y + weight(i) - weight(j)) / 2;
      poly = clipHalf(poly, pj.x - pi.x, pj.y - pi.y, c);
    });
    paths[i] = tornPath(poly);
  });
  return paths;
})();

// ---------------------------------------------------------------- สไตล์กระดาษตัดซ้อนชั้น (Layered Paper Cut)
// เงาใช้ "ชิ้นกระดาษเงา" สีเข้มโปร่งแสงเยื้องขวาล่าง แทน drop-shadow ทีละชิ้น เพื่อให้ลาก/ซูมบนมือถือลื่น
const PAPER = { shadow: '#1B1410', shadowOp: 0.22, cut: '#F6ECD3', cloud: '#EEE7D7', cloudBack: '#CFC6B4' };
const LAND_PATH = `M40 40 H960 V940 H40 Z ${SEA_PATH}`; // พื้นดิน = กระดาษทั้งแผ่นเจาะช่องทะเล (evenodd)
const hexToRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => '#' + hexToRgb(a).map((v, i) => Math.round(v + (hexToRgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const paperShadow = (d, dx = 2.5, dy = 3, op = PAPER.shadowOp) => `<path d="${d}" fill="${PAPER.shadow}" opacity="${op}" transform="translate(${dx} ${dy})"/>`;

// ภูมิประเทศแบบกระดาษพับ: ภูเขา/ต้นไม้ = สองซีกสว่าง-เข้มประกบกันเห็นสันพับ โทนจางกว่าเมืองและสีเผ่า
function terrainSVG() {
  const M = THEME.map;
  const mountain = (x, y, s = 1) => {
    const outline = 'M-17 0 L0 -24 L17 0 Z';
    return `<g transform="translate(${x} ${y}) scale(${s})">${paperShadow(outline, 2.5, 2.5)}
    <path d="M-17 0 L0 -24 L3 0 Z" fill="#DCCDAA"/><path d="M3 0 L0 -24 L17 0 Z" fill="#B9A47D"/>
    <path d="M-5.5 -16.2 L0 -24 L1.4 -14 L-2 -12.5 Z" fill="#F4ECDB"/><path d="M1.4 -14 L0 -24 L5.6 -16 L3.6 -13.4 Z" fill="#D9CFBE"/>
    <path d="${outline}" fill="none" stroke="${M.inkMuted}" stroke-width=".9" stroke-linejoin="round" opacity=".55"/></g>`;
  };
  const tree = (x, y, s = 1) => {
    const outline = 'M0 -19 L8 -2 L-8 -2 Z';
    return `<g transform="translate(${x} ${y}) scale(${s})">${paperShadow('M-1.3 -2 H1.3 V5 H-1.3 Z ' + outline, 2, 2.2)}
    <path d="M-1.3 -3 H1.3 V5 H-1.3 Z" fill="#7A6248"/>
    <path d="M0 -19 L0 -2 L-8 -2 Z" fill="#A3AE84"/><path d="M0 -19 L8 -2 L0 -2 Z" fill="#7F8D60"/>
    <path d="${outline}" fill="none" stroke="${M.inkMuted}" stroke-width=".8" stroke-linejoin="round" opacity=".45"/></g>`;
  };
  // ไร่นา: แถบกระดาษสี่เหลี่ยมด้านขนานซ้อนกัน
  const field = (x, y) => [0, 1, 2].map(i => {
    const d = `M${x + i * 3} ${y + i * 9} h30 l4 6 h-30 Z`;
    return paperShadow(d, 1.5, 1.8, .14) + `<path d="${d}" fill="${['#D8C48E', '#CDBB7E', '#DDCB98'][i]}" stroke="${M.inkMuted}" stroke-width=".6" stroke-opacity=".35"/>`;
  }).join('');
  // แม่น้ำ: ริบบิ้นกระดาษฟ้า ขอบตัดสีครีม
  const river = d => `<path d="${d}" fill="none" stroke="${PAPER.shadow}" stroke-width="8" stroke-linecap="round" opacity=".14" transform="translate(1.5 2)"/>
    <path d="${d}" fill="none" stroke="${PAPER.cut}" stroke-width="8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#8FAAB8" stroke-width="4.6" stroke-linecap="round"/>`;
  // คลื่น: เสี้ยวกระดาษตัดคม
  const wave = (x, y) => `<path d="M${x} ${y} l7 -7 l7 7 l7 -7 l7 7 l7 -7 l7 7 l-3 3 l-4 -4 l-7 7 l-7 -7 l-7 7 l-7 -7 l-4 4 Z" fill="${PAPER.cut}" opacity=".55"/>`;
  const mountains = [[455, 88, .9], [492, 108, 1.1], [530, 84, .85], [590, 102, .9], [768, 198, 1], [805, 178, 1.2], [905, 196, 1], [916, 226, .8],
    [812, 486, 1], [842, 462, 1.1], [606, 448, .8]];
  const trees = [[118, 152], [138, 170], [104, 262], [124, 280], [246, 318], [264, 336], [230, 338], [596, 742], [616, 758], [578, 762], [160, 612], [178, 632], [146, 636]];
  const fields = [[672, 120], [252, 700], [540, 160]];
  return `
    ${river('M 560 58 C 548 130, 600 170, 556 240 S 470 320, 430 400 S 395 520, 405 600 S 425 760, 425 872')}
    ${river('M 944 430 C 880 450, 820 500, 790 560 S 730 700, 730 760 S 700 850, 690 872')}
    ${fields.map(([x, y]) => field(x, y)).join('')}
    ${mountains.slice().sort((a, b) => a[1] - b[1]).map(([x, y, s]) => mountain(x, y, s)).join('')}
    ${trees.slice().sort((a, b) => a[1] - b[1]).map(([x, y]) => tree(x, y, 1)).join('')}
    ${[[130, 900], [250, 912], [600, 910], [860, 880], [80, 560], [920, 800]].map(([x, y]) => wave(x, y)).join('')}
    <g transform="translate(880 112)">
      <circle r="31" fill="${PAPER.shadow}" opacity=".18" transform="translate(2.5 3)"/>
      <circle r="31" fill="#E2D3B0"/><circle r="24" fill="${M.parch}" stroke="${M.inkMuted}" stroke-width=".8" stroke-opacity=".5"/>
      <path d="M0-38 5-5 0 0z M38 0 5 5 0 0z M0 38-5 5 0 0z M-38 0-5-5 0 0z" fill="${M.inkMuted}"/>
      <path d="M0-38-5-5 0 0z M38 0 5-5 0 0z M0 38 5 5 0 0z M-38 0-5 5 0 0z" fill="#B9A47D"/>
      <path d="M-20-20 0-3 20-20 3 0 20 20 0 3-20 20-3 0z" fill="${M.inkMuted}" opacity=".35"/>
      <text y="-44" text-anchor="middle" font-size="14" font-family="Noto Serif Thai" font-weight="700" fill="${M.ink}">น</text>
    </g>
    <g fill="${M.inkMuted}" font-family="Noto Serif Thai">
      <text x="80" y="100" font-size="24" font-weight="800" letter-spacing="4" opacity=".8">DUSKLAND</text>
      <text x="81" y="120" font-size="12" font-style="italic" opacity=".7">แผนที่ฉบับโต๊ะบัญชาการหลวง</text>
      <text x="560" y="930" font-size="15" font-style="italic" letter-spacing="3" fill="#F3E9D2">DUSK SEA</text>
    </g>
    <g transform="translate(400 892) scale(1.15)" fill="#F3E9D2"><path d="${ICON_PATHS.ship}"/></g>`;
}

// ---------- ปราสาทกระดาษตั้ง (Paper Standee) — รูปทรงตามระดับกำแพงจริง 0–3
// พิกัดฐาน: กึ่งกลางที่ (0,0) ฐานตั้งที่ y=20 · ทุกชิ้นวนตามเข็มนาฬิกาเพื่อให้รวมเป็นเงาชิ้นเดียวได้
const castleTower = (x0, x1, top, bottom, n, h = 5) => {
  const w = (x1 - x0) / (2 * n - 1);
  let d = `M${x0} ${bottom} L${x0} ${top}`;
  for (let i = 0; i < n; i++) {
    const xa = x0 + 2 * i * w, xb = xa + w;
    if (i > 0) d += ` L${xa.toFixed(1)} ${top + h} L${xa.toFixed(1)} ${top}`;
    d += ` L${xb.toFixed(1)} ${top}`;
    if (i < n - 1) d += ` L${xb.toFixed(1)} ${top + h}`;
  }
  return d + ` L${x1} ${bottom} Z`;
};
const castleSpire = (x0, x1, top, bottom, rh) => `M${x0} ${bottom} L${x0} ${top} L${(x0 + x1) / 2} ${top - rh} L${x1} ${top} L${x1} ${bottom} Z`;
// คืน { back: [d], mid: [d], front: [d], icon: [cx, cy, size], door } ตามระดับกำแพง (null = ไม่รู้เพราะหมอก)
function castleParts(wall, throne) {
  if (throne) {
    const back = [castleSpire(-11, 11, -30, -12, 16)];
    if (wall >= 2) back.push(castleSpire(-30, -20, -10, 20, 11), castleSpire(20, 30, -10, 20, 11));
    if (wall >= 3) back.push(castleSpire(-40, -32, 0, 20, 9), castleSpire(32, 40, 0, 20, 9));
    return {
      back, mid: [castleTower(-22, 22, -14, 6, 5)],
      front: [wall >= 1 ? castleTower(-34, 34, 4, 20, 9) : 'M-34 20 L-34 6 L34 6 L34 20 Z'],
      icon: [0, -4, 16], door: 'M-5 20 V13 A5 5 0 0 1 5 13 V20 Z', foot: 'M-30 20 H30 L34 25 H-34 Z',
    };
  }
  const door = 'M-4 20 V13 A4 4 0 0 1 4 13 V20 Z';
  switch (wall == null ? 1 : wall) {
    case 0: return { back: [], mid: [], front: ['M-17 20 L-17 -4 L0 -22 L17 -4 L17 20 Z'], icon: [0, 5, 16], door: null, foot: 'M-13 20 H13 L16 24 H-16 Z' };
    case 1: return { back: [], mid: [], front: [castleTower(-16, 16, -14, 20, 4)], icon: [0, 0, 19], door, foot: 'M-13 20 H13 L16 24 H-16 Z' };
    case 2: return { back: [castleSpire(-27, -15, -6, 20, 12), castleSpire(15, 27, -6, 20, 12)], mid: [], front: [castleTower(-15, 15, -18, 20, 4)], icon: [0, -2, 19], door, foot: 'M-22 20 H22 L25 24 H-25 Z' };
    default: return {
      back: [castleSpire(-29, -17, -14, 20, 13), castleSpire(17, 29, -14, 20, 13)], mid: [castleTower(-14, 14, -26, 20, 4)],
      front: [castleTower(-31, 31, 6, 20, 7, 4)], icon: [0, -10, 17], door: 'M-4 20 V14 A4 4 0 0 1 4 14 V20 Z', foot: 'M-28 20 H28 L31 24 H-31 Z',
    };
  }
}
function castleSVG(rid, v, fill, edge) {
  const st = REGION[rid], M = THEME.map, throne = !!st.isThrone, fog = v.level === 0;
  const P = castleParts(v.wall, throne);
  if (fog && !throne) P.icon = [0, -3, 17]; // ยกตราขึ้นให้พ้นเมฆ
  const base = fog ? mixHex(fill, '#8A8275', 0.55) : fill;
  const backFill = mixHex(base, edge, 0.38), midFill = mixHex(base, edge, 0.18);
  // ดัสก์คราวน์: ขอบทองอ่อน + เส้นหมึกบางรอบนอก ให้ยังเห็นขอบแม้เจ้าของเป็นสีทอง
  const cut = throne ? '#F7DE8A' : PAPER.cut;
  const cutW = throne ? 2.2 : 1.5;
  const sabotaged = v.level === 2 && v.effWall < v.wall;
  const all = [...P.back, ...P.mid, ...P.front].join(' ');
  const piece = (d, f, extra = '') => `<path d="${d}" fill="${f}" stroke="${cut}" stroke-width="${cutW}" stroke-linejoin="round"${extra}/>`;
  const [ix, iy, isz] = P.icon, sc = isz / 24;
  return `<g class="c-castle" transform="scale(${throne ? 1.08 : 1.28})">
    ${paperShadow(all + ' ' + P.foot, 2.4, 2.8)}
    <path d="${P.foot}" fill="${M.ink}" opacity=".55"/>
    <path d="${all}" fill="${edge}" transform="translate(1.6 .9)"/>
    ${throne ? `<path d="${all}" fill="none" stroke="${M.ink}" stroke-width="4.6" stroke-linejoin="round" opacity=".55"/>` : ''}
    <g class="c-crest">
      ${P.back.map(d => piece(d, backFill)).join('')}
      ${P.mid.map(d => piece(d, midFill)).join('')}
      ${P.front.map((d, i) => piece(d, base, sabotaged && i === P.front.length - 1 ? ` stroke="${M.danger}" stroke-width="2.6" stroke-dasharray="5 3"` : '')).join('')}
    </g>
    ${P.door ? `<path d="${P.door}" fill="${edge}" opacity=".85"/>` : ''}
    <g transform="translate(${ix - isz / 2} ${iy - isz / 2}) scale(${sc.toFixed(3)})" fill="${M.parch}"><path fill-rule="evenodd" d="${ICON_PATHS[FACTION_ICON[v.owner]] || ICON_PATHS[FACTION_ICON[R(rid).owner]]}"/></g>
  </g>`;
}
// เมฆกระดาษตัดซ้อนสองชั้นขอบคม คลุมเมืองที่อยู่ในหมอก
const FOG_CLOUD = 'M-46 16 L-40 4 A11 11 0 0 1 -26 -4 A15 15 0 0 1 -2 -12 A13 13 0 0 1 20 -6 A11 11 0 0 1 38 2 L46 16 Z';
function fogCloudSVG() {
  return `<g class="c-fog" pointer-events="none" transform="translate(0 23) scale(.92 .8)">
    ${paperShadow(FOG_CLOUD, 3, 3.5, .2)}
    <path d="${FOG_CLOUD}" fill="${PAPER.cloudBack}" transform="translate(8 -9) scale(.82)" stroke="${THEME.map.inkMuted}" stroke-opacity=".35" stroke-width="1"/>
    <path d="${FOG_CLOUD}" fill="${PAPER.cloud}" stroke="${THEME.map.inkMuted}" stroke-opacity=".4" stroke-width="1" stroke-linejoin="round"/>
    <path d="M-30 10 H-6 M6 6 H28" stroke="${PAPER.cloudBack}" stroke-width="2" stroke-linecap="square"/>
  </g>`;
}

// ผลผลิตของเมืองในฤดูนี้ (ใช้แสดงตอนซูมใกล้)
function regionYield(rid) {
  const r = R(rid), st = REGION[rid], s = season();
  const uf = 1 - r.unrest * 0.005;
  const gm = FACTION[r.owner] ? FACTION[r.owner].bonuses.goldIncomeMult : 1;
  return {
    gold: r.goldBlockedThisTurn ? 0 : Math.round(r.baseGold * s.goldMult * uf * gm),
    food: Math.round(st.baseFood * s.foodMult * uf),
  };
}

// หมุดเมือง 1 จุด (เนื้อในโหนดสำหรับ MapRenderer): แจ้งเตือน (ขวาบน) · วงแหวน (เรียบ/หยักเมื่อมีป้อม) · ตรา · แคปซูลทหาร · ชื่อเมือง · รายได้ (ซูมใกล้)
function cityNodeSVG(rid, target, selected) {
  const r = R(rid), st = REGION[rid], M = THEME.map;
  const owner = r.owner, fill = fcolor(owner), edge = fedge(owner);
  const v = view(rid);
  const k = st.isThrone ? 1.35 : 1;
  const R0 = 26 * k;
  let out = '';
  // ดัสก์คราวน์: วงแหวนทองสองชั้น + ความคืบหน้าการครอง 4 ช่อง
  if (st.isThrone) {
    out += `<circle r="${R0 + 12}" fill="none" stroke="${M.crown}" stroke-width="3"/><circle r="${R0 + 17}" fill="none" stroke="${M.select}" stroke-width="1.6"/>`;
    const held = G.throneHolder ? G.throneHoldSeasons : 0;
    const N = META.throneWinSeasons, seg = 360 / N;
    for (let i = 0; i < N; i++) {
      const a0 = (-90 + i * seg + 5) * Math.PI / 180, a1 = (-90 + (i + 1) * seg - 5) * Math.PI / 180, RR = R0 + 24;
      out += `<path class="c-fort" d="M${(RR * Math.cos(a0)).toFixed(1)} ${(RR * Math.sin(a0)).toFixed(1)} A${RR} ${RR} 0 0 1 ${(RR * Math.cos(a1)).toFixed(1)} ${(RR * Math.sin(a1)).toFixed(1)}" fill="none" stroke="${i < held ? fcolor(G.throneHolder) : M.ink}" stroke-opacity="${i < held ? 1 : 0.22}" stroke-width="5" stroke-linecap="round"/>`;
    }
    out += `<g transform="translate(-14 ${-R0 - 52}) scale(1.15)" fill="${M.crown}" stroke="${M.select}" stroke-width=".8"><path d="${ICON_PATHS.crown}"/></g>`;
  }
  if (selected) out += `<circle class="c-sel" r="${R0 + (st.isThrone ? 30 : 13)}"/>`;
  if (target) {
    const tc = target.kind === 'move' ? M.ringMove : target.betrayal ? M.ringBetray : M.ringAttack;
    out += `<circle class="c-tgt" r="${R0 + (st.isThrone ? 30 : 13)}" stroke="${tc}"/>`;
  }
  // ปราสาทกระดาษตั้งตามระดับกำแพง (แทนวงแหวน+ตราเดิม) · เมืองในหมอกมีเมฆกระดาษคลุม
  // ตัวหมากกระดาษตั้ง (เมือง=ปราสาท · ค่าย=รั้วไม้+กระโจม · แลนด์มาร์ก=หอคอย/ท่าเรือ) ยกตั้งขึ้นในโหมด 2.5D เงาอยู่บนพื้น
  out += `<ellipse class="pop-shadow" cx="0" cy="26" rx="${st.isThrone ? 40 : 30}" ry="7"/><g class="popup">${nodeStandeeSVG(rid, v, fill, edge) || castleSVG(rid, v, fill, edge)}</g>`;
  out += campBadgesSVG(rid, v);
  if (v.level === 0) out += fogCloudSVG();
  // แจ้งเตือน (เฉพาะเมื่อมีปัญหา)
  const alerts = [];
  if (v.level === 2 && !isNeutral(owner) && r.unrest > 60) alerts.push(['flame', `${r.unrest}%`]);
  if (v.level === 2 && r.wallSabotagedTurns > 0) alerts.push(['hammer', '']);
  if (v.level === 2 && r.goldBlockedThisTurn) alerts.push(['skull', '']);
  if (alerts.length) {
    const w = alerts.reduce((t, [, txt]) => t + 16 + txt.length * 7, 6);
    out += `<g class="c-alert" transform="translate(${R0 * 0.45} ${-R0 - 14})">
      <rect x="0" y="-10" width="${w}" height="20" rx="10" fill="${M.danger}" stroke="${M.ink}" stroke-width="1.2"/>
      ${(() => { let x = 4; return alerts.map(([ic, txt]) => { const g = `<g transform="translate(${x} -7) scale(.58)" fill="#FFF8EA"><path fill-rule="evenodd" d="${ICON_PATHS[ic]}"/></g>${txt ? `<text class="c-alert-t" x="${x + 15}" y="4" text-anchor="start">${txt}</text>` : ''}`; x += 16 + txt.length * 7; return g; }).join(''); })()}
    </g>`;
  }
  // โซ่ขาด: เมืองถูกตัดขาดจากเมืองหลวง (ทุกคนคำนวณได้จากเจ้าของเมืองที่มองเห็น)
  if (r.isolated) {
    out += `<g class="c-iso" transform="translate(${R0 + 4} ${R0 - 6})"><title>ถูกตัดขาดจากเมืองหลวง</title>
      <circle r="11" fill="${M.danger}" stroke="${M.ink}" stroke-width="1.5"/>
      <g transform="translate(-7 -7) scale(.58)" fill="#FFF8EA"><path fill-rule="evenodd" d="${ICON_PATHS.chainBroken}"/></g></g>`;
  }
  // ป้ายแผนรับ: เมืองชายแดนของเรา และเมืองศัตรูที่สอดแนมแล้ว
  const mine = owner === G.player;
  // ธง "คุณ" บนเมืองของผู้เล่น — บอกให้รู้ทันทีว่าสีไหนคือเรา
  if (mine) {
    out += `<g class="c-me" transform="translate(${-R0 - 6} ${-R0 - 4})"><title>เมืองของคุณ</title>
      <rect x="-20" y="-11" width="40" height="22" rx="5" fill="${M.crown}" stroke="${M.ink}" stroke-width="1.4"/>
      <text class="c-me-t" x="0" y="5" text-anchor="middle">คุณ</text></g>`;
  }
  const border = REGION[rid].neighbors.concat(REGION[rid].seaNeighbors).some(n => R(n).owner !== owner);
  if ((mine && border) || (!mine && !isNeutral(owner) && v.intelTurns > 0)) {
    const stc = effectiveStance(r);
    const bg = { hold: '#4A3E2F', ambush: '#8A6410', scorched: '#9E1F1F' }[stc];
    out += `<g class="c-stance" transform="translate(${-R0 - 2} ${R0 - 6})"><title>${TAC.defense[stc].name}</title>
      <circle r="11" fill="${bg}" stroke="${M.parch}" stroke-width="1.5"/>
      <g transform="translate(-7 -7) scale(.58)" fill="#FFF8EA"><path fill-rule="evenodd" d="${ICON_PATHS[TACTIC_ICON[stc]]}"/></g></g>`;
  }
  // ดวงตา: สายลับยังส่องอยู่กี่ฤดู
  if (!mine && v.intelTurns > 0) {
    out += `<g class="c-eye" transform="translate(${-R0 - 4} ${-R0 + 2})"><title>สายลับส่องอีก ${v.intelTurns} ฤดู</title>
      <rect x="-12" y="-9" width="30" height="18" rx="9" fill="${M.ink}" stroke="${M.parch}" stroke-opacity=".6"/>
      <g transform="translate(-9 -5.5) scale(.46)" fill="#E5B84B"><path fill-rule="evenodd" d="${ICON_PATHS.eye}"/></g>
      <text class="c-eye-t" x="10" y="4">${v.intelTurns}</text></g>`;
  }
  // แคปซูลทหาร: ชัด = ตัวเลข · ชายแดน = ช่วงคร่าว ๆ (เส้นประ) · หมอก = ? สีเทา
  const cw = 30 + String(v.troopsText).length * (v.level === 1 ? 12 : 9);
  const capFill = v.level === 0 ? '#5A5249' : M.ink;
  out += `<g class="c-capsule troop-pill intel-${v.level}" transform="translate(0 ${R0 + 17})">
    <rect x="${-cw / 2}" y="-11" width="${cw}" height="22" rx="11" fill="${capFill}" stroke="${M.parch}" stroke-opacity="${v.level === 1 ? 0.9 : 0.5}" stroke-width="${v.level === 1 ? 1.6 : 1}"${v.level === 1 ? ' stroke-dasharray="4 3"' : ''}/>
    <g transform="translate(${-cw / 2 + 6} -7) scale(.58)" fill="${v.level === 0 ? '#B8A994' : '#E5B84B'}"><path d="${ICON_PATHS.sword}"/></g>
    <text class="c-troops" x="${7}" y="5">${v.troopsText}</text></g>`;
  // ชื่อเมือง + รายละเอียดเมื่อซูมใกล้
  // ตำแหน่งป้ายชื่อ: ใต้โหนดเป็นค่าเริ่มต้น · โหนดที่ป้ายชนเพื่อนบ้านกำหนด mapNodes[].label { anchor, dx, dy } ใน JSON
  const lb = st.label || {}, lx = lb.dx || 0, ly = lb.dy || 0, la = `style="text-anchor:${lb.anchor || 'middle'}"`;
  out += `<text class="c-name" x="${lx}" y="${R0 + 48 + ly}" ${la}>${st.name}</text>`;
  const y = regionYield(rid);
  if (v.level === 2) out += `<text class="c-income city-yield" x="${lx}" y="${R0 + 66 + ly}" ${la}><tspan fill="#7A5600">+${y.gold} ทอง</tspan><tspan fill="#2F6B2A" dx="8">+${y.food} เสบียง</tspan></text>`;
  if (v.wall > 0) out += `<text class="c-fortd" x="${-(R0 + 12)}" y="${-R0 + 2}" text-anchor="end">กำแพง ${v.level === 2 ? `${v.effWall}/` : ''}${v.wall}</text>`;
  // เนื้อในของโหนด — กลุ่มนอก (ตำแหน่ง/event/aria) สร้างครั้งเดียวโดย MapRenderer.init()
  return `<g class="c-body">${out}</g>`;
}

// บรรยากาศฤดูกาล (พิมพ์เขียวข้อ 4) — โทนสีมาจาก data-season บน <body> ใน css/theme.css ส่วนนี้คืออนุภาคและของตกแต่ง
const SEASON_FX = {
  spring: { count: 7, anim: 'petal', shape: 'petal', colors: ['#E9A8B8', '#F4D0D8', '#F7E3E8'], size: [3, 4.5], dur: [24, 34], drift: [-160, 160] },
  summer: { count: 8, anim: 'glint', shape: 'glint', colors: ['#FFF3C4', '#FFE79A'], size: [4, 7], dur: [3, 6], drift: [0, 0] },
  autumn: { count: 16, anim: 'leaf', shape: 'leaf', colors: ['#C98A2A', '#D9A441', '#B5652A'], size: [3.5, 5.5], dur: [14, 22], drift: [200, 340] },
  winter: { count: 34, anim: 'snow', shape: 'dot', colors: ['#FFFFFF', '#F2F6FA'], size: [1.4, 3], dur: [18, 28], drift: [-60, 60] },
};
const PHASES = ['เริ่มฤดู', 'สั่งการ', 'เผ่าอื่นเดินทัพ', 'เศรษฐกิจ', 'ความสงบและกบฏ', 'บัลลังก์และบันทึก'];

// ---------------------------------------------------------------- เอฟเฟกต์บนแผนที่ (พิมพ์เขียวข้อ 5 ส่วนที่ 2)
// เส้นโค้งระหว่างสองเมือง เว้นระยะไม่ให้ทับตราเมือง
function marchArrowD(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const sx = from.x + ux * 34, sy = from.y + uy * 34, ex = to.x - ux * 42, ey = to.y - uy * 42;
  const midX = (sx + ex) / 2, midY = (sy + ey) / 2 - 32; // ดัดเส้นโค้งขึ้นเล็กน้อยให้ดูมีมิติ
  return `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

// เรียกตอนจบเฟสหรือหลังรบ: spawnFloatText(city.x, city.y, "+85 ทอง", "#e5b84b")
function spawnFloatText(x, y, text, color = '#e5b84b', delay = 0) {
  const fxLayer = document.getElementById('fx-live');
  if (!fxLayer) return;
  const el = document.createElementNS(NS, 'text');
  el.setAttribute('x', x);
  el.setAttribute('y', y - 24);
  el.setAttribute('fill', color);
  el.setAttribute('class', 'float-num');
  if (delay) el.style.animationDelay = `${delay}ms`;
  el.textContent = text;
  el.addEventListener('animationend', () => el.remove());
  setTimeout(() => el.remove(), 2400 + delay); // กันค้างเมื่อปิดแอนิเมชัน
  fxLayer.appendChild(el);
}

// ลูกศรเดินทัพแบบแถบกระดาษตัด: เงา · ขอบครีม · แถบสี + หัวลูกศรตัดคม · รอยปรุเดินทัพ (หยุดนิ่งในโหมดลดการเคลื่อนไหว)
function marchArrowSVG(from, to, isAttack = false, extraClass = '') {
  const d = marchArrowD(from, to);
  return `<g class="march${isAttack ? ' attack' : ''}${extraClass ? ' ' + extraClass : ''}"><path class="ma-shadow" d="${d}" marker-end="url(#head-shadow)" transform="translate(2.5 3)"/>
    <path class="ma-edge" d="${d}"/><path class="march-arrow${isAttack ? ' attack' : ''}" d="${d}" marker-end="url(#${isAttack ? 'head-red' : 'head-gold'})"/>
    <path class="ma-stitch" d="${d}"/></g>`;
}
// วาดเส้นลูกศรโค้งจากเมือง A ไปเมือง B: drawMarchArrow(fromCity, toCity, true)
function drawMarchArrow(from, to, isAttack = false, extraClass = '') {
  const fxLayer = document.getElementById('fx-live');
  const g = document.createElementNS(NS, 'g');
  g.innerHTML = marchArrowSVG(from, to, isAttack, extraClass);
  if (fxLayer) fxLayer.appendChild(g);
  return g; // เก็บไว้เรียก .remove() เมื่อยกเลิกหรือจบการเคลื่อนทัพ
}

const FLOAT_COLOR = { gain: '#9BE3AA', loss: '#F59A8F', gold: '#e5b84b', info: '#FFF8EA' };
const FX = {
  // จังหวะเอฟเฟกต์: 0.5 เมื่อเลือก 2x และกำลังแสดงผลตาของเผ่าบอท (ตรรกะคำนวณเสร็จก่อนแล้ว เร่งแค่การแสดงผล)
  pace: () => (UI._bot && UI.speed() === 2 ? 0.5 : 1),
  reduced: () => document.body.classList.contains('calm') || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  add(markup, ms) {
    const layer = $('#fx-live');
    if (!layer) return;
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = markup;
    layer.appendChild(g);
    setTimeout(() => g.remove(), ms);
  },
  float(rid, text, kind = 'info', delay = 0) {
    const st = REGION[rid];
    spawnFloatText(st.x, st.y - 22, text, FLOAT_COLOR[kind], delay);
  },
  shake(rid, delay = 0) {
    setTimeout(() => {
      const el = document.querySelector(`#layer-nodes [data-r="${rid}"] .c-body`);
      if (!el) return;
      el.classList.remove('city-shake');
      void el.getBBox();
      el.classList.add('city-shake');
      setTimeout(() => el.classList.remove('city-shake'), 900);
    }, delay);
  },
  clash(rid, delay = 0) {
    const st = REGION[rid], M = THEME.map;
    FX.add(`<g transform="translate(${st.x} ${st.y})"><g class="fx-clash" style="animation-delay:${delay}ms">
      <circle r="21" fill="${M.ink}" opacity=".88"/>
      <g transform="translate(-13 -13) scale(1.08)" fill="#FFF8EA"><path d="${ICON_PATHS.sword}"/><path d="${ICON_PATHS.sword}" transform="translate(24 0) scale(-1 1)"/></g></g></g>`, 1700 * FX.pace() + delay);
    FX.shake(rid, delay + 150 * FX.pace());
  },
  smokeBurst(rid, delay = 0) {
    const st = REGION[rid];
    FX.add(`<g transform="translate(${st.x} ${st.y - 20})">${[0, 1, 2, 3].map(i => `<circle class="fx-smoke once" cx="${i * 8 - 12}" r="${9 + i * 2}" style="animation-delay:${delay + i * 150 * FX.pace()}ms"/>`).join('')}</g>`, 3200 * FX.pace() + delay);
  },
  march(from, to, kind) {
    const path = drawMarchArrow(REGION[from], REGION[to], kind === 'attack');
    setTimeout(() => path.remove(), 1400);
  },
};

const UI = {
  sel: null,
  mode: null, // { type: 'move' | 'attack', from }
  difficulty: 'normal',
  queue: [],
  current: null,

  // =========================================================== หน้าเริ่ม
  initStart() {
    $('#lore').textContent = META.introLore;
    const chips = $('#difficulty');
    chips.innerHTML = Object.values(DATA.difficulties).map(d =>
      `<button type="button" class="chip" role="radio" data-id="${d.id}" aria-checked="${d.id === UI.difficulty}">${d.nameTh}</button>`).join('');
    chips.querySelectorAll('.chip').forEach(c => c.onclick = () => {
      UI.difficulty = c.dataset.id;
      chips.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-checked', x === c));
    });
    document.querySelectorAll('.wincons .seal[data-ic]').forEach(el => { el.innerHTML = icon(el.dataset.ic); });
    $('#faction-cards').innerHTML = DATA.factions.map(f => `
      <button type="button" class="faction-card" data-id="${f.id}" style="--fc:${fcolor(f.id)};--fe:${fedge(f.id)}" aria-label="${esc(f.nameTh)}">
        <span class="fc-rod" aria-hidden="true"></span>
        <span class="fc-banner"><span class="fc-cloth"><span class="fc-seal">${icon(FACTION_ICON[f.id])}</span><span class="fc-name${f.shortName.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length > 8 ? ' long' : ''}">${esc(f.shortName)}</span></span></span>
        <span class="fc-note">
          <span class="fc-race">เผ่า${esc(f.raceTh)} · ${esc(f.nameTh)}</span>
          <span class="fc-leader">${esc(f.leaderName)}</span>
          <span class="fc-trait">${f.traitSummary}</span>
          <span class="fc-lore">${f.lore}</span>
        </span>
      </button>`).join('');
    $('#faction-cards').querySelectorAll('.faction-card').forEach(c => c.onclick = () => {
      newGame(c.dataset.id, UI.difficulty, { ironman: !!($('#ironman') && $('#ironman').checked) });
      UI.enterGame();
      // คัตซีนบทนำเล่นเองครั้งแรกที่เริ่มเกมใหม่ แล้วเปิดแผนที่โล่ง ๆ พร้อมแถบบอกสิ่งแรกที่ต้องทำ (ไม่มีหน้าต่างซ้อน)
      const intro = Cutscene.introSeen() ? Promise.resolve() : Cutscene.run([{ id: 'intro' }]).then(Cutscene.markIntroSeen);
      intro.then(() => UI.startCue());
    });
    $('#btn-hall').onclick = () => UI.openHall();
    $('#btn-intro').onclick = () => Cutscene.run([{ id: 'intro', force: true }]).then(Cutscene.markIntroSeen);
    const save = readSave();
    // เซฟจาก v1.x ใช้แผนที่/เผ่าคนละชุดกับ v2 — engine ลบทิ้งแล้ว แจ้งผู้เล่นครั้งเดียว
    if (consumeLegacySaveNotice()) setTimeout(() => UI.toast('อัปเดตเป็นเวอร์ชัน 2.0: เกมที่บันทึกจากเวอร์ชันเก่าเล่นต่อไม่ได้ จึงถูกรีเซ็ตแล้ว เริ่มสงครามครั้งใหม่ได้เลย'), 400);
    if (save) {
      const b = $('#btn-continue');
      b.classList.remove('hidden');
      b.innerHTML = `${icon('scroll')} เล่นต่อ — ${FACTION[save.player].nameTh} ปีที่ ${Math.floor((save.turn - 1) / 4) + 1} ฤดู${DATA.seasons[(save.turn - 1) % 4].nameTh}`;
      b.onclick = () => { if (loadGame()) { UI.enterGame(); UI.beginTurn(true); } };
    }
  },

  // ---------- ตาแรกของเกมใหม่: แผนที่โล่ง + แถบคำชี้ 1 ประโยค จนกว่าจะแตะเมืองครั้งแรก
  startCue() {
    if (!G || G.tutorial || G.turn !== 1) return;
    UI.cueActive = true;
    if (!isMobile()) UI.toggleCollapse(true);
    UI.render();
  },
  renderCue() {
    const el = $('#turn-cue');
    if (!el) return;
    if (UI.sel) UI.cueActive = false; // เลือกเมืองได้ไม่ว่าทางไหน (แตะแผนที่ ปุ่มคำแนะนำ รายชื่อเมือง) = รู้วิธีแล้ว
    const on = UI.cueActive && G && !G.over && !UI.sel && !UI.mode && !UI.form && !(isMobile() && UI.sheetState && UI.sheetState !== 'peek');
    el.classList.toggle('hidden', !on);
    document.body.classList.toggle('cue-on', !!on);
    if (!on) return;
    el.innerHTML = `<span>แตะดินแดนของคุณ <span class="me-flag">คุณ</span> เพื่อเริ่มสั่งการฤดูแรก</span>
      <button class="btn btn-sm" type="button" id="cue-help" aria-label="วิธีชนะและกติกาย่อ">${icon('help')}</button>`;
    $('#cue-help').onclick = () => Guide.open();
  },

  enterGame() {
    Sfx.bgmStart();
    $('#start').classList.add('hidden');
    $('#game').classList.remove('hidden');
    UI.sel = null; UI.mode = null; UI.form = null; UI.phase = 2; UI.cueActive = false;
    UI.buildMap();
    UI.setSheet('peek');
    $('#sheet').classList.remove('collapsed');
    UI.render();
    requestAnimationFrame(() => {
      const cap = regionsOf(G.player).find(r => REGION[r.id].isCapital) || regionsOf(G.player)[0];
      if (isMobile() && cap) MapView.focusStart(cap.id); else MapView.reset();
    });
  },

  // =========================================================== HUD (แถบบน 52px)
  phaseDots() {
    return `<span class="phases" title="เฟส ${UI.phase}/6: ${PHASES[UI.phase - 1]}" aria-label="เฟส ${UI.phase} จาก 6 ${PHASES[UI.phase - 1]}">${PHASES.map((_, i) =>
      `<i class="${i + 1 < UI.phase ? 'done' : i + 1 === UI.phase ? 'now' : ''}"></i>`).join('')}</span>`;
  },
  renderHUD() {
    const p = F(G.player), fac = FACTION[G.player], inc = incomeOf(G.player), s = season();
    const goal = Guide.goals();
    const throne = G.throneHolder
      ? `<span class="hud-throne hide-m" title="ผู้ครองดัสก์คราวน์">${icon('crown')} ${shortName(G.throneHolder)} ${G.throneHoldSeasons}/${META.throneWinSeasons}</span>` : '';
    const tool = (id, ic, label) => `<button class="btn icon-btn" type="button" id="${id}" title="${label}" aria-label="${label}">${icon(ic)}</button>`;
    $('#hud').innerHTML = `
      <div class="hud-group">
        <div class="hud-house">${emblem(G.player, 34)}<span class="hide-m">${fac.shortName}</span></div>
        <div class="hud-time">${icon(s.id)}<span class="yr">ปี ${year()}</span><span class="hide-m">• ${s.nameTh}</span>
          <span class="hide-m">${UI.phaseDots()}</span></div>
      </div>
      <span class="hud-sep hide-m"></span>
      <div class="hud-group">
        <div class="hud-item res-gold" title="ทอง (คาดการณ์สุทธิฤดูนี้)">${icon('coin')}<b>${p.gold}</b><span class="hide-m">${signed(inc.gold)}</span></div>
        <div class="hud-item res-food" title="เสบียง (คาดการณ์สุทธิฤดูนี้)">${icon('wheat')}<b>${p.food}</b><span class="hide-m">${signed(inc.food)}</span></div>
        <div class="hud-item res-infl hide-m" title="อิทธิพล">${icon('scroll')}<b>${p.influence}</b>${signed(inc.influence)}</div>
        <div class="hud-item res-rep rep-${repTier(G.player)} hide-m" title="ชื่อเสียง: ${REP_TIER_NAME[repTier(G.player)]}">${icon('laurel')}<b>${p.reputation > 0 ? '+' : ''}${p.reputation}</b></div>
        <div class="hud-item res-troops hide-m" title="ทหารทั้งหมด">${icon('troops')}<b>${troopsOf(G.player)}</b></div>
        <div class="hud-item res-ap" title="แต้มคำสั่งที่เหลือ">${icon('bolt')}<b>${G.ap}/${META.apPerTurn}</b></div>
      </div>
      ${throne}
      <button class="btn hud-goal" type="button" id="t-goal" title="เป้าหมายและอันดับ" aria-label="เป้าหมาย: อันดับ ${goal.rank} จาก ${MAIN_IDS.length}">${icon('chart')}<span><span class="hide-m">อันดับ </span>#${goal.rank}<span class="hide-m">/${MAIN_IDS.length} · เหลือ ${Guide.seasonsLeft()} ฤดู</span></span></button>
      <div class="hud-tools hide-m">
        ${tool('t-court', 'court', 'ราชสำนัก')}${tool('t-plot', 'eye', 'แผนลับ')}${tool('t-chron', 'book', 'พงศาวดาร')}${tool('t-chart', 'chart', 'กราฟอำนาจ')}<button class="btn icon-btn" type="button" id="t-sound" aria-pressed="${Sfx.anyEnabled()}" title="${Sfx.anyEnabled() ? 'ปิดเสียงทั้งหมด' : 'เปิดเสียงทั้งหมด'}" aria-label="${Sfx.anyEnabled() ? 'ปิดเสียงทั้งหมด' : 'เปิดเสียงทั้งหมด'}">${Sfx.hudIcon()}</button>${tool('t-menu', 'gear', 'ตั้งค่าและเมนู')}
      </div>
      <button class="btn icon-btn hud-toggle" type="button" id="hud-toggle" aria-expanded="${!$('#hud-more').classList.contains('hidden')}" aria-label="ดูรายละเอียดทรัพยากร" style="margin-left:auto">${icon('chevronLeft', 'rot-down')}</button>`;
    const on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
    on('#t-court', () => UI.openCourt());
    on('#t-plot', () => UI.openIntrigue());
    on('#t-chron', () => UI.openChronicle('news'));
    on('#t-chart', () => UI.openChronicle('power'));
    on('#t-menu', () => UI.openMenu());
    on('#t-sound', () => { Sfx.setAll(!Sfx.anyEnabled()); Sfx.play('click'); UI.renderHUD(); });
    on('#t-goal', () => Guide.open());
    on('#hud-toggle', () => { $('#hud-more').classList.toggle('hidden'); UI.renderHUD(); });
    $('#hud').onclick = e => { if (isMobile() && !e.target.closest('button')) { $('#hud-more').classList.toggle('hidden'); UI.renderHUD(); } };
    UI.renderHudMore();
  },
  // มือถือ: แตะแถบบนเพื่อขยายดูรายละเอียด
  renderHudMore() {
    const box = $('#hud-more');
    if (box.classList.contains('hidden')) return;
    const p = F(G.player), inc = incomeOf(G.player), s = season();
    const th = G.throneHolder ? `${shortName(G.throneHolder)} ครอง ${G.throneHoldSeasons}/${META.throneWinSeasons} ฤดู` : `ยังไม่มีผู้ครอง (${factionName(R(THRONE_ID).owner)})`;
    box.innerHTML = `
      <div class="stat"><span>ฤดูกาล</span><b>${s.nameTh} ปีที่ ${year()}/${META.maxYears}</b></div>
      <div class="stat"><span>เฟส ${UI.phase}/6 · ${PHASES[UI.phase - 1]}</span><b>${UI.phaseDots()}</b></div>
      <div class="stat"><span>ทอง (สุทธิ/ฤดู)</span><b>${p.gold}</b> ${signed(inc.gold)}</div>
      <div class="stat"><span>เสบียง (สุทธิ/ฤดู)</span><b>${p.food}</b> ${signed(inc.food)}</div>
      <div class="stat"><span>อิทธิพล</span><b>${p.influence}</b> ${signed(inc.influence)}</div>
      <div class="stat"><span>ทหารทั้งหมด</span><b>${troopsOf(G.player)}</b></div>
      <div class="stat"><span>ชื่อเสียง · ${REP_TIER_NAME[repTier(G.player)]}</span><b>${p.reputation > 0 ? '+' : ''}${p.reputation}</b></div>
      <div class="stat" style="grid-column:1/-1"><span>ดัสก์คราวน์</span><b style="font-size:14px">${th}</b></div>`;
  },

  // =========================================================== แผงคำสั่ง: การ์ดลอย (คอม) / bottom sheet 3 ระดับ (มือถือ)
  sheetHeight() {
    if (!isMobile()) return 0;
    const st = UI.sheetState || 'peek';
    if (st === 'half') return Math.round(window.innerHeight * 0.56);
    if (st === 'full') return Math.round(window.innerHeight * 0.92);
    const grip = $('#sheet-grip'), foot = $('#sheet-foot');
    return Math.round((grip ? grip.offsetHeight : 52) + (foot ? foot.offsetHeight : 70) + 2);
  },
  setSheet(state) {
    UI.sheetState = state;
    const sh = $('#sheet');
    sh.dataset.state = state;
    if (!isMobile()) { if (state !== 'peek') sh.classList.remove('collapsed'); UI.renderSheetChrome(); return; }
    document.documentElement.style.setProperty('--sheet-h', `${UI.sheetHeight()}px`);
    if (G) { Guide.renderLegend(); UI.renderCue(); }
  },
  toggleCollapse(collapse) {
    $('#sheet').classList.toggle('collapsed', collapse);
    UI.renderSheetChrome();
  },
  initSheetDrag() {
    const grip = $('#sheet-grip');
    let start = null;
    grip.addEventListener('pointerdown', e => {
      if (!isMobile()) return;
      start = { y: e.clientY, h: UI.sheetHeight(), moved: false };
      grip.setPointerCapture(e.pointerId);
    });
    grip.addEventListener('pointermove', e => {
      if (!start) return;
      const dy = e.clientY - start.y;
      if (!start.moved && Math.abs(dy) < 6) return;
      start.moved = true;
      $('#sheet').classList.add('dragging');
      const h = clamp(start.h - dy, 90, window.innerHeight * 0.92);
      document.documentElement.style.setProperty('--sheet-h', `${h}px`);
      $('#sheet').dataset.state = h > start.h && UI.sheetState === 'peek' ? 'half' : UI.sheetState;
    });
    const end = e => {
      if (!start) return;
      $('#sheet').classList.remove('dragging');
      const moved = start.moved;
      const h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sheet-h')) || start.h;
      start = null;
      if (!moved) { UI.setSheet(UI.sheetState === 'peek' ? 'half' : 'peek'); return; }
      const opts = ['peek', 'half', 'full'].map(s => { UI.sheetState = s; return [s, UI.sheetHeight()]; });
      const best = opts.reduce((a, b) => (Math.abs(b[1] - h) < Math.abs(a[1] - h) ? b : a));
      UI.setSheet(best[0]);
      void e;
    };
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
  },
  renderSheetChrome() {
    const p = G.player;
    // สรุปบนขีดจับ (มือถือ)
    let sum;
    if (UI.form) sum = `${icon(UI.form.type === 'attack' ? 'sword' : 'march')}<b>${UI.form.type === 'attack' ? 'บุก' : 'ย้ายทัพไป'} ${REGION[UI.form.to].name}</b><span class="muted">จาก ${REGION[UI.form.from].name}</span>`;
    else if (UI.sel) {
      const r = R(UI.sel);
      sum = `${emblem(r.owner, 26)}<b>${REGION[UI.sel].name}</b><span>${icon('sword')} ${r.troops}</span><span class="muted">ป้อม ${r.wall}</span>${!isNeutral(r.owner) && r.unrest > 60 ? `<span class="bad">${icon('flame')} ${r.unrest}%</span>` : ''}`;
    } else sum = `${icon(season().id)}<b>ปี ${year()} ${season().nameTh}</b><span class="muted">เหลือ ${G.ap} คำสั่ง · แตะเมืองเพื่อสั่งการ</span>`;
    $('#sheet-summary').innerHTML = sum;
    $('#sheet-label').textContent = UI.form ? (UI.form.type === 'attack' ? 'ยืนยันการบุก' : 'ยืนยันการย้ายทัพ') : UI.sel ? 'ข้อมูลเมือง' : 'อาณาจักรของคุณ';
    $('#sheet-collapse').innerHTML = icon('chevronRight');
    $('#sheet-collapse').onclick = () => UI.toggleCollapse(true);
    const endLabel = G.over ? 'จบเกมแล้ว' : `<span class="end-l"><span>จบฤดู</span>${G.ap ? `<small>เหลือ ${G.ap} คำสั่ง</small>` : ''}</span>`;
    const quick = (cmd, ic, label) => `<button class="btn quick" type="button" data-q="${cmd}" aria-label="${label}">${icon(ic)}<span>${label}</span></button>`;
    $('#sheet-foot').innerHTML = `${quick('court', 'court', 'ราชสำนัก')}${quick('plot', 'eye', 'แผนลับ')}${quick('chron', 'book', 'พงศาวดาร')}${quick('menu', 'gear', 'เมนู')}
      <button class="btn btn-primary btn-end" type="button" data-q="end" ${G.over ? 'disabled' : ''}>${icon('hourglass')} ${endLabel}</button>`;
    $('#sheet-open').innerHTML = `<button class="btn" type="button" data-q="open">${icon('chevronLeft')} แผงคำสั่ง</button>
      <button class="btn btn-primary btn-end" type="button" data-q="end" ${G.over ? 'disabled' : ''}>${icon('hourglass')} ${endLabel}</button>`;
    $('#sheet-open').classList.toggle('hidden', !$('#sheet').classList.contains('collapsed') || isMobile());
    const act = { court: () => UI.openCourt(), plot: () => UI.openIntrigue(), chron: () => UI.openChronicle('news'), menu: () => UI.openMenu(), end: () => UI.endTurn(), open: () => UI.toggleCollapse(false) };
    document.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => act[b.dataset.q](); });
    if (isMobile() && UI.sheetState === 'peek') document.documentElement.style.setProperty('--sheet-h', `${UI.sheetHeight()}px`);
  },

  // =========================================================== มุมมองอาณาจักร (ยังไม่ได้เลือกเมือง)
  kingdomView() {
    const p = G.player, inc = incomeOf(p);
    const taxErr = Cmd.checkTax(p), bmErr = Cmd.checkBlackMarket(p);
    const incTitle = `ทอง ${inc.grossGold} − ค่าทหาร ${inc.upGold}${inc.upMerc ? ` (ค่าจ้าง ${inc.upMerc})` : ''} · เสบียง ${inc.grossFood} − ${inc.upFood}`;
    return `<div class="rp-head">${emblem(p)}<div style="flex:1;min-width:0"><h3>${FACTION[p].shortName}</h3>
        <div class="rp-sub" title="${esc(incTitle)}">ต่อฤดู ${icon('coin')} <b>${inc.gold >= 0 ? '+' : ''}${inc.gold}</b> · ${icon('wheat')} <b class="${inc.food < 0 ? 'bad' : ''}">${inc.food >= 0 ? '+' : ''}${inc.food}</b></div></div>
        <button class="btn icon-btn" type="button" data-cmd="goals" title="กติกาย่อ วิธีชนะ คำแนะนำ" aria-label="กติกาย่อ วิธีชนะ และคำแนะนำ">${icon('help')}</button></div>
      ${Guide.goalStrip()}
      ${Guide.topTip()}
      <div class="cmd-grid">
        <button class="btn" type="button" data-cmd="tax" ${taxErr || G.over ? 'disabled' : ''} title="${esc(taxErr || `+${Cmd.taxAmount(p)} ทอง · ไม่สงบ +${ACT.taxLevy.unrestDeltaAll} ทุกเมือง`)}">${icon('tax')} รีดภาษี<small>+${Cmd.taxAmount(p)} ทอง</small></button>
        <button class="btn" type="button" data-cmd="market" ${bmErr || G.over ? 'disabled' : ''} title="${esc(bmErr || `${ACT.blackMarket.goldCost} ทอง → เสบียง +${ACT.blackMarket.foodGain}`)}">${icon('market')} ตลาดมืด<small>${bmErr ? 'เฉพาะเหมันต์' : `เสบียง +${ACT.blackMarket.foodGain}`}</small></button>
        <button class="btn" type="button" data-cmd="court">${icon('court')} ราชสำนัก<small>1 แต้ม</small></button>
        <button class="btn" type="button" data-cmd="plot">${icon('eye')} แผนลับ<small>1 แต้ม</small></button>
        <button class="btn" type="button" data-cmd="command">${icon('council')} หอบัญชาการ<small>${UI.commandSub()}</small></button>
      </div>
      ${UI.decreeBlock()}
      ${UI.ownSummary()}
      <details class="more"><summary>${icon('laurel')} ชื่อเสียง ${REP_TIER_NAME[repTier(p)]} · ${icon('council')} สภาที่ปรึกษา</summary>
        ${UI.reputationBlock()}${UI.councilBlock(p)}</details>`;
  },
  commandSub() {
    const p = G.player, f = F(p), hs = heroesOf(p);
    const slainOpen = hs.some(h => h.status === 'slain' && !h.succeededBy);
    if (!f.doctrine && f.influence >= FACTION[p].doctrineUnlockCost.influence) return 'เลือกสายพัฒนาได้แล้ว!';
    return `ผู้บัญชาการ ${hs.filter(h => h.status !== 'slain').length}${slainOpen ? ' · มีผู้สิ้นชีพ' : ''}${f.doctrine ? ` · ${DOCTRINE[f.doctrine].nameTh}` : ''}`;
  },
  // Hero ประจำเมือง (เห็นเฉพาะเมืองเราหรือข่าวชัด)
  cityHeroes(rid, v) {
    const r = R(rid), own = r.owner === G.player;
    if (isNeutral(r.owner) || (!own && v.level < 2)) return '';
    const hs = own ? heroesOf(G.player).filter(h => h.location === rid && h.status !== 'slain') : heroesAt(rid, r.owner);
    if (!hs.length) return '';
    return `<div class="city-heroes">${hs.map(h => `<button class="btn btn-sm lead-chip" type="button" ${own ? `data-cmd="hero" data-h="${h.id}"` : 'disabled'}>${HeroArt.render(h)}<span>${esc(h.nameTh)}${h.status === 'injured' ? ` · พักฟื้น ${h.recoverTurns}` : ''}</span></button>`).join('')}</div>`;
  },
  // ปุ่มพิธีกรรม: own_region ในเมืองเรา · enemy_region ในเมืองศัตรู
  ritualButton(rid) {
    const p = G.player, rt = Cmd.ritualOf(p);
    if (!rt) return '';
    const own = R(rid).owner === p;
    if ((rt.targetType === 'own_region') !== own) return '';
    const err = Cmd.checkRitual(p, rid);
    return `<button class="btn" type="button" data-cmd="ritual" ${err || G.over ? 'disabled' : ''} title="${esc(err || rt.nameTh)}">${icon('flame')} ${rt.nameTh}<small>${err && F(p).ritualCooldown ? `อีก ${F(p).ritualCooldown} ฤดู` : `${rt.costInfluence} อิทธิพล`}</small></button>`;
  },
  // ---------- เกียรติยศ vs ทรราช
  reputationBlock() {
    const v = F(G.player).reputation, tier = repTier(G.player);
    const eff = tier === 'honor' ? `เจรจาพันธมิตร +${Math.round(REP.honor.diplomacyBonus * 100)}% · ความไม่สงบลดเพิ่ม ${REP.honor.unrestRecovery}/ฤดู · เผ่าอื่นรุมน้อยลง`
      : tier === 'dread' ? `ศัตรูเสียทหารเพิ่ม ${Math.round(REP.dread.enemyCasualtyBonus * 100)}% · รีดภาษี +${Math.round(REP.dread.goldBonus * 100)}% · เจรจา ${Math.round(REP.dread.diplomacyPenalty * 100)}% · เมืองไม่สงบเกิน ${REP.dread.rebelRiskUnrest}% เสี่ยงกบฏ +${Math.round(REP.dread.rebelRiskBonus * 100)}%`
      : `ถึง +${REP.honorThreshold} เป็นผู้ทรงธรรม · ถึง ${REP.dreadThreshold} เป็นทรราช`;
    const pos = ((v - REP.min) / (REP.max - REP.min)) * 100;
    return `<div class="h-sec">${icon('laurel')} ชื่อเสียง: ${REP_TIER_NAME[tier]} <span class="num">(${v > 0 ? '+' : ''}${v})</span></div>
      <div class="repbar" role="img" aria-label="ชื่อเสียง ${v}"><span class="zone dread"></span><span class="zone neutral"></span><span class="zone honor"></span><i style="left:${pos}%"></i></div>
      <p class="muted" style="font-size:12px;margin:4px 0 0">${eff}</p>`;
  },
  // ---------- สภาที่ปรึกษา
  councilBlock(id) {
    const own = id === G.player;
    const rows = COUNCIL_ROLES.map(role => {
      const c = F(id).council[role], def = ADV.council.roles[role];
      const bonus = role === 'general' ? `พลังรบ +${Math.round(def.atkBonus * 100)}% (โหมตี/ตีโอบ +${Math.round(def.tacticBonus * 100)}%)`
        : role === 'treasurer' ? `ทอง +${Math.round(def.goldBonus * 100)}% · เกณฑ์ทหาร −${Math.round(def.recruitDiscount * 100)}%`
        : `แผนลับ +${Math.round(def.spyBonus * 100)}% · สอดแนมฟรีปีละครั้ง${own && freeScoutAvailable(id) ? ' (ยังเหลือ)' : ''}`;
      const penalty = role === 'general' ? `พลังรบ ${Math.round(def.vacantPenalty * 100)}%` : role === 'treasurer' ? `ทอง ${Math.round(def.vacantPenalty * 100)}%` : `ศัตรูใช้แผนลับใส่ง่ายขึ้น +${Math.round(def.vacantSpyVuln * 100)}%`;
      const status = c.status === 'active' ? '<span class="tag ally">ประจำการ</span>' : c.status === 'pending' ? '<span class="tag gold">รอรับตำแหน่ง</span>' : '<span class="tag foe">ว่าง</span>';
      const err = own ? Cmd.checkAppoint(id, role) : 'x';
      return `<div class="council-row"><div><b>${def.name}</b> ${status}<br><small class="muted">${c.status === 'active' ? bonus : `ตำแหน่งว่าง: ${penalty}`}</small></div>
        ${own && c.status === 'vacant' ? `<button class="btn btn-sm" type="button" data-cmd="appoint" data-role="${role}" ${err || G.over ? 'disabled' : ''} title="${esc(err || '')}">แต่งตั้ง ${ADV.council.recruitGoldCost} ทอง</button>` : ''}</div>`;
    }).join('');
    return `${own ? `<div class="h-sec">${icon('council')} สภาที่ปรึกษา</div>` : ''}<div class="council">${rows}</div>`;
  },
  // ---------- พระราชโองการ (ผู้ครองดัสก์คราวน์)
  decreeBlock() {
    const p = G.player;
    if (R(THRONE_ID).owner !== p) return '';
    const D = ADV.royalDecrees.list;
    const b = (type, ic, sub) => {
      const err = Cmd.checkDecree(p, type, type === 'brandTraitor' ? { faction: '_pick' } : {});
      const realErr = err === 'เลือกเผ่าที่จะประกาศเป็นกบฏ' ? null : err;
      return `<button class="btn" type="button" data-cmd="decree" data-d="${type}" ${realErr || G.over ? 'disabled' : ''} title="${esc(realErr || '')}">${icon(ic)} ${D[type].name.replace('โองการ', '')}<small>${sub}</small></button>`;
    };
    const cd = F(p).decreeCooldown;
    return `<div class="h-sec">${icon('crown')} พระราชโองการ <small class="muted" style="font-family:var(--sans)">${cd ? `ออกได้อีกใน ${cd} ฤดู` : 'ปีละครั้ง · 1 แต้ม'}</small></div>
      <div class="cmd-grid">
        ${b('imperialTax', 'coin', `ทอง +${D.imperialTax.goldGain} · ทุกเผ่า ${D.imperialTax.relationAll}`)}
        ${b('royalLevy', 'troops', `ทหาร +${D.royalLevy.troopsGain} ที่ดัสก์คราวน์ · เสบียง ${D.royalLevy.foodCost}`)}
        ${b('brandTraitor', 'flame', `ประกาศิตกบฏ ${D.brandTraitor.duration} ฤดู · ทุกคนตีได้ +${Math.round(D.brandTraitor.atkBonusAgainst * 100)}%`)}
      </div>`;
  },
  openBrandTraitor() {
    const p = G.player, d = ADV.royalDecrees.list.brandTraitor;
    const foes = aliveMain().filter(o => o !== p);
    UI.modal({
      iconName: 'flame', title: d.name, sub: `เลือกเผ่าที่จะประกาศเป็นกบฏแผ่นดิน ${d.duration} ฤดู`,
      html: `<p>ทุกเผ่าจะได้พลังโจมตี +${Math.round(d.atkBonusAgainst * 100)}% เมื่อตีเผ่านี้ และความสัมพันธ์ของเผ่านี้กับทุกคน ${d.relationDrop}</p>
        <div class="src-list">${foes.map(o => `<button class="btn" type="button" data-brand="${o}"><span>${factionName(o)}</span><small class="muted">${regionsOf(o).length} เมือง</small></button>`).join('')}</div>`,
      buttons: [{ label: 'ยกเลิก' }],
      onOpen: box => box.querySelectorAll('[data-brand]').forEach(btn => { btn.onclick = () => {
        const res = Cmd.decree(p, 'brandTraitor', { faction: btn.dataset.brand });
        if (res.error) UI.toast(res.error); else Sfx.play('coin');
        UI.closeModal(); UI.render();
      }; }),
    });
  },

  // =========================================================== ฟอร์มย้ายทัพ/บุก + แถบประเมินผลรบ
  openForm(type, from, to) {
    const p = G.player;
    const err = type === 'move' ? Cmd.checkMove(p, from, to) : Cmd.checkAttack(p, from, to);
    if (err) { UI.toast(err); return; }
    UI.mode = null;
    UI.form = { type, from, to, n: R(from).troops - 1, tactic: (UI.form && UI.form.tactic) || 'assault', heroes: [] };
    UI.sel = from;
    if (isMobile()) UI.setSheet('half'); else UI.toggleCollapse(false);
    UI.render();
  },
  // ตัวเลือกแผนบุก 3 แบบ พร้อมป้ายชนะทาง/แพ้ทางเมื่อรู้แผนรับ
  tacticPicker(to, tactic) {
    const ks = knownStance(to);
    return `<div class="h-sec" style="margin-top:4px">แผนบุก</div>
      <div class="stance-row" role="radiogroup" aria-label="แผนบุก">${ATTACK_TACTICS.map(t => {
        const tag = ks ? matchupOf(t, ks).tag : null;
        return `<button class="btn stance${t === tactic ? ' on' : ''}" type="button" role="radio" aria-checked="${t === tactic}" data-cmd="tactic" data-t="${t}" title="${esc(TACTIC_DESC[t])}">
          ${icon(TACTIC_ICON[t])}<span>${TAC.attack[t].name}</span>${tag ? `<small class="verdict ${TAG_UI[tag][1]}">${TAG_UI[tag][0]}</small>` : `<small>${TACTIC_SHORT[t]}</small>`}</button>`;
      }).join('')}</div>
      <div class="stance-info">${ks
        ? `${icon(TACTIC_ICON[ks])} ฝ่ายรับตั้ง <b>${TAC.defense[ks].name}</b>${isNeutral(R(to).owner) ? ' (ลอร์ดอิสระปักหลักเสมอ)' : ''}`
        : `${icon('eye')} ยังไม่รู้แผนรับ · <small class="muted">${esc(stanceHint(R(to).owner))}</small>`}</div>`;
  },
  combatBreakdown(from, to, n, tactic) {
    const p = G.player, t = R(to), fac = FACTION[p];
    const betrayal = isAllied(p, t.owner);
    const ks = knownStance(to);
    const st = ks || 'hold';
    const vi = view(to);
    if (vi.level < 2 && !(ks === 'scorched')) return UI.combatEstimate(from, to, n, tactic, st, betrayal);
    const pv = battlePreview(p, to, n, tactic, st, from, (UI.form && UI.form.heroes) || []);
    const pct = v => `${v >= 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`;
    const AT = TAC.attack[tactic], mu = matchupOf(tactic, st), loss = tacticLossMults(tactic, st);
    if (pv.empty) {
      return `<div class="combat"><div class="callout">ฝ่ายรับตั้ง<b>ทิ้งเมืองเผาเสบียง</b>: จะถอยทหาร 65% ออกไป เมืองที่ได้ไม่มีผลผลิต 2 ฤดู
        <br><b class="bad">ติดกับดักไฟ เสียทหาร ${Math.round((mu.trapLoss || 0) * 100)}% (เหลือ ${pv.atk} นาย)</b>
        <br>ทัพที่ถอยไปจะตีกลับทันที ถ้าเหลือทหารน้อยอาจเสียเมืองคืน</div></div>`;
    }
    const atkRows = [['ฐานกำลังโจมตี', '×1.00'], [`แผน${AT.name}`, `×${AT.atkMult.toFixed(2)}`]];
    if (mu.atkMod) atkRows.push([`${TAG_UI[mu.tag][0]}กับ${TAC.defense[st].name}`, pct(mu.atkMod)]);
    const gen = ADV.council.roles.general;
    if (advisorActive(p, 'general')) atkRows.push([`แม่ทัพใหญ่${tactic !== 'siege' ? ` (+${Math.round(gen.tacticBonus * 100)}% แผนนี้)` : ''}`, pct(gen.atkBonus)]);
    else atkRows.push(['แม่ทัพใหญ่: ตำแหน่งว่าง', pct(gen.vacantPenalty)]);
    if (!isNeutral(t.owner) && F(t.owner).brandedTurns > 0) atkRows.push(['ตีกบฏแผ่นดิน', pct(ADV.royalDecrees.list.brandTraitor.atkBonusAgainst)]);
    if (repTier(p) === 'dread') atkRows.push(['ทรราชข่มขวัญ: ศัตรูเสียทหารเพิ่ม', pct(REP.dread.enemyCasualtyBonus)]);
    if (fac.bonuses.attackMultBonus) atkRows.push([`${fac.shortName}: นักรบ`, pct(fac.bonuses.attackMultBonus)]);
    if (betrayal) atkRows.push(['ลอบกัดพันธมิตร', pct(ACT.betrayal.attackBonus)]);
    if (F(p).leaderDeadTurns > 0) atkRows.push(['ประมุขบาดเจ็บ/สิ้นชีพ', '−10%']);
    if (pv.heroAtk) atkRows.push(['ผู้บัญชาการนำทัพ (ทักษะ + ชุด)', pct(pv.heroAtk)]);
    if (pv.counter) atkRows.push(['ชนิดทหารแพ้/ชนะทาง', pct(pv.counter)]);
    if (pv.pierce) atkRows.push(['เวท/ดินปืนเจาะกำแพง', `−${Math.round(pv.pierce * 100)}% โบนัสป้อม`]);
    const am = tacticAttackMult(p, betrayal, tactic, st, t.owner), dm = defenseMult(t, p, betrayal, st);
    const eff = effectiveWall(p, t), fm = TAC.defense[st].fortMult;
    const defRows = [['ฐานตั้งรับ', '×1.10']];
    if (t.wall > 0 || eff > 0) defRows.push([`โบนัสป้อม กำแพง ${eff}${eff !== t.wall ? `/${t.wall}` : ''} × ${TAC.defense[st].name} ${fm}`, pct(0.3 * eff * fm)]);
    if (t.fortBrokenTurns > 0) defRows.push(['ป้อมพังจากการล้อม', '0']);
    if (REGION[to].isThrone) defRows.push(['ดัสก์คราวน์', pct(0.15)]);
    if (!isNeutral(t.owner)) {
      const fb = FACTION[t.owner].bonuses.defenseMultBonus;
      if (fb) defRows.push([`${FACTION[t.owner].shortName}: ป้อมแห่งขุนเขา`, pct(fb)]);
      if (F(t.owner).leaderDeadTurns > 0) defRows.push(['ประมุขฝ่ายรับเสียชีวิต', '−10%']);
      if (betrayal && F(t.owner).buffs.betrayalPrep > 0) defRows.push(['ฝ่ายรับซ้อนแผนไว้', '+15%']);
    }
    const row = ([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`;
    const total = pv.atk + pv.def || 1;
    const seasonNote = loss.winter ? `ฤดูหนาว: โหมตีเสียทหารเพิ่ม ${Math.round(AT.winterExtraLoss * 100)}%` : `ฤดู${season().nameTh} ±0%`;
    return `<div class="combat">
      ${ks ? '' : '<p class="muted" style="font-size:12px;margin:0">คำนวณโดยสมมติว่าฝ่ายรับปักหลักหลังกำแพง</p>'}
      ${AT.noCapture ? `<div class="callout">ล้อมตัดเสบียงไม่ยึดเมือง (เว้นทหารฝ่ายรับตายหมด) ทหารที่รอดจะกลับ${REGION[from].name} · ถ้าพลังล้อมถึง ${Math.round(AT.raidThreshold * 100)}% ของฝ่ายรับ: เผาเสบียง −${AT.foodBurn} ไม่สงบ +${AT.unrestAdd} ป้อมพัง 1 ฤดู</div>` : ''}
      <div class="cbar-legend"><span>ฝ่ายเรา<br><b id="cb-a">${pv.atk}</b></span><span id="cb-v">${verdictTag(pv.verdict)}</span><span style="text-align:right">ฝ่ายรับ<br><b id="cb-d">${pv.def}</b></span></div>
      <div class="cbar" role="img" aria-label="พลังโจมตี ${pv.atk} ต่อพลังป้องกัน ${pv.def}"><div class="a" id="cb-ab" style="width:${(pv.atk / total) * 100}%"></div><div class="d" style="flex:1"></div></div>
      <div class="bonus-line">${[`${AT.name} ×${AT.atkMult}`, mu.atkMod ? `${TAG_UI[mu.tag][0]} ${pct(mu.atkMod)}` : '', eff ? `ป้อม +${Math.round(30 * eff * fm)}%` : 'ไม่มีป้อม', REGION[to].isThrone ? 'ดัสก์คราวน์ +15%' : '', seasonNote].filter(Boolean).join(' · ')}</div>
      <div class="bonus-line">ทหารเราเสีย ×${loss.atk.toFixed(2)} · ฝ่ายรับเสีย ×${loss.def.toFixed(2)}</div>
      <details class="bd" ${isMobile() ? '' : 'open'}><summary>ดูที่มาของตัวคูณ</summary>
      <table class="breakdown">
        <tr><td><b>ฝ่ายเรา</b> ทหาร <span id="cb-n">${n}</span> นาย</td><td>×${am.toFixed(2)}</td></tr>
        ${atkRows.map(row).join('')}
        <tr><td><b>ฝ่ายรับ</b> ทหาร ${t.troops} นาย</td><td>×${dm.toFixed(2)}</td></tr>
        ${defRows.map(row).join('')}
        <tr class="muted"><td>ฤดู${season().nameTh}</td><td>${loss.winter ? 'เพิ่มความสูญเสียโหมตี' : 'ไม่มีผลต่อพลังรบ'}</td></tr>
      </table></details>
      <p class="muted" style="font-size:12px;margin:0">ผลจริงสุ่ม ±20% ทั้งสองฝ่าย</p></div>`;
  },
  // ข่าวไม่ชัด: แสดงช่วงพลังป้องกันแบบคาดคะเน + ปุ่มส่งสายลับก่อนบุก
  combatEstimate(from, to, n, tactic, st, betrayal) {
    const p = G.player, AT = TAC.attack[tactic], mu = matchupOf(tactic, st), loss = tacticLossMults(tactic, st);
    const dv = defenseView(to, p, betrayal, st);
    const atk = Math.round(n * tacticAttackMult(p, betrayal, tactic, st, R(to).owner));
    const scoutErr = Cmd.checkEspionage(p, 'scout', { region: to });
    const scoutBtn = `<button class="btn btn-sm btn-block" type="button" data-cmd="plot" data-type="scout" data-r="${to}" ${scoutErr || G.over ? 'disabled' : ''} title="${esc(scoutErr || '')}">${icon('eye')} ส่งสายลับสอดแนมก่อนบุก (${espionageCost(p, 'scout').gold} ทอง · 1 แต้ม)</button>`;
    let body;
    if (dv.level === 1) {
      const hi = dv.hi || Math.round(dv.lo * 2);
      const scale = Math.max(atk, hi) * 1.1;
      const pctOf = x => `${Math.min(100, (x / scale) * 100).toFixed(1)}%`;
      body = `<div class="cbar-legend"><span>ฝ่ายเรา<br><b id="cb-a">${atk}</b></span><span>${verdictTag(verdictOf(atk / Math.max(1, dv.est)))}<br><small class="muted">ประเมิน</small></span>
          <span style="text-align:right">ฝ่ายรับ (ทัพ${dv.info.troopsText})<br><b>~${dv.lo}${dv.hi ? `–${dv.hi}` : '+'}</b></span></div>
        <div class="crange" data-scale="${scale}" role="img" aria-label="พลังโจมตี ${atk} ต่อพลังป้องกันประมาณ ${dv.lo} ถึง ${dv.hi || 'มากกว่า'}">
          <div class="crange-band" style="left:${pctOf(dv.lo)};width:calc(${pctOf(hi)} - ${pctOf(dv.lo)})"></div>
          <div class="crange-atk" id="cb-ab" style="left:${pctOf(atk)}"></div></div>
        <div class="bonus-line">แถบแดงคือช่วงพลังป้องกันที่เป็นไปได้ · ขีดทองคือพลังของเรา · ${AT.name}${mu.atkMod ? ` (${TAG_UI[mu.tag][0]} ${mu.atkMod > 0 ? '+' : '−'}${Math.round(Math.abs(mu.atkMod) * 100)}%)` : ''}</div>`;
    } else {
      body = `<div class="callout">${icon('eye')} เมืองนี้อยู่ในหมอก ไม่รู้ทั้งขนาดทัพ ป้อม และแผนรับ — พลังเรา <b id="cb-a">${atk}</b> แต่ประเมินฝ่ายรับไม่ได้</div>`;
    }
    return `<div class="combat">${body}
      <div class="bonus-line">ทหารเราเสีย ×${loss.atk.toFixed(2)}${loss.winter ? ` · หน้าหนาวโหมตีเสียเพิ่ม ${Math.round(AT.winterExtraLoss * 100)}%` : ''}</div>
      ${AT.noCapture ? '<div class="bonus-line">ล้อมตัดเสบียงไม่ยึดเมือง เว้นทหารฝ่ายรับตายหมด</div>' : ''}
      ${scoutBtn}</div>`;
  },
  formView() {
    const f = UI.form, p = G.player;
    const from = R(f.from), to = R(f.to);
    const max = from.troops - 1;
    f.n = clamp(f.n, 1, max);
    const isAtk = f.type === 'attack';
    const route = isAtk ? attackTargets(p, f.from).find(a => a.target === f.to) : moveTargets(p, f.from).find(m => m.target === f.to);
    if (!route) { UI.form = null; return UI.kingdomView(); }
    const tunnel = isAtk && f.to === THRONE_ID && F(p).buffs.secretTunnel > 0;
    const sc = seaCost(p, route.sea);
    return `<div class="rp-head form-head">${emblem(to.owner)}<div><h3>${isAtk ? 'บุก' : 'ย้ายทัพไป'} ${REGION[f.to].name}</h3>
        <div class="rp-sub">จาก ${REGION[f.from].name} (${from.troops} นาย)${isAtk ? ` · ${factionName(to.owner)}` : ''}</div></div></div>
      ${isAtk && route.betrayal ? `<div class="callout danger"><b>นี่คือดินแดนของพันธมิตร!</b> การบุกคือการทรยศ: ความสัมพันธ์ −60 อิทธิพล −30 และทุกเผ่าเกลียดคุณ −15</div>` : ''}
      ${route.via ? `<div class="callout">เดินทัพผ่านแดนพันธมิตร ${REGION[route.via].name} — ถ้าแพ้ ผู้รอดกลับมาที่ ${REGION[f.from].name}</div>` : ''}
      ${sc ? `<div class="callout">ข้ามทะเลต้องจ่าย ${sc} ทอง</div>` : ''}
      ${tunnel ? '<div class="callout">แผนผังท่อระบายน้ำ: กำแพงดัสก์คราวน์ไม่มีผลในการบุกครั้งนี้</div>' : ''}
      <div class="slider-row"><label for="amt">จำนวนทหาร</label><input type="range" id="amt" min="1" max="${max}" value="${f.n}"><output id="amt-out">${f.n}</output></div>
      ${UI.quickArmy(f, max)}
      ${UI.leadPicker(f)}
      ${isAtk ? UI.tacticPicker(f.to, f.tactic) + UI.combatBreakdown(f.from, f.to, f.n, f.tactic) : ''}
      <div class="form-actions">
        <button class="btn" type="button" data-cmd="form-cancel">ยกเลิก</button>
        <button class="btn ${isAtk && route.betrayal ? 'btn-danger' : 'btn-primary'}" type="button" data-cmd="form-go">${isAtk ? (route.betrayal ? 'ทรยศและบุก' : 'ยืนยันการบุก') : 'ยืนยันการย้ายทัพ'} (1 แต้ม)</button>
      </div>`;
  },
  // ปุ่มลัดจัดทัพ: ไม่ต้องลากแถบซ้ำ ๆ บนมือถือ · "ทัพหลัก" = จัดจำนวน แผนบุก และผู้บัญชาการให้อัตโนมัติ
  quickArmy(f, max) {
    const sg = suggestArmy(G.player, f.from, f.to, f.type);
    const btn = (v, label, on) => `<button class="btn btn-sm qa${on ? ' on' : ''}" type="button" data-cmd="qamt" data-v="${v}">${label}</button>`;
    const mix = takeProportional(R(f.from).units, f.n);
    return `<div class="quick-army">
      <button class="btn btn-sm btn-primary qa-main" type="button" data-cmd="autoarmy" title="เหลือเฝ้าเมือง ${sg.garrison} นาย (ครึ่งหนึ่งของศัตรูรอบเมืองที่มองเห็น)">${icon('bolt')} ทัพหลัก ${sg.n}${f.type === 'attack' ? ` · ${TAC.attack[sg.tactic].name}${sg.heroes.length ? ' · มีผู้บัญชาการนำ' : ''}` : ''}</button>
      ${btn(0.25, '¼', f.n === Math.max(1, Math.round(max * 0.25)))}${btn(0.5, '½', f.n === Math.max(1, Math.round(max * 0.5)))}${btn(0.75, '¾', f.n === Math.max(1, Math.round(max * 0.75)))}${btn(1, 'ทั้งหมด', f.n === max)}
    </div>
    <div class="army-mix" id="army-mix">${UI.armyMixHTML(mix)}</div>`;
  },
  armyMixHTML(mix) {
    return Object.entries(mix).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span class="mix-chip">${esc(UNIT[k].nameTh)} <b>${n}</b></span>`).join('') || '<span class="muted">—</span>';
  },
  // ผู้บัญชาการที่อยู่เมืองต้นทางเลือกนำทัพได้ (0 แต้มเพิ่ม)
  leadPicker(f) {
    const hs = heroesAt(f.from, G.player);
    if (!hs.length) return '';
    f.heroes = f.heroes.filter(id => hs.some(h => h.id === id));
    const risk = f.type === 'attack' ? `แพ้ = บาดเจ็บพักฟื้น ${HERO_RULES.injuredSeasons} ฤดู · ทัพตายเกิน ${Math.round(HERO_RULES.overrunLossThreshold * 100)}% = ตายถาวร` : 'ย้ายไปประจำเมืองปลายทางพร้อมทัพ';
    return `<div class="h-sec">ผู้บัญชาการนำทัพ <small class="muted" style="font-family:var(--sans)">0 แต้ม · ${risk}</small></div>
      <div class="lead-row">${hs.map(h => `<button class="btn btn-sm lead-chip${f.heroes.includes(h.id) ? ' on' : ''}" type="button" data-cmd="lead" data-h="${h.id}" aria-pressed="${f.heroes.includes(h.id)}">${HeroArt.render(h)}<span>${esc(h.nameTh)}</span></button>`).join('')}</div>`;
  },
  bindForm(panel) {
    const s = panel.querySelector('#amt');
    if (!s || !UI.form) return;
    s.oninput = () => {
      UI.form.n = +s.value;
      panel.querySelector('#amt-out').textContent = s.value;
      const mixEl = panel.querySelector('#army-mix');
      if (mixEl) mixEl.innerHTML = UI.armyMixHTML(takeProportional(R(UI.form.from).units, UI.form.n));
      panel.querySelectorAll('.qa').forEach(b => b.classList.remove('on'));
      if (UI.form.type !== 'attack') return;
      if (view(UI.form.to).level < 2) {
        const st2 = knownStance(UI.form.to) || 'hold';
        const atk = Math.round(UI.form.n * tacticAttackMult(G.player, isAllied(G.player, R(UI.form.to).owner), UI.form.tactic, st2, R(UI.form.to).owner));
        const a = panel.querySelector('#cb-a'); if (a) a.textContent = atk;
        const bar = panel.querySelector('.crange'), mark = panel.querySelector('.crange-atk');
        if (bar && mark) mark.style.left = `${Math.min(100, (atk / +bar.dataset.scale) * 100).toFixed(1)}%`;
        return;
      }
      const pv = battlePreview(G.player, UI.form.to, UI.form.n, UI.form.tactic, knownStance(UI.form.to) || 'hold', UI.form.from, UI.form.heroes);
      if (pv.empty || !panel.querySelector('#cb-a')) return;
      panel.querySelector('#cb-a').textContent = pv.atk;
      panel.querySelector('#cb-d').textContent = pv.def;
      panel.querySelector('#cb-n').textContent = UI.form.n;
      panel.querySelector('#cb-v').innerHTML = verdictTag(pv.verdict);
      panel.querySelector('#cb-ab').style.width = `${(pv.atk / (pv.atk + pv.def || 1)) * 100}%`;
    };
  },
  confirmForm() {
    const f = UI.form, p = G.player;
    if (!f) return;
    if (f.type === 'move') {
      const res = Cmd.move(p, f.from, f.to, f.n, { heroes: f.heroes });
      if (res.error) { UI.toast(res.error); return; }
      UI.form = null; UI.sel = f.to;
      UI.render();
      if (isCamp(f.to)) Sfx.sfxEncamp();
      FX.march(f.from, f.to, 'move');
      FX.float(f.from, `−${f.n}`, 'info');
      FX.float(f.to, `+${f.n}`, 'gain', 500);
      return;
    }
    const snap = Cutscene.snap();
    const res = Cmd.attack(p, f.from, f.to, f.n, f.tactic, { heroes: f.heroes });
    if (res.error) { UI.toast(res.error); return; }
    const rep = res.report;
    // คัตซีนปะทะ (v2.1): เล่นทันทีหลังวาดแผนที่ใหม่ ม่านคัตซีนบังจอจึงกดซ้ำไม่ได้ · ฉากผู้บัญชาการสิ้นชีพที่ปะทะเล่นไปแล้วไม่ต้องซ้ำ
    const clash = res.clash && Cutscene.shouldPlayClash(res.clash, p) ? res.clash : null;
    const scenes = UI.withoutClashFalls(Cutscene.diff(snap), clash ? [clash] : []);
    if (clash) {
      UI.form = null; UI.sel = rep.captured ? f.to : f.from;
      UI.render();
      Cutscene.playClash(clash).then(() => Cutscene.run(scenes)).then(() => UI.battleReport(rep));
      return;
    }
    Sfx.play('war');
    if (rep.betrayal) setTimeout(() => Sfx.play('covert'), 450);
    if (rep.captured) setTimeout(() => Sfx.play(isCamp(f.to) ? 'encamp' : 'capture'), FX.reduced() ? 300 : 1100);
    UI.form = null; UI.sel = rep.captured ? f.to : f.from;
    UI.render();
    // ลูกศรเดินทัพ → ดาบปะทะ + เมืองสั่น → ผลแพ้ทาง/ชนะทาง แล้วจึงเปิดรายงาน
    FX.march(f.from, f.to, 'attack');
    FX.clash(f.to, 550);
    if (rep.tag !== 'neutral') FX.float(f.to, rep.tag === 'atk_win' ? 'ชนะทาง!' : 'แพ้ทาง!', rep.tag === 'atk_win' ? 'gold' : 'loss', 700);
    if (rep.stance === 'scorched') FX.smokeBurst(f.to, 700);
    FX.float(f.to, rep.captured ? 'ยึดได้!' : rep.raid ? `เผาเสบียง −${rep.foodBurned}` : `−${rep.atkLoss}`, rep.captured || rep.raid ? 'gold' : 'loss', 1100);
    if (rep.captured && rep.plunderGold) FX.float(f.to, `+${rep.plunderGold} ทอง`, 'gold', 1500);
    setTimeout(() => Cutscene.run(scenes).then(() => UI.battleReport(rep)), FX.reduced() ? 0 : 1500);
  },
  // ตัดฉาก heroFall ของผู้บัญชาการที่สิ้นชีพในคัตซีนปะทะที่เล่นแล้ว (ฉากฉีกกระดาษแทน)
  withoutClashFalls(scenes, clashes) {
    const torn = new Set();
    (clashes || []).forEach(c => [c.attacker, c.defender].forEach(sd => (sd.heroOutcomes || []).forEach(o => { if (o.status === 'slain') torn.add(o.heroId); })));
    return torn.size ? scenes.filter(sc => !(sc.id === 'heroFall' && torn.has(sc.data.hero))) : scenes;
  },
  askMove(from, to) { UI.openForm('move', from, to); },
  askAttack(from, to) { UI.openForm('attack', from, to); },

  // =========================================================== เมนูตั้งค่า
  openMenu() {
    const calm = document.body.classList.contains('calm');
    UI.modal({
      iconName: 'gear', title: 'ตั้งค่าและเมนู',
      html: `<div class="cmd-grid">
        <button class="btn" type="button" id="m-help">${icon('help')} วิธีเล่น</button>
        <button class="btn" type="button" id="m-save">${icon('save')} บันทึกเกม</button>
        <button class="btn" type="button" id="m-calm" aria-pressed="${calm}">${icon('summer')} ${calm ? 'เปิดแอนิเมชัน' : 'ลดแอนิเมชัน'}</button>
        <button class="btn" type="button" id="m-sound" aria-pressed="${Sfx.enabled()}">${Sfx.icon()} เสียงเอฟเฟกต์<small>${Sfx.enabled() ? 'เปิดอยู่ · แตะเพื่อปิด' : 'ปิดอยู่ · แตะเพื่อเปิด'}</small></button>
        <button class="btn" type="button" id="m-bgm" aria-pressed="${Sfx.bgmEnabled()}">${Sfx.musicIcon()} เพลงพื้นหลัง<small>${Sfx.bgmEnabled() ? 'เปิดอยู่ · แตะเพื่อปิด' : 'ปิดอยู่ · แตะเพื่อเปิด'}</small></button>
        <button class="btn" type="button" id="m-speed" aria-pressed="${UI.speed() === 2}">${icon('hourglass')} ความเร็วตาบอท<small>${UI.speed()}x · แตะเพื่อเปลี่ยนเป็น ${UI.speed() === 2 ? 1 : 2}x</small></button>
        <button class="btn" type="button" id="m-hall">${icon('laurel')} ทำเนียบเกียรติยศ<small>${Object.keys(Achievements.load().unlocked).length}/${Achievements.LIST.length} ความสำเร็จ</small></button>
        <button class="btn" type="button" id="m-cut" aria-pressed="${Cutscene.enabled()}">${icon('scroll')} ${Cutscene.enabled() ? 'ปิดคัตซีน' : 'เปิดคัตซีน'}</button>
        <div class="clash-mode" role="radiogroup" aria-label="โหมดคัตซีนปะทะ">
          <span class="clash-mode-t">${icon('sword')} คัตซีนปะทะ${Cutscene.enabled() ? '' : ' <small>(คัตซีนปิดอยู่)</small>'}</span>
          ${[['major', 'เฉพาะศึกใหญ่'], ['heroes', 'ทุกศึกที่มี Hero'], ['off', 'ปิด']].map(([m, l]) => `<button class="btn${Cutscene.clashMode() === m ? ' on' : ''}" type="button" role="radio" aria-checked="${Cutscene.clashMode() === m}" data-clash="${m}">${l}</button>`).join('')}
        </div>
        <button class="btn btn-danger" type="button" id="m-new">${icon('skull')} เริ่มเกมใหม่</button>
      </div><div class="reason" id="m-msg"></div>`,
      buttons: [{ label: 'ปิด' }],
      onOpen: box => {
        box.querySelector('#m-help').onclick = () => { UI.closeModal(); UI.openHelp(); };
        box.querySelector('#m-save').onclick = () => { box.querySelector('#m-msg').textContent = G.tutorial ? 'บทเรียนไม่บันทึกเกม' : saveGame() ? 'บันทึกแล้ว' : 'บันทึกไม่สำเร็จ (เบราว์เซอร์ไม่อนุญาตให้เก็บข้อมูล)'; };
        box.querySelector('#m-calm').onclick = () => {
          document.body.classList.toggle('calm');
          try { localStorage.setItem('dusk-calm', document.body.classList.contains('calm') ? '1' : '0'); } catch (e) { /* ไม่มี storage */ }
          UI.closeModal(); UI.openMenu();
        };
        box.querySelector('#m-sound').onclick = () => { Sfx.setEnabled(!Sfx.enabled()); Sfx.play('click'); UI.closeModal(); UI.openMenu(); UI.renderHUD(); };
        box.querySelector('#m-bgm').onclick = () => { Sfx.setBgmEnabled(!Sfx.bgmEnabled()); Sfx.play('click'); UI.closeModal(); UI.openMenu(); UI.renderHUD(); };
        box.querySelector('#m-speed').onclick = () => { UI.setSpeed(UI.speed() === 2 ? 1 : 2); UI.closeModal(); UI.openMenu(); };
        box.querySelector('#m-hall').onclick = () => { UI.closeModal(); UI.openHall(); };
        box.querySelector('#m-cut').onclick = () => { Cutscene.setEnabled(!Cutscene.enabled()); UI.closeModal(); UI.openMenu(); };
        box.querySelectorAll('[data-clash]').forEach(b => b.onclick = () => { Cutscene.setClashMode(b.dataset.clash); Sfx.play('click'); UI.closeModal(); UI.openMenu(); });
        const nb = box.querySelector('#m-new');
        nb.onclick = () => {
          if (nb.dataset.armed) { location.reload(); return; }
          nb.dataset.armed = '1';
          nb.innerHTML = `${icon('skull')} แตะอีกครั้งเพื่อยืนยัน`;
          box.querySelector('#m-msg').textContent = 'เกมที่บันทึกอัตโนมัติไว้ยังเล่นต่อได้จากหน้าแรก';
        };
      },
    });
  },

  // =========================================================== แผนที่ (7 เลเยอร์)
  // 1 parchment → 2 terrain → 3 territories → 4 routes → 5 cities → 6 fx → 7 season
  buildMap() {
    const svg = $('#map');
    const M = THEME.map;
    svg.innerHTML = `
      <defs>
        <radialGradient id="parch" cx="50%" cy="48%" r="72%">
          <stop offset="0%" stop-color="${M.parch}"/><stop offset="70%" stop-color="#DDCBA3"/><stop offset="100%" stop-color="${M.parchEdge}"/>
        </radialGradient>
        <radialGradient id="vignette" cx="50%" cy="50%" r="68%"><stop offset="60%" stop-color="${M.ink}" stop-opacity="0"/><stop offset="100%" stop-color="${M.ink}" stop-opacity=".32"/></radialGradient>
        <radialGradient id="sun-glare" cx="18%" cy="4%" r="60%"><stop offset="0%" stop-color="#FFF1C2" stop-opacity=".55"/><stop offset="45%" stop-color="#FFE29A" stop-opacity=".12"/><stop offset="100%" stop-color="#FFE29A" stop-opacity="0"/></radialGradient>
        <radialGradient id="autumn-vig" cx="50%" cy="50%" r="70%"><stop offset="55%" stop-color="#5A2E12" stop-opacity="0"/><stop offset="100%" stop-color="#5A2E12" stop-opacity=".55"/></radialGradient>
        <radialGradient id="frost" cx="50%" cy="50%" r="72%"><stop offset="68%" stop-color="#EAF3FA" stop-opacity="0"/><stop offset="100%" stop-color="#EAF3FA" stop-opacity=".6"/></radialGradient>
        <clipPath id="map-clip"><rect x="56" y="56" width="888" height="868"/></clipPath>
        <clipPath id="land-clip"><path d="${LAND_PATH}" clip-rule="evenodd"/></clipPath>
        <clipPath id="sea-clip"><path d="${SEA_PATH}"/></clipPath>
        <marker id="head-gold" viewBox="-1 -1 12 12" refX="6" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M0 0 10 5 0 10 2.5 5z" fill="#C9961E" stroke="${PAPER.cut}" stroke-width="1"/><path d="M0 0 10 5 2.5 5z" fill="#E5B84B"/></marker>
        <marker id="head-red" viewBox="-1 -1 12 12" refX="6" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M0 0 10 5 0 10 2.5 5z" fill="#9E1F1F" stroke="${PAPER.cut}" stroke-width="1"/><path d="M0 0 10 5 2.5 5z" fill="#D04A3F"/></marker>
        <marker id="head-shadow" viewBox="-1 -1 12 12" refX="6" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M0 0 10 5 0 10 2.5 5z" fill="${PAPER.shadow}"/></marker>
      </defs>
      <g class="map-ground">
      <g id="layer-parchment">
        <g id="parch-texture"><rect x="40" y="40" width="920" height="900" fill="url(#parch)"/></g>
        <g id="paper-sea">
          <path d="${SEA_PATH}" fill="#5F7E90" opacity=".62"/>
          <g clip-path="url(#sea-clip)">
            <path d="${SEA_PATH}" fill="none" stroke="${PAPER.shadow}" stroke-width="56" opacity="${PAPER.shadowOp}" transform="translate(3 4)"/>
            <path d="${SEA_PATH}" fill="none" stroke="#9FB6C1" stroke-width="56"/>
            <path d="${SEA_PATH}" fill="none" stroke="#C3D2D6" stroke-width="22"/>
            <path d="${LAND_PATH}" fill-rule="evenodd" fill="${PAPER.shadow}" opacity=".3" transform="translate(4 5)"/>
          </g>
          <path d="${SEA_PATH}" fill="none" stroke="${M.ink}" stroke-width="1.2" opacity=".55"/>
          <path d="${SEA_PATH}" fill="none" stroke="${PAPER.cut}" stroke-width="1.6" transform="translate(-1 -1)" clip-path="url(#land-clip)"/>
        </g>
        <rect x="40" y="40" width="920" height="900" fill="url(#vignette)"/>
        <rect x="47" y="47" width="906" height="886" fill="none" stroke="${M.gold}" stroke-width="3"/>
        <rect x="56" y="56" width="888" height="868" fill="none" stroke="${M.ink}" stroke-width="1" opacity=".45"/>
      </g>
      <g id="layer-terrain" pointer-events="none">${terrainSVG()}</g>
      <g clip-path="url(#map-clip)"><g id="layer-territories" clip-path="url(#land-clip)"></g></g>
      <g id="layer-routes" pointer-events="none"></g>
      <rect class="ground-tint" x="40" y="40" width="920" height="900" pointer-events="none"/>
      </g>
      <g id="layer-nodes"></g>
      <g id="layer-heroes"></g>
      <g id="layer-fx" pointer-events="none"><g id="fx-persist"></g><g id="fx-live"></g></g>
      <g id="layer-season" pointer-events="none" clip-path="url(#map-clip)"></g>`;
    UI.seasonShown = null;
    MapRenderer.init();
    MapView.apply();
    UI.bakeParchment();
  },

  // พื้นกระดาษที่มี feTurbulence หนักเกินจะวาดใหม่ทุกครั้งที่ลาก/ซูม จึงอบเป็นภาพครั้งเดียวแล้วแทนที่
  // (ใส่ลายเนื้อกระดาษ paper-grain ตามพิมพ์เขียวข้อ 5 ไว้ในภาพนี้ด้วย) ถ้าอบไม่สำเร็จจะใช้ฟิลเตอร์สดต่อไป
  bakeParchment() {
    const swap = url => {
      const g = $('#parch-texture');
      if (g && url) g.innerHTML = `<image href="${url}" x="40" y="40" width="920" height="900" preserveAspectRatio="none"/>`;
    };
    if (UI._parchURL) { swap(UI._parchURL); return; }
    const M = THEME.map;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1380" height="1350" viewBox="40 40 920 900">
      <defs>
        <radialGradient id="pb" cx="50%" cy="48%" r="72%"><stop offset="0%" stop-color="${M.parch}"/><stop offset="70%" stop-color="#DDCBA3"/><stop offset="100%" stop-color="${M.parchEdge}"/></radialGradient>
        <filter id="pn" filterUnits="userSpaceOnUse" x="40" y="40" width="920" height="900"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="11" result="n"/>
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 .32  0 0 0 0 .24  0 0 0 0 .14  0 0 0 .1 0"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in="SourceGraphic" mode="multiply"/></filter>
        <filter id="pf" filterUnits="userSpaceOnUse" x="40" y="40" width="920" height="900"><feTurbulence type="fractalNoise" baseFrequency=".012 .18" numOctaves="2" seed="4"/>
          <feColorMatrix type="matrix" values="0 0 0 0 .36  0 0 0 0 .27  0 0 0 0 .16  0 0 0 .14 0"/></filter>
        <filter id="paper-grain" filterUnits="userSpaceOnUse" x="40" y="40" width="920" height="900"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="4" result="noise"/>
          <feDiffuseLighting in="noise" lighting-color="#fff8e7" surfaceScale="1.2"><feDistantLight azimuth="45" elevation="60"/></feDiffuseLighting></filter>
      </defs>
      <rect x="40" y="40" width="920" height="900" fill="url(#pb)" filter="url(#pn)"/>
      <rect x="40" y="40" width="920" height="900" filter="url(#paper-grain)" opacity=".22" style="mix-blend-mode:multiply"/>
      <rect x="40" y="40" width="920" height="900" filter="url(#pf)"/></svg>`;
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 1380; c.height = 1350;
        c.getContext('2d').drawImage(img, 0, 0);
        UI._parchURL = c.toDataURL('image/jpeg', 0.9);
        swap(UI._parchURL);
      } catch (e) { /* เบราว์เซอร์ไม่ยอมให้อ่านภาพ ใช้ฟิลเตอร์สดต่อ */ }
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  },

  renderMap() {
    MapRenderer.update(); // diff: แก้เฉพาะเขตแดน/เส้นทาง/โหนด/ตัวหมากที่เปลี่ยน
    UI.renderPersistentFx();
    UI.renderSeasonLayer();
    const hint = $('#pick-hint');
    if (UI.mode) {
      const n = Object.keys(UI.validTargets()).length;
      hint.innerHTML = `<span>${UI.mode.type === 'move' ? 'เลือกเมืองปลายทาง' : 'เลือกเป้าหมายที่จะบุก'} จาก ${REGION[UI.mode.from].name}${n ? '' : ' — ไม่มีเป้าหมายที่ไปได้'}</span>
        <button class="btn btn-sm" type="button" id="pick-cancel">${icon('close')} ยกเลิก</button>`;
      hint.classList.remove('hidden');
      $('#pick-cancel').onclick = () => { UI.mode = null; UI.render(); };
    } else hint.classList.add('hidden');
  },

  // ---------- 3) เขตแดน: Voronoi จากพิกัดเมือง (วาดโดย MapRenderer แบบ diff)
  renderTerritories() { MapRenderer.updateTerritories(); },

  // ---------- 4) เส้นทาง: ถนน (หมึก) / ทะเล (ฟ้า) — เส้นที่เดินทัพได้สว่างเป็นทอง (ย้าย) หรือแดง (บุก)
  routeHighlights() {
    const hl = {};
    const mark = (a, b, kind) => { const k = [a, b].sort().join('|'); if (hl[k] !== 'attack') hl[k] = kind; };
    const p = G.player;
    let from = null, kinds = [];
    if (UI.form) {
      const f = UI.form;
      if (f.type === 'move') mark(f.from, f.to, 'move');
      else { const t = attackTargets(p, f.from).find(a => a.target === f.to); if (t && t.via) { mark(f.from, t.via, 'attack'); mark(t.via, f.to, 'attack'); } else mark(f.from, f.to, 'attack'); }
      return hl;
    }
    if (UI.mode) { from = UI.mode.from; kinds = [UI.mode.type]; }
    else if (UI.sel && R(UI.sel).owner === p && !G.over) { from = UI.sel; kinds = ['move', 'attack']; }
    if (!from || R(from).capturedThisTurn || R(from).troops < 2 || G.ap < 1) return hl; // สั่งจากเมืองนี้ไม่ได้ = ไม่ต้องไฮไลต์
    if (kinds.includes('move')) moveTargets(p, from).forEach(t => mark(from, t.target, 'move'));
    if (kinds.includes('attack')) attackTargets(p, from).forEach(t => {
      if (t.via) { mark(from, t.via, 'attack'); mark(t.via, t.target, 'attack'); } else mark(from, t.target, 'attack');
    });
    return hl;
  },
  renderRoutes() { MapRenderer.updateRoutes(); },
  // ---------- 5) หมุดเมือง + ตัวหมาก Hero (MapRenderer)
  renderCities() { MapRenderer.updateNodes(); MapRenderer.updateHeroes(); },

  // ---------- 6) เอฟเฟกต์ถาวร: ควันไฟในเมืองที่ใกล้เกิดกบฏ
  renderPersistentFx() {
    const f = UI.form;
    const plan = f ? marchArrowSVG(REGION[f.from], REGION[f.to], f.type === 'attack') : '';
    $('#fx-persist').innerHTML = plan + REGION_IDS.filter(rid => !isNeutral(R(rid).owner) && R(rid).unrest > 75).map(rid => {
      const st = REGION[rid];
      return `<g transform="translate(${st.x + 18} ${st.y - 40})">${[0, 1, 2].map(i => `<circle class="fx-smoke" cx="${i * 5 - 5}" cy="0" r="${6 + i * 2}" style="animation-delay:${i * 0.9}s"/>`).join('')}</g>`;
    }).join('');
  },

  // ---------- 7) บรรยากาศฤดูกาล: แผ่นกรองสี + ของตกแต่ง + อนุภาค (pointer-events: none)
  renderSeasonLayer() {
    const sid = season().id;
    document.body.dataset.season = sid;
    if (UI.seasonShown === sid) return;
    UI.seasonShown = sid;
    const cfg = SEASON_FX[sid];
    let seed = sid.length * 97 + 13;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const between = ([a, b]) => a + rnd() * (b - a);
    const parts = Array.from({ length: cfg.count }, () => {
      const glint = cfg.shape === 'glint';
      const x = glint ? 80 + rnd() * 840 : 40 + rnd() * 900;
      const y = glint ? 60 + rnd() * 150 : 40;
      const dur = between(cfg.dur), size = between(cfg.size), dx = between(cfg.drift);
      const color = cfg.colors[Math.floor(rnd() * cfg.colors.length)];
      let shape;
      const z = n => n.toFixed(1);
      // ใบไม้: ข้าวหลามตัดพับครึ่ง สองซีกสว่าง/เข้ม
      if (cfg.shape === 'leaf') shape = `<path d="M0 ${z(-size)} L${z(size * 0.6)} 0 L0 ${z(size)} Z" fill="${color}"/><path d="M0 ${z(-size)} L${z(-size * 0.6)} 0 L0 ${z(size)} Z" fill="${mixHex(color, '#5A2E12', 0.3)}"/>`;
      // กลีบดอกไม้: ว่าวกระดาษเล็ก
      else if (cfg.shape === 'petal') shape = `<path d="M0 ${z(-size)} L${z(size * 0.55)} ${z(-size * 0.1)} L0 ${z(size * 0.7)} L${z(-size * 0.55)} ${z(-size * 0.1)} Z" fill="${color}" opacity=".95"/>`;
      else if (glint) shape = `<path d="M0 ${-size} L${size * 0.22} ${-size * 0.22} L${size} 0 L${size * 0.22} ${size * 0.22} L0 ${size} L${-size * 0.22} ${size * 0.22} L${-size} 0 L${-size * 0.22} ${-size * 0.22} Z" fill="${color}"/>`;
      // หิมะ: หกเหลี่ยมกระดาษตัด
      else shape = `<path d="${[0, 1, 2, 3, 4, 5].map(i => `${i ? 'L' : 'M'}${z(size * Math.cos(i * Math.PI / 3))} ${z(size * Math.sin(i * Math.PI / 3))}`).join(' ')} Z" fill="${color}" stroke="#C9D6E0" stroke-width=".5" opacity=".95"/>`;
      return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><g class="fx-particle p-${cfg.anim}" style="--dx:${dx.toFixed(0)}px;--dur:${dur.toFixed(1)}s;--delay:-${(rnd() * dur).toFixed(1)}s">${shape}</g></g>`;
    }).join('');
    let decor = '';
    if (sid === 'summer') decor = '<rect x="40" y="40" width="920" height="900" fill="url(#sun-glare)"/>';
    if (sid === 'autumn') decor = '<rect class="season-vignette" x="40" y="40" width="920" height="900" fill="url(#autumn-vig)"/>';
    if (sid === 'winter') {
      const flake = (x, y, s, o) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#FFFFFF" opacity="${o}"><path d="${ICON_PATHS.winter}" transform="translate(-12 -12)"/></g>`;
      decor = `<rect x="40" y="40" width="920" height="900" fill="url(#frost)"/>
        <rect x="52" y="52" width="896" height="876" fill="none" stroke="#FFFFFF" stroke-width="12" opacity=".28"/>
        <rect x="62" y="62" width="876" height="856" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="14 6 4 6" opacity=".35"/>
        ${flake(78, 160, 1.3, .35)}${flake(925, 300, 1, .3)}${flake(70, 820, 1.5, .3)}${flake(930, 900, 1.2, .35)}${flake(520, 70, .9, .25)}`;
    }
    $('#layer-season').innerHTML = `<rect class="season-tint" x="40" y="40" width="920" height="900"/>${decor}${parts}`;
  },

  validTargets() {
    const out = {};
    if (!UI.mode) return out;
    const { type, from } = UI.mode;
    if (type === 'move') moveTargets(G.player, from).forEach(t => { out[t.target] = { kind: 'move', sea: t.sea }; });
    else attackTargets(G.player, from).forEach(t => { out[t.target] = { kind: 'attack', ...t }; });
    return out;
  },

  onRegion(rid) {
    if (UI._preview) { UI._preview.remove(); UI._preview = null; }
    if (UI.mode) {
      const t = UI.validTargets()[rid];
      const { from, type } = UI.mode;
      if (t) { UI.openForm(type, from, rid); return; }
      if (rid === from) { UI.mode = null; UI.render(); return; }
      UI.toast('เลือกได้เฉพาะเมืองที่มีวงประกะพริบ');
      return;
    }
    UI.form = null;
    UI.sel = rid;
    UI.cueActive = false;
    if (isMobile()) { if (UI.sheetState === 'peek') UI.setSheet('half'); } else UI.toggleCollapse(false);
    UI.render();
  },

  // =========================================================== แผงเมือง
  // สถิติเมืองแบบแถวเดียว: ไอคอน + ตัวเลข (คำอธิบายเต็มอยู่ใน title)
  cityStats(rid, v, goldNow, foodNow) {
    const r = R(rid), st = REGION[rid];
    const chip = (ic, val, title, cls = '') => `<span class="gs ${cls}" title="${esc(title)}">${icon(ic)}<b>${val}</b></span>`;
    const troops = v.level === 1 ? `${v.troopsText}` : v.troopsText;
    const troopsTitle = v.level === 1 ? `ทหารคร่าว ๆ ${v.troopsMin}${v.troopsMax ? `–${v.troopsMax}` : '+'} นาย` : v.level === 0 ? 'ไม่รู้จำนวนทหาร (หมอกสงคราม)' : `ทหาร ${r.troops} นาย`;
    const wall = v.wall == null ? '?' : `<span class="dots">${[0, 1, 2].map(i => `<i class="${i < v.wall ? (v.level === 2 && i >= v.effWall ? 'sab' : 'on') : ''}"></i>`).join('')}</span>`;
    const dv = defenseView(rid, null, false, null);
    const def = dv.level === 2 ? dv.est : dv.level === 1 ? `~${dv.lo}${dv.hi ? `–${dv.hi}` : '+'}` : '?';
    const unrestCls = r.unrest > 75 ? 'bad' : r.unrest > 60 ? 'warn' : '';
    const showUnrest = !isNeutral(r.owner) && v.unrest != null && r.unrest > 0; // 0% ไม่ต้องโชว์ ลดของบนจอ
    return `<div class="goal-strip city-stats">
      ${chip('troops', troops, troopsTitle)}
      <span class="gs" title="กำแพง ${v.wall == null ? 'ไม่ทราบ' : `${v.wall} ระดับ`}">${icon('wall')}${wall}</span>
      ${chip('shield', def, 'พลังป้องกัน (ทหาร × โบนัสป้อมและเผ่า)')}
      ${chip('coin', v.level === 2 ? `+${goldNow}` : '?', `ทองฤดูนี้ (ฐาน ${r.baseGold})`)}
      ${chip('wheat', v.level === 2 ? `+${foodNow}` : '?', `เสบียงฤดูนี้ (ฐาน ${st.baseFood})`)}
      ${showUnrest ? chip('flame', `${r.unrest}%`, `ความไม่สงบ ${r.unrest}% · เกิน 75% เสี่ยงกบฏ`, unrestCls) : ''}
    </div>`;
  },

  renderPanel() {
    const panel = $('#panel');
    const key = UI.form ? `f:${UI.form.from}>${UI.form.to}` : UI.sel ? `c:${UI.sel}` : 'k';
    if (UI._panelKey !== key) { panel.scrollTop = 0; UI._panelKey = key; }
    const bind = () => panel.querySelectorAll('[data-cmd]').forEach(b => { b.onclick = () => UI.panelCommand(b.dataset.cmd, b.dataset); });
    if (UI.form) { panel.innerHTML = UI.formView(); bind(); UI.bindForm(panel); return; }
    if (UI.sel == null) { panel.innerHTML = UI.kingdomView(); bind(); return; }
    const rid = UI.sel, r = R(rid), st = REGION[rid], own = r.owner === G.player, p = G.player;
    const s = season();
    const uf = 1 - r.unrest * 0.005;
    const goldNow = r.goldBlockedThisTurn ? 0 : Math.round(r.baseGold * s.goldMult * uf * (own ? FACTION[p].bonuses.goldIncomeMult : 1));
    const foodNow = Math.round(st.baseFood * s.foodMult * uf);
    const tags = [];
    if (st.isThrone) tags.push('<span class="tag gold">ดัสก์คราวน์</span>');
    if (!isNeutral(r.owner) && F(r.owner).capitalId === rid) tags.push('<span class="tag gold">เมืองหลวง</span>');
    if (r.isolated) tags.push(`<span class="tag foe">${icon('chainBroken')} ถูกตัดขาด: ผลผลิตครึ่งเดียว${r.owner === G.player ? ' เกณฑ์ทหารไม่ได้' : ''}</span>`);
    if (!isNeutral(r.owner) && F(r.owner).brandedTurns > 0) tags.push(`<span class="tag foe">กบฏแผ่นดิน ${F(r.owner).brandedTurns} ฤดู</span>`);
    if (st.seaNeighbors.length) tags.push(`<span class="tag">ท่าเรือ → ${REGION[st.seaNeighbors[0]].name}</span>`);
    const v = view(rid);
    if (!own) tags.push(`<span class="tag ${v.level === 2 ? 'ally' : v.level === 1 ? 'gold' : ''}">${icon('eye')} ${INTEL_LABEL[v.level]}${v.intelTurns > 0 ? ` · ${v.intelTurns} ฤดู` : ''}</span>`);
    if (r.capturedThisTurn) tags.push('<span class="tag foe">เพิ่งถูกยึด</span>');
    if (v.level === 2 && r.wallSabotagedTurns > 0) tags.push('<span class="tag foe">กำแพงถูกบ่อนทำลาย</span>');
    if (v.level === 2 && r.goldBlockedThisTurn) tags.push('<span class="tag foe">ปิดเมืองกักโรค</span>');
    if (v.level === 2 && r.scorchedTurns > 0) tags.push(`<span class="tag foe">ถูกเผา ${r.scorchedTurns} ฤดู</span>`);
    if (!own && !isNeutral(r.owner)) {
      tags.push(isAllied(p, r.owner) ? '<span class="tag ally">พันธมิตร</span>' : `<span class="tag ${rel(p, r.owner) < 0 ? 'foe' : ''}">ความสัมพันธ์ ${rel(p, r.owner)}</span>`);
    }
    const unrestColor = r.unrest > 75 ? 'var(--bad)' : r.unrest > 60 ? 'var(--warn)' : 'var(--good)';
    let html = `
      <div class="rp-head">${emblem(r.owner)}<div style="flex:1"><h3 style="color:var(--text)">${st.name}</h3><div class="rp-sub">${factionName(r.owner)}${!isNeutral(r.owner) ? ' · ' + esc(F(r.owner).leaderName) : ''}</div></div>
        <button class="btn icon-btn" type="button" data-cmd="deselect" aria-label="กลับไปภาพรวมอาณาจักร">${icon('close')}</button></div>
      <div class="tags">${tags.join('')}</div>
      ${UI.cityStats(rid, v, goldNow, foodNow)}
      ${UI.cityHeroes(rid, v)}
${own && r.mercTurns > 0 ? `<div class="reason">${icon('coin')} ทหารรับจ้าง ${unitSum(r.mercUnits)} นาย · สัญญาเหลือ ${r.mercTurns} ฤดู</div>` : ''}`;
    if (own) html += UI.ownCommands(rid);
    else html += UI.enemyCommands(rid);
    panel.innerHTML = html;
    bind();
  },

  ownSummary() {
    const mine = regionsOf(G.player);
    return `<div class="h-sec">เมืองของคุณ (${mine.length})</div><div class="src-list">${mine.map(r =>
      `<button class="btn btn-sm" type="button" data-cmd="select" data-r="${r.id}"><span>${REGION[r.id].name}</span><span class="num">${icon('troops')} ${r.troops}${r.unrest > 60 ? ` ${icon('warn', 'warn')}` : ''}</span></button>`).join('')}</div>`;
  },

  ownCommands(rid) {
    const p = G.player, r = R(rid);
    const checks = {
      move: !moveTargets(p, rid).length ? 'ไม่มีเมืองของคุณที่ติดกัน' : r.capturedThisTurn ? 'เพิ่งยึดได้ในฤดูนี้' : r.troops < 2 ? 'ทหารไม่พอ' : G.ap < 1 ? 'แต้มคำสั่งไม่พอ' : null,
      attack: r.capturedThisTurn ? 'เพิ่งยึดได้ในฤดูนี้ ยังบุกต่อไม่ได้' : r.troops < 2 ? 'ทหารไม่พอ' : G.ap < 1 ? 'แต้มคำสั่งไม่พอ' : null,
      recruit: Cmd.checkRecruit(p, rid),
      wall: Cmd.checkWall(p, rid),
      feast: Cmd.checkFeast(p, rid),
    };
    const wc = wallCost(p, r);
    const tip = { attack: 'เลือกเป้าหมายบนแผนที่', move: 'ย้ายทหารไปเมืองของคุณที่ติดกัน', recruit: `${recruitGoldCost(p)} ทอง · ${ACT.recruit.foodCost} เสบียง`, wall: wc == null ? 'กำแพงสูงสุดแล้ว' : `${wc} ทอง → กำแพงระดับ ${r.wall + 1}`, feast: `${ACT.feast.goldCost} ทอง · ความไม่สงบ ${ACT.feast.unrestDelta}` };
    const b = (cmd, ic, label, sub) => `<button class="btn" type="button" data-cmd="${cmd}" ${checks[cmd] || G.over ? 'disabled' : ''} title="${esc(checks[cmd] || tip[cmd])}">${icon(ic)} ${label}${sub ? `<small>${sub}</small>` : ''}</button>`;
    const reasons = Object.entries(checks).filter(([, v]) => v).map(([k, v]) => `${{ move: 'ย้ายทัพ', attack: 'บุก', recruit: 'เกณฑ์', wall: 'กำแพง', feast: 'งานเลี้ยง' }[k]}: ${v}`);
    const eff = effectiveStance(r);
    const stanceBtns = DEFENSE_STANCES.map(stc => {
      const err = Cmd.checkStance(p, rid, stc);
      const on = r.defenseStance === stc;
      return `<button class="btn stance${on ? ' on' : ''}" type="button" data-cmd="stance" data-s="${stc}" aria-pressed="${on}" ${(err && !on) || G.over ? 'disabled' : ''} title="${esc(err || TACTIC_DESC[stc])}">
        ${icon(TACTIC_ICON[stc])}<span>${STANCE_SHORT_NAME[stc]}</span></button>`;
    }).join('');
    return `<div class="h-sec">แผนรับ <small class="muted" style="font-family:var(--sans)">ฟรี · มีผลตอนถูกบุก</small></div>
      <div class="stance-row">${stanceBtns}</div>
      ${(() => { const why = DEFENSE_STANCES.filter(x => x !== r.defenseStance).map(x => [x, Cmd.checkStance(p, rid, x)]).filter(([, e]) => e && e !== 'แต้มคำสั่งไม่พอ'); return why.length ? `<div class="reason">${why.map(([x, e]) => `${STANCE_SHORT_NAME[x]}: ${e}`).join(' · ')}</div>` : ''; })()}
      ${eff !== r.defenseStance ? `<div class="reason">ตอนนี้มีผลเป็น${TAC.defense[eff].name} (${r.defenseStance === 'scorched' ? 'ไม่มีเมืองให้ถอย' : 'ปักหลักไม่ได้ฤดูนี้'})</div>` : ''}
      <div class="h-sec">คำสั่ง <small class="muted" style="font-family:var(--sans)">ใช้ 1 แต้ม</small></div>
      <div class="cmd-grid c3">
        ${b('attack', 'sword', 'บุก', '')}
        ${b('move', 'march', 'ย้ายทัพ', '')}
        ${b('recruit', 'troops', `เกณฑ์ +${recruitCost(p).count}`, `${recruitGoldCost(p)} ทอง`)}
        ${b('wall', 'wall', 'กำแพง', wc == null ? 'เต็มแล้ว' : `${wc} ทอง`)}
        ${b('feast', 'feast', 'งานเลี้ยง', `${ACT.feast.goldCost} ทอง`)}
        ${UI.mercButton(rid)}
        ${UI.ritualButton(rid)}
      </div>
      <div class="reason">${G.over ? '' : reasons.slice(0, 2).join(' · ')}</div>`;
  },

  // มรกต: จ้างทหารรับจ้าง (ไม่ใช้แต้ม ฤดูละครั้ง)
  mercButton(rid) {
    const a = abilityOf(G.player, 'mercenaries');
    if (!a) return '';
    const err = Cmd.checkMercs(G.player, rid);
    return `<button class="btn" type="button" data-cmd="mercs" ${err || G.over ? 'disabled' : ''} title="${esc(err || `ค่าจ้าง ${a.upkeepGold} ทอง/ฤดู · อยู่ ${a.contractSeasons} ฤดูแล้วออก`)}">${icon('coin')} รับจ้าง +${a.troops}<small>${a.goldCost} ทอง ฟรีแต้ม</small></button>`;
  },

  enemyCommands(rid) {
    const p = G.player, r = R(rid);
    let html = '';
    const sources = regionsOf(p).map(src => {
      const t = attackTargets(p, src.id).find(a => a.target === rid);
      if (!t) return null;
      const send = Math.max(1, src.troops - 1);
      const dv = defenseView(rid, p, t.betrayal, null);
      const atk = send * attackMult(p, t.betrayal, R(rid).owner);
      const verdict = dv.level === 0 ? null : verdictOf(atk / Math.max(1, dv.est));
      return { src, t, verdict, approx: dv.level === 1, err: Cmd.checkAttack(p, src.id, rid) };
    }).filter(Boolean);
    const ks = knownStance(rid);
    const vi = view(rid);
    html += `<div class="stance-info" title="${esc(ks ? TACTIC_DESC[ks] : stanceHint(r.owner))}">${ks ? `${icon(TACTIC_ICON[ks])} แผนรับ: <b>${TAC.defense[ks].name}</b>`
      : `${icon('eye')} แผนรับ: <b>ไม่ทราบ</b> <small class="muted">· ส่งสายลับเพื่อดู</small>`}</div>`;
    html += '<div class="h-sec">บุกจาก</div>';
    if (!sources.length) html += '<p class="muted" style="font-size:13px">ไม่มีเมืองของคุณที่ติดกับที่นี่ (หรือเดินทัพผ่านแดนพันธมิตรมาถึง)</p>';
    else html += `<div class="src-list">${sources.map(({ src, t, verdict, approx, err }) =>
      `<button class="btn" type="button" data-cmd="attack-from" data-r="${src.id}" ${err || G.over ? 'disabled' : ''} title="${esc(err || '')}">
        <span>${REGION[src.id].name} <small class="muted">${src.troops} นาย${t.sea ? ' · ทางทะเล' : ''}${t.via ? ' · ผ่าน' + REGION[t.via].name : ''}</small></span>${verdict ? `${approx ? '<small class="muted">~</small>' : ''}${verdictTag(verdict)}` : '<span class="verdict v-even">ไม่ทราบ</span>'}</button>`).join('')}</div>`;
    if (isNeutral(r.owner) && UI.ritualButton(rid)) html += `<div class="cmd-grid">${UI.ritualButton(rid)}</div>`;
    if (vi.level < 2) {
      html += `<button class="btn btn-sm btn-ghost btn-block" style="margin-top:8px" type="button" data-cmd="plot" data-type="scout" ${Cmd.checkEspionage(p, 'scout', { region: rid }) && !G.over ? 'disabled' : ''}>${icon('eye')} ส่งสายลับสอดแนม (${espionageCost(p, 'scout').gold} ทอง · ${Math.round(espionageChance(p, 'scout', vi.owner) * 100)}%)</button>`;
    }
    if (!isNeutral(r.owner)) {
      html += `<div class="h-sec">แผนลับต่อเมืองนี้</div><div class="cmd-grid">
        <button class="btn" type="button" data-cmd="plot" data-type="sabotageWall">${icon('hammer')} บ่อนทำลายกำแพง<small>${espionageCost(p, 'sabotageWall').gold} ทอง · ${Math.round(espionageChance(p, 'sabotageWall', r.owner) * 100)}%</small></button>
        <button class="btn" type="button" data-cmd="plot" data-type="inciteRevolt">${icon('revolt')} ปลุกปั่นกบฏ<small>${espionageCost(p, 'inciteRevolt').gold} ทอง · ${Math.round(espionageChance(p, 'inciteRevolt', r.owner) * 100)}%${abilityOf(p, 'flaglessRevolt') ? ' · กบฏไร้ธง' : ''}</small></button>
        ${UI.ritualButton(rid)}
      </div>
      <button class="btn btn-sm btn-ghost btn-block" style="margin-top:8px" type="button" data-cmd="court">${icon('court')} เจรจากับ${factionName(r.owner)}</button>`;
    }
    return html;
  },

  panelCommand(cmd, ds) {
    const rid = UI.sel;
    switch (cmd) {
      case 'select': UI.sel = ds.r; UI.render(); break;
      case 'attack': case 'move': UI.mode = { type: cmd, from: rid }; if (isMobile()) UI.setSheet('peek'); UI.render(); break;
      case 'attack-from': UI.openForm('attack', ds.r, rid); break;
      case 'form-go': UI.confirmForm(); break;
      case 'appoint': UI.run(Cmd.appointAdvisor(G.player, ds.role), 'แต่งตั้งแล้ว เริ่มงานฤดูหน้า'); break;
      case 'decree':
        if (ds.d === 'brandTraitor') UI.openBrandTraitor();
        else { const res = UI.run(Cmd.decree(G.player, ds.d)); if (!res.error && ds.d === 'royalLevy') FX.float(THRONE_ID, `+${ADV.royalDecrees.list.royalLevy.troopsGain}`, 'gain'); if (!res.error && ds.d === 'imperialTax') FX.float(THRONE_ID, `+${ADV.royalDecrees.list.imperialTax.goldGain} ทอง`, 'gold'); }
        break;
      case 'stance': { const res = Cmd.setStance(G.player, rid, ds.s); if (res.error) UI.toast(res.error); UI.render(); break; }
      case 'tactic': if (UI.form) { UI.form.tactic = ds.t; UI.renderPanel(); } break;
      case 'form-cancel': UI.form = null; UI.render(); break;
      case 'deselect': UI.sel = null; UI.render(); break;
      case 'tax': UI.confirmTax(); break;
      case 'market': UI.blackMarket(); break;
      case 'plot': if (ds.type) UI.openIntrigue(ds.type, { region: ds.r || rid }); else UI.openIntrigue(); break;
      case 'mercs': if (!UI.run(Cmd.hireMercs(G.player, rid)).error) FX.float(rid, `+${abilityOf(G.player, 'mercenaries').troops}`, 'gain'); break;
      case 'recruit': UI.openRecruit(rid); break;
      case 'command': UI.openCommand('heroes'); break;
      case 'hero': UI.openCommand('heroes', ds.h); break;
      case 'qamt': if (UI.form) { const max = R(UI.form.from).troops - 1; UI.form.n = Math.max(1, Math.round(max * +ds.v)); UI.renderPanel(); } break;
      case 'autoarmy': if (UI.form) {
        const sg = suggestArmy(G.player, UI.form.from, UI.form.to, UI.form.type);
        Object.assign(UI.form, { n: sg.n, heroes: sg.heroes.slice() });
        if (sg.tactic) UI.form.tactic = sg.tactic;
        UI.renderPanel();
      } break;
      case 'lead': if (UI.form) { const i = UI.form.heroes.indexOf(ds.h); if (i >= 0) UI.form.heroes.splice(i, 1); else UI.form.heroes.push(ds.h); UI.renderPanel(); } break;
      case 'ritual': { const res = Cmd.ritual(G.player, rid); if (res.error) UI.toast(res.error); else { Sfx.sfxRitual(); FX.float(rid, res.effects[0] || 'พิธีกรรม', 'gold'); } UI.render(); break; }
      case 'wall': if (!UI.run(Cmd.wall(G.player, rid)).error) FX.float(rid, 'กำแพง +1', 'gold'); break;
      case 'feast': if (!UI.run(Cmd.feast(G.player, rid)).error) FX.float(rid, `ไม่สงบ ${ACT.feast.unrestDelta}`, 'gain'); break;
      case 'court': UI.openCourt(); break;
      case 'goals': Guide.open(); break;
      case 'attack-tip': UI.openForm('attack', ds.from, ds.r); break;
      default:
    }
  },

  // เสียงฆ้องไว้อาลัยเมื่อผู้บัญชาการของเราตาย หรือเราสังหารผู้บัญชาการศัตรู (ดังครั้งเดียวต่อคน)
  watchPermadeath() {
    const seen = UI._slainSeen || (UI._slainSeen = new Set());
    if (UI._slainGame !== G) { UI._slainGame = G; seen.clear(); heroesOf(G.player).concat(Object.values(G.heroes)).forEach(h => { if (h.status === 'slain') seen.add(h.id); }); return; }
    const fresh = Object.values(G.heroes).filter(h => h.status === 'slain' && !seen.has(h.id));
    fresh.forEach(h => seen.add(h.id));
    if (fresh.some(h => h.faction === G.player || h.killedBy === G.player)) Sfx.sfxPermadeath();
  },
  run(res, okMsg) {
    if (res.error) UI.toast(res.error);
    else { Sfx.play('coin'); if (okMsg) UI.toast(okMsg); }
    UI.render();
    return res;
  },

  render() {
    if (!G) return;
    UI.watchPermadeath();
    Achievements.watch();
    Sfx.mood({ winter: season().id === 'winter', tension: !!G.throneHolder && !G.over });
    UI.renderHUD(); UI.renderMap(); UI.renderPanel(); UI.renderSheetChrome(); Guide.renderLegend(); UI.renderCue();
  },

  // =========================================================== Modal
  modal(opts) {
    if (UI.current) { UI.queue.push(opts); return; }
    UI.current = opts;
    UI.paintModal(opts);
    $('#modal').classList.remove('hidden');
    const first = $('#modal-box').querySelector('.modal-actions .btn-primary, .modal-actions .btn');
    if (first) first.focus({ preventScroll: true });
  },
  paintModal(opts) {
    const box = $('#modal-box');
    box.className = 'modal-box' + (opts.wide ? ' wide' : '');
    box.innerHTML = `
      ${opts.title ? `<div class="modal-head">${opts.emblemId ? emblem(opts.emblemId, 44) : opts.iconName ? `<span class="big-ic">${icon(opts.iconName)}</span>` : ''}
        <div><h2>${opts.title}</h2>${opts.sub ? `<div class="sub">${opts.sub}</div>` : ''}</div></div>` : ''}
      <div class="modal-body">${opts.html || ''}</div>
      <div class="modal-actions">${(opts.buttons || [{ label: 'ตกลง', kind: 'primary' }]).map((b, i) =>
        `<button class="btn ${b.kind ? 'btn-' + b.kind : ''}" type="button" data-i="${i}" ${b.disabled ? 'disabled' : ''} title="${esc(b.title || '')}">${b.label}</button>`).join('')}</div>`;
    box.querySelectorAll('.modal-actions .btn').forEach(btn => btn.onclick = () => {
      const b = (opts.buttons || [{}])[+btn.dataset.i];
      const keep = b.onClick ? b.onClick(box) : undefined;
      if (keep !== 'keep') UI.closeModal();
      UI.render();
    });
    if (opts.onOpen) opts.onOpen(box);
  },
  repaint(opts) { UI.current = opts; UI.paintModal(opts); },
  closeModal() {
    $('#modal').classList.add('hidden');
    $('#tip').classList.add('hidden');
    const cb = UI.current && UI.current.onClose;
    UI.current = null;
    if (cb) cb();
    const next = UI.queue.shift();
    if (next) UI.modal(next);
  },
  toast(msg) {
    const t = $('#toast');
    t.innerHTML = msg;
    t.classList.add('show');
    clearTimeout(UI._tt);
    UI._tt = setTimeout(() => t.classList.remove('show'), 2800);
  },
  slider(max, val) {
    return `<div class="slider-row"><label for="amt">จำนวนทหาร</label><input type="range" id="amt" min="1" max="${max}" value="${val}"><output id="amt-out">${val}</output></div>`;
  },

  // =========================================================== รายงานการรบ
  battleReport(rep) {
    const ok = rep.win;
    const tName = TAC.attack[rep.tactic].name, sName = TAC.defense[rep.stance].name;
    const title = rep.counterWon ? `เสีย ${REGION[rep.targetId].name} คืนให้ฝ่ายรับ` : rep.captured ? `ยึด ${REGION[rep.targetId].name} ได้!` : rep.raid ? `ล้อม ${REGION[rep.targetId].name} สำเร็จ` : `บุก ${REGION[rep.targetId].name} ไม่สำเร็จ`;
    const tag = TAG_UI[rep.tag];
    const items = [];
    if (rep.stance === 'scorched') {
      items.push(`<li class="warn">ฝ่ายรับทิ้งเมือง ถอยทหาร ${rep.retreated} นายไป ${REGION[rep.retreatTo].name} · เมืองไม่มีผลผลิต 2 ฤดู</li>`);
      if (rep.trapLoss) items.push(`<li class="bad">ติดกับดักไฟ! เสียทหาร ${rep.trapLoss} นาย</li>`);
      if (rep.counterSent) items.push(rep.counterWon
        ? `<li class="bad">ฝ่ายรับตีกลับ ${rep.counterSent} นาย ยึดเมืองคืน ทัพที่เข้ายึดแตกทั้งกอง</li>`
        : `<li class="good">ต้านการตีกลับ ${rep.counterSent} นายได้ (รวมเสียทหาร ${rep.atkLoss} นาย)</li>`);
    } else {
      items.push(`<li class="${ok ? 'good' : 'bad'}">คุณเสียทหาร ${rep.atkLoss} นาย${rep.captured ? ` · เหลือเข้ายึดเมือง ${rep.sent - rep.atkLoss} นาย` : ` · กลับ${REGION[rep.fromId].name} ${rep.returned} นาย`}</li>`);
      items.push(`<li>ฝ่ายตั้งรับเสียทหาร ${rep.defLoss} นาย</li>`);
      if (rep.raid) items.push(`<li class="good">เผาเสบียงศัตรู ${rep.foodBurned} · ความไม่สงบ +${TAC.attack.siege.unrestAdd} · ป้อมพัง 1 ฤดู</li>`);
      if (rep.tactic === 'siege' && !rep.raid && !rep.captured) items.push('<li class="bad">ถูกซุ่มโฉบตีค่าย เผาเสบียงไม่สำเร็จ</li>');
      if (rep.winterLoss) items.push(`<li class="warn">หน้าหนาว: โหมตีเสียทหารเพิ่ม ${Math.round(TAC.attack.assault.winterExtraLoss * 100)}%</li>`);
    }
    if (rep.captured) items.push(`<li class="good">ปล้นได้ ${rep.plunderGold} ทอง${rep.plunderFood ? ` และเสบียง ${rep.plunderFood}` : ''}${rep.wallDamaged ? ' · กำแพงเมืองพังลง 1 ระดับ' : ''}</li>`);
    if (rep.betrayal) items.push('<li class="bad">คุณทรยศพันธมิตร ทั่วแผ่นดินจดจำเรื่องนี้</li>');
    const fates = (rep.heroFates || []).map(fa => {
      const h = heroById(fa.hero);
      if (!h) return '';
      const mine = h.faction === G.player;
      const txt = fa.fate === 'advance' ? `นำทัพเข้า${REGION[fa.to].name}` : fa.fate === 'retreat' ? `ถอยไป${REGION[fa.to].name}`
        : fa.fate === 'injured' ? `บาดเจ็บ ถอยไปพักฟื้นที่${REGION[fa.to].name}` : `<b>สิ้นชีพ</b> (${esc(h.slainCause || '')})`;
      const cls = fa.fate === 'slain' ? (mine ? 'bad' : 'good') : fa.fate === 'injured' ? (mine ? 'warn' : 'good') : '';
      return `<div class="hero-fate ${cls}">${HeroArt.render(h)}<span>${esc(h.nameTh)} แห่ง${factionName(h.faction)} — ${txt}</span></div>`;
    }).join('');
    UI.modal({
      iconName: rep.captured ? 'crown' : rep.raid ? 'camp' : 'skull', title, sub: `ปะทะกับ${factionName(rep.defender)}`,
      html: `<div class="matchup">
          <div>${icon(TACTIC_ICON[rep.tactic])}<span>ทัพเรา</span><b>${tName}</b></div>
          <div class="vs"><span class="verdict ${tag[1]}">${rep.tag === 'atk_win' ? 'ชนะทาง!' : rep.tag === 'def_win' ? 'แพ้ทาง!' : 'สูสี'}</span></div>
          <div>${icon(TACTIC_ICON[rep.stance])}<span>ศัตรู</span><b>${sName}</b></div>
        </div>
        ${rep.stance === 'scorched' ? '' : `<div class="preview" style="margin-top:10px"><div><span>ทัพของคุณ</span><b>${rep.sent}</b><span>${rep.atkPower != null ? 'พลังจริง ' + rep.atkPower : ''}</span></div><div>${icon('sword')}</div>
          <div><span>ฝ่ายตั้งรับ</span><b>${rep.defTroops}</b><span>${rep.defPower != null ? 'พลังจริง ' + rep.defPower : ''}</span></div></div>`}
        <ul class="news" style="margin-top:10px">${items.join('')}</ul>${fates}`,
      onClose: () => { if (checkConquest()) UI.gameOver(); },
    });
  },

  confirmTax() {
    const p = G.player;
    const err = Cmd.checkTax(p);
    if (err) { UI.toast(err); return; }
    UI.modal({
      iconName: 'tax', title: 'รีดภาษีพิเศษ', html: `<p>ได้ทองทันที <b>${Cmd.taxAmount(p)}</b> แต่ความไม่สงบทุกเมืองของคุณ <b class="bad">+${ACT.taxLevy.unrestDeltaAll}</b></p>
        ${regionsOf(p).some(r => r.unrest + ACT.taxLevy.unrestDeltaAll > 75) ? '<div class="callout danger">บางเมืองจะเกิน 75% และเสี่ยงต่อกบฏ</div>' : ''}`,
      buttons: [{ label: 'ยกเลิก' }, { label: 'รีดภาษี', kind: 'primary', onClick: () => { const r = Cmd.tax(p); if (!r.error) { Sfx.play('coin'); UI.toast(`ได้ ${r.gold} ทอง`); regionsOf(p).forEach((rg, i) => FX.float(rg.id, `+${rg.baseGold} ทอง`, 'gold', i * 120)); } } }],
    });
  },
  blackMarket() {
    const r = Cmd.blackMarket(G.player);
    UI.run(r, `ซื้อเสบียง +${ACT.blackMarket.foodGain} จากตลาดมืด`);
  },

  // =========================================================== ราชสำนัก (การทูต)
  openCourt(lastResult) {
    const p = G.player;
    const d = ACT.diplomacy;
    const rows = MAIN_IDS.filter(id => id !== p).map(id => {
      const f = F(id), fac = FACTION[id];
      if (!f.alive) return `<div class="house-row"><span class="emblem" style="background:var(--line)">${icon(FACTION_ICON[id])}</span><div><h4>${fac.nameTh} <span class="tag">ล่มสลาย</span></h4></div></div>`;
      const r = rel(p, id), ally = isAllied(p, id);
      const width = Math.abs(r) / 2;
      const btn = (act, ic, label, err) => `<button class="btn btn-sm" type="button" data-act="${act}" data-id="${id}" ${err || G.over ? 'disabled' : ''} title="${esc(err || '')}">${icon(ic)} ${label}</button>`;
      const chance = Math.round(Cmd.allianceChance(p, id) * 100);
      return `<div class="house-row">
        ${emblem(id, 48)}
        <div>
          <h4>${fac.nameTh}
            ${ally ? '<span class="tag ally">พันธมิตร</span>' : r < -30 ? '<span class="tag foe">ศัตรู</span>' : ''}
            ${G.marriages[[p, id].sort().join('|')] ? '<span class="tag gold">ดองกันแล้ว</span>' : ''}
            <span class="tag rep-${repTier(id)}">${REP_TIER_NAME[repTier(id)]}</span>
            ${f.brandedTurns > 0 ? `<span class="tag foe">กบฏแผ่นดิน ${f.brandedTurns} ฤดู</span>` : ''}
            ${f.leaderDeadTurns > 0 ? `<span class="tag foe">ไร้ประมุข ${f.leaderDeadTurns} ฤดู</span>` : ''}
            ${G.throneHolder === id ? `<span class="tag gold">ครองบัลลังก์ ${G.throneHoldSeasons}/4</span>` : ''}
          </h4>
          <div class="meta">${esc(f.leaderName)} · ${fac.ai.personality} · ${fac.traitSummary}</div>
          <div class="meta">สภา: ${COUNCIL_ROLES.map(role => `${ADV.council.roles[role].name} ${f.council[role].status === 'active' ? '✓' : f.council[role].status === 'pending' ? '…' : '✕ ว่าง'}`).join(' · ')}</div>
          <div class="meta">${regionsOf(id).length} เมือง · ทหาร ${UI.troopsSeen(id)} · พันธมิตร ${alliesOf(id).map(shortName).join(', ') || '—'}</div>
          <div class="relbar" aria-label="ความสัมพันธ์ ${r}"><span class="mid"></span><span class="fill" style="${r >= 0 ? `left:50%;width:${width}%;background:var(--good)` : `right:50%;width:${width}%;background:var(--bad)`}"></span></div>
          <div class="meta">ความสัมพันธ์ <b class="${r >= 0 ? 'good' : 'bad'}">${r >= 0 ? '+' : ''}${r}</b> · โอกาสตอบรับพันธมิตร ${chance}%</div>
          <div class="act-row">
            ${btn('tribute', 'gift', `บรรณาการ ${d.tribute.goldCost} ทอง`, Cmd.checkTribute(p, id))}
            ${ally ? btn('break', 'broken', `ยกเลิกพันธมิตร ${d.breakAlliance.influenceCost} อิทธิพล`, Cmd.checkBreak(p, id))
              : btn('ally', 'handshake', `ขอเป็นพันธมิตร ${d.proposeAlliance.influenceCost} อิทธิพล`, Cmd.checkAlliance(p, id))}
            ${btn('marry', 'ring', `อภิเษก ${d.royalMarriage.influenceCost} อิทธิพล`, Cmd.checkMarriage(p, id))}
          </div>
        </div></div>`;
    }).join('');
    const opts = {
      iconName: 'court', title: 'ราชสำนัก', sub: `การทูตใช้ 1 แต้มคำสั่ง (เหลือ ${G.ap}) · อิทธิพล ${F(p).influence} · ทอง ${F(p).gold} · พันธมิตร ${alliesOf(p).length}/${maxAlliancesOf(p)}`,
      wide: true,
      html: `${lastResult ? `<div class="result">${lastResult}</div>` : ''}${rows}`,
      buttons: [{ label: 'ปิด' }],
      onOpen: box => box.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
        const id = b.dataset.id;
        let res, msg;
        switch (b.dataset.act) {
          case 'tribute': res = Cmd.tribute(p, id); msg = `ส่งบรรณาการแล้ว ความสัมพันธ์กับ${shortName(id)} +${d.tribute.relationGain}`; break;
          case 'ally': res = Cmd.proposeAlliance(p, id); msg = res.accepted ? `<b class="good">${factionName(id)}ตอบรับเป็นพันธมิตร!</b>` : `<b class="bad">${factionName(id)}ปฏิเสธข้อเสนอ</b>`; break;
          case 'marry': res = Cmd.marriage(p, id); msg = `<b class="good">งานอภิเษกสำเร็จ!</b> ${factionName(id)}เป็นพันธมิตรของคุณแล้ว`; break;
          case 'break': res = Cmd.breakAlliance(p, id); msg = `ยกเลิกพันธมิตรกับ${factionName(id)}แล้ว`; break;
          default:
        }
        if (res.error) { UI.toast(res.error); return; }
        if (b.dataset.act !== 'break' && !(b.dataset.act === 'ally' && !res.accepted)) Sfx.play('coin');
        UI.render();
        UI.openCourt(msg);
      }),
    };
    if (UI.current) UI.repaint(opts); else UI.modal(opts);
  },

  // =========================================================== แผนลับ
  openIntrigue(type = 'burnGranary', preset = {}, lastResult) {
    const p = G.player;
    const enemies = aliveMain().filter(id => id !== p);
    const st = { type, faction: preset.faction || (preset.region ? R(preset.region).owner : enemies[0]), faction2: preset.faction2, region: preset.region };
    const info = {
      scout: ['eye', `เปิดดูแผนรับของเมืองเป้าหมาย ${ACT.espionage.scout.revealTurns} ฤดู`],
      burnGranary: ['torch', 'เสบียงเป้าหมายหาย 50%'],
      sabotageWall: ['hammer', 'กำแพงเมืองเป้าหมาย −1 จนถึงสิ้นฤดูหน้า และปักหลักหลังกำแพงไม่ได้ฤดูนี้'],
      inciteRevolt: ['revolt', `ความไม่สงบเมืองเป้าหมาย +${ACT.espionage.inciteRevolt.unrestGain} และปักหลักหลังกำแพงไม่ได้ฤดูนี้${abilityOf(G.player, 'flaglessRevolt') ? ` · <b>กบฏไร้ธง</b>: ทหาร ${Math.round(abilityOf(G.player, 'flaglessRevolt').defectRate * 100)}% แปรพักตร์ ม็อบลุกฮือตีเมืองทันที ถ้าชนะ เมืองตกเป็นของฝ่ายอิสระ` : ''}`],
      spreadRumors: ['rumor', `ความสัมพันธ์ระหว่างสองเผ่าเป้าหมาย ${ACT.espionage.spreadRumors.relationDamage}`],
      assassinateAdvisor: ['council', 'ที่ปรึกษาเป้าหมายตาย ตำแหน่งว่างจนกว่าจะแต่งตั้งใหม่ (แม่ทัพตาย = พลังรบ −10%)'],
      assassinate: ['dagger', `ผู้บัญชาการเป้าหมายบาดเจ็บพักฟื้น 4 ฤดู (ถ้ากำลังพักฟื้นอยู่ = ตายถาวร) · ถ้าเป็นประมุข เผ่าอ่อนแอระหว่างนั้น · ทุกเมืองไม่สงบ +${ACT.espionage.assassinate.targetUnrestGainAll}`],
    };
    const paint = last => {
      if (!enemies.length) return { title: 'แผนลับ', html: '<p>ไม่เหลือศัตรูให้วางแผนแล้ว</p>' };
      const isScout = st.type === 'scout';
      const needsRegion = st.type === 'sabotageWall' || st.type === 'inciteRevolt' || isScout;
      // สอดแนม: เลือกได้ทุกเมืองที่ไม่ใช่ของเราหรือพันธมิตร เรียงจากเมืองที่รู้น้อยที่สุด
      const scoutList = REGION_IDS.filter(rid => R(rid).owner !== p && !(isAllied(p, R(rid).owner)))
        .sort((a, b) => view(a).level - view(b).level || REGION[a].name.localeCompare(REGION[b].name, 'th'));
      if (isScout && (!st.region || !scoutList.includes(st.region))) st.region = scoutList.find(rid => view(rid).level < 2) || scoutList[0];
      if (!isScout && needsRegion && (!st.region || R(st.region).owner !== st.faction)) {
        const rs = regionsOf(st.faction).map(r => ({ id: r.id, v: view(r.id) }))
          .sort((a, b) => (st.type === 'sabotageWall' ? (b.v.wall || 0) - (a.v.wall || 0) : (b.v.unrest || 0) - (a.v.unrest || 0)));
        st.region = rs[0] && rs[0].id;
      }
      if (st.type === 'spreadRumors' && (!st.faction2 || st.faction2 === st.faction)) st.faction2 = enemies.find(e => e !== st.faction);
      if (st.type === 'assassinateAdvisor' && (!st.role || F(st.faction).council[st.role].status === 'vacant')) {
        st.role = COUNCIL_ROLES.find(role => F(st.faction).council[role].status !== 'vacant') || 'general';
      }
      if (st.type === 'assassinate') {
        const hs = heroesOf(st.faction).filter(h => h.status !== 'slain');
        if (!hs.some(h => h.id === st.hero)) st.hero = (hs.find(h => h.isLeader) || hs[0] || {}).id;
      }
      const opts = { faction: st.faction, faction2: st.faction2, region: needsRegion ? st.region : undefined, role: st.role, hero: st.hero };
      const err = Cmd.checkEspionage(p, st.type, opts);
      const cost = espionageCost(p, st.type);
      const c = ACT.espionage[st.type];
      const ch = Math.round(espionageChance(p, st.type, st.faction) * 100);
      const selF = (name, val, excl) => `<select id="${name}">${enemies.filter(e => e !== excl).map(e => `<option value="${e}" ${e === val ? 'selected' : ''}>${factionName(e)}${F(p).espionageTargetsUsed.includes(e) ? ' (ใช้แล้วฤดูนี้)' : ''}</option>`).join('')}</select>`;
      return {
        iconName: 'eye', title: 'แผนลับ', wide: true,
        sub: `ใช้ 1 แต้มคำสั่ง (เหลือ ${G.ap}) · ใส่เป้าหมายเดิมได้ฤดูละ 1 ครั้ง${FACTION[p].bonuses.espionageChanceBonus ? ' · เงาแห่งทราย: สำเร็จ +20% ราคา −20%' : ''}${F(p).buffs.nextEspionageBonus ? ` · ข่าวกรองที่ซื้อไว้ +${Math.round(F(p).buffs.nextEspionageBonus * 100)}%` : ''}`,
        html: `${last ? `<div class="result">${last}</div>` : ''}
          <div class="op-grid">${ESPIONAGE_TYPES.map(t => {
            const cc = espionageCost(p, t);
            return `<button class="btn op" type="button" data-op="${t}" aria-pressed="${t === st.type}">${icon(info[t][0])} <b>${ESPIONAGE_LABEL[t]}</b><small>${cc.gold} ทอง${cc.influence ? ` + ${cc.influence} อิทธิพล` : ''} · พื้นฐาน ${Math.round(ACT.espionage[t].baseChance * 100)}%</small></button>`;
          }).join('')}</div>
          ${isScout ? '' : `<label class="field">เผ่าเป้าหมาย ${selF('t-f', st.faction)}</label>`}
          ${st.type === 'assassinateAdvisor' ? `<label class="field">ตำแหน่งเป้าหมาย <select id="t-role">${COUNCIL_ROLES.map(role => {
            const c = F(st.faction).council[role];
            return `<option value="${role}" ${role === st.role ? 'selected' : ''} ${c.status === 'vacant' ? 'disabled' : ''}>${ADV.council.roles[role].name}${c.status === 'vacant' ? ' (ว่าง)' : c.status === 'pending' ? ' (เพิ่งแต่งตั้ง)' : ''}</option>`;
          }).join('')}</select></label>` : ''}
          ${st.type === 'assassinate' ? `<label class="field">ผู้บัญชาการเป้าหมาย <select id="t-hero">${heroesOf(st.faction).filter(h => h.status !== 'slain').map(h =>
            `<option value="${h.id}" ${h.id === st.hero ? 'selected' : ''}>${esc(h.nameTh)}${h.isLeader ? ' (ประมุข)' : ''}${h.status === 'injured' ? ' — พักฟื้นอยู่ (สำเร็จ = ตายถาวร)' : ''}</option>`).join('')}</select></label>` : ''}
          ${st.type === 'spreadRumors' ? `<label class="field">ให้บาดหมางกับ ${selF('t-f2', st.faction2, st.faction)}</label>` : ''}
          ${needsRegion ? `<label class="field">เมืองเป้าหมาย <select id="t-r">${(isScout ? scoutList : regionsOf(st.faction).map(r => r.id)).map(rid => {
            const v = view(rid);
            const label = isScout ? `${factionName(v.owner)} · ${INTEL_LABEL[v.level]}${v.intelTurns ? ` (${v.intelTurns} ฤดู)` : ''}`
              : `กำแพง ${v.wall == null ? '?' : v.wall} · ไม่สงบ ${v.unrest == null ? '?' : v.unrest + '%'}`;
            return `<option value="${rid}" ${rid === st.region ? 'selected' : ''}>${REGION[rid].name} — ${label}</option>`;
          }).join('')}</select></label>` : ''}
          <div class="result">
            <div><b>ผลเมื่อสำเร็จ:</b> ${info[st.type][1]}</div>
            <div><b>โอกาสสำเร็จ:</b> <span class="num">${ch}%</span> · <b>ค่าใช้จ่าย:</b> ${cost.gold} ทอง${cost.influence ? ` + ${cost.influence} อิทธิพล` : ''}</div>
            <div class="muted" style="font-size:13px">ถ้าล้มเหลว มีโอกาส ${Math.round(c.failDetectChance * 100)}% ถูกจับได้ → ความสัมพันธ์ ${c.failRelationPenalty}${st.type === 'assassinate' ? ` และเผ่าอื่นทั้งหมด ${c.failGlobalPenalty}; ถ้าสำเร็จยังมีโอกาส ${Math.round(c.successLeakChance * 100)}% ข่าวรั่ว (${c.successLeakPenalty})` : ''}</div>
          </div>
          <div class="reason">${err || ''}</div>`,
        buttons: [{ label: 'ปิด' }, {
          label: `ดำเนินแผน${ESPIONAGE_LABEL[st.type]}`, kind: 'primary', disabled: !!err || G.over, onClick: () => {
            const snap = Cutscene.snap();
            const res = Cmd.espionage(p, st.type, opts);
            if (res.error) { UI.toast(res.error); return 'keep'; }
            Sfx.play('covert');
            if (res.success && st.type === 'assassinate') UI.announce(Achievements.recordAssassination());
            Cutscene.run(Cutscene.diff(snap));
            UI.render();
            const msg = res.success ? `<b class="good">สำเร็จ!</b> ${res.detail}` : `<b class="bad">ล้มเหลว</b> — ${res.detail}`;
            UI.repaint(paint(msg));
            return 'keep';
          },
        }],
        onOpen: box => {
          box.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { st.type = b.dataset.op; UI.repaint(paint()); });
          const f1 = box.querySelector('#t-f'); if (f1) f1.onchange = () => { st.faction = f1.value; st.region = null; UI.repaint(paint()); };
          const f2 = box.querySelector('#t-f2'); if (f2) f2.onchange = () => { st.faction2 = f2.value; UI.repaint(paint()); };
          const rr = box.querySelector('#t-r'); if (rr) rr.onchange = () => { st.region = rr.value; UI.repaint(paint()); };
          const ro = box.querySelector('#t-role'); if (ro) ro.onchange = () => { st.role = ro.value; UI.repaint(paint()); };
          const th = box.querySelector('#t-hero'); if (th) th.onchange = () => { st.hero = th.value; UI.repaint(paint()); };
        },
      };
    };
    if (UI.current) UI.repaint(paint(lastResult)); else UI.modal(paint(lastResult));
  },

  // =========================================================== พงศาวดาร
  openChronicle(tab = 'news') {
    const tabs = [['news', 'ข่าวทั้งหมด'], ['power', 'กราฟอำนาจ'], ['chron', 'ประวัติศาสตร์']];
    let body;
    if (tab === 'news') body = `<ul class="news">${G.log.slice(0, 120).map(l => `<li class="${l.cls}">${l.text}</li>`).join('')}</ul>`;
    else if (tab === 'power') body = powerChartHTML(G.powerHistory, G.player) + UI.rankTable();
    else body = `<ul class="news">${G.chronicle.slice().reverse().map(c => `<li><span class="t">ปีที่ ${c.year} ฤดู${c.season}</span>${c.text}</li>`).join('')}</ul>`;
    const opts = {
      iconName: 'book', title: 'พงศาวดาร', wide: true,
      html: `<div class="tabs" role="tablist">${tabs.map(([id, l]) => `<button class="btn btn-sm" role="tab" type="button" data-tab="${id}" aria-selected="${id === tab}">${l}</button>`).join('')}</div>${body}`,
      buttons: [{ label: 'ปิด' }],
      onOpen: box => {
        box.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => UI.openChronicle(b.dataset.tab));
        if (tab === 'power') bindPowerChart(box, G.powerHistory);
      },
    };
    if (UI.current) UI.repaint(opts); else UI.modal(opts);
  },
  // ทหารรวมของเผ่าอื่นเท่าที่ข่าวกรองบอกได้ (เห็นชัดทุกเมือง = ตัวเลขจริง)
  troopsSeen(id) {
    if (id === G.player || G.over) return String(troopsOf(id));
    const vs = regionsOf(id).map(r => view(r.id));
    const sum = vs.reduce((t, v) => t + v.troopsEst, 0);
    return vs.every(v => v.level === 2) ? String(sum) : `~${sum}`;
  },
  rankTable() {
    return `<div class="h-sec">อันดับคะแนนตอนนี้</div>${Guide.scoreTable()}`;
  },

  openHelp() {
    UI.modal({
      iconName: 'help', title: 'วิธีเล่น', wide: true,
      html: `<ul class="news">
        <li><b>มือใหม่:</b> กด <b>สอนเล่น</b> ที่หน้าแรกเพื่อเข้าค่ายฝึกยุทธวิธี มีบทเรียนสั้น ๆ ทีละเรื่อง</li>
        <li><b>เป้าหมาย:</b> ครองดัสก์คราวน์ ${META.throneWinSeasons} ฤดูติดกัน, ครองเมือง ${META.conquestCityGoal} จาก ${CITY_IDS.length} เมือง หรือมีคะแนนสูงสุดเมื่อจบเหมันต์ปีที่ ${META.maxYears} — กดปุ่ม <b>อันดับ</b> บนแถบบนเพื่อดูความคืบหน้า</li>
        <li><b>คะแนน:</b> ${Guide.formula()}</li>
        <li><b>แต้มคำสั่ง:</b> ฤดูละ 3 แต้ม — บุก, ย้ายทัพ, เกณฑ์ทหาร, กำแพง, งานเลี้ยง, รีดภาษี, การทูต และแผนลับ ใช้อย่างละ 1 (ตลาดมืดไม่ใช้แต้ม)</li>
        <li><b>การรบ:</b> พลังโจมตี = ทหาร × ตัวคูณโจมตี · พลังป้องกัน = ทหาร × (1.1 + 0.3×กำแพง + 0.15 ถ้าเป็นดัสก์คราวน์ + โบนัสเผ่า) ทั้งสองฝ่ายสุ่ม ±20%</li>
        <li><b>แผนบุก × แผนรับ:</b> ตีโอบชนะทางซุ่มตีสวน · ซุ่มตีสวนชนะทางโหมตีและล้อม · ล้อมตัดเสบียงชนะทางปักหลัก · ปักหลักชนะทางตีโอบ — ทิ้งเมืองเผาเสบียงทำให้ฝ่ายบุกติดกับดักไฟและเจอการตีกลับทันที</li>
        <li><b>สายเสบียง:</b> เมืองที่ลากเส้นผ่านเมืองเราหรือพันธมิตร (ถนนหรือทะเล) กลับเมืองหลวงไม่ได้จะถูกตัดขาด ⛓ ผลผลิตครึ่งเดียว เกณฑ์ทหารไม่ได้ ความไม่สงบ +10/ฤดู และหน้าหนาวทหารอดตาย 15% · เมืองหลวงแตกจะย้ายไปเมืองที่ทหารมากที่สุด</li>
        <li><b>ชื่อเสียง:</b> ช่วยประชาชน รักษาพันธมิตรครบปี อภิเษก = ดีขึ้น · แผนลับสายทำลาย ลอบสังหาร ทิ้งเมือง ทรยศ = แย่ลง · ผู้ทรงธรรม (+40) เจรจาง่าย เมืองสงบเร็ว · ทรราช (−40) ศัตรูเสียทหารเพิ่ม รีดภาษีได้มาก แต่เจรจายากและเสี่ยงกบฏ</li>
        <li><b>พระราชโองการ:</b> ผู้ครองดัสก์คราวน์ออกได้ปีละครั้ง: ${ADV.royalDecrees.list.imperialTax.name} / ${ADV.royalDecrees.list.royalLevy.name} / ${ADV.royalDecrees.list.brandTraitor.name} — และทุกเผ่าจะรวมหัวรุมผู้ครองบัลลังก์ (โหมดง่ายรุมเบาลง)</li>
        <li><b>สภาที่ปรึกษา:</b> แม่ทัพใหญ่ ผู้ดูแลพระคลัง หัวหน้าสายลับ ให้โบนัสเมื่อมีชีวิต ถูกลอบสังหารได้ แต่งตั้งใหม่ 80 ทอง 1 แต้ม เริ่มงานฤดูหน้า</li>
        <li><b>หมอกสงคราม:</b> เห็นเจ้าของทุกเมืองเสมอ · เมืองติดชายแดน/ทะเลของเราเห็นขนาดทัพคร่าว ๆ (น้อย <80 · กลาง 80–159 · ใหญ่ 160–299 · มหึมา 300+) และป้อม · เมืองของเรา พันธมิตร เมืองที่สายลับส่อง และเมืองที่เพิ่งปะทะ เห็นชัดทุกอย่าง · เมืองไกลเป็น ? — AI ก็มองผ่านหมอกเหมือนกัน</li>
        <li><b>แผนรับประจำเมือง:</b> ตั้งได้ฟรีในแผงเมือง ใช้แผนลับ "สอดแนมแผนรับ" ดูแผนของศัตรูก่อนบุก บ่อนทำลายกำแพงหรือปลุกปั่นกบฏจะทำให้ศัตรูปักหลักไม่ได้ 1 ฤดู</li>
        <li><b>เส้นทาง:</b> บุกเมืองที่ติดกัน หรือเดินผ่านดินแดนพันธมิตร 1 เมือง · ค่ายช่องเขาที่มีทหาร 30 นายขึ้นไปขวางเส้นทางของศัตรู เมืองที่เพิ่งยึดได้จะบุก/ย้ายออกในฤดูเดียวกันไม่ได้</li>
        <li><b>เศรษฐกิจ:</b> ทหารกินทอง 0.05 และเสบียง 0.1 ต่อนายต่อฤดู เหมันต์ไร่นาไม่ให้ผล และทหารกินเพิ่ม 50% — เสบียงติดลบทหารหนี 15%, ทองติดลบหนี 10%</li>
        <li><b>ความไม่สงบ:</b> ลดรายได้ของเมือง เกิน 75% อาจเกิดกบฏ ลดด้วยงานเลี้ยง</li>
        <li><b>การทูต:</b> พันธมิตรได้ทอง +5/ฤดู และเดินทัพผ่านกันได้ มีได้ไม่เกิน 2 เผ่า การบุกพันธมิตรคือการทรยศ</li>
        <li><b>แผนลับ:</b> เผายุ้งฉาง, บ่อนทำลายกำแพง, ปลุกปั่นกบฏ, ปล่อยข่าวลือ, ลอบสังหาร — ใส่เป้าหมายเดิมได้ฤดูละครั้ง</li>
        <li>เกมบันทึกอัตโนมัติทุกต้นฤดู</li></ul>`,
    });
  },

  // เปรียบเทียบแผนที่ก่อน/หลังฤดู แล้วเล่นเอฟเฟกต์: ปะทะเมื่อเปลี่ยนมือ, ควันเมื่อกบฏ, ตัวเลขทหารเพิ่ม/ลด
  playSeasonFx(before) {
    let n = 0;
    REGION_IDS.forEach(id => {
      const b = before[id], r = R(id);
      const k = FX.pace(), delay = n * 140 * k;
      if (b.owner !== r.owner) {
        if (isNeutral(r.owner) && !isNeutral(b.owner)) { FX.smokeBurst(id, delay); FX.float(id, 'กบฏ!', 'loss', delay + 300 * k); }
        else { FX.clash(id, delay); FX.float(id, shortName(r.owner), r.owner === G.player ? 'gold' : 'info', delay + 400 * k); }
        n++;
      } else if (!isNeutral(r.owner) && view(id).level === 2) {
        const d = r.troops - b.troops;
        if (Math.abs(d) >= 10) { FX.float(id, d > 0 ? `+${d}` : `−${-d}`, d > 0 ? 'gain' : 'loss', delay); n++; }
      }
    });
    return n > 0;
  },

  // =========================================================== รอบเวลา
  endTurn() {
    if (G.over) { UI.gameOver(); return; }
    const go = () => {
      UI.mode = null; UI.form = null;
      const before = Object.fromEntries(REGION_IDS.map(id => [id, { owner: R(id).owner, troops: R(id).troops }]));
      const snap = Cutscene.snap();
      Sfx.play('season');
      endSeason();
      if (season().id === 'winter') setTimeout(() => Sfx.play('winter'), 350);
      // ศึกที่ AI ตีผู้เล่นในฤดูนี้: คัดไม่เกิน 2 ศึก เล่นก่อนฉากอื่นและก่อนเปิดเทิร์นใหม่
      const clashes = Cutscene.pickSeasonClashes(takeTurnClashes(), G.player, 2);
      const scenes = UI.withoutClashFalls(Cutscene.diff(snap), clashes);
      UI.botPhase(true);
      UI.phase = 3;
      UI.render();
      const played = UI.playSeasonFx(before);
      const wait = (played && !FX.reduced() ? 1600 : FX.reduced() ? 0 : 700) * FX.pace();
      // ไล่จุดเฟส 3 → 6 ระหว่างเอฟเฟกต์ แล้วกลับมาเฟส 1–2 ของฤดูใหม่
      [4, 5, 6].forEach((ph, i) => setTimeout(() => { UI.phase = ph; UI.renderHUD(); }, (wait / 4) * (i + 1)));
      setTimeout(() => Cutscene.playClashes(clashes).then(() => Cutscene.run(scenes)).then(() => {
        UI.botPhase(false);
        UI.phase = 1; UI.renderHUD();
        if (G.over) { UI.gameOver(); return; }
        setTimeout(() => { UI.phase = 2; UI.renderHUD(); UI.beginTurn(false); }, FX.reduced() ? 0 : 250);
      }), wait);
    };
    if (G.ap > 0) {
      UI.modal({
        iconName: 'hourglass', title: 'จบฤดูทั้งที่ยังมีแต้มคำสั่ง?',
        html: `<p>คุณยังเหลือ ${G.ap} แต้มคำสั่ง แต้มที่เหลือจะ<b>ไม่สะสม</b>ไปฤดูหน้า — ถ้าไม่ยึดเมืองหรือเสริมทัพ เผ่าอื่นจะแซงหน้า</p>
          ${Guide.tipsBlock()}`,
        onOpen: box => box.querySelectorAll('.tips [data-cmd]').forEach(b => b.onclick = () => { UI.closeModal(); UI.panelCommand(b.dataset.cmd, b.dataset); }),
        buttons: [{ label: 'กลับไปสั่งการ' }, { label: 'จบฤดูเลย', kind: 'primary', onClick: () => { setTimeout(go, 0); } }],
      });
    } else go();
  },

  // Phase 2: สรุปข่าว → เหตุการณ์สุ่ม → ข้อเสนอพันธมิตร
  beginTurn(resumed) {
    const p = G.player;
    const inc = incomeOf(p);
    const news = G.seasonLog.filter(l => l.cls !== 'season');
    if (!resumed && G.turn > 1) {
      UI.modal({
        iconName: 'scroll', title: `ฤดู${season().nameTh} ปีที่ ${year()}`, sub: 'ข่าวประจำฤดู',
        html: `${season().id === 'winter' ? `<div class="callout">เหมันต์มาเยือน — ไร่นาไม่ให้ผลผลิต ทหารกินเสบียงเพิ่ม 50% (เสบียงสุทธิฤดูนี้ ${inc.food >= 0 ? '+' : ''}${inc.food})${Cmd.checkBlackMarket(p) ? '' : ' · ตลาดมืดเปิดแล้ว'}</div>` : ''}
          ${season().id === 'autumn' && F(p).food + inc.food < troopsOf(p) * 0.15 ? '<div class="callout danger">เสบียงอาจไม่พอผ่านเหมันต์ที่จะมาถึง</div>' : ''}
          ${news.length ? `<ul class="news">${news.slice(0, 14).map(l => `<li class="${l.cls}">${l.text}</li>`).join('')}</ul>` : '<p class="muted">ฤดูที่ผ่านมาค่อนข้างสงบ</p>'}`,
      });
    }
    if (G.currentEvent) UI.showEvent();
    G.pendingOffers.forEach(o => {
      UI.modal({
        emblemId: o.from, title: `ทูตจาก${factionName(o.from)}`, sub: esc(F(o.from).leaderName),
        html: `<p>${factionName(o.from)}เสนอเป็น <b>พันธมิตร</b> กับคุณ</p>
          <ul class="news"><li>พันธมิตรได้ทอง +5/ฤดู และเดินทัพผ่านแดนกันได้</li><li>ความสัมพันธ์ตอนนี้ ${rel(p, o.from)} · คุณมีพันธมิตร ${alliesOf(p).length}/${maxAlliancesOf(p)}</li>
          <li class="warn">ถ้าปฏิเสธ: ความสัมพันธ์ ${ACT.diplomacy.proposeAlliance.rejectRelationPenalty} และจะไม่ขอซ้ำอีก ${ACT.diplomacy.proposeAlliance.rejectCooldownTurns} ฤดู</li></ul>`,
        buttons: [
          { label: 'ปฏิเสธ', onClick: () => { Cmd.answerOffer(o.from, false); } },
          { label: 'ตอบรับ', kind: 'primary', onClick: () => { if (!Cmd.answerOffer(o.from, true)) UI.toast('พันธมิตรเต็มแล้ว'); } },
        ],
      });
    });
    G.pendingOffers = [];
    UI.render();
  },

  showEvent() {
    const ctx = G.currentEvent;
    const ev = EVENT[ctx.id];
    const subject = eventSubject(ctx);
    UI.modal({
      iconName: 'scroll', title: ev.title, sub: subject,
      html: `<p>${ev.description}</p>${ev.choices.map((ch, i) => {
        const ok = eventChoiceEnabled(ctx, i);
        const costTxt = Object.entries(ch.cost || {}).map(([k, v]) => `${v} ${{ gold: 'ทอง', food: 'เสบียง', influence: 'อิทธิพล' }[k]}`).join(', ');
        return `<button class="btn choice" type="button" data-choice="${i}" ${ok ? '' : 'disabled'}><b>${ch.id}. ${ch.label}</b><small>${ch.summary}${!ok ? ` — ต้องมี ${costTxt}` : ''}</small></button>`;
      }).join('')}`,
      buttons: [],
      onOpen: box => {
        box.querySelector('.modal-actions').remove();
        box.querySelectorAll('[data-choice]').forEach(b => b.onclick = () => {
          const out = resolveEvent(+b.dataset.choice);
          UI.closeModal();
          UI.render();
          if (out && out.length) UI.toast(out.join(' · '));
        });
      },
    });
  },

  // ---------- ความเร็วตาบอท 1x / 2x (เก็บใน localStorage)
  speed() { try { return localStorage.getItem('dusk-speed') === '2' ? 2 : 1; } catch (e) { return 1; } },
  setSpeed(v) {
    try { localStorage.setItem('dusk-speed', String(v)); } catch (e) { /* ไม่มี storage */ }
    document.body.classList.toggle('bot-fast', !!UI._bot && v === 2);
    UI.paintSpeedPill();
  },
  // ช่วงแสดงผลตาของเผ่าบอท: โชว์ปุ่มสลับความเร็ว
  botPhase(on) {
    UI._bot = on;
    document.body.classList.toggle('bot-fast', on && UI.speed() === 2);
    let pill = $('#speed-pill');
    if (!pill) {
      $('#game').insertAdjacentHTML('beforeend', '<button id="speed-pill" class="btn speed-pill hidden" type="button"></button>');
      pill = $('#speed-pill');
      pill.onclick = e => { e.stopPropagation(); UI.setSpeed(UI.speed() === 2 ? 1 : 2); };
    }
    pill.classList.toggle('hidden', !on);
    UI.paintSpeedPill();
  },
  paintSpeedPill() {
    const pill = $('#speed-pill');
    if (!pill) return;
    const s = UI.speed();
    pill.setAttribute('aria-label', `ความเร็วตาบอท ${s}x แตะเพื่อเปลี่ยน`);
    pill.setAttribute('aria-pressed', String(s === 2));
    pill.innerHTML = `${icon('hourglass')} เผ่าอื่นกำลังเดินทัพ <b class="${s === 1 ? 'on' : ''}">1x</b><b class="${s === 2 ? 'on' : ''}">2x</b>`;
  },

  // ---------- แจ้งความสำเร็จที่เพิ่งปลดล็อก (ทีละอัน)
  announce(list) {
    (list || []).forEach((a, i) => setTimeout(() => UI.toast(`${icon(a.icon)} ปลดล็อกความสำเร็จ: <b>${a.name}</b>`), i * 3000));
  },

  // ---------- คัดลอกข้อความ: Clipboard API → execCommand → กล่องข้อความให้กดค้างคัดลอกเอง
  async copyText(text, box) {
    let ok = false;
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); ok = true; } } catch (e) { ok = false; }
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
    }
    if (ok) { UI.toast(`${icon('scroll')} คัดลอกแล้ว — วางอวดเพื่อนได้เลย`); Sfx.play('coin'); return true; }
    if (box && !box.querySelector('.share-box')) {
      box.querySelector('.modal-body').insertAdjacentHTML('afterbegin', `<div class="callout share-fallback"><b>เบราว์เซอร์ไม่อนุญาตให้คัดลอกอัตโนมัติ</b> กดค้างที่ข้อความด้านล่างเพื่อคัดลอก<textarea class="share-box" readonly rows="3">${esc(text)}</textarea></div>`);
      const sb = box.querySelector('.share-box'); sb.focus(); sb.select();
    }
    UI.toast('คัดลอกอัตโนมัติไม่ได้ — กดค้างที่ข้อความเพื่อคัดลอก');
    return false;
  },

  // ---------- ทำเนียบเกียรติยศ
  openHall() {
    const s = Achievements.load(), L = Achievements.LIST, won = L.filter(a => s.unlocked[a.id]).length;
    const date = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
    const hall = s.hall.length ? `<div class="scroll-x"><table class="rank hall-table"><thead><tr><th>#</th><th>เผ่า</th><th>วิธีชนะ</th><th>ระดับ</th><th>คะแนน</th><th>ปี</th></tr></thead><tbody>
        ${s.hall.map((h, i) => `<tr><td>${i + 1}</td><td>${emblem(h.house, 22)} ${FACTION[h.house] ? FACTION[h.house].shortName : h.house}</td>
          <td>${icon(Achievements.REASON[h.reason].icon)} ${Achievements.REASON[h.reason].name.replace('ชนะด้วย', '')}</td><td>${Achievements.diffShort(h.difficulty)}</td>
          <td class="num"><b>${h.score.toLocaleString('en-US')}</b></td><td>${h.year}</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="muted">ยังไม่มีชัยชนะที่ถูกจารึก — ชนะเกมแรกเพื่อขึ้นหอเกียรติยศ</p>';
    const st = s.stats;
    UI.modal({
      iconName: 'laurel', title: 'ทำเนียบเกียรติยศ', sub: `ปลดล็อก ${won}/${L.length} ความสำเร็จ · ไม่นับเกมในค่ายฝึกยุทธวิธี`, wide: true,
      html: `<div class="ach-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${L.length}" aria-valuenow="${won}"><i style="width:${Math.round(won / L.length * 100)}%"></i></div>
        <div class="ach-grid">${L.map(a => { const t = s.unlocked[a.id]; return `<div class="ach ${t ? 'got' : 'locked'}">
          <span class="ach-ic">${icon(t ? a.icon : 'chainBroken')}</span><div><b>${a.name}</b><small>${a.desc}</small>${t ? `<em>${date(t)}</em>` : ''}</div></div>`; }).join('')}</div>
        <div class="h-sec">หอเกียรติยศ · 5 ชัยชนะคะแนนสูงสุด</div>${hall}
        <p class="muted hall-stats">เล่นจบ ${st.games} เกม · ชนะ ${st.wins} · แพ้ ${st.losses} · ลอบสังหารสำเร็จ ${st.assassinations} ครั้ง${st.best ? ` · คะแนนชนะสูงสุด ${st.best.toLocaleString('en-US')}` : ''}</p>`,
      buttons: [
        { label: `${icon('skull')} รีเซ็ตสถิติ`, kind: 'ghost', onClick: box => {
          const b = box.querySelector('.modal-actions .btn');
          if (b.dataset.armed) { Achievements.reset(); UI.closeModal(); UI.toast('ล้างทำเนียบเกียรติยศและสถิติแล้ว'); return; }
          b.dataset.armed = '1'; b.innerHTML = `${icon('skull')} แตะอีกครั้งเพื่อยืนยัน`; b.classList.add('btn-danger');
          return 'keep';
        } },
        { label: 'ปิด', kind: 'primary' },
      ],
    });
  },

  // ผลจบเกมที่แสดงได้เสมอ: ถ้าข้อความหาย (เซฟเก่า/ทางจบที่ไม่ได้ใส่ข้อความ) สร้างจากเหตุผลแทน ไม่ให้ขึ้น undefined
  safeResult() {
    const src = G.result || {};
    const winner = src.winner && FACTION[src.winner] ? src.winner : null;
    const r = { ...src, win: src.win != null ? !!src.win : winner === G.player };
    const reasons = ['throne', 'conquest', 'score', 'eliminated'];
    const reason = reasons.includes(r.reason) ? r.reason : (r.win ? 'score' : 'eliminated');
    const who = winner ? factionName(winner) : '';
    const fallback = r.win
      ? { throne: `${factionName(G.player)}ขึ้นครองบัลลังก์แห่งดัสก์แลนด์`, conquest: `${factionName(G.player)}พิชิตทั้งแผ่นดิน`, score: `${factionName(G.player)}ทรงอำนาจที่สุดเมื่อสงครามสิ้นสุด` }[reason]
      : reason === 'eliminated' ? `${factionName(G.player)}ล่มสลาย`
      : `${who || 'เผ่าอื่น'}${{ throne: 'ขึ้นครองบัลลังก์', conquest: 'พิชิตทั้งแผ่นดิน', score: 'ได้รับเลือกจากสภาขุนนาง' }[reason]} คุณพ่ายแพ้`;
    G.result = { ...r, win: !!r.win, reason, winner, text: typeof r.text === 'string' && r.text.trim() ? r.text : fallback };
    return G.result;
  },
  gameOver() {
    const r = UI.safeResult();
    if (!UI._endScene) {
      UI._endScene = true;
      Sfx.play(r.win ? 'victory' : 'defeat');
      Cutscene.run([{ id: r.win ? 'victory' : 'defeat', data: r }]).then(() => UI.gameOver());
      return;
    }
    const fresh = Achievements.recordGame();
    if (fresh.length) UI.announce(fresh);
    const all = Achievements.load(), won = Object.keys(all.unlocked).length;
    UI.modal({
      iconName: r.win ? 'crown' : 'skull', title: r.win ? 'ชัยชนะ' : 'พ่ายแพ้', wide: true,
      sub: `${{ throne: 'ชัยชนะด้วยบัลลังก์', conquest: 'ชัยชนะด้วยการพิชิต', score: 'ตัดสินด้วยคะแนนอำนาจ', eliminated: 'เผ่าล่มสลาย' }[r.reason]} · ปีที่ ${year()} ฤดู${season().nameTh}`,
      html: `<p style="font-size:17px">${r.text}</p>
        <div class="callout why"><b>${r.win ? 'ชนะเพราะอะไร' : 'แพ้เพราะอะไร'}</b><br>${Guide.resultWhy()}</div>
        <p class="muted">ชนะศึก ${G.stats.battlesWon} · แพ้ศึก ${G.stats.battlesLost} · แผนลับสำเร็จ ${G.stats.plotsSucceeded}</p>
        ${fresh.length ? `<div class="callout ach-new"><b>ปลดล็อกความสำเร็จใหม่</b>${fresh.map(a => `<span class="ach-chip">${icon(a.icon)} ${a.name}</span>`).join('')}<small class="muted">ทำเนียบเกียรติยศ ${won}/${Achievements.LIST.length}</small></div>` : ''}
        ${UI.rankTable()}<div class="h-sec">เส้นทางแห่งอำนาจ</div>${powerChartHTML(G.powerHistory, G.player)}`,
      onOpen: box => bindPowerChart(box, G.powerHistory),
      buttons: [
        { label: `${icon('scroll')} คัดลอกผลลัพธ์`, onClick: box => { UI.copyText(Achievements.shareText(), box); return 'keep'; } },
        { label: 'ดูแผนที่' }, { label: 'เล่นใหม่', kind: 'primary', onClick: () => location.reload() },
      ],
    });
  },
};

document.addEventListener('DOMContentLoaded', () => {
  UI.initStart();
  MapView.init();
  try { if (localStorage.getItem('dusk-calm') === '1') document.body.classList.add('calm'); } catch (e) { /* ไม่มี storage */ }
  // ปุ่มคุมซูม มุมซ้ายล่าง (คอม) / ขวาบน (มือถือ)
  $('#game').insertAdjacentHTML('beforeend', `<div class="zoom-ctl">
    <button class="btn" type="button" id="z-in" aria-label="ซูมเข้า">+</button>
    <button class="btn" type="button" id="z-out" aria-label="ซูมออก">−</button>
    <button class="btn" type="button" id="z-fit" aria-label="ดูทั้งแผนที่">${icon('target')}</button>
    <button class="btn z-tilt" type="button" id="z-tilt"></button></div>`);
  $('#z-tilt').onclick = () => MapRenderer.toggleMode();
  MapRenderer.applyMode();
  $('#z-in').onclick = () => MapView.zoomCenter(1.3);
  $('#z-out').onclick = () => MapView.zoomCenter(1 / 1.3);
  $('#z-fit').onclick = () => MapView.reset();
  UI.initSheetDrag();
  // เสียงคลิกไม้/กระดาษ: ปุ่ม แท็บ ชิป การ์ดเผ่า และการแตะเมือง (เสียงเฉพาะเหตุการณ์ดังซ้อนตามมาเอง)
  document.addEventListener('click', e => {
    const el = e.target.closest('button, .chip, .faction-card, .city, .territory');
    if (!el || el.disabled || el.id === 't-sound' || el.id === 'm-sound' || el.id === 'm-bgm') return;
    if (MapView.moved && el.closest('#map')) return; // ปล่อยนิ้วหลังลากแผนที่ ไม่ใช่การแตะเมือง
    Sfx.play('click');
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (UI.current && UI.current.buttons && UI.current.buttons.length) UI.closeModal();
    else if (UI.mode) { UI.mode = null; UI.render(); }
    else if (UI.form) { UI.form = null; UI.render(); }
  });
  window.addEventListener('resize', () => {
    if (!G || $('#game').classList.contains('hidden')) return;
    if (isMobile()) $('#sheet').classList.remove('collapsed');
    UI.setSheet(UI.sheetState || 'peek');
    UI.renderSheetChrome();
    MapView.apply();
  });
});
