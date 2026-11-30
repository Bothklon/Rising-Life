// ส่วนติดต่อผู้ใช้: หน้าเริ่ม, HUD, แผนที่ SVG, แผงคำสั่งเมือง, หน้าต่างต่าง ๆ
'use strict';

/* global DATA, META, ACT, FACTION, MAIN_IDS, REGION, REGION_IDS, THRONE_ID, EVENT, ESPIONAGE_TYPES, ESPIONAGE_LABEL,
   G, F, R, Cmd, newGame, endSeason, loadGame, readSave, saveGame, season, year, diff, regionsOf, troopsOf, aliveMain,
   rel, isAllied, alliesOf, isNeutral, factionName, shortName, incomeOf, attackTargets, moveTargets,
   battlePreview, seaCost, recruitGoldCost, wallCost, espionageCost, espionageChance, effectiveWall, defenseMult,
   resolveEvent, eventChoiceEnabled, eventSubject, ranking, score, checkConquest, seasonIcon,
   icon, FACTION_ICON, ICON_PATHS, powerChartHTML, bindPowerChart, clamp */

// ---------------------------------------------------------------- ชุดสี Imperial War Table
// สีตระกูลสำหรับหน้าจอ (แทนสีใน JSON) — fill = พื้นเหรียญ/ตรา, edge = ขอบและตัวอักษรเข้ม
const THEME = {
  fill: {
    ploengsuriya: '#B8332A', asawar: '#2A629A', morakot: '#237A57', kalawari: '#4A3578', silathan: '#A86428',
    neutral_royal: '#D4A017', neutral_lord: '#847B6E',
  },
  edge: {
    ploengsuriya: '#6E1914', asawar: '#173A5E', morakot: '#124732', kalawari: '#281B45', silathan: '#633812',
    neutral_royal: '#7A5600', neutral_lord: '#4A443C',
  },
  map: {
    parch: '#E8D8B5', parchEdge: '#CBB489', ink: '#2E241B', inkMuted: '#5A4A38', sea: '#4A6B82',
    gold: '#9E824C', crown: '#D4A017', danger: '#E05252', warn: '#E39A4B',
    ringMove: '#1F7A4D', ringAttack: '#9E1F1F', ringBetray: '#C2410C', select: '#7A5600',
  },
};
const fcolor = id => THEME.fill[id] || '#847B6E';
const fedge = id => THEME.edge[id] || '#4A443C';

const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const signed = v => `<span class="delta ${v >= 0 ? 'good' : 'bad'}">${v >= 0 ? '+' : ''}${v}</span>`;
const emblem = (id, size = 40) => `<span class="emblem" style="background:${fcolor(id)};box-shadow:inset 0 0 0 2px ${fedge(id)};width:${size}px;height:${size}px">${icon(FACTION_ICON[id])}</span>`;
const VERDICT = { strong: ['ได้เปรียบมาก', 'v-strong'], edge: ['ได้เปรียบเล็กน้อย', 'v-edge'], even: ['สูสี / เสี่ยงสูง', 'v-even'], weak: ['เสียเปรียบหนัก', 'v-weak'] };
const verdictTag = v => `<span class="verdict ${VERDICT[v][1]}">${VERDICT[v][0]}</span>`;
const isMobile = () => window.matchMedia('(max-width: 860px)').matches;


// ---------------------------------------------------------------- ซูม/เลื่อนแผนที่ (pinch, ลาก, ล้อเมาส์)
const MapView = {
  full: { x: 40, y: 40, w: 920, h: 900 },
  vb: null,
  pointers: new Map(),
  start: null,
  moved: false,
  svg: () => $('#map'),
  apply() {
    const v = MapView.vb;
    MapView.svg().setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
    MapView.updateZoomClass();
  },
  // Semantic zoom: สลับคลาสตามขนาดจริงบนจอ (พิกเซลต่อหน่วยแผนที่) เพื่อไม่ให้ตัวหนังสือตีกัน
  updateZoomClass() {
    const svg = MapView.svg();
    const g = MapView.geom(MapView.vb);
    if (!g.rect.width) return;
    const z = g.sc < 0.55 ? 'far' : g.sc >= 1.0 ? 'near' : 'mid';
    ['far', 'mid', 'near'].forEach(c => svg.classList.toggle(`zoom-${c}`, c === z));
  },
  geom(vb) {
    const rect = MapView.svg().getBoundingClientRect();
    const sc = Math.min(rect.width / vb.w, rect.height / vb.h);
    return { rect, sc, ox: (rect.width - vb.w * sc) / 2, oy: (rect.height - vb.h * sc) / 2 };
  },
  toSvg(cx, cy, vb) { const g = MapView.geom(vb); return { x: vb.x + (cx - g.rect.left - g.ox) / g.sc, y: vb.y + (cy - g.rect.top - g.oy) / g.sc }; },
  clamp(v) {
    const f = MapView.full;
    let w = v.w, h = v.h;
    const fit = Math.min(f.w / w, f.h / h); // ห้ามใหญ่กว่าแผนที่ในด้านใดด้านหนึ่ง (คงสัดส่วนเดิมไว้)
    if (fit < 1) { w *= fit; h *= fit; }
    const minW = f.w * 0.3;
    if (w < minW) { h *= minW / w; w = minW; }
    const cx = v.x + v.w / 2, cy = v.y + v.h / 2;
    return { w, h, x: clamp(cx - w / 2, f.x, f.x + f.w - w), y: clamp(cy - h / 2, f.y, f.y + f.h - h) };
  },
  // ซูมให้จุด (svg) ที่อยู่ใต้ client (cx,cy) ยังอยู่ที่เดิม
  zoomAt(cx, cy, k, base = MapView.vb) {
    const p = MapView.toSvg(cx, cy, base);
    let v = MapView.clamp({ x: 0, y: 0, w: base.w * k, h: base.h * k });
    const g = MapView.geom(v);
    v.x = p.x - (cx - g.rect.left - g.ox) / g.sc;
    v.y = p.y - (cy - g.rect.top - g.oy) / g.sc;
    MapView.vb = MapView.clamp(v); MapView.apply();
  },
  zoomCenter(k) { const r = MapView.svg().getBoundingClientRect(); MapView.zoomAt(r.left + r.width / 2, r.top + r.height / 2, k); },
  reset() { MapView.vb = { ...MapView.full }; MapView.apply(); },
  // มือถือ: ซูมให้เต็มความสูงและเล็งไปที่เมืองหลวงของผู้เล่น
  focus(rid) {
    const rect = MapView.svg().getBoundingClientRect();
    if (!rect.width || !rect.height) { MapView.reset(); return; }
    const aspect = rect.width / rect.height;
    const f = MapView.full;
    let v = aspect < f.w / f.h ? { h: f.h, w: f.h * aspect } : { w: f.w, h: f.w / aspect };
    v = MapView.clamp({ ...v, x: REGION[rid].x - v.w / 2, y: REGION[rid].y - v.h / 2 });
    MapView.vb = v; MapView.apply();
  },
  init() {
    const svg = MapView.svg();
    MapView.reset();
    svg.addEventListener('pointerdown', e => {
      MapView.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      MapView.moved = false;
      MapView.begin();
    });
    window.addEventListener('pointermove', e => {
      if (!MapView.pointers.has(e.pointerId)) return;
      MapView.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const st = MapView.start; if (!st) return;
      const pts = [...MapView.pointers.values()];
      if (pts.length >= 2 && st.dist) {
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const c = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        MapView.moved = true;
        MapView.vb = st.vb; MapView.zoomAt(c.x, c.y, st.dist / Math.max(d, 1), st.vb);
        // เลื่อนตามจุดกึ่งกลางนิ้ว
        const g = MapView.geom(MapView.vb);
        MapView.vb = MapView.clamp({ ...MapView.vb, x: MapView.vb.x - (c.x - st.c.x) / g.sc, y: MapView.vb.y - (c.y - st.c.y) / g.sc });
        MapView.apply();
      } else if (pts.length === 1) {
        const dx = pts[0].x - st.p.x, dy = pts[0].y - st.p.y;
        if (!MapView.moved && Math.hypot(dx, dy) < 8) return;
        MapView.moved = true;
        svg.classList.add('dragging');
        const g = MapView.geom(st.vb);
        MapView.vb = MapView.clamp({ ...st.vb, x: st.vb.x - dx / g.sc, y: st.vb.y - dy / g.sc });
        MapView.apply();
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
    svg.addEventListener('wheel', e => { e.preventDefault(); MapView.zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 1.15 : 1 / 1.15); }, { passive: false });
  },
  begin() {
    const pts = [...MapView.pointers.values()];
    if (!pts.length) { MapView.start = null; return; }
    MapView.start = { vb: { ...MapView.vb }, p: pts[0] };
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

// เขตแดนแบบ power diagram (Voronoi ถ่วงน้ำหนัก ให้นครบัลลังก์กว้างกว่าเมืองอื่น) ตัดด้วยกรอบแผนที่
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
    paths[i] = 'M' + poly.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L') + ' Z';
  });
  return paths;
})();

