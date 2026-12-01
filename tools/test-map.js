// ตรวจป้ายชื่อบนแผนที่ในเบราว์เซอร์จริง: ไม่มีป้ายชื่อซ้อนกัน ไม่ทับตัวหมาก/ป้ายทหารของโหนดอื่น และไม่ถูกตัวหมาก Hero บัง
// ทุกโหนดเปิดข่าวชัด (ป้ายยาวสุด) · ตรวจทั้งโหมด 2D/2.5D และระยะซูมทั้งแผนที่/ใกล้
// ใช้: node tools/test-map.js   (ต้องมี playwright + chromium) · แก้ตำแหน่งป้ายที่ mapNodes[].label ใน JSON
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  let fail = 0;
  for (const mode of ['flat', '25d']) {
    const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(m => { try { localStorage.setItem('dusk-intro-seen', '1'); localStorage.setItem('dusk-map-mode', m); } catch (e) {} }, mode);
    await p.goto('file://' + path.join(__dirname, '..', 'index.html'));
    await p.waitForTimeout(300);
    await p.click('.faction-card[data-id="human"]');
    await p.waitForTimeout(700);
    for (const zoom of ['fit', 'near']) {
      const res = await p.evaluate(z => {
        G.intel.human = Object.fromEntries(REGION_IDS.map(r => [r, 3]));
        if (z === 'near') MapView.set({ ...MapView.st, s: 1.2 }); else MapView.reset();
        UI.render();
        const box = el => { const r = el.getBoundingClientRect(); return { x0: r.left, x1: r.right, y0: r.top, y1: r.bottom }; };
        const hitOf = (a, c, pad = 0) => Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0) > pad && Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0) > pad;
        const nodes = [...document.querySelectorAll('#layer-nodes .node')];
        const names = nodes.map(g => ({ id: g.dataset.r, b: box(g.querySelector('.c-name')) }));
        const out = [];
        names.forEach((a, i) => names.slice(i + 1).forEach(c => { if (hitOf(a.b, c.b)) out.push(`ป้าย ${a.id} ซ้อน ${c.id}`); }));
        names.forEach(a => nodes.forEach(g => {
          if (g.dataset.r === a.id) return;
          g.querySelectorAll('.c-castle, .troop-pill').forEach(el => { if (hitOf(a.b, box(el), 4)) out.push(`ป้าย ${a.id} ทับ ${el.classList[0]} ของ ${g.dataset.r}`); });
        }));
        // ตัวหมาก Hero (ยืนข้างปราสาท) ต้องไม่บังป้ายชื่อเมืองใด ๆ
        document.querySelectorAll('#layer-heroes .hero-token, .hero-token').forEach(t => names.forEach(a => { if (hitOf(a.b, box(t), 3)) out.push(`ตัวหมาก Hero ${t.dataset.h} ทับป้าย ${a.id}`); }));
        return out;
      }, zoom);
      console.log(`${mode} · ${zoom}: ${res.length ? res.join(' · ') : 'ไม่มีป้ายซ้อน'}`);
      fail += res.length;
    }
    if (errs.length) { console.log(errs.join('\n')); fail++; }
    await p.close();
  }
  await b.close();
  if (fail) process.exitCode = 1;
})();
