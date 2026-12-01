// เสียงทั้งหมดของเกม สังเคราะห์ด้วย Web Audio API — ไม่มีไฟล์เสียงภายนอก
//
// เสียงเอฟเฟกต์ (SFX)
//   Sfx.play('click' | 'coin' | 'war' | 'capture' | 'covert' | 'season' | 'winter' | 'victory' | 'defeat')
//   v2: Sfx.sfxDoctrine() · Sfx.sfxEncamp() · Sfx.sfxRitual() · Sfx.sfxPermadeath()  (= play('doctrine' | 'encamp' | 'ritual' | 'permadeath'))
//   v2.1 คัตซีนปะทะ: Sfx.sfxClashWhoosh() · sfxClashStamp() · sfxImpactMelee() · sfxImpactGunpowder() · sfxImpactMagic() · sfxPaperTear()
// เพลงพื้นหลัง (BGM) แบบสุ่มสร้างสด ไม่วนลูป
//   ชั้นบรรยากาศ: ลม + เตาผิงแผ่ว ๆ (เหมันต์ = ลมหนาวหวีดเบา ๆ)
//   ชั้นทำนอง: พิณ/ฮาร์ปโทนอุ่นในสเกล D Dorian เดินโน้ตแบบสุ่ม เว้นวลีละ 4–8 วินาที
//   ช่วงวิกฤต (มีเผ่านับถอยหลังครองนครหลวงอัสดง): เสียงทุ้มต่ำ (drone) คลอเบา ๆ
//   Sfx.bgmStart() · Sfx.mood({ winter, tension }) · Sfx.duck(true/false) ระหว่างคัตซีน
//
// · สร้าง/ปลุก AudioContext ในการแตะครั้งแรก (iOS Safari / Chrome Android บล็อกเสียงจนกว่าผู้ใช้จะแตะ)
// · พับจอ/สลับแอป = หยุดทันที (suspend) แล้วเล่นต่อเมื่อกลับมา
// · สวิตช์ SFX และ BGM แยกกัน เก็บใน localStorage (ค่าเริ่มต้น เปิดทั้งคู่)
'use strict';

