// เสียงเอฟเฟกต์สังเคราะห์ด้วย Web Audio API — ไม่มีไฟล์เสียงภายนอก
//   Sfx.play('click' | 'coin' | 'war' | 'capture' | 'covert' | 'season' | 'winter' | 'victory' | 'defeat')
// · สร้าง/ปลุก AudioContext ในการแตะครั้งแรก (iOS Safari / Chrome Android บล็อกเสียงจนกว่าผู้ใช้จะแตะ)
// · กันเสียงรัว: เสียงเดียวกันเล่นซ้ำได้หลังพัก 50ms
// · เปิด/ปิดเก็บใน localStorage (ค่าเริ่มต้น เปิด) — ปิดแล้วไม่สร้างเสียงเลยสักจุด
'use strict';

const Sfx = (() => {
  const KEY = 'dusk-sound';
  const COOLDOWN = 50;
  // เสียงยาวเว้นนานกว่า กันแตรซ้อนเมื่อหลายจุดสั่งพร้อมกัน (เช่น ยึดเมือง + ฉากยึดบัลลังก์)
  const LONG_COOLDOWN = { war: 400, capture: 1200, victory: 2500, defeat: 2500, winter: 2500 };
  let ctx = null, out = null, noiseBuf = null;
  const last = {};
  const store = {
    get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* ไม่มี storage */ } },
  };
  let on = store.get() !== '0';

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return null; } }
    // master → compressor กันเสียงแตกเมื่อหลายเสียงซ้อนกัน
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.12;
    out = ctx.createGain();
    out.gain.value = 0.55;
    out.connect(comp); comp.connect(ctx.destination);
    // noise สีขาว 1 วินาที ใช้ซ้ำทุกเสียง
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  // ปลดล็อกเสียงในการแตะ/กดครั้งแรก: resume + เล่นบัฟเฟอร์เงียบ 1 เฟรม (ท่าที่ iOS ต้องการ)
  function unlock() {
    if (!on) return;
    const c = ensure();
    if (!c) return;
    if (c.state !== 'running') c.resume().catch(() => {});
    if (!unlock.primed) {
      unlock.primed = true;
      try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) { /* ข้าม */ }
    }
  }
  ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(ev =>
    window.addEventListener(ev, unlock, { capture: true, passive: true }));
  // กลับมาจากแท็บอื่น/ล็อกจอ: ปลุกใหม่ในการแตะครั้งถัดไป (ตัวฟังด้านบนยังอยู่)
  document.addEventListener('visibilitychange', () => { if (document.hidden && ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); });

  // ---------------------------------------------------------------- ชิ้นส่วนเสียง
  // เอนเวโลปแบบ attack → exponential decay (ไม่มีขอบคม = ไม่มีเสียงป๊อก)
  function env(g, t, peak, a, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function tone(t, { freq, type = 'sine', peak = 0.3, a = 0.005, dec = 0.2, to = null, lp = null, dest = out }) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + dec);
    let node = o;
    if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.7; o.connect(f); node = f; }
    node.connect(g); g.connect(dest);
    env(g, t, peak, a, dec);
    o.start(t); o.stop(t + a + dec + 0.05);
  }
  function noise(t, { type = 'bandpass', freq = 1500, q = 1, peak = 0.3, a = 0.003, dec = 0.08, sweepTo = null, dest = out }) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + a + dec);
    s.connect(f); f.connect(g); g.connect(dest);
    env(g, t, peak, a, dec);
    s.start(t, Math.random() * 0.5); s.stop(t + a + dec + 0.05);
  }
  // แตรทองเหลือง: sawtooth + เสียงคู่ห้าเบา ๆ ผ่าน lowpass ที่เปิดออกตอนเป่า
  function horn(t, freq, dur, peak = 0.16, bright = 1800) {
    [[freq, 1], [freq * 1.5, 0.35], [freq * 2, 0.25]].forEach(([fq, k]) => {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(fq * 0.985, t); o.frequency.linearRampToValueAtTime(fq, t + 0.05);
      f.type = 'lowpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(bright * 0.35, t); f.frequency.linearRampToValueAtTime(bright, t + 0.06); f.frequency.linearRampToValueAtTime(bright * 0.6, t + dur);
      o.connect(f); f.connect(g); g.connect(out);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak * k, t + 0.035);
      g.gain.setValueAtTime(peak * k * 0.85, t + Math.max(0.05, dur - 0.08));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
      o.start(t); o.stop(t + dur + 0.2);
    });
  }
  // กลองศึก: เสียงทุ้มตกระดับ + noise ต่ำเป็นหนังกลอง
  function drum(t, peak = 0.5) {
    tone(t, { freq: 120, to: 48, peak, a: 0.004, dec: 0.32 });
    noise(t, { type: 'lowpass', freq: 380, q: 0.6, peak: peak * 0.5, dec: 0.12 });
  }

  // ---------------------------------------------------------------- 8 เหตุการณ์ (+ ลมหนาว)
  const SOUNDS = {
    // ไม้/กระดาษคลิกสั้น นุ่มหู
    click(t) {
      noise(t, { freq: 2100, q: 1.4, peak: 0.55, dec: 0.03 });
      tone(t, { freq: 760, type: 'triangle', to: 480, peak: 0.3, a: 0.002, dec: 0.05 });
    },
    // เหรียญทอง: สองโน้ตใสซ้อนเสียงโลหะ
    coin(t) {
      [[1318.5, 0], [1975.5, 0.07]].forEach(([f, d]) => {
        tone(t + d, { freq: f, type: 'triangle', peak: 0.2, a: 0.002, dec: 0.32 });
        tone(t + d, { freq: f * 2.76, peak: 0.05, a: 0.002, dec: 0.12 });
      });
      noise(t, { type: 'highpass', freq: 6000, peak: 0.05, dec: 0.03 });
    },
    // กลองรบสามจังหวะ + แตรต่ำ
    war(t) {
      drum(t, 0.5); drum(t + 0.17, 0.4); drum(t + 0.34, 0.55);
      horn(t + 0.3, 110, 0.55, 0.14, 700);
    },
    // แตรชัยสั้น ๆ: G4 C5 E5 (ค้าง)
    capture(t) {
      horn(t, 392, 0.11); horn(t + 0.12, 523.3, 0.11); horn(t + 0.24, 659.3, 0.42, 0.17);
      drum(t + 0.24, 0.3);
    },
    // ใบมีด/กรีดกระดาษ: noise กวาดขึ้น + ประกายโลหะ
    covert(t) {
      noise(t, { freq: 1800, sweepTo: 7500, q: 1.6, peak: 0.5, a: 0.02, dec: 0.16 });
      tone(t + 0.12, { freq: 2637, peak: 0.1, a: 0.002, dec: 0.22 });
      tone(t + 0.12, { freq: 3951, peak: 0.05, a: 0.002, dec: 0.15 });
    },
    // พลิกหน้ากระดาษ: สองจังหวะกรอบแกรบ
    season(t) {
      noise(t, { freq: 1400, sweepTo: 3200, q: 0.7, peak: 0.45, a: 0.015, dec: 0.09 });
      noise(t + 0.07, { freq: 2600, sweepTo: 900, q: 0.7, peak: 0.36, a: 0.01, dec: 0.13 });
    },
    // ลมหนาวเบา ๆ (เข้าฤดูเหมันต์)
    winter(t) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; s.loop = true;
      f.type = 'bandpass'; f.Q.value = 2.5;
      f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(720, t + 0.8); f.frequency.linearRampToValueAtTime(450, t + 1.8);
      s.connect(f); f.connect(g); g.connect(out);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 2);
      s.start(t); s.stop(t + 2.1);
    },
    // แตรชัยชนะ: C5 E5 G5 C6
    victory(t) {
      [[523.3, 0, 0.16], [659.3, 0.17, 0.16], [784, 0.34, 0.16], [1046.5, 0.52, 0.8]].forEach(([f, d, dur]) => horn(t + d, f, dur, 0.15, 2400));
      drum(t, 0.35); drum(t + 0.52, 0.45);
    },
    // พ่ายแพ้: โน้ตต่ำไล่ลง + กลองหม่น
    defeat(t) {
      [[196, 0, 0.5], [174.6, 0.5, 0.5], [146.8, 1.0, 1.1]].forEach(([f, d, dur]) => {
        tone(t + d, { freq: f, type: 'triangle', peak: 0.2, a: 0.04, dec: dur, lp: 900 });
        tone(t + d, { freq: f / 2, type: 'sine', peak: 0.12, a: 0.04, dec: dur });
      });
      drum(t + 1.0, 0.4);
    },
  };

  function play(name) {
    if (!on || !SOUNDS[name]) return;
    const now = performance.now();
    if (last[name] && now - last[name] < (LONG_COOLDOWN[name] || COOLDOWN)) return; // กันเสียงรัวซ้อน
    last[name] = now;
    const c = ensure();
    if (!c) return;
    if (c.state !== 'running') c.resume().catch(() => {});
    try { SOUNDS[name](c.currentTime + 0.005); } catch (e) { /* เบราว์เซอร์ไม่รองรับบางโหนด: เงียบไป ไม่ให้เกมสะดุด */ }
  }

  function setEnabled(v) {
    on = !!v;
    store.set(on ? '1' : '0');
    if (!out) return;
    // ปิด = ลดเสียงหลักเป็น 0 ทันที (ตัดหางเสียงที่ยังค้างด้วย) แล้วพัก AudioContext
    const t = ctx.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setValueAtTime(on ? 0.55 : 0, t);
    if (on) ctx.resume().catch(() => {}); else ctx.suspend().catch(() => {});
  }

  // ไอคอนลำโพง (24×24) สำหรับปุ่มเปิด/ปิดเสียง
  const ICON_ON = 'M3 9h4l5-4v14l-5-4H3z M15.5 8.5a5 5 0 0 1 0 7l-1.4-1.4a3 3 0 0 0 0-4.2z M18.4 5.6a9 9 0 0 1 0 12.8L17 17a7 7 0 0 0 0-9.9z';
  const ICON_OFF = 'M3 9h4l5-4v14l-5-4H3z M15.3 9.7l1.4-1.4 2.3 2.3 2.3-2.3 1.4 1.4-2.3 2.3 2.3 2.3-1.4 1.4-2.3-2.3-2.3 2.3-1.4-1.4 2.3-2.3z';
  const iconSVG = () => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${on ? ICON_ON : ICON_OFF}"/></svg>`;

  return {
    play, unlock, setEnabled,
    enabled: () => on,
    icon: iconSVG,
    get state() { return ctx ? ctx.state : 'none'; },
  };
})();
