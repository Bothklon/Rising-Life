// ทำเนียบความสำเร็จ หอเกียรติยศ และสถิติตลอดการเล่น — ชั้นแสดงผล ไม่แก้กติกา
// เก็บใน localStorage ('dusk-achievements') · ไม่นับเกมในโรงเรียนนายทัพ
//
//   Achievements.watch()               เรียกทุกครั้งที่วาดหน้าจอ: จดว่าผู้เล่นเคยเสียเมืองหรือไม่ (สำหรับ "ราชันไร้พ่าย")
//   Achievements.recordAssassination() ลอบสังหารประมุขสำเร็จ → คืนรางวัลที่เพิ่งปลดล็อก
//   Achievements.recordGame()          จบเกม (ครั้งเดียวต่อเกม) → คืนรางวัลที่เพิ่งปลดล็อก
//   Achievements.shareText()           ข้อความสรุปผลสำหรับคัดลอกไปอวด
'use strict';

const Achievements = (() => {
  const KEY = 'dusk-achievements';
  const GAME_URL = 'https://bothklon.github.io/Rising-Life/';
  const HALL_SIZE = 5;
  const REASON = {
    throne: { name: 'ชนะด้วยบัลลังก์', emoji: '👑', icon: 'crown' },
    conquest: { name: 'ชนะด้วยการพิชิต', emoji: '⚔️', icon: 'sword' },
    score: { name: 'ชนะด้วยคะแนนอำนาจ', emoji: '📜', icon: 'chart' },
  };

  const LIST = [
    { id: 'first_win', icon: 'laurel', name: 'ชัยชนะแรก', desc: 'ชนะเกมครั้งแรก' },
    { id: 'win_throne', icon: 'crown', name: 'ผู้ครองราชบัลลังก์', desc: 'ชนะด้วยการครองนครหลวงอัสดง' },
    { id: 'win_conquest', icon: 'sword', name: 'ผู้พิชิตแผ่นดิน', desc: 'ชนะด้วยการกำจัดทุกตระกูล' },
    { id: 'win_score', icon: 'chart', name: 'เจ้าแห่งอำนาจ', desc: 'ชนะด้วยคะแนนอำนาจเมื่อครบ 12 ปี' },
    { id: 'all_ways', icon: 'scroll', name: 'สามมรรคาแห่งราชัน', desc: 'ชนะครบทั้ง 3 วิธี: บัลลังก์ · พิชิต · อำนาจ' },
    { id: 'all_houses', icon: 'banner', name: 'ห้าตระกูลในกำมือ', desc: 'ชนะด้วยครบทั้ง 5 ตระกูล' },
    { id: 'win_hard', icon: 'skull', name: 'จอมราชันย์', desc: 'ชนะในระดับโหด' },
    { id: 'flawless', icon: 'shield', name: 'ราชันไร้พ่าย', desc: 'ชนะโดยไม่เสียเมืองของตัวเองเลยสักเมือง' },
    { id: 'assassin', icon: 'dagger', name: 'เงามัจจุราช', desc: 'ลอบสังหารประมุขตระกูลอื่นสำเร็จ' },
    { id: 'score_1200', icon: 'coin', name: 'อำนาจล้นฟ้า', desc: 'ชนะด้วยคะแนนเกิน 1,200 แต้ม' },
    { id: 'swift', icon: 'bolt', name: 'สายฟ้าแลบ', desc: 'ชนะภายใน 6 ปีแรก' },
    { id: 'veteran', icon: 'book', name: 'ขุนศึกผ่านศึก', desc: 'เล่นจบ 5 เกม (ชนะหรือแพ้ก็ได้)' },
  ];
  const BY_ID = Object.fromEntries(LIST.map(a => [a.id, a]));

  const blank = () => ({
    unlocked: {},
    stats: { games: 0, wins: 0, losses: 0, byReason: {}, byHouse: {}, assassinations: 0, best: 0 },
    hall: [],
  });
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (!s || typeof s !== 'object') return blank();
      const b = blank();
      return { unlocked: s.unlocked || {}, stats: { ...b.stats, ...(s.stats || {}) }, hall: Array.isArray(s.hall) ? s.hall : [] };
    } catch (e) { return blank(); }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ไม่มี storage: เล่นต่อได้ แค่ไม่จำ */ } }

  const counting = () => typeof G !== 'undefined' && !!G && !G.tutorial && !G.lesson;
  // ข้อมูลรอบเล่นนี้ฝากไว้ใน G (บันทึก/โหลดไปพร้อมเซฟ) — ไม่มีผลต่อกติกา
  const run = () => { if (!G.achRun) G.achRun = { lostCity: false, recorded: false }; return G.achRun; };

  function unlock(s, id, fresh) {
    if (s.unlocked[id]) return;
    s.unlocked[id] = Date.now();
    fresh.push(BY_ID[id]);
  }

  // เมืองที่เคยเป็นของผู้เล่นหลุดมือ (ถูกยึด กบฏ เหตุการณ์ ทิ้งเมือง) = เสียเมือง — เทียบกับครั้งก่อนที่วาดจอ
  let lastG = null, lastOwned = null;
  function watch() {
    if (!counting()) { lastG = null; lastOwned = null; return; }
    if (lastG !== G) { lastG = G; lastOwned = null; }
    const owned = REGION_IDS.filter(id => R(id).owner === G.player);
    if (lastOwned && lastOwned.some(id => !owned.includes(id))) run().lostCity = true;
    lastOwned = owned;
  }

  function recordAssassination() {
    if (!counting()) return [];
    const s = load(), fresh = [];
    s.stats.assassinations++;
    unlock(s, 'assassin', fresh);
    save(s);
    return fresh;
  }

  // บันทึกผลจบเกม ครั้งเดียวต่อเกม
  function recordGame() {
    if (!counting() || !G.over || !G.result) return [];
    const r = run();
    if (r.recorded) return [];
    r.recorded = true;
    const res = G.result, s = load(), fresh = [];
    const pts = score(G.player), yr = year();
    s.stats.games++;
    if (res.win) {
      s.stats.wins++;
      s.stats.byReason[res.reason] = (s.stats.byReason[res.reason] || 0) + 1;
      s.stats.byHouse[G.player] = (s.stats.byHouse[G.player] || 0) + 1;
      s.stats.best = Math.max(s.stats.best, pts);
      s.hall.push({ house: G.player, reason: res.reason, difficulty: G.difficulty, score: pts, year: yr, at: Date.now() });
      s.hall.sort((a, b) => b.score - a.score || a.year - b.year);
      s.hall = s.hall.slice(0, HALL_SIZE);
      unlock(s, 'first_win', fresh);
      if (res.reason === 'throne') unlock(s, 'win_throne', fresh);
      if (res.reason === 'conquest') unlock(s, 'win_conquest', fresh);
      if (res.reason === 'score') unlock(s, 'win_score', fresh);
      if (['throne', 'conquest', 'score'].every(k => s.stats.byReason[k])) unlock(s, 'all_ways', fresh);
      if (MAIN_IDS.every(id => s.stats.byHouse[id])) unlock(s, 'all_houses', fresh);
      if (G.difficulty === 'hard') unlock(s, 'win_hard', fresh);
      if (!r.lostCity) unlock(s, 'flawless', fresh);
      if (pts > 1200) unlock(s, 'score_1200', fresh);
      if (yr <= 6) unlock(s, 'swift', fresh);
    } else s.stats.losses++;
    if (s.stats.games >= 5) unlock(s, 'veteran', fresh);
    save(s);
    return fresh;
  }

  const diffShort = id => { const n = (DATA.difficulties[id] || {}).nameTh || id; const m = n.match(/\(([^)]+)\)/); return m ? m[1] : n; };

  function shareText() {
    const res = G.result, pts = score(G.player).toLocaleString('en-US');
    const who = `${factionName(G.player)} (ระดับ${diffShort(G.difficulty)})`;
    const head = res.win ? `${REASON[res.reason].emoji} ${REASON[res.reason].name}`
      : `💀 พ่ายแพ้${res.reason === 'eliminated' ? ' — ตระกูลล่มสลาย' : res.winner ? ` — ${factionName(res.winner)}${{ throne: 'ครองบัลลังก์', conquest: 'พิชิตแผ่นดิน', score: 'ได้รับเลือกจากสภาขุนนาง' }[res.reason] || 'ชนะ'}` : ''}`;
    return `${head} | ${who} | ปีที่ ${year()} | ${pts} คะแนน — ศึกชิงบัลลังก์อัสดง ${GAME_URL}`;
  }

  function reset() { try { localStorage.removeItem(KEY); } catch (e) { /* ไม่มี storage */ } }

  return { LIST, REASON, load, watch, recordAssassination, recordGame, shareText, reset, diffShort, GAME_URL };
})();
