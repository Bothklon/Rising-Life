// ค่ายฝึกยุทธวิธี: บทเรียนสั้นแยกเป็นบท แต่ละบทจัดฉากบนแผนที่จริงด้วยกติกาจริง
// โลกถูกแช่แข็ง (AI ไม่เดิน · ไม่มีเหตุการณ์สุ่ม · บางบทล็อกผลสุ่ม) ทุกคนจึงเจอสถานการณ์เดียวกัน
// แต่ละขั้นรอให้ผู้เล่นทำจริง (done) หรือกด "ต่อไป" · ไม่แก้กติกาใน engine.js · บทเรียนไม่บันทึกทับเซฟจริง
'use strict';

/* global UI, G, R, F, REGION, META, THRONE_ID, TAC, ADV, Rng, newGame, revealIntel, updateSupplyLines, incomeOf, isMobile, MapView, icon, $,
   UNIT, CITY_IDS, TB, HERO_RULES, heroById, MapRenderer */

const rn = id => `<b>${REGION[id].name}</b>`;
const tn = t => `<b>${TAC.attack[t] ? TAC.attack[t].name : TAC.defense[t].name}</b>`;
const LESSON_DONE_KEY = 'dusk-lessons-done';

// ---------------------------------------------------------------- ตัวช่วยเขียนขั้นที่ต้องเปิดหน้าบุก
// พาไปเปิดหน้าบุก target จาก from แล้วชี้ปุ่มแผนบุก tactic และปุ่มยืนยัน
function attackFlow(from, target, tactic, formText) {
  if (UI.form && UI.form.type === 'attack' && UI.form.to === target) {
    return UI.form.tactic === tactic
      ? { target: '[data-cmd="form-go"]', text: formText + '<br>แล้วกด <b>ยืนยันการบุก</b>' }
      : { target: `[data-cmd="tactic"][data-t="${tactic}"]`, text: `${formText}<br>เลือกแผนบุก ${tn(tactic)}` };
  }
  // คำอธิบายของขั้นแสดงตั้งแต่ก่อนเปิดหน้าบุก ตามด้วยสิ่งที่ต้องกดตอนนี้
  if (UI.sel === target) return { target: `[data-cmd="attack-from"][data-r="${from}"]`, text: `${formText}<br>ในหัวข้อ "บุกจากเมืองของคุณ" กด ${rn(from)}` };
  return { target: `city:${target}`, text: `${formText}<br>แตะ ${rn(target)} บนแผนที่` };
}

