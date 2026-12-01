// โรงเรียนนายทัพ: บทเรียนสั้นแยกเป็นบท แต่ละบทจัดฉากบนแผนที่จริงด้วยกติกาจริง
// โลกถูกแช่แข็ง (AI ไม่เดิน · ไม่มีเหตุการณ์สุ่ม · บางบทล็อกผลสุ่ม) ทุกคนจึงเจอสถานการณ์เดียวกัน
// แต่ละขั้นรอให้ผู้เล่นทำจริง (done) หรือกด "ต่อไป" · ไม่แก้กติกาใน engine.js · บทเรียนไม่บันทึกทับเซฟจริง
'use strict';

/* global UI, G, R, F, REGION, META, THRONE_ID, TAC, ADV, Rng, newGame, revealIntel, updateSupplyLines, incomeOf, isMobile, MapView, icon, $ */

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
        view: () => ({ target: 'city:R03', text: `แตะเมือง ${rn('R03')} บนแผนที่ นี่คือเมืองหน้าด่านของคุณ ติดกับ ${rn('R12')} และ ${rn('R14')} ของลอร์ดอิสระ` }),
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
            <li>${tn('scorched')}: ฝ่ายรับถอยแล้วเผาเมือง ผู้บุกติดกับดักไฟ (โหมตีหนักสุด) แล้วโดนตีกลับทันที</li></ul>`,
        }),
      },
    ],
  },
  {
    id: 'defense', title: 'ตั้งรับ', minutes: 4,
    desc: 'สายลับบอกว่าศัตรูจะบุกด้วยแผนไหน ต้องตั้งแผนรับให้ชนะทาง',
    fixedRng: true,
    setup() {
      Object.assign(R('R03'), { troops: 300, wall: 1 });
      Object.assign(R('R12'), { owner: 'silathan', troops: 400, wall: 0 });
      Object.assign(R('R14'), { owner: 'ploengsuriya', troops: 510, wall: 1 });
      revealIntel(G.player, 'R12', 3); revealIntel(G.player, 'R14', 3);
      G.lesson.attacks = [
        { turn: 1, by: 'silathan', from: 'R12', to: 'R03', n: 385, tactic: 'assault' },
        { turn: 2, by: 'ploengsuriya', from: 'R14', to: 'R03', n: 450, tactic: 'flank' },
      ];
    },
    steps: [
      {
        title: 'ข่าวด่วนจากสายลับ', next: true,
        view: () => ({
          target: 'city:R12',
          text: `ศิลาธารรวมทัพ 400 นายไว้ที่ ${rn('R12')} และจะ<b>${TAC.attack.assault.name}</b>ใส่ ${rn('R03')} ตอนจบฤดูนี้
            <br>ฝ่ายเรามีทหาร 300 นาย กำแพง 1 ระดับ ถ้าตั้งรับธรรมดาจะต้านไม่อยู่ ต้องเลือกแผนรับที่<b>ชนะทาง</b>โหมตี`,
        }),
      },
      {
        title: 'ตั้งซุ่มรับโหมตี', done: () => R('R03').defenseStance === 'ambush',
        view: () => (UI.sel !== 'R03'
          ? { target: 'city:R03', text: `แตะ ${rn('R03')}` }
          : { target: '[data-cmd="stance"][data-s="ambush"]', text: `เลือก ${tn('ambush')} ซึ่งชนะทางโหมตี เพราะทัพที่บุกตรงเข้ามาจะถูกซุ่มตีด้านข้าง แผนรับ<b>ไม่ใช้แต้ม</b>` }),
      },
      {
        title: 'รอรับศึก', done: () => G.turn >= 2,
        view: () => ({ target: '.btn-end', text: 'กด <b>จบฤดู</b> ศิลาธารจะบุกเข้ามา ผลการรบจะอยู่ในข่าวต้นฤดูหน้า' }),
      },
      {
        title: 'ผลการตั้งรับ', next: true,
        view: () => (R('R03').owner === G.player
          ? { target: 'city:R03', text: `ต้านได้! ซุ่มตีสวนทำให้ทัพโหมตีของศิลาธารแตกพ่าย ${rn('R03')} เหลือทหาร ${R('R03').troops} นาย
              <br>ถ้าตั้งปักหลักไว้ เมืองนี้จะแตก เพราะโหมตีไม่แพ้ทางปักหลัก` }
          : { target: 'city:R03', text: `${rn('R03')} แตกแล้ว ถ้าตั้ง ${tn('ambush')} ไว้จะต้านได้ ลองเริ่มบทนี้ใหม่จากโรงเรียนนายทัพได้` }),
      },
      {
        title: 'ศัตรูก็อ่านทางเรา', skipIf: () => R('R03').owner !== G.player, done: () => R('R02').troops < 250,
        view: () => {
          const intro = `เพลิงสุริยาเห็นว่าเราซุ่ม จึงเตรียม<b>${TAC.attack.flank.name}</b> 450 นายจาก ${rn('R14')} ทหารเราเหลือน้อย ต้องเสริมก่อน`;
          if (UI.form && UI.form.type === 'move') return { target: '[data-cmd="form-go"]', text: 'ส่งทหารเกือบทั้งหมดแล้วกด <b>ยืนยันการย้ายทัพ</b>' };
          if (UI.mode && UI.mode.type === 'move') return { target: 'city:R03', text: `แตะ ${rn('R03')} ที่มีวงกะพริบ` };
          if (UI.sel === 'R02') return { target: '[data-cmd="move"]', text: `${intro}<br>กด <b>ย้ายทัพ</b>` };
          return { target: 'city:R02', text: `${intro}<br>แตะ ${rn('R02')} แล้วย้ายทัพไป ${rn('R03')}` };
        },
      },
      {
        title: 'เปลี่ยนเป็นปักหลัก', skipIf: () => R('R03').owner !== G.player, done: () => R('R03').defenseStance === 'hold',
        view: () => (UI.sel !== 'R03'
          ? { target: 'city:R03', text: `แตะ ${rn('R03')} เพื่อเปลี่ยนแผนรับ` }
          : { target: '[data-cmd="stance"][data-s="hold"]', text: `${tn('flank')} <b>ชนะทาง</b>ซุ่มตีสวน ถ้ายังซุ่มอยู่เมืองจะแตก เลือก ${tn('hold')} ซึ่งชนะทางตีโอบ (และได้ประโยชน์จากกำแพงเต็มที่)` }),
      },
      {
        title: 'รอรับศึกรอบสอง', skipIf: () => R('R03').owner !== G.player, done: () => G.turn >= 3,
        view: () => ({ target: '.btn-end', text: 'กด <b>จบฤดู</b>' }),
      },
      {
        title: 'ผลรอบสอง', next: true, skipIf: () => G.turn < 3,
        view: () => ({
          target: 'city:R03',
          text: R('R03').owner === G.player
            ? `ต้านได้อีกครั้ง! ปักหลักหลังกำแพงหยุดทัพตีโอบได้ ${rn('R03')} เหลือทหาร ${R('R03').troops} นาย`
            : `${rn('R03')} แตก ถ้าตั้ง ${tn('hold')} พร้อมทหารเสริมจะต้านได้`,
        }),
      },
      {
        title: 'จบบทที่ 3', finish: true,
        view: () => ({
          target: null,
          text: `ในเกมจริงไม่มีใครบอกแผนบุกให้ ต้องอ่านเอง:
            <ul><li><b>ส่งสายลับ</b>ส่องเมืองศัตรูที่ติดชายแดน จะเห็นจำนวนทหารจริง</li><li><b>ดูนิสัยตระกูล</b> แผงเมืองศัตรูบอกว่าตระกูลนั้นชอบแผนแบบไหน</li>
            <li>ศัตรูก็เห็นแผนรับของเราเมื่อเคยปะทะกัน จึงควรเปลี่ยนแผนไม่ให้อ่านทางออก</li><li>ถ้าสู้ไม่ไหวจริง ๆ ${tn('scorched')} ถอยทหารไปเมืองข้างเคียงได้</li></ul>`,
        }),
      },
    ],
  },
  {
    id: 'winter', title: 'เหมันต์และสายเสบียง', minutes: 4,
    desc: 'เสบียงใกล้หมดก่อนหน้าหนาว และมีเมืองถูกตัดขาดจากเมืองหลวง',
    fixedRng: true,
    setup() {
      G.turn = 3; // ใบไม้ร่วง ปีที่ 1
      Object.assign(R('R02'), { troops: 150 });
      Object.assign(R('R03'), { owner: 'silathan', troops: 120, wall: 0, defenseStance: 'hold' });
      Object.assign(R('R12'), { owner: G.player, troops: 320, wall: 0 });
      F(G.player).food = 10; F(G.player).gold = 150;
      revealIntel(G.player, 'R03', 3);
      updateSupplyLines();
    },
    steps: [
      {
        title: 'ใบไม้ร่วง: เสบียงวิกฤต', next: true,
        view: () => ({
          target: '.res-food',
          text: `เหลือเสบียง <b>${F(G.player).food}</b> และได้สุทธิแค่ <b>${incomeOf(G.player).food >= 0 ? '+' : ''}${incomeOf(G.player).food}</b> ต่อฤดู
            <br>ฤดูหน้าคือ<b>เหมันต์</b> ไร่นาไม่ให้ผลผลิตเลย และทหารกินเสบียงเพิ่ม 50% ถ้าเสบียงหมด ทหารจะหนีทัพและเมืองจะวุ่นวาย`,
        }),
      },
      {
        title: 'เมืองถูกตัดขาด', done: () => UI.sel === 'R12',
        view: () => ({
          target: 'city:R12',
          text: `ศิลาธารยึด ${rn('R03')} ไว้ ทำให้ ${rn('R12')} ลากเส้นกลับเมืองหลวงไม่ได้ แตะ ${rn('R12')} เพื่อดูผล`,
        }),
      },
      {
        title: 'ยึดเส้นทางคืน', require: { tactic: 'assault' }, done: () => R('R03').owner === G.player,
        view: () => attackFlow('R12', 'R03', 'assault',
          `เมืองที่ <b>${icon('chainBroken')} ถูกตัดขาด</b> ได้ผลผลิตครึ่งเดียว เกณฑ์ทหารไม่ได้ ความไม่สงบเพิ่มทุกฤดู และหน้าหนาวทหารอดตาย 15%
            <br>บุก ${rn('R03')} จาก ${rn('R12')} ด้วย ${tn('assault')} (ศัตรูปักหลัก ซึ่งไม่ได้ชนะทางโหมตี และเรามีทหารมากกว่าเกือบสามเท่า)`),
      },
      {
        title: 'สายเสบียงกลับมาแล้ว', next: true,
        view: () => ({
          target: '.res-food',
          text: `${rn('R12')} ต่อกลับเมืองหลวงได้แล้ว และ ${rn('R03')} ก็ให้ผลผลิตด้วย เสบียงสุทธิตอนนี้ <b>${incomeOf(G.player).food >= 0 ? '+' : ''}${incomeOf(G.player).food}</b> ต่อฤดู
            <br>ใบไม้ร่วงผลผลิตดีที่สุดของปี ต้องสะสมไว้ใช้ตอนหน้าหนาว`,
        }),
      },
      {
        title: 'เข้าสู่เหมันต์', done: () => G.turn >= 4,
        view: () => ({ target: '.btn-end', text: 'กด <b>จบฤดู</b>' }),
      },
      {
        title: 'ตลาดมืด', done: () => F(G.player).blackMarketUsed,
        view: () => (UI.sel || UI.form
          ? { target: '[data-cmd="deselect"], [data-cmd="form-cancel"]', text: 'ปิดแผงเมืองก่อน (กดปุ่ม × หรือยกเลิก) เพื่อกลับไปที่คำสั่งระดับอาณาจักร' }
          : { target: '[data-cmd="market"]', text: `เหมันต์มาแล้ว เสบียงสุทธิฤดูนี้ <b>${incomeOf(G.player).food}</b> ตลาดมืดเปิดเฉพาะหน้าหนาว ซื้อเสบียงด้วยทองได้ฤดูละครั้ง และ<b>ไม่ใช้แต้ม</b> กด <b>ตลาดมืด</b>` }),
      },
      {
        title: 'จบบทที่ 4', finish: true,
        view: () => ({
          target: null,
          text: `เคล็ดลับเอาตัวรอดหน้าหนาว:
            <ul><li>สะสมเสบียงตอนคิมหันต์และใบไม้ร่วง ซึ่งผลผลิตสูง</li><li>รักษาสายเสบียง: เมืองที่ถูกตัดขาดผลผลิตครึ่งเดียว และหน้าหนาวทหารอดตาย</li>
            <li>ทหารยิ่งมากยิ่งกินเสบียงมาก อย่าเกณฑ์ทหารก่อนหน้าหนาวถ้าเลี้ยงไม่ไหว</li><li>ตลาดมืดช่วยได้ฤดูละครั้งตอนเหมันต์</li>
            <li>ฝั่งเราก็ตัดสายเสบียงศัตรูได้ ยึดเมืองที่เป็นทางผ่านกลับเมืองหลวงของเขา</li></ul>`,
        }),
      },
    ],
  },
  {
    id: 'throne', title: 'ชิงบัลลังก์', minutes: 5,
    desc: 'ยึดนครบัลลังก์ แล้วรักษาไว้ขณะที่ตระกูลอื่นรุม',
    fixedRng: true,
    setup() {
      Object.assign(R('R03'), { troops: 700 });
      Object.assign(R('R07'), { troops: 420 });
      F(G.player).food = 220;
      revealIntel(G.player, 'R07', 4);
      G.lesson.attacks = [{ turn: 2, by: 'kalawari', from: 'R07', to: THRONE_ID, n: 400, tactic: 'assault' }];
    },
    steps: [
      {
        title: 'นครบัลลังก์', next: true,
        view: () => ({
          target: `city:${THRONE_ID}`,
          text: `ครอง ${rn(THRONE_ID)} ให้ได้ <b>${META.throneWinSeasons} ฤดูติดกัน</b> เพื่อชนะ เมืองนี้มีองครักษ์หลวงเฝ้า กำแพง 2 ระดับ และได้โบนัสป้องกันพิเศษ
            <br>คุณรวมทัพ 700 นายไว้ที่ ${rn('R03')} แล้ว`,
        }),
      },
      {
        title: 'บุกนครบัลลังก์', require: { tactic: 'assault' }, done: () => R(THRONE_ID).owner === G.player,
        view: () => attackFlow('R03', THRONE_ID, 'assault',
          `องครักษ์หลวง<b>ปักหลักเสมอ</b> ถ้าอยากได้เมืองต้องใช้ ${tn('assault')} ส่งทหารเกือบทั้งหมด`),
      },
      {
        title: 'ยึดบัลลังก์ได้!', next: true,
        view: () => ({
          target: `city:${THRONE_ID}`,
          text: `ตอนนี้คุณเป็นผู้ครองนครบัลลังก์ การนับฤดูจะเริ่มเมื่อจบฤดูนี้
            <ul><li>ได้อิทธิพลเพิ่มทุกฤดู และออก<b>พระราชโองการ</b>ได้</li><li>แต่ตระกูลอื่นจะ<b>ร่วมมือกันรุม</b>ผู้ครองบัลลังก์ ยิ่งใกล้ชนะยิ่งถูกรุมหนัก</li></ul>`,
        }),
      },
      {
        title: 'ฤดูแรกบนบัลลังก์', done: () => G.turn >= 2,
        view: () => ({ target: '.btn-end', text: 'กด <b>จบฤดู</b>' }),
      },
      {
        title: 'วารีทมิฬจะบุก', skipIf: () => R(THRONE_ID).owner !== G.player, done: () => R(THRONE_ID).defenseStance === 'ambush',
        view: () => (UI.sel !== THRONE_ID
          ? { target: `city:${THRONE_ID}`, text: `ครองแล้ว ${G.throneHoldSeasons}/${META.throneWinSeasons} ฤดู สายลับรายงานว่าวารีทมิฬจะ<b>${TAC.attack.assault.name}</b> 400 นายจาก ${rn('R07')} แตะ ${rn(THRONE_ID)}` }
          : { target: '[data-cmd="stance"][data-s="ambush"]', text: `ตั้ง ${tn('ambush')} ซึ่งชนะทางโหมตี` }),
      },
      {
        title: 'พระราชโองการ', skipIf: () => R(THRONE_ID).owner !== G.player, done: () => F(G.player).decreeCooldown > 0,
        view: () => (UI.sel || UI.form
          ? { target: '[data-cmd="deselect"], [data-cmd="form-cancel"]', text: 'พระราชโองการอยู่ในคำสั่งระดับอาณาจักร ปิดแผงเมืองก่อน (กดปุ่ม ×)' }
          : { target: '[data-cmd="decree"][data-d="royalLevy"]', text: `ผู้ครองบัลลังก์ออกโองการได้ปีละครั้ง กด <b>ระดมพลหลวง</b> เพื่อเพิ่มทหาร ${ADV.royalDecrees.list.royalLevy.troopsGain} นายที่นครบัลลังก์ (ใช้เสบียง ${ADV.royalDecrees.list.royalLevy.foodCost})` }),
      },
      {
        title: 'รับศึกบนบัลลังก์', skipIf: () => R(THRONE_ID).owner !== G.player, done: () => G.turn >= 3,
        view: () => ({ target: '.btn-end', text: 'กด <b>จบฤดู</b>' }),
      },
      {
        title: 'บัลลังก์ยังมั่นคง', next: true, skipIf: () => G.turn < 3,
        view: () => ({
          target: `city:${THRONE_ID}`,
          text: R(THRONE_ID).owner === G.player
            ? `ต้านวารีทมิฬได้ และครองบัลลังก์แล้ว <b>${G.throneHoldSeasons}/${META.throneWinSeasons}</b> ฤดู ในเกมจริงต้องรักษาต่อให้ครบ`
            : `เสียนครบัลลังก์ไปแล้ว การนับฤดูจะเริ่มใหม่เมื่อเปลี่ยนมือ`,
        }),
      },
      {
        title: 'จบบทที่ 5', finish: true,
        view: () => ({
          target: null,
          text: `ก่อนชิงบัลลังก์ในเกมจริง:
            <ul><li>รวมทัพให้ใหญ่ไว้ที่เมืองติดนครบัลลังก์ก่อน เพราะยึดแล้วต้องรับศึกทันที</li><li>เมืองที่เพิ่งยึดได้ ย้ายทหารออกไม่ได้ในฤดูนั้น แต่ย้ายเข้ามาเสริมได้ตั้งแต่ฤดูถัดไป</li>
            <li>อย่าลืมเมืองหลังบ้าน ระหว่างที่ทุกคนรุมบัลลังก์ อาจมีคนแอบตีเมืองหลวงของคุณ</li><li>ผู้ทรงธรรม (ชื่อเสียง +40) ถูกรุมน้อยลง 25%</li></ul>
            คุณผ่านโรงเรียนนายทัพครบทุกบทแล้ว ขอให้ได้ครองบัลลังก์ในเกมจริง!`,
        }),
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
  // v2.0: บทเรียนชุดเดิมผูกกับแผนที่ 14 เมืองของ v1 — ปิดไว้จนกว่าบทเรียน 5 บทของแผนที่ใหม่จะพร้อม (เฟส 4)
  if (!REGION.R03) {
    b.innerHTML = `${icon('help')} โรงเรียนนายทัพ <small>กำลังปรับบทเรียนให้เข้ากับแผนที่ 2.0</small>`;
    b.onclick = () => UI.toast('โรงเรียนนายทัพกำลังเขียนบทเรียนใหม่สำหรับ 5 เผ่าและแผนที่ 21 โหนด');
    return;
  }
  const done = Tutorial.doneSet().size, open = LESSONS.filter(l => !l.soon).length;
  b.innerHTML = `${icon('help')} โรงเรียนนายทัพ <small>บทเรียนสั้น ๆ ทีละเรื่อง${done ? ` · ผ่านแล้ว ${Math.min(done, open)}/${open} บท` : ' · เหมาะกับครั้งแรก'}</small>`;
  b.onclick = () => Tutorial.openList();
});