// ลายเส้นภูมิประเทศสไตล์แผนที่โบราณ
function terrainSVG() {
  const M = THEME.map;
  const mountain = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-16 0 L0 -22 L16 0" fill="${M.parch}" fill-opacity=".55" stroke="${M.ink}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M1 -19 L6 -9 M4 -13 L9 -4 M7 -7 L11 -1" stroke="${M.ink}" stroke-width="1" opacity=".65"/>
    <path d="M-6 -13 L-3 -10 L0 -14 L3 -10 L6 -13" fill="none" stroke="${M.ink}" stroke-width="1" opacity=".5"/></g>`;
  const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0 V6" stroke="${M.ink}" stroke-width="1.4"/>
    <path d="M0 -14 C 7 -14, 9 -6, 6 -2 C 4 1, -4 1, -6 -2 C -9 -6, -7 -14, 0 -14 Z" fill="#7C8A5A" fill-opacity=".55" stroke="${M.ink}" stroke-width="1.3"/></g>`;
  const field = (x, y) => [0, 1, 2, 3].map(i => `<path d="M${x + (i % 2) * 4} ${y + i * 7} h34" stroke="${M.inkMuted}" stroke-width="1.2" stroke-dasharray="3 3" opacity=".7"/>`).join('');
  const river = d => `<path d="${d}" fill="none" stroke="#A9C2CC" stroke-width="7" stroke-linecap="round" opacity=".45"/><path d="${d}" fill="none" stroke="#6E8FA3" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>`;
  const wave = (x, y) => `<path d="M${x} ${y} q6 -6 12 0 t12 0 t12 0" fill="none" stroke="${M.sea}" stroke-width="1.4" opacity=".6"/>`;
  const mountains = [[455, 88, .9], [492, 108, 1.1], [530, 84, .85], [590, 102, .9], [768, 198, 1], [805, 178, 1.2], [905, 196, 1], [916, 226, .8],
    [812, 486, 1], [842, 462, 1.1], [606, 448, .8]];
  const trees = [[118, 152], [138, 170], [104, 262], [124, 280], [246, 318], [264, 336], [230, 338], [596, 742], [616, 758], [578, 762], [160, 612], [178, 632], [146, 636]];
  const fields = [[672, 120], [252, 700], [540, 160]];
  return `
    ${river('M 560 58 C 548 130, 600 170, 556 240 S 470 320, 430 400 S 395 520, 405 600 S 425 760, 425 872')}
    ${river('M 944 430 C 880 450, 820 500, 790 560 S 730 700, 730 760 S 700 850, 690 872')}
    ${mountains.map(([x, y, s]) => mountain(x, y, s)).join('')}
    ${trees.map(([x, y]) => tree(x, y, 1)).join('')}
    ${fields.map(([x, y]) => field(x, y)).join('')}
    ${[[130, 900], [250, 912], [600, 910], [860, 880], [80, 560], [920, 800]].map(([x, y]) => wave(x, y)).join('')}
    <g transform="translate(880 112)" opacity=".75">
      <circle r="30" fill="none" stroke="${M.ink}" stroke-width="1.2"/>
      <circle r="24" fill="none" stroke="${M.ink}" stroke-width=".8" stroke-dasharray="2 3"/>
      <path d="M0-38 5-5 38 0 5 5 0 38-5 5-38 0-5-5z" fill="${M.inkMuted}"/>
      <path d="M0-38 5-5 0 0z M38 0 5 5 0 0z M0 38-5 5 0 0z M-38 0-5-5 0 0z" fill="${M.parch}" opacity=".7"/>
      <path d="M-20-20 0-3 20-20 3 0 20 20 0 3-20 20-3 0z" fill="${M.inkMuted}" opacity=".5"/>
      <text y="-44" text-anchor="middle" font-size="14" font-family="Noto Serif Thai" font-weight="700" fill="${M.ink}">น</text>
    </g>
    <g fill="${M.inkMuted}" font-family="Noto Serif Thai">
      <text x="80" y="100" font-size="24" font-weight="800" opacity=".8">อาณาจักรอัสดง</text>
      <text x="81" y="120" font-size="12" font-style="italic" opacity=".7">แผนที่ฉบับโต๊ะบัญชาการหลวง</text>
      <text x="560" y="930" font-size="15" font-style="italic" fill="${M.sea}">ทะเลอัสดง</text>
    </g>
    <g transform="translate(400 892) scale(1.15)" fill="${M.sea}"><path d="${ICON_PATHS.ship}"/></g>`;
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

// หมุดเมือง 1 จุด: แจ้งเตือน (ขวาบน) · วงแหวน (เรียบ/หยักเมื่อมีป้อม) · ตรา · แคปซูลทหาร · ชื่อเมือง · รายได้ (ซูมใกล้)
function cityNodeSVG(rid, target, selected) {
  const r = R(rid), st = REGION[rid], M = THEME.map;
  const owner = r.owner, fill = fcolor(owner), edge = fedge(owner);
  const k = st.isThrone ? 1.35 : 1;
  const R0 = 26 * k;
  let out = '';
  // นครบัลลังก์: วงแหวนทองสองชั้น + ความคืบหน้าการครอง 4 ช่อง
  if (st.isThrone) {
    out += `<circle r="${R0 + 12}" fill="none" stroke="${M.crown}" stroke-width="3"/><circle r="${R0 + 17}" fill="none" stroke="${M.select}" stroke-width="1.6"/>`;
    const held = G.throneHolder ? G.throneHoldSeasons : 0;
    for (let i = 0; i < 4; i++) {
      const a0 = (-90 + i * 90 + 6) * Math.PI / 180, a1 = (-90 + (i + 1) * 90 - 6) * Math.PI / 180, RR = R0 + 24;
      out += `<path class="c-fort" d="M${(RR * Math.cos(a0)).toFixed(1)} ${(RR * Math.sin(a0)).toFixed(1)} A${RR} ${RR} 0 0 1 ${(RR * Math.cos(a1)).toFixed(1)} ${(RR * Math.sin(a1)).toFixed(1)}" fill="none" stroke="${i < held ? fcolor(G.throneHolder) : M.ink}" stroke-opacity="${i < held ? 1 : 0.22}" stroke-width="5" stroke-linecap="round"/>`;
    }
    out += `<g transform="translate(-14 ${-R0 - 52}) scale(1.15)" fill="${M.crown}" stroke="${M.select}" stroke-width=".8"><path d="${ICON_PATHS.crown}"/></g>`;
  }
  if (selected) out += `<circle class="c-sel" r="${R0 + (st.isThrone ? 30 : 13)}"/>`;
  if (target) {
    const tc = target.kind === 'move' ? M.ringMove : target.betrayal ? M.ringBetray : M.ringAttack;
    out += `<circle class="c-tgt" r="${R0 + (st.isThrone ? 30 : 13)}" stroke="${tc}"/>`;
  }
  // วงแหวนเมือง: เรียบเสมอ + ขอบหยักเมื่อมีป้อม (แดงถ้าถูกบ่อนทำลาย)
  out += `<circle r="${R0 + 4}" fill="${edge}"/>`;
  if (r.wall > 0) {
    const teeth = st.isThrone ? 20 : 14, ro = R0 + 8, ri = R0 + 3.5, step = (Math.PI * 2) / teeth;
    let d = '';
    for (let i = 0; i < teeth; i++) {
      const a = i * step, b = a + step / 2;
      const pts = [[ri, a], [ro, a], [ro, b], [ri, b]].map(([rad, ang]) => `${(rad * Math.cos(ang)).toFixed(1)} ${(rad * Math.sin(ang)).toFixed(1)}`);
      d += (i ? ' L' : 'M') + pts.join(' L');
    }
    out += `<path class="c-fort" d="${d} Z" fill="${r.wallSabotagedTurns > 0 ? M.danger : edge}"/>`;
  }
  // ตรา
  const s = 1.25 * k;
  out += `<circle class="c-crest" r="${R0}" fill="${fill}" filter="url(#tok)"/>
    <circle r="${R0 - 4}" fill="none" stroke="${M.parch}" stroke-opacity=".45" stroke-width="1.2"/>
    <g transform="translate(${-12 * s} ${-12 * s}) scale(${s})" fill="${M.parch}"><path fill-rule="evenodd" d="${ICON_PATHS[FACTION_ICON[owner]]}"/></g>`;
  // แจ้งเตือน (เฉพาะเมื่อมีปัญหา)
  const alerts = [];
  if (!isNeutral(owner) && r.unrest > 60) alerts.push(['flame', `${r.unrest}%`]);
  if (r.wallSabotagedTurns > 0) alerts.push(['hammer', '']);
  if (r.goldBlockedThisTurn) alerts.push(['skull', '']);
  if (alerts.length) {
    const w = alerts.reduce((t, [, txt]) => t + 16 + txt.length * 7, 6);
    out += `<g class="c-alert" transform="translate(${R0 * 0.45} ${-R0 - 14})">
      <rect x="0" y="-10" width="${w}" height="20" rx="10" fill="${M.danger}" stroke="${M.ink}" stroke-width="1.2"/>
      ${(() => { let x = 4; return alerts.map(([ic, txt]) => { const g = `<g transform="translate(${x} -7) scale(.58)" fill="#FFF8EA"><path fill-rule="evenodd" d="${ICON_PATHS[ic]}"/></g>${txt ? `<text class="c-alert-t" x="${x + 15}" y="4" text-anchor="start">${txt}</text>` : ''}`; x += 16 + txt.length * 7; return g; }).join(''); })()}
    </g>`;
  }
  // แคปซูลทหาร
  const digits = String(r.troops).length;
  const cw = 30 + digits * 9;
  out += `<g class="c-capsule" transform="translate(0 ${R0 + 17})">
    <rect x="${-cw / 2}" y="-11" width="${cw}" height="22" rx="11" fill="${M.ink}" stroke="${M.parch}" stroke-opacity=".5" stroke-width="1"/>
    <g transform="translate(${-cw / 2 + 6} -7) scale(.58)" fill="#E5B84B"><path d="${ICON_PATHS.sword}"/></g>
    <text class="c-troops" x="${7}" y="5">${r.troops}</text></g>`;
  // ชื่อเมือง + รายละเอียดเมื่อซูมใกล้
  out += `<text class="c-name" y="${R0 + 48}">${st.name}</text>`;
  const y = regionYield(rid);
  out += `<text class="c-income" y="${R0 + 66}"><tspan fill="#7A5600">+${y.gold} ทอง</tspan><tspan fill="#2F6B2A" dx="8">+${y.food} เสบียง</tspan></text>`;
  if (r.wall > 0) out += `<text class="c-fortd" x="${-(R0 + 12)}" y="${-R0 + 2}" text-anchor="end">กำแพง ${effectiveWall(null, r)}/${r.wall}</text>`;
  return `<g class="city" data-r="${rid}" transform="translate(${st.x} ${st.y})" tabindex="0" role="button" aria-label="${st.name} ${factionName(owner)} ทหาร ${r.troops}">${out}</g>`;
}

// บรรยากาศฤดูกาล: แผ่นกรองสี + อนุภาค
const SEASON_FX = {
  spring: { tint: '#9BC27A', tintOpacity: 0.06, count: 16, shape: 'dot', anim: 'fall', colors: ['#E9A8B8', '#F4D0D8'], size: [2, 3.5], dur: [16, 24], drift: 140 },
  summer: { tint: '#F0B04A', tintOpacity: 0.07, count: 14, shape: 'dot', anim: 'rise', colors: ['#F3D27A'], size: [1.4, 2.4], dur: [10, 16], drift: 60 },
  autumn: { tint: '#C4652A', tintOpacity: 0.08, count: 18, shape: 'leaf', anim: 'leaf', colors: ['#B5652A', '#C98A2A', '#8E4A20'], size: [3, 5], dur: [13, 20], drift: 220 },
  winter: { tint: '#DCE8F2', tintOpacity: 0.18, count: 40, shape: 'dot', anim: 'fall', colors: ['#FFFFFF', '#F2F6FA'], size: [1.5, 3.2], dur: [9, 16], drift: 90 },
};

// เอฟเฟกต์ชั่วคราว: ลูกศรเดินทัพ, ดาบปะทะ, ตัวเลขลอย, ควันกบฏ
const FX = {
  reduced: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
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
    FX.add(`<text class="fx-float fx-${kind}" x="${st.x}" y="${st.y - 46}" style="animation-delay:${delay}ms">${text}</text>`, 2000 + delay);
  },
  clash(rid, delay = 0) {
    const st = REGION[rid], M = THEME.map;
    FX.add(`<g transform="translate(${st.x} ${st.y})"><g class="fx-clash" style="animation-delay:${delay}ms">
      <circle r="21" fill="${M.ink}" opacity=".88"/>
      <g transform="translate(-13 -13) scale(1.08)" fill="#FFF8EA"><path d="${ICON_PATHS.sword}"/><path d="${ICON_PATHS.sword}" transform="translate(24 0) scale(-1 1)"/></g></g></g>`, 1700 + delay);
  },
  smokeBurst(rid, delay = 0) {
    const st = REGION[rid];
    FX.add(`<g transform="translate(${st.x} ${st.y - 20})">${[0, 1, 2, 3].map(i => `<circle class="fx-smoke once" cx="${i * 8 - 12}" r="${9 + i * 2}" style="animation-delay:${delay + i * 150}ms"/>`).join('')}</g>`, 3200 + delay);
  },
  march(from, to, kind) {
    const a = REGION[from], b = REGION[to];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const sx = a.x + ux * 36, sy = a.y + uy * 36, ex = b.x - ux * 44, ey = b.y - uy * 44;
    const cx = (sx + ex) / 2 - uy * 34, cy = (sy + ey) / 2 + ux * 34;
    FX.add(`<path class="fx-march fx-march-${kind}" pathLength="1" d="M${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}" marker-end="url(#head-${kind === 'move' ? 'gold' : 'red'})"/>`, 1500);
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
    $('#faction-cards').innerHTML = DATA.factions.map(f => `
      <button type="button" class="faction-card" data-id="${f.id}" style="--fc:${fcolor(f.id)};--fe:${fedge(f.id)}">
        <span class="emblem">${icon(FACTION_ICON[f.id])}</span>
        <h3>${f.nameTh}</h3>
        <div class="motto">“${f.motto}”</div>
        <div class="leader">${esc(f.leaderName)}</div>
        <div class="trait">${f.traitSummary}</div>
        <div class="desc">${f.lore}</div>
      </button>`).join('');
    $('#faction-cards').querySelectorAll('.faction-card').forEach(c => c.onclick = () => {
      newGame(c.dataset.id, UI.difficulty);
      UI.enterGame();
      const f = FACTION[G.player];
      UI.modal({
        iconName: FACTION_ICON[f.id], title: `${f.leaderName}`, sub: f.nameTh,
        html: `<p>${f.lore}</p>
          <p>แต่ละฤดูคุณมี <b>3 แต้มคำสั่ง</b> แตะเมืองบนแผนที่เพื่อสั่งการ ใช้ <b>ราชสำนัก</b> เพื่อเจรจาและ <b>แผนลับ</b> เพื่อบ่อนทำลายศัตรู</p>
          <div class="callout">เหมันต์ไร่นาไม่ให้ผลผลิต และทหารกินเสบียงเพิ่ม 50% — เตรียมเสบียงไว้ตั้งแต่ใบไม้ร่วง</div>`,
        buttons: [{ label: 'เริ่มการชิงบัลลังก์', kind: 'primary' }],
      });
    });
    const save = readSave();
    if (save) {
      const b = $('#btn-continue');
      b.classList.remove('hidden');
      b.innerHTML = `${icon('scroll')} เล่นต่อ — ${FACTION[save.player].nameTh} ปีที่ ${Math.floor((save.turn - 1) / 4) + 1} ฤดู${DATA.seasons[(save.turn - 1) % 4].nameTh}`;
      b.onclick = () => { if (loadGame()) { UI.enterGame(); UI.beginTurn(true); } };
    }
  },

  enterGame() {
    $('#start').classList.add('hidden');
    $('#game').classList.remove('hidden');
    UI.sel = null; UI.mode = null;
    UI.buildMap();
    UI.renderBar();
    UI.render();
    const cap = regionsOf(G.player).find(r => REGION[r.id].isCapital) || regionsOf(G.player)[0];
    if (isMobile() && cap) MapView.focus(cap.id); else MapView.reset();
  },

  // =========================================================== HUD
  renderHUD() {
    const p = F(G.player), fac = FACTION[G.player], inc = incomeOf(G.player), s = season();
    let throne;
    if (G.throneHolder) {
      throne = `${icon('crown')} ${shortName(G.throneHolder)} ครองบัลลังก์ <b>${G.throneHoldSeasons}/${META.throneWinSeasons}</b>`;
    } else throne = `${icon('crown')} นครบัลลังก์: ${factionName(R(THRONE_ID).owner)}`;
    $('#hud').innerHTML = `
      <div class="hud-house">${emblem(G.player, 32)}<span class="name">${fac.nameTh}</span></div>
      <div class="hud-item hud-season">${s.nameTh} · ปีที่ ${year()}<span class="muted" style="font-size:12px">/${META.maxYears}</span></div>
      <div class="hud-item res-gold" title="ทอง (สุทธิต่อฤดู)">${icon('coin')}<b>${p.gold}</b>${signed(inc.gold)}</div>
      <div class="hud-item res-food" title="เสบียง (สุทธิต่อฤดู)">${icon('wheat')}<b>${p.food}</b>${signed(inc.food)}</div>
      <div class="hud-item res-infl" title="อิทธิพล">${icon('scroll')}<b>${p.influence}</b>${signed(inc.influence)}</div>
      <div class="hud-item" title="ทหารทั้งหมด">${icon('troops')}<b>${troopsOf(G.player)}</b></div>
      <div class="ap" title="แต้มคำสั่งที่เหลือ" aria-label="แต้มคำสั่ง ${G.ap} จาก ${META.apPerTurn}">${Array.from({ length: META.apPerTurn }, (_, i) => `<i class="${i < G.ap ? 'on' : ''}"></i>`).join('')}</div>
      <div class="hud-item hud-throne">${throne}</div>
      <button class="btn btn-primary hud-end" id="btn-end" type="button" ${G.over ? 'disabled' : ''}>${icon('hourglass')} จบฤดู</button>`;
    $('#btn-end').onclick = () => UI.endTurn();
  },

  renderBar() {
    const items = [
      ['court', 'ราชสำนัก', () => UI.openCourt()],
      ['eye', 'แผนลับ', () => UI.openIntrigue()],
      ['tax', 'รีดภาษี', () => UI.confirmTax()],
      ['market', 'ตลาดมืด', () => UI.blackMarket()],
      ['book', 'พงศาวดาร', () => UI.openChronicle()],
      ['help', 'วิธีเล่น', () => UI.openHelp()],
    ];
    $('#bar').innerHTML = items.map(([ic, label], i) => `<button class="btn" type="button" data-i="${i}" id="bar-${ic}">${icon(ic)}<span>${label}</span></button>`).join('');
    $('#bar').querySelectorAll('.btn').forEach(b => b.onclick = items[+b.dataset.i][2]);
  },
  updateBar() {
    const p = G.player;
    $('#bar-tax').disabled = G.over || !!Cmd.checkTax(p);
    $('#bar-tax').title = Cmd.checkTax(p) || `ได้ ${Cmd.taxAmount(p)} ทอง ความไม่สงบทุกเมือง +${ACT.taxLevy.unrestDeltaAll}`;
    $('#bar-market').disabled = G.over || !!Cmd.checkBlackMarket(p);
    $('#bar-market').title = Cmd.checkBlackMarket(p) || `${ACT.blackMarket.goldCost} ทอง → เสบียง +${ACT.blackMarket.foodGain} (ไม่ใช้แต้มคำสั่ง)`;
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
        <filter id="paper" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="11" result="n"/>
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 .32  0 0 0 0 .24  0 0 0 0 .14  0 0 0 .1 0"/>
          <feComposite in2="SourceGraphic" operator="in"/>
          <feBlend in="SourceGraphic" mode="multiply"/>
        </filter>
        <filter id="fibers" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".012 .18" numOctaves="2" seed="4"/>
          <feColorMatrix type="matrix" values="0 0 0 0 .36  0 0 0 0 .27  0 0 0 0 .16  0 0 0 .14 0"/>
        </filter>
        <radialGradient id="vignette" cx="50%" cy="50%" r="68%"><stop offset="60%" stop-color="${M.ink}" stop-opacity="0"/><stop offset="100%" stop-color="${M.ink}" stop-opacity=".32"/></radialGradient>
        <filter id="tok"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="${M.ink}" flood-opacity=".5"/></filter>
        <clipPath id="map-clip"><rect x="56" y="56" width="888" height="868"/></clipPath>
        <mask id="land-mask"><rect x="40" y="40" width="920" height="900" fill="#fff"/><path d="${SEA_PATH}" fill="#000"/></mask>
        <marker id="head-gold" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="${M.select}"/></marker>
        <marker id="head-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="${M.ringAttack}"/></marker>
      </defs>
      <g id="layer-parchment">
        <rect x="40" y="40" width="920" height="900" fill="url(#parch)" filter="url(#paper)"/>
        <rect x="40" y="40" width="920" height="900" filter="url(#fibers)"/>
        <path d="${SEA_PATH}" fill="${M.sea}" opacity=".2"/>
        <path d="${SEA_PATH}" fill="none" stroke="${M.sea}" stroke-width="1.5" opacity=".45" transform="translate(-6 6)"/>
        <rect x="40" y="40" width="920" height="900" fill="url(#vignette)"/>
        <rect x="47" y="47" width="906" height="886" fill="none" stroke="${M.gold}" stroke-width="3"/>
        <rect x="56" y="56" width="888" height="868" fill="none" stroke="${M.ink}" stroke-width="1" opacity=".45"/>
      </g>
      <g id="layer-terrain" pointer-events="none">${terrainSVG()}</g>
      <g id="layer-territories" mask="url(#land-mask)" clip-path="url(#map-clip)"></g>
      <g id="layer-routes" pointer-events="none"></g>
      <g id="layer-cities"></g>
      <g id="layer-fx" pointer-events="none"><g id="fx-persist"></g><g id="fx-live"></g></g>
      <g id="layer-season" pointer-events="none" clip-path="url(#map-clip)"></g>`;
    UI.seasonShown = null;
    MapView.apply();
  },

  renderMap() {
    UI.renderTerritories();
    UI.renderRoutes();
    UI.renderCities();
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

  // ---------- 3) เขตแดน: Voronoi จากพิกัดเมือง ลงสีตระกูล opacity .38
  renderTerritories() {
    const g = $('#layer-territories');
    g.innerHTML = REGION_IDS.map(rid => {
      const owner = R(rid).owner;
      const d = TERRITORY_PATHS[rid];
      const dashed = owner === 'neutral_lord' ? ' stroke-dasharray="7 6"' : '';
      return `<path class="territory" data-r="${rid}" d="${d}" fill="${fcolor(owner)}" fill-opacity=".38" stroke="${fedge(owner)}" stroke-opacity=".75" stroke-width="2"${dashed}/>`;
    }).join('');
    g.querySelectorAll('.territory').forEach(p => p.addEventListener('click', () => { if (!MapView.moved) UI.onRegion(p.dataset.r); }));
  },

  // ---------- 4) เส้นทาง: ถนน (หมึก) / ทะเล (ฟ้า) — เส้นที่เดินทัพได้สว่างเป็นทอง (ย้าย) หรือแดง (บุก)
  routeHighlights() {
    const hl = {};
    const mark = (a, b, kind) => { const k = [a, b].sort().join('|'); if (hl[k] !== 'attack') hl[k] = kind; };
    const p = G.player;
    let from = null, kinds = [];
    if (UI.mode) { from = UI.mode.from; kinds = [UI.mode.type]; }
    else if (UI.sel && R(UI.sel).owner === p && !G.over) { from = UI.sel; kinds = ['move', 'attack']; }
    if (!from || R(from).capturedThisTurn || R(from).troops < 2 || G.ap < 1) return hl; // สั่งจากเมืองนี้ไม่ได้ = ไม่ต้องไฮไลต์
    if (kinds.includes('move')) moveTargets(p, from).forEach(t => mark(from, t.target, 'move'));
    if (kinds.includes('attack')) attackTargets(p, from).forEach(t => {
      if (t.via) { mark(from, t.via, 'attack'); mark(t.via, t.target, 'attack'); } else mark(from, t.target, 'attack');
    });
    return hl;
  },
  renderRoutes() {
    const hl = UI.routeHighlights();
    const parts = ROUTES.map(rt => ({ rt, kind: hl[rt.key] })).sort((a, b) => !!a.kind - !!b.kind);
    $('#layer-routes').innerHTML = parts.map(({ rt, kind }) =>
      `<path class="route ${rt.sea ? 'route-sea' : 'route-land'}${kind ? ' hl-' + kind : ''}" d="${rt.d}"/>`).join('');
  },

  // ---------- 5) หมุดเมือง
  renderCities() {
    const g = $('#layer-cities');
    const targets = UI.validTargets();
    g.innerHTML = REGION_IDS.map(rid => cityNodeSVG(rid, targets[rid], UI.sel === rid)).join('');
    g.querySelectorAll('.city').forEach(el => {
      const rid = el.dataset.r;
      el.addEventListener('click', () => { if (!MapView.moved) UI.onRegion(rid); });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); UI.onRegion(rid); } });
    });
  },

  // ---------- 6) เอฟเฟกต์ถาวร: ควันไฟในเมืองที่ใกล้เกิดกบฏ
  renderPersistentFx() {
    $('#fx-persist').innerHTML = REGION_IDS.filter(rid => !isNeutral(R(rid).owner) && R(rid).unrest > 75).map(rid => {
      const st = REGION[rid];
      return `<g transform="translate(${st.x + 18} ${st.y - 40})">${[0, 1, 2].map(i => `<circle class="fx-smoke" cx="${i * 5 - 5}" cy="0" r="${6 + i * 2}" style="animation-delay:${i * 0.9}s"/>`).join('')}</g>`;
    }).join('');
  },

  // ---------- 7) บรรยากาศฤดูกาล
  renderSeasonLayer() {
    const sid = season().id;
    if (UI.seasonShown === sid) return;
    UI.seasonShown = sid;
    const cfg = SEASON_FX[sid];
    let seed = sid.length * 97 + 13;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const parts = Array.from({ length: cfg.count }, () => {
      const x = 60 + rnd() * 880, y = cfg.anim === 'rise' ? 930 : 40;
      const dur = cfg.dur[0] + rnd() * (cfg.dur[1] - cfg.dur[0]);
      const size = cfg.size[0] + rnd() * (cfg.size[1] - cfg.size[0]);
      const dx = (rnd() - 0.5) * cfg.drift;
      const color = cfg.colors[Math.floor(rnd() * cfg.colors.length)];
      const shape = cfg.shape === 'leaf'
        ? `<ellipse rx="${size}" ry="${size * 0.5}" fill="${color}"/>`
        : `<circle r="${size}" fill="${color}"/>`;
      return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><g class="fx-particle p-${cfg.anim}" style="--dx:${dx.toFixed(0)}px;--dur:${dur.toFixed(1)}s;--delay:-${(rnd() * dur).toFixed(1)}s">${shape}</g></g>`;
    }).join('');
    $('#layer-season').innerHTML = `<rect x="40" y="40" width="920" height="900" fill="${cfg.tint}" opacity="${cfg.tintOpacity}"/>${parts}`;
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
    if (UI.mode) {
      const t = UI.validTargets()[rid];
      const from = UI.mode.from, type = UI.mode.type;
      if (t) { UI.mode = null; UI.render(); if (type === 'move') UI.askMove(from, rid); else UI.askAttack(from, rid); return; }
      if (rid === from) { UI.mode = null; UI.render(); return; }
      UI.toast('เลือกได้เฉพาะเมืองที่มีวงประกะพริบ');
      return;
    }
    UI.sel = rid;
    UI.render();
    if (isMobile()) $('#panel').classList.add('open');
  },

  // =========================================================== แผงเมือง
  renderPanel() {
    const panel = $('#panel');
    if (UI.sel == null) {
      panel.innerHTML = `<p class="empty-panel">แตะเมืองบนแผนที่เพื่อดูข้อมูลและสั่งการ</p>${UI.ownSummary()}`;
      panel.classList.remove('open');
      panel.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => UI.panelCommand(b.dataset.cmd, b.dataset));
      return;
    }
    const rid = UI.sel, r = R(rid), st = REGION[rid], own = r.owner === G.player, p = G.player;
    const s = season();
    const uf = 1 - r.unrest * 0.005;
    const goldNow = r.goldBlockedThisTurn ? 0 : Math.round(r.baseGold * s.goldMult * uf * (own ? FACTION[p].bonuses.goldIncomeMult : 1));
    const foodNow = Math.round(st.baseFood * s.foodMult * uf);
    const tags = [];
    if (st.isThrone) tags.push('<span class="tag gold">นครบัลลังก์</span>');
    if (st.isCapital && !st.isThrone && st.initialOwner === r.owner) tags.push('<span class="tag">เมืองหลวงตระกูล</span>');
    if (st.seaNeighbors.length) tags.push(`<span class="tag">ท่าเรือ → ${REGION[st.seaNeighbors[0]].name}</span>`);
    if (r.capturedThisTurn) tags.push('<span class="tag foe">เพิ่งถูกยึด</span>');
    if (r.wallSabotagedTurns > 0) tags.push('<span class="tag foe">กำแพงถูกบ่อนทำลาย</span>');
    if (r.goldBlockedThisTurn) tags.push('<span class="tag foe">ปิดเมืองกักโรค</span>');
    if (!own && !isNeutral(r.owner)) {
      tags.push(isAllied(p, r.owner) ? '<span class="tag ally">พันธมิตร</span>' : `<span class="tag ${rel(p, r.owner) < 0 ? 'foe' : ''}">ความสัมพันธ์ ${rel(p, r.owner)}</span>`);
    }
    const unrestColor = r.unrest > 75 ? 'var(--bad)' : r.unrest > 60 ? 'var(--warn)' : 'var(--good)';
    let html = `
      <button class="btn btn-sm panel-close" type="button" id="panel-close" aria-label="ปิด">${icon('close')}</button>
      <div class="rp-head">${emblem(r.owner)}<div><h3 style="color:var(--text)">${st.name}</h3><div class="rp-sub">${factionName(r.owner)}${!isNeutral(r.owner) ? ' · ' + esc(F(r.owner).leaderName) : ''}</div></div></div>
      <div class="tags">${tags.join('')}</div>
      <div class="stat-grid">
        <div class="stat"><span>ทหาร</span><b>${r.troops}</b></div>
        <div class="stat"><span>กำแพง</span><b><span class="dots">${[0, 1, 2].map(i => `<i class="${i < r.wall ? (i >= effectiveWall(null, r) ? 'sab' : 'on') : ''}"></i>`).join('')}</span></b></div>
        <div class="stat"><span>ทอง/ฤดูนี้</span><b>${goldNow}</b> <small class="muted">(ฐาน ${r.baseGold})</small></div>
        <div class="stat"><span>เสบียง/ฤดูนี้</span><b>${foodNow}</b> <small class="muted">(ฐาน ${st.baseFood})</small></div>
        <div class="stat"><span>พลังป้องกัน</span><b>${Math.round(r.troops * defenseMult(r, null, false))}</b></div>
        <div class="stat"><span>ความไม่สงบ</span><b>${isNeutral(r.owner) ? '—' : r.unrest + '%'}</b>${isNeutral(r.owner) ? '' : `<div class="meter"><div style="width:${r.unrest}%;background:${unrestColor}"></div></div>`}</div>
      </div>`;
    if (own) html += UI.ownCommands(rid);
    else html += UI.enemyCommands(rid);
    panel.innerHTML = html;
    $('#panel-close').onclick = () => { panel.classList.remove('open'); UI.sel = null; UI.render(); };
    panel.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => UI.panelCommand(b.dataset.cmd, b.dataset));
  },

  ownSummary() {
    const mine = regionsOf(G.player);
    return `<div class="h-sec">ดินแดนของคุณ (${mine.length})</div><div class="src-list">${mine.map(r =>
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
    const b = (cmd, ic, label, sub) => `<button class="btn" type="button" data-cmd="${cmd}" ${checks[cmd] || G.over ? 'disabled' : ''} title="${esc(checks[cmd] || '')}">${icon(ic)} ${label}<small>${sub}</small></button>`;
    const reasons = Object.entries(checks).filter(([, v]) => v).map(([k, v]) => `${{ move: 'ย้ายทัพ', attack: 'บุก', recruit: 'เกณฑ์', wall: 'กำแพง', feast: 'งานเลี้ยง' }[k]}: ${v}`);
    return `<div class="h-sec">คำสั่ง (ใช้ 1 แต้ม)</div>
      <div class="cmd-grid">
        ${b('attack', 'sword', 'บุกโจมตี', 'เลือกเป้าหมายบนแผนที่')}
        ${b('move', 'march', 'ย้ายทัพ', 'ไปเมืองของตัวเอง')}
        ${b('recruit', 'troops', `เกณฑ์ +${ACT.recruit.troopsGain}`, `${recruitGoldCost(p)} ทอง · ${ACT.recruit.foodCost} เสบียง`)}
        ${b('wall', 'wall', 'เสริมกำแพง', wc == null ? 'ระดับสูงสุดแล้ว' : `${wc} ทอง → ระดับ ${r.wall + 1}`)}
        ${b('feast', 'feast', 'จัดงานเลี้ยง', `${ACT.feast.goldCost} ทอง · ไม่สงบ ${ACT.feast.unrestDelta}`)}
      </div>
      <div class="reason">${G.over ? '' : reasons.slice(0, 2).join(' · ')}</div>`;
  },

  enemyCommands(rid) {
    const p = G.player, r = R(rid);
    let html = '';
    const sources = regionsOf(p).map(src => {
      const t = attackTargets(p, src.id).find(a => a.target === rid);
      if (!t) return null;
      const send = Math.max(1, src.troops - 1);
      return { src, t, pv: battlePreview(p, rid, send), err: Cmd.checkAttack(p, src.id, rid) };
    }).filter(Boolean);
    html += '<div class="h-sec">บุกจากเมืองของคุณ</div>';
    if (!sources.length) html += '<p class="muted" style="font-size:13px">ไม่มีเมืองของคุณที่ติดกับที่นี่ (หรือเดินทัพผ่านแดนพันธมิตรมาถึง)</p>';
    else html += `<div class="src-list">${sources.map(({ src, t, pv, err }) =>
      `<button class="btn" type="button" data-cmd="attack-from" data-r="${src.id}" ${err || G.over ? 'disabled' : ''} title="${esc(err || '')}">
        <span>${REGION[src.id].name} <small class="muted">${src.troops} นาย${t.sea ? ' · ทางทะเล' : ''}${t.via ? ' · ผ่าน' + REGION[t.via].name : ''}</small></span>${verdictTag(pv.verdict)}</button>`).join('')}</div>`;
    if (!isNeutral(r.owner)) {
      html += `<div class="h-sec">แผนลับต่อเมืองนี้</div><div class="cmd-grid">
        <button class="btn" type="button" data-cmd="plot" data-type="sabotageWall">${icon('hammer')} บ่อนทำลายกำแพง<small>${espionageCost(p, 'sabotageWall').gold} ทอง · ${Math.round(espionageChance(p, 'sabotageWall', r.owner) * 100)}%</small></button>
        <button class="btn" type="button" data-cmd="plot" data-type="inciteRevolt">${icon('revolt')} ปลุกปั่นกบฏ<small>${espionageCost(p, 'inciteRevolt').gold} ทอง · ${Math.round(espionageChance(p, 'inciteRevolt', r.owner) * 100)}%</small></button>
      </div>
      <button class="btn btn-sm btn-ghost btn-block" style="margin-top:8px" type="button" data-cmd="court">${icon('court')} เจรจากับ${factionName(r.owner)}</button>`;
    }
    return html;
  },

  panelCommand(cmd, ds) {
    const rid = UI.sel;
    switch (cmd) {
      case 'select': UI.sel = ds.r; UI.render(); break;
      case 'attack': case 'move': UI.mode = { type: cmd, from: rid }; if (isMobile()) $('#panel').classList.remove('open'); UI.render(); break;
      case 'attack-from': UI.askAttack(ds.r, rid); break;
      case 'recruit': if (!UI.run(Cmd.recruit(G.player, rid)).error) FX.float(rid, `+${ACT.recruit.troopsGain}`, 'gain'); break;
      case 'wall': if (!UI.run(Cmd.wall(G.player, rid)).error) FX.float(rid, 'กำแพง +1', 'gold'); break;
      case 'feast': if (!UI.run(Cmd.feast(G.player, rid)).error) FX.float(rid, `ไม่สงบ ${ACT.feast.unrestDelta}`, 'gain'); break;
      case 'plot': UI.openIntrigue(ds.type, { region: rid }); break;
      case 'court': UI.openCourt(); break;
      default:
    }
  },

  run(res, okMsg) {
    if (res.error) UI.toast(res.error);
    else if (okMsg) UI.toast(okMsg);
    UI.render();
    return res;
  },

  render() {
    if (!G) return;
    UI.renderHUD(); UI.renderMap(); UI.renderPanel(); UI.updateBar();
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

  // =========================================================== ย้าย / บุก
  askMove(from, to) {
    const p = G.player;
    const err = Cmd.checkMove(p, from, to);
    if (err) { UI.toast(err); return; }
    const sea = moveTargets(p, from).find(m => m.target === to).sea;
    const max = R(from).troops - 1;
    UI.modal({
      iconName: 'march', title: `ย้ายทัพไป ${REGION[to].name}`, sub: `จาก ${REGION[from].name} (${R(from).troops} นาย)`,
      html: `${UI.slider(max, max)}${sea && seaCost(p, true) ? `<div class="callout">ข้ามทะเลต้องจ่าย ${seaCost(p, true)} ทอง</div>` : ''}`,
      onOpen: box => { const s = box.querySelector('#amt'); s.oninput = () => { box.querySelector('#amt-out').textContent = s.value; }; },
      buttons: [{ label: 'ยกเลิก' }, { label: 'ย้ายทัพ', kind: 'primary', onClick: box => {
        const n = +box.querySelector('#amt').value;
        if (UI.run(Cmd.move(p, from, to, n)).error) return;
        UI.sel = to;
        FX.march(from, to, 'move');
        FX.float(from, `−${n}`, 'info');
        FX.float(to, `+${n}`, 'gain', 500);
      } }],
    });
  },

  askAttack(from, to) {
    const p = G.player;
    const err = Cmd.checkAttack(p, from, to);
    if (err) { UI.toast(err); return; }
    const t = attackTargets(p, from).find(a => a.target === to);
    const max = R(from).troops - 1;
    const def = R(to);
    const tunnel = to === THRONE_ID && F(p).buffs.secretTunnel > 0;
    UI.modal({
      iconName: 'sword', title: `บุก ${REGION[to].name}`, sub: `${factionName(def.owner)} · ป้องกันด้วยทหาร ${def.troops} นาย`,
      html: `
        ${t.betrayal ? `<div class="callout danger"><b>นี่คือดินแดนของพันธมิตร!</b> การบุกคือการทรยศ: เลิกเป็นพันธมิตร ความสัมพันธ์ −60 อิทธิพล −30 และทุกตระกูลเกลียดคุณ −15 (แต่ได้พลังโจมตี +20%)</div>` : ''}
        ${t.via ? `<div class="callout">เดินทัพผ่านแดนพันธมิตร ${REGION[t.via].name} — ถ้าแพ้ ผู้รอดจะกลับมาที่ ${REGION[from].name}</div>` : ''}
        ${t.sea && seaCost(p, true) ? `<div class="callout">ยกทัพข้ามทะเลต้องจ่าย ${seaCost(p, true)} ทอง</div>` : ''}
        ${tunnel ? '<div class="callout">คุณมีแผนผังท่อระบายน้ำ — กำแพงนครบัลลังก์ไม่มีผลในการบุกครั้งนี้</div>' : ''}
        <p class="muted" style="margin:6px 0 0">จาก ${REGION[from].name} (${R(from).troops} นาย ต้องเหลือเฝ้าเมืองอย่างน้อย 1)</p>
        ${UI.slider(max, max)}
        <div class="preview"><div><span>พลังโจมตีคาดการณ์</span><b id="pv-a"></b></div><div id="pv-v"></div><div><span>พลังป้องกันคาดการณ์</span><b id="pv-d"></b></div></div>
        <p class="muted" style="font-size:12px;margin-top:6px">ผลจริงมีโชค ±20% ทั้งสองฝ่าย</p>`,
      onOpen: box => {
        const s = box.querySelector('#amt');
        const upd = () => {
          box.querySelector('#amt-out').textContent = s.value;
          const pv = battlePreview(p, to, +s.value);
          box.querySelector('#pv-a').textContent = pv.atk;
          box.querySelector('#pv-d').textContent = pv.def;
          box.querySelector('#pv-v').innerHTML = verdictTag(pv.verdict);
        };
        s.oninput = upd; upd();
      },
      buttons: [{ label: 'ยกเลิก' }, {
        label: t.betrayal ? 'ทรยศและบุก' : 'บุก!', kind: t.betrayal ? 'danger' : 'primary', onClick: box => {
          const res = Cmd.attack(p, from, to, +box.querySelector('#amt').value);
          if (res.error) { UI.toast(res.error); return; }
          if (res.report.win) UI.sel = to;
          // ลูกศรเดินทัพ → ดาบปะทะ → ตัวเลขความสูญเสีย แล้วจึงเปิดรายงาน
          const rep = res.report;
          FX.march(from, to, 'attack');
          FX.clash(to, 550);
          FX.float(to, rep.win ? 'ยึดได้!' : `−${rep.atkLoss}`, rep.win ? 'gold' : 'loss', 900);
          if (rep.win && rep.plunderGold) FX.float(to, `+${rep.plunderGold} ทอง`, 'gold', 1300);
          setTimeout(() => UI.battleReport(rep), FX.reduced() ? 0 : 1500);
        },
      }],
    });
  },

  battleReport(rep) {
    const win = rep.win;
    UI.modal({
      iconName: win ? 'crown' : 'skull', title: win ? `ยึด ${REGION[rep.targetId].name} ได้!` : `บุก ${REGION[rep.targetId].name} ไม่สำเร็จ`,
      sub: `ปะทะกับ${factionName(rep.defender)}`,
      html: `<div class="preview"><div><span>ทัพของคุณ</span><b>${rep.sent}</b><span>${rep.atkPower != null ? 'พลังจริง ' + rep.atkPower : ''}</span></div><div>${icon('sword')}</div>
          <div><span>ฝ่ายตั้งรับ</span><b>${rep.defTroops}</b><span>${rep.defPower != null ? 'พลังจริง ' + rep.defPower : ''}</span></div></div>
        <ul class="news" style="margin-top:10px">
          <li class="${win ? 'good' : 'bad'}">คุณเสียทหาร ${rep.atkLoss} นาย${win ? ` · เหลือเข้ายึดเมือง ${rep.sent - rep.atkLoss} นาย` : ` · รอดกลับ ${rep.returned} นาย`}</li>
          <li>ฝ่ายตั้งรับเสียทหาร ${rep.defLoss} นาย</li>
          ${win ? `<li class="good">ปล้นได้ ${rep.plunderGold} ทอง${rep.plunderFood ? ` และเสบียง ${rep.plunderFood}` : ''}${rep.wallDamaged ? ' · กำแพงเมืองพังลง 1 ระดับ' : ''}</li>` : ''}
          ${rep.betrayal ? '<li class="bad">คุณทรยศพันธมิตร ทั่วแผ่นดินจดจำเรื่องนี้</li>' : ''}
        </ul>`,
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
      buttons: [{ label: 'ยกเลิก' }, { label: 'รีดภาษี', kind: 'primary', onClick: () => { const r = Cmd.tax(p); if (!r.error) { UI.toast(`ได้ ${r.gold} ทอง`); regionsOf(p).forEach((rg, i) => FX.float(rg.id, `+${rg.baseGold} ทอง`, 'gold', i * 120)); } } }],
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
            ${f.leaderDeadTurns > 0 ? `<span class="tag foe">ไร้ประมุข ${f.leaderDeadTurns} ฤดู</span>` : ''}
            ${G.throneHolder === id ? `<span class="tag gold">ครองบัลลังก์ ${G.throneHoldSeasons}/4</span>` : ''}
          </h4>
          <div class="meta">${esc(f.leaderName)} · ${fac.ai.personality} · ${fac.traitSummary}</div>
          <div class="meta">${regionsOf(id).length} เมือง · ทหาร ${troopsOf(id)} · พันธมิตร ${alliesOf(id).map(shortName).join(', ') || '—'}</div>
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
      iconName: 'court', title: 'ราชสำนัก', sub: `การทูตใช้ 1 แต้มคำสั่ง (เหลือ ${G.ap}) · อิทธิพล ${F(p).influence} · ทอง ${F(p).gold} · พันธมิตร ${alliesOf(p).length}/${META.maxAlliancesPerFaction}`,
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
      burnGranary: ['torch', 'เสบียงเป้าหมายหาย 50%'],
      sabotageWall: ['hammer', 'กำแพงเมืองเป้าหมาย −1 จนถึงสิ้นฤดูหน้า'],
      inciteRevolt: ['revolt', `ความไม่สงบเมืองเป้าหมาย +${ACT.espionage.inciteRevolt.unrestGain}`],
      spreadRumors: ['rumor', `ความสัมพันธ์ระหว่างสองตระกูลเป้าหมาย ${ACT.espionage.spreadRumors.relationDamage}`],
      assassinate: ['dagger', `ประมุขตาย: เป้าหมายอ่อนแอ ${META.leaderDeadDuration} ฤดู และทุกเมืองไม่สงบ +${ACT.espionage.assassinate.targetUnrestGainAll}`],
    };
    const paint = last => {
      if (!enemies.length) return { title: 'แผนลับ', html: '<p>ไม่เหลือศัตรูให้วางแผนแล้ว</p>' };
      const needsRegion = st.type === 'sabotageWall' || st.type === 'inciteRevolt';
      if (needsRegion && (!st.region || R(st.region).owner !== st.faction)) {
        const rs = regionsOf(st.faction).sort((a, b) => (st.type === 'sabotageWall' ? b.wall - a.wall : b.unrest - a.unrest));
        st.region = rs[0] && rs[0].id;
      }
      if (st.type === 'spreadRumors' && (!st.faction2 || st.faction2 === st.faction)) st.faction2 = enemies.find(e => e !== st.faction);
      const opts = { faction: st.faction, faction2: st.faction2, region: needsRegion ? st.region : undefined };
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
          <label class="field">ตระกูลเป้าหมาย ${selF('t-f', st.faction)}</label>
          ${st.type === 'spreadRumors' ? `<label class="field">ให้บาดหมางกับ ${selF('t-f2', st.faction2, st.faction)}</label>` : ''}
          ${needsRegion ? `<label class="field">เมืองเป้าหมาย <select id="t-r">${regionsOf(st.faction).map(r => `<option value="${r.id}" ${r.id === st.region ? 'selected' : ''}>${REGION[r.id].name} — กำแพง ${r.wall} · ไม่สงบ ${r.unrest}%</option>`).join('')}</select></label>` : ''}
          <div class="result">
            <div><b>ผลเมื่อสำเร็จ:</b> ${info[st.type][1]}</div>
            <div><b>โอกาสสำเร็จ:</b> <span class="num">${ch}%</span> · <b>ค่าใช้จ่าย:</b> ${cost.gold} ทอง${cost.influence ? ` + ${cost.influence} อิทธิพล` : ''}</div>
            <div class="muted" style="font-size:13px">ถ้าล้มเหลว มีโอกาส ${Math.round(c.failDetectChance * 100)}% ถูกจับได้ → ความสัมพันธ์ ${c.failRelationPenalty}${st.type === 'assassinate' ? ` และตระกูลอื่นทั้งหมด ${c.failGlobalPenalty}; ถ้าสำเร็จยังมีโอกาส ${Math.round(c.successLeakChance * 100)}% ข่าวรั่ว (${c.successLeakPenalty})` : ''}</div>
          </div>
          <div class="reason">${err || ''}</div>`,
        buttons: [{ label: 'ปิด' }, {
          label: `ดำเนินแผน${ESPIONAGE_LABEL[st.type]}`, kind: 'primary', disabled: !!err || G.over, onClick: () => {
            const res = Cmd.espionage(p, st.type, opts);
            if (res.error) { UI.toast(res.error); return 'keep'; }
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
  rankTable() {
    return `<div class="h-sec">อันดับคะแนนตอนนี้</div><div class="scroll-x"><table class="rank"><thead><tr><th>ตระกูล</th><th>เมือง</th><th>ทหาร</th><th>ทอง</th><th>อิทธิพล</th><th>คะแนน</th></tr></thead><tbody>
      ${ranking().map(id => `<tr class="${id === G.player ? 'me' : ''}"><td>${factionName(id)}${F(id).alive ? '' : ' (ล่มสลาย)'}</td><td>${regionsOf(id).length}</td><td>${troopsOf(id)}</td><td>${F(id).gold}</td><td>${F(id).influence}</td><td><b>${score(id)}</b></td></tr>`).join('')}
      </tbody></table></div><p class="muted" style="font-size:12px">คะแนน = เมือง×50 + ทหาร + ทอง×0.3 + อิทธิพล + 150 ถ้าครองนครบัลลังก์</p>`;
  },

  openHelp() {
    UI.modal({
      iconName: 'help', title: 'วิธีเล่น', wide: true,
      html: `<ul class="news">
        <li><b>เป้าหมาย:</b> ครองนครบัลลังก์ 4 ฤดูติดกัน, กำจัดทุกตระกูล หรือมีคะแนนสูงสุดเมื่อจบเหมันต์ปีที่ ${META.maxYears}</li>
        <li><b>แต้มคำสั่ง:</b> ฤดูละ 3 แต้ม — บุก, ย้ายทัพ, เกณฑ์ทหาร, กำแพง, งานเลี้ยง, รีดภาษี, การทูต และแผนลับ ใช้อย่างละ 1 (ตลาดมืดไม่ใช้แต้ม)</li>
        <li><b>การรบ:</b> พลังโจมตี = ทหาร × ตัวคูณโจมตี · พลังป้องกัน = ทหาร × (1.1 + 0.3×กำแพง + 0.15 ถ้าเป็นนครบัลลังก์ + โบนัสตระกูล) ทั้งสองฝ่ายสุ่ม ±20%</li>
        <li><b>เส้นทาง:</b> บุกเมืองที่ติดกัน, ข้ามทะเล (อ่าวสมอทมิฬ ↔ วิหารสุริยอัสดง, ${META.seaCrossingCost} ทอง) หรือเดินผ่านดินแดนพันธมิตร 1 เมือง เมืองที่เพิ่งยึดได้จะบุก/ย้ายออกในฤดูเดียวกันไม่ได้</li>
        <li><b>เศรษฐกิจ:</b> ทหารกินทอง 0.05 และเสบียง 0.1 ต่อนายต่อฤดู เหมันต์ไร่นาไม่ให้ผล และทหารกินเพิ่ม 50% — เสบียงติดลบทหารหนี 15%, ทองติดลบหนี 10%</li>
        <li><b>ความไม่สงบ:</b> ลดรายได้ของเมือง เกิน 75% อาจเกิดกบฏ ลดด้วยงานเลี้ยง</li>
        <li><b>การทูต:</b> พันธมิตรได้ทอง +5/ฤดู และเดินทัพผ่านกันได้ มีได้ไม่เกิน 2 ตระกูล การบุกพันธมิตรคือการทรยศ</li>
        <li><b>แผนลับ:</b> เผายุ้งฉาง, บ่อนทำลายกำแพง, ปลุกปั่นกบฏ, ปล่อยข่าวลือ, ลอบสังหาร — ใส่เป้าหมายเดิมได้ฤดูละครั้ง</li>
        <li>เกมบันทึกอัตโนมัติทุกต้นฤดู</li></ul>`,
    });
  },

  // เปรียบเทียบแผนที่ก่อน/หลังฤดู แล้วเล่นเอฟเฟกต์: ปะทะเมื่อเปลี่ยนมือ, ควันเมื่อกบฏ, ตัวเลขทหารเพิ่ม/ลด
  playSeasonFx(before) {
    let n = 0;
    REGION_IDS.forEach(id => {
      const b = before[id], r = R(id);
      const delay = n * 140;
      if (b.owner !== r.owner) {
        if (isNeutral(r.owner) && !isNeutral(b.owner)) { FX.smokeBurst(id, delay); FX.float(id, 'กบฏ!', 'loss', delay + 300); }
        else { FX.clash(id, delay); FX.float(id, shortName(r.owner), r.owner === G.player ? 'gold' : 'info', delay + 400); }
        n++;
      } else if (!isNeutral(r.owner)) {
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
      UI.mode = null;
      const before = Object.fromEntries(REGION_IDS.map(id => [id, { owner: R(id).owner, troops: R(id).troops }]));
      endSeason();
      UI.render();
      const played = UI.playSeasonFx(before);
      const wait = played && !FX.reduced() ? 1600 : 0;
      setTimeout(() => { if (G.over) UI.gameOver(); else UI.beginTurn(false); }, wait);
    };
    if (G.ap > 0) {
      UI.modal({
        iconName: 'hourglass', title: 'จบฤดูทั้งที่ยังมีแต้มคำสั่ง?', html: `<p>คุณยังเหลือ ${G.ap} แต้มคำสั่ง แต้มที่เหลือจะไม่สะสมไปฤดูหน้า</p>`,
        buttons: [{ label: 'กลับไปสั่งการ' }, { label: 'จบฤดู', kind: 'primary', onClick: () => { setTimeout(go, 0); } }],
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
          <ul class="news"><li>พันธมิตรได้ทอง +5/ฤดู และเดินทัพผ่านแดนกันได้</li><li>ความสัมพันธ์ตอนนี้ ${rel(p, o.from)} · คุณมีพันธมิตร ${alliesOf(p).length}/${META.maxAlliancesPerFaction}</li>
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

  gameOver() {
    const r = G.result;
    UI.modal({
      iconName: r.win ? 'crown' : 'skull', title: r.win ? 'ชัยชนะ' : 'พ่ายแพ้', wide: true,
      sub: `${{ throne: 'ชัยชนะด้วยบัลลังก์', conquest: 'ชัยชนะด้วยการพิชิต', score: 'ตัดสินด้วยคะแนนอำนาจ', eliminated: 'ตระกูลล่มสลาย' }[r.reason]} · ปีที่ ${year()} ฤดู${season().nameTh}`,
      html: `<p style="font-size:17px">${r.text}</p>
        <p class="muted">ชนะศึก ${G.stats.battlesWon} · แพ้ศึก ${G.stats.battlesLost} · แผนลับสำเร็จ ${G.stats.plotsSucceeded}</p>
        ${UI.rankTable()}<div class="h-sec">เส้นทางแห่งอำนาจ</div>${powerChartHTML(G.powerHistory, G.player)}`,
      onOpen: box => bindPowerChart(box, G.powerHistory),
      buttons: [{ label: 'ดูแผนที่' }, { label: 'เล่นใหม่', kind: 'primary', onClick: () => location.reload() }],
    });
  },
};

document.addEventListener('DOMContentLoaded', () => {
  UI.initStart();
  MapView.init();
  $('.map-area').insertAdjacentHTML('beforeend', `<div class="zoom-ctl">
    <button class="btn" type="button" id="z-in" aria-label="ซูมเข้า">+</button>
    <button class="btn" type="button" id="z-out" aria-label="ซูมออก">−</button>
    <button class="btn" type="button" id="z-fit" aria-label="ดูทั้งแผนที่">${icon('fit')}</button></div>`);
  $('#z-in').onclick = () => MapView.zoomCenter(1 / 1.3);
  $('#z-out').onclick = () => MapView.zoomCenter(1.3);
  $('#z-fit').onclick = () => MapView.reset();
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (UI.current && UI.current.buttons && UI.current.buttons.length) UI.closeModal();
    else if (UI.mode) { UI.mode = null; UI.render(); }
  });
  window.addEventListener('resize', () => { if (!isMobile()) $('#panel').classList.remove('open'); if (MapView.vb) MapView.updateZoomClass(); });
});
