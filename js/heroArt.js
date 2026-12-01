// หุ่น Hero แบบกระดาษตัด: SVG ซ้อน 5 เลเยอร์ back → body → armor → head → hands (viewBox 0 0 200 260)
// สีทุกชิ้นผูกกับ CSS Variables --hero-primary / --hero-secondary / --hero-trim (+ --hero-skin / --hero-hair ตามโครงร่าง)
// ขอบกระดาษตัดสีครีม #F6ECD3 (สีเดียวกับขอบปราสาท/ภูเขาบนแผนที่) และเงาตกกระทบกำหนดใน css/hero.css
// v2.1: รอยพับกระดาษเวกเตอร์บนโล่ ผ้าคลุม/ธงหลัง และเกราะ (ดู CREASE) · ตำแหน่งชิ้นส่วนอ่านจาก DATA.heroArt.bodyAnchors
'use strict';

/* global DATA, GEAR, FACTION */
const HeroArt = (() => {
  const ART = DATA.heroArt;
  const HAIR = { standard: '#4A3020', bulky: '#2B2620', gaunt: '#9AA0A6', stout: '#A8521E', sleek: '#E2C67A' };
  let uid = 0;
  const T = (x, y, sx = 1, sy = sx) => `translate(${x} ${y}) scale(${sx} ${sy})`;
  const P = (d, cls, extra = '') => `<path d="${d}" class="${cls}"${extra}/>`;
  const C = (cx, cy, r, cls) => `<circle cx="${cx}" cy="${cy}" r="${r}" class="${cls}"/>`;
  const E = (cx, cy, rx, ry, cls) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" class="${cls}"/>`;
  const Rc = (x, y, w, h, rx, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${cls}"/>`;

  // ---------------------------------------------------------------- เลเยอร์ back (กรอบ: จุดกลางหลังช่วงไหล่ = 0,0 ห้อยลงด้านล่าง)
  const BACK = {
    cape: () => P('M-30 0 Q-46 70 -40 142 L40 142 Q46 70 30 0 Z', 'hp') + P('M-40 130 L40 130 L40 142 L-40 142 Z', 'ht'),
    cape_torn: () => P('M-30 0 Q-46 70 -40 128 L-30 142 L-20 126 L-8 144 L4 124 L16 140 L28 122 L40 136 Q46 70 30 0 Z', 'hs') + P('M-22 20 L-14 60 M10 30 L16 70', 'line'),
    bonecape: () => P('M-32 0 Q-48 60 -42 128 L42 128 Q48 60 32 0 Z', 'hl') + P('M-42 118 L-30 132 L-18 118 L-6 134 L6 118 L18 134 L30 118 L42 130 L42 118 Z', 'hc')
      + [-26, -8, 10, 28].map(x => Rc(x - 3, 14, 6, 22, 3, 'hb')).join(''),
    banner: (s = '') => Rc(-36, -112, 6, 170, 3, 'hw') + P('M-31 -106 L28 -106 L20 -82 L28 -58 L-31 -58 Z', 'hp') + C(-8, -82, 9, 'ht') + s,
    cog: () => BACK.banner(`<g transform="translate(-8 -82)">${P(gearPath(11, 8, 8), 'hs')}${C(0, 0, 3.5, 'ht')}</g>`),
    censer: () => Rc(-36, -96, 6, 150, 3, 'hw') + P('M-33 -96 Q-8 -104 12 -86', 'line-w') + P('M12 -86 L12 -66', 'line') + P('M2 -66 L22 -66 L18 -50 L6 -50 Z', 'ht')
      + P('M8 -72 Q4 -86 12 -96 Q20 -106 14 -116', 'smoke'),
    totem: () => Rc(-36, -110, 7, 168, 3, 'hw') + P('M-48 -112 Q-32 -132 -16 -112 L-20 -96 L-44 -96 Z', 'hb') + C(-38, -110, 3, 'hd ns') + C(-26, -110, 3, 'hd ns')
      + P('M-48 -92 L-16 -92 L-20 -84 L-44 -84 Z', 'hp') + P('M-46 -80 L-40 -62 M-26 -80 L-20 -62', 'line'),
    torch: () => Rc(-35, -92, 6, 150, 3, 'hw') + P('M-39 -92 L-23 -92 L-27 -84 L-35 -84 Z', 'hm') + P('M-32 -94 Q-46 -110 -34 -128 Q-30 -114 -24 -118 Q-18 -104 -32 -94 Z', 'ht')
      + P('M-32 -98 Q-38 -108 -32 -116 Q-28 -106 -32 -98 Z', 'hp ns'),
    lantern: () => Rc(-36, -104, 6, 162, 3, 'hw') + P('M-33 -104 L4 -104 L4 -96', 'line-w') + Rc(-6, -96, 20, 26, 4, 'hm') + Rc(-2, -92, 12, 18, 3, 'ht glow') + P('M-8 -70 L16 -70', 'line'),
    quiver: () => `<g transform="rotate(-24)">${Rc(-12, -46, 22, 86, 6, 'hl')}${[-6, 0, 6].map(x => P(`M${x} -46 L${x} -70`, 'line') + P(`M${x - 5} -76 L${x} -66 L${x + 5} -76 L${x} -84 Z`, 'ht')).join('')}${Rc(-14, -20, 26, 6, 2, 'ht')}</g>`,
    sigil: () => `<g transform="translate(0 -40)">${C(0, 0, 46, 'sigil')}${C(0, 0, 36, 'sigil thin')}${[0, 72, 144, 216, 288].map(a => `<g transform="rotate(${a})">${P('M0 -46 L5 -38 L0 -30 L-5 -38 Z', 'ht')}</g>`).join('')}</g>`,
    ribbon: () => P('M-24 4 Q-50 50 -30 90 Q-18 112 -38 140', 'ribbon-p') + P('M24 4 Q46 46 30 86 Q20 110 40 136', 'ribbon-t'),
  };
  function gearPath(R, r, teeth) {
    let d = '';
    for (let i = 0; i < teeth * 2; i++) {
      const a = (Math.PI * i) / teeth, rr = i % 2 ? r : R;
      const a2 = a + Math.PI / teeth;
      d += `${i ? 'L' : 'M'}${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)} L${(Math.cos(a2 - 0.12) * rr).toFixed(1)} ${(Math.sin(a2 - 0.12) * rr).toFixed(1)} `;
    }
    return d + 'Z';
  }

  // ---------------------------------------------------------------- เลเยอร์ armor (กรอบลำตัว: ไหล่ y=0 กว้าง ±34 · เอว y=75 กว้าง ±26)
  const pauldrons = cls => E(-33, 6, 13, 9, cls) + E(33, 6, 13, 9, cls);
  const ARMOR = {
    tunic: () => P('M-36 2 L36 2 L31 84 L-31 84 Z', 'hp') + Rc(-30, 60, 60, 8, 2, 'hl') + Rc(-4, 59, 8, 10, 2, 'ht') + P('M-12 2 L0 18 L12 2', 'trim') + C(0, 34, 7, 'ht'),
    plate: () => P('M-31 72 Q0 80 31 72 L33 92 Q0 100 -33 92 Z', 'hm') + Rc(-10, 26, 20, 66, 3, 'hp')
      + P('M-35 2 Q0 -6 35 2 L29 72 Q0 80 -29 72 Z', 'hm') + P('M-24 30 Q0 38 24 30 M-22 50 Q0 58 22 50', 'line') + Rc(-9, 30, 18, 46, 3, 'hp') + P('M0 36 L0 70 M-6 48 L6 48', 'trim') + pauldrons('hm') + P('M-44 8 Q-33 0 -22 8 M22 8 Q33 0 44 8', 'trim'),
    plate_torn: () => P('M-35 2 Q0 -6 35 2 L29 66 L22 76 L14 68 L4 80 L-6 68 L-16 78 L-29 66 Z', 'hm dull') + C(-14, 24, 4, 'hd') + C(12, 42, 5, 'hd') + C(-6, 58, 3, 'hd')
      + P('M-24 30 Q0 38 24 30', 'line') + E(-33, 6, 12, 8, 'hm dull') + E(33, 6, 11, 7, 'hs'),
    cuirass: () => P('M-36 2 L36 2 L32 86 L-32 86 Z', 'hp') + P('M-30 4 Q0 -2 30 4 L26 50 Q0 58 -26 50 Z', 'hm') + P('M0 6 L0 52', 'line') + [16, 28, 40].map(y => C(0, y, 2.5, 'ht')).join('')
      + Rc(-32, 62, 64, 7, 2, 'hl') + pauldrons('hp') + P('M-46 8 Q-33 0 -20 8 M20 8 Q33 0 46 8', 'trim'),
    robe: () => P('M-36 2 Q-44 70 -46 128 L46 128 Q44 70 36 2 Z', 'hp') + P('M-8 2 L-8 128 L8 128 L8 2 Z', 'ht') + P('M-36 2 Q0 26 36 2', 'trim') + Rc(-34, 58, 68, 8, 3, 'hs')
      + P('M-4 72 L0 64 L4 72 L0 80 Z', 'hp'),
    hide: () => P('M-36 2 L36 2 L32 66 L26 76 L18 68 L10 80 L0 70 L-10 80 L-18 68 L-26 76 L-32 66 Z', 'hl') + P('M-38 0 Q-30 14 -20 4 Q-10 16 0 4 Q10 16 20 4 Q30 14 38 0 Q0 -10 -38 0 Z', 'hc')
      + P('M-28 10 L26 56 M28 10 L-26 56', 'strap') + C(0, 33, 4, 'ht'),
    pauldron: () => ARMOR.hide() + `<g>${P('M-48 14 Q-48 -8 -30 -6 Q-16 -4 -18 14 Z', 'hm')}${P('M-44 -2 L-50 -16 L-38 -6 M-34 -6 L-36 -22 L-28 -6', 'spike')}</g>`
      + `<g>${P('M48 14 Q48 -8 30 -6 Q16 -4 18 14 Z', 'hm')}${P('M44 -2 L50 -16 L38 -6 M34 -6 L36 -22 L28 -6', 'spike')}</g>`,
    mantle: () => P('M-36 2 L36 2 L32 84 L-32 84 Z', 'hp') + P('M-42 0 Q0 30 42 0 L36 24 Q0 50 -36 24 Z', 'hl') + [-26, -13, 0, 13, 26].map((x, i) => P(`M${x} ${30 + (i % 2) * 6} L${x - 3} ${48 + (i % 2) * 6} L${x + 3} ${48 + (i % 2) * 6} Z`, i % 2 ? 'ht' : 'hb')).join('')
      + Rc(-30, 64, 60, 6, 2, 'hs'),
    ribcage: () => P('M-32 2 L32 2 L28 78 L-28 78 Z', 'hd') + Rc(-3, 4, 6, 70, 3, 'hb') + [12, 24, 36, 48].map(y => P(`M-3 ${y} Q-26 ${y - 2} -28 ${y + 10} M3 ${y} Q26 ${y - 2} 28 ${y + 10}`, 'rib')).join('')
      + E(-33, 6, 12, 8, 'hb') + E(33, 6, 12, 8, 'hb') + Rc(-28, 64, 56, 8, 2, 'hp'),
    chain: () => P('M-36 2 L36 2 L33 88 L-33 88 Z', 'hm') + Array.from({ length: 20 }, (_, i) => C(-24 + (i % 5) * 12, 12 + Math.floor(i / 5) * 16, 2.4, 'hd ns')).join('')
      + Rc(-34, 62, 68, 8, 2, 'hl') + Rc(-5, 61, 10, 10, 2, 'ht') + P('M-36 86 L36 86', 'trim') + Rc(-14, 70, 28, 22, 3, 'hp'),
    harness: () => P('M-32 2 L32 2 L28 74 L-28 74 Z', 'hk') + P('M-30 4 L28 66 M30 4 L-28 66', 'strap') + C(0, 35, 6, 'ht') + P('M-46 12 Q-44 -6 -26 -4 L-22 16 Z', 'hm') + Rc(-30, 64, 60, 9, 2, 'hl') + Rc(-6, 63, 12, 11, 2, 'ht'),
    leaf: () => P('M-36 2 L36 2 L32 86 L-32 86 Z', 'hs') + [0, 1, 2, 3].map(row => [-24, -8, 8, 24].map((x, i) => `<g transform="translate(${x + (row % 2) * 6} ${14 + row * 18}) rotate(${(i % 2 ? 1 : -1) * 18})">${P('M0 -10 Q8 0 0 10 Q-8 0 0 -10 Z', row % 2 ? 'hp' : 'ht')}</g>`).join('')).join(''),
  };

  // ---------------------------------------------------------------- เลเยอร์ head (กรอบศีรษะ: จุดกลาง 0,0 รัศมี ~22)
  const HELM = {
    circlet: () => Rc(-21, -13, 42, 6, 3, 'ht') + P('M0 -20 L5 -12 L0 -6 L-5 -12 Z', 'hp'),
    greathelm: () => Rc(-25, -28, 50, 50, 10, 'hm') + Rc(-18, -6, 36, 5, 2, 'hd') + P('M0 -28 L0 22 M-25 -14 L25 -14', 'trim') + C(-12, 8, 1.6, 'hd ns') + C(-6, 8, 1.6, 'hd ns') + C(6, 8, 1.6, 'hd ns') + C(12, 8, 1.6, 'hd ns'),
    hat: () => E(0, -16, 38, 8, 'hp') + P('M-18 -16 Q-18 -38 0 -38 Q18 -38 18 -16 Z', 'hp') + Rc(-18, -22, 36, 5, 2, 'ht') + P('M12 -30 Q34 -58 44 -40 Q30 -44 16 -28 Z', 'hs'),
    mitre: () => P('M-20 -8 L-16 -40 L0 -56 L16 -40 L20 -8 Z', 'hp') + P('M0 -54 L0 -10 M-12 -30 L12 -30', 'trim') + Rc(-21, -12, 42, 6, 2, 'ht'),
    cap_fur: () => P('M-22 -6 Q-22 -32 0 -32 Q22 -32 22 -6 Z', 'hl') + P('M-25 -8 Q-20 -2 -14 -8 Q-8 -2 -2 -8 Q4 -2 10 -8 Q16 -2 25 -8 L23 -14 L-23 -14 Z', 'hc'),
    jawhelm: () => P('M-24 -4 Q-24 -32 0 -32 Q24 -32 24 -4 Z', 'hm') + P('M-24 6 L24 6 L18 26 L-18 26 Z', 'hm') + [-12, -4, 4, 12].map(x => P(`M${x - 3} 6 L${x} 14 L${x + 3} 6 Z`, 'ht')).join('') + Rc(-24, -8, 48, 5, 2, 'hd'),
    horned: () => P('M-26 -2 Q-28 -30 0 -32 Q28 -30 26 -2 Q14 -10 0 -10 Q-14 -10 -26 -2 Z', 'hl') + P('M-20 -20 Q-46 -26 -40 -54 Q-34 -34 -14 -28 Z', 'hb') + P('M20 -20 Q46 -26 40 -54 Q34 -34 14 -28 Z', 'hb'),
    skullmask: () => P('M-21 -24 Q0 -36 21 -24 L20 10 Q12 22 0 22 Q-12 22 -20 10 Z', 'hb') + E(-8, -4, 5, 6, 'hd') + E(8, -4, 5, 6, 'hd') + P('M0 4 L-3 10 L3 10 Z', 'hd') + P('M-8 15 L8 15 M-4 13 L-4 18 M0 13 L0 18 M4 13 L4 18', 'line') + P('M-21 -18 L-30 -30 M21 -18 L30 -30', 'spike'),
    crested: () => P('M-23 -2 Q-23 -30 0 -30 Q23 -30 23 -2 L23 8 L14 8 L14 -2 L-14 -2 L-14 8 L-23 8 Z', 'hm') + P('M-6 -30 Q0 -52 24 -48 Q14 -40 18 -26 Q8 -34 6 -28 Z', 'hp') + Rc(-2, -10, 4, 22, 2, 'hm'),
    crown: () => P('M-22 -10 L-22 -30 L-14 -22 L-7 -36 L0 -24 L7 -36 L14 -22 L22 -30 L22 -10 Z', 'ht') + [-14, 0, 14].map(x => C(x, -15, 2.6, 'hp')).join(''),
    hood: () => P('M-28 18 Q-32 -34 0 -38 Q32 -34 28 18 Q14 10 0 10 Q-14 10 -28 18 Z', 'hp') + P('M-16 14 Q-18 -14 0 -18 Q18 -14 16 14 Z', 'hd') + C(-6, -2, 2.4, 'ht glow ns') + C(6, -2, 2.4, 'ht glow ns'),
    mask: () => P('M-28 20 Q-34 -30 0 -38 Q34 -30 28 20 L20 12 L12 24 L4 14 L-4 24 L-12 14 L-20 24 Z', 'hs') + P('M-16 -16 Q0 -24 16 -16 L14 14 Q0 22 -14 14 Z', 'hb') + P('M-11 -4 L-3 -2 M3 -2 L11 -4', 'slit'),
    cap_nasal: () => P('M-23 -4 Q-23 -32 0 -32 Q23 -32 23 -4 Z', 'hm') + Rc(-24, -8, 48, 6, 2, 'ht') + Rc(-2.5, -6, 5, 18, 2, 'hm'),
    goggles: () => P('M-22 -8 Q-22 -32 0 -32 Q22 -32 22 -8 Z', 'hl') + Rc(-23, -16, 46, 5, 2, 'hd') + C(-9, -16, 7, 'hm') + C(9, -16, 7, 'hm') + C(-9, -16, 4, 'ht glow') + C(9, -16, 4, 'ht glow'),
    mohawk: () => P('M-6 -20 L-14 -42 L-4 -30 L-2 -50 L4 -32 L12 -48 L10 -28 L20 -38 L8 -18 Z', 'ht') + P('M-20 -10 Q-22 -18 -14 -22 M20 -10 Q22 -18 14 -22', 'line'),
    hood_leaf: () => P('M-27 16 Q-30 -32 0 -36 Q30 -32 27 16 Q14 6 0 6 Q-14 6 -27 16 Z', 'hp') + P('M-18 10 Q-20 -14 0 -18 Q20 -14 18 10 Q10 -2 0 -2 Q-10 -2 -18 10 Z', 'hk')
      + [-20, 0, 20].map((x, i) => `<g transform="translate(${x} ${i === 1 ? -36 : -24}) rotate(${(i - 1) * 30})">${P('M0 -8 Q6 0 0 8 Q-6 0 0 -8 Z', 'ht')}</g>`).join(''),
  };

  // ---------------------------------------------------------------- เลเยอร์ hands: อาวุธ (กรอบมือขวา: ด้ามที่ 0,0 ชี้ขึ้น) · มือรอง (กรอบมือซ้าย)
  const blade = (len, w) => P(`M${-w / 2} -10 L${-w / 2} ${-len} L0 ${-len - 10} L${w / 2} ${-len} L${w / 2} -10 Z`, 'hm') + P(`M0 -14 L0 ${-len}`, 'line');
  const hilt = () => Rc(-14, -14, 28, 6, 3, 'ht') + Rc(-3, -8, 6, 18, 2, 'hl') + C(0, 13, 4, 'ht');
  const WEAPON = {
    sword: () => blade(72, 8) + hilt(),
    greatsword: () => blade(104, 12) + Rc(-20, -14, 40, 7, 3, 'ht') + Rc(-3.5, -8, 7, 26, 2, 'hl') + C(0, 21, 5, 'ht'),
    axe: () => Rc(-3, -74, 6, 96, 3, 'hw') + P('M3 -72 Q30 -76 30 -50 Q30 -30 3 -36 Z', 'hm') + P('M28 -70 Q34 -52 28 -34', 'trim'),
    cleaver: () => Rc(-3, -16, 6, 30, 2, 'hl') + P('M-6 -16 L-6 -96 L26 -104 L26 -24 Z', 'hm') + C(16, -88, 4, 'hd') + P('M24 -100 L24 -28', 'trim'),
    hammer: () => Rc(-3, -66, 6, 86, 3, 'hw') + Rc(-16, -82, 32, 20, 4, 'hm') + Rc(-16, -76, 32, 5, 1, 'ht'),
    maul: () => Rc(-3.5, -78, 7, 100, 3, 'hw') + Rc(-24, -104, 48, 32, 6, 'hm') + P('M-14 -96 L-6 -80 M0 -98 L0 -78 M8 -96 L14 -82', 'trim'),
    staff: () => Rc(-3, -104, 6, 128, 3, 'hw') + P('M0 -104 Q-14 -112 -10 -126 Q0 -118 10 -126 Q14 -112 0 -104 Z', 'hl') + C(0, -122, 8, 'ht glow') + P('M-4 -60 L4 -60 M-4 -40 L4 -40', 'trim'),
    bow: () => P('M10 -82 Q-26 -40 -26 0 Q-26 40 10 82', 'bow') + P('M10 -82 L10 82', 'string') + P('M-30 0 L40 0', 'line') + P('M40 -5 L50 0 L40 5 Z', 'hm') + P('M-30 -5 L-22 0 L-30 5', 'ht'),
    gun: () => `<g transform="rotate(-38)">${Rc(-4, -96, 8, 92, 2, 'hm')}${Rc(-7, -10, 14, 34, 5, 'hw')}${Rc(-6, -62, 12, 5, 2, 'ht')}${Rc(-6, -30, 12, 5, 2, 'ht')}</g>`,
    cannon: () => `<g transform="rotate(-48)">${Rc(-12, -96, 24, 96, 8, 'hm')}${Rc(-15, -96, 30, 10, 4, 'ht')}${Rc(-15, -40, 30, 8, 3, 'ht')}${Rc(-8, -4, 16, 26, 4, 'hw')}${C(0, -96, 7, 'hd ns')}</g>`,
    twin: () => blade(56, 7) + Rc(-11, -14, 22, 5, 2, 'ht') + Rc(-3, -9, 6, 16, 2, 'hl'),
    scythe: () => Rc(-3, -112, 6, 140, 3, 'hw') + P('M0 -110 Q46 -118 62 -86 Q38 -100 2 -94 Z', 'hm') + P('M58 -90 Q40 -108 6 -104', 'trim'),
  };
  const OFFHAND = {
    heater: () => P('M-22 -30 L22 -30 L22 0 Q22 22 0 34 Q-22 22 -22 0 Z', 'hp') + P('M-22 -30 L22 -30 L22 0 Q22 22 0 34 Q-22 22 -22 0 Z', 'rim') + P('M0 -24 L0 26 M-16 -6 L16 -6', 'trim-s'),
    kite: () => P('M-20 -36 Q0 -44 20 -36 L18 6 L0 48 L-18 6 Z', 'hp') + P('M-20 -36 Q0 -44 20 -36 L18 6 L0 48 L-18 6 Z', 'rim') + C(0, -6, 7, 'ht'),
    kite_broken: () => P('M-20 -36 Q0 -44 20 -36 L18 -2 L8 6 L12 18 L0 36 L-18 6 Z', 'hs') + P('M-20 -36 Q0 -44 20 -36 L18 -2', 'rim') + P('M2 -30 L-4 -10 L6 4', 'crack'),
    round: () => C(0, 0, 26, 'hm') + C(0, 0, 21, 'hp') + C(0, 0, 7, 'ht') + [0, 90, 180, 270].map(a => `<g transform="rotate(${a})">${C(0, -15, 2, 'ht ns')}</g>`).join(''),
    spike_round: () => C(0, 0, 26, 'hw') + P('M-26 0 L26 0 M0 -26 L0 26', 'line') + C(0, 0, 8, 'hm') + [0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a})">${P('M-4 -24 L0 -36 L4 -24 Z', 'hm')}</g>`).join(''),
    tower: () => Rc(-24, -46, 48, 86, 6, 'hp') + Rc(-24, -46, 48, 86, 6, 'rim') + P('M-24 -20 L24 -20 M-24 14 L24 14', 'trim-s') + [-16, 16].map(x => C(x, -34, 2.6, 'ht ns') + C(x, 28, 2.6, 'ht ns')).join(''),
    buckler: () => C(0, 0, 16, 'hs') + C(0, 0, 16, 'rim') + `<g>${P('M0 -10 Q7 0 0 10 Q-7 0 0 -10 Z', 'ht')}</g>`,
  };

  // ---------------------------------------------------------------- รอยพับกระดาษ (v2.1): เงาครึ่งซีกขวา + เส้นสันพับกลาง
  // เวกเตอร์ล้วน (ไม่มี mask/clipPath/bitmap) จึงไม่มี id ชนกันเมื่อวางหุ่นหลายตัวในฉากเดียว
  // ค่า = [ครึ่งขวาของชิ้นใหญ่, x ของสันพับ, y บน, y ล่าง] ในกรอบเดียวกับชิ้นนั้น
  const CREASE = {
    offhand: {
      heater: ['M0 -30 L22 -30 L22 0 Q22 22 0 34 Z', 0, -30, 34],
      kite: ['M0 -40 Q10 -40 20 -36 L18 6 L0 48 Z', 0, -40, 48],
      kite_broken: ['M0 -40 Q10 -40 20 -36 L18 -2 L8 6 L12 18 L0 36 Z', 0, -40, 36],
      round: ['M0 -21 A21 21 0 0 1 0 21 Z', 0, -21, 21],
      spike_round: ['M0 -26 A26 26 0 0 1 0 26 Z', 0, -26, 26],
      tower: ['M0 -46 H18 Q24 -46 24 -40 V34 Q24 40 18 40 H0 Z', 0, -46, 40],
      buckler: ['M0 -16 A16 16 0 0 1 0 16 Z', 0, -16, 16],
    },
    back: {
      cape: ['M0 0 L30 0 Q46 70 40 142 L0 142 Z', 0, 0, 142],
      cape_torn: ['M0 0 L30 0 Q46 70 40 136 L28 122 L16 140 L4 124 L0 130 Z', 0, 0, 130],
      bonecape: ['M0 0 L32 0 Q48 60 42 128 L0 128 Z', 0, 0, 128],
      banner: ['M-2 -106 L28 -106 L20 -82 L28 -58 L-2 -58 Z', -2, -106, -58],
      cog: ['M-2 -106 L28 -106 L20 -82 L28 -58 L-2 -58 Z', -2, -106, -58],
    },
    armor: {
      tunic: ['M0 2 L36 2 L31 84 L0 84 Z', 0, 2, 84],
      plate: ['M0 -2 Q18 -2 35 2 L29 72 Q15 77 0 77 Z', 0, -2, 77],
      plate_torn: ['M0 -2 Q18 -2 35 2 L29 66 L22 76 L14 68 L4 80 L0 75 Z', 0, -2, 75],
      cuirass: ['M0 2 L36 2 L32 86 L0 86 Z', 0, 2, 86],
      robe: ['M0 2 L36 2 Q44 70 46 128 L0 128 Z', 0, 2, 128],
      hide: ['M0 2 L36 2 L32 66 L26 76 L18 68 L10 80 L0 70 Z', 0, 2, 70],
      pauldron: ['M0 2 L36 2 L32 66 L26 76 L18 68 L10 80 L0 70 Z', 0, 2, 70],
      mantle: ['M0 2 L36 2 L32 84 L0 84 Z', 0, 2, 84],
      ribcage: ['M0 2 L32 2 L28 78 L0 78 Z', 0, 2, 78],
      chain: ['M0 2 L36 2 L33 88 L0 88 Z', 0, 2, 88],
      harness: ['M0 2 L32 2 L28 74 L0 74 Z', 0, 2, 74],
      leaf: ['M0 2 L36 2 L32 86 L0 86 Z', 0, 2, 86],
    },
  };
  const crease = c => `<path d="${c[0]}" class="crease-sh" fill="#000" opacity="0.09"/><path d="M${c[1]} ${c[2]} L${c[1]} ${c[3]}" class="crease-ln" stroke="#FFF" opacity="0.16"/>`;
  // ชิ้นที่เรียกชิ้นอื่นภายใน (cog → banner · pauldron → hide) ได้รอยพับครั้งเดียวที่ชั้นนอกสุด
  let creaseDepth = 0;
  const withCrease = (table, kind) => Object.keys(table).forEach(k => {
    const draw = table[k], c = CREASE[kind][k];
    if (!c) return;
    table[k] = (...a) => {
      creaseDepth++;
      try { const out = draw(...a); return creaseDepth === 1 ? out + crease(c) : out; } finally { creaseDepth--; }
    };
  });
  withCrease(OFFHAND, 'offhand');
  withCrease(ARMOR, 'armor');
  withCrease(BACK, 'back');

  // ---------------------------------------------------------------- เลเยอร์ body: ขา แขน ลำตัวพื้น คอ ศีรษะ (ใบหน้าตามโครงร่าง)
  function bodyLayer(type, A) {
    const L = A.legs, Tt = A.torso, H = A.head;
    const legs = `<g transform="${T(L.x, L.y, L.sx, L.sy)}">${Rc(-18, 0, 14, 60, 5, 'hs')}${Rc(4, 0, 14, 60, 5, 'hs')}${Rc(-22, 52, 20, 16, 6, 'hl')}${Rc(2, 52, 20, 16, 6, 'hl')}</g>`;
    // แขน: ไหล่ → ข้อศอก → มือ (เส้นหนา 2 ชั้น = ขอบกระดาษตัด + แขนเสื้อ)
    const arm = (sx, sy, hx, hy, out) => {
      const ex = (sx + hx) / 2 + out * 10, ey = (sy + hy) / 2 + 4;
      const d = `M${sx} ${sy} Q${ex} ${ey} ${hx} ${hy}`;
      return P(d, 'arm-cut') + P(d, 'arm');
    };
    const shY = Tt.y + 8;
    const arms = arm(Tt.x - 29 * Tt.sx, shY, A.handR.x, A.handR.y - 4, -1) + arm(Tt.x + 29 * Tt.sx, shY, A.handL.x, A.handL.y - 4, 1);
    const torso = `<g transform="${T(Tt.x, Tt.y, Tt.sx, Tt.sy)}">${P('M-34 6 Q-34 0 -27 0 L27 0 Q34 0 34 6 L27 78 L-27 78 Z', 'hd')}</g>`;
    const neck = `<g transform="${T(H.x, H.y, H.s)}">${Rc(-7, 12, 14, (Tt.y - H.y) / H.s - 8, 4, 'hk')}</g>`;
    const face = {
      standard: () => P('M-20 -4 Q-22 -28 0 -28 Q22 -28 20 -4 Q12 -18 0 -18 Q-12 -18 -20 -4 Z', 'hr') + E(0, 0, 19, 23, 'hk') + P('M-20 -2 Q-18 -24 0 -24 Q18 -24 20 -2 Q10 -14 0 -14 Q-10 -14 -20 -2 Z', 'hr')
        + C(-7, 0, 2.2, 'hd ns') + C(7, 0, 2.2, 'hd ns') + P('M-5 12 Q0 15 5 12', 'line'),
      bulky: () => P('M-24 -4 L-32 -12 L-22 4 Z', 'hk') + P('M24 -4 L32 -12 L22 4 Z', 'hk') + E(0, 2, 23, 22, 'hk') + P('M-15 -6 L-3 -3 M3 -3 L15 -6', 'brow') + C(-8, 0, 2.2, 'hd ns') + C(8, 0, 2.2, 'hd ns')
        + P('M-9 13 L-11 4 L-6 12 Z', 'hb') + P('M9 13 L11 4 L6 12 Z', 'hb') + P('M-8 14 L8 14', 'line') + P('M-6 -18 Q0 -26 6 -18', 'hr'),
      gaunt: () => E(0, 0, 18, 23, 'hk') + E(-7, -2, 5, 6, 'hd ns') + E(7, -2, 5, 6, 'hd ns') + C(-7, -2, 1.8, 'ht glow ns') + C(7, -2, 1.8, 'ht glow ns')
        + P('M0 5 L-3 10 L3 10 Z', 'hd ns') + P('M-8 15 L8 15 M-5 13 L-5 18 M-1 13 L-1 18 M3 13 L3 18 M7 13 L7 17', 'line'),
      stout: () => E(0, 0, 21, 21, 'hk') + P('M-21 -4 Q-20 -22 0 -22 Q20 -22 21 -4 Q10 -14 0 -14 Q-10 -14 -21 -4 Z', 'hr') + C(-7, -2, 2.2, 'hd ns') + C(7, -2, 2.2, 'hd ns')
        + P('M-13 -8 L-3 -6 M3 -6 L13 -8', 'brow') + E(0, 6, 6, 5, 'hk nose'),
      sleek: () => P('M-17 -2 L-34 -18 L-16 6 Z', 'hk') + P('M17 -2 L34 -18 L16 6 Z', 'hk') + P('M-20 10 Q-26 -30 0 -30 Q26 -30 20 10 L18 30 L-18 30 Z', 'hr') + E(0, 0, 17, 23, 'hk')
        + P('M-20 -4 Q-14 -26 0 -24 Q14 -26 20 -4 Q10 -16 0 -16 Q-10 -16 -20 -4 Z', 'hr') + P('M-10 0 L-4 -1 M4 -1 L10 0', 'eye') + P('M-3 13 Q0 15 3 13', 'line'),
    }[type]();
    const head = `<g transform="${T(H.x, H.y, H.s)}">${face}</g>`;
    return legs + arms + torso + neck + head;
  }
  const beard = () => P('M-20 6 Q-22 34 -10 46 L0 52 L10 46 Q22 34 20 6 Q10 18 0 18 Q-10 18 -20 6 Z', 'hr') + P('M-8 22 L-6 40 M0 22 L0 46 M8 22 L6 40', 'line') + P('M-10 14 Q0 9 10 14 Q0 18 -10 14 Z', 'hr');

  function artOf(gid) { return gid && GEAR[gid] ? GEAR[gid].art : null; }
  // parts = { bodyType, colors: { primary, secondary, trim }, gear: { slot: gearId }, status }
  function renderParts(parts, opts = {}) {
    const type = ART.bodyAnchors[parts.bodyType] ? parts.bodyType : 'standard';
    const A = ART.bodyAnchors[type];
    const c = parts.colors || {};
    const gear = parts.gear || {};
    const id = `hf${++uid}`;
    const fx = `filter="url(#${id}-sh)"`;
    const g = s => artOf(gear[s]);
    const back = g('back') && BACK[g('back')] ? `<g transform="${T(A.back.x, A.back.y, A.back.s)}">${BACK[g('back')]()}</g>` : '';
    const armor = g('armor') && ARMOR[g('armor')] ? `<g transform="${T(A.torso.x, A.torso.y, A.torso.sx, A.torso.sy)}">${ARMOR[g('armor')]()}</g>` : '';
    const helm = (type === 'stout' ? beard() : '') + (g('helm') && HELM[g('helm')] ? HELM[g('helm')]() : '');
    const head = helm ? `<g transform="${T(A.head.x, A.head.y, A.head.s)}">${helm}</g>` : '';
    const w = g('weapon') && WEAPON[g('weapon')] ? WEAPON[g('weapon')]() : '';
    const off = g('offhand') && OFFHAND[g('offhand')] ? OFFHAND[g('offhand')]() : (g('weapon') === 'twin' ? `<g transform="scale(-1 1)">${WEAPON.twin()}</g>` : '');
    const hand = (x, y) => C(x, y, 6.5, 'hk');
    const hands = `<g transform="translate(${A.handR.x} ${A.handR.y})">${w}</g>${hand(A.handR.x, A.handR.y)}`
      + `<g transform="translate(${A.handL.x} ${A.handL.y - 6})">${off}</g>${off && g('offhand') ? '' : hand(A.handL.x, A.handL.y)}`;
    const vars = `--hero-primary:${c.primary};--hero-secondary:${c.secondary};--hero-trim:${c.trim};--hero-skin:${A.skin};--hero-hair:${HAIR[type]}`;
    const cls = `hero-fig${parts.status ? ` is-${parts.status}` : ''}${opts.cls ? ' ' + opts.cls : ''}`;
    return `<svg class="${cls}" viewBox="${ART.viewBox}" ${opts.attrs || ''} style="${vars}" role="img" aria-label="${opts.label || 'ผู้บัญชาการ'}">
      <defs><filter id="${id}-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1.6" dy="2.6" stdDeviation="0" flood-color="#1B1410" flood-opacity=".42"/></filter></defs>
      <ellipse cx="100" cy="248" rx="${46 * A.legs.sx}" ry="7" class="ground"/>
      <g class="layer layer-back" ${fx}>${back}</g>
      <g class="layer layer-body" ${fx}>${bodyLayer(type, A)}</g>
      <g class="layer layer-armor" ${fx}>${armor}</g>
      <g class="layer layer-head" ${fx}>${head}</g>
      <g class="layer layer-hands" ${fx}>${hands}</g>
    </svg>`;
  }
  function render(hero, opts = {}) {
    if (!hero) return '';
    const gear = hero.status === 'slain' && hero.lastGear ? hero.lastGear : hero.gear; // ผู้สิ้นชีพ: วาดชุดที่สวมตอนตาย
    return renderParts({ bodyType: FACTION[hero.faction].bodyType, colors: hero.colors, gear, status: hero.status }, { label: hero.nameTh, ...opts });
  }
  // ภาพชิ้นส่วนเดี่ยวสำหรับไอคอนในคลังสรรพาวุธ (ใส่บนหุ่นโปร่งของเผ่านั้น)
  function renderGearIcon(gid, colors, bodyType = 'standard') {
    const slot = GEAR[gid].slot;
    return renderParts({ bodyType, colors, gear: { [slot]: gid } }, { cls: `gear-icon slot-${slot}`, label: GEAR[gid].nameTh });
  }
  const CREASE_KEYS = { back: Object.keys(CREASE.back), armor: Object.keys(CREASE.armor), offhand: Object.keys(CREASE.offhand) };
  const ARTS = { back: Object.keys(BACK), armor: Object.keys(ARMOR), helm: Object.keys(HELM), weapon: Object.keys(WEAPON), offhand: Object.keys(OFFHAND) };
  return { render, renderParts, renderGearIcon, ARTS, CREASE_KEYS };
})();
