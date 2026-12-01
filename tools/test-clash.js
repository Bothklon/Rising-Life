// ทดสอบคัตซีนปะทะ (v2.1) ในเบราว์เซอร์จริง: 4 กรณีหลักผ่านปุ่มบุกจริง · ข้ามฉาก · โหมดลดการเคลื่อนไหว · คิวตา AI · บทเรียนไม่เล่น
// ใช้: node tools/test-clash.js [โฟลเดอร์ภาพ]   (ต้องมี playwright + chromium) · ใส่โฟลเดอร์เพื่อเก็บภาพแต่ละจังหวะไว้ตรวจด้วยตา
const path = require('path');
const fs = require('fs');
const { chromium, devices } = require('playwright');
const shotDir = process.argv[2] || null;
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });

(async () => {
  const b = await chromium.launch();
  let fail = 0;
  const check = (ok, msg) => { console.log(`${ok ? '  ✓' : '  ✗'} ${msg}`); if (!ok) fail++; };

  const open = async (device, extra = {}) => {
    const ctx = await b.newContext({ ...device, ...extra });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { try { localStorage.setItem('dusk-intro-seen', '1'); localStorage.setItem('dusk-sound', '0'); localStorage.setItem('dusk-bgm', '0'); } catch (e) {} });
    await p.goto('file://' + path.join(__dirname, '..', 'index.html'));
    await p.waitForTimeout(300);
    await p.click('.faction-card[data-id="dwarf"]');
    await p.waitForTimeout(600);
    await p.evaluate(() => { while (UI.current) UI.closeModal(); });
    return { p, ctx, errs };
  };

  // ตั้งสถานการณ์แล้วกดบุกผ่านฟอร์มจริง (UI.confirmForm) · คืน BattleReport + เวลาที่คัตซีนเล่นจริง
  const SETUPS = {
    duel: () => {
      Rng.random = () => 0.5;
      Object.assign(G.heroes.dwarf_starter_high_king, { location: 'D_CAP', status: 'active', recoverTurns: 0 });
      R('N02').owner = 'human'; R('N02').units = { vanguard: 60 }; R('N02').wall = 1;
      const hh = G.heroes.human_starter_heir; hh.location = 'N02'; hh.status = 'active';
      R('D_CAP').units = { dwarf_ironbreaker: 200, ranged: 60 };
      return { from: 'D_CAP', to: 'N02', n: 220, tactic: 'assault', heroes: ['dwarf_starter_high_king'] };
    },
    capital: () => {
      Rng.random = () => 0.1;
      R('N01').owner = 'dwarf'; R('N01').units = { dwarf_thunderer: 500, vanguard: 100 };
      R('H_CAP').units = { vanguard: 120 }; R('H_CAP').wall = 3;
      Object.values(G.heroes).filter(h => h.location === 'H_CAP').forEach(h => { h.location = 'H_SUB'; });
      return { from: 'N01', to: 'H_CAP', n: 560, tactic: 'assault', heroes: [] };
    },
    ambush: () => {
      Rng.random = () => 0.5;
      R('OUT_02').owner = 'human'; R('OUT_02').units = { vanguard: 200 }; R('OUT_02').defenseStance = 'ambush';
      return { from: 'D_SUB', to: 'OUT_02', n: 60, tactic: 'assault', heroes: [] };
    },
    slain: () => {
      Rng.random = () => 0.01;
      Object.assign(G.heroes.dwarf_starter_high_king, { location: 'D_CAP', status: 'active', recoverTurns: 0 });
      R('D_CAP').owner = 'dwarf'; R('D_CAP').units = { vanguard: 200 };
      R('N02').owner = 'undead'; R('N02').units = { vanguard: 900 }; R('N02').wall = 3;
      return { from: 'D_CAP', to: 'N02', n: 100, tactic: 'assault', heroes: ['dwarf_starter_high_king'] };
    },
  };
  const attack = async (p, key, shots = []) => {
    await p.evaluate(k => {
      G.ap = 3;
      const s = window.__SETUPS[k]();
      window.__clash = null; window.__played = null;
      const play = Cutscene.playClash;
      Cutscene.playClash = r => { window.__clash = r; const t0 = performance.now(); return play(r).then(() => { window.__played = performance.now() - t0; }); };
      UI.openForm('attack', s.from, s.to);
      Object.assign(UI.form, { n: s.n, tactic: s.tactic, heroes: s.heroes });
      UI.confirmForm();
      Cutscene.playClash = play;
      if (!window.__clash) throw new Error(`${k}: ไม่ได้เล่นคัตซีนปะทะ (บุกไม่สำเร็จหรือไม่เข้าเกณฑ์)`);
    }, key);
    for (const [t, name] of shots) {
      await p.waitForTimeout(t);
      if (shotDir) await p.screenshot({ path: path.join(shotDir, `${name}.png`) });
    }
    await p.waitForFunction(() => window.__played != null, null, { timeout: 8000 });
    return p.evaluate(() => ({ r: window.__clash, ms: Math.round(window.__played), visible: !document.getElementById('cutscene').classList.contains('hidden') }));
  };
  const inject = p => p.evaluate(src => { window.__SETUPS = (0, eval)(`(${src})`); }, `{${Object.entries(SETUPS).map(([k, f]) => `${k}: ${f.toString()}`).join(',')}}`);

  // ---------------------------------------------------------------- 4 กรณีบนมือถือแนวตั้ง
  console.log('มือถือแนวตั้ง (Pixel 7): 4 กรณีผ่านปุ่มบุกจริง');
  {
    const { p, ctx, errs } = await open(devices['Pixel 7']);
    await inject(p);
    const cases = {
      duel: r => r.attacker.heroIds.length > 0 && r.defender.heroIds.length > 0,
      capital: r => r.isCapital && r.nodeType === 'city' && r.wallBefore === 3,
      ambush: r => r.ambushTriggered && r.nodeType === 'outpost' && r.highlightTag === 'ambush',
      slain: r => r.attacker.heroOutcomes.some(o => o.status === 'slain' && o.trophyGearId),
    };
    for (const [k, okFn] of Object.entries(cases)) {
      await p.evaluate(() => { while (UI.current) UI.closeModal(); });
      const shots = k === 'slain' || k === 'capital' ? [[300, `${k}-1-face`], [450, `${k}-2-stamp`], [450, `${k}-3-impact`], [700, `${k}-4-result`], [800, `${k}-5-climax`]] : [[1700, `${k}-result`]];
      const res = await attack(p, k, shots);
      const r = res.r;
      const climax = r.captured || [r.attacker, r.defender].some(s => s.raisedDead > 0 || s.heroOutcomes.some(o => o.status === 'slain'));
      const expect = (2.2 + (climax ? 0.8 : 0) + 0.45) * 1000;
      check(okFn(r), `${k}: BattleReport ตรงกรณี (${r.highlightTag || 'ไม่มีตรา'}${r.wallBroken ? ' · กำแพงพัง' : ''}${climax ? ' · ไคลแมกซ์' : ''})`);
      check(Math.abs(res.ms - expect) < 450, `${k}: เล่นจบเอง ${res.ms}ms (คาด ~${expect}ms)`);
      check(!res.visible, `${k}: ปิดม่านคัตซีนหลังจบ`);
      await p.waitForTimeout(200);
      await p.evaluate(() => { while (UI.current) UI.closeModal(); });
    }
    check(errs.length === 0, `ไม่มี error ในหน้า${errs.length ? ': ' + errs.join(' | ') : ''}`);
    await ctx.close();
  }

  // ---------------------------------------------------------------- ข้ามฉาก · ลดการเคลื่อนไหว · ขอบจอแนวนอน
  console.log('ข้ามฉาก / ลดการเคลื่อนไหว / แนวนอน');
  {
    const { p, ctx, errs } = await open(devices['Pixel 7 landscape'] || { viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
    await inject(p);
    // เตรียมรายงานจริงหนึ่งชุด (ไม่ผ่านฟอร์ม) ไว้เล่นซ้ำ
    const rep = await p.evaluate(() => { const s = window.__SETUPS.slain(); G.ap = 3; return Cmd.attack(G.player, s.from, s.to, s.n, s.tactic, { heroes: s.heroes }).clash; });
    for (const how of ['click', 'Escape', 'Space', 'Enter']) {
      await p.evaluate(r => { window.__t = performance.now(); window.__end = null; Cutscene.playClash(r).then(() => { window.__end = performance.now() - window.__t; }); }, rep);
      await p.waitForTimeout(500);
      const at0 = await p.evaluate(() => performance.now() - window.__t);
      if (how === 'click') await p.mouse.click(40, 200); else await p.keyboard.press(how);
      await p.waitForFunction(() => window.__end != null, null, { timeout: 2000 }).catch(() => {});
      const end = await p.evaluate(() => window.__end);
      const after = end == null ? null : Math.round(end - at0);
      check(after != null && after < 150, `ข้ามด้วย ${how}: resolve ${after == null ? 'ค้าง' : after + 'ms หลังสั่งข้าม'}`);
    }
    await p.waitForTimeout(3200); // ตัวจับเวลาเดิมต้องไม่โผล่มาเปิดฉากซ้ำ
    check(await p.evaluate(() => document.getElementById('cutscene').classList.contains('hidden') && !Cutscene.playing), 'หลังข้าม ไม่มีตัวจับเวลาค้างมาเปิดฉากซ้ำ');
    // ขอบเวทีไม่ล้นจอแนวนอน
    await p.evaluate(r => { Cutscene.playClash(r); }, rep);
    await p.waitForTimeout(400);
    const fit = await p.evaluate(() => { const r = document.querySelector('.cs-stage').getBoundingClientRect(); return { ok: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, r: [r.left, r.top, r.right, r.bottom].map(Math.round), w: innerWidth, h: innerHeight }; });
    check(fit.ok, `เวทีอยู่ในจอแนวนอน ${fit.w}×${fit.h} (${fit.r.join(',')})`);
    if (shotDir) await p.screenshot({ path: path.join(shotDir, 'landscape.png') });
    await p.evaluate(() => Cutscene.skip());
    // ลดการเคลื่อนไหว: การ์ดนิ่ง 1.2 วินาที
    await p.evaluate(r => { document.body.classList.add('calm'); window.__t = performance.now(); window.__end = null; Cutscene.playClash(r).then(() => { window.__end = performance.now() - window.__t; }); }, rep);
    await p.waitForTimeout(300);
    if (shotDir) await p.screenshot({ path: path.join(shotDir, 'calm-card.png') });
    await p.waitForFunction(() => window.__end != null, null, { timeout: 3000 });
    const calm = await p.evaluate(() => ({ end: window.__end, still: true }));
    check(Math.abs(calm.end - 1200) < 250, `โหมดลดการเคลื่อนไหว: การ์ดนิ่ง ${Math.round(calm.end)}ms (คาด 1200ms)`);
    check(errs.length === 0, `ไม่มี error ในหน้า${errs.length ? ': ' + errs.join(' | ') : ''}`);
    await ctx.close();
  }

  // ---------------------------------------------------------------- คิวตา AI (ไม่เกิน 2 ศึก/ฤดู) + โหมดตั้งค่า + บทเรียน
  console.log('คิวตา AI · ตั้งค่า · บทเรียน');
  {
    const { p, ctx, errs } = await open({ viewport: { width: 1280, height: 860 } });
    const season = await p.evaluate(async () => {
      Cutscene.setClashMode('heroes');
      const calls = [], queuedAll = [];
      const pc = Cutscene.playClashes, take = window.takeTurnClashes;
      Cutscene.playClashes = list => { calls.push(list.length); return pc(list); };
      window.takeTurnClashes = () => { const l = take(); queuedAll.push(l.length); return l; };
      // ตา AI แบบกำหนดได้: ออร์ค/เอลฟ์ยึดโหนดติดเมืองหลวงคนแคระ แล้วบุกเมืองหลวง (ศึกเมืองหลวง = ศึกใหญ่) 2 ครั้งต่อเผ่าผ่าน Cmd.attack จริง
      // เมืองหลวงตั้งรับแน่นหนา → ทุกศึกยังเป็น AI ตีผู้เล่น (ไม่เปลี่ยนมือกลางคิว)
      Cutscene.setClashMode('major');
      R('N02').owner = 'orc'; R('OUT_02').owner = 'elf';
      R('D_CAP').units = { vanguard: 3000 };
      const aiTurn = window.aiTakeTurn;
      window.aiTakeTurn = id => {
        const from = { orc: 'N02', elf: 'OUT_02' }[id];
        if (!from) return;
        [0, 1].forEach(() => { R(from).units = { vanguard: 400 }; Cmd.attack(id, from, 'D_CAP', 300, 'assault'); });
      };
      G.ap = 0;
      UI.endTurn();
      for (let i = 0; i < 150; i++) {
        await new Promise(res => setTimeout(res, 100));
        if (Cutscene.playing) Cutscene.skip();
        if (calls.length && UI.phase === 2 && !Cutscene.playing) break;
      }
      while (UI.current) UI.closeModal();
      window.aiTakeTurn = aiTurn;
      window.takeTurnClashes = take; Cutscene.playClashes = pc;
      const last = queuedAll.length - 1;
      return { played: calls[last], queued: queuedAll[last], phase: UI.phase, saved: localStorage.getItem('dusk-of-crowns-save') || '' };
    });
    check(season.queued === 4 && season.played === 2 && season.phase === 2,
      `จบฤดู: AI บุกผู้เล่น ${season.queued} ศึก → เล่นคัตซีน ${season.played} ศึก (ไม่เกิน 2) แล้วกลับมาเฟสสั่งการ`);
    check(!/highlightTag|_turnClashes/.test(season.saved), 'เซฟหลังจบฤดูไม่มีข้อมูลคัตซีน');
    // เมนูตั้งค่า: 3 ตัวเลือก บันทึกลง dusk-clash-mode
    const menu = await p.evaluate(() => {
      while (UI.current) UI.closeModal();
      UI.openMenu();
      const btns = [...document.querySelectorAll('[data-clash]')].map(b => b.textContent.trim());
      document.querySelector('[data-clash="off"]').click();
      const v1 = localStorage.getItem('dusk-clash-mode');
      document.querySelector('[data-clash="major"]').click();
      const v2 = localStorage.getItem('dusk-clash-mode');
      while (UI.current) UI.closeModal();
      return { btns, v1, v2 };
    });
    check(menu.btns.join('|') === 'เฉพาะศึกใหญ่|ทุกศึกที่มี Hero|ปิด' && menu.v1 === 'off' && menu.v2 === 'major', `ตั้งค่า: ${menu.btns.join(' / ')} → บันทึก ${menu.v1} → ${menu.v2}`);
    // บทเรียน: ไม่เล่นคัตซีนปะทะแม้เป็นศึกใหญ่
    const tut = await p.evaluate(() => {
      Tutorial.start('heroes');
      const r = { isThrone: true, attacker: { factionId: G.player, heroIds: ['x'], heroOutcomes: [] }, defender: { factionId: 'orc', heroIds: ['y'], heroOutcomes: [] } };
      const v = Cutscene.shouldPlayClash(r, G.player);
      return v;
    });
    check(tut === false, 'โหมดบทเรียน: shouldPlayClash = false');
    check(errs.length === 0, `ไม่มี error ในหน้า${errs.length ? ': ' + errs.join(' | ') : ''}`);
    await ctx.close();
  }

  await b.close();
  console.log(fail ? `\nไม่ผ่าน ${fail} ข้อ` : '\nผ่านทั้งหมด');
  if (fail) process.exitCode = 1;
})();
