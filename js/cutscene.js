// คัตซีนโรงละครกระดาษ (Paper Theater) — ชั้นแสดงผลล้วน ไม่แก้สถานะเกม
// ใช้ SVG + CSS animation เท่านั้น · เงาเป็นชิ้น SVG โปร่งแสงเยื้องขวาล่าง (ไม่มี filter) · สี/ตราดึงจากชุดสีที่แผนที่ใช้
//
//   Cutscene.run([{ id: 'throne', data: { owner } }, ...]) → Promise ที่จบเมื่อเล่นครบคิว (หรือถูกข้าม/ปิดอยู่)
//   Cutscene.snap() ก่อนคำสั่ง แล้ว Cutscene.diff(snap) หลังคำสั่ง → รายการฉากที่เกิดขึ้น เรียงตามลำดับเหตุการณ์
//
// ฉาก: intro · throne · victory · defeat · assassination · betrayal · eliminated · heroFall (v2) · clash (v2.1)
//
// คัตซีนปะทะ (v2.1): Cutscene.shouldPlayClash(report, playerId) · Cutscene.playClash(report) · Cutscene.playClashes(list)
//   report = BattleReport จาก engine (Cmd.attack().clash / takeTurnClashes()) · โหมดเก็บใน localStorage 'dusk-clash-mode'
//   4 จังหวะ: ประจันหน้า (0–0.45s) → เผยแผน + ตอกตรา (0.45–1.05s) → ปะทะ (1.05–1.55s) → ผลลัพธ์ (1.55–2.2s) + ไคลแมกซ์ 0.8s
'use strict';