// ---------------------------------------------------------------- บทเรียน (v2.0: จักรวรรดิวัลโดเรีย · แผนที่ 21 โหนด)
// step: title · view() คืน { text, target } · next = ปุ่มต่อไป · done() = ทำสำเร็จ · finish = ขั้นสุดท้าย
// require = { tactic, n, lead }: บังคับแผนบุก/จำนวนทหาร/ให้ผู้บัญชาการนำทัพตอนยืนยัน (ให้ผลการรบออกมาตามบท)
// ผลการรบทุกฉากตรวจด้วยสูตรจริงที่ Rng = 0.5 แล้ว (ดู tools/test-rules.js หัวข้อค่ายฝึกยุทธวิธี)
const P0 = 'human';
const unitIn = (rid, pred) => Object.keys(R(rid).units).some(k => pred(UNIT[k]));
// ขั้น "เปิดหน้าต่าง/กดปุ่มที่ภาพรวมอาณาจักร": ต้องปิดแผงเมืองก่อน
const kingdomBtn = (sel, text) => (UI.sel || UI.form ? { target: '[data-cmd="deselect"], [data-cmd="form-cancel"]', text: `${text}<br>กด ${icon('close')} ที่แผงเมืองเพื่อกลับภาพรวมอาณาจักรก่อน` } : { target: sel, text });
const LESSONS = [
  {
    id: 'basics', title: 'ก้าวแรก', minutes: 3,
    desc: 'แตะเมือง เกณฑ์ทหาร ตั้งแผนรับ ย้ายทัพด้วยปุ่มลัด และจบฤดู',
    setup() {},
    steps: [
      {
        title: 'ยินดีต้อนรับสู่ค่ายฝึกยุทธวิธี', next: true,
        view: () => ({
          target: `city:${THRONE_ID}`,
          text: `คุณคือ<b>${F(G.player).leaderName}</b> ผู้นำจักรวรรดิวัลโดเรีย ห้าเผ่ากำลังชิงบัลลังก์ดัสก์คราวน์ ชนะได้ 3 ทาง:
            <ul><li>ครอง ${rn(THRONE_ID)} (กลางแผนที่) <b>${META.throneWinSeasons} ฤดูติดกัน</b> — ระหว่างนั้นทุกเผ่าจะรุมตีคุณ</li>
            <li>ครองเมือง <b>${META.conquestCityGoal} จาก ${CITY_IDS.length} เมือง</b></li><li>คะแนนสูงสุดเมื่อครบ ${META.maxYears} ปี</li></ul>
            ในบทเรียนนี้ เผ่าอื่นจะยังไม่ขยับ ลองกดได้ตามสบาย`,
        }),
      },
      {
        title: 'ทรัพยากรและแต้มคำสั่ง', next: true,
        view: () => ({
          target: '#hud',
          text: `แถบบนคือ ${icon('coin')} ทอง ${icon('wheat')} เสบียง ${icon('scroll')} อิทธิพล ${icon('troops')} ทหาร
            และ ${icon('bolt')} <b>แต้มคำสั่ง ฤดูละ ${META.apPerTurn} แต้ม</b> คำสั่งส่วนใหญ่ใช้ 1 แต้ม
            ตัวเลขเขียว/แดงข้าง ๆ คือรายได้สุทธิของฤดูนี้${isMobile() ? ' (แตะแถบบนเพื่อดูครบทุกค่า)' : ''}`,
        }),
      },
      {
        title: 'เลือกเมือง', done: () => UI.sel === 'H_CAP',
        view: () => ({ target: 'city:H_CAP', text: `แตะ ${rn('H_CAP')} เมืองหลวงของคุณ บนแผนที่${MapRenderer.mode === '25d' ? ' (ตัวหมากกระดาษตั้งเด้งขึ้นจากกระดาน ปุ่ม <b>2D</b> ข้างแผนที่สลับเป็นแผนที่แบนได้)' : ''}` }),
      },
      {
        title: 'เกณฑ์ทหาร', done: () => R('H_CAP').troops > 280,
        view: () => (UI.sel !== 'H_CAP'
          ? { target: 'city:H_CAP', text: `แตะ ${rn('H_CAP')} อีกครั้งเพื่อเปิดแผงของเมือง` }
          : { target: '[data-cmd="recruit"]', text: `กด <b>เกณฑ์</b> แล้วเลือกชนิดทหาร ทหารพื้นฐาน 3 ชนิดแพ้ชนะกันเป็นวง:
              <ul><li><b>ทหารราบแนวหน้า</b> ชนะหน่วยจู่โจม (ทนสุด รับดาเมจแทนแนวหลัง)</li><li><b>หน่วยจู่โจมเร็ว</b> ชนะพลยิงและยูนิตเวท</li><li><b>พลยิงระยะไกล</b> ชนะทหารราบ</li></ul>ใช้ทอง เสบียง และ 1 แต้ม` }),
      },
      {
        title: 'แผนรับประจำเมือง', done: () => R('H_CAP').defenseStance !== 'hold',
        view: () => (UI.sel !== 'H_CAP'
          ? { target: 'city:H_CAP', text: `แตะ ${rn('H_CAP')} เพื่อตั้งแผนรับ` }
          : { target: '[data-cmd="stance"][data-s="ambush"]', text: `แผนรับตั้งได้ฟรี มีผลตอนถูกบุก ลองเปลี่ยนเป็น ${tn('ambush')} ซึ่ง<b>ชนะทางการโหมตี</b> (ปักหลักชนะทางตีโอบ · ซุ่มแพ้ทางตีโอบ)` }),
      },
      {
        title: 'ย้ายทัพด้วยปุ่มลัด', done: () => R('H_SUB').troops > 180,
        view: () => {
          if (UI.form && UI.form.type === 'move') return { target: '[data-cmd="autoarmy"]', text: `ไม่ต้องลากแถบจำนวน กด <b>${icon('bolt')} ทัพหลัก</b> (เหลือเฝ้าเมืองพอดีกับศัตรูรอบ ๆ) หรือ ¼ ½ ¾ แล้วกด <b>ยืนยันการย้ายทัพ</b>` };
          if (UI.mode && UI.mode.type === 'move') return { target: 'city:H_SUB', text: `แตะ ${rn('H_SUB')} ที่มีวงกะพริบ` };
          if (UI.sel === 'H_CAP') return { target: '[data-cmd="move"]', text: 'กด <b>ย้ายทัพ</b>' };
          return { target: 'city:H_CAP', text: `แตะ ${rn('H_CAP')} แล้วย้ายทัพไป ${rn('H_SUB')}` };
        },
      },
      {
        title: 'จบฤดู', done: () => G.turn >= 2,
        view: () => ({ target: '.btn-end', text: 'ใช้แต้มครบหรือพอใจแล้ว กด <b>จบฤดู</b> เผ่าอื่นจะเดินทัพ แล้วรับรายได้ฤดูถัดไป (ฤดูหนาวไร่นาไม่ให้ผล และทหารกินเสบียงเพิ่ม)' }),
      },
      {
        title: 'ผ่านบทที่ 1', finish: true,
        view: () => ({ text: 'คุณสั่งการได้ครบวงจรแล้ว: เลือกเมือง → คำสั่ง (1 แต้ม) → จบฤดู บทถัดไปจะสอนเลือกแผนบุกให้ชนะทาง' }),
      },
    ],
  },
  {
    id: 'tactics', title: 'แผนบุกและแผนรับ', minutes: 4, fixedRng: true,
    desc: 'โหมตีใส่ซุ่มแล้วแพ้ทาง จากนั้นตีโอบให้ชนะทาง',
    setup() {
      Object.assign(R('N01'), { owner: 'orc', wall: 1, defenseStance: 'ambush' });
      R('N01').units = { vanguard: 300, raider: 60, ranged: 60 };
      R('H_CAP').units = { vanguard: 420, raider: 160, ranged: 160 };
      revealIntel(G.player, 'N01', 3);
    },
    steps: [
      {
        title: 'อ่านแผนรับของศัตรู', next: true,
        view: () => ({
          target: 'city:N01',
          text: `ออร์คยึด ${rn('N01')} ไว้ สายลับรายงานว่าตั้ง ${tn('ambush')} (ไอคอนข้างเมือง)
            <ul><li>${tn('assault')} แพ้ทางซุ่ม</li><li>${tn('flank')} ชนะทางซุ่ม</li><li>${tn('siege')} ชนะทางปักหลัก แต่ไม่ยึดเมือง</li></ul>`,
        }),
      },
      {
        title: 'ลองโหมตีใส่ซุ่ม', require: { tactic: 'assault', n: 300 }, done: () => Tutorial.flags.battles >= 1,
        view: () => attackFlow('H_CAP', 'N01', 'assault', `ลองบุก ${rn('N01')} ด้วย ${tn('assault')} 300 นาย (บทเรียนตั้งจำนวนให้) ป้ายบนปุ่มแผนบุกจะบอกว่า <b>แพ้ทาง</b>`),
      },
      {
        title: 'แพ้ทางเสียหนัก', next: true,
        view: () => ({ target: 'city:N01', text: `โหมตีเจอซุ่ม ทัพเราแตกและยึดไม่ได้ แต่ศัตรูก็บาดเจ็บ (เหลือ ${R('N01').troops} นาย) แผงยืนยันการบุกบอกตัวคูณทุกตัว รวมถึง <b>ชนิดทหารแพ้/ชนะทาง</b> และ <b>เวท/ดินปืนเจาะกำแพง</b>` }),
      },
      {
        title: 'ตีโอบชนะทางซุ่ม', require: { tactic: 'flank' }, done: () => R('N01').owner === G.player,
        view: () => attackFlow('H_CAP', 'N01', 'flank', `บุก ${rn('N01')} อีกครั้งด้วย ${tn('flank')} ซึ่ง<b>ชนะทาง</b>ซุ่ม กด <b>${icon('bolt')} ทัพหลัก</b> เพื่อส่งกำลังส่วนใหญ่ได้เลย`),
      },
      {
        title: 'ผ่านบทที่ 2', finish: true,
        view: () => ({ text: `${rn('N01')} เป็นของคุณแล้ว เลือกแผนถูกทางเสียทหารน้อยกว่ามาก ปุ่ม <b>ทัพหลัก</b> จะเลือกแผนที่ชนะทางให้เองเมื่อรู้แผนรับของศัตรู` }),
      },
    ],
  },
  {
    id: 'units', title: 'ทหารแพ้ทางและสายพัฒนา', minutes: 4, fixedRng: true,
    desc: 'เลือกสายพัฒนา เกณฑ์ยูนิตพิเศษ แล้วใช้ทหารที่ชนะทางตีทัพจู่โจม',
    setup() {
      Object.assign(R('N01'), { owner: 'orc', wall: 0, defenseStance: 'hold' });
      R('N01').units = { raider: 220 };
      revealIntel(G.player, 'N01', 3);
      Object.assign(F(G.player), { influence: 40, gold: 400, food: 300 });
    },
    steps: [
      {
        title: 'ดูชนิดทหารของศัตรู', done: () => UI.sel === 'N01',
        view: () => ({ target: 'city:N01', text: `แตะ ${rn('N01')} ทัพออร์คที่นี่เป็น <b>หน่วยจู่โจมเร็ว</b> ทั้งหมด ซึ่งแพ้ทางทหารราบ ส่วนพลยิงของเราจะเสียเปรียบ` }),
      },
      {
        title: 'เลือกสายพัฒนา', done: () => !!F(G.player).doctrine,
        view: () => kingdomBtn('[data-cmd="command"]', `แต่ละเผ่ามีสายพัฒนา 3 สาย เลือกได้ <b>สายเดียวต่อเกม</b> (25 อิทธิพล · 0 แต้ม) ได้ยูนิตพิเศษ ผู้บัญชาการคนที่สอง ชุดเกราะ และบางสายมีพิธีกรรม
          <br>กด <b>หอบัญชาการ</b> → แท็บ <b>สายพัฒนา</b> แล้วเลือกสายที่ชอบ (สายเหล็กกล้าได้อัศวินเหล็กกล้า เป็นทหารราบเกราะหนัก)`),
      },
      {
        title: 'เกณฑ์ยูนิตพิเศษ', done: () => unitIn('H_CAP', u => !!u.doctrine),
        view: () => (UI.sel !== 'H_CAP'
          ? { target: 'city:H_CAP', text: `แตะ ${rn('H_CAP')} แล้วกด <b>เกณฑ์</b>` }
          : { target: '[data-cmd="recruit"]', text: 'กด <b>เกณฑ์</b> แล้วเลือกยูนิตประจำสายที่เพิ่งปลดล็อก (แพงกว่าแต่แข็งกว่ามาก)' }),
      },
      {
        title: 'ใช้ทหารที่ชนะทาง', done: () => R('N01').owner === G.player,
        view: () => (UI.form && UI.form.to === 'N01'
          ? { target: '[data-cmd="autoarmy"]', text: 'ดูแถว <b>ชนิดทหารแพ้/ชนะทาง</b> ในตัวคูณ ทหารราบของเราได้เปรียบหน่วยจู่โจม กด <b>ทัพหลัก</b> แล้วยืนยันการบุก' }
          : attackFlow('H_CAP', 'N01', 'assault', `บุก ${rn('N01')} จาก ${rn('H_CAP')}`)),
      },
      {
        title: 'ผ่านบทที่ 3', finish: true,
        view: () => ({ text: 'ทหารแพ้/ชนะทางเพิ่มหรือลดพลังได้ −20% ถึง +25% ตามสัดส่วนในกอง · ยูนิตเวทและดินปืนเจาะกำแพงได้ครึ่งหนึ่ง · คนแคระทนเวท · คนตายปลุกศพจากสนามรบ' }),
      },
    ],
  },
  {
    id: 'heroes', title: 'ผู้บัญชาการ', minutes: 3, fixedRng: true,
    desc: 'หอบัญชาการ ชุด 5 ช่อง ให้ผู้บัญชาการนำทัพ และความเสี่ยงตายถาวร',
    setup() {
      R('N01').units = { vanguard: 60 };
      R('H_CAP').units = { vanguard: 300, raider: 60, ranged: 60 };
    },
    steps: [
      {
        title: 'ผู้บัญชาการของคุณ', next: true,
        view: () => ({ target: '#layer-heroes .hero-token.mine', text: `ตัวหมากเล็กข้างเมืองคือ <b>${F(G.player).leaderName}</b> ผู้บัญชาการประจำ ${rn('H_CAP')} ให้โบนัสทัพที่นำ (ทักษะ + ชุด รวมไม่เกิน +25%) และลดทหารหนีทัพครึ่งหนึ่ง` }),
      },
      {
        title: 'เปิดหอบัญชาการ', done: () => !!Tutorial.flags.hall,
        view: () => (UI.sel === 'H_CAP'
          ? { target: '[data-cmd="hero"]', text: 'แตะชื่อผู้บัญชาการในแผงเมือง เพื่อดูชุด 5 ช่อง (หมวก เกราะ อาวุธ มือรอง แผ่นหลัง) และย้อมสี 3 ช่องได้ตามใจ ปิดหน้าต่างเมื่อดูเสร็จ' }
          : { target: 'city:H_CAP', text: `แตะ ${rn('H_CAP')}` }),
      },
      {
        title: 'ให้ผู้บัญชาการนำทัพ', require: { lead: true }, done: () => heroById('human_starter_heir').location === 'N01',
        view: () => (UI.form && UI.form.to === 'N01'
          ? { target: '[data-cmd="lead"]', text: 'แตะชื่อผู้บัญชาการในแถว <b>ผู้บัญชาการนำทัพ</b> (ไม่เสียแต้มเพิ่ม) แล้วยืนยันการบุก เมื่อยึดได้ เขาจะย้ายไปประจำเมืองใหม่' }
          : attackFlow('H_CAP', 'N01', 'assault', `บุก ${rn('N01')} ที่มีลอร์ดอิสระเฝ้าอยู่น้อย`)),
      },
      {
        title: 'ความเสี่ยงของผู้บัญชาการ', next: true,
        view: () => ({ target: '#layer-heroes .hero-token.mine', text: `<ul><li>แพ้ศึกที่นำ หรือเมืองที่ประจำแตก: บาดเจ็บพักฟื้น ${HERO_RULES.injuredSeasons} ฤดู</li>
          <li><b>ตายถาวร</b> เมื่อ: ทัพที่นำตายเกิน ${Math.round(HERO_RULES.overrunLossThreshold * 100)}% · ถูกลอบสังหาร/เมืองแตกขณะพักฟื้น · เมืองแตกโดยไม่มีทางหนี</li>
          <li>ศัตรูที่สังหารได้ชุด 1 ชิ้นไปเป็น<b>ถ้วยรางวัล</b> · แต่งตั้งผู้สืบทอดได้ ${HERO_RULES.successorCost.gold} ทอง + ${HERO_RULES.successorCost.influence} อิทธิพล (ปิดในโหมด Ironman)</li></ul>` }),
      },
      {
        title: 'ผ่านบทที่ 4', finish: true,
        view: () => ({ text: 'ให้ผู้บัญชาการนำเฉพาะศึกที่มั่นใจ ปุ่ม <b>ทัพหลัก</b> จะให้นำทัพเองเมื่อพยากรณ์ได้เปรียบมาก' }),
      },
    ],
  },
  {
    id: 'camps', title: 'ค่ายช่องเขาและบัลลังก์', minutes: 4, fixedRng: true,
    desc: 'ตั้งค่าย บุกฟรีจากค่าย ปิดช่องเขา ซ่อนทัพ และสงครามชิงบัลลังก์',
    setup() {
      Object.assign(R('N01'), { owner: 'orc', defenseStance: 'hold' });
      R('N01').units = { vanguard: 120 };
      R('H_CAP').units = { vanguard: 300, raider: 60, ranged: 60 };
      revealIntel(G.player, 'N01', 3);
    },
    steps: [
      {
        title: 'ค่ายและแลนด์มาร์ก', next: true,
        view: () => ({ target: 'city:OUT_01', text: `โหนดรั้วไม้+กระโจมคือ<b>ค่ายช่องเขา</b> เกณฑ์ทหารไม่ได้ แต่เป็นฐานหน้า:
          <ul><li><b>ตั้งค่าย</b> (เดินทัพเข้า 1 แต้ม) → ตั้งแต่ฤดูหน้า<b>บุกจากค่ายฟรี</b>ฤดูละครั้ง</li><li>ค่ายที่มีทัพ ≥ ${TB.chokepointMinTroops} <b>ปิดช่องเขา</b> ศัตรูข้ามไปตีโหนดรอบค่ายไม่ได้</li>
          <li>ค่ายตั้งซุ่ม <b>ซ่อนทัพ</b> ศัตรูเห็นเป็นค่ายเปล่า</li><li>ค่ายที่ถูกตัดขาดเสียทหาร ${Math.round(TB.encircledAttrition * 100)}%/ฤดู</li></ul>` }),
      },
      {
        title: 'ยึดค่ายดราก้อนพาส', done: () => R('OUT_01').owner === G.player,
        view: () => (UI.form && UI.form.to === 'OUT_01'
          ? { target: '[data-cmd="autoarmy"]', text: 'ค่ายยังว่าง กด <b>ทัพหลัก</b> แล้วยืนยัน ทัพที่เข้าไปจะตั้งค่ายทันที' }
          : attackFlow('H_CAP', 'OUT_01', 'assault', `ส่งทัพเข้า ${rn('OUT_01')}`)),
      },
      {
        title: 'ซ่อนทัพในค่าย', done: () => R('OUT_01').defenseStance === 'ambush',
        view: () => (UI.sel !== 'OUT_01'
          ? { target: 'city:OUT_01', text: `แตะ ${rn('OUT_01')}` }
          : { target: '[data-cmd="stance"][data-s="ambush"]', text: `ตั้ง ${tn('ambush')} ศัตรูที่มีแค่ข่าวชายแดนจะเห็นเป็น <b>ค่ายเปล่า</b> ถ้าบุกเข้ามาจะติดกับดัก (วงแหวนแดงรอบค่ายคือช่องเขาที่ปิดอยู่)` }),
      },
      {
        title: 'รอหนึ่งฤดู', done: () => G.turn >= 2,
        view: () => ({ target: '.btn-end', text: 'ค่ายเพิ่งตั้ง บุกฟรีได้ตั้งแต่ฤดูหน้า กด <b>จบฤดู</b>' }),
      },
      {
        title: 'บุกฟรีจากค่าย', done: () => R('N01').owner === G.player,
        view: () => (UI.form && UI.form.to === 'N01'
          ? { target: '[data-cmd="autoarmy"]', text: `ป้าย <b>ฟรี</b> บนค่ายแปลว่าพร้อม การบุกนี้ไม่ใช้แต้ม (ยังเหลือ ${G.ap} แต้ม) กด <b>ทัพหลัก</b> แล้วยืนยัน` }
          : attackFlow('OUT_01', 'N01', 'assault', `บุก ${rn('N01')} จาก ${rn('OUT_01')}`)),
      },
      {
        title: 'สงครามชิงบัลลังก์', next: true,
        view: () => ({ target: `city:${THRONE_ID}`, text: `${rn(THRONE_ID)} มีกำแพง 3 ชั้นและองครักษ์หลวงหนาแน่น วงแหวน ${META.throneWinSeasons} ช่องคือฤดูที่ต้องครอง
          <ul><li>ระหว่างครอง <b>ทุกเผ่าประกาศสงคราม</b> ฉีกสัญญาพันธมิตรกับคุณ</li><li>ใช้ค่ายรอบ ๆ เป็นฐาน ล้อมตัดเสบียงให้ป้อมพังก่อน แล้วตีด้วยแผนที่ชนะทาง</li>
          <li>เวท/ดินปืนเจาะกำแพง · สายดินปืนระเบิดกำแพงพังถาวรได้</li></ul>` }),
      },
      {
        title: 'จบหลักสูตร', finish: true,
        view: () => ({ text: 'คุณผ่านค่ายฝึกยุทธวิธีครบทุกบทแล้ว ขอให้ได้ครองบัลลังก์ดัสก์คราวน์ในเกมจริง!' }),
      },
    ],
  },
];

