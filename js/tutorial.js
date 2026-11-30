// บทเรียนสอนเล่น: เล่นจริง 2 ฤดูกับตระกูลอัศวาร (ระดับง่าย) โดยมีการ์ดผู้ช่วยบอกทีละขั้น
// แต่ละขั้นรอให้ผู้เล่นทำจริง (done) หรือกด "ต่อไป" ถ้าเป็นขั้นอธิบาย · ไม่แตะกติกาใน engine.js
// เกมบทเรียนไม่บันทึกทับเซฟจริง (G.tutorial) จนกว่าผู้เล่นจะเลือกเล่นต่อหลังจบบทเรียน
'use strict';

/* global UI, G, R, F, REGION, META, THRONE_ID, newGame, isMobile, MapView, icon, $ */

const TUT_FACTION = 'asawar';
const TUT_CAPITAL = 'R02', TUT_FRONT = 'R03', TUT_TARGET = 'R12';
const rn = id => `<b>${REGION[id].name}</b>`;

// แต่ละขั้น: turn = ฤดูที่ขั้นนี้อยู่ · view() คืน { text, target } ตามสถานะตอนนั้น
// target: 'city:R03' = เมืองบนแผนที่ · อื่น ๆ = CSS selector · next = มีปุ่มต่อไป · done() = ทำสำเร็จแล้ว
const TUT_STEPS = [
  {
    turn: 1, title: 'ยินดีต้อนรับสู่สนามรบ', next: true,
    view: () => ({
      target: `city:${THRONE_ID}`,
      text: `คุณคือ<b>${F(TUT_FACTION).leaderName}</b> ประมุขตระกูลอัศวาร ห้าตระกูลกำลังชิงบัลลังก์ ชนะได้ 3 ทาง:
        <ul><li>ครอง ${rn(THRONE_ID)} (กลางแผนที่) <b>${META.throneWinSeasons} ฤดูติดกัน</b></li><li>กำจัดตระกูลอื่นทั้งหมด</li><li>คะแนนสูงสุดเมื่อครบ ${META.maxYears} ปี</li></ul>
        บทเรียนนี้เล่นจริง 2 ฤดูในระดับง่าย ช่วงแรกศัตรูยังไม่บุกคุณ`,
    }),
  },
  {
    turn: 1, title: 'ทรัพยากรและแต้มคำสั่ง', next: true,
    view: () => ({
      target: '#hud',
      text: `แถบบนคือ ${icon('coin')} ทอง ${icon('wheat')} เสบียง ${icon('scroll')} อิทธิพล ${icon('laurel')} ชื่อเสียง ${icon('troops')} ทหาร
        และ ${icon('bolt')} <b>แต้มคำสั่ง ฤดูละ ${META.apPerTurn} แต้ม</b> คำสั่งเกือบทุกอย่างใช้ 1 แต้ม
        ตัวเลขเขียว/แดงข้าง ๆ คือรายได้สุทธิของฤดูนี้${isMobile() ? ' (แตะแถบบนเพื่อดูครบทุกค่า)' : ''}`,
    }),
  },
  {
    turn: 1, title: 'เลือกเมือง', done: () => UI.sel === TUT_FRONT,
    view: () => ({
      target: `city:${TUT_FRONT}`,
      text: `แตะเมือง ${rn(TUT_FRONT)} บนแผนที่ นี่คือเมืองหน้าด่านของคุณ ติดกับ ${rn(TUT_TARGET)} และ ${rn('R14')} ซึ่งเป็นของขุนนางอิสระ`,
    }),
  },
  {
    turn: 1, title: 'เกณฑ์ทหาร', done: () => R(TUT_FRONT).troops >= 280,
    view: () => (UI.sel !== TUT_FRONT
      ? { target: `city:${TUT_FRONT}`, text: `แตะ ${rn(TUT_FRONT)} อีกครั้งเพื่อเปิดแผงของเมือง` }
      : { target: '[data-cmd="recruit"]', text: `แผงเมืองบอกจำนวนทหาร กำแพง และความไม่สงบ กด <b>เกณฑ์ +80</b> เพื่อเพิ่มทหาร ใช้ทอง เสบียง และ 1 แต้ม (ความไม่สงบของเมืองจะเพิ่มขึ้นเล็กน้อย)` }),
  },
  {
    turn: 1, title: 'แผนรับประจำเมือง', done: () => R(TUT_FRONT).defenseStance !== 'hold',
    view: () => (UI.sel !== TUT_FRONT
      ? { target: `city:${TUT_FRONT}`, text: `แตะ ${rn(TUT_FRONT)} เพื่อตั้งแผนรับ` }
      : { target: '[data-cmd="stance"][data-s="ambush"]', text: `แผนรับ<b>ไม่ใช้แต้ม</b> และจะมีผลตอนเมืองถูกบุก แต่ละแผนแพ้ทางกันเป็นวงกลม:
          <ul><li>ปักหลัก ชนะทาง ตีโอบ</li><li>ซุ่มตีสวน ชนะทาง โหมตี และ ล้อม</li><li>ทิ้งเมือง ถอยหนีแล้วเผาเสบียง</li></ul>ลองเลือก <b>ซุ่มตีสวน</b>` }),
  },
  {
    turn: 1, title: 'ย้ายทัพไปหน้าด่าน', done: () => R(TUT_CAPITAL).troops < 250,
    view: () => {
      if (UI.form && UI.form.type === 'move') return { target: '[data-cmd="form-go"]', text: 'เลื่อนเลือกจำนวนทหาร (เหลือไว้เฝ้าเมืองหลวงบ้างก็ได้) แล้วกด <b>ยืนยันการย้ายทัพ</b>' };
      if (UI.mode && UI.mode.type === 'move') return { target: `city:${TUT_FRONT}`, text: `แตะ ${rn(TUT_FRONT)} ที่มีวงกะพริบ เพื่อเลือกปลายทาง` };
      if (UI.sel === TUT_CAPITAL) return { target: '[data-cmd="move"]', text: 'กด <b>ย้ายทัพ</b>' };
      return { target: `city:${TUT_CAPITAL}`, text: `ก่อนบุก ควรรวมทหารไว้ที่เดียวกัน แตะเมืองหลวง ${rn(TUT_CAPITAL)} แล้วสั่งย้ายทัพไป ${rn(TUT_FRONT)}` };
    },
  },
  {
    turn: 1, title: 'จบฤดู', done: () => G.turn >= 2,
    view: () => ({
      target: '.btn-end',
      text: `กด <b>จบฤดู</b> แต้มที่เหลือจะไม่สะสมไปฤดูหน้า หลังจากนั้นตระกูลอื่นจะเดินทัพ แล้วจึงคิดรายได้ ต้นฤดูใหม่จะมีข่าว และบางครั้งมี<b>เหตุการณ์สุ่ม</b>ให้เลือกทางแก้`,
    }),
  },
  {
    turn: 2, title: 'หมอกสงคราม', done: () => UI.sel === TUT_TARGET || (UI.form && UI.form.to === TUT_TARGET),
    view: () => ({
      target: `city:${TUT_TARGET}`,
      text: `ฤดูที่ 2 แล้ว คุณเห็นเมืองของตัวเองชัดทุกอย่าง แต่เมืองที่ติดชายแดนจะเห็นแค่<b>ขนาดทัพคร่าว ๆ</b> (น้อย · กลาง · ใหญ่ · มหึมา) ส่วนเมืองไกลเป็น <b>?</b> ถ้าอยากรู้ตัวเลขจริงให้ส่งสายลับสอดแนม
        <br>แตะ ${rn(TUT_TARGET)} ซึ่งเป็นเมืองเสบียงอุดมของขุนนางอิสระ`,
    }),
  },
  {
    turn: 2, title: 'เตรียมบุก', done: () => UI.form && UI.form.type === 'attack' && UI.form.to === TUT_TARGET,
    view: () => (UI.sel !== TUT_TARGET
      ? { target: `city:${TUT_TARGET}`, text: `แตะ ${rn(TUT_TARGET)}` }
      : { target: `[data-cmd="attack-from"][data-r="${TUT_FRONT}"]`, text: `ในหัวข้อ "บุกจากเมืองของคุณ" ป้ายสีบอกโอกาสชนะคร่าว ๆ กด ${rn(TUT_FRONT)} เพื่อเปิดหน้าบุก` }),
  },
  {
    turn: 2, title: 'เลือกแผนบุก', next: true, skipIf: () => R(TUT_TARGET).owner === G.player,
    view: () => ({
      target: '[data-cmd="tactic"]',
      text: `แผนบุกแพ้ทางกับแผนรับ:
        <ul><li>โหมตี ชนะง่ายถ้าทหารมาก แต่แพ้ทางซุ่มตีสวน</li><li>ตีโอบ ชนะทางซุ่ม แต่แพ้ทางปักหลัก</li><li>ล้อม ชนะทางปักหลัก แต่<b>แค่เผาเสบียง ไม่ได้เมือง</b></li></ul>
        ขุนนางอิสระ<b>ปักหลักเสมอ</b> ถ้าอยากได้เมืองให้ใช้ <b>โหมตี</b> ซึ่งสูสีกับปักหลัก แต่ทหารเรามีเกือบเท่าตัว`,
    }),
  },
  {
    turn: 2, title: 'ยืนยันการบุก', done: () => Tutorial.flags.battle,
    view: () => (UI.form && UI.form.type === 'attack'
      ? { target: '[data-cmd="form-go"]', text: 'ดูกราฟพลังรบด้านล่าง ส่งทหารเกือบทั้งหมด แล้วกด <b>ยืนยันการบุก</b>' }
      : { target: `city:${TUT_TARGET}`, text: `เปิดหน้าบุกอีกครั้ง: แตะ ${rn(TUT_TARGET)} แล้วกด ${rn(TUT_FRONT)}` }),
  },
  {
    turn: 2, title: 'ผลการรบ', next: true,
    view: () => (R(TUT_TARGET).owner === G.player
      ? { target: `city:${TUT_TARGET}`, text: `ยึดได้แล้ว! ได้ทองปล้นด้วย ข้อควรรู้:<ul><li>เมืองที่เพิ่งยึดได้ บุกหรือย้ายทัพต่อในฤดูเดียวกันไม่ได้</li><li>เมืองที่ลากเส้นกลับเมืองหลวงไม่ได้จะ<b>ถูกตัดขาด</b> ผลผลิตเหลือครึ่งเดียวและเกณฑ์ทหารไม่ได้</li></ul>` }
      : { target: `city:${TUT_TARGET}`, text: 'ศึกนี้ไม่สำเร็จ ไม่เป็นไร ลองดูรายงานการรบว่าพลังรบต่างกันเท่าไร คราวหน้ารวมทัพให้มากกว่านี้ หรือส่งสายลับไปดูก่อน' }),
  },
  {
    turn: 2, title: 'ราชสำนักและแผนลับ', done: () => Tutorial.flags.court || Tutorial.flags.plot,
    view: () => ({
      target: isMobile() ? '[data-q="court"]' : '#t-court',
      text: `${icon('court')} <b>ราชสำนัก</b> ใช้เจรจาพันธมิตร (มีได้ 2 ตระกูล) ส่งบรรณาการ และอภิเษกสมรส
        <br>${icon('eye')} <b>แผนลับ</b> ใช้สอดแนม เผายุ้งฉาง ลอบสังหาร แต่แผนสายทำลายทำให้ชื่อเสียงตก ถ้าตกถึง −40 จะกลายเป็นทรราช
        <br>ลองกดเปิด <b>ราชสำนัก</b> ดู`,
    }),
  },
  {
    turn: 2, title: 'เตรียมตัวรับเหมันต์', next: true,
    view: () => ({
      target: null,
      text: `<ul><li><b>เหมันต์</b> (ฤดูที่ 4 ของทุกปี) ไร่นาไม่ให้ผลผลิต และทหารกินเสบียงเพิ่ม 50% ควรสะสมเสบียงไว้ตั้งแต่ใบไม้ร่วง</li>
        <li><b>ความไม่สงบ</b> สูงเกินไปจะเกิดกบฏ จัดงานเลี้ยงช่วยให้ลดลงได้</li>
        <li>ถ้าสงสัยอะไรเพิ่ม กดปุ่ม ${icon('gear')} เมนู แล้วเลือก <b>วิธีเล่น</b> เพื่อดูสรุปกติกาทั้งหมด</li></ul>`,
    }),
  },
  {
    turn: 2, title: 'จบบทเรียน', finish: true,
    view: () => ({ target: null, text: 'คุณพร้อมชิงบัลลังก์แล้ว จะเล่นเกมนี้ต่อในระดับง่ายก็ได้ หรือกลับไปเลือกตระกูลและระดับความยากเพื่อเริ่มเกมจริง' }),
  },
];

