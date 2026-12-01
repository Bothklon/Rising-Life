// คัตซีนโรงละครกระดาษ (Paper Theater) — ชั้นแสดงผลล้วน ไม่แก้สถานะเกม
// ใช้ SVG + CSS animation เท่านั้น · เงาเป็นชิ้น SVG โปร่งแสงเยื้องขวาล่าง (ไม่มี filter) · สี/ตราดึงจากชุดสีที่แผนที่ใช้
//
//   Cutscene.run([{ id: 'throne', data: { owner } }, ...]) → Promise ที่จบเมื่อเล่นครบคิว (หรือถูกข้าม/ปิดอยู่)
//   Cutscene.snap() ก่อนคำสั่ง แล้ว Cutscene.diff(snap) หลังคำสั่ง → รายการฉากที่เกิดขึ้น เรียงตามลำดับเหตุการณ์
//
// ฉาก: intro · throne · victory · defeat · assassination · betrayal · eliminated · heroFall (v2)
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
  // ธงตระกูล (ฐานเสาที่ 0,0)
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
  // โล่ตระกูล (กึ่งกลาง 0,0) — ใช้ร่วมกับฉากล่มสลาย (แตกเป็นชิ้น)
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
        ${shade('M0 170 L60 120 L120 150 L190 100 L260 145 L330 110 L400 150 V250 H0 Z', 3, 4, .18)}
        <path d="M0 170 L60 120 L120 150 L190 100 L260 145 L330 110 L400 150 V250 H0 Z" fill="#C2AA7C" stroke="${P.cut}" stroke-width="1.6"/>
        ${shade('M0 205 L80 170 L150 195 L240 160 L320 190 L400 175 V250 H0 Z', 3, 4, .2)}
        <path d="M0 205 L80 170 L150 195 L240 160 L320 190 L400 175 V250 H0 Z" fill="#A98F62" stroke="${P.cut}" stroke-width="1.6"/>
      </g>
      <path d="M0 238 H400 V300 H0 Z" fill="${P.wood}"/>
      <path d="M0 238 H400" stroke="${P.cut}" stroke-width="2"/>
      <path d="M0 256 H400 M0 276 H400" stroke="${P.woodDark}" stroke-width="1.4" opacity=".7"/>
      <path class="cs-light" d="M160 0 H240 L330 250 H70 Z" fill="#FFF3C4" opacity=".13"/>
      <g class="cs-props">${inner}</g>
      <rect class="cs-dim" width="400" height="300" fill="#0E0A08"/>
      ${o.front || ''}
      ${curtain('l')}${curtain('r')}
      ${shade(valance, 0, 5, .3)}<path d="${valance}" fill="${P.red}" stroke="${P.gold}" stroke-width="2.4"/>
      <path d="M0 0 H14 V300 H0 Z M386 0 H400 V300 H386 Z" fill="${P.woodDark}"/><path d="M14 0 V300 M386 0 V300" stroke="${P.gold}" stroke-width="2"/>
      <rect class="cs-flash" x="5" y="5" width="390" height="290" fill="none" stroke="#E05252" stroke-width="10"/>
    </svg>`;
  }

  // ---------------------------------------------------------------- ฉากทั้ง 7
  const SCENES = {
    // 1) เปิดเกม: ม่านเปิด → จอกล้ม → มงกุฎร่วง → ธง 5 ตระกูลขึ้น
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
    // 2) ยึดนครหลวงอัสดง: ปราสาทพับตั้งขึ้น 3 ชั้น → ธงผู้ยึดปักลงกลาง → เริ่มนับ 4 ฤดู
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
        title: mine ? 'คุณยึดนครหลวงอัสดงได้!' : `${nameOf(owner)} ยึดนครหลวงอัสดง`,
        sub: `นับถอยหลัง ${META.throneWinSeasons} ฤดู — ครองไว้ครบเพื่อขึ้นครองราชย์`, tone: mine ? 'good' : 'bad',
      };
    },
    // 3) ชัยชนะ: ม่านเปิด → โล่ตระกูลผู้เล่น → พร็อพตามวิธีชนะ → กระดาษโปรย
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
        title: 'ชัยชนะ!', sub: { throne: 'ขึ้นครองราชบัลลังก์แห่งอัสดง', conquest: `ครองเมือง ${META.conquestCityGoal} จาก ${CITY_IDS.length} พิชิตแผ่นดินอัสดง`, score: 'สภาขุนนางยกให้คุณทรงอำนาจที่สุด' }[reason] || '', tone: 'good',
      };
    },
    // 4) พ่ายแพ้: ธงผู้เล่นเอนล้ม → เศษกระดาษปลิว → ไฟเวทีหรี่
    defeat({ reason, winner }) {
      const p = G.player;
      const scraps = Array.from({ length: 12 }, (_, i) => {
        const s = 3 + (i % 3) * 1.5, col = i % 2 ? colorOf(p) : P.parch;
        return `<g transform="translate(${180 + (i % 4) * 14} ${150 + (i % 3) * 18})"><path class="cs-scrap" d="M0 ${-s} L${s} ${s * 0.4} L${-s * 0.6} ${s} Z" fill="${col}" stroke="${P.cut}" stroke-width=".6" style="--dx:${(i % 2 ? 1 : -1) * (60 + i * 11)}px;--dy:${-40 + (i % 5) * 30}px;animation-delay:${(1.3 + (i % 6) * 0.07).toFixed(2)}s"/></g>`;
      }).join('');
      const why = reason === 'eliminated' ? 'ตระกูลของคุณล่มสลาย'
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
    // 6) ทรยศ: สัญญาที่มีตราสองตระกูลฉีกแยกกลางจอ + ขอบเวทีวาบแดง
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
    // 7) ตระกูลล่มสลาย: ตราร้าว แตกเป็นชิ้น แล้วร่วงหายลงขอบล่าง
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
        title: `${nameOf(faction)} ล่มสลาย`, sub: 'ธงของพวกเขาถูกถอนจากแผ่นดินอัสดง', tone: 'bad',
      };
    },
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
      el.className = `cutscene cs-${item.id}${still ? ' cs-static' : ''}${sc.dim ? ' cs-dimming' : ''}${sc.dark ? ' cs-dark' : ''}${sc.flash ? ' cs-flashing' : ''}`;
      el.style.setProperty('--cs-dur', `${still ? 1.8 : sc.dur}s`);
      el.querySelector('.cs-wrap').innerHTML = `${sc.svg}
        <div class="cs-cap ${sc.tone || ''}"><b>${sc.title}</b>${sc.sub ? `<span>${sc.sub}</span>` : ''}</div>`;
      // เสียงประกอบฉาก (ชนะ/แพ้เล่นจาก UI.gameOver เพื่อให้ดังแม้ปิดคัตซีน)
      const sfx = { intro: 'war', throne: 'capture', assassination: 'covert', betrayal: 'covert', eliminated: 'war', heroFall: 'permadeath' }[item.id];
      if (typeof Sfx !== 'undefined') { Sfx.duck(true); if (sfx) Sfx.play(sfx); } // หรี่เพลงพื้นหลังระหว่างฉาก
      const prevFocus = document.activeElement;
      el.querySelector('.cs-skip').focus({ preventScroll: true });
      const token = {};
      token.finish = () => {
        if (cur !== token) return;
        clearTimeout(token.timer);
        cur = null;
        el.classList.add('hidden');
        el.style.display = 'none'; // ซ่อนทันที ไม่ค้างเป็นชั้นโปร่งใสทับแผนที่
        if (typeof Sfx !== 'undefined' && !queue.length) Sfx.duck(false); // คืนเพลงเมื่อหมดคิว
        el.querySelector('.cs-wrap').innerHTML = '';
        if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus({ preventScroll: true });
        resolve();
      };
      cur = token;
      token.timer = setTimeout(token.finish, (still ? 1.8 : sc.dur) * 1000);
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
    get playing() { return !!cur; },
    enabled, setEnabled(on) { store.set(KEY_ON, on ? '1' : '0'); },
    introSeen: () => store.get(KEY_INTRO) === '1',
    markIntroSeen: () => store.set(KEY_INTRO, '1'),
    SCENES,
  };
})();