const Tutorial = {
  active: false,
  lesson: null,
  step: 0,
  min: false,
  flags: {},

  doneSet() { try { return new Set(JSON.parse(localStorage.getItem(LESSON_DONE_KEY) || '[]')); } catch (e) { return new Set(); } },
  markDone(id) {
    const s = Tutorial.doneSet(); s.add(id);
    try { localStorage.setItem(LESSON_DONE_KEY, JSON.stringify([...s])); } catch (e) { /* ไม่มี storage */ }
  },

  // หน้าต่างเลือกบทเรียน (เปิดจากหน้าแรก)
  openList() {
    const done = Tutorial.doneSet();
    UI.modal({
      iconName: 'help', title: 'ค่ายฝึกยุทธวิธี', sub: 'บทเรียนสั้น ๆ บนแผนที่จริง เล่นบทไหนก่อนก็ได้', wide: true,
      html: `<div class="lesson-list">${LESSONS.map((l, i) => `
        <button class="btn lesson${l.soon ? ' soon' : ''}${done.has(l.id) ? ' done' : ''}" type="button" data-lesson="${l.id}" ${l.soon ? 'disabled' : ''}>
          <span class="lesson-no">${done.has(l.id) ? '✓' : i + 1}</span>
          <span class="lesson-txt"><b>${l.title}</b><small>${l.desc}</small></span>
          <span class="lesson-meta">${l.soon ? 'เร็ว ๆ นี้' : done.has(l.id) ? 'ผ่านแล้ว' : `~${l.minutes} นาที`}</span>
        </button>`).join('')}</div>`,
      buttons: [{ label: 'ปิด' }],
      onOpen: box => box.querySelectorAll('[data-lesson]').forEach(b => { b.onclick = () => { UI.closeModal(); Tutorial.start(b.dataset.lesson); }; }),
    });
  },

  start(id) {
    const lesson = LESSONS.find(l => l.id === id && !l.soon);
    if (!lesson) return;
    newGame(P0, 'easy');
    G.tutorial = true;                              // ไม่บันทึกทับเซฟจริง
    G.lesson = { id, freezeAI: true, noEvents: true }; // แช่แข็งโลก
    Rng.random = lesson.fixedRng ? () => 0.5 : Math.random;
    lesson.setup();
    Tutorial.active = true; Tutorial.lesson = lesson; Tutorial.step = 0; Tutorial.min = false; Tutorial.flags = { battles: 0 };
    document.body.classList.add('tut-on');
    UI.enterGame();
    Tutorial.update();
  },

  next() {
    const i = LESSONS.indexOf(Tutorial.lesson);
    return LESSONS.slice(i + 1).find(l => !l.soon) || null;
  },

  quitToStart() { Rng.random = Math.random; location.reload(); },

  go(i) {
    Tutorial.step = Math.min(i, Tutorial.lesson.steps.length - 1);
    Tutorial._focused = null;
    Tutorial.update();
  },

  // ข้ามขั้นที่ทำสำเร็จแล้วอัตโนมัติ
  sync() {
    const steps = Tutorial.lesson.steps;
    const passed = st => (st.done && st.done()) || (st.skipIf && st.skipIf());
    for (let st = steps[Tutorial.step]; st && passed(st) && Tutorial.step < steps.length - 1; st = steps[Tutorial.step]) {
      Tutorial.step++; Tutorial._focused = null;
    }
    if (steps[Tutorial.step].finish) Tutorial.markDone(Tutorial.lesson.id);
  },

  current() { return Tutorial.active ? Tutorial.lesson.steps[Tutorial.step] : null; },

  clearTarget() { document.querySelectorAll('.tut-target').forEach(el => el.classList.remove('tut-target')); },

  applyTarget(target) {
    Tutorial.clearTarget();
    if (!target) return;
    if (target.startsWith('city:')) {
      const rid = target.slice(5);
      document.querySelectorAll(`.city[data-r="${rid}"]`).forEach(el => el.classList.add('tut-target'));
      // มือถือ: พับแผงคำสั่งลงและเลื่อนแผนที่ไปหาเมืองครั้งเดียวต่อขั้น
      if (Tutorial._focused !== target && isMobile() && !UI.current) {
        Tutorial._focused = target;
        if (UI.sheetState !== 'peek' && !UI.mode) UI.setSheet('peek');
        MapView.focus(rid);
      }
      return;
    }
    const els = document.querySelectorAll(target);
    els.forEach(el => el.classList.add('tut-target'));
    // ปุ่มในแผงคำสั่งอาจอยู่ใต้ขอบที่เลื่อนได้ เลื่อนให้เห็นครั้งเดียวต่อขั้น
    const first = els[0];
    if (first && Tutorial._focused !== target && first.closest('#panel')) { Tutorial._focused = target; first.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  },

  update() {
    if (!Tutorial.active || !G) return;
    Tutorial.sync();
    const lesson = Tutorial.lesson, st = lesson.steps[Tutorial.step];
    let box = $('#tut');
    if (!box) {
      $('#game').insertAdjacentHTML('beforeend', '<div id="tut" class="tut" role="dialog" aria-live="polite" aria-label="บทเรียน"></div>');
      box = $('#tut');
    }
    // ซ่อนการ์ดระหว่างที่มีหน้าต่างเด้ง (ข่าว รายงานการรบ ราชสำนัก) แล้วค่อยกลับมา
    const hide = !!UI.current;
    box.classList.toggle('hidden', hide);
    if (hide) { Tutorial.clearTarget(); return; }
    const v = st.view();
    const n = Tutorial.step + 1, total = lesson.steps.length, nx = Tutorial.next();
    const actions = st.finish
      ? `<button class="btn" type="button" data-tut="home">กลับหน้าแรก</button>${nx ? `<button class="btn btn-primary" type="button" data-tut="nextLesson">บทถัดไป: ${nx.title}</button>` : '<button class="btn btn-primary" type="button" data-tut="list">เลือกบทเรียน</button>'}`
      : `${st.next ? '' : '<button class="btn btn-sm btn-ghost" type="button" data-tut="skip" title="ข้ามขั้นนี้">ข้ามขั้น</button>'}
         ${st.next ? '<button class="btn btn-primary" type="button" data-tut="next">ต่อไป</button>' : '<span class="tut-wait">รอคุณทำตาม…</span>'}`;
    box.classList.toggle('min', Tutorial.min);
    box.innerHTML = `
      <div class="tut-head">
        <span class="tut-step">บทที่ ${LESSONS.indexOf(lesson) + 1} · ${n}/${total}</span>
        <b class="tut-title">${st.title}</b>
        <button class="btn icon-btn tut-x" type="button" data-tut="min" aria-label="${Tutorial.min ? 'ขยายบทเรียน' : 'ย่อบทเรียน'}" aria-expanded="${!Tutorial.min}">${Tutorial.min ? '+' : '−'}</button>
      </div>
      <div class="tut-bar"><i style="width:${(n / total) * 100}%"></i></div>
      <div class="tut-body">${v.text}</div>
      <div class="tut-actions">
        ${st.finish ? '' : '<button class="btn btn-sm btn-ghost" type="button" data-tut="quit">ออก</button>'}
        <span style="flex:1"></span>${actions}
      </div>`;
    const act = {
      next: () => Tutorial.go(Tutorial.step + 1),
      skip: () => Tutorial.go(Tutorial.step + 1),
      min: () => { Tutorial.min = !Tutorial.min; Tutorial.update(); },
      home: () => Tutorial.quitToStart(),
      nextLesson: () => Tutorial.start(nx.id),
      list: () => Tutorial.openList(),
      quit: () => UI.modal({
        iconName: 'help', title: 'ออกจากบทเรียน?', html: '<p>กลับไปหน้าแรก จะเริ่มบทนี้ใหม่ได้จากปุ่มค่ายฝึกยุทธวิธี</p>',
        buttons: [{ label: 'ทำบทเรียนต่อ' }, { label: 'กลับหน้าแรก', kind: 'primary', onClick: () => Tutorial.quitToStart() }],
      }),
    };
    box.querySelectorAll('[data-tut]').forEach(b => { b.onclick = () => act[b.dataset.tut](); });
    Tutorial.applyTarget(v.target);
  },
};

// เกาะเข้ากับ UI เดิมโดยไม่แก้ตรรกะข้างใน
(() => {
  const after = (name, fn) => {
    const orig = UI[name];
    UI[name] = function (...args) { const out = orig.apply(this, args); fn(...args); return out; };
  };
  const refresh = () => { if (Tutorial.active) Tutorial.update(); };
  after('render', refresh);
  after('renderPanel', refresh); // เลือกแผนบุก/เลื่อนจำนวน วาดแค่แผงคำสั่งใหม่
  after('modal', refresh);
  after('closeModal', refresh);
  after('openCommand', () => { if (Tutorial.active) Tutorial.flags.hall = true; });
  // ตั้งจำนวนทหารตามบทเมื่อเปิดหน้าบุก
  after('openForm', () => {
    const st = Tutorial.current();
    if (st && st.require && st.require.n && UI.form && UI.form.type === 'attack') { UI.form.n = Math.min(st.require.n, R(UI.form.from).troops - 1); UI.renderPanel(); }
  });
  // บังคับแผนบุกตามบท และนับศึกตั้งแต่กดยืนยัน (รายงานการรบจะเด้งตามหลังแอนิเมชัน)
  const confirm = UI.confirmForm;
  UI.confirmForm = function (...args) {
    const st = Tutorial.current(), f = UI.form;
    const isAtk = !!(f && f.type === 'attack');
    if (st && st.require && isAtk) {
      if (st.require.tactic && f.tactic !== st.require.tactic) { UI.toast(`บทเรียนนี้ให้ลองใช้ ${TAC.attack[st.require.tactic].name}`); return undefined; }
      if (st.require.lead && !(f.heroes || []).length) { UI.toast('บทเรียนนี้ให้ผู้บัญชาการนำทัพ แตะชื่อในแถว "ผู้บัญชาการนำทัพ" ก่อน'); return undefined; }
      if (st.require.n) f.n = Math.min(st.require.n, R(f.from).troops - 1);
    }
    const out = confirm.apply(this, args);
    if (Tutorial.active && isAtk && !UI.form) { Tutorial.flags.battles++; refresh(); }
    return out;
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  const b = $('#btn-tutorial');
  if (!b) return;
  const done = Tutorial.doneSet().size, open = LESSONS.filter(l => !l.soon).length;
  b.innerHTML = `${icon('help')} ค่ายฝึกยุทธวิธี <small>บทเรียนสั้น ๆ ทีละเรื่อง${done ? ` · ผ่านแล้ว ${Math.min(done, open)}/${open} บท` : ' · เหมาะกับครั้งแรก'}</small>`;
  b.onclick = () => Tutorial.openList();
});
