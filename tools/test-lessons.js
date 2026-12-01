// ทดสอบโรงเรียนนายทัพในเบราว์เซอร์จริง (จอมือถือ Pixel 7): เล่นตามคำสั่งของทุกขั้นจนจบครบ 5 บท
// ใช้: node tools/test-lessons.js   (ต้องมี playwright + chromium)
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(devices['Pixel 7']);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.addInitScript(() => { try { localStorage.setItem('dusk-intro-seen', '1'); } catch (e) {} });
  await p.goto('file://' + require('path').join(__dirname, '..', 'index.html'));
  await p.waitForTimeout(400);
  // ทำตามขั้นของบทเรียน ด้วยการกดปุ่มที่บทเรียนชี้ (เป้า .tut-target) หรือปุ่ม "ต่อไป"
  const drive = async (lesson, plan) => {
    await p.evaluate(id => Tutorial.start(id), lesson);
    await p.waitForTimeout(300);
    for (let i = 0; i < 40; i++) {
      const st = await p.evaluate(() => ({ step: Tutorial.step, title: Tutorial.current().title, finish: !!Tutorial.current().finish, next: !!Tutorial.current().next }));
      if (st.finish) return { ok: true, steps: st.step };
      if (st.next) { await p.click('[data-tut="next"]'); await p.waitForTimeout(150); continue; }
      await p.evaluate(plan, st.title);
      await p.waitForTimeout(250);
      while (await p.evaluate(() => !!UI.current)) { await p.evaluate(() => UI.closeModal()); await p.waitForTimeout(80); }
      await p.waitForTimeout(1700); // แอนิเมชันรบ → รายงาน
      while (await p.evaluate(() => !!UI.current)) { await p.evaluate(() => UI.closeModal()); await p.waitForTimeout(80); }
      const now = await p.evaluate(() => Tutorial.step);
      if (now === st.step && !(await p.evaluate(() => Tutorial.current().finish))) return { ok: false, stuck: st.title };
    }
    return { ok: false, stuck: 'loop' };
  };
  const plan = (title) => {
    const click = sel => { const el = document.querySelector(sel); if (el) el.click(); return !!el; };
    const atk = (from, to, auto) => { UI.openForm('attack', from, to); if (auto) click('[data-cmd="autoarmy"]'); return click('[data-cmd="form-go"]'); };
    switch (title) {
      case 'เลือกเมือง': UI.onRegion('H_CAP'); return;
      case 'เกณฑ์ทหาร': UI.onRegion('H_CAP'); click('[data-cmd="recruit"]'); click('[data-unit="ranged"]'); return;
      case 'แผนรับประจำเมือง': UI.onRegion('H_CAP'); click('[data-cmd="stance"][data-s="ambush"]'); return;
      case 'ย้ายทัพด้วยปุ่มลัด': UI.openForm('move', 'H_CAP', 'H_SUB'); click('[data-cmd="autoarmy"]'); click('[data-cmd="form-go"]'); return;
      case 'จบฤดู': case 'รอหนึ่งฤดู': endSeason(); UI.render(); return;
      case 'ลองโหมตีใส่ซุ่ม': UI.openForm('attack', 'H_CAP', 'N01'); click('[data-cmd="tactic"][data-t="assault"]'); click('[data-cmd="form-go"]'); return;
      case 'ตีโอบชนะทางซุ่ม': UI.openForm('attack', 'H_CAP', 'N01'); click('[data-cmd="autoarmy"]'); click('[data-cmd="form-go"]'); return;
      case 'ดูชนิดทหารของศัตรู': UI.onRegion('N01'); return;
      case 'เลือกสายพัฒนา': UI.sel = null; UI.render(); click('[data-cmd="command"]'); click('[data-tab="doctrine"]'); click('[data-doctrine="human_iron"]'); return;
      case 'เกณฑ์ยูนิตพิเศษ': UI.onRegion('H_CAP'); click('[data-cmd="recruit"]'); click('[data-unit="human_iron_knight"]'); return;
      case 'ใช้ทหารที่ชนะทาง': atk('H_CAP', 'N01', true); return;
      case 'เปิดหอบัญชาการ': UI.onRegion('H_CAP'); click('[data-cmd="hero"]'); return;
      case 'ให้ผู้บัญชาการนำทัพ': UI.openForm('attack', 'H_CAP', 'N01'); click('[data-cmd="lead"]'); click('[data-cmd="form-go"]'); return;
      case 'ยึดค่ายช่องเขามังกร': atk('H_CAP', 'OUT_01', true); return;
      case 'ซ่อนทัพในค่าย': UI.onRegion('OUT_01'); click('[data-cmd="stance"][data-s="ambush"]'); return;
      case 'บุกฟรีจากค่าย': atk('OUT_01', 'N01', true); return;
      default: return;
    }
  };
  const res = {};
  for (const l of ['basics', 'tactics', 'units', 'heroes', 'camps']) res[l] = await drive(l, plan);
  res.done = await p.evaluate(() => [...Tutorial.doneSet()]);
  res.apAfterFree = await p.evaluate(() => G.ap);
  const bad = Object.entries(res).filter(([k, v]) => v && v.ok === false);
  console.log(JSON.stringify(res), errs.length ? '\n  ' + errs.slice(0, 6).join('\n  ') : 'no errors');
  if (bad.length || errs.length || res.done.length !== 5) process.exitCode = 1;
  await b.close();
})();
