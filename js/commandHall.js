// หอบัญชาการ: ผู้บัญชาการ (Hero) · คลังสรรพาวุธ (ชุด 5 ช่อง ตีชุด ย้อมสี) · สายพัฒนา (doctrine/พิธีกรรม) · เลือกยูนิตเกณฑ์
'use strict';

/* global UI, G, F, R, REGION, FACTION, DATA, UNIT, DOCTRINE, GEAR, HERO_RULES, Cmd, HeroArt, icon, esc, isMobile, Sfx, FX,
   heroesOf, heroById, heroStat, heroCombatBonus, gearCraftCost, availableUnits, recruitCost, unitSum, regionsOf, factionName, isNeutral */

const SLOT_NAME = { helm: 'หมวก', armor: 'เกราะ', weapon: 'อาวุธ', offhand: 'มือรอง', back: 'แผ่นหลัง' };
const SLOT_ORDER = ['helm', 'armor', 'weapon', 'offhand', 'back'];
const STATUS_NAME = { active: 'ประจำการ', injured: 'พักฟื้น', slain: 'สิ้นชีพ' };
const KIND_NAME = { starter: 'ผู้นำเริ่มต้น', doctrine: 'Hero ประจำสาย', successor: 'ผู้สืบทอด' };
const TAG_NAME = { infantry: 'ราบ', raider: 'จู่โจม', ranged: 'ยิงไกล', heavy: 'เกราะหนัก', gunpowder: 'ดินปืน', armor_pierce: 'เจาะเกราะ', magic: 'เวท',
  fearless: 'ไม่หนีทัพ', frenzy: 'คลั่ง', undead: 'ศพเดิน', spectral: 'ภูต', fast: 'เร็ว', dwarf: 'คนแคระ', anti_heavy: 'ล่าเกราะหนัก', elf: 'เอลฟ์', ambush: 'ซุ่ม', flank: 'โอบ' };
