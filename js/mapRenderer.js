// MapRenderer: แผนที่ SVG แบบ Diff-Based DOM + 2.5D Paper Pop-up (สลับ 2D Flat ได้)
// ชั้นจากล่างขึ้นบน: terrain (พื้น/ภูมิประเทศ/เขตแดน) → routes → nodes → heroTokens → fx
// init() สร้าง DOM ของทุกชั้นครั้งเดียว · update() แก้เฉพาะสิ่งที่เปลี่ยน (attribute/class/ตำแหน่ง) ไม่ล้างทั้งชั้น
'use strict';

/* global G, R, F, REGION, REGION_IDS, META, TB, UI, MapView, NS, $, TERRITORY_PATHS, TERRITORY_FILL, ROUTES, PAPER, THEME, ICON_PATHS, FACTION_ICON,
   fcolor, fedge, mixHex, view, factionName, isNeutral, isAllied, cityNodeSVG, drawMarchArrow, heroList, getIntelLevel, isConcealed, HeroArt, icon, freeStrikeReady */

// ---------- ตัวหมากกระดาษตั้งของโหนด Type B (พิกัดฐานเดียวกับปราสาท: กลาง 0,0 ฐานที่ y=20)
function campSVG(v, fill, edge) {
  const M = THEME.map, fog = v.level === 0;
  const base = fog ? mixHex(fill, '#8A8275', 0.55) : fill;
  const cut = PAPER.cut;
  const stakes = [-24, -16, -8, 8, 16, 24].map((x, i) => `<path d="M${x - 3} 20 L${x - 3} ${2 - (i % 2) * 3} L${x} ${-4 - (i % 2) * 3} L${x + 3} ${2 - (i % 2) * 3} L${x + 3} 20 Z" fill="#8A6A45" stroke="${cut}" stroke-width="1.2"/>`).join('');
  const tent = 'M-14 14 L0 -16 L14 14 Z';
  const flag = `<path d="M0 -16 L0 -34" stroke="${M.ink}" stroke-width="1.6"/><path d="M0 -34 L14 -29 L0 -24 Z" fill="${base}" stroke="${cut}" stroke-width="1"/>`;
  return `<g class="c-castle c-camp" transform="scale(1.15)">
    <path d="M-30 20 H30 L33 24 H-33 Z" fill="${M.ink}" opacity=".5"/>
    <path d="${tent}" fill="${edge}" transform="translate(1.5 1)"/>
    <g class="c-crest"><path d="${tent}" fill="${base}" stroke="${cut}" stroke-width="1.5" stroke-linejoin="round"/></g>
    <path d="M-4 14 L0 2 L4 14 Z" fill="${edge}"/>${flag}${stakes}</g>`;
}
function landmarkSVG(rid, v, fill, edge) {
  const M = THEME.map, st = REGION[rid], fog = v.level === 0;
  const base = fog ? mixHex(fill, '#8A8275', 0.55) : fill;
  const cut = PAPER.cut;
  if (st.landmarkEffect && st.landmarkEffect.type === 'visionRadiusBonus') {
    // หอคอยเนตรนภา: หอสูงมีดวงตาบนยอด
    const tw = 'M-9 20 L-7 -28 L7 -28 L9 20 Z';
    return `<g class="c-castle c-tower" transform="scale(1.2)">
      <path d="M-16 20 H16 L19 24 H-19 Z" fill="${M.ink}" opacity=".5"/>
      <path d="${tw}" fill="${edge}" transform="translate(1.5 1)"/>
      <g class="c-crest"><path d="${tw}" fill="${base}" stroke="${cut}" stroke-width="1.5"/><path d="M-12 -28 L0 -44 L12 -28 Z" fill="${mixHex(base, edge, .3)}" stroke="${cut}" stroke-width="1.5"/></g>
      <circle cy="-12" r="6" fill="${M.parch}" stroke="${edge}" stroke-width="1.2"/><circle cy="-12" r="2.5" fill="${M.ink}"/>
      <path d="M-4 20 V12 A4 4 0 0 1 4 12 V20 Z" fill="${edge}"/></g>`;
  }
  // ท่าเรือการค้าโบราณ: ท่าไม้ + เรือใบ
  return `<g class="c-castle c-port" transform="scale(1.15)">
    <path d="M-28 20 H28 L31 24 H-31 Z" fill="${M.ink}" opacity=".5"/>
    <path d="M-26 12 H26 V20 H-26 Z" fill="#8A6A45" stroke="${cut}" stroke-width="1.2"/>
    <g class="c-crest"><path d="M-18 6 H18 L12 14 H-12 Z" fill="${base}" stroke="${cut}" stroke-width="1.4"/>
      <path d="M0 6 V-30 L16 0 Z" fill="${M.parch}" stroke="${cut}" stroke-width="1.2"/><path d="M-2 6 V-24 L-14 2 Z" fill="${mixHex(base, '#FFFFFF', .35)}" stroke="${cut}" stroke-width="1.2"/></g>
    <path d="M-24 22 l5 -4 l5 4 l5 -4 l5 4" fill="none" stroke="#8FAAB8" stroke-width="2"/></g>`;
}
// ตัวหมากกระดาษตั้งตามชนิดโหนด (เรียกจาก cityNodeSVG)
function nodeStandeeSVG(rid, v, fill, edge) {
  const t = REGION[rid].type;
  return t === 'outpost' ? campSVG(v, fill, edge) : t === 'landmark' ? landmarkSVG(rid, v, fill, edge) : null;
}
// ป้ายค่าย (Type B): ตั้งค่ายแล้ว/บุกฟรีพร้อม · ช่องเขาปิดอยู่
function campBadgesSVG(rid, v) {
  const r = R(rid), st = REGION[rid], M = THEME.map;
  if (!TB.campTypes.includes(st.type)) return '';
  let out = '';
  const R0 = 26;
  if (st.chokepoint && !isNeutral(r.owner) && v.level >= 1 && !v.concealed && r.troops >= TB.chokepointMinTroops) {
    out += `<circle class="c-choke" r="${R0 + 20}"><title>ช่องเขาถูกปิด: ศัตรูผ่านไปตีโหนดรอบค่ายไม่ได้</title></circle>`;
  }
  if (r.owner === G.player && r.encamp) {
    const ready = freeStrikeReady(G.player, rid);
    out += `<g class="c-encamp${ready ? ' ready' : ''}" transform="translate(${R0 + 6} ${-R0 + 2})"><title>${ready ? 'ค่ายพร้อม: บุกฟรีได้ 1 ครั้งฤดูนี้' : G.turn > r.encamp.since ? 'บุกฟรีไปแล้วฤดูนี้' : 'เพิ่งตั้งค่าย บุกฟรีได้ฤดูหน้า'}</title>
      <rect x="-12" y="-10" width="${ready ? 46 : 24}" height="20" rx="10" fill="${ready ? M.crown : M.ink}" stroke="${M.parch}" stroke-width="1.2"/>
      <g transform="translate(-8 -7) scale(.58)" fill="${ready ? M.ink : '#E5B84B'}"><path d="${ICON_PATHS.camp}"/></g>
      ${ready ? `<text class="c-free-t" x="9" y="4">ฟรี</text>` : ''}</g>`;
  }
  return out;
}

