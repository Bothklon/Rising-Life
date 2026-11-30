// โรงเรียนนายทัพ: บทเรียนสั้นแยกเป็นบท แต่ละบทจัดฉากบนแผนที่จริงด้วยกติกาจริง
// โลกถูกแช่แข็ง (AI ไม่เดิน · ไม่มีเหตุการณ์สุ่ม · บางบทล็อกผลสุ่ม) ทุกคนจึงเจอสถานการณ์เดียวกัน
// แต่ละขั้นรอให้ผู้เล่นทำจริง (done) หรือกด "ต่อไป" · ไม่แก้กติกาใน engine.js · บทเรียนไม่บันทึกทับเซฟจริง
'use strict';

/* global UI, G, R, F, REGION, META, THRONE_ID, TAC, Rng, newGame, revealIntel, isMobile, MapView, icon, $ */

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
  if (UI.sel === target) return { target: `[data-cmd="attack-from"][data-r="${from}"]`, text: `ในหัวข้อ "บุกจากเมืองของคุณ" กด ${rn(from)}` };
  return { target: `city:${target}`, text: `แตะ ${rn(target)} บนแผนที่` };
}

// ---------------------------------------------------------------- บทเรียน
// step: title · view() คืน { text, target } · next = ปุ่มต่อไป · done() = ทำสำเร็จ · finish = ขั้นสุดท้าย
// require = { tactic, n }: บังคับแผนบุก/จำนวนทหารตอนยืนยัน (ให้ผลการรบออกมาตามบท)
const LESSONS = [
  {
    id: 'basics', title: 'ก้าวแรก', minutes: 3,
    desc: 'แตะเมือง เกณฑ์ทหาร ตั้งแผนรับ ย้ายทัพ และจบฤดู',
    setup() {},
    steps: [
      {
        title: 'ยินดีต้อนรับสู่โรงเรียนนายทัพ', next: true,
        view: () => ({
          target: `city:${THRONE_ID}`,
          text: `คุณคือ<b>${F(G.player).leaderName}</b> ประมุขตระกูลอัศวาร ห้าตระกูลกำลังชิงบัลลังก์ ชนะได้ 3 ทาง:
            <ul><li>ครอง ${rn(THRONE_ID)} (กลางแผนที่) <b>${META.throneWinSeasons} ฤดูติดกัน</b></li><li>กำจัดตระกูลอื่นทั้งหมด</li><li>คะแนนสูงสุดเมื่อครบ ${META.maxYears} ปี</li></ul>
            ในบทเรียนนี้ ตระกูลอื่นจะยังไม่ขยับ ลองกดได้ตามสบาย`,
        }),
      },
      {
        title: 'ทรัพยากรและแต้มคำสั่ง', next: true,
        view: () => ({
          target: '#hud',
          text: `แถบบนคือ ${icon('coin')} ทอง ${icon('wheat')} เสบียง ${icon('scroll')} อิทธิพล ${icon('laurel')} ชื่อเสียง ${icon('troops')} ทหาร
            และ ${icon('bolt')} <b>แต้มคำสั่ง ฤดูละ ${META.apPerTurn} แต้ม</b> คำสั่งเกือบทุกอย่างใช้ 1 แต้ม
            ตัวเลขเขียว/แดงข้าง ๆ คือรายได้สุทธิของฤดูนี้${isMobile() ? ' (แตะแถบบนเพื่อดูครบทุกค่า)' : ''}`,
        }),
      },
      {
        title: 'เลือกเมือง', done: () => UI.sel === 'R03',
        view: () => ({ target: 'city:R03', text: `แตะเมือง ${rn('R03')} บนแผนที่ นี่คือเมืองหน้าด่านของคุณ ติดกับ ${rn('R12')} และ ${rn('R14')} ของขุนนางอิสระ` }),
      },
      {
        title: 'เกณฑ์ทหาร', done: () => R('R03').troops >= 280,
        view: () => (UI.sel !== 'R03'
          ? { target: 'city:R03', text: `แตะ ${rn('R03')} อีกครั้งเพื่อเปิดแผงของเมือง` }
          : { target: '[data-cmd="recruit"]', text: 'แผงเมืองบอกจำนวนทหาร กำแพง และความไม่สงบ กด <b>เกณฑ์ +80</b> เพื่อเพิ่มทหาร ใช้ทอง เสบียง และ 1 แต้ม (ความไม่สงบของเมืองจะเพิ่มขึ้นเล็กน้อย)' }),
      },
      {
        title: 'แผนรับประจำเมือง', done: () => R('R03').defenseStance !== 'hold',
        view: () => (UI.sel !== 'R03'
          ? { target: 'city:R03', text: `แตะ ${rn('R03')} เพื่อตั้งแผนรับ` }
          : { target: '[data-cmd="stance"][data-s="ambush"]', text: `แผนรับ<b>ไม่ใช้แต้ม</b> และจะมีผลตอนเมืองถูกบุก แต่ละแผนแพ้ทางกันเป็นวงกลม (บทที่ 2 จะได้ลองจริง) ลองเลือก ${tn('ambush')}` }),
      },
      {
        title: 'ย้ายทัพไปหน้าด่าน', done: () => R('R02').troops < 250,
        view: () => {
          if (UI.form && UI.form.type === 'move') return { target: '[data-cmd="form-go"]', text: 'เลื่อนเลือกจำนวนทหาร (เหลือไว้เฝ้าเมืองหลวงบ้างก็ได้) แล้วกด <b>ยืนยันการย้ายทัพ</b>' };
          if (UI.mode && UI.mode.type === 'move') return { target: 'city:R03', text: `แตะ ${rn('R03')} ที่มีวงกะพริบ เพื่อเลือกปลายทาง` };
          if (UI.sel === 'R02') return { target: '[data-cmd="move"]', text: 'กด <b>ย้ายทัพ</b>' };
          return { target: 'city:R02', text: `ก่อนบุก ควรรวมทหารไว้ที่เดียวกัน แตะเมืองหลวง ${rn('R02')} แล้วสั่งย้ายทัพไป ${rn('R03')}` };
        },
      },
      {
        title: 'จบฤดู', done: () => G.turn >= 2,
        view: () => ({
          target: '.btn-end',
          text: 'กด <b>จบฤดู</b> แต้มที่เหลือจะไม่สะสมไปฤดูหน้า ในเกมจริง ตระกูลอื่นจะเดินทัพต่อจากนี้ แล้วจึงคิดรายได้ ต้นฤดูใหม่จะมีข่าว และบางครั้งมี<b>เหตุการณ์สุ่ม</b>ให้เลือกทางแก้',
        }),
      },
      {
        title: 'จบบทที่ 1', finish: true,
        view: () => ({
          target: null,
          text: `ฤดู${G.turn === 2 ? 'คิมหันต์' : 'ใหม่'}มาถึงแล้ว ทองและเสบียงเพิ่มจากรายได้ และแต้มคำสั่งกลับมาเต็ม ${META.apPerTurn} แต้ม
            <ul><li><b>เหมันต์</b> (ฤดูที่ 4) ไร่นาไม่ให้ผลผลิต และทหารกินเสบียงเพิ่ม 50%</li><li>ถ้าสงสัยอะไร กด ${icon('gear')} เมนู → <b>วิธีเล่น</b></li></ul>
            บทถัดไปจะได้ลองบุกจริง`,
        }),
      },
    ],
  },
  {
    id: 'combat', title: 'ศิลปะการรบ', minutes: 4,
    desc: 'แผนบุก 3 แบบ ชนะทางหรือแพ้ทางแผนรับ 3 แบบ ได้ลองแพ้ก่อนชนะ',
    fixedRng: true, // ผลสุ่มกลาง ๆ ทุกครั้ง ศึกในบทจึงออกตามที่เขียนไว้
    setup() {
      Object.assign(R('R03'), { troops: 600 });
      Object.assign(R('R02'), { troops: 300 });
      Object.assign(R('R12'), { owner: 'silathan', troops: 280, wall: 0, defenseStance: 'ambush' });
      Object.assign(R('R14'), { owner: 'ploengsuriya', troops: 220, wall: 1, defenseStance: 'hold' });
      revealIntel(G.player, 'R12', 3); revealIntel(G.player, 'R14', 3);
    },
    steps: [
      {
        title: 'สายลับรายงานแล้ว', next: true,
        view: () => ({
          target: 'city:R12',
          text: `ศัตรูยึด ${rn('R12')} และ ${rn('R14')} ไว้ สายลับของคุณรายงานแผนรับมาแล้ว (ดูได้จากไอคอนข้างเมือง)
            <ul><li>${rn('R12')}: ${tn('ambush')}</li><li>${rn('R14')}: ${tn('hold')}</li></ul>
            แผนบุกแต่ละแบบชนะทางหรือแพ้ทางแผนรับเหล่านี้ บทนี้จะได้ลองทั้ง 3 แบบ`,
        }),
      },
      {
        title: 'ลองโหมตีใส่ซุ่ม', require: { tactic: 'assault', n: 300 }, done: () => Tutorial.flags.battles >= 1,
        view: () => attackFlow('R03', 'R12', 'assault',
          `ลองบุก ${rn('R12')} ด้วย ${tn('assault')} 300 นาย (บทเรียนตั้งจำนวนให้แล้ว) ป้ายบนปุ่มแผนบุกจะบอกว่า <b>แพ้ทาง</b> ซุ่มตีสวน เพราะทัพที่บุกตรง ๆ จะถูกซุ่มโจมตีจากด้านข้าง`),
      },
      {
        title: 'แพ้ทาง!', next: true,
        view: () => ({
          target: 'city:R12',
          text: `โหมตีเจอซุ่มตีสวน ทหารเราเสียหนักและยึดเมืองไม่ได้ แต่ศัตรูก็บาดเจ็บไปส่วนหนึ่ง (ตอนนี้เหลือ ${R('R12').troops} นาย)
            <br>ก่อนบุกจึงควรรู้แผนรับของศัตรู จะส่งสายลับไปดู หรือเดาจากนิสัยตระกูลก็ได้`,
        }),
      },
      {
        title: 'ตีโอบชนะทางซุ่ม', require: { tactic: 'flank' }, done: () => R('R12').owner === G.player,
        view: () => attackFlow('R03', 'R12', 'flank',
          `บุก ${rn('R12')} อีกครั้งด้วย ${tn('flank')} ซึ่ง<b>ชนะทาง</b>ซุ่มตีสวน เพราะทัพแยกอ้อมไปตีกองซุ่มจากด้านหลัง ส่งทหารเกือบทั้งหมดได้เลย`),
      },
      {
        title: 'ยึดได้!', next: true,
        view: () => ({
          target: 'city:R12',
          text: `${rn('R12')} เป็นของคุณแล้ว เลือกแผนถูกทางทำให้เสียทหารน้อยลงมาก
            <br>อย่าลืมว่าตีโอบก็<b>แพ้ทาง</b>${tn('hold')} ถ้าเจอเมืองที่ปักหลัก ต้องใช้แผนอื่น`,
        }),
      },
      {
        title: 'ล้อมเมืองที่ปักหลัก', require: { tactic: 'siege' }, done: () => Tutorial.flags.battles >= 3,
        view: () => attackFlow('R02', 'R14', 'siege',
          `${rn('R14')} ตั้ง${tn('hold')} ลองบุกจาก ${rn('R02')} ด้วย ${tn('siege')} ซึ่งชนะทางปักหลัก`),
      },
      {
        title: 'ล้อมได้เสบียง ไม่ได้เมือง', next: true,
        view: () => ({
          target: 'city:R14',
          text: `การล้อมสำเร็จ แต่<b>ไม่ได้ยึดเมือง</b> ทัพเผาเสบียงศัตรู ทำให้เมืองวุ่นวาย และทำป้อมพัง แล้วถอยกลับเมืองเดิม
            <br>ถ้าอยากได้เมืองที่ปักหลัก ให้ใช้ ${tn('assault')} พร้อมทหารที่มากกว่าชัดเจน`,
        }),
      },
      {
        title: 'จบบทที่ 2', finish: true,
        view: () => ({
          target: null,
          text: `สรุปวงจรแพ้ทาง:
            <ul><li>${tn('flank')} ชนะทาง ${tn('ambush')}</li><li>${tn('ambush')} ชนะทาง ${tn('assault')} และ ${tn('siege')}</li>
            <li>${tn('siege')} ชนะทาง ${tn('hold')} (แต่ไม่ได้เมือง)</li><li>${tn('hold')} ชนะทาง ${tn('flank')}</li>
            <li>${tn('scorched')}: ฝ่ายรับถอยหนีแล้วเผาเมือง ใครโหมตีเข้าไปจะติดกับดักไฟ</li></ul>`,
        }),
      },
    ],
  },
  { id: 'defense', title: 'ตั้งรับ', soon: true, desc: 'ศัตรูประกาศจะบุก ต้องเดาแผนบุกแล้วตั้งแผนรับให้ถูกทาง' },
  { id: 'winter', title: 'เหมันต์และสายเสบียง', soon: true, desc: 'เสบียงใกล้หมดก่อนหน้าหนาว และมีเมืองถูกตัดขาด' },
  { id: 'throne', title: 'ชิงบัลลังก์', soon: true, desc: 'ยึดนครบัลลังก์และรักษาไว้ขณะที่ทุกตระกูลรุม' },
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
      iconName: 'help', title: 'โรงเรียนนายทัพ', sub: 'บทเรียนสั้น ๆ บนแผนที่จริง เล่นบทไหนก่อนก็ได้', wide: true,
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
    newGame('asawar', 'easy');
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
    for (let st = steps[Tutorial.step]; st && st.done && st.done() && Tutorial.step < steps.length - 1; st = steps[Tutorial.step]) {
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
        iconName: 'help', title: 'ออกจากบทเรียน?', html: '<p>กลับไปหน้าแรก จะเริ่มบทนี้ใหม่ได้จากปุ่มโรงเรียนนายทัพ</p>',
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
      if (f.tactic !== st.require.tactic) { UI.toast(`บทเรียนนี้ให้ลองใช้ ${TAC.attack[st.require.tactic].name}`); return undefined; }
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
  b.innerHTML = `${icon('help')} โรงเรียนนายทัพ <small>บทเรียนสั้น ๆ ทีละเรื่อง${done ? ` · ผ่านแล้ว ${Math.min(done, open)}/${open} บท` : ' · เหมาะกับครั้งแรก'}</small>`;
  b.onclick = () => Tutorial.openList();
});