const pctS = v => `${v >= 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`;
// คำอธิบายค่าปรับของสายพัฒนา/ทักษะ Hero ให้คนอ่าน
const STAT_LABEL = {
  'tactic.assault': v => `โหมตี ${pctS(v)}`, 'tactic.flank': v => `ตีโอบ ${pctS(v)}`, 'tactic.siege': v => `ล้อม ${pctS(v)}`,
  'tactic.hold': v => `ปักหลัก ${pctS(v)}`, 'tactic.ambush': v => `ซุ่มตีสวน ${pctS(v)}`,
  'capture.unrest': v => `เมืองที่ยึดได้ไม่สงบแค่ ${v}%`, 'capture.unrestBonus': v => `ยึดเมืองแล้ว เมืองอื่นของผู้แพ้ไม่สงบ +${v}`,
  'capture.wallLossChance': v => `ยึดแล้วกำแพงพัง ${Math.round(v * 100)}%`, 'siege.wallBreakChance': v => `ล้อมสำเร็จ กำแพงพังถาวร ${Math.round(v * 100)}%`,
  'siege.wallDamage': v => `โบนัสกำแพงศัตรู ${pctS(-v)}`, 'wall.defenseBonus': v => `โบนัสกำแพงตัวเอง ${pctS(v)}`,
  'economy.goldIncomeMult': v => `รายได้ทอง ${pctS(v)}`, 'espionage.defense': v => `ต้านแผนลับ ${pctS(v)}`, 'espionage.chanceBonus': v => `แผนลับสำเร็จ ${pctS(v)}`,
  'region.unrestDecay': v => `ความไม่สงบลดเพิ่ม ${v}/ฤดู`, 'combat.vsUndead': v => `สู้คนตาย ${pctS(v)}`, 'combat.magicPenetration': v => `เวทเจาะกำแพง/เกราะเวท ${pctS(v)}`,
  'combat.damageTakenMult': v => `รับดาเมจ ${pctS(v)}`, 'combat.defenseDamageTakenMult': v => `รับดาเมจตอนตั้งรับ ${pctS(v)}`, 'combat.evasionChance': v => `หลบหลีก ${pctS(v)}`,
  'combat.armorPierceBonus': v => `ยูนิตเจาะเกราะ ${pctS(v)}`, 'combat.vsHeavyAndHero': v => `สู้เกราะหนักและ Hero ${pctS(v)}`,
  'unit.rangedAtkBonus': v => `พลยิงไกล ${pctS(v)}`, 'unit.magicAtkBonus': v => `ยูนิตเวท ${pctS(v)}`, 'defense.rangedVolley': () => 'ตั้งรับด้วยห่าธนู',
  'plunder.goldMult': v => `ปล้นทอง ${pctS(v)}`, 'plunder.foodBonus': v => `ปล้นเสบียง +${v}`, 'undead.raiseRateBonus': v => `ปลุกศพ ${pctS(v)}`,
  'movement.terrainPenaltyIgnore': () => 'ไม่สนภูมิประเทศ', 'unit.immuneToDesertion': () => 'ทั้งเผ่าไม่หนีทัพ',
  'hero.armyAtkMult': v => `ทัพที่นำบุก ${pctS(v)}`, 'hero.armyDefMult': v => `ทัพที่นำรับ ${pctS(v)}`, 'hero.siegeBonus': v => `ล้อม ${pctS(v)}`,
  'hero.flankBonus': v => `ตีโอบ ${pctS(v)}`, 'hero.ambushBonus': v => `ซุ่มตีสวน ${pctS(v)}`, 'hero.magicBonus': v => `ยูนิตเวทในทัพ ${pctS(v)}`,
  'hero.rangedBonus': v => `พลยิงไกลในทัพ ${pctS(v)}`, 'hero.espionageDef': v => `ต้านแผนลับ ${pctS(v)}`, 'hero.moraleAnchor': v => `ลดหนีทัพอีก ${Math.round(v * 100)}%`,
};
const statText = (stat, v) => (STAT_LABEL[stat] ? STAT_LABEL[stat](v) : `${stat} ${v}`);
const RITUAL_FX = {
  regionUnrest: e => `ความไม่สงบ ${e.amount > 0 ? '+' : ''}${e.amount}`, regionDefBuff: e => `ป้องกัน ${pctS(e.amount)} ${e.duration} ฤดู`,
  regionAtkBuff: e => `บุกจากเมืองนี้ ${pctS(e.amount)} ${e.duration} ฤดู`, regionFoodLoss: e => `เสบียงเจ้าของ −${e.amount}`, regionTroopsPercent: e => `ทหาร ${pctS(e.amount)}`,
};
const ritualText = rt => `${rt.nameTh} (${rt.targetType === 'own_region' ? 'เมืองเรา' : 'เมืองศัตรู'} · อิทธิพล ${rt.costInfluence} · คูลดาวน์ ${rt.cooldown} ฤดู): ${rt.effects.map(e => RITUAL_FX[e.type](e)).join(' · ')}`;