const Cutscene = (() => {
  const KEY_ON = 'dusk-cutscenes', KEY_INTRO = 'dusk-intro-seen';
  const P = {
    cut: '#F6ECD3', shadow: '#1B1410', ink: '#2E241B', parch: '#E8D8B5', parchDark: '#CBB489',
    gold: '#D4A017', goldDark: '#9E7410', goldLight: '#F7DE8A', red: '#8E2A22', redDark: '#5E1A15', wood: '#6E5235', woodDark: '#4E3A26',
  };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ไม่มี storage */ } },
  };
  const reduced = () => document.body.classList.contains('calm') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const enabled = () => store.get(KEY_ON) !== '0';
  const inTutorial = () => (typeof Tutorial !== 'undefined' && Tutorial.active) || (typeof G !== 'undefined' && !!G && (!!G.tutorial || !!G.lesson));

  // ---------------------------------------------------------------- สีและตรา
  const colorOf = id => (THEME.fill[id] ? fcolor(id) : ((DATA.factions.find(f => f.id === id) || {}).color || '#847B6E'));
  const edgeOf = id => (THEME.edge[id] ? fedge(id) : mixHex(colorOf(id), '#000000', 0.45));
  const nameOf = id => (FACTION[id] ? FACTION[id].nameTh : '');
  const glyph = (id, cx, cy, size, fill = P.parch) => {
    const ic = ICON_PATHS[FACTION_ICON[id]] || ICON_PATHS.banner;
    return `<g transform="translate(${cx - size / 2} ${cy - size / 2}) scale(${(size / 24).toFixed(3)})" fill="${fill}"><path fill-rule="evenodd" d="${ic}"/></g>`;
  };
  const iconAt = (name, cx, cy, size, fill) => `<g transform="translate(${cx - size / 2} ${cy - size / 2}) scale(${(size / 24).toFixed(3)})" fill="${fill}"><path fill-rule="evenodd" d="${ICON_PATHS[name]}"/></g>`;

  // ชิ้นกระดาษ: เงาเยื้องขวาล่าง + ตัวชิ้นขอบตัดสีครีม
  const shade = (d, dx = 3, dy = 4, op = 0.22) => `<path d="${d}" fill="${P.shadow}" opacity="${op}" transform="translate(${dx} ${dy})"/>`;
  const piece = (d, fill, o = {}) => `${o.noShadow ? '' : shade(d, o.dx, o.dy)}<path d="${d}" fill="${fill}" stroke="${o.cut || P.cut}" stroke-width="${o.sw || 2}" stroke-linejoin="round"${o.extra || ''}/>`;
  // หน่วงเวลาแอนิเมชันของชิ้นหนึ่ง (วินาที)
  const at = (s, dur) => ` style="animation-delay:${s}s${dur ? `;animation-duration:${dur}s` : ''}"`;

  // ---------------------------------------------------------------- พร็อพ
  // ธงเผ่า (ฐานเสาที่ 0,0)
  const banner = (id, h = 92) => {
    const c = colorOf(id), e = edgeOf(id), top = -h + 2;
    const flag = `M1.5 ${top} H36 L27 ${top + 17} L36 ${top + 34} H1.5 Z`;
    return `${piece(`M-2 ${-h} H2 V0 H-2 Z`, P.wood, { sw: 1.4 })}
      ${piece(flag, c)}<path d="M18 ${top} H36 L27 ${top + 17} L36 ${top + 34} H18 Z" fill="${e}" opacity=".35"/>
      ${glyph(id, 16, top + 17, 18)}
      <circle cx="0" cy="${-h - 3}" r="4" fill="${P.gold}" stroke="${P.cut}" stroke-width="1.4"/>`;
  };
  // มงกุฎกระดาษ (กึ่งกลางฐาน 0,0)
  const crown = (s = 1) => {
    const d = 'M-30 0 L-30 -26 L-16 -12 L0 -34 L16 -12 L30 -26 L30 0 Z';
    return `<g transform="scale(${s})">${piece(d, P.gold, { sw: 2.2 })}
      <path d="M0 -34 L16 -12 L30 -26 L30 0 L0 0 Z" fill="${P.goldDark}" opacity=".45"/>
      <path d="M-30 -7 H30 V0 H-30 Z" fill="${P.goldDark}"/>
      <path d="M-4 -19 L0 -24 L4 -19 L0 -14 Z" fill="#B3322A" stroke="${P.cut}" stroke-width="1"/>
      <path d="M-20 -14 L-17 -18 L-14 -14 L-17 -10 Z M14 -14 L17 -18 L20 -14 L17 -10 Z" fill="#2A629A" stroke="${P.cut}" stroke-width="1"/></g>`;
  };
  // จอกสุรา (ฐาน 0,0)
  const goblet = () => `${piece('M-12 0 L-8 -6 H8 L12 0 Z', P.goldDark, { sw: 1.4 })}
    ${piece('M-2.5 -22 H2.5 V-6 H-2.5 Z', P.gold, { sw: 1.2, noShadow: true })}
    ${piece('M-17 -48 H17 L13 -29 Q0 -18 -13 -29 Z', P.gold)}
    <path d="M0 -48 H17 L13 -29 Q6 -23 0 -21 Z" fill="${P.goldDark}" opacity=".4"/>
    <path d="M-15 -46 H15 L14 -42 H-14 Z" fill="#6E1914"/>`;
  // ดาบกระดาษ (ด้ามที่ 0,0 ใบชี้ขึ้น)
  const sword = () => `${piece('M-3.5 -8 V-70 L0 -80 L3.5 -70 V-8 Z', '#D9D4C7', { sw: 1.6 })}
    <path d="M0 -80 L3.5 -70 V-8 H0 Z" fill="#9C978C" opacity=".6"/>
    ${piece('M-15 -10 H15 V-4 H-15 Z', P.gold, { sw: 1.4 })}
    ${piece('M-2.5 -4 H2.5 V12 H-2.5 Z', P.wood, { sw: 1.2, noShadow: true })}
    <path d="M0 11 L4 16 L0 21 L-4 16 Z" fill="${P.gold}" stroke="${P.cut}" stroke-width="1"/>`;
  // ตราประทับขุนนาง (ครั่ง) กึ่งกลาง 0,0
  const seal = (id, r = 34) => {
    const pts = Array.from({ length: 18 }, (_, i) => { const a = i * Math.PI / 9, rr = i % 2 ? r : r * 0.9; return `${(rr * Math.cos(a)).toFixed(1)} ${(rr * Math.sin(a)).toFixed(1)}`; });
    return `${piece('M-14 20 L-24 62 L-14 55 L-6 64 L-2 24 Z M14 20 L24 62 L14 55 L6 64 L2 24 Z', colorOf(id), { sw: 1.4 })}
      ${piece(`M${pts.join(' L')} Z`, '#8E1F1A')}
      <circle r="${r * 0.66}" fill="none" stroke="#5E1A15" stroke-width="2.4"/>
      ${iconAt('crown', 0, 0, r * 0.95, '#C8574D')}`;
  };
  // โล่เผ่า (กึ่งกลาง 0,0) — ใช้ร่วมกับฉากล่มสลาย (แตกเป็นชิ้น)
  const SHIELD = 'M-40 -48 H40 V0 L0 50 L-40 0 Z';
  const SHARDS = [
    'M-40 -48 L-2 -48 L4 -6 L-40 -14 Z',
    'M-2 -48 L40 -48 L40 -20 L4 -6 Z',
    'M4 -6 L40 -20 L40 0 L16 30 Z',
    'M4 -6 L16 30 L0 50 L-14 32.5 Z',
    'M-40 -14 L4 -6 L-14 32.5 L-40 0 Z',
  ];
  // หุ่นผู้บัญชาการของผู้เล่น (SVG 5 เลเยอร์จาก heroArt.js) ฐานเท้าที่ (x, y) สูง h
  const playerHero = () => {
    if (typeof G === 'undefined' || !G || typeof HeroArt === 'undefined') return null;
    return leaderOf(G.player) || heroesOf(G.player).filter(h => h.status !== 'slain')[0] || heroesOf(G.player)[0] || null;
  };
  const heroFig = (h, x, y, hh, o = {}) => {
    if (!h) return '';
    const w = hh * (200 / 260);
    const gear = h.status === 'slain' && h.lastGear ? h.lastGear : h.gear;
    const fig = HeroArt.renderParts({ bodyType: FACTION[h.faction].bodyType, colors: h.colors, gear, status: o.status || null },
      { attrs: `x="${(x - w / 2).toFixed(1)}" y="${(y - hh).toFixed(1)}" width="${w.toFixed(1)}" height="${hh}"`, label: h.nameTh });
    return o.cls ? `<g class="${o.cls}"${o.delay != null ? at(o.delay) : ''}>${fig}</g>` : fig;
  };
  const shield = id => `${piece(SHIELD, colorOf(id), { sw: 2.4 })}
    <path d="M0 -48 H40 V0 L0 50 Z" fill="${edgeOf(id)}" opacity=".3"/>${glyph(id, 0, -4, 46)}`;

  // ---------------------------------------------------------------- เวทีกระดาษ
  const HILLS = `${shade('M0 170 L60 120 L120 150 L190 100 L260 145 L330 110 L400 150 V250 H0 Z', 3, 4, .18)}
        <path d="M0 170 L60 120 L120 150 L190 100 L260 145 L330 110 L400 150 V250 H0 Z" fill="#C2AA7C" stroke="${P.cut}" stroke-width="1.6"/>
        ${shade('M0 205 L80 170 L150 195 L240 160 L320 190 L400 175 V250 H0 Z', 3, 4, .2)}
        <path d="M0 205 L80 170 L150 195 L240 160 L320 190 L400 175 V250 H0 Z" fill="#A98F62" stroke="${P.cut}" stroke-width="1.6"/>`;
  // ฉากหลังเนินซ้อนชั้น · พื้นไม้ · แสงสปอต · ม่าน (เปิดเองหรือเปิดค้าง) · ซุ้มเวทีขอบหยัก
  function stage(inner, o = {}) {
    const pleats = side => Array.from({ length: 6 }, (_, i) => {
      const x = side === 'l' ? i * 34 : 200 + i * 34;
      return `<path d="M${x} 0 H${x + 34} V300 H${x} Z" fill="${i % 2 ? P.red : '#7A231C'}"/><path d="M${x + 26} 0 H${x + 34} V300 H${x + 26} Z" fill="${P.redDark}" opacity=".55"/>`;
    }).join('');
    const curtain = side => `<g class="cs-curtain cs-curtain-${side}${o.curtains === 'open' ? ' cs-opening' : ' cs-open'}">
      ${pleats(side)}<path d="${side === 'l' ? 'M200 0 V300' : 'M200 0 V300'}" stroke="${P.cut}" stroke-width="3"/>
      <path d="${side === 'l' ? 'M0 292 Q50 300 100 292 T200 292 V300 H0Z' : 'M200 292 Q250 300 300 292 T400 292 V300 H200Z'}" fill="${P.redDark}"/></g>`;
    let valance = 'M0 0 H400 V20';
    for (let x = 400; x > 0; x -= 40) valance += ` Q${x - 20} 40 ${x - 40} 20`;
    valance += ' Z';
    return `<svg class="cs-stage" viewBox="0 0 400 300" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <rect width="400" height="300" fill="#2A211A"/>
      <g class="cs-backdrop">
        <rect x="0" y="0" width="400" height="250" fill="${o.sky || '#D8C49C'}"/>
        <circle cx="${o.moonX || 318}" cy="62" r="22" fill="${P.cut}" opacity=".85"/>
        ${o.backdrop != null ? o.backdrop : HILLS}
      </g>
      <path d="M0 238 H400 V300 H0 Z" fill="${P.wood}"/>
      <path d="M0 238 H400" stroke="${P.cut}" stroke-width="2"/>
      <path d="M0 256 H400 M0 276 H400" stroke="${P.woodDark}" stroke-width="1.4" opacity=".7"/>
      <path class="cs-light" d="M160 0 H240 L330 250 H70 Z" fill="#FFF3C4" opacity=".13"/>
      <g class="cs-props">${inner}</g>
      <rect class="cs-dim" width="400" height="300" fill="#0E0A08"/>
      ${o.front || ''}
      ${o.curtains === 'none' ? '' : curtain('l') + curtain('r')}
      ${shade(valance, 0, 5, .3)}<path d="${valance}" fill="${P.red}" stroke="${P.gold}" stroke-width="2.4"/>
      <path d="M0 0 H14 V300 H0 Z M386 0 H400 V300 H386 Z" fill="${P.woodDark}"/><path d="M14 0 V300 M386 0 V300" stroke="${P.gold}" stroke-width="2"/>
      <rect class="cs-flash" x="5" y="5" width="390" height="290" fill="none" stroke="#E05252" stroke-width="10"/>
    </svg>`;
  }

  // ---------------------------------------------------------------- ฉากทั้ง 7
  const SCENES = {
    // 1) เปิดเกม: ม่านเปิด → จอกล้ม → มงกุฎร่วง → ธง 5 เผ่าขึ้น
    intro() {
      const ids = MAIN_IDS;
      const hero = playerHero();
      const xs = [62, 128, 272, 338, 200];
      const flags = ids.map((id, i) => `<g transform="translate(${xs[i] - 18} ${i === 4 ? 232 : 246}) scale(${i === 4 ? 0.9 : 1})"><g class="cs-rise"${at(2.1 + i * 0.16)}>${banner(id)}</g></g>`).join('');
      const drops = [0, 1, 2].map(i => `<path class="cs-spill" d="M0 -3 L3 0 L0 3 L-3 0 Z" fill="#8E1F1A" transform="translate(${150 + i * 9} ${236})"${at(1.35 + i * 0.08)}/>`).join('');
      return {
        dur: 4.5, curtains: 'open',
        svg: stage(`${flags}
          <g transform="translate(126 238)"><g class="cs-topple"${at(0.75)}>${goblet()}</g></g>${drops}
          <g transform="translate(200 236)"><ellipse class="cs-pool" rx="34" ry="5" fill="${P.shadow}" opacity=".3"${at(1.55)}/>
            <g class="cs-drop"${at(1.1)}>${crown(1.25)}</g></g>
          ${hero ? `<g transform="translate(0 0)"><g class="cs-rise"${at(2.95)}>${heroFig(hero, 236, 262, 96)}</g></g>` : ''}`, { curtains: 'open' }),
        title: 'กษัตริย์โซลารัสที่ 4 สิ้นพระชนม์', sub: hero ? `บัลลังก์ว่างลง · ${hero.nameTh}แห่ง${nameOf(hero.faction)}ก้าวออกมาชิงบัลลังก์` : 'บัลลังก์ว่างลง · ห้าเผ่าชักธงรบ',
      };
    },
    // 2) ยึดดัสก์คราวน์: ปราสาทพับตั้งขึ้น 3 ชั้น → ธงผู้ยึดปักลงกลาง → เริ่มนับ 4 ฤดู
    throne({ owner }) {
      const wall = typeof R === 'function' ? Math.max(1, R(THRONE_ID).wall) : 2;
      const parts = castleParts(wall, true);
      const c = colorOf(owner), e = edgeOf(owner);
      const tier = (list, fill, delay) => `<g class="cs-popup"${at(delay)}>${list.map(d => piece(d, fill, { cut: P.goldLight, sw: 2.2 })).join('')}</g>`;
      const pips = [0, 1, 2, 3].map(i => `<g transform="translate(${62 + i * 26} 66)"><path class="cs-pip" d="M0 -9 L9 0 L0 9 L-9 0 Z" fill="${i === 0 ? c : P.parchDark}" stroke="${P.cut}" stroke-width="1.6"${at(2.5 + i * 0.12)}/></g>`).join('');
      const mine = owner === G.player;
      return {
        dur: 4, curtains: 'static',
        svg: stage(`<g transform="translate(200 218) scale(1.8)">
            ${shade([...parts.back, ...parts.mid, ...parts.front].join(' '), 2, 2.5)}
            ${tier(parts.back, mixHex(c, e, 0.4), 0.15)}${tier(parts.mid, mixHex(c, e, 0.18), 0.55)}${tier(parts.front, c, 0.95)}
            <g class="cs-fade-in"${at(1.35)}>${glyph(owner, parts.icon[0], parts.icon[1], parts.icon[2] + 2)}</g>
          </g>
          <g transform="translate(200 ${218 - 46 * 1.8})"><g class="cs-plant"${at(1.6)}>${banner(owner, 70)}</g></g>${pips}`),
        title: mine ? 'คุณยึดดัสก์คราวน์ได้!' : `${nameOf(owner)} ยึดดัสก์คราวน์`,
        sub: `นับถอยหลัง ${META.throneWinSeasons} ฤดู — ครองไว้ครบเพื่อขึ้นครองราชย์`, tone: mine ? 'good' : 'bad',
      };
    },
    // 3) ชัยชนะ: ม่านเปิด → โล่เผ่าผู้เล่น → พร็อพตามวิธีชนะ → กระดาษโปรย
    victory({ reason }) {
      const p = G.player, c = colorOf(p);
      const prop = reason === 'throne' ? `<g class="cs-drop"${at(1.4)}>${crown(1.5)}</g>`
        : reason === 'conquest' ? `<g transform="translate(0 -4)"><g class="cs-cross-l"${at(1.3)}>${sword()}</g><g class="cs-cross-r"${at(1.3)}>${sword()}</g></g>`
          : `<g transform="translate(0 -46)"><g class="cs-stamp"${at(1.35)}>${seal(p)}</g></g>`;
      const confetti = Array.from({ length: 16 }, (_, i) => {
        const x = 40 + ((i * 53) % 320), col = i % 3 ? c : P.gold, s = 3 + (i % 3);
        return `<g transform="translate(${x} -10)"><path class="cs-confetti" d="M0 ${-s} L${s * 0.7} 0 L0 ${s} L${-s * 0.7} 0 Z" fill="${col}" stroke="${P.cut}" stroke-width=".6"${at(1.6 + (i % 8) * 0.14, 2.2 + (i % 4) * 0.3)} /></g>`;
      }).join('');
      return {
        dur: 4.2, curtains: 'open',
        svg: stage(`<g transform="translate(200 122) scale(1.1)"><g class="cs-rise"${at(0.7)}>${shield(p)}</g></g>
          <g transform="translate(200 236)">${prop}</g>
          <g class="cs-rise"${at(1.0)}>${heroFig(playerHero(), 92, 258, 128)}</g>`, { curtains: 'open', front: `<g pointer-events="none">${confetti}</g>` }),
        title: 'ชัยชนะ!', sub: { throne: 'ขึ้นครองราชบัลลังก์แห่งดัสก์แลนด์', conquest: `ครองเมือง ${META.conquestCityGoal} จาก ${CITY_IDS.length} พิชิตแผ่นดินดัสก์แลนด์`, score: 'สภาขุนนางยกให้คุณทรงอำนาจที่สุด' }[reason] || '', tone: 'good',
      };
    },
    // 4) พ่ายแพ้: ธงผู้เล่นเอนล้ม → เศษกระดาษปลิว → ไฟเวทีหรี่
    defeat({ reason, winner }) {
      const p = G.player;
      const scraps = Array.from({ length: 12 }, (_, i) => {
        const s = 3 + (i % 3) * 1.5, col = i % 2 ? colorOf(p) : P.parch;
        return `<g transform="translate(${180 + (i % 4) * 14} ${150 + (i % 3) * 18})"><path class="cs-scrap" d="M0 ${-s} L${s} ${s * 0.4} L${-s * 0.6} ${s} Z" fill="${col}" stroke="${P.cut}" stroke-width=".6" style="--dx:${(i % 2 ? 1 : -1) * (60 + i * 11)}px;--dy:${-40 + (i % 5) * 30}px;animation-delay:${(1.3 + (i % 6) * 0.07).toFixed(2)}s"/></g>`;
      }).join('');
      const why = reason === 'eliminated' ? 'เผ่าของคุณล่มสลาย'
        : winner ? `${reason === 'throne' ? `${nameOf(winner)} ขึ้นครองบัลลังก์` : reason === 'conquest' ? `${nameOf(winner)} พิชิตทั้งแผ่นดิน` : `สภาขุนนางเลือก${nameOf(winner)}`}` : '';
      return {
        dur: 4, curtains: 'static', dim: true,
        svg: stage(`<g transform="translate(200 240) scale(1.7)"><g class="cs-fall"${at(0.6)}>${banner(p)}</g></g>${scraps}
          <g transform="rotate(-10 112 256)"><g class="cs-fade-in"${at(1.0)}>${heroFig(playerHero(), 112, 262, 104, { status: 'injured' })}</g></g>`),
        title: 'พ่ายแพ้', sub: why, tone: 'bad',
      };
    },
    // 5) ลอบสังหาร: เงามีดผ่านเปลวเทียน ไฟดับวูบ
    assassination({ faction, name, role }) {
      const who = role ? `${ADV.council.roles[role].name}ของ${nameOf(faction)}` : `${name} แห่ง${nameOf(faction)}`;
      return {
        dur: 2.4, curtains: 'static', dark: true,
        svg: stage(`<g transform="translate(200 238)">
            ${piece('M-34 0 L-26 -8 H26 L34 0 Z', P.goldDark, { sw: 1.6 })}
            ${piece('M-11 -8 V-78 H11 V-8 Z', '#EFE6D2')}<path d="M0 -78 H11 V-8 H0 Z" fill="#CFC6B4"/>
            <path d="M-11 -78 Q-6 -70 -8 -62 Q-4 -66 -3 -78 Z" fill="#EFE6D2"/>
            <circle class="cs-glow" cy="-104" r="34" fill="#FFD27A" opacity=".22"${at(0.95)}/>
            <g transform="translate(0 -84)"><g class="cs-flame"${at(0.95)}>
              <path d="M0 -40 L10 -14 L6 0 H-6 L-10 -14 Z" fill="#E39A4B" stroke="${P.cut}" stroke-width="1.4"/>
              <path d="M0 -26 L5 -10 L3 0 H-3 L-5 -10 Z" fill="#FFE29A"/></g></g>
            <g transform="translate(0 -96)"><path class="cs-smoke" d="M0 0 L5 -10 L-3 -20 L4 -32 L-2 -42" fill="none" stroke="#B8A994" stroke-width="3" stroke-linejoin="miter"${at(1.05)}/></g>
          </g>
          <g transform="translate(-140 132)"><g class="cs-slash"${at(0.55)}>
            <path d="M0 -6 H120 L156 0 L120 6 H0 Z M-34 -4 H0 V4 H-34 Z M-6 -18 H4 V18 H-6 Z" fill="${P.shadow}" opacity=".92"/></g></g>
          <g transform="translate(74 72)"><g class="cs-fade-in"${at(1.2)}>${piece('M-20 -22 H20 V2 L0 24 L-20 2 Z', colorOf(faction), { sw: 1.6 })}${glyph(faction, 0, -3, 22)}</g></g>`, { sky: '#4A3B2E' }),
        title: 'ลอบสังหารสำเร็จ', sub: `${who} สิ้นชีพ`, tone: 'bad',
      };
    },
    // 6) ทรยศ: สัญญาที่มีตราสองเผ่าฉีกแยกกลางจอ + ขอบเวทีวาบแดง
    betrayal({ traitor, victim }) {
      const zig = 'L6 -42 L-4 -26 L5 -10 L-5 6 L4 22 L-3 38 L0 56';
      const left = `M-96 -56 H0 ${zig} H-96 Z`, right = `M96 -56 H0 ${zig} H96 Z`;
      const lines = side => [-30, -16, -2, 12].map(y => `<path d="M${side * 84} ${y} H${side * 16}" stroke="${P.ink}" stroke-width="2" opacity=".35"/>`).join('');
      const waxSeal = (id, x) => `<g transform="translate(${x} 34)">${piece('M0 -14 L12 -7 L14 6 L4 14 L-10 12 L-14 0 L-8 -12 Z', colorOf(id), { sw: 1.4, noShadow: true })}${glyph(id, 0, 0, 16)}</g>`;
      return {
        dur: 2.4, curtains: 'static',
        svg: stage(`<g transform="translate(200 132)">
            <g class="cs-tear-l"${at(0.85)}>${piece(left, P.parch)}${lines(-1)}${waxSeal(traitor, -54)}</g>
            <g class="cs-tear-r"${at(0.85)}>${piece(right, P.parch)}${lines(1)}${waxSeal(victim, 54)}</g>
            <text y="-34" text-anchor="middle" class="cs-svg-t">สัญญาพันธมิตร</text>
          </g>`),
        title: 'การทรยศ!', sub: `${nameOf(traitor)} หักหลังพันธมิตร ${nameOf(victim)}`, tone: 'bad', flash: true,
      };
    },
    // 8) ผู้บัญชาการสิ้นชีพ (v2): หุ่นเอนล้มบนเวที ชิ้นถ้วยรางวัลหลุดปลิวไปหาผู้สังหาร · ไฟเวทีหรี่
    heroFall({ hero }) {
      const h = G.heroes[hero];
      const mine = h.faction === G.player;
      const killer = h.killedBy && FACTION[h.killedBy] ? h.killedBy : null;
      return {
        dur: 3.4, curtains: 'static', dim: true,
        svg: stage(`<g transform="translate(200 250)"><g class="cs-fall"${at(0.7)}>${heroFig({ ...h, status: 'active', gear: h.lastGear || h.gear }, 0, 6, 150)}</g></g>
          ${killer ? `<g transform="translate(330 120)"><g class="cs-fade-in"${at(1.5)}>${piece('M-20 -22 H20 V2 L0 24 L-20 2 Z', colorOf(killer), { sw: 1.6 })}${glyph(killer, 0, -3, 22)}</g></g>` : ''}
          <g transform="translate(70 120)"><g class="cs-fade-in"${at(0.4)}>${piece('M-20 -22 H20 V2 L0 24 L-20 2 Z', colorOf(h.faction), { sw: 1.6 })}${glyph(h.faction, 0, -3, 22)}</g></g>`, { sky: '#5A4A3A' }),
        title: `${h.nameTh} สิ้นชีพ`, sub: `${h.slainCause || ''}${killer ? ` · ${nameOf(killer)}ยึดชิ้นส่วนชุดไปเป็นถ้วยรางวัล` : ''}${mine && !h.succeededBy ? (G.ironman ? ' · โหมด Ironman: ไม่มีผู้สืบทอด' : ' · แต่งตั้งผู้สืบทอดได้ที่หอบัญชาการ') : ''}`,
        tone: mine ? 'bad' : 'good',
      };
    },
    // 7) เผ่าล่มสลาย: ตราร้าว แตกเป็นชิ้น แล้วร่วงหายลงขอบล่าง
    eliminated({ faction }) {
      const c = colorOf(faction), e = edgeOf(faction);
      const shards = SHARDS.map((d, i) => `<g class="cs-shard" style="--r:${[-38, 24, 52, -20, -60][i]}deg;--sx:${[-40, 34, 50, 6, -46][i]}px;animation-delay:${(1.15 + i * 0.07).toFixed(2)}s">
        ${piece(d, i % 2 ? mixHex(c, e, 0.2) : c, { sw: 1.8 })}</g>`).join('');
      return {
        dur: 2.5, curtains: 'static',
        svg: stage(`<g transform="translate(200 128) scale(1.35)">${shards}
            <g class="cs-glyph-out"${at(1.1)}>${glyph(faction, 0, -4, 44)}</g>
            <path class="cs-crack" d="M-2 -48 L4 -6 L-40 -14 M4 -6 L40 -20 M4 -6 L16 30 M4 -6 L-14 32" fill="none" stroke="${P.cut}" stroke-width="2.4" pathLength="100"${at(0.45)}/>
          </g>`),
        title: `${nameOf(faction)} ล่มสลาย`, sub: 'ธงของพวกเขาถูกถอนจากแผ่นดินดัสก์แลนด์', tone: 'bad',
      };
    },
  };


  // ================================================================ คัตซีนปะทะ (v2.1)
  const KEY_CLASH = 'dusk-clash-mode', CLASH_MODES = ['major', 'heroes', 'off'];
  const clashMode = () => { const m = store.get(KEY_CLASH); return CLASH_MODES.includes(m) ? m : 'major'; };
  // จังหวะ (วินาที): 1 ประจันหน้า · 2 เผยแผน/ตอกตรา · 3 ปะทะ · 4 ผลลัพธ์ · ไคลแมกซ์ (+0.8s เมื่อเกิดจริง) · ค้างภาพท้ายให้อ่านทัน
  const CT = { b2: 0.45, stamp: 0.62, b3: 1.05, hit: 1.15, b4: 1.55, climax: 2.2, base: 2.2, climaxDur: 0.8, hold: 0.45, still: 1.2 };
  const sideSlain = sd => (sd.heroOutcomes || []).some(o => o.status === 'slain');
  function clashFlags(r) {
    return {
      slain: sideSlain(r.attacker) || sideSlain(r.defender),
      seat: !!(r.isThrone || r.isCapital),
      duel: r.attacker.heroIds.length > 0 && r.defender.heroIds.length > 0,
      ambush: r.ambushTriggered === true,
    };
  }
  // ตัดสินว่าจะเล่นไหม: เคารพสวิตช์คัตซีนหลัก/บทเรียน · ไม่เล่นศึกที่ AI รบกันเอง
  function shouldPlayClash(r, playerId) {
    if (!r || !r.attacker || !r.defender) return false;
    if (!enabled() || inTutorial()) return false;
    const mode = clashMode();
    if (mode === 'off') return false;
    if (r.attacker.factionId !== playerId && r.defender.factionId !== playerId) return false;
    if (mode === 'heroes') return r.attacker.heroIds.length > 0 || r.defender.heroIds.length > 0;
    const f = clashFlags(r);
    return f.duel || f.seat || f.ambush || f.slain;
  }
  // ตา AI: คัดสูงสุด max ศึก ตามความสำคัญ Hero ตายถาวร > เมืองหลวง/นครหลวง > Hero ชน Hero > ติดกับดัก แล้วเล่นตามลำดับเวลา
  const clashRank = r => { const f = clashFlags(r); return f.slain ? 4 : f.seat ? 3 : f.duel ? 2 : f.ambush ? 1 : 0; };
  function pickSeasonClashes(list, playerId, max = 2) {
    return (list || []).map((r, i) => ({ r, i })).filter(x => shouldPlayClash(x.r, playerId))
      .sort((a, b) => clashRank(b.r) - clashRank(a.r) || a.i - b.i).slice(0, max)
      .sort((a, b) => a.i - b.i).map(x => x.r);
  }

  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const palOf = id => (FACTION[id] && FACTION[id].palette) || { primary: colorOf(id), secondary: edgeOf(id), trim: P.gold };
  const fname = id => (typeof factionName === 'function' ? factionName(id) : nameOf(id));
  const skinOf = id => {
    const bt = FACTION[id] ? FACTION[id].bodyType : 'standard';
    return (DATA.heroArt.bodyAnchors[bt] || DATA.heroArt.bodyAnchors.standard).skin;
  };
  // ป้ายกระดาษหัวตัดแบบธงหางนกนางแอ่น (กึ่งกลาง x,y)
  function plate(x, y, text, o = {}) {
    const fs = o.fs || 11, w = Math.round(String(text).replace(/[ัิ-ฺ็-๎]/g, '').length * fs * 0.6 + 20), h = fs + 10;
    const d = `M${x - w / 2} ${y - h / 2} H${x + w / 2} L${x + w / 2 - 6} ${y} L${x + w / 2} ${y + h / 2} H${x - w / 2} L${x - w / 2 + 6} ${y} Z`;
    return `${piece(d, o.fill || P.parch, { sw: 1.6, dx: 2, dy: 2.5 })}<text x="${x}" y="${(y + fs * 0.36).toFixed(1)}" text-anchor="middle" class="cl-t" style="font-size:${fs}px${o.color ? `;fill:${o.color}` : ''}">${esc(text)}</text>`;
  }
  // รอยพับกลางชิ้น (เงาครึ่งขวา + สันสว่าง) แบบเดียวกับหุ่น Hero
  const fold = (half, x, y1, y2) => `<path d="${half}" fill="#000" opacity=".09"/><path d="M${x} ${y1} V${y2}" stroke="#FFF" stroke-width="1.2" opacity=".16"/>`;

  // ---------- ฉากหลัง 4 แบบ (พับตั้งขึ้นในจังหวะ 1)
  function crenel(x0, x1, top) {
    let d = `M${x0} 238 V${top}`;
    for (let x = x0; x < x1; x += 16) d += ` V${top - 8} H${Math.min(x + 9, x1)} V${top} H${Math.min(x + 16, x1)}`;
    return `${d} V238 Z`;
  }
  function backdropOf(r) {
    const defPal = palOf(r.defender.factionId);
    const stone = '#B9A27A', stoneD = '#9C8660';
    const fl = (inner, delay = 0.05) => `<g class="cl-fold"${at(delay)}>${inner}</g>`;
    if (r.isThrone) {
      const col = (x, h, broken) => {
        const top = 238 - h, d = broken ? `M${x - 11} 238 V${top + 6} L${x - 4} ${top} L${x + 2} ${top + 8} L${x + 11} ${top + 2} V238 Z` : `M${x - 11} 238 V${top} H${x + 11} V238 Z`;
        return `${piece(d, stone, { sw: 1.6 })}${piece(`M${x - 15} ${top - (broken ? -4 : 8)} H${x + 15} V${top + (broken ? 12 : 0)} H${x - 15} Z`, stoneD, { sw: 1.4, noShadow: true })}
          <path d="M${x - 4} ${top + 14} V232 M${x + 4} ${top + 14} V232" stroke="${P.ink}" stroke-width="1.2" opacity=".25"/>${fold(`M${x} ${top} H${x + 11} V238 H${x} Z`, x, top, 238)}`;
      };
      const throne = `<g transform="translate(200 206)">
          ${piece('M-46 32 H46 V14 H-46 Z', stoneD, { sw: 1.6 })}
          ${piece('M-26 14 V-74 L-14 -92 L0 -80 L14 -92 L26 -74 V14 Z', P.redDark)}
          ${piece('M-34 14 V-16 H34 V14 Z', P.red)}${piece('M-38 -16 H38 V-24 H-38 Z', P.gold, { sw: 1.4, noShadow: true })}
          <path d="M-26 -74 L-14 -92 L0 -80 L14 -92 L26 -74" fill="none" stroke="${P.gold}" stroke-width="3"/>
          ${iconAt('crown', 0, -50, 22, P.goldLight)}${fold('M0 -80 L14 -92 L26 -74 V14 H0 Z', 0, -80, 14)}</g>`;
      return `${HILLS}${fl(`${col(52, 130, false)}${col(104, 92, true)}${col(296, 104, true)}${col(348, 136, false)}`)}${fl(throne, 0.15)}`;
    }
    if (r.nodeType === 'city' && r.wallBefore > 0) {
      const top = 238 - (46 + 20 * Math.min(3, r.wallBefore));
      const seg = (x0, x1) => `${piece(crenel(x0, x1, top), stone, { sw: 1.8 })}
        ${[top + 16, top + 34, top + 52, top + 70].filter(y => y < 236).map(y => `<path d="M${x0 + 2} ${y} H${x1 - 2}" stroke="${P.ink}" stroke-width="1" opacity=".22"/>`).join('')}
        ${fold(`M${(x0 + x1) / 2} ${top} H${x1} V238 H${(x0 + x1) / 2} Z`, (x0 + x1) / 2, top, 238)}`;
      const tower = x => `${piece(crenel(x - 20, x + 20, top - 30), stoneD, { sw: 1.8 })}${piece(`M${x - 6} ${top - 8} Q${x} ${top - 22} ${x + 6} ${top - 8} V${top + 6} H${x - 6} Z`, P.ink, { sw: 1.2, noShadow: true })}
        <g transform="translate(${x} ${top - 38})">${piece('M-1.5 0 V-22 H1.5 V0 Z', P.wood, { sw: 1, noShadow: true })}${piece('M1.5 -22 H20 L15 -16 L20 -10 H1.5 Z', defPal.primary, { sw: 1.2 })}</g>`;
      const debris = r.wallBroken ? Array.from({ length: 9 }, (_, i) => {
        const sz = 4 + (i % 3) * 2.5;
        return `<g transform="translate(${158 + i * 10} ${top + 6 + (i % 4) * 6})"><path class="cl-debris" d="M0 ${-sz} L${sz} 0 L${sz * 0.3} ${sz} L${-sz} ${sz * 0.4} Z" fill="${i % 2 ? stone : stoneD}" stroke="${P.cut}" stroke-width="1" style="--dx:${(i - 4) * 9}px;--dy:${238 - top - 6}px;animation-delay:${(CT.hit + 0.05 + (i % 5) * 0.03).toFixed(2)}s"/></g>`;
      }).join('') : '';
      const mid = r.wallBroken ? `<g class="cl-wall-fall"${at(CT.hit)}>${seg(140, 260)}</g>` : seg(140, 260);
      return `${HILLS}${fl(`${seg(20, 140)}${mid}${seg(260, 380)}${tower(36)}${tower(364)}`)}${debris}`;
    }
    if (r.nodeType === 'outpost') {
      const stakes = (x0, x1) => Array.from({ length: Math.floor((x1 - x0) / 12) }, (_, i) => {
        const x = x0 + i * 12, h = 54 + ((i * 7) % 3) * 8;
        return piece(`M${x} 238 V${238 - h + 10} L${x + 5} ${238 - h} L${x + 10} ${238 - h + 10} V238 Z`, i % 2 ? P.wood : '#7E6040', { sw: 1.3, noShadow: i % 2 === 1 });
      }).join('') + `<path d="M${x0} 214 H${x1}" stroke="${P.woodDark}" stroke-width="3"/>`;
      const pine = (x, h) => `${piece(`M${x} ${238 - h} L${x + h * 0.32} 232 H${x - h * 0.32} Z`, '#55704A', { sw: 1.6 })}${fold(`M${x} ${238 - h} L${x + h * 0.32} 232 H${x} Z`, x, 238 - h, 232)}`;
      const tent = `<g transform="translate(244 238)">${piece('M-34 0 L0 -58 L34 0 Z', defPal.primary)}${piece('M-6 0 L0 -18 L6 0 Z', P.ink, { noShadow: true, sw: 1.2 })}
        ${fold('M0 -58 L34 0 H0 Z', 0, -58, 0)}${piece('M-1.5 -58 V-74 H1.5 V-58 Z', P.wood, { sw: 1, noShadow: true })}${piece('M1.5 -74 H14 L10 -70 L14 -66 H1.5 Z', defPal.trim, { sw: 1 })}</g>`;
      const rock = (x, w) => piece(`M${x - w} 238 L${x - w * 0.7} ${238 - w * 0.7} L${x} ${238 - w} L${x + w * 0.8} ${238 - w * 0.6} L${x + w} 238 Z`, '#8D8270', { sw: 1.6 });
      return `${HILLS}${fl(`${pine(40, 92)}${pine(76, 70)}${rock(150, 22)}${stakes(18, 132)}${tent}${stakes(286, 386)}${pine(352, 84)}`)}`;
    }
    // field: เนินกระดาษซ้อนชั้น
    return `${HILLS}${fl(`${piece('M0 238 Q60 196 130 214 Q200 186 270 212 Q340 192 400 220 V238 Z', '#8E7A52', { sw: 1.6 })}
      ${fold('M200 190 Q235 186 270 212 Q340 192 400 220 V238 H200 Z', 200, 190, 238)}`)}`;
  }

  // ---------- ทหารกระดาษ (Garrison Standee) หันขวา ฐานเท้า 0,0 สูง ~110 · อาวุธตามแท็กเด่น
  function standee(fid, tag) {
    const pal = palOf(fid), skin = skinOf(fid), metal = '#9AA5AD';
    const arm = `<path d="M8 -80 Q20 -74 24 -58" fill="none" stroke="${P.cut}" stroke-width="9" stroke-linecap="round"/><path d="M8 -80 Q20 -74 24 -58" fill="none" stroke="${pal.primary}" stroke-width="5.5" stroke-linecap="round"/>`;
    const spear = `${piece('M22 -132 H26 V-4 H22 Z', P.wood, { sw: 1.2, noShadow: true })}${piece('M24 -148 L30 -132 H18 Z', metal, { sw: 1.2 })}`;
    const kite = `${piece('M18 -86 Q30 -92 42 -86 L40 -60 L30 -42 L20 -60 Z', pal.primary, { cut: pal.trim, sw: 2.2 })}${fold('M30 -89 Q36 -89 42 -86 L40 -60 L30 -42 Z', 30, -89, -42)}${iconAt(FACTION_ICON[fid] || 'banner', 30, -70, 12, pal.trim)}`;
    const tower = `${piece('M15 -94 H45 V-46 Q30 -34 15 -46 Z', pal.primary, { cut: pal.trim, sw: 2.2 })}${fold('M30 -94 H45 V-46 Q38 -40 30 -38 Z', 30, -94, -38)}${iconAt(FACTION_ICON[fid] || 'banner', 30, -70, 13, pal.trim)}`;
    const weapon = {
      infantry: () => spear + kite,
      heavy: () => spear + tower,
      raider: () => `${piece('M24 -56 Q50 -78 40 -114 Q47 -84 27 -52 Z', metal, { sw: 1.4 })}${piece('M18 -58 H32 V-52 H18 Z', pal.trim, { sw: 1, noShadow: true })}`,
      ranged: () => `<path d="M34 -104 Q56 -68 34 -30" fill="none" stroke="${P.cut}" stroke-width="7" stroke-linecap="round"/><path d="M34 -104 Q56 -68 34 -30" fill="none" stroke="${P.wood}" stroke-width="4" stroke-linecap="round"/>
        <path d="M34 -104 V-30" stroke="${P.cut}" stroke-width="1"/><path d="M14 -66 H54" stroke="${P.ink}" stroke-width="1.6"/>${piece('M54 -70 L62 -66 L54 -62 Z', metal, { sw: 1, noShadow: true })}`,
      gunpowder: () => `<g transform="translate(24 -58) rotate(62)">${piece('M-3 -74 H3 V0 H-3 Z', metal, { sw: 1.3 })}${piece('M-5.5 0 H5.5 L4 22 H-4 Z', P.wood, { sw: 1.3, noShadow: true })}${piece('M-4.5 -48 H4.5 V-44 H-4.5 Z', pal.trim, { sw: .8, noShadow: true })}</g>`,
      magic: () => `${piece('M22 -126 H26 V-4 H22 Z', P.wood, { sw: 1.2, noShadow: true })}<circle cx="24" cy="-134" r="13" fill="none" stroke="${pal.trim}" stroke-width="1.4" stroke-dasharray="3 3" opacity=".8"/>${piece('M24 -142 L31 -134 L24 -126 L17 -134 Z', pal.trim, { sw: 1.4 })}`,
    }[tag] || (() => spear + kite);
    return `${piece('M-14 -42 H-3 V0 H-14 Z M3 -42 H14 V0 H3 Z', pal.secondary, { sw: 1.6 })}
      ${piece('M-20 -86 H20 L24 -36 H-24 Z', pal.primary)}${fold('M0 -86 H20 L24 -36 H0 Z', 0, -86, -36)}
      ${piece('M-23 -52 H23 V-45 H-23 Z', pal.secondary, { sw: 1.2, noShadow: true })}<path d="M-20 -86 L0 -74 L20 -86" fill="none" stroke="${pal.trim}" stroke-width="2.4"/>
      ${piece('M-5 -86 H5 V-92 H-5 Z', skin, { sw: 1, noShadow: true })}<circle cx="0" cy="-98" r="12" fill="${skin}" stroke="${P.cut}" stroke-width="2"/>
      ${piece('M-13 -99 Q-13 -114 0 -114 Q13 -114 13 -99 Z', metal, { sw: 1.6, noShadow: true })}<circle cx="6" cy="-97" r="1.8" fill="${P.ink}"/>
      ${arm}${weapon()}<circle cx="24" cy="-58" r="4.5" fill="${skin}" stroke="${P.cut}" stroke-width="1.4"/>`;
  }

  // ---------- นักแสดงหนึ่งฝั่ง (ซ้าย = บุกหันขวา · ขวา = รับ กลับด้านหันซ้าย)
  const FEET = 248;
  function heroAt(h, x, hh, flip) {
    const fig = heroFig({ ...h, status: 'active', gear: h.status === 'slain' && h.lastGear ? h.lastGear : h.gear }, 0, FEET, hh);
    return `<g transform="translate(${x} 0) scale(${flip ? -1 : 1} 1)">${fig}</g>`;
  }
  // Hero ที่สิ้นชีพ: วาดเป็นสองซีกในกรอบตัด (ไม่ใช้ mask) แล้วฉีกแยกในไคลแมกซ์
  function tornHeroAt(h, x, hh, flip, delay) {
    const w = hh * (200 / 260), half = w / 2, top = FEET - hh - 20;
    const view = (x0) => `<svg x="${(x + x0).toFixed(1)}" y="${top}" width="${half.toFixed(1)}" height="${hh + 30}" viewBox="${(x + x0).toFixed(1)} ${top} ${half.toFixed(1)} ${hh + 30}" overflow="hidden">${heroAt(h, x, hh, flip)}</svg>`;
    // ขอบฉีกหยักสีครีมติดไปกับแต่ละซีก (โผล่เมื่อเริ่มฉีก)
    const zig = side => `<path class="cl-tear-line" d="M${Array.from({ length: 9 }, (_, i) => `${x + side * (i % 2 ? 2.5 : 0.5)} ${(top + 26 + i * ((hh - 10) / 8)).toFixed(1)}`).join(' L')}" fill="none" stroke="${P.cut}" stroke-width="2.6" stroke-linejoin="bevel"${at(delay)}/>`;
    return `<g class="cl-tear-l" style="transform-origin:${x}px ${FEET}px;animation-delay:${delay}s">${view(-half)}${zig(-1)}</g>
      <g class="cl-tear-r" style="transform-origin:${x}px ${FEET}px;animation-delay:${delay}s">${view(0)}${zig(1)}</g>`;
  }
  function sideCast(r, side) {
    const sd = r[side], flip = side === 'defender', dir = flip ? 1 : -1;
    const x = flip ? 290 : 110;
    const heroes = (sd.heroIds || []).map(id => (typeof G !== 'undefined' && G && G.heroes ? G.heroes[id] : null)).filter(Boolean);
    const slainIds = (sd.heroOutcomes || []).filter(o => o.status === 'slain').map(o => o.heroId);
    heroes.sort((a, b) => (slainIds.includes(b.id) ? 1 : 0) - (slainIds.includes(a.id) ? 1 : 0)); // ผู้สิ้นชีพเป็นตัวหลัก
    let body, tornId = null;
    if (heroes.length) {
      const [main, second] = heroes;
      const back = second ? heroAt(second, x + dir * 44, 126, flip) : '';
      if (slainIds.includes(main.id)) { tornId = main.id; body = back + tornHeroAt(main, x, 156, flip, CT.climax); } else body = back + heroAt(main, x, 156, flip);
    } else {
      const one = (dx, dy, k) => `<g transform="translate(${x + dx} ${FEET + dy}) scale(${flip ? -k : k} ${k})">${standee(sd.factionId, sd.dominantTag)}</g>`;
      body = one(dir * 64, -8, 0.7) + one(dir * 36, -4, 0.82) + one(0, 0, 1.04);
    }
    return { body, x, flip, tornId };
  }

  // ---------- เอฟเฟกต์กลางเวทีตามแท็กเด่นของฝ่ายบุก (จังหวะ 3)
  function impactFx(r) {
    const tag = r.attacker.dominantTag, trim = palOf(r.attacker.factionId).trim, d = CT.b3;
    if (tag === 'gunpowder') {
      const puffs = [[186, 170, 18], [212, 158, 22], [200, 186, 16], [228, 180, 14], [172, 154, 12]].map(([cx, cy, rr], i) =>
        `<circle class="cl-puff" cx="${cx}" cy="${cy}" r="${rr}" fill="#EFE3C8" stroke="${P.cut}" stroke-width="1.6"${at(d + 0.05 + i * 0.04)}/>`).join('');
      return `<path class="cl-flash" d="M158 168 L184 156 L178 172 L204 160 L198 178 L232 162 L214 186" fill="none" stroke="${P.goldLight}" stroke-width="4" stroke-linejoin="miter"${at(d + 0.08)}/>${puffs}`;
    }
    if (tag === 'magic') {
      return [20, 34, 50].map((rr, i) => `<circle class="cl-ring" cx="200" cy="168" r="${rr}" fill="none" stroke="${trim}" stroke-width="${4 - i}" stroke-dasharray="${6 + i * 3} 5"${at(d + i * 0.07)}/>`).join('')
        + [0, 1, 2].map(i => `<path class="cl-wave" d="M${150 + i * 10} ${200 - i * 18} Q200 ${150 - i * 22} ${250 - i * 10} ${200 - i * 18}" fill="none" stroke="${trim}" stroke-width="3" opacity=".8"${at(d + 0.12 + i * 0.06)}/>`).join('')
        + [0, 72, 144, 216, 288].map((a, i) => `<g transform="translate(200 168) rotate(${a})"><path class="cl-rune" d="M0 -58 L5 -50 L0 -42 L-5 -50 Z" fill="${trim}" stroke="${P.cut}" stroke-width="1"${at(d + 0.1 + i * 0.03)}/></g>`).join('');
    }
    if (tag === 'ranged') {
      return [[0, 0], [14, 16], [-10, 26], [24, -10]].map(([ox, oy], i) => `<g transform="translate(${190 + ox} ${158 + oy}) rotate(18)"><g class="cl-arrow"${at(d + i * 0.05)}>
        <path d="M-34 0 H10" stroke="${P.woodDark}" stroke-width="2.4"/>${piece('M10 -4 L20 0 L10 4 Z', '#9AA5AD', { sw: 1, noShadow: true })}<path d="M-34 0 L-40 -5 M-34 0 L-40 5" stroke="${palOf(r.attacker.factionId).primary}" stroke-width="2.4"/></g></g>`).join('');
    }
    // ประชิด: รอยฟันเฉียงไขว้ + ประกายเหล็ก
    const slash = (dd, i) => `<path class="cl-slash" d="${dd}" fill="none" stroke="${P.cut}" stroke-width="5" stroke-linecap="round" pathLength="100"${at(d + i * 0.08)}/>`;
    const sparks = Array.from({ length: 6 }, (_, i) => { const a = i * 60, rr = 22 + (i % 2) * 10; return `<g transform="translate(${(200 + rr * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(166 + rr * Math.sin(a * Math.PI / 180)).toFixed(1)})"><path class="cl-spark" d="M0 -5 L2 0 L0 5 L-2 0 Z" fill="${P.goldLight}" stroke="${P.cut}" stroke-width=".8"${at(d + 0.1 + i * 0.02)}/></g>`; }).join('');
    return slash('M168 126 Q200 160 232 206', 0) + slash('M234 128 Q204 164 170 204', 1) + sparks;
  }

  // ---------- ฉาก
  SCENES.clash = r => {
    const A = r.attacker, D = r.defender;
    const atkWon = r.winner === 'attacker';
    const left = sideCast(r, 'attacker'), right = sideCast(r, 'defender');
    const slainSides = ['attacker', 'defender'].filter(k => sideSlain(r[k]));
    const climax = slainSides.length > 0 || A.raisedDead > 0 || D.raisedDead > 0 || r.captured;
    const dur = CT.base + (climax ? CT.climaxDur : 0) + CT.hold;
    const winId = atkWon ? A.factionId : D.factionId;
    const pAtk = palOf(A.factionId), pDef = palOf(D.factionId), pWin = palOf(winId);
    // จังหวะ 1: ป้ายชื่อเผ่า + กำลังพลเริ่มต้น
    const names = `<g class="cl-pop"${at(0.18)}>${plate(110, 56, `${fname(A.factionId)} · ${A.troopsBefore} นาย`, { fill: pAtk.primary, color: '#FBF4E2' })}</g>
      <g class="cl-pop"${at(0.24)}>${plate(290, 56, `${fname(D.factionId)} · ${D.troopsBefore} นาย`, { fill: colorOf(D.factionId), color: '#FBF4E2' })}</g>`;
    // จังหวะ 2: แผนรบ 3×3 + ตราประทับจุดเปลี่ยน
    const plans = `<g class="cl-pop"${at(CT.b2)}>${plate(110, 80, A.tacticLabel, { fs: 12 })}</g><g class="cl-pop"${at(CT.b2 + 0.06)}>${plate(290, 80, D.stanceLabel, { fs: 12 })}</g>
      <g class="cl-pop"${at(CT.b2 + 0.03)}><circle cx="200" cy="80" r="11" fill="${P.ink}" stroke="${P.cut}" stroke-width="1.6"/><text x="200" y="84" text-anchor="middle" class="cl-t" style="font-size:10px;fill:${P.cut}">VS</text></g>`;
    let stamp = '';
    if (r.highlightLabel) {
      const w = Math.max(120, Math.round(r.highlightLabel.replace(/[ัิ-ฺ็-๎]/g, '').length * 9 + 34));
      const pts = Array.from({ length: 24 }, (_, i) => { const t = i / 24, side = Math.floor(t * 4), f = (t * 4) % 1, j = i % 2 ? 3 : 0;
        const [xx, yy] = side === 0 ? [-w / 2 + f * w, -20 - j] : side === 1 ? [w / 2 + j, -20 + f * 40] : side === 2 ? [w / 2 - f * w, 20 + j] : [-w / 2 - j, 20 - f * 40];
        return `${xx.toFixed(1)} ${yy.toFixed(1)}`; });
      stamp = `<g transform="translate(200 122) rotate(-6)"><g class="${slainSides.length ? 'cl-stamp-out' : ''}"${at(CT.climax)}><g class="cl-stamp"${at(CT.stamp)}>${piece(`M${pts.join(' L')} Z`, pWin.trim, { cut: P.cut, sw: 2.4 })}
        <rect x="${-w / 2 + 6}" y="-14" width="${w - 12}" height="28" fill="none" stroke="${P.ink}" stroke-width="1.4" opacity=".55"/>
        <text y="5" text-anchor="middle" class="cl-t" style="font-size:15px;fill:${P.ink}">${esc(r.highlightLabel)}</text></g></g></g>`;
    }
    // นักแสดง: สไลด์เข้า (1) → พุ่งชน (3) → ฝั่งแพ้เอนล้ม/ถอยกระเด็น (4)
    const cast = (c, won) => `<g class="cl-in ${c.flip ? 'cl-in-r' : 'cl-in-l'}"><g class="cl-rush" style="--dx:${c.flip ? -44 : 44}px;animation-delay:${CT.b3}s">
        <g class="${won ? 'cl-stand' : 'cl-lose'}" style="transform-origin:${c.x}px ${FEET}px;--rot:${c.flip ? 16 : -16}deg;--dx:${c.flip ? 26 : -26}px;animation-delay:${CT.b4}s">${c.body}</g></g></g>`;
    // จังหวะ 4: ยอดสูญเสียเด้งเหนือหัว
    const lossT = (x, n, delay) => `<g transform="translate(${x} 128)"><text class="cl-loss" text-anchor="middle"${at(delay)}>−${n}</text></g>`;
    // ไคลแมกซ์
    let climaxSvg = '', behind = '';
    if (climax) {
      const c = CT.climax;
      if (r.captured) behind = `<g transform="translate(196 238)"><g class="cs-plant"${at(c)}>${banner(winId, 104)}</g></g>`;
      slainSides.forEach((k, i) => {
        const sd = r[k], o = sd.heroOutcomes.find(x => x.status === 'slain'), fromX = k === 'attacker' ? 110 : 290, toX = k === 'attacker' ? 290 : 110;
        climaxSvg += `<g transform="translate(200 ${122 + i * 36}) rotate(-4)"><g class="cl-stamp"${at(c + 0.1 + i * 0.12)}>${piece('M-86 -16 H86 L80 0 L86 16 H-86 L-80 0 Z', '#8E1F1A', { sw: 2.2 })}
          <text y="5" text-anchor="middle" class="cl-t" style="font-size:14px;fill:#FBE9E4">สิ้นชีพกลางสมรภูมิ</text></g></g>`;
        if (o && o.trophyGearId && typeof HeroArt !== 'undefined' && GEAR[o.trophyGearId]) {
          const h = typeof G !== 'undefined' && G && G.heroes ? G.heroes[o.heroId] : null;
          const icon = HeroArt.renderParts({ bodyType: FACTION[sd.factionId] ? FACTION[sd.factionId].bodyType : 'standard', colors: h ? h.colors : palOf(sd.factionId), gear: { [GEAR[o.trophyGearId].slot]: o.trophyGearId } },
            { cls: 'gear-icon', attrs: `x="-24" y="-31" width="48" height="62"`, label: o.trophyGearName || '' });
          climaxSvg += `<g transform="translate(${fromX} 132)"><g class="cl-trophy" style="--tx:${toX - fromX}px;animation-delay:${(c + 0.25).toFixed(2)}s">${icon}</g></g>
            <g class="cl-pop"${at(c + 0.6)}>${plate(toX, 164, `+ ชิง${o.trophyGearName}`, { fill: P.goldLight, fs: 11 })}</g>`;
        }
      });
      [['attacker', 110], ['defender', 290]].forEach(([k, x]) => {
        const n = r[k].raisedDead;
        if (!(n > 0)) return;
        climaxSvg += Array.from({ length: 5 }, (_, i) => `<g transform="translate(${x - 40 + i * 20} 236)"><g class="cl-spirit"${at(c + i * 0.07)}>${piece('M0 0 Q-9 -4 -8 -18 Q-6 -32 0 -32 Q6 -32 8 -18 Q9 -4 0 0 Z', '#9BD4E4', { sw: 1.4, dx: 1.5, dy: 2 })}
          <circle cx="-3" cy="-20" r="1.6" fill="${P.ink}"/><circle cx="3" cy="-20" r="1.6" fill="${P.ink}"/></g></g>`).join('')
          + `<g class="cl-pop"${at(c + 0.35)}>${plate(x, 226, `+${n} ทหารราบ`, { fill: '#9BD4E4', fs: 12 })}</g>`;
      });
    }
    const cues = [[0, 'clashWhoosh']];
    if (r.highlightLabel) cues.push([CT.stamp, 'clashStamp']);
    cues.push([CT.hit, A.dominantTag === 'gunpowder' ? 'impactGunpowder' : A.dominantTag === 'magic' ? 'impactMagic' : 'impactMelee']);
    if (slainSides.length) cues.push([CT.climax, 'paperTear']);
    else if (r.captured) cues.push([CT.climax, 'capture']);
    const mine = winId === (typeof G !== 'undefined' && G ? G.player : null);
    return {
      dur, stillDur: CT.still, curtains: 'none', cues,
      svg: stage(`<g class="cl-shake"${at(CT.hit)}>
          ${behind}${left.body ? cast(left, atkWon) : ''}${right.body ? cast(right, !atkWon) : ''}
          <g class="cl-fx">${impactFx(r)}</g>
          ${lossT(50, A.losses, CT.b4 + 0.05)}${lossT(350, D.losses, CT.b4 + 0.12)}
        </g>${names}${plans}${stamp}${climaxSvg}`, { curtains: 'none', backdrop: backdropOf(r), sky: r.isThrone ? '#CDB48A' : '#D8C49C' }),
      title: `${mine ? 'ชนะศึก' : 'พ่ายศึก'}ที่${r.regionName}`,
      sub: `${fname(A.factionId)} เสีย ${A.losses} · ${fname(D.factionId)} เสีย ${D.losses}${r.captured ? ` · ${fname(A.factionId)}ยึด${r.regionName}` : ''}`,
      tone: mine ? 'good' : 'bad',
    };
  };

  // ---------------------------------------------------------------- เครื่องเล่น + คิว
  const queue = [];
  let cur = null; // { timer, finish }

  function overlay() {
    let el = document.getElementById('cutscene');
    if (!el) {
      document.body.insertAdjacentHTML('beforeend', `<div id="cutscene" class="cutscene hidden" role="dialog" aria-modal="true" aria-label="คัตซีน">
        <button class="btn cs-skip" type="button" aria-label="ข้ามฉากนี้">ข้าม ›</button><div class="cs-wrap"></div></div>`);
      el = document.getElementById('cutscene');
      el.addEventListener('click', () => skip());
      el.querySelector('.cs-skip').addEventListener('click', ev => { ev.stopPropagation(); skip(); });
      // Escape / Space ข้ามฉาก — ดักก่อนตัวจัดการ Escape ของหน้าต่างเกม
      window.addEventListener('keydown', ev => {
        if (!cur) return;
        if (ev.key === 'Escape' || ev.key === ' ' || ev.key === 'Spacebar' || ev.key === 'Enter') {
          ev.preventDefault(); ev.stopImmediatePropagation(); skip();
        }
      }, true);
    }
    return el;
  }

  function play(item) {
    return new Promise(resolve => {
      let sc;
      try { sc = SCENES[item.id](item.data || {}); } catch (e) { resolve(); return; } // ข้อมูลไม่ครบ = ข้ามฉาก ไม่ให้เกมค้าง
      const el = overlay(), still = reduced();
      el.style.display = '';
      const dur = still ? (sc.stillDur || 1.8) : sc.dur;
      el.className = `cutscene cs-${item.id}${still ? ' cs-static' : ''}${sc.dim ? ' cs-dimming' : ''}${sc.dark ? ' cs-dark' : ''}${sc.flash ? ' cs-flashing' : ''}`;
      el.style.setProperty('--cs-dur', `${dur}s`);
      el.querySelector('.cs-wrap').innerHTML = `${sc.svg}
        <div class="cs-cap ${sc.tone || ''}"><b>${sc.title}</b>${sc.sub ? `<span>${sc.sub}</span>` : ''}</div>`;
      // เสียงประกอบฉาก (ชนะ/แพ้เล่นจาก UI.gameOver เพื่อให้ดังแม้ปิดคัตซีน)
      const sfx = { intro: 'war', throne: 'capture', assassination: 'covert', betrayal: 'covert', eliminated: 'war', heroFall: 'permadeath' }[item.id];
      if (typeof Sfx !== 'undefined') { Sfx.duck(true); if (sfx) Sfx.play(sfx); } // หรี่เพลงพื้นหลังระหว่างฉาก
      // เสียงตามจังหวะ (คัตซีนปะทะ): โหมดนิ่งเล่นเฉพาะเสียงปะทะครั้งเดียว · ข้ามฉาก = ยกเลิกเสียงที่ยังไม่ถึงคิว
      const cueTimers = [];
      if (sc.cues && typeof Sfx !== 'undefined') {
        const list = still ? sc.cues.filter(c => /^impact/.test(c[1])).map(c => [0, c[1]]) : sc.cues;
        list.forEach(([t, name]) => cueTimers.push(setTimeout(() => { if (cur === token) Sfx.play(name); }, t * 1000)));
      }
      const prevFocus = document.activeElement;
      el.querySelector('.cs-skip').focus({ preventScroll: true });
      const token = {};
      token.finish = () => {
        if (cur !== token) return;
        clearTimeout(token.timer);
        cueTimers.forEach(clearTimeout);
        cur = null;
        el.classList.add('hidden');
        el.style.display = 'none'; // ซ่อนทันที ไม่ค้างเป็นชั้นโปร่งใสทับแผนที่
        if (typeof Sfx !== 'undefined' && !queue.length) Sfx.duck(false); // คืนเพลงเมื่อหมดคิว
        el.querySelector('.cs-wrap').innerHTML = '';
        if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus({ preventScroll: true });
        resolve();
      };
      cur = token;
      token.timer = setTimeout(token.finish, dur * 1000);
    });
  }

  function pump() {
    if (cur || !queue.length) return;
    const item = queue.shift();
    const ok = item.force || (enabled() && !inTutorial());
    (ok ? play(item) : Promise.resolve()).then(() => { item.resolve(); pump(); });
  }

  function skip() { if (cur) cur.finish(); }

  // เล่นรายการฉากต่อท้ายคิว — Promise จบเมื่อฉากสุดท้ายของชุดนี้จบ
  function run(list) {
    const items = (list || []).filter(s => SCENES[s.id]);
    if (!items.length) return Promise.resolve();
    const all = items.map(s => new Promise(res => queue.push({ ...s, resolve: res })));
    pump();
    return Promise.all(all).then(() => undefined);
  }

  // ---------------------------------------------------------------- อ่านเหตุการณ์จากสถานะเกม (ไม่แก้สถานะ)
  function snap() {
    if (typeof G === 'undefined' || !G) return null;
    return {
      throne: R(THRONE_ID).owner,
      alive: Object.fromEntries(MAIN_IDS.map(id => [id, F(id).alive])),
      lost: Object.fromEntries(MAIN_IDS.map(id => [id, F(id).leadersLost || 0])),
      leader: Object.fromEntries(MAIN_IDS.map(id => [id, F(id).leaderName])),
      council: Object.fromEntries(MAIN_IDS.map(id => [id, Object.fromEntries(COUNCIL_ROLES.map(r => [r, F(id).council ? F(id).council[r].status : null]))])),
      head: G.log[0] || null,
      slain: Object.values(G.heroes).filter(h => h.status === 'slain').map(h => h.id),
    };
  }

  function diff(s) {
    if (!s || !G) return [];
    const fresh = [];
    for (const e of G.log) { if (e === s.head) break; fresh.push(e); }
    fresh.reverse(); // เก่า → ใหม่
    const firstIdx = test => { const i = fresh.findIndex(e => test(e.text)); return i < 0 ? 1e6 : i; };
    const ev = [];
    // ทรยศ: แต่ละครั้งมีบันทึกเดียว ชื่อผู้ทรยศมาก่อนผู้ถูกหักหลัง
    fresh.forEach((e, i) => {
      if (!e.text.includes('การทรยศ!')) return;
      const ids = MAIN_IDS.filter(id => e.text.includes(factionName(id))).sort((a, b) => e.text.indexOf(factionName(a)) - e.text.indexOf(factionName(b)));
      if (ids.length >= 2) ev.push({ at: i, id: 'betrayal', data: { traitor: ids[0], victim: ids[1] } });
    });
    MAIN_IDS.forEach(id => {
      const f = F(id), fn = factionName(id);
      if ((f.leadersLost || 0) > s.lost[id]) {
        // v2: ประมุขตายในสนามรบก็นับ leadersLost — ใช้ฉากลอบสังหารเฉพาะเมื่อมีบันทึกการลอบสังหารจริง
        const i = firstIdx(t => t.includes('ถูกลอบสังหาร') && t.includes(s.leader[id]));
        if (i < 1e6) ev.push({ at: i, id: 'assassination', data: { faction: id, name: s.leader[id] } });
      }
      COUNCIL_ROLES.forEach(role => {
        if (!f.council || s.council[id][role] === 'vacant' || f.council[role].status !== 'vacant') return;
        const rn = ADV.council.roles[role].name;
        const i = firstIdx(t => t.includes(`${rn}ของ${fn}ถูกลอบสังหาร`));
        if (i < 1e6) ev.push({ at: i, id: 'assassination', data: { faction: id, role } });
      });
      if (s.alive[id] && !f.alive && id !== G.player) ev.push({ at: firstIdx(t => t.includes(`${fn} ล่มสลาย`)), id: 'eliminated', data: { faction: id } });
    });
    // ผู้บัญชาการที่เพิ่งตายถาวร: ของเรา หรือที่เราสังหาร (ประมุขที่ถูกลอบสังหารใช้ฉากลอบสังหารแทน)
    Object.values(G.heroes).filter(h => h.status === 'slain' && !(s.slain || []).includes(h.id) && (h.faction === G.player || h.killedBy === G.player))
      .filter(h => !ev.some(x => x.id === 'assassination' && x.data.faction === h.faction && x.data.name === h.nameTh))
      .forEach(h => ev.push({ at: firstIdx(t => t.includes(`${h.nameTh} แห่ง`) && t.includes('สิ้นชีพ')), id: 'heroFall', data: { hero: h.id } }));
    const owner = R(THRONE_ID).owner;
    if (owner !== s.throne && !isNeutral(owner)) {
      const elim = ev.filter(x => x.id === 'eliminated').map(x => x.at);
      ev.push({ at: elim.length ? Math.min(...elim) - 0.5 : 1e6 - 1, id: 'throne', data: { owner } });
    }
    return ev.sort((a, b) => a.at - b.at).map(({ id, data }) => ({ id, data }));
  }

  return {
    run, snap, diff, skip,
    // คัตซีนปะทะ (v2.1)
    clashMode, setClashMode(m) { if (CLASH_MODES.includes(m)) store.set(KEY_CLASH, m); }, CLASH_MODES,
    shouldPlayClash, pickSeasonClashes, clashRank,
    playClash: report => run([{ id: 'clash', data: report }]),
    playClashes: list => run((list || []).map(r => ({ id: 'clash', data: r }))),
    get playing() { return !!cur; },
    enabled, setEnabled(on) { store.set(KEY_ON, on ? '1' : '0'); },
    introSeen: () => store.get(KEY_INTRO) === '1',
    markIntroSeen: () => store.set(KEY_INTRO, '1'),
    SCENES,
  };
})();