const Tutorial = {
  active: false,
  step: 0,
  min: false,
  flags: {},

  start() {
    newGame(TUT_FACTION, 'easy');
    G.tutorial = true;
    Tutorial.active = true; Tutorial.step = 0; Tutorial.min = false; Tutorial.flags = {};
    document.body.classList.add('tut-on');
    UI.enterGame();
    Tutorial.update();
  },

  stop(keepPlaying) {
    Tutorial.active = false;
    document.body.classList.remove('tut-on');
    Tutorial.clearTarget();
    const box = $('#tut');
    if (box) box.classList.add('hidden');
    if (keepPlaying) { G.tutorial = false; UI.toast('จบบทเรียน เกมนี้จะบันทึกอัตโนมัติตั้งแต่ฤดูหน้า'); } else location.reload();
  },

  go(i) {
    Tutorial.step = Math.min(i, TUT_STEPS.length - 1);
    Tutorial._focused = null;
    Tutorial.update();
  },

  // ถ้าผู้เล่นจบฤดูไปก่อนทำครบ ให้ข้ามไปขั้นแรกของฤดูปัจจุบัน
  sync() {
    let changed = true;
    while (changed) {
      changed = false;
      const st = TUT_STEPS[Tutorial.step];
      if (!st) return;
      if (st.turn < G.turn) {
        const j = TUT_STEPS.findIndex(s => s.turn >= G.turn);
        Tutorial.step = j < 0 ? TUT_STEPS.length - 1 : j; changed = true; continue;
      }
      if ((st.done && st.done()) || (st.skipIf && st.skipIf())) { Tutorial.step++; Tutorial._focused = null; changed = true; }
    }
  },

  clearTarget() {
    document.querySelectorAll('.tut-target').forEach(el => el.classList.remove('tut-target'));
  },

  applyTarget(target) {
    Tutorial.clearTarget();
    if (!target) return;
    if (target.startsWith('city:')) {
      const rid = target.slice(5);
      document.querySelectorAll(`.city[data-r="${rid}"]`).forEach(el => el.classList.add('tut-target'));
      // เลื่อนแผนที่ไปหาเมืองครั้งเดียวต่อขั้น (มือถือจอแคบ เมืองอาจอยู่นอกจอ)
      // และพับแผงคำสั่งลงให้เห็นแผนที่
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
    const st = TUT_STEPS[Tutorial.step];
    let box = $('#tut');
    if (!box) {
      $('#game').insertAdjacentHTML('beforeend', '<div id="tut" class="tut" role="dialog" aria-live="polite" aria-label="บทเรียนสอนเล่น"></div>');
      box = $('#tut');
    }
    // ซ่อนการ์ดระหว่างที่มีหน้าต่างเด้ง (ข่าว เหตุการณ์ รายงานการรบ) แล้วค่อยกลับมา
    const hide = !!UI.current;
    box.classList.toggle('hidden', hide);
    if (hide) { Tutorial.clearTarget(); return; }
    const v = st.view();
    const n = Tutorial.step + 1, total = TUT_STEPS.length;
    const actions = st.finish
      ? `<button class="btn" type="button" data-tut="real">เริ่มเกมจริง</button><button class="btn btn-primary" type="button" data-tut="keep">เล่นเกมนี้ต่อ</button>`
      : `${st.next ? '' : '<button class="btn btn-sm btn-ghost" type="button" data-tut="skip" title="ข้ามขั้นนี้">ข้ามขั้น</button>'}
         ${st.next ? '<button class="btn btn-primary" type="button" data-tut="next">ต่อไป</button>' : '<span class="tut-wait">รอคุณทำตาม…</span>'}`;
    box.classList.toggle('min', Tutorial.min);
    box.innerHTML = `
      <div class="tut-head">
        <span class="tut-step">บทเรียน ${n}/${total}</span>
        <b class="tut-title">${st.title}</b>
        <button class="btn icon-btn tut-x" type="button" data-tut="min" aria-label="${Tutorial.min ? 'ขยายบทเรียน' : 'ย่อบทเรียน'}" aria-expanded="${!Tutorial.min}">${Tutorial.min ? '+' : '−'}</button>
      </div>
      <div class="tut-bar"><i style="width:${(n / total) * 100}%"></i></div>
      <div class="tut-body">${v.text}</div>
      <div class="tut-actions">
        ${st.finish ? '' : '<button class="btn btn-sm btn-ghost" type="button" data-tut="quit">ออกจากบทเรียน</button>'}
        <span style="flex:1"></span>${actions}
      </div>`;
    const act = {
      next: () => Tutorial.go(Tutorial.step + 1),
      skip: () => Tutorial.go(Tutorial.step + 1),
      min: () => { Tutorial.min = !Tutorial.min; Tutorial.update(); },
      keep: () => Tutorial.stop(true),
      real: () => Tutorial.stop(false),
      quit: () => {
        UI.modal({
          iconName: 'help', title: 'ออกจากบทเรียน?', html: '<p>จะเล่นเกมนี้ต่อเองโดยไม่มีคำแนะนำ หรือกลับไปหน้าแรกเพื่อเริ่มเกมจริง</p>',
          buttons: [{ label: 'ทำบทเรียนต่อ' }, { label: 'กลับหน้าแรก', onClick: () => Tutorial.stop(false) }, { label: 'เล่นเกมนี้ต่อ', kind: 'primary', onClick: () => Tutorial.stop(true) }],
        });
      },
    };
    box.querySelectorAll('[data-tut]').forEach(b => { b.onclick = () => act[b.dataset.tut](); });
    document.documentElement.style.setProperty('--tut-h', `${box.offsetHeight}px`);
    Tutorial.applyTarget(v.target);
  },
};

// เกาะเข้ากับ UI เดิมโดยไม่แก้ตรรกะข้างใน: หลังวาดหน้าจอใหม่ / ปิดหน้าต่าง / เปิดราชสำนัก / รบเสร็จ
(() => {
  const wrap = (name, before, after) => {
    const orig = UI[name];
    UI[name] = function (...args) {
      if (before) before(...args);
      const out = orig.apply(this, args);
      if (after) after(...args);
      return out;
    };
  };
  const refresh = () => { if (Tutorial.active) Tutorial.update(); };
  wrap('render', null, refresh);
  wrap('modal', null, refresh);
  wrap('closeModal', null, refresh);
  wrap('openCourt', () => { Tutorial.flags.court = true; });
  wrap('openIntrigue', () => { Tutorial.flags.plot = true; });
  // นับว่าบุกแล้วตั้งแต่กดยืนยัน (รายงานการรบจะเด้งตามหลังแอนิเมชัน)
  wrap('confirmForm', () => { Tutorial._attacking = !!(UI.form && UI.form.type === 'attack'); }, () => { if (Tutorial._attacking && !UI.form) Tutorial.flags.battle = true; refresh(); });
})();

document.addEventListener('DOMContentLoaded', () => {
  const b = $('#btn-tutorial');
  if (b) {
    b.innerHTML = `${icon('help')} สอนเล่น <small>เล่นจริง 2 ฤดูพร้อมคำแนะนำ · เหมาะกับครั้งแรก</small>`;
    b.onclick = () => Tutorial.start();
  }
});