const MapRenderer = {
  els: null, cache: null,
  mode: (() => { try { return localStorage.getItem('dusk-map-mode') === 'flat' ? 'flat' : '25d'; } catch (e) { return '25d'; } })(),
  el(tag, attrs = {}) {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    return e;
  },
  // สร้าง DOM ของทุกชั้นครั้งเดียว (เรียกหลัง UI.buildMap วางโครงกระดาน)
  init() {
    this.els = { terr: {}, route: {}, node: {}, hero: {} };
    this.cache = { terr: {}, route: {}, node: {}, nodeCls: {}, hero: {} };
    const clickNode = rid => () => { if (!MapView.moved) UI.onRegion(rid); };
    // terrain: เขตแดน (เปลี่ยนแค่สี/คลาสตอนอัปเดต) + รอยตัดกระดาษ (คงที่)
    const gT = $('#layer-territories');
    REGION_IDS.forEach(rid => {
      const p = this.el('path', { class: 'territory', 'data-r': rid, d: TERRITORY_PATHS[rid], 'stroke-width': 2, 'stroke-opacity': 0.75 });
      p.addEventListener('click', clickNode(rid));
      gT.appendChild(p);
      this.els.terr[rid] = p;
    });
    const cuts = this.el('g', { 'pointer-events': 'none' });
    REGION_IDS.forEach(rid => {
      cuts.appendChild(this.el('path', { d: TERRITORY_PATHS[rid], fill: 'none', stroke: PAPER.shadow, 'stroke-opacity': 0.28, 'stroke-width': 1.4, transform: 'translate(1.2 1.6)' }));
      cuts.appendChild(this.el('path', { d: TERRITORY_PATHS[rid], fill: 'none', stroke: PAPER.cut, 'stroke-opacity': 0.7, 'stroke-width': 1.1, transform: 'translate(-.8 -.8)' }));
    });
    gT.appendChild(cuts);
    // routes
    const gR = $('#layer-routes');
    ROUTES.forEach(rt => { const p = this.el('path', { class: 'route route-land', d: rt.d }); gR.appendChild(p); this.els.route[rt.key] = p; });
    // nodes: กลุ่มละโหนด ผูก event ครั้งเดียว
    const gN = $('#layer-nodes');
    REGION_IDS.forEach(rid => {
      const st = REGION[rid];
      const g = this.el('g', { class: `city node node-${st.type}`, 'data-r': rid, transform: `translate(${st.x} ${st.y})`, tabindex: 0, role: 'button' });
      g.addEventListener('click', clickNode(rid));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); UI.onRegion(rid); } });
      g.addEventListener('mouseenter', () => {
        if (!UI.mode || !UI.validTargets()[rid]) return;
        UI._preview = drawMarchArrow(REGION[UI.mode.from], REGION[rid], UI.mode.type === 'attack', 'preview');
      });
      g.addEventListener('mouseleave', () => { if (UI._preview) { UI._preview.remove(); UI._preview = null; } });
      gN.appendChild(g);
      this.els.node[rid] = g;
    });
    this.applyMode();
  },
  update() {
    if (!this.els || !this.els.node[REGION_IDS[0]] || !this.els.node[REGION_IDS[0]].isConnected) return;
    this.updateTerritories();
    this.updateRoutes();
    this.updateNodes();
    this.updateHeroes();
  },
  updateTerritories() {
    REGION_IDS.forEach(rid => {
      const owner = R(rid).owner, fog = view(rid).level === 0;
      const key = `${owner}|${fog}`;
      if (this.cache.terr[rid] === key) return;
      this.cache.terr[rid] = key;
      const tf = TERRITORY_FILL[owner] || { color: fcolor(owner), op: 0.38 };
      const p = this.els.terr[rid];
      p.setAttribute('fill', fog ? mixHex(tf.color, '#5E574C', 0.45) : tf.color);
      p.setAttribute('fill-opacity', tf.op);
      p.setAttribute('stroke', fedge(owner));
      if (owner === 'neutral_lord') p.setAttribute('stroke-dasharray', '7 6'); else p.removeAttribute('stroke-dasharray');
      p.classList.toggle('fog', fog);
    });
  },
  updateRoutes() {
    const hl = UI.routeHighlights();
    const gR = $('#layer-routes');
    ROUTES.forEach(rt => {
      const kind = hl[rt.key] || '';
      if (this.cache.route[rt.key] === kind) return;
      this.cache.route[rt.key] = kind;
      const p = this.els.route[rt.key];
      p.setAttribute('class', `route route-land${kind ? ' hl-' + kind : ''}`);
      if (kind) gR.appendChild(p); // เส้นที่ไฮไลต์ย้ายขึ้นบนสุด (ย้าย node ไม่ได้สร้างใหม่)
    });
  },
  updateNodes() {
    const targets = UI.validTargets();
    if (UI.form) targets[UI.form.to] = { kind: UI.form.type, betrayal: UI.form.type === 'attack' && isAllied(G.player, R(UI.form.to).owner) };
    REGION_IDS.forEach(rid => {
      const g = this.els.node[rid];
      const html = cityNodeSVG(rid, targets[rid], UI.sel === rid);
      if (this.cache.node[rid] !== html) {
        this.cache.node[rid] = html;
        g.innerHTML = html; // แทนเฉพาะโหนดที่เปลี่ยน
        const v = view(rid);
        g.setAttribute('aria-label', `${REGION[rid].name} ${factionName(R(rid).owner)} ทหาร ${v.troopsText}`);
      }
      g.classList.toggle('cue', !!(UI.cueActive && !UI.sel && R(rid).owner === G.player));
      g.classList.toggle('is-target', !!targets[rid]);
    });
  },
  // ตัวหมาก Hero: ของเราเห็นเสมอ · ของคนอื่นเห็นเมื่อข่าวชัดและไม่ได้ซ่อนในค่ายซุ่ม
  visibleHeroes() {
    const p = G.player;
    return heroList(h => h.status !== 'slain' && (h.faction === p || (h.status === 'active' && getIntelLevel(p, h.location) === 2)));
  },
  updateHeroes() {
    const layer = $('#layer-heroes');
    const list = this.visibleHeroes();
    const slot = {};
    const alive = new Set();
    list.forEach(h => {
      alive.add(h.id);
      const i = slot[h.location] = (slot[h.location] || 0) + 1;
      const st = REGION[h.location];
      const x = st.x - 34 - (i - 1) * 20, y = st.y - 16;
      let g = this.els.hero[h.id];
      if (!g) {
        g = this.el('g', { class: 'hero-token', 'data-h': h.id, role: 'button', tabindex: 0 });
        g.style.transform = `translate(${x}px, ${y}px)`;
        g.addEventListener('click', e => { e.stopPropagation(); if (MapView.moved) return; const hh = G.heroes[h.id]; if (hh && hh.faction === G.player) UI.openCommand('heroes', hh.id); else UI.onRegion(hh.location); });
        layer.appendChild(g);
        this.els.hero[h.id] = g;
      }
      const key = `${h.status}|${h.faction}|${JSON.stringify(h.colors)}|${JSON.stringify(h.gear)}|${h.isLeader}`;
      if (this.cache.hero[h.id] !== key) {
        this.cache.hero[h.id] = key;
        g.innerHTML = `<title>${h.nameTh}${h.status === 'injured' ? ` (พักฟื้น ${h.recoverTurns} ฤดู)` : ''}</title>
          <ellipse class="pop-shadow" cx="0" cy="2" rx="12" ry="4"/>
          <g class="popup"><circle class="ht-disc" cy="-12" r="13" fill="${fcolor(h.faction)}" stroke="${PAPER.cut}" stroke-width="2"/>
            ${HeroArt.render(h, { attrs: 'x="-15" y="-38" width="30" height="39"' })}
            ${h.isLeader ? `<g transform="translate(5 -40) scale(.42)" fill="${THEME.map.crown}"><path d="${ICON_PATHS.crown}"/></g>` : ''}</g>`;
      }
      g.classList.toggle('mine', h.faction === G.player);
      g.style.transform = `translate(${x}px, ${y}px)`; // CSS transition = เดินทัพลื่น ๆ
    });
    Object.keys(this.els.hero).forEach(id => {
      if (alive.has(id)) return;
      this.els.hero[id].remove();
      delete this.els.hero[id]; delete this.cache.hero[id];
    });
  },
  // ---------- 2.5D Paper Pop-up ↔ 2D Flat
  applyMode() {
    const area = document.querySelector('.map-area');
    if (area) area.classList.toggle('tilt', this.mode === '25d');
    const b = document.getElementById('z-tilt');
    if (b) { b.textContent = this.mode === '25d' ? '2D' : '2.5D'; b.setAttribute('aria-label', this.mode === '25d' ? 'สลับเป็นแผนที่แบนราบ 2D' : 'สลับเป็นแผนที่ 2.5D'); }
  },
  toggleMode() {
    this.mode = this.mode === '25d' ? 'flat' : '25d';
    try { localStorage.setItem('dusk-map-mode', this.mode); } catch (e) { /* ไม่มี storage */ }
    this.applyMode();
  },
};
