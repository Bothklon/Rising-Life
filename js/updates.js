// แจ้งเรื่องอัปเดต: (1) หน้าต่าง "มีอะไรใหม่" ครั้งแรกที่ผู้เล่นเก่าเปิดเกมเวอร์ชันใหม่
// (2) หน้าเว็บที่เปิดค้างไว้เช็ก version.json เป็นระยะ ถ้าบนเซิร์ฟเวอร์ใหม่กว่า ขึ้นแถบให้กดอัปเดต
'use strict';

/* global GAME_VERSION, CHANGELOG, UI, G, saveGame, readSave, icon, $ */

const SEEN_KEY = 'dusk-seen-version';
const cmpVer = (a, b) => {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ไม่มี storage */ } },
};

const Updates = {
  entryHTML(e) {
    return `<div class="cl-entry"><div class="cl-head"><b>v${e.version}</b> ${e.title}<small class="muted">${e.date}</small></div>
      <ul class="news">${e.items.map(t => `<li>${t}</li>`).join('')}</ul></div>`;
  },

  // since = เวอร์ชันล่าสุดที่ผู้เล่นเคยเห็น (แสดงเฉพาะที่ใหม่กว่า) · ไม่ใส่ = แสดงทั้งหมด
  openNews(since) {
    const list = since ? CHANGELOG.filter(e => cmpVer(e.version, since) > 0) : CHANGELOG;
    UI.modal({
      iconName: 'scroll', title: since ? 'มีอะไรใหม่' : 'บันทึกการอัปเดต', sub: `เวอร์ชันปัจจุบัน ${GAME_VERSION}`, wide: true,
      html: `<div class="changelog">${(list.length ? list : CHANGELOG).map(Updates.entryHTML).join('')}</div>`,
      buttons: [{ label: 'รับทราบ', kind: 'primary' }],
    });
    store.set(SEEN_KEY, GAME_VERSION);
    Updates.renderButton();
  },

  renderButton() {
    const b = $('#btn-news');
    if (!b) return;
    const seen = store.get(SEEN_KEY);
    const fresh = seen && cmpVer(GAME_VERSION, seen) > 0;
    b.innerHTML = `เวอร์ชัน ${GAME_VERSION} · มีอะไรใหม่${fresh ? ' <span class="tag gold">ใหม่</span>' : ''}`;
    b.onclick = () => Updates.openNews();
  },

  // ผู้เล่นเก่า (มีเซฟ/เคยเห็นเวอร์ชันก่อน) เห็นสรุปครั้งเดียว · ผู้เล่นใหม่ไม่ต้องเห็น
  greet() {
    const seen = store.get(SEEN_KEY);
    if (seen && cmpVer(GAME_VERSION, seen) > 0) { Updates.openNews(seen); return; }
    if (!seen) {
      const returning = !!readSave() || !!store.get('dusk-calm');
      if (returning) Updates.openNews('1.2.0'); else store.set(SEEN_KEY, GAME_VERSION);
    }
  },

  // ---------------------------------------------------------- เช็กเวอร์ชันบนเซิร์ฟเวอร์
  lastCheck: 0,
  dismissed: null,
  async check(force) {
    if (!/^https?:/.test(location.protocol)) return; // เปิดจากไฟล์ในเครื่อง: ไม่มีอะไรให้เช็ก
    if (!force && Date.now() - Updates.lastCheck < 60000) return;
    Updates.lastCheck = Date.now();
    try {
      const res = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const remote = await res.json();
      if (remote && remote.version && cmpVer(remote.version, GAME_VERSION) > 0 && Updates.dismissed !== remote.version) Updates.banner(remote);
    } catch (e) { /* ออฟไลน์: ไว้เช็กรอบหน้า */ }
  },

  inGame() { return typeof G !== 'undefined' && G && !$('#game').classList.contains('hidden') && !G.over; },

  apply() {
    // บันทึกตาเดินปัจจุบันก่อนรีโหลด (บทเรียนไม่มีอะไรให้บันทึก)
    if (Updates.inGame() && !G.tutorial) saveGame();
    location.reload();
  },

  banner(remote) {
    let bar = $('#update-bar');
    if (!bar) { document.body.insertAdjacentHTML('beforeend', '<div id="update-bar" class="update-bar" role="status"></div>'); bar = $('#update-bar'); }
    const saving = Updates.inGame() && !G.tutorial;
    bar.innerHTML = `<span class="ub-txt">${icon('scroll')} <b>มีอัปเดตใหม่ v${remote.version}</b> <span class="hide-m">— ${remote.title || ''}</span></span>
      <button class="btn btn-sm btn-ghost" type="button" data-ub="what">มีอะไรใหม่</button>
      <button class="btn btn-sm btn-primary" type="button" data-ub="go">${saving ? 'บันทึกแล้วอัปเดต' : 'อัปเดต'}</button>
      <button class="btn icon-btn ub-x" type="button" data-ub="later" aria-label="ไว้ทีหลัง">×</button>`;
    bar.classList.remove('hidden');
    bar.querySelector('[data-ub="what"]').onclick = () => UI.modal({
      iconName: 'scroll', title: `v${remote.version} ${remote.title || ''}`, sub: remote.date || '', wide: true,
      html: `<ul class="news">${(remote.items || []).map(t => `<li>${t}</li>`).join('')}</ul>
        <p class="muted">${saving ? 'กดอัปเดตแล้วเกมจะบันทึกตาเดินปัจจุบันก่อนรีโหลด เล่นต่อได้จากหน้าแรก' : 'กดอัปเดตเพื่อรีโหลดหน้าเว็บ'}</p>`,
      buttons: [{ label: 'ไว้ทีหลัง' }, { label: 'อัปเดตเลย', kind: 'primary', onClick: () => Updates.apply() }],
    });
    bar.querySelector('[data-ub="go"]').onclick = () => Updates.apply();
    bar.querySelector('[data-ub="later"]').onclick = () => { Updates.dismissed = remote.version; bar.classList.add('hidden'); };
  },
};

document.addEventListener('DOMContentLoaded', () => {
  Updates.renderButton();
  setTimeout(Updates.greet, 300);
  setTimeout(() => Updates.check(true), 4000);
  setInterval(() => Updates.check(true), 15 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Updates.check(false); });
});