Object.assign(UI, {
  hall: { tab: 'heroes', hero: null },
  heroChip(h, attrs = '') {
    return `<button class="btn btn-sm lead-chip" type="button" ${attrs}>${HeroArt.render(h)}<span>${esc(h.nameTh)}</span></button>`;
  },
  // ---------- หน้าต่างหลัก
  openCommand(tab = UI.hall.tab, heroId = null) {
    UI.hall.tab = tab;
    if (heroId) UI.hall.hero = heroId;
    const opts = UI.commandView();
    if (UI.current && UI.current.isHall) UI.repaint(opts); else UI.modal(opts);
  },
  commandView() {
    const p = G.player, tabs = [['heroes', 'ผู้บัญชาการ'], ['armory', 'คลังสรรพาวุธ'], ['doctrine', 'สายพัฒนา']];
    const body = UI.hall.tab === 'armory' ? UI.armoryTab() : UI.hall.tab === 'doctrine' ? UI.doctrineTab() : UI.heroesTab();
    return {
      isHall: true, iconName: 'council', wide: true, title: 'หอบัญชาการ',
      sub: `${FACTION[p].nameTh} · ทอง ${F(p).gold} · อิทธิพล ${F(p).influence} · เหลือ ${G.ap} คำสั่ง${G.ironman ? ' · โหมด Ironman' : ''}`,
      html: `<div class="hall-tabs">${tabs.map(([k, n]) => `<button class="btn btn-sm${k === UI.hall.tab ? ' on' : ''}" type="button" data-tab="${k}">${n}</button>`).join('')}</div>${body}`,
      buttons: [{ label: 'ปิด' }],
      onOpen: box => UI.bindCommand(box),
    };
  },
  bindCommand(box) {
    const p = G.player;
    const again = () => { UI.render(); UI.openCommand(); };
    const run = (res, okMsg) => { if (res.error) UI.toast(res.error); else { if (!res.doctrine) Sfx.play('coin'); if (okMsg) UI.toast(okMsg); } again(); };
    box.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => UI.openCommand(b.dataset.tab); });
    box.querySelectorAll('[data-hero]').forEach(b => { b.onclick = () => UI.openCommand('heroes', b.dataset.hero); });
    box.querySelectorAll('select[data-equip]').forEach(s => { s.onchange = () => { if (s.value) run(Cmd.equipGear(p, s.dataset.equip, s.value)); }; });
    box.querySelectorAll('[data-unequip]').forEach(b => { b.onclick = () => run(Cmd.unequipGear(p, b.dataset.h, b.dataset.unequip)); });
    box.querySelectorAll('[data-craft]').forEach(b => { b.onclick = () => run(Cmd.craftGear(p, b.dataset.craft), `ตี${GEAR[b.dataset.craft].nameTh}เสร็จแล้ว`); });
    box.querySelectorAll('select[data-give]').forEach(s => { s.onchange = () => { if (s.value) run(Cmd.equipGear(p, s.value, s.dataset.give)); }; });
    box.querySelectorAll('[data-doctrine]').forEach(b => { b.onclick = () => { const res = Cmd.unlockDoctrine(p, b.dataset.doctrine); if (!res.error) Sfx.sfxDoctrine(); run(res, res.ok ? `เลือก${DOCTRINE[b.dataset.doctrine].nameTh}แล้ว` : null); }; });
    box.querySelectorAll('[data-successor]').forEach(b => { b.onclick = () => { const res = Cmd.appointSuccessor(p, b.dataset.successor); if (res.ok) UI.hall.hero = res.hero; run(res, res.ok ? 'แต่งตั้งผู้สืบทอดแล้ว' : null); }; });
    const mv = box.querySelector('select[data-movehero]');
    if (mv) mv.onchange = () => { if (mv.value) run(Cmd.moveHero(p, mv.dataset.movehero, mv.value)); };
    box.querySelectorAll('input[data-color]').forEach(inp => {
      inp.oninput = () => { // ลองสีสด ๆ บนหุ่นโดยไม่บันทึก
        const fig = box.querySelector('.portrait .hero-fig');
        if (fig) fig.style.setProperty(`--hero-${inp.dataset.color}`, inp.value);
      };
      inp.onchange = () => run(Cmd.setHeroColors(p, inp.dataset.h, { [inp.dataset.color]: inp.value }));
    });
    const rc = box.querySelector('[data-resetcolor]');
    if (rc) rc.onclick = () => run(Cmd.setHeroColors(p, rc.dataset.resetcolor, { ...FACTION[p].palette }));
  },

  // ---------- แท็บผู้บัญชาการ
  heroesTab() {
    const p = G.player;
    const list = heroesOf(p).sort((a, b) => (a.status === 'slain') - (b.status === 'slain') || (b.isLeader - a.isLeader));
    if (!list.length) return '<p class="muted">ยังไม่มีผู้บัญชาการ</p>';
    if (!heroById(UI.hall.hero) || heroById(UI.hall.hero).faction !== p) UI.hall.hero = list[0].id;
    const roster = `<div class="hero-roster">${list.map(h => `<button class="btn hero-card${h.id === UI.hall.hero ? ' on' : ''}" type="button" data-hero="${h.id}">
      ${HeroArt.render(h)}<b>${esc(h.nameTh)}</b><small>${h.isLeader ? '👑 ' : ''}${STATUS_NAME[h.status]}${h.status === 'injured' ? ` ${h.recoverTurns} ฤดู` : h.status === 'active' ? ` · ${REGION[h.location].name}` : ''}</small></button>`).join('')}</div>`;
    return roster + UI.heroDetail(heroById(UI.hall.hero));
  },
  heroDetail(h) {
    const p = G.player, f = F(p);
    const atk = heroCombatBonus([h], 'attack', 'assault', {}), def = heroCombatBonus([h], 'defense', 'hold', {});
    const skills = h.skills.length ? h.skills.map(s => statText(s.stat, s.value)).join(' · ') : 'ไม่มีทักษะเฉพาะ';
    const slots = SLOT_ORDER.map(slot => {
      const gid = h.gear[slot], g = gid && GEAR[gid];
      const choices = f.armory.filter(x => GEAR[x].slot === slot);
      const sel = h.status === 'slain' || !choices.length ? ''
        : `<select data-equip="${h.id}" aria-label="เปลี่ยน${SLOT_NAME[slot]}"><option value="">${gid ? 'เปลี่ยนเป็น…' : 'สวม…'}</option>${[...new Set(choices)].map(x => `<option value="${x}">${esc(GEAR[x].nameTh)} (${statText(GEAR[x].bonus.stat, GEAR[x].bonus.value)})</option>`).join('')}</select>`;
      return `<div class="gear-slot">${g ? HeroArt.renderGearIcon(gid, h.colors, FACTION[p].bodyType) : `<span class="muted" style="text-align:center">ว่าง</span>`}
        <div><div class="slot-name">${SLOT_NAME[slot]}</div>${g ? `<b>${esc(g.nameTh)}</b> <small class="muted">${statText(g.bonus.stat, g.bonus.value)}</small>` : '<span class="muted">—</span>'}${sel}</div>
        ${g && h.status !== 'slain' ? `<button class="btn btn-sm" type="button" data-unequip="${slot}" data-h="${h.id}" aria-label="ถอด${SLOT_NAME[slot]}">${icon('close')}</button>` : '<span></span>'}</div>`;
    }).join('');
    let actions = '';
    if (h.status === 'active') {
      const opts = REGION[h.location].neighbors.filter(n => R(n).owner === p).map(n => {
        const err = Cmd.checkMoveHero(p, h.id, n);
        return `<option value="${n}" ${err ? 'disabled' : ''}>${REGION[n].name}${err && err !== 'แต้มคำสั่งไม่พอ' ? ` (${err})` : ''}</option>`;
      }).join('');
      actions = `<label class="field">ย้ายไปโหนดที่ติดกัน (${HERO_RULES.soloMoveAp} แต้ม) <select data-movehero="${h.id}" ${G.ap < HERO_RULES.soloMoveAp || G.over ? 'disabled' : ''}><option value="">เลือกปลายทาง…</option>${opts}</select></label>`;
    } else if (h.status === 'slain') {
      const err = Cmd.checkSuccessor(p, h.id), c = HERO_RULES.successorCost;
      actions = h.succeededBy ? `<p class="muted">สืบทอดโดย ${esc(heroById(h.succeededBy).nameTh)}</p>`
        : `<div class="callout">สิ้นชีพ: ${esc(h.slainCause || '')}${h.killedBy && !isNeutral(h.killedBy) ? ` โดย${factionName(h.killedBy)}` : ''}</div>
        <button class="btn btn-primary btn-block" type="button" data-successor="${h.id}" ${err || G.over ? 'disabled' : ''} title="${esc(err || '')}">${icon('council')} แต่งตั้งผู้สืบทอด (${c.gold} ทอง + ${c.influence} อิทธิพล)</button>
        ${err ? `<div class="reason">${err}</div>` : '<p class="muted" style="font-size:12px">ผู้สืบทอดไม่ได้ทักษะเฉพาะของคนเก่า และเริ่มโดยไม่มีชุด</p>'}`;
    } else actions = `<div class="callout">พักฟื้นที่ ${REGION[h.location].name} อีก ${h.recoverTurns} ฤดู · ถ้าถูกลอบสังหารหรือเมืองนี้แตกระหว่างพักฟื้น จะตายถาวร</div>`;
    const colors = h.status === 'slain' ? '' : `<div class="h-sec">ย้อมสีชุด</div><div class="color-row">${[['primary', 'สีหลัก'], ['secondary', 'สีรอง'], ['trim', 'ขลิบ']].map(([k, n]) =>
      `<label>${n} <input type="color" value="${h.colors[k]}" data-color="${k}" data-h="${h.id}"></label>`).join('')}
      <button class="btn btn-sm" type="button" data-resetcolor="${h.id}">สีเผ่า</button></div>`;
    return `<div class="hero-detail"><div class="portrait">${HeroArt.render(h)}</div><div>
      <h3 style="margin:0">${h.isLeader ? '👑 ' : ''}${esc(h.nameTh)}</h3>
      <div class="rp-sub">${KIND_NAME[h.kind] || ''} · ${STATUS_NAME[h.status]}${h.status === 'active' ? ` ที่ ${REGION[h.location].name}` : ''} · ศึก ${h.battles} ครั้ง</div>
      <p style="font-size:13px;margin:6px 0">ทักษะ: ${skills}<br>ในศึก (รวมชุด สูงสุด +${Math.round(HERO_RULES.buffCap * 100)}%): บุก ${pctS(atk)} · รับ ${pctS(def)} · ประจำเมืองลดหนีทัพ ${Math.round(HERO_RULES.desertionReduction * 100)}%</p>
      ${actions}
      <div class="h-sec">ชุด 5 ช่อง</div><div class="gear-slots">${slots}</div>
      ${colors}</div></div>`;
  },

  // ---------- แท็บคลังสรรพาวุธ
  armoryTab() {
    const p = G.player, f = F(p), live = heroesOf(p).filter(h => h.status !== 'slain');
    const owned = f.armory.length ? `<div class="armory-grid">${f.armory.map(gid => {
      const g = GEAR[gid];
      return `<div class="btn armory-item">${HeroArt.renderGearIcon(gid, FACTION[g.faction].palette, FACTION[g.faction].bodyType)}<div><b>${esc(g.nameTh)}</b>
        <small>${SLOT_NAME[g.slot]} · ${statText(g.bonus.stat, g.bonus.value)}${g.faction !== p ? ` · ถ้วยรางวัลจาก${FACTION[g.faction].shortName}` : ''}</small>
        <select data-give="${gid}" aria-label="ให้ผู้บัญชาการสวม"><option value="">ให้สวม…</option>${live.map(h => `<option value="${h.id}">${esc(h.nameTh)}</option>`).join('')}</select></div></div>`;
    }).join('')}</div>` : '<p class="muted">คลังว่าง — ตีชุดประจำสาย หรือสังหารผู้บัญชาการศัตรูในสนามรบเพื่อยึดถ้วยรางวัล</p>';
    const unlocked = (f.doctrines || []).map(id => DOCTRINE[id]);
    const craft = unlocked.length ? `<div class="armory-grid">${unlocked.flatMap(d => d.unlockGear).map(gid => {
      const g = GEAR[gid], err = Cmd.checkCraft(p, gid);
      return `<button class="btn armory-item" type="button" data-craft="${gid}" ${err || G.over ? 'disabled' : ''} title="${esc(err || '')}">${HeroArt.renderGearIcon(gid, FACTION[p].palette, FACTION[p].bodyType)}
        <div><b>${esc(g.nameTh)}</b><small>${SLOT_NAME[g.slot]} · ${statText(g.bonus.stat, g.bonus.value)}</small><small>${err === 'มีชิ้นนี้อยู่แล้ว' ? 'มีแล้ว' : `ตี ${gearCraftCost(p, gid)} ทอง`}</small></div></button>`;
    }).join('')}</div>` : '<p class="muted">เลือกสายพัฒนาก่อน จึงจะตีชุดประจำสายได้</p>';
    return `<div class="h-sec">ชิ้นส่วนในคลัง (${f.armory.length})</div>${owned}
      <div class="h-sec">ตีชุดประจำสาย <small class="muted" style="font-family:var(--sans)">0 แต้ม${FACTION[p].traits.gearCraftCostMult ? ` · ช่างขุนเขา ราคา ×${FACTION[p].traits.gearCraftCostMult}` : ''}</small></div>${craft}`;
  },

  // ---------- แท็บสายพัฒนา
  doctrineTab() {
    const p = G.player, f = F(p), fac = FACTION[p], cost = fac.doctrineUnlockCost;
    const cards = fac.doctrines.map(d => {
      const on = (f.doctrines || []).includes(d.id), err = Cmd.checkDoctrine(p, d.id), u = UNIT[d.unlockUnit];
      const cost = Cmd.doctrineCost(p, d.id), offer = !on && !((d.tier || 1) === 1 && f.doctrine);
      return `<div class="doctrine-card${on ? ' on' : ''}"><b>${d.nameTh}</b>${on ? ' <span class="tag gold">เลือกแล้ว</span>' : ''}
        <ul>${d.modifiers.map(m => `<li>${statText(m.stat, m.value)}</li>`).join('')}
          <li>ยูนิต: <b>${u.nameTh}</b> (บุก ${u.atk} · รับ ${u.def} · ${u.tags.map(t => TAG_NAME[t] || t).join('/')})</li>
          <li>Hero: <b>${d.unlockHero.nameTh}</b> — ${d.unlockHero.baseSkills.map(s => statText(s.stat, s.value)).join(' · ')}</li>
          ${d.ritual ? `<li>พิธีกรรม: ${ritualText(d.ritual)}</li>` : ''}
          <li>ชุดที่ตีได้: ${d.unlockGear.map(g => GEAR[g].nameTh).join(', ')}</li></ul>
        ${offer ? `<button class="btn btn-primary btn-block" type="button" data-doctrine="${d.id}" ${err || G.over ? 'disabled' : ''} title="${esc(err || '')}">${(d.tier || 1) > 1 ? 'ปลดล็อกขั้นนี้' : 'เลือกสายนี้'} (${cost.influence} อิทธิพล · ${cost.ap} แต้ม)</button>` : ''}</div>`;
    }).join('');
    const rt = Cmd.ritualOf(p);
    return `<p class="muted" style="font-size:13px">เลือกได้ <b>1 สายต่อเกม</b> · ปลดล็อกยูนิตพิเศษ ผู้บัญชาการคนที่สอง และชุดประจำสาย</p>
      ${rt ? `<div class="callout">${icon('flame')} พิธีกรรม: ${ritualText(rt)}${f.ritualCooldown ? ` · พร้อมอีก ${f.ritualCooldown} ฤดู` : ' · พร้อมใช้ (เลือกเมืองบนแผนที่แล้วกดปุ่มพิธีกรรม)'}</div>` : ''}${cards}`;
  },

  // ---------- เลือกชนิดยูนิตที่จะเกณฑ์
  openRecruit(rid) {
    const p = G.player;
    const paint = () => ({
      iconName: 'troops', title: `เกณฑ์ทหารที่ ${REGION[rid].name}`, sub: `1 แต้ม (เหลือ ${G.ap}) · ทอง ${F(p).gold} · เสบียง ${F(p).food}`,
      html: `<div class="unit-pick">${availableUnits(p).map(k => {
        const u = UNIT[k], c = recruitCost(p, k), err = Cmd.checkRecruit(p, rid, k);
        return `<button class="btn" type="button" data-unit="${k}" ${err || G.over ? 'disabled' : ''} title="${esc(err || '')}"><b>${u.nameTh} +${c.count}</b>
          <small>${c.gold} ทอง · ${c.food} เสบียง · บุก ${u.atk} รับ ${u.def}</small><small class="muted">${u.tags.map(t => TAG_NAME[t] || t).join(' · ')}${err ? ` — ${err}` : ''}</small></button>`;
      }).join('')}</div>
      ${F(p).doctrine ? '' : '<p class="muted" style="font-size:12px">เลือกสายพัฒนาในหอบัญชาการเพื่อปลดล็อกยูนิตพิเศษ</p>'}`,
      buttons: [{ label: 'ปิด' }],
      onOpen: box => box.querySelectorAll('[data-unit]').forEach(b => { b.onclick = () => {
        const res = Cmd.recruit(p, rid, b.dataset.unit);
        if (res.error) { UI.toast(res.error); return; }
        Sfx.play('coin'); FX.float(rid, `+${res.count}`, 'gain');
        UI.closeModal(); UI.render();
      }; }),
    });
    UI.modal(paint());
  },
});
