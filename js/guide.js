// ทิศทางของผู้เล่น: เป้าหมายและความคืบหน้า · ใครเป็นใครบนแผนที่ · คำแนะนำประจำฤดู · ที่มาของคะแนน
// ตอบคำถามที่ผู้เล่นใหม่ถามบ่อย: "สู้กับใคร" "ชนะยังไง" "ตานี้ต้องกดอะไร" "ทำไมถึงชนะ/แพ้"
'use strict';

/* global UI, G, F, R, META, ACT, REGION, REGION_IDS, THRONE_ID, MAIN_IDS, FACTION, Cmd, season, year, regionsOf, troopsOf, aliveMain, citiesOf, CITY_IDS,
   rel, isAllied, alliesOf, isNeutral, factionName, shortName, incomeOf, attackTargets, attackMult, seaCost, recruitGoldCost,
   ranking, scoreParts, emblem, esc, icon, defenseView, knownStance, isMobile, fcolor, fedge, view */

const SCORE_PARTS = [['regions', 'ดินแดน'], ['troops', 'ทหาร'], ['gold', 'ทองคลัง'], ['influence', 'อิทธิพล'], ['throne', 'บัลลังก์']];
const Guide = {
  formula() {
    const S = META.scoring;
    return `เมืองละ ${S.perRegion} · ทหารนายละ ${S.perTroop} · ทองคลัง ×${S.goldRate} (นับถึง ${S.goldCap} ทอง) · อิทธิพล ×${S.influenceRate} (นับถึง ${S.influenceCap}) · ครองนครหลวงอัสดง +${S.throne}`;
  },
  seasonsLeft() { return Math.max(0, META.maxTurns - G.turn + 1); },
  // ความสัมพันธ์ของตระกูลกับผู้เล่น แบบคำเดียว
  stanceOf(id) {
    if (id === G.player) return ['คุณ', 'me'];
    if (isNeutral(id)) return ['ฝ่ายกลาง', 'neutral'];
    if (!F(id).alive) return ['ล่มสลาย', 'dead'];
    if (isAllied(G.player, id)) return ['พันธมิตร', 'ally'];
    const v = rel(G.player, id);
    return v <= -20 ? ['ศัตรู', 'foe'] : ['คู่แข่ง', 'rival'];
  },
  bordersPlayer(id) {
    return regionsOf(G.player).some(r => REGION[r.id].neighbors.concat(REGION[r.id].seaNeighbors).some(n => R(n).owner === id));
  },
  // ความคืบหน้าของเงื่อนไขชนะทั้ง 3 ทาง
  goals() {
    const p = G.player, S = META.throneWinSeasons;
    const owner = R(THRONE_ID).owner;
    const held = G.throneHolder ? G.throneHoldSeasons : 0;
    const adj = REGION[THRONE_ID].neighbors.filter(n => R(n).owner === p).map(n => REGION[n].name);
    let throne;
    if (owner === p) throne = { pct: held / S, cls: 'good', text: `คุณครองอยู่ <b>${held}/${S}</b> ฤดู — รักษาไว้ให้ครบ ${S} ฤดูติดกัน` };
    else if (!isNeutral(owner)) throne = { pct: held / S, cls: held >= 2 ? 'bad' : 'warn', text: `<b>${shortName(owner)}</b> ครองอยู่ ${held}/${S} ฤดู — ถ้าครบ ${S} คุณแพ้ ต้องยึดคืนก่อน` };
    else throne = { pct: 0, cls: '', text: `ยังเป็นขององครักษ์หลวง · ${adj.length ? `บุกได้จาก ${adj.join(', ')}` : 'ต้องยึดเมืองที่ติดนครหลวงอัสดงก่อน'}` };
    // v2: พิชิตแผ่นดิน = ครองเมือง conquestCityGoal จาก 15 (ค่ายและแลนด์มาร์กไม่นับ)
    const goal = META.conquestCityGoal, mine = citiesOf(p).length;
    const lead = aliveMain().filter(id => id !== p).sort((a, b) => citiesOf(b).length - citiesOf(a).length)[0];
    const conquest = { pct: mine / goal, cls: mine >= goal - 2 ? 'good' : lead && citiesOf(lead).length >= goal - 2 ? 'bad' : '',
      text: `คุณครองเมือง <b>${mine}/${goal}</b>${lead ? ` · ${shortName(lead)} ${citiesOf(lead).length} เมือง` : ''}` };
    const rank = ranking(), me = rank.indexOf(p) + 1, myScore = scoreParts(p).total;
    const other = rank[0] === p ? rank[1] : rank[0];
    const gap = other ? scoreParts(other).total - myScore : 0;
    const left = Guide.seasonsLeft();
    const scoreG = {
      pct: (G.turn - 1) / META.maxTurns, cls: me === 1 ? 'good' : '',
      text: `อันดับ <b>${me}/${MAIN_IDS.length}</b> (${myScore} คะแนน) · ${me === 1 ? `นำ${other ? shortName(other) : ''} ${-gap}` : `ตามหลัง${shortName(other)} ${gap}`} · เหลือ ${left} ฤดู`,
    };
    return { throne, conquest, score: scoreG, rank: me };
  },
  goalCard() {
    if (G.tutorial) return ''; // บทเรียนมีเป้าหมายของตัวเอง
    const g = Guide.goals();
    const row = (ic, title, o) => `<div class="goal ${o.cls}"><div class="goal-h">${icon(ic)}<b>${title}</b></div>
      <div class="goal-t">${o.text}</div><div class="meter"><div style="width:${Math.round(o.pct * 100)}%"></div></div></div>`;
    return `<div class="goal-card">
      <div class="h-sec" style="margin-top:4px">เป้าหมาย: ชนะได้ 3 ทาง</div>
      ${row('crown', `ครองนครหลวงอัสดง ${META.throneWinSeasons} ฤดูติดกัน`, g.throne)}
      ${row('sword', `ครองเมือง ${META.conquestCityGoal} จาก ${CITY_IDS.length}`, g.conquest)}
      ${row('chart', `คะแนนสูงสุดเมื่อจบปีที่ ${META.maxYears}`, g.score)}
      <button class="btn btn-sm" type="button" data-cmd="goals">${icon('help')} ใครเป็นใคร · คะแนนมาจากไหน</button></div>`;
  },

  // แถบเป้าหมายย่อ: ไอคอน + ตัวเลข (คำอธิบายเต็มอยู่ใน title และหน้าต่าง ?)
  goalStrip() {
    if (G.tutorial) return '';
    const p = G.player, S = META.throneWinSeasons, g = Guide.goals();
    const owner = R(THRONE_ID).owner, held = G.throneHolder ? G.throneHoldSeasons : 0;
    const mineC = citiesOf(p).length;
    const plain = h => h.replace(/<[^>]+>/g, '');
    const chip = (ic, val, cls, title) => `<span class="gs ${cls}" title="${esc(plain(title))}">${icon(ic)}<b>${val}</b></span>`;
    const throne = owner === p ? chip('crown', `${held}/${S}`, 'good', `คุณครองนครหลวงอัสดง ${held}/${S} ฤดู`)
      : !isNeutral(owner) ? chip('crown', `${shortName(owner)} ${held}/${S}`, held >= 2 ? 'bad' : 'warn', g.throne.text)
      : chip('crown', `0/${S}`, '', `ครองนครหลวงอัสดง ${S} ฤดูติดกัน · ${g.throne.text}`);
    return `<div class="goal-strip" aria-label="เป้าหมาย">${throne}
      ${chip('sword', `${mineC}/${META.conquestCityGoal}`, '', `ครองเมือง ${META.conquestCityGoal} จาก ${CITY_IDS.length} · ${g.conquest.text}`)}
      ${chip('chart', `#${g.rank}`, g.rank === 1 ? 'good' : '', g.score.text)}
      ${chip('hourglass', `ปี ${year()}/${META.maxYears}`, '', `เหลือ ${Guide.seasonsLeft()} ฤดู`)}</div>`;
  },
  // คำแนะนำข้อเดียวที่สำคัญที่สุด (ที่เหลืออยู่ในหน้าต่าง ?)
  topTip() {
    if (G.tutorial) return '';
    const t = Guide.tips()[0];
    if (!t) return '';
    return `<ul class="tips"><li class="tip ${t.cls}">${icon(t.ic)}<div><div>${t.text}</div>${t.act ? `<div class="tip-act">${t.act}</div>` : ''}</div></li></ul>`;
  },

  // ---------------------------------------------------------------- คำแนะนำประจำฤดู (สูงสุด 3 ข้อ เรียงตามความสำคัญ)
  bestAttacks() {
    const p = G.player, out = [];
    regionsOf(p).forEach(r => {
      if (r.capturedThisTurn || r.troops < 30) return;
      attackTargets(p, r.id).forEach(t => {
        if (t.betrayal || (t.sea && F(p).gold < seaCost(p, t.sea))) return;
        const dv = defenseView(t.target, p, false, knownStance(t.target) || null);
        if (dv.level === 0) return; // หมอกทึบ: ไม่เดา
        const troops = r.troops - 1;
        const atk = troops * attackMult(p, false, R(t.target).owner);
        const def = dv.level === 2 ? dv.est : (dv.hi || dv.lo || dv.est);
        const ratio = def <= 0 ? 9 : atk / def;
        if (ratio < 1.2) return;
        const value = ratio + (t.target === THRONE_ID ? 0.6 : 0) + REGION[t.target].baseGold / 100;
        out.push({ from: r.id, to: t.target, ratio, value });
      });
    });
    return out.sort((a, b) => b.value - a.value);
  },
  tips() {
    const p = G.player, f = F(p), inc = incomeOf(p), s = season().id, tips = [];
    if (G.over) return tips;
    const btn = (cmd, label, ds = {}) => `<button class="btn btn-sm" type="button" data-cmd="${cmd}" ${Object.entries(ds).map(([k, v]) => `data-${k}="${v}"`).join(' ')}>${label}</button>`;
    // 1) บัลลังก์กำลังจะหลุดมือ
    const th = R(THRONE_ID).owner;
    if (!isNeutral(th) && th !== p && G.throneHoldSeasons >= 2) {
      const atk = Guide.bestAttacks().find(a => a.to === THRONE_ID);
      tips.push({ ic: 'crown', cls: 'bad', text: `${shortName(th)} ครองนครหลวงอัสดง ${G.throneHoldSeasons}/${META.throneWinSeasons} ฤดูแล้ว ถ้าครบคุณแพ้ทันที — บุกนครหลวงอัสดง หรือใช้แผนลับบ่อนทำลาย`,
        act: atk ? btn('attack-tip', 'บุกนครหลวงอัสดง', { from: atk.from, r: THRONE_ID }) : btn('plot', 'เปิดแผนลับ') });
    }
    // 2) เสบียงจะติดลบ = ทหารหนี
    if (f.food + inc.food < 0) {
      tips.push({ ic: 'wheat', cls: 'bad', text: `เสบียงจะติดลบสิ้นฤดูนี้ (${f.food} ${inc.food}) ทหารจะหนีทัพ 15%${s === 'winter' ? ' — ซื้อจากตลาดมืดได้ (ไม่ใช้แต้ม)' : ' — อย่าเกณฑ์ทหารเพิ่ม และยึดเมืองที่ให้เสบียงมาก'}`,
        act: s === 'winter' && !Cmd.checkBlackMarket(p) ? btn('market', 'ตลาดมืด') : '' });
    } else if (s === 'autumn' && f.food + inc.food < troopsOf(p) * 0.15 + 30) {
      tips.push({ ic: 'wheat', cls: 'warn', text: 'ฤดูหน้าคือเหมันต์ ไร่นาไม่ให้ผลและทหารกินเพิ่ม 50% — เสบียงอาจไม่พอ อย่าเพิ่งเกณฑ์ทหารเพิ่ม', act: '' });
    }
    // 3) เมืองใกล้กบฏ
    const hot = regionsOf(p).filter(r => r.unrest > 60).sort((a, b) => b.unrest - a.unrest)[0];
    if (hot) tips.push({ ic: 'flame', cls: 'warn', text: `${REGION[hot.id].name} ไม่สงบ ${hot.unrest}% (เกิน 75% อาจเกิดกบฏเสียเมือง) — จัดงานเลี้ยง ${ACT.feast.goldCost} ทอง`, act: btn('select', 'ไปที่เมือง', { r: hot.id }) });
    if (G.ap < 1) return tips.slice(0, 3);
    // 4) โอกาสบุกที่ได้เปรียบ
    const throneTip = tips.some(t => t.ic === 'crown'); // ไม่แนะนำบุกนครหลวงอัสดงซ้ำสองข้อ
    const best = Guide.bestAttacks().find(a => !(throneTip && a.to === THRONE_ID));
    if (best) {
      const owner = R(best.to).owner;
      tips.push({ ic: 'sword', cls: 'good', text: `บุก <b>${REGION[best.to].name}</b> (${factionName(owner)}) จาก ${REGION[best.from].name} — ทัพคุณได้เปรียบราว ×${best.ratio.toFixed(1)} ยึดได้ = รายได้และคะแนนเพิ่ม`,
        act: btn('attack-tip', 'เตรียมบุก', { from: best.from, r: best.to }) });
    }
    // 5) ทองกองไว้เปล่า ๆ
    const rc = recruitGoldCost(p);
    if (!best && f.gold >= rc + 40) {
      const border = regionsOf(p).filter(r => !Cmd.checkRecruit(p, r.id))
        .map(r => ({ r, threat: REGION[r.id].neighbors.filter(n => R(n).owner !== p).reduce((t, n) => t + view(n).troopsEst, 0) }))
        .sort((a, b) => b.threat - a.threat)[0];
      const capNote = f.gold >= META.scoring.goldCap * 0.75 ? ` — ทองในคลังนับคะแนนได้แค่ถึง ${META.scoring.goldCap} อย่ากองไว้เฉย ๆ` : '';
      if (border) tips.push({ ic: 'troops', cls: '', text: `มีทอง ${f.gold}${capNote} เกณฑ์ทหารที่ ${REGION[border.r.id].name} (ชายแดน) รวมทัพไว้บุกฤดูหน้า`,
        act: btn('select', 'ไปที่เมือง', { r: border.r.id }) });
    }
    // 6) ยังไม่มีพันธมิตร
    if (tips.length < 2 && !alliesOf(p).length && f.influence >= ACT.diplomacy.proposeAlliance.influenceCost) {
      tips.push({ ic: 'court', cls: '', text: 'ยังไม่มีพันธมิตร — ผูกมิตรกับตระกูลที่อยู่ไกล จะได้ทอง +5/ฤดู และไม่ถูกรุมสองด้าน', act: btn('court', 'ราชสำนัก') });
    }
    if (!tips.length) tips.push({ ic: 'shield', cls: '', text: 'ยังไม่มีเป้าหมายที่ได้เปรียบ — เกณฑ์ทหารหรือเสริมกำแพงที่ชายแดน รวมทัพไว้บุกฤดูหน้า หรือส่งสายลับสอดแนมเมืองที่อยากยึด', act: '' });
    return tips.slice(0, 3);
  },
  tipsBlock() {
    if (G.tutorial) return '';
    const tips = Guide.tips();
    if (!tips.length) return '';
    return `<div class="h-sec">คำแนะนำฤดูนี้</div><ul class="tips">${tips.map(t =>
      `<li class="tip ${t.cls}">${icon(t.ic)}<div><div>${t.text}</div>${t.act ? `<div class="tip-act">${t.act}</div>` : ''}</div></li>`).join('')}</ul>`;
  },

  // ---------------------------------------------------------------- ป้าย "ใครเป็นใคร" บนแผนที่
  renderLegend() {
    const box = document.getElementById('legend');
    if (!box) return;
    if (UI.legendOpen == null) UI.legendOpen = false; // เริ่มแบบพับ: ตาแรกต้องเห็นแผนที่โล่ง
    // มือถือ: แสดงเฉพาะตอนแผงคำสั่งพับอยู่ ไม่ให้ลอยทับแผง
    box.classList.toggle('hidden', !!UI.mode || (isMobile() && UI.sheetState && UI.sheetState !== 'peek'));
    box.dataset.open = UI.legendOpen;
    const ids = MAIN_IDS.slice().sort((a, b) => (b === G.player) - (a === G.player));
    const rows = ids.map(id => {
      const [label, cls] = Guide.stanceOf(id);
      return `<li class="${F(id).alive ? '' : 'dead'}"><i style="background:${fcolor(id)};border-color:${fedge(id)}"></i><span>${shortName(id)}</span><em class="st-${cls}">${label}</em><b>${regionsOf(id).length}</b></li>`;
    }).join('') + ['neutral_royal', 'neutral_lord'].map(id => {
      const n = REGION_IDS.filter(r => R(r).owner === id).length;
      return n ? `<li><i style="background:${fcolor(id)};border-color:${fedge(id)}"></i><span>${factionName(id)}</span><em class="st-neutral">${Guide.stanceOf(id)[0]}</em><b>${n}</b></li>` : '';
    }).join('');
    box.innerHTML = `<button class="btn btn-sm legend-btn" type="button" aria-expanded="${UI.legendOpen}">${icon('banner')} ใครเป็นใคร</button>
      ${UI.legendOpen ? `<ul class="legend-list">${rows}</ul><div class="legend-foot">สีเขตแดน = เจ้าของ · ตัวเลข = จำนวนเมือง</div>` : ''}`;
    box.querySelector('.legend-btn').onclick = () => { UI.legendOpen = !UI.legendOpen; Guide.renderLegend(); };
    box.querySelector('.legend-btn').title = UI.legendOpen ? 'ซ่อน' : 'แสดงสีของแต่ละตระกูล';
  },

  // ---------------------------------------------------------------- ตารางที่มาคะแนน
  scoreTable() {
    const fmt = (id, k, p) => {
      if (k === 'troops' && id !== G.player && !G.over) return UI.troopsSeen(id);
      return p[k];
    };
    return `<div class="scroll-x"><table class="rank"><thead><tr><th>ตระกูล</th>${SCORE_PARTS.map(([, l]) => `<th>${l}</th>`).join('')}<th>รวม</th></tr></thead><tbody>
      ${ranking().map(id => {
        const p = scoreParts(id);
        const raw = { regions: `${regionsOf(id).length} เมือง`, gold: `${F(id).gold} ทอง`, influence: `${F(id).influence}` };
        return `<tr class="${id === G.player ? 'me' : ''}"><td>${factionName(id)}${F(id).alive ? '' : ' (ล่มสลาย)'}</td>${SCORE_PARTS.map(([k]) =>
          `<td>${fmt(id, k, p)}${raw[k] && F(id).alive ? `<small class="muted raw">${raw[k]}</small>` : ''}</td>`).join('')}<td><b>${p.total}</b></td></tr>`;
      }).join('')}
      </tbody></table></div><p class="muted" style="font-size:12px">คะแนน = ${Guide.formula()}${G.over ? '' : ' · ทหารของตระกูลอื่นที่มี ~ คือค่าประเมินผ่านหมอกสงคราม'}</p>`;
  },
  // เหตุผลที่ชนะ/แพ้ เป็นภาษาคน
  resultWhy() {
    const r = G.result, p = G.player, S = META.throneWinSeasons;
    if (r.reason === 'throne') return r.win
      ? `คุณยึดนครหลวงอัสดงและป้องกันไว้ได้ครบ ${S} ฤดูติดกัน จึงได้ขึ้นครองราชย์ทันทีโดยไม่ต้องรอจบปีที่ ${META.maxYears}`
      : `${factionName(r.winner)} ครองนครหลวงอัสดงครบ ${S} ฤดูติดกันก่อน — ถ้ามีตระกูลไหนครองถึง 2–3 ฤดู ต้องรีบบุกยึดคืนหรือบ่อนทำลาย`;
    if (r.reason === 'conquest') return r.win ? `คุณครองเมืองครบ ${META.conquestCityGoal} แห่ง พิชิตแผ่นดินอัสดง` : `${factionName(r.winner)} ครองเมืองครบ ${META.conquestCityGoal} แห่ง`;
    if (r.reason === 'eliminated') return 'คุณเสียเมืองสุดท้าย — รักษาทหารไว้ที่ชายแดนและอย่าส่งทัพออกจนเมืองว่าง';
    // ตัดสินด้วยคะแนน
    const me = scoreParts(p), w = r.winner, ws = scoreParts(w);
    const top = obj => SCORE_PARTS.filter(([k]) => obj[k] > 0).sort((a, b) => obj[b[0]] - obj[a[0]]).slice(0, 2).map(([k, l]) => `${l} ${obj[k]}`).join(' และ ');
    if (r.win) {
      const second = ranking()[1];
      return `ไม่มีใครครองบัลลังก์ครบ ${S} ฤดูภายใน ${META.maxYears} ปี จึงตัดสินด้วยคะแนนอำนาจ คุณได้ ${me.total} คะแนน (มาจาก${top(me)} เป็นหลัก) มากกว่า${shortName(second)} ${me.total - scoreParts(second).total} คะแนน`;
    }
    const diff = SCORE_PARTS.map(([k, l]) => [l, ws[k] - me[k]]).filter(([, d]) => d > 0).sort((a, b) => b[1] - a[1]);
    return `ครบ ${META.maxYears} ปีจึงตัดสินด้วยคะแนน ${shortName(w)} ได้ ${ws.total} คุณได้ ${me.total} ขาดไป ${ws.total - me.total} คะแนน${diff.length ? ` ส่วนใหญ่เพราะ${diff[0][0]}น้อยกว่า ${diff[0][1]} คะแนน` : ''} — ยึดเมืองเพิ่มคือทางเพิ่มคะแนนที่เร็วที่สุด`;
  },

  // ---------------------------------------------------------------- หน้าต่าง "ใครเป็นใคร · คะแนนมาจากไหน"
  open() {
    const g = Guide.goals();
    const who = MAIN_IDS.slice().sort((a, b) => (b === G.player) - (a === G.player)).map(id => {
      const [label, cls] = Guide.stanceOf(id);
      return `<tr class="${id === G.player ? 'me' : ''}"><td>${emblem(id, 24)} ${shortName(id)}</td><td><span class="st-${cls}">${label}</span></td>
        <td>${id === G.player ? '—' : F(id).alive ? (Guide.bordersPlayer(id) ? 'ติดชายแดนคุณ' : 'อยู่ไกล') : '—'}</td><td>${regionsOf(id).length}</td></tr>`;
    }).join('');
    UI.modal({
      iconName: 'help', title: 'ภาพรวมสงคราม', sub: `ปีที่ ${year()}/${META.maxYears} · เหลือ ${Guide.seasonsLeft()} ฤดู`, wide: true,
      html: `<div class="callout"><b>คุณคือ ${emblem(G.player, 22)} ${shortName(G.player)}</b> — ${FACTION[G.player].traitSummary}</div>
        ${G.over || G.tutorial ? '' : Guide.tipsBlock()}
        <p><b>แผนที่</b> คืออาณาจักรอัสดง ${REGION_IDS.length} เมือง สีของเขตแดนบอกว่าใครเป็นเจ้าของ เมืองของคุณมีธง <span class="me-flag">คุณ</span>
        ยึดเมืองแล้วเมืองจะเปลี่ยนเป็นสีคุณ ได้ทอง เสบียง และคะแนนเพิ่ม <b>ไม่จำเป็นต้องยึดทั้งแผนที่</b> — ทางที่เร็วที่สุดคือยึดนครหลวงอัสดง (มงกุฎตรงกลาง) แล้วรักษาไว้ ${META.throneWinSeasons} ฤดู</p>
        <div class="h-sec">ชนะได้ 3 ทาง (ทางไหนก่อนก็ได้)</div>
        <ul class="news">
          <li>${icon('crown')} <b>ครองนครหลวงอัสดง ${META.throneWinSeasons} ฤดูติดกัน</b> — ${g.throne.text}</li>
          <li>${icon('sword')} <b>ครองเมือง ${META.conquestCityGoal} จาก ${CITY_IDS.length}</b> — ${g.conquest.text}</li>
          <li>${icon('chart')} <b>คะแนนสูงสุดเมื่อจบเหมันต์ปีที่ ${META.maxYears}</b> — ${g.score.text}</li>
          <li class="warn">คุณ<b>แพ้</b>ถ้าเสียเมืองสุดท้าย หรือเผ่าอื่นทำเงื่อนไขชนะได้ก่อน</li>
          <li>${icon('winter')} เหมันต์ไร่นาไม่ให้ผล และทหารกินเสบียงเพิ่ม 50% — เตรียมเสบียงไว้ตั้งแต่ใบไม้ร่วง</li>
        </ul>
        <div class="h-sec">ใครเป็นใคร</div>
        <p class="muted" style="font-size:13px">ทุกตระกูลแย่งบัลลังก์เหมือนคุณ — คู่แข่งที่ต้องระวังที่สุดคือตระกูลที่ติดชายแดนคุณ</p>
        <div class="scroll-x"><table class="rank who"><thead><tr><th>ตระกูล</th><th>กับคุณ</th><th>ที่ตั้ง</th><th>เมือง</th></tr></thead><tbody>${who}</tbody></table></div>
        <div class="h-sec">คะแนนมาจากไหน</div>
        ${Guide.scoreTable()}
        <div class="h-sec">แต่ละฤดูทำอะไร</div>
        <ol class="news steps">
          <li>ดู <b>คำแนะนำฤดูนี้</b> ในแผงคำสั่ง หรือแตะเมืองของคุณที่ติดศัตรู</li>
          <li>ใช้ <b>3 แต้มคำสั่ง</b>: บุกเมืองข้าง ๆ ที่ได้เปรียบ · เกณฑ์ทหาร · ย้ายทัพไปชายแดน · เสริมกำแพง</li>
          <li>กด <b>จบฤดู</b> — เผ่าอื่นเดินทัพ แล้วรายได้เข้า</li>
        </ol>`,
      // ปุ่มในคำแนะนำ (ไปที่เมือง / เตรียมบุก ...) ปิดหน้าต่างแล้วสั่งงานเหมือนกดจากแผงคำสั่ง
      onOpen: box => box.querySelectorAll('.tips [data-cmd]').forEach(b => { b.onclick = () => { UI.closeModal(); UI.panelCommand(b.dataset.cmd, b.dataset); }; }),
      buttons: [{ label: 'เข้าใจแล้ว', kind: 'primary' }],
    });
  },
};
