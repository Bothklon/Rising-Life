// ส่วนติดต่อผู้ใช้: วาดแผนที่, แผงควบคุม, หน้าต่าง modal
'use strict';

const $ = s => document.querySelector(s);
const SVGNS = 'http://www.w3.org/2000/svg';

const UI = {
  selected: null,
  mode: null,          // null | 'march'
  modalQueue: [],

  // ---------- หน้าเริ่ม ----------
  initStart() {
    const wrap = $('#house-cards');
    wrap.innerHTML = HOUSES.map(h => `
      <div class="house-card" data-id="${h.id}" style="--hc:${h.color}">
        <div class="sigil">${h.sigil}</div>
        <h3>${h.name}</h3>
        <div class="motto">${h.motto}</div>
        <div class="desc">${h.desc}</div>
        <div class="trait">✦ ${h.traitText}</div>
      </div>`).join('');
    wrap.querySelectorAll('.house-card').forEach(c => c.addEventListener('click', () => {
      newGame(c.dataset.id); UI.startGame();
      UI.showModal({
        icon: house(G.player).sigil, title: 'ยุคแห่งการชิงบัลลังก์',
        html: `<p>คุณคือ <b>${house(G.player).lord}</b> ประมุขแห่ง${house(G.player).name}</p>
               <p>แต่ละฤดูคุณมี <b>${CONFIG.apPerTurn} แต้มคำสั่ง</b> ใช้เพื่อยกทัพ เกณฑ์ทหาร เสริมป้อม หรือดำเนินการทูต</p>
               <p>คลิกดินแดนบนแผนที่เพื่อเลือก แล้วสั่งการจากแผงด้านขวา ระวัง <b>❄️ เหมันต์</b> — ไร่นาจะไม่ให้ผลผลิต</p>`,
        buttons: [{ text: 'เริ่มการชิงบัลลังก์ ⚔️', primary: true }],
      });
    }));
    if (hasSave()) {
      const b = $('#btn-continue');
      b.classList.remove('hidden');
      b.onclick = () => { if (loadGame()) UI.startGame(); };
    }
  },

  startGame() {
    $('#start').classList.add('hidden');
    $('#game').classList.remove('hidden');
    UI.selected = G.houses[G.player].seat;
    if (G.regions[UI.selected].owner !== G.player) UI.selected = regionsOf(G.player)[0]?.id ?? null;
    UI.mode = null;
    UI.drawMapBase();
    UI.render();
  },

  // ---------- แผนที่ ----------
  drawMapBase() {
    const svg = $('#map');
    svg.innerHTML = `
      <defs>
        <radialGradient id="parch" cx="50%" cy="45%" r="70%">
          <stop offset="0%" stop-color="#e3cfa4"/><stop offset="70%" stop-color="#c4a873"/><stop offset="100%" stop-color="#8f7447"/>
        </radialGradient>
        <linearGradient id="sea" x1="0" x2="1"><stop offset="0" stop-color="#3d6a7a" stop-opacity="0"/><stop offset="1" stop-color="#3d6a7a" stop-opacity=".55"/></linearGradient>
        <filter id="shadow"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity=".5"/></filter>
      </defs>
      <rect width="1000" height="700" fill="url(#parch)"/>
      <path d="M1000,0 L860,0 C 800,120 960,180 900,330 C 860,420 990,520 940,700 L1000,700 Z" fill="url(#sea)"/>
      <path d="M0,700 L0,600 C 120,640 160,690 240,700 Z" fill="#3d6a7a" opacity=".35"/>
      <g opacity=".35" font-size="28" text-anchor="middle">
        <text x="420" y="60">🏔️</text><text x="590" y="50">🏔️</text><text x="90" y="200">🏔️</text>
        <text x="250" y="230">🌲</text><text x="440" y="200">🌲</text><text x="110" y="560">🌲</text>
        <text x="900" y="640">🏜️</text><text x="720" y="680">🏜️</text><text x="960" y="380">🌊</text>
      </g>
      <g opacity=".6" font-family="Mitr" fill="#5a4024" text-anchor="middle">
        <text x="70" y="660" font-size="40">✵</text><text x="70" y="690" font-size="12">อัสดง</text>
      </g>
      <g id="edges"></g><g id="regions"></g>`;
    const eg = svg.querySelector('#edges');
    EDGES.forEach(([a, b]) => {
      const l = document.createElementNS(SVGNS, 'line');
      l.setAttribute('x1', REGIONS[a].x); l.setAttribute('y1', REGIONS[a].y);
      l.setAttribute('x2', REGIONS[b].x); l.setAttribute('y2', REGIONS[b].y);
      l.setAttribute('class', 'edge');
      eg.appendChild(l);
    });
  },

  renderMap() {
    const g = $('#regions');
    g.innerHTML = '';
    const targets = UI.mode === 'march' && UI.selected != null ? NEIGHBORS[UI.selected] : [];
    G.regions.forEach(r => {
      const h = house(r.owner);
      const el = document.createElementNS(SVGNS, 'g');
      const cls = ['region'];
      if (r.id === UI.selected) cls.push('selected');
      if (targets.includes(r.id)) { cls.push('target'); if (r.owner === G.player) cls.push('friendly'); }
      el.setAttribute('class', cls.join(' '));
      el.setAttribute('transform', `translate(${r.x},${r.y})`);
      const rad = r.capital ? 42 : 34;
      el.innerHTML = `
        <circle class="body" r="${rad}" fill="${h.color}" filter="url(#shadow)"></circle>
        ${r.fort ? `<text y="${-rad + 4}" font-size="16">${'🏰'.repeat(1)}<tspan font-size="11" dx="-2">${r.fort}</tspan></text>` : ''}
        ${r.capital ? `<text y="${-rad - 6}" font-size="24">👑</text>` : ''}
        <text y="-6" font-size="18">${h.sigil}</text>
        <text class="troops" y="20">${r.troops}</text>
        <text class="rname" y="${rad + 18}">${r.name}</text>
        ${r.owner !== 'neutral' && r.unrest >= 60 ? `<text x="${rad - 4}" y="${-rad + 14}" font-size="16">🔥</text>` : ''}`;
      el.addEventListener('click', () => UI.onRegionClick(r.id));
      g.appendChild(el);
    });
    $('#map-hint').textContent = UI.mode === 'march' ? '🎯 เลือกดินแดนติดกันเพื่อเคลื่อนทัพหรือโจมตี (คลิกที่เดิมเพื่อยกเลิก)' : '';
  },

  onRegionClick(id) {
    if (G.over) { UI.selected = id; UI.render(); return; }
    if (UI.mode === 'march') {
      const from = UI.selected;
      UI.mode = null;
      if (id !== from && NEIGHBORS[from].includes(id)) { UI.askMarch(from, id); return; }
    }
    UI.selected = id;
    UI.render();
  },

  // ---------- แถบบน ----------
  renderTopbar() {
    const p = G.houses[G.player], inc = incomeOf(G.player), s = season();
    const d = v => `<span class="delta ${v >= 0 ? 'pos' : 'neg'}">${v >= 0 ? '+' : ''}${v}</span>`;
    let throne = 'นครบัลลังก์: ไร้ผู้ครอง';
    if (G.throneHolder) {
      const th = G.houses[G.throneHolder];
      throne = `👑 ${th.sigil} ${th.name} ครองนครบัลลังก์ ${G.throneCount}/${CONFIG.throneHoldToWin} ฤดู`;
    }
    $('#topbar').innerHTML = `
      <div class="topbar-house"><span class="sigil" style="background:${p.color}">${p.sigil}</span>${p.name}</div>
      <div class="topbar-item" title="ทอง (รายได้สุทธิต่อฤดู)">💰 <b>${p.gold}</b> ${d(inc.gold)}</div>
      <div class="topbar-item" title="เสบียง (สุทธิต่อฤดู)">🌾 <b>${p.food}</b> ${d(inc.food)}</div>
      <div class="topbar-item" title="อิทธิพล">📜 <b>${p.influence}</b> ${d(inc.influence)}</div>
      <div class="topbar-item" title="ทหารทั้งหมด">🪖 <b>${troopsOf(G.player)}</b></div>
      <div class="topbar-item">${s.icon} ${s.name} ปีที่ ${year()}</div>
      <div class="ap" title="แต้มคำสั่งที่เหลือ">คำสั่ง ${Array.from({ length: CONFIG.apPerTurn }, (_, i) => `<i class="${i < G.ap ? 'on' : ''}"></i>`).join('')}</div>
      <div class="throne-status">${throne}</div>`;
  },

  // ---------- แผงข้อมูลดินแดน ----------
  renderPanel() {
    const panel = $('#panel');
    if (UI.selected == null) { panel.innerHTML = '<p>คลิกดินแดนบนแผนที่</p>'; return; }
    const r = G.regions[UI.selected], h = house(r.owner);
    const own = r.owner === G.player;
    const can = Actions.canAct();
    const p = G.houses[G.player];
    let relLine = '';
    if (r.owner !== 'neutral' && !own) {
      const rel = getRel(G.player, r.owner);
      relLine = `<div>ความสัมพันธ์: <b style="color:${rel >= 0 ? 'var(--good)' : 'var(--bad)'}">${rel}</b>${isAllied(G.player, r.owner) ? ' <span class="tag ally">พันธมิตร</span>' : ''}</div>`;
    }
    const fortCost = r.fort < 3 ? CONFIG.fortCost[r.fort] : null;
    panel.innerHTML = `
      <h3 style="color:${h.color};filter:brightness(1.35)">${r.capital ? '👑 ' : ''}${r.name}</h3>
      <div class="owner">${h.sigil} ${h.name}${h.lord ? ' — ' + h.lord : ''}</div>
      ${relLine}
      <div class="stats">
        <div><span>ทหาร</span> <b>${r.troops}</b></div>
        <div><span>กำแพง</span> <b>${'▮'.repeat(r.fort)}${'▯'.repeat(3 - r.fort)}</b></div>
        <div><span>ทอง/ฤดู</span> <b>${r.gold}</b></div>
        <div><span>เสบียง/ฤดู</span> <b>${r.food}</b></div>
        <div><span>พลังป้องกัน</span> <b>${Math.round(strengthDef(r))}</b></div>
        <div><span>ความไม่สงบ</span> <b style="color:${r.unrest > 60 ? 'var(--bad)' : 'inherit'}">${r.owner === 'neutral' ? '-' : r.unrest + '%'}</b></div>
      </div>
      ${own ? `
      <div class="actions">
        <button class="btn" id="a-march" ${can && r.troops > 1 ? '' : 'disabled'}>⚔️ ยกทัพ</button>
        <button class="btn" id="a-recruit" ${can && p.gold >= CONFIG.recruitCost ? '' : 'disabled'}>🪖 เกณฑ์ทหาร</button>
        <button class="btn" id="a-fort" ${can && fortCost && p.gold >= fortCost ? '' : 'disabled'}>🏰 กำแพง ${fortCost ? `(${fortCost})` : 'สูงสุด'}</button>
        <button class="btn" id="a-feast" ${can && p.gold >= CONFIG.feastCost ? '' : 'disabled'}>🍖 งานเลี้ยง (${CONFIG.feastCost})</button>
      </div>` : `<p style="font-size:13px;color:var(--muted)">${UI.attackHint(r)}</p>`}`;
    if (own) {
      $('#a-march').onclick = () => { UI.mode = 'march'; UI.render(); };
      $('#a-recruit').onclick = () => UI.askRecruit(r.id);
      $('#a-fort').onclick = () => { Actions.fortify(r.id); UI.render(); };
      $('#a-feast').onclick = () => { Actions.feast(r.id); UI.render(); };
    }
  },

  attackHint(r) {
    const from = NEIGHBORS[r.id].map(n => G.regions[n]).filter(n => n.owner === G.player);
    if (!from.length) return 'ดินแดนนี้ไม่ติดกับดินแดนของคุณ';
    const best = Math.max(...from.map(f => strengthAtk(G.player, f.troops - 1)));
    const ratio = best / Math.max(1, strengthDef(r));
    const verdict = ratio > 1.4 ? 'ได้เปรียบมาก' : ratio > 1.05 ? 'พอมีโอกาส' : ratio > 0.8 ? 'เสี่ยงสูง' : 'แทบไม่มีหวัง';
    return `ติดกับดินแดนของคุณ — กำลังโจมตีสูงสุด ${Math.round(best)} เทียบกับพลังป้องกัน ${Math.round(strengthDef(r))} (${verdict})`;
  },

  renderLog() {
    $('#log').innerHTML = G.log.slice(0, 80).map(l => `<li class="${l.cls}">${l.text}</li>`).join('');
  },

  renderButtons() {
    const can = Actions.canAct();
    $('#btn-tax').disabled = !can;
    $('#btn-end').disabled = G.over;
    $('#btn-end').textContent = G.over ? '🏁 จบเกม' : G.ap > 0 ? `⏳ จบฤดู (เหลือ ${G.ap} คำสั่ง)` : '⏳ จบฤดู';
  },

  render() {
    UI.renderTopbar(); UI.renderMap(); UI.renderPanel(); UI.renderLog(); UI.renderButtons();
  },

  // ---------- Modal ----------
  showModal(opts) {
    if (!$('#modal').classList.contains('hidden')) { UI.modalQueue.push(opts); return; }
    const box = $('#modal-box');
    box.innerHTML = `
      ${opts.icon ? `<div class="big-icon">${opts.icon}</div>` : ''}
      ${opts.title ? `<h2>${opts.title}</h2>` : ''}
      <div class="modal-body">${opts.html || ''}</div>
      <div class="modal-buttons">${(opts.buttons || [{ text: 'ตกลง' }]).map((b, i) =>
        `<button class="btn ${b.primary ? 'btn-primary' : ''} ${b.danger ? 'btn-danger' : ''}" data-i="${i}" style="${b.primary ? 'width:auto' : ''}">${b.text}</button>`).join('')}</div>`;
    $('#modal').classList.remove('hidden');
    if (opts.onOpen) opts.onOpen(box);
    box.querySelectorAll('.modal-buttons .btn').forEach(btn => btn.onclick = () => {
      const b = (opts.buttons || [{}])[+btn.dataset.i];
      const keep = b.onClick ? b.onClick(box) === 'keep' : false;
      if (!keep) UI.closeModal();
      UI.render();
    });
  },
  closeModal() {
    $('#modal').classList.add('hidden');
    const next = UI.modalQueue.shift();
    if (next) UI.showModal(next);
  },
  toast(msg) {
    const t = $('#toast'); t.innerHTML = msg; t.classList.add('show');
    clearTimeout(UI._tt); UI._tt = setTimeout(() => t.classList.remove('show'), 2600);
  },

  slider(max, val, label) {
    return `<div class="slider-row"><span>${label}</span><input type="range" id="amt" min="1" max="${max}" value="${val}"><output id="amt-out">${val}</output></div>`;
  },
  bindSlider(box, extra) {
    const s = box.querySelector('#amt'), o = box.querySelector('#amt-out');
    const upd = () => { o.textContent = s.value; if (extra) extra(+s.value); };
    s.oninput = upd; upd();
  },

  askMarch(fromId, toId) {
    const from = G.regions[fromId], to = G.regions[toId];
    const max = from.troops - 1;
    const friendly = to.owner === G.player;
    const allied = !friendly && to.owner !== 'neutral' && isAllied(G.player, to.owner);
    UI.showModal({
      icon: friendly ? '🚶' : '⚔️',
      title: friendly ? `เคลื่อนทัพไป ${to.name}` : `บุก ${to.name}`,
      html: `${allied ? '<p style="color:var(--bad)"><b>⚠️ นี่คือดินแดนของพันธมิตร! การโจมตีถือเป็นการทรยศ</b></p>' : ''}
        <p>จาก <b>${from.name}</b> (${from.troops} นาย — ต้องเหลือไว้อย่างน้อย 1)</p>
        ${UI.slider(max, max, 'จำนวน')}
        ${friendly ? '' : `<p id="odds"></p>`}`,
      onOpen: box => UI.bindSlider(box, v => {
        const o = box.querySelector('#odds'); if (!o) return;
        const a = strengthAtk(G.player, v), d = Math.max(1, strengthDef(to));
        const ratio = a / d;
        o.innerHTML = `พลังโจมตี <b>${Math.round(a)}</b> vs พลังป้องกัน <b>${Math.round(d)}</b> — ${ratio > 1.4 ? '🟢 ได้เปรียบมาก' : ratio > 1.05 ? '🟡 พอมีโอกาส' : ratio > 0.8 ? '🟠 เสี่ยงสูง' : '🔴 แทบไม่มีหวัง'}`;
      }),
      buttons: [
        { text: 'ยกเลิก' },
        { text: friendly ? 'เคลื่อนทัพ' : 'โจมตี!', primary: true, danger: allied, onClick: box => {
          const n = +box.querySelector('#amt').value;
          Actions.march(fromId, toId, n);
          if (G.regions[toId].owner === G.player) UI.selected = toId;
          UI.afterAction();
        } },
      ],
    });
  },

  askRecruit(regionId) {
    const p = G.houses[G.player];
    const max = Math.floor(p.gold / CONFIG.recruitCost);
    const winter = season().name === 'เหมันต์';
    UI.showModal({
      icon: '🪖', title: `เกณฑ์ทหารที่ ${G.regions[regionId].name}`,
      html: `<p>ทหาร 1 นาย = ${CONFIG.recruitCost} ทอง · กินเสบียง ${CONFIG.foodPerTroop}/ฤดู${winter ? ' (x1.5 ในฤดูหนาว)' : ''} · ความไม่สงบ +10</p>
        ${UI.slider(max, Math.min(max, 30), 'จำนวน')}<p id="cost"></p>`,
      onOpen: box => UI.bindSlider(box, v => { box.querySelector('#cost').innerHTML = `ค่าใช้จ่าย: <b>${v * CONFIG.recruitCost}</b> ทอง`; }),
      buttons: [{ text: 'ยกเลิก' }, { text: 'เกณฑ์', primary: true, onClick: box => { Actions.recruit(regionId, +box.querySelector('#amt').value); } }],
    });
  },

  // ---------- ราชสำนัก (การทูต) ----------
  openCourt() {
    const p = G.houses[G.player];
    const can = Actions.canAct();
    const rows = Object.values(G.houses).filter(h => !h.isPlayer).map(h => {
      if (!h.alive) return `<div class="court-row"><div class="sigil" style="background:#333">${h.sigil}</div><div><b>${h.name}</b><span class="tag dead">ล่มสลาย</span></div></div>`;
      const rel = getRel(G.player, h.id), ally = isAllied(G.player, h.id);
      const status = ally ? '<span class="tag ally">พันธมิตร</span>' : rel < -30 ? '<span class="tag war">ศัตรู</span>' : '<span class="tag neutral">เป็นกลาง</span>';
      const relColor = rel >= 0 ? 'var(--good)' : 'var(--bad)';
      const b = (act, label, ok) => `<button class="btn btn-small" data-act="${act}" data-id="${h.id}" ${can && ok ? '' : 'disabled'}>${label}</button>`;
      return `<div class="court-row">
        <div class="sigil" style="background:${h.color}">${h.sigil}</div>
        <div>
          <b>${h.name}</b>${status}<br>
          <small>${h.lordAlive ? h.lord : '⚰️ ไร้ประมุข'} · ${regionsOf(h.id).length} ดินแดน · ${troopsOf(h.id)} ทหาร · ${h.gold} ทอง</small>
          <div class="bar" style="margin-top:4px"><div style="width:${(rel + 100) / 2}%;background:${relColor}"></div></div>
          <small>ความสัมพันธ์ ${rel} · โอกาสรับพันธมิตร ~${Math.round(aiAllianceChance(h.id, G.player) * 100)}%</small>
          <div class="btns">
            ${b('gift', `🎁 บรรณาการ (${CONFIG.giftCost}💰)`, p.gold >= CONFIG.giftCost)}
            ${ally ? `<button class="btn btn-small" data-act="break" data-id="${h.id}">📜 ยกเลิกพันธมิตร</button>`
                   : b('ally', `🤝 พันธมิตร (${CONFIG.allianceInfluence}📜)`, p.influence >= CONFIG.allianceInfluence)}
            ${b('marry', `💍 อภิเษก (${CONFIG.marriageInfluence}📜)`, p.influence >= CONFIG.marriageInfluence)}
            ${b('sabotage', `🕯️ เผายุ้งฉาง (${CONFIG.sabotageCost}💰)`, p.gold >= CONFIG.sabotageCost)}
            ${b('assassin', `🗡️ ลอบสังหาร (${CONFIG.assassinCost}💰)`, p.gold >= CONFIG.assassinCost && h.lordAlive)}
          </div>
        </div></div>`;
    }).join('');
    UI.showModal({
      title: '🏛️ ราชสำนัก — การทูตและแผนการลับ',
      html: `<p style="color:var(--muted);font-size:13px">แต่ละการกระทำใช้ 1 คำสั่ง (เหลือ ${G.ap}) · ลอบสังหารสำเร็จ ${Math.round((0.3 + (p.trait === 'spy' ? 0.2 : 0)) * 100)}% · เผายุ้งฉางสำเร็จ ${Math.round((0.55 + (p.trait === 'spy' ? 0.2 : 0)) * 100)}%</p>${rows}`,
      buttons: [{ text: 'ปิด' }],
      onOpen: box => box.querySelectorAll('[data-act]').forEach(btn => btn.onclick = () => {
        const id = btn.dataset.id;
        const fn = { gift: 'gift', ally: 'proposeAlliance', marry: 'marriage', sabotage: 'sabotage', assassin: 'assassinate', break: 'breakAlliance' }[btn.dataset.act];
        Actions[fn](id);
        UI.toast(G.log[0].text);
        UI.closeModal(); UI.render(); UI.openCourt();
      }),
    });
  },

  // ---------- จบฤดู ----------
  afterAction() {
    UI.render();
    if (G.over) UI.showGameOver();
  },

  endTurn() {
    if (G.over) { UI.showGameOver(); return; }
    const doEnd = () => {
      UI.mode = null;
      const res = endTurn();
      if (UI.selected != null && G.regions[UI.selected].owner !== G.player) {
        const mine = regionsOf(G.player);
        if (mine.length) UI.selected = mine[0].id;
      }
      UI.render();
      if (G.over) { UI.showGameOver(); return; }
      saveGame();
      res.events.forEach(ev => UI.showModal({ icon: ev.icon, title: ev.title, html: `<p>${ev.text}</p>` }));
      UI.processOffers();
      if (season().name === 'เหมันต์') UI.toast('❄️ เหมันต์มาเยือน! เสบียงจะร่อยหรอเร็วขึ้น');
    };
    if (G.ap > 0) {
      UI.showModal({
        title: 'จบฤดูทั้งที่ยังมีคำสั่งเหลือ?', html: `<p>คุณยังเหลือ ${G.ap} คำสั่ง</p>`,
        buttons: [{ text: 'กลับไป' }, { text: 'จบฤดู', primary: true, onClick: () => { setTimeout(doEnd, 0); } }],
      });
    } else doEnd();
  },

  processOffers() {
    const offers = G.pendingOffers.splice(0);
    offers.forEach(o => {
      const h = G.houses[o.from];
      if (!h.alive || isAllied(o.from, G.player)) return;
      UI.showModal({
        icon: h.sigil, title: `ทูตจาก${h.name}`,
        html: `<p>${h.lord} ส่งสาส์นมาเสนอการเป็น <b>พันธมิตร</b> กับ${G.houses[G.player].name}</p><p style="color:var(--muted)">พันธมิตรจะไม่โจมตีกัน (เว้นแต่จะทรยศ)</p>`,
        buttons: [
          { text: 'ปฏิเสธ', onClick: () => { addRel(o.from, G.player, -10); log(`✋ คุณปฏิเสธข้อเสนอของ${h.name}`); } },
          { text: 'ตอบรับ 🤝', primary: true, onClick: () => { setAlliance(o.from, G.player, true); addRel(o.from, G.player, 10); log(`🤝 คุณเป็นพันธมิตรกับ${h.name}แล้ว`, 'good'); } },
        ],
      });
    });
  },

  showGameOver() {
    const r = G.result;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ไม่เป็นไร */ }
    const ranked = Object.values(G.houses).sort((a, b) => score(b.id) - score(a.id));
    UI.showModal({
      icon: r.result === 'win' ? '🏆' : '☠️',
      title: r.result === 'win' ? 'ชัยชนะ!' : 'พ่ายแพ้',
      html: `<p>${r.text}</p><p style="color:var(--muted)">ฤดูที่ ${G.turn + 1} (ปีที่ ${year()})</p>
        <ol>${ranked.map(h => `<li>${h.sigil} ${h.name} — คะแนน ${Math.round(h.alive ? score(h.id) : 0)}</li>`).join('')}</ol>`,
      buttons: [{ text: 'ดูแผนที่' }, { text: 'เล่นใหม่', primary: true, onClick: () => location.reload() }],
    });
  },

  showHelp() {
    UI.showModal({
      title: '❓ วิธีเล่น',
      html: `<div class="help">
        <p><b>เป้าหมาย:</b> ครอง 👑 นครบัลลังก์ ${CONFIG.throneHoldToWin} ฤดูติดกัน, กำจัดทุกตระกูล หรือมีคะแนนสูงสุดเมื่อครบ ${CONFIG.maxTurns / 4} ปี</p>
        <ul>
          <li><b>คำสั่ง:</b> แต่ละฤดูมี ${CONFIG.apPerTurn} คำสั่ง — ยกทัพ, เกณฑ์ทหาร, เสริมกำแพง, งานเลี้ยง, รีดภาษี และการทูตใช้อย่างละ 1</li>
          <li><b>การรบ:</b> พลังโจมตีเทียบกับพลังป้องกัน (ทหาร × โบนัสกำแพง +30%/ระดับ) มีโชคช่วย ±20%</li>
          <li><b>เสบียง:</b> ทหารทุกนายกินเสบียง ถ้าเสบียงหมดทหารจะหนีทัพ ❄️ เหมันต์ไร่นาไม่ให้ผลผลิต</li>
          <li><b>ความไม่สงบ:</b> เพิ่มเมื่อเกณฑ์ทหาร รีดภาษี หรือถูกยึด ถ้าสูงเกิน 75% อาจเกิดกบฏ 🔥 จัดงานเลี้ยงเพื่อลด</li>
          <li><b>การทูต:</b> พันธมิตรจะไม่โจมตีกัน โจมตีพันธมิตร = ทรยศ ทุกตระกูลจะเกลียดคุณ</li>
          <li><b>แผนการลับ:</b> ลอบสังหารประมุขทำให้ศัตรูอ่อนแอและเกิดความวุ่นวาย แต่ถ้าล้มเหลวจะถูกแค้น</li>
          <li>เกมบันทึกอัตโนมัติทุกต้นฤดู</li>
        </ul></div>`,
    });
  },
};

document.addEventListener('DOMContentLoaded', () => {
  UI.initStart();
  $('#btn-end').onclick = () => UI.endTurn();
  $('#btn-court').onclick = () => UI.openCourt();
  $('#btn-help').onclick = () => UI.showHelp();
  $('#btn-tax').onclick = () => { Actions.tax(); UI.render(); };
  $('#btn-save').onclick = () => UI.toast(saveGame() ? '💾 บันทึกเกมแล้ว' : 'บันทึกไม่สำเร็จ');
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$('#modal').classList.contains('hidden')) UI.closeModal();
      else if (UI.mode) { UI.mode = null; UI.render(); }
    }
  });
});