const Sfx = (() => {
  const KEY = 'dusk-sound', KEY_BGM = 'dusk-bgm';
  const SFX_LEVEL = 0.55, BGM_LEVEL = 0.5;
  const COOLDOWN = 50;
  // เสียงยาวเว้นนานกว่า กันแตรซ้อนเมื่อหลายจุดสั่งพร้อมกัน (เช่น ยึดเมือง + ฉากยึดบัลลังก์)
  const LONG_COOLDOWN = { war: 400, capture: 1200, victory: 2500, defeat: 2500, winter: 2500, doctrine: 1500, ritual: 900, permadeath: 2500, encamp: 600, clashWhoosh: 300, clashStamp: 300, impactMelee: 250, impactGunpowder: 400, impactMagic: 400, paperTear: 600 };
  let ctx = null, out = null, noiseBuf = null;
  const last = {};
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ไม่มี storage */ } },
  };
  let on = store.get(KEY) !== '0';
  let bgmOn = store.get(KEY_BGM) !== '0';

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return null; } }
    // SFX → compressor กันเสียงแตกเมื่อหลายเสียงซ้อนกัน
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.12;
    out = ctx.createGain();
    out.gain.value = on ? SFX_LEVEL : 0;
    out.connect(comp); comp.connect(ctx.destination);
    // noise สีขาว 1 วินาที ใช้ซ้ำทุกเสียงเอฟเฟกต์
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  const anyOn = () => on || (bgmOn && bgmWanted);
  const resume = () => { if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); };

  // ปลดล็อกเสียงในการแตะ/กดครั้งแรก: resume + เล่นบัฟเฟอร์เงียบ 1 เฟรม (ท่าที่ iOS ต้องการ)
  function unlock() {
    if (!anyOn()) return;
    const c = ensure();
    if (!c) return;
    resume();
    if (!unlock.primed) {
      unlock.primed = true;
      try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) { /* ข้าม */ }
    }
    if (bgmWanted && bgmOn && !bgm) bgmBuild();
  }
  ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(ev =>
    window.addEventListener(ev, unlock, { capture: true, passive: true }));

  // พับจอ / สลับแอป / ปิดแท็บ: หยุดทุกเสียงทันที — กลับมาแล้วเล่นต่อ (ถ้าเบราว์เซอร์ยังไม่ยอม จะปลุกในการแตะครั้งถัดไป)
  function onHide() { stopTimer(); if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }
  function onShow() { if (!ctx || !anyOn()) return; resume(); if (bgm && bgmActiveWanted()) startTimer(); }
  document.addEventListener('visibilitychange', () => (document.hidden ? onHide() : onShow()));
  window.addEventListener('pagehide', onHide);
  window.addEventListener('pageshow', onShow);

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
    // v2 · เลือกสายพัฒนา: ระฆังทองสามใบไล่ขึ้น (D5 A5 D6) + แตรค้างเป็นคอร์ดเปิด
    doctrine(t) {
      [[587.3, 0], [880, 0.14], [1174.7, 0.28]].forEach(([f, d]) => {
        tone(t + d, { freq: f, type: 'triangle', peak: 0.18, a: 0.003, dec: 0.9 });
        tone(t + d, { freq: f * 2.4, peak: 0.05, a: 0.003, dec: 0.35 });
      });
      horn(t + 0.3, 293.7, 0.7, 0.09, 1400); horn(t + 0.3, 440, 0.7, 0.06, 1400);
    },
    // v2 · ตั้งค่าย: ตอกหลักไม้สองครั้ง + ผ้ากระโจมสะบัด
    encamp(t) {
      [0, 0.16].forEach(d => {
        tone(t + d, { freq: 210, type: 'triangle', to: 95, peak: 0.35, a: 0.002, dec: 0.09 });
        noise(t + d, { type: 'bandpass', freq: 900, q: 2.2, peak: 0.35, dec: 0.05 });
      });
      noise(t + 0.32, { freq: 700, sweepTo: 2400, q: 0.6, peak: 0.32, a: 0.03, dec: 0.18 });
      noise(t + 0.44, { freq: 2200, sweepTo: 800, q: 0.6, peak: 0.22, a: 0.02, dec: 0.16 });
    },
    // v2 · พิธีกรรม: ประกายเวทวาบขึ้นเป็นระลอก (Dorian) + เสียงทุ้มสั่นใต้พื้น
    ritual(t) {
      [587.3, 659.3, 784, 987.8, 1174.7, 1318.5].forEach((f, i) => tone(t + i * 0.06, { freq: f, type: 'sine', peak: 0.09, a: 0.01, dec: 0.5 }));
      tone(t, { freq: 73.4, type: 'sawtooth', peak: 0.12, a: 0.25, dec: 0.9, lp: 260 });
      noise(t + 0.1, { type: 'highpass', freq: 5200, sweepTo: 9000, peak: 0.08, a: 0.2, dec: 0.5 });
    },
    // v2 · ผู้บัญชาการตายถาวร: ฆ้องทุ้ม + เสียงโลหะร่วงลงพื้น + แตรต่ำไว้อาลัย
    permadeath(t) {
      tone(t, { freq: 98, type: 'sine', peak: 0.4, a: 0.004, dec: 2.2 });
      tone(t, { freq: 98 * 2.7, type: 'sine', peak: 0.1, a: 0.004, dec: 1.2 });
      noise(t + 0.45, { type: 'bandpass', freq: 3200, q: 3, peak: 0.2, dec: 0.12 });
      noise(t + 0.62, { type: 'bandpass', freq: 2600, q: 3, peak: 0.12, dec: 0.1 });
      horn(t + 0.8, 146.8, 1.1, 0.08, 600);
    },
    // v2.1 · คัตซีนปะทะ จังหวะ 1: กระดาษสไลด์เข้าฉาก — white noise ผ่าน bandpass กวาดขึ้นแล้วลง (ฟึ่บ)
    clashWhoosh(t) {
      noise(t, { type: 'bandpass', freq: 500, sweepTo: 3800, q: 0.8, peak: 0.42, a: 0.09, dec: 0.16 });
      noise(t + 0.14, { type: 'bandpass', freq: 3200, sweepTo: 700, q: 0.9, peak: 0.22, a: 0.02, dec: 0.18 });
    },
    // จังหวะ 2: ตอกตราประทับ — ทุ้มหนัก (sine ตกระดับ) + คลิกไม้แห้ง
    clashStamp(t) {
      tone(t, { freq: 140, to: 52, peak: 0.55, a: 0.003, dec: 0.22 });
      noise(t, { type: 'lowpass', freq: 420, q: 0.7, peak: 0.3, dec: 0.08 });
      tone(t + 0.004, { freq: 1180, type: 'triangle', to: 820, peak: 0.16, a: 0.001, dec: 0.04 });
      noise(t + 0.004, { type: 'bandpass', freq: 2400, q: 3, peak: 0.28, dec: 0.025 });
    },
    // จังหวะ 3 (ประชิด): เหล็กกระทบกัน — FM ไม่ลงฮาร์มอนิก + ประกาย noise สูง
    impactMelee(t) {
      [[1, 0], [0.97, 0.05]].forEach(([k, d]) => {
        const car = ctx.createOscillator(), md = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
        car.type = 'sine'; car.frequency.value = 1580 * k;
        md.type = 'sine'; md.frequency.value = 1580 * k * 1.41; mg.gain.value = 900;
        md.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(out);
        env(g, t + d, 0.14, 0.002, 0.42);
        car.start(t + d); md.start(t + d); car.stop(t + d + 0.5); md.stop(t + d + 0.5);
      });
      tone(t, { freq: 2637 * 1.13, peak: 0.06, a: 0.001, dec: 0.3 });
      noise(t, { type: 'highpass', freq: 4200, peak: 0.25, dec: 0.06 });
      noise(t, { type: 'lowpass', freq: 300, peak: 0.2, dec: 0.08 });
    },
    // จังหวะ 3 (ดินปืน): ปืนใหญ่ — บูมต่ำ + เสียงแตกกรอบแกรบตามหลัง
    impactGunpowder(t) {
      tone(t, { freq: 90, to: 32, peak: 0.6, a: 0.003, dec: 0.55 });
      noise(t, { type: 'lowpass', freq: 900, sweepTo: 160, q: 0.5, peak: 0.5, a: 0.002, dec: 0.45 });
      for (let i = 0; i < 7; i++) noise(t + 0.08 + i * 0.045 + Math.random() * 0.02, { type: 'bandpass', freq: 1800 + Math.random() * 2600, q: 4, peak: 0.12 * (1 - i / 9), dec: 0.02 });
    },
    // จังหวะ 3 (เวท): คอร์ดระยิบกวาดขึ้น + คลื่นทุ้มสั่น
    impactMagic(t) {
      [440, 554.4, 659.3, 880].forEach((f, i) => tone(t + i * 0.03, { freq: f, type: 'triangle', to: f * 1.5, peak: 0.08, a: 0.04, dec: 0.5 }));
      tone(t, { freq: 110, type: 'sawtooth', to: 220, peak: 0.12, a: 0.05, dec: 0.45, lp: 500 });
      noise(t + 0.05, { type: 'highpass', freq: 5000, sweepTo: 10000, peak: 0.07, a: 0.12, dec: 0.35 });
    },
    // ไคลแมกซ์: ฉีกกระดาษ — bandpass noise ขาดเป็นช่วง ๆ กวาดสูงขึ้น
    paperTear(t) {
      for (let i = 0; i < 9; i++) {
        const d = i * 0.035 + Math.random() * 0.012;
        noise(t + d, { type: 'bandpass', freq: 1400 + i * 260, q: 2.2, peak: 0.3 + (i % 3) * 0.06, a: 0.002, dec: 0.03 });
      }
      noise(t + 0.3, { type: 'bandpass', freq: 3600, sweepTo: 5200, q: 1.5, peak: 0.18, a: 0.01, dec: 0.12 });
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
    resume();
    try { SOUNDS[name](c.currentTime + 0.005); } catch (e) { /* เบราว์เซอร์ไม่รองรับบางโหนด: เงียบไป ไม่ให้เกมสะดุด */ }
  }

  // =================================================================== เพลงพื้นหลัง (BGM)
  let bgm = null;          // โหนดถาวรของ BGM (สร้างครั้งเดียว)
  let bgmWanted = false;   // อยู่ในหน้าเกมแล้ว (หน้าแรกเงียบ)
  let timer = null;
  let moodNow = { winter: false, tension: false };
  let ducked = false;
  let nextPhrase = 0, nextCrackle = 0, walk = 7, phraseN = 0;
  const stats = { phrases: 0, notes: [], crackles: 0, gaps: [] }; // ใช้ตรวจในเทสต์
  const bgmActiveWanted = () => bgmOn && bgmWanted;

  // D Dorian: D E F G A B C — ดีกรี 0 = D3 (MIDI 50)
  const DORIAN = [0, 2, 3, 5, 7, 9, 10];
  const degFreq = deg => {
    const oct = Math.floor(deg / 7), step = ((deg % 7) + 7) % 7;
    return 440 * Math.pow(2, (50 + oct * 12 + DORIAN[step] - 69) / 12);
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  // noise ยาว 6 วินาที (ขาว + น้ำตาล) สำหรับลม/เตาผิง — ยาวพอไม่ให้ได้ยินรอยวน
  function longNoise(brown) {
    const len = ctx.sampleRate * 6, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let v = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { v = (v + 0.02 * w) / 1.02; d[i] = v * 3.5; } else d[i] = w;
    }
    // เฟดหัวท้ายให้ต่อวนเนียน
    const f = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < f; i++) { const k = i / f; d[i] *= k; d[len - 1 - i] *= k; }
    return b;
  }
  // เสียงก้องห้องโถงหิน: impulse จาก noise ที่จางลง 2.6 วินาที
  function hallImpulse() {
    const len = Math.floor(ctx.sampleRate * 2.6), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * 0.6;
    }
    return b;
  }
  const lfo = (rate, depth, target) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(target); o.start();
    return { o, g };
  };

  function bgmBuild() {
    if (bgm || !ensure()) return;
    const bus = ctx.createGain(), duck = ctx.createGain();
    bus.gain.value = 0.0001; duck.gain.value = ducked ? 0.25 : 1;
    bus.connect(duck); duck.connect(ctx.destination);

    // ---- ชั้นบรรยากาศ (Ambient Bed) — รวมแล้วราว 8–12%
    const bed = ctx.createGain(); bed.gain.value = 1.4; bed.connect(bus);
    const windSrc = ctx.createBufferSource(); windSrc.buffer = longNoise(false); windSrc.loop = true;
    const windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 420; windF.Q.value = 0.7;
    const windG = ctx.createGain(); windG.gain.value = 0.11;
    windSrc.connect(windF); windF.connect(windG); windG.connect(bed);
    const windSweep = lfo(0.055, 160, windF.frequency);      // ลมพัดขึ้นลงช้า ๆ
    const windGust = lfo(0.037, 0.035, windG.gain);          // แรงลมไม่สม่ำเสมอ
    windSrc.start();
    const hearthSrc = ctx.createBufferSource(); hearthSrc.buffer = longNoise(true); hearthSrc.loop = true;
    const hearthF = ctx.createBiquadFilter(); hearthF.type = 'lowpass'; hearthF.frequency.value = 260;
    const hearthG = ctx.createGain(); hearthG.gain.value = 0.09;
    hearthSrc.connect(hearthF); hearthF.connect(hearthG); hearthG.connect(bed);
    hearthSrc.start();
    const crackle = ctx.createGain(); crackle.gain.value = 1; crackle.connect(bed);

    // ---- ชั้นทำนอง (พิณ/ฮาร์ป) + เสียงก้อง
    const harp = ctx.createGain(); harp.gain.value = 1;
    const verb = ctx.createConvolver(); verb.buffer = hallImpulse();
    const verbG = ctx.createGain(); verbG.gain.value = 0.42;
    harp.connect(bus); harp.connect(verb); verb.connect(verbG); verbG.connect(bus);

    // ---- เสียงทุ้มช่วงวิกฤต (Low Drone): D1+D2 (เพี้ยนเล็กน้อยให้สั่นไหว) + A2 ผ่าน lowpass
    const droneF = ctx.createBiquadFilter(); droneF.type = 'lowpass'; droneF.frequency.value = 190; droneF.Q.value = 2;
    const droneG = ctx.createGain(); droneG.gain.value = 0.0001;
    droneF.connect(droneG); droneG.connect(bus);
    const droneOsc = [[36.71, 'sine', 0.9], [73.42, 'sawtooth', 0.35], [73.9, 'sawtooth', 0.3], [110, 'sawtooth', 0.15]].map(([f, type, k]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f; g.gain.value = k; o.connect(g); g.connect(droneF); o.start();
      return o;
    });
    lfo(0.07, 60, droneF.frequency);                         // หายใจช้า ๆ

    bgm = { bus, duck, windF, windG, hearthG, crackle, harp, droneG, droneOsc, windSweep, windGust };
    applyMood(true);
    const t = ctx.currentTime;
    nextPhrase = t + rnd(1.5, 3); nextCrackle = t + 0.3;
    if (bgmActiveWanted()) fadeIn();
  }
  function fadeIn() {
    if (!bgm) return;
    const t = ctx.currentTime;
    bgm.bus.gain.cancelScheduledValues(t);
    bgm.bus.gain.setValueAtTime(Math.max(0.0001, bgm.bus.gain.value), t);
    bgm.bus.gain.exponentialRampToValueAtTime(BGM_LEVEL, t + 3);
    startTimer();
  }
  function fadeOut(sec = 0.4) {
    stopTimer();
    if (!bgm) return;
    const t = ctx.currentTime;
    bgm.bus.gain.cancelScheduledValues(t);
    bgm.bus.gain.setValueAtTime(Math.max(0.0001, bgm.bus.gain.value), t);
    bgm.bus.gain.exponentialRampToValueAtTime(0.0001, t + sec);
  }

  // อารมณ์: ปกติ / เหมันต์ (ลมหนาวหวีด เตาผิงแผ่วลง) / วิกฤต (drone + พิณทุ้มลง)
  function applyMood(instant) {
    if (!bgm) return;
    const t = ctx.currentTime, tc = instant ? 0.01 : 2.5;
    const w = moodNow.winter, x = moodNow.tension;
    bgm.windF.frequency.setTargetAtTime(w ? 950 : 420, t, tc);
    bgm.windF.Q.setTargetAtTime(w ? 2.4 : 0.7, t, tc);
    bgm.windSweep.g.gain.setTargetAtTime(w ? 320 : 160, t, tc);
    bgm.windG.gain.setTargetAtTime(w ? 0.14 : 0.11, t, tc);
    bgm.hearthG.gain.setTargetAtTime(w ? 0.06 : 0.09, t, tc);
    bgm.droneG.gain.setTargetAtTime(x ? 0.055 : 0.0001, t, x ? 4 : 2); // คลอเบา ๆ ใต้ทำนอง
  }

  // พิณ/ลูท: ฮาร์มอนิกไล่จางเร็วช้าต่างกัน + lowpass ที่ปิดลงหลังดีด (สว่าง → อุ่น) + เสียงเล็บดีดสั้น ๆ
  function pluck(t, freq, vel = 1) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'lowpass'; f.Q.value = 0.6;
    f.frequency.setValueAtTime(Math.min(freq * 8, 5200), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.6, 320), t + 1.4);
    g.gain.value = 0.17 * vel * (moodNow.tension ? 0.85 : 1);
    f.connect(g); g.connect(bgm.harp);
    const ring = freq < 160 ? 4.2 : freq < 300 ? 3.2 : 2.4;
    [[1, 1, 'triangle'], [2, 0.42, 'sine'], [3, 0.2, 'sine'], [4.02, 0.09, 'sine'], [5.03, 0.05, 'sine']].forEach(([k, amp, type], i) => {
      const o = ctx.createOscillator(), pg = ctx.createGain();
      o.type = type; o.frequency.value = freq * k;
      o.detune.value = rnd(-4, 4);
      o.connect(pg); pg.connect(f);
      const dec = ring / (1 + i * 0.9);
      pg.gain.setValueAtTime(0.0001, t);
      pg.gain.exponentialRampToValueAtTime(amp, t + 0.006);
      pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.006 + dec);
      o.start(t); o.stop(t + dec + 0.05);
    });
    noise(t, { freq: Math.min(freq * 5, 6000), q: 3, peak: 0.05 * vel, a: 0.001, dec: 0.012, dest: f });
    stats.notes.push(Math.round(freq * 100) / 100);
  }

  // วลีทำนอง: เดินโน้ตแบบสุ่ม (ก้าวเล็กบ่อยกว่าก้าวใหญ่) แล้วมักจบที่โน้ตคอร์ด Dm (D F A)
  function phrase(t) {
    const lo = moodNow.tension ? 0 : 3, hi = moodNow.tension ? 9 : 13;
    const r = Math.random();
    const kind = r < 0.3 ? 1 : r < 0.6 ? 2 : r < 0.85 ? pick([3, 4]) : 0; // 0 = คู่เสียงกับเบส
    const step = () => { walk = Math.max(lo, Math.min(hi, walk + pick([-2, -1, -1, -1, 1, 1, 1, 2, 0, 3, -3]))); return walk; };
    let tt = t;
    if (kind === 0) {
      const root = pick([0, 4, 0, 3]);                       // D / A / D / G
      // คอร์ดดีดกวาด: เสียงเบาลงเพราะดังพร้อมกันสามเสียง
      pluck(tt, degFreq(root - 7), 0.5);                     // เบสต่ำหนึ่งช่วงคู่แปด
      pluck(tt + 0.05, degFreq(step()), 0.42);
      pluck(tt + 0.1, degFreq(walk + 4 <= hi ? walk + 4 : walk - 3), 0.36);
    } else {
      const gap = pick([0.3, 0.38, 0.5, 0.62]);
      for (let i = 0; i < kind; i++) {
        let deg = step();
        if (i === kind - 1 && Math.random() < 0.6) { const m = ((deg % 7) + 7) % 7; if (![0, 2, 4].includes(m)) deg = walk = Math.max(lo, deg - 1); }
        pluck(tt, degFreq(deg), rnd(0.6, 1));
        tt += gap * rnd(0.85, 1.2);
      }
      if (++phraseN % 4 === 0) pluck(t, degFreq(pick([0, 0, 4]) - 7), 0.42);  // เบสรองเป็นระยะ
    }
    stats.phrases++;
  }
  // เปลวไฟแตกเปาะแปะ (สุ่มห่าง ๆ ไม่เป็นจังหวะ)
  function crackleAt(t) {
    const hot = Math.random() < 0.15;
    noise(t, { type: 'highpass', freq: rnd(1500, 4200), q: 0.7, peak: (hot ? 0.07 : 0.03) * (moodNow.winter ? 0.6 : 1), a: 0.001, dec: rnd(0.004, 0.02), dest: bgm.crackle });
    stats.crackles++;
  }

  // ตัวจัดเวลา: วางโน้ตล่วงหน้าตามนาฬิกาเสียง (ไม่ขึ้นกับความแม่นของ setTimeout)
  function schedule(until) {
    if (!bgm) return;
    const now = ctx.currentTime;
    if (nextPhrase < now - 0.5) nextPhrase = now + rnd(1, 2.5);      // กลับจากพักจอ: ไม่เล่นโน้ตที่ค้างทีเดียวรัว ๆ
    if (nextCrackle < now - 0.5) nextCrackle = now + 0.2;
    while (nextPhrase < until) {
      phrase(nextPhrase);
      const gap = rnd(4, 8);
      stats.gaps.push(Math.round(gap * 100) / 100);
      nextPhrase += gap;
    }
    while (nextCrackle < until) {
      crackleAt(nextCrackle);
      nextCrackle += -Math.log(1 - Math.random()) * (moodNow.winter ? 0.9 : 0.45) + 0.03;
    }
  }
  function startTimer() {
    if (timer || document.hidden) return;
    timer = setInterval(() => {
      if (!ctx || ctx.state !== 'running' || document.hidden || !bgmActiveWanted()) return;
      schedule(ctx.currentTime + 0.6);
    }, 200);
  }
  function stopTimer() { clearInterval(timer); timer = null; }

  // ---------------------------------------------------------------- การควบคุม
  function setEnabled(v) {
    on = !!v;
    store.set(KEY, on ? '1' : '0');
    if (!out) return;
    // ปิด = ลดเสียงเอฟเฟกต์เป็น 0 ทันที (ตัดหางเสียงที่ยังค้างด้วย)
    const t = ctx.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setValueAtTime(on ? SFX_LEVEL : 0, t);
    if (anyOn()) resume(); else ctx.suspend().catch(() => {});
  }
  function setBgmEnabled(v) {
    bgmOn = !!v;
    store.set(KEY_BGM, bgmOn ? '1' : '0');
    if (bgmOn && bgmWanted) { if (!ensure()) return; resume(); if (bgm) fadeIn(); else bgmBuild(); }
    else if (bgm) fadeOut(0.3);
    if (ctx && !anyOn()) setTimeout(() => { if (!anyOn()) ctx.suspend().catch(() => {}); }, 400);
  }
  // เข้าหน้าเกม: เริ่มเพลงพื้นหลัง (ถ้ายังไม่ได้แตะจอ จะเริ่มในการแตะครั้งแรก)
  function bgmStart() {
    bgmWanted = true;
    if (!bgmOn || !ensure()) return;
    resume();
    if (bgm) fadeIn(); else bgmBuild();
  }
  function mood(m) {
    const next = { winter: !!m.winter, tension: !!m.tension };
    if (next.winter === moodNow.winter && next.tension === moodNow.tension) return;
    moodNow = next;
    applyMood(false);
  }
  // หรี่ BGM ระหว่างคัตซีน (เหลือ 25%) แล้วค่อย ๆ คืน
  function duck(v) {
    ducked = !!v;
    if (!bgm) return;
    const t = ctx.currentTime;
    bgm.duck.gain.cancelScheduledValues(t);
    bgm.duck.gain.setTargetAtTime(ducked ? 0.25 : 1, t, ducked ? 0.12 : 0.5);
  }

  // ไอคอน (24×24): ลำโพง / ตัวโน้ต
  const ICON_ON = 'M3 9h4l5-4v14l-5-4H3z M15.5 8.5a5 5 0 0 1 0 7l-1.4-1.4a3 3 0 0 0 0-4.2z M18.4 5.6a9 9 0 0 1 0 12.8L17 17a7 7 0 0 0 0-9.9z';
  const ICON_OFF = 'M3 9h4l5-4v14l-5-4H3z M15.3 9.7l1.4-1.4 2.3 2.3 2.3-2.3 1.4 1.4-2.3 2.3 2.3 2.3-1.4 1.4-2.3-2.3-2.3 2.3-1.4-1.4 2.3-2.3z';
  const ICON_MUSIC = 'M9 18.2A3 3 0 1 1 7 15.4V5.2l12-2.4v12.4a3 3 0 1 1-2-2.8V7.6l-8 1.6z';
  const ICON_SLASH = 'M3.4 2 22 20.6 20.6 22 2 3.4z';
  const svg = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>`;

  return {
    play, unlock, setEnabled,
    sfxDoctrine: () => play('doctrine'), sfxEncamp: () => play('encamp'), sfxRitual: () => play('ritual'), sfxPermadeath: () => play('permadeath'),
    sfxClashWhoosh: () => play('clashWhoosh'), sfxClashStamp: () => play('clashStamp'), sfxImpactMelee: () => play('impactMelee'),
    sfxImpactGunpowder: () => play('impactGunpowder'), sfxImpactMagic: () => play('impactMagic'), sfxPaperTear: () => play('paperTear'),
    enabled: () => on,
    bgmEnabled: () => bgmOn, setBgmEnabled, bgmStart, mood, duck,
    // ปุ่มลำโพงบนแถบบน: เงียบทั้งหมด / เปิดทั้งหมด
    anyEnabled: () => on || bgmOn,
    setAll(v) { setEnabled(v); setBgmEnabled(v); },
    icon: () => svg(on ? ICON_ON : ICON_OFF),
    hudIcon: () => svg(on || bgmOn ? ICON_ON : ICON_OFF),
    musicIcon: () => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${ICON_MUSIC}"/>${bgmOn ? '' : `<path fill="currentColor" d="${ICON_SLASH}"/>`}</svg>`,
    get state() { return ctx ? ctx.state : 'none'; },
    // สำหรับเทสต์เท่านั้น
    _debug: { schedule: until => schedule(until), stopTimer: () => stopTimer(), stats, get bgm() { return bgm; }, get timer() { return timer; }, get mood() { return moodNow; } },
  };
})();
