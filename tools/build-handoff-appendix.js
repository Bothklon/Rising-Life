// สร้างภาคผนวกอ้างอิงของ docs/TECH_HANDOFF.md จาก docs/dusk_of_crowns_data.json (ตารางทุกตัวมาจากข้อมูลจริง ไม่พิมพ์มือ)
// ใช้: node tools/build-handoff-appendix.js   → เขียนทับส่วนระหว่าง <!-- APPENDIX:START --> และ <!-- APPENDIX:END -->
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const D = JSON.parse(fs.readFileSync(path.join(root, 'docs/dusk_of_crowns_data.json'), 'utf8'));
const docPath = path.join(root, 'docs/TECH_HANDOFF.md');

const pct = v => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;
const num = v => (typeof v === 'number' && Math.abs(v) < 1 && v !== 0 ? pct(v) : String(v));
const esc = s => String(s).replace(/\|/g, '\\|');
const row = cells => `| ${cells.map(esc).join(' | ')} |`;
const table = (head, rows) => [row(head), row(head.map(() => '---')), ...rows.map(row)].join('\n');
const modText = m => `${m.stat} ${m.op === 'set' ? '=' : ''}${m.op === 'set' ? (typeof m.value === 'boolean' ? m.value : num(m.value)) : num(m.value)}`;
const skills = list => (list || []).map(s => `${s.stat} ${num(s.value)}`).join(', ') || '—';
const units = u => Object.entries(u || {}).map(([k, n]) => `${k} ${n}`).join(', ') || 'ว่าง';
const fname = id => (D.factions.find(f => f.id === id) || {}).nameTh || id;

const out = [];
out.push('## ภาคผนวก — ข้อมูลอ้างอิง (สร้างอัตโนมัติจาก JSON)');
out.push('> สร้างด้วย `node tools/build-handoff-appendix.js` · แก้ข้อมูลที่ `docs/dusk_of_crowns_data.json` แล้วรันใหม่ ห้ามแก้ตารางในส่วนนี้ด้วยมือ');

// A. เผ่า
out.push('\n### ก. เผ่า 5 เผ่า (`DATA.factions`)');
out.push(table(['id', 'ชื่อ', 'โครงร่าง · ตรา', 'สี primary / secondary / trim', 'แท็กเผ่า', 'ลักษณะ (traits ที่ไม่ใช่ค่าเริ่มต้น)'],
  D.factions.map(f => {
    const t = { ...f.traits };
    const shown = Object.entries(t).filter(([k, v]) => !['raceTags'].includes(k) && !(['recruitGoldMult', 'recruitCountMult', 'foodUpkeepMult'].includes(k) && v === 1) && !(k === 'unrestDecayPerTurn' && v === 5) && !(k === 'heroCrossBranchPenalty' && v === false))
      .map(([k, v]) => `${k} ${typeof v === 'number' && v > 0 && v < 1 && !/Rate|Mult|Bonus|Chance/.test(k) ? v : v}`).join(' · ');
    return [f.id, f.nameTh, `${f.bodyType} · ${f.emblemKey}`, `${f.palette.primary} / ${f.palette.secondary} / ${f.palette.trim}`, (t.raceTags || []).join(', '), shown];
  })));
out.push('\n**ผู้นำเริ่มต้นและนิสัย AI**');
out.push(table(['เผ่า', 'ผู้นำเริ่มต้น', 'ทักษะ', 'aggression / defense / diplomacy / intrigue / betrayal', 'นิสัยแผนรบพิเศษ (aiProfile.tactics)'],
  D.factions.map(f => {
    const a = f.aiProfile, tp = a.tactics;
    const special = ['seasonAttackMult', 'readRatio', 'noWallStance', 'desperateStance'].filter(k => tp[k]).map(k => `${k}: ${JSON.stringify(tp[k])}`).join('<br>') || '—';
    return [f.id, f.starterHero.nameTh, skills(f.starterHero.baseSkills), `${a.aggression} / ${a.defense} / ${a.diplomacy} / ${a.intrigue} / ${a.betrayal}`, special];
  })));

// B. สายพัฒนา
out.push('\n### ข. สายพัฒนา 15 สาย (`factions[].doctrines` · ปลดล็อก 25 อิทธิพล 0 AP)');
out.push(table(['เผ่า', 'id · ชื่อ', 'ค่าปรับ (modifiers)', 'ยูนิต', 'Hero ประจำสาย · ทักษะ', 'พิธีกรรม'],
  D.factions.flatMap(f => f.doctrines.map(d => [
    f.id, `${d.id} · ${d.nameTh}`, d.modifiers.map(modText).join('<br>'), d.unlockUnit, `${d.unlockHero.nameTh} · ${skills(d.unlockHero.baseSkills)}`,
    d.ritual ? `${d.ritual.nameTh} (${d.ritual.targetType}, ${d.ritual.costInfluence} อิทธิพล, CD ${d.ritual.cooldown}): ${d.ritual.effects.map(e => `${e.type} ${num(e.amount)}${e.duration ? `/${e.duration}ฤดู` : ''}`).join(', ')}` : '—',
  ]))));

// C. ยูนิต
out.push('\n### ค. ยูนิต 18 ชนิด (`DATA.units`)');
out.push(table(['id', 'ชื่อ', 'เผ่า · สาย', 'ต่อครั้ง', 'ทอง / เสบียง', 'บำรุง ทอง / เสบียง', 'atk', 'def', 'แท็ก', 'แนวหน้า'],
  Object.entries(D.units).map(([k, u]) => [k, u.nameTh, u.isBase ? 'พื้นฐาน (ทุกเผ่า)' : `${u.faction} · ${u.doctrine}`, u.recruitCount, `${u.goldCost} / ${u.foodCost}`, `${u.goldUpkeep} / ${u.foodUpkeep}`, u.atk, u.def, u.tags.join(', '), u.frontlineWeight])));
const ur = D.unitRules;
out.push(`\n**ทางแพ้ชนะ:** ${ur.counters.map(c => `${c.attackerTag} > ${c.defenderTag} (+${Math.round(c.bonus * 100)}%)`).join(' · ')} · clamp [${ur.counterClamp.min}, ${ur.counterClamp.max}]`);
out.push(`**Synergy +${Math.round(ur.tacticSynergyBonus * 100)}%:** ${Object.entries(ur.tacticSynergy).map(([t, tags]) => `${t} → ${tags.join('/')}`).join(' · ')} · **เจาะกำแพง:** ${Object.entries(ur.wallPierceByTag).map(([t, v]) => `${t} ${v}`).join(', ')} · **สุ่ม:** ${ur.combatRandomRange.join('–')} · **กบฏ:** ${JSON.stringify(ur.rebelMix)}`);

// D. โหนด
out.push('\n### ง. แผนที่ 21 โหนด (`DATA.mapNodes`)');
out.push(table(['id', 'ชื่อ', 'ชนิด', 'เจ้าของเริ่ม', 'x, y', 'ทอง / เสบียง', 'กำแพง / สูงสุด', 'ทหารเริ่ม', 'เพื่อนบ้าน', 'พิเศษ'],
  D.mapNodes.map(n => [n.id, n.nameTh, n.type, n.owner === 'neutral' ? 'neutral' : fname(n.owner), `${n.x}, ${n.y}`, `${n.baseGold} / ${n.baseFood}`, `${n.wall} / ${n.maxWall}`, units(n.initialUnits), n.neighbors.join(' '),
    [n.isThrone && 'นครหลวง', n.isCapital && `เมืองหลวง ${n.isCapital}`, n.chokepoint && 'chokepoint', n.ambushBonus && `ซุ่ม +${n.ambushBonus}`, n.landmarkEffect && `${n.landmarkEffect.type} ${n.landmarkEffect.value}`, n.label && `ป้าย ${JSON.stringify(n.label)}`].filter(Boolean).join(' · ') || '—'])));
const db = D.diplomacyBase;
out.push(`\n**ความสัมพันธ์เริ่มต้น (diplomacyBase):** ${D.factions.map(a => D.factions.filter(b => a.id < b.id).map(b => `${a.id}–${b.id} ${(db[a.id] && db[a.id][b.id]) ?? (db[b.id] && db[b.id][a.id]) ?? 0}`).join(', ')).filter(Boolean).join(' · ')}`);

// E. ชุดเกราะ
out.push('\n### จ. ชุดเกราะ 85 ชิ้น (`DATA.gear` · ช่อง: ' + D.gearRules.slots.join(', ') + ')');
out.push(table(['เผ่า', 'ที่มา', 'ชิ้น (id · ชื่อ · ช่อง · ภาพ · โบนัส)'],
  D.factions.flatMap(f => [null, ...f.doctrines.map(d => d.id)].map(did => {
    const list = Object.entries(D.gear).filter(([, g]) => g.faction === f.id && g.doctrine === did);
    return [f.id, did ? `${did} (ตี ${list[0] && list[0][1].craftGold} ทอง)` : 'ชุดเริ่มต้น (ถ้วยรางวัลเท่านั้น)',
      list.map(([id, g]) => `${id} · ${g.nameTh} · ${g.slot} · ${g.art} · ${g.bonus.stat} ${num(g.bonus.value)}`).join('<br>')];
  }))));
const arts = {};
Object.values(D.gear).forEach(g => { (arts[g.slot] = arts[g.slot] || new Set()).add(g.art); });
out.push(`\n**แบบภาพที่ใช้อยู่ (art):** ${Object.entries(arts).map(([s, set]) => `${s}: ${[...set].join(', ')}`).join(' · ')}`);
out.push(`**โครงร่าง (bodyAnchors):** ${Object.entries(D.heroArt.bodyAnchors).map(([k, a]) => `${k} (ผิว ${a.skin}, หัว ${a.head.x},${a.head.y}×${a.head.s}, ลำตัว ×${a.torso.sx}/${a.torso.sy})`).join(' · ')}`);

// F. ค่าคงที่ของกติกา
const A = D.actionsConfig, E = A.espionage, M = D.meta;
out.push('\n### ฉ. ค่าคงที่ของกติกา');
out.push(table(['ระบบ', 'ค่า'], [
  ['เวลา', `${M.maxTurns} ฤดู (${M.maxYears} ปี) · AP ${M.apPerTurn}/ฤดู · ทรัพยากรเริ่ม ${JSON.stringify(M.startingResources)}`],
  ['ชนะ', `บัลลังก์ ${M.throneWinSeasons} ฤดูติดกัน · พิชิต ${M.conquestCityGoal} เมือง · คะแนน ${JSON.stringify(M.scoring)}`],
  ['ฤดูกาล (food/gold/upkeep)', D.seasons.map(s => `${s.nameTh} ${s.foodMult}/${s.goldMult}/${s.foodUpkeepMult}`).join(' · ')],
  ['เกณฑ์ / กำแพง / เลี้ยง / ภาษี', `เกณฑ์ ${A.recruit.ap} AP unrest +${A.recruit.unrestDelta} · กำแพง ${JSON.stringify(A.upgradeWall.costsByNextLevel)} · งานเลี้ยง ${A.feast.goldCost} ทอง unrest ${A.feast.unrestDelta} · รีดภาษี = Σ baseGold, unrest +${A.taxLevy.unrestDeltaAll} ทุกเมือง · ตลาดมืด (หนาว) ${A.blackMarket.goldCost} ทอง → เสบียง ${A.blackMarket.foodGain}`],
  ['ทหารรับจ้าง', `${A.mercenaries.goldCost} ทอง ${A.mercenaries.apCost} AP · ${JSON.stringify(A.mercenaries.units)} · ${A.mercenaries.contractSeasons} ฤดู · ค่าจ้าง ${A.mercenaries.upkeepGold}/ฤดู`],
  ['การทูต', Object.entries(A.diplomacy).map(([k, v]) => `${k} ${JSON.stringify(v)}`).join('<br>')],
  ['แผนลับ', Object.entries(E).filter(([k]) => k !== 'maxPerTargetPerTurn').map(([k, v]) => `${k}: ${v.goldCost} ทอง${v.influenceCost ? `+${v.influenceCost} อิทธิพล` : ''} · ${Math.round(v.baseChance * 100)}% · จับได้ ${Math.round(v.failDetectChance * 100)}% (${v.failRelationPenalty})`).join('<br>')],
  ['สอดแนม', `${D.fogOfWar.scoutAction.goldCost} ทอง · ${Math.round(D.fogOfWar.scoutAction.successRate * 100)}% · เห็นชัด ${D.fogOfWar.scoutAction.revealTurns} ฤดู · ปะทะแล้วเห็นชัด ${D.fogOfWar.battleRevealTurns} ฤดู · ช่วงทัพ ${D.fogOfWar.troopBands.map(b => `${b.label} ≤${b.max} (AI เดา ${b.aiEstimate})`).join(', ')}`],
  ['แผนรบ (attack)', Object.entries(D.combatTactics.attack).map(([k, v]) => `${k} ${v.name}: ${JSON.stringify({ ...v, name: undefined })}`).join('<br>')],
  ['แผนรับ (defense)', Object.entries(D.combatTactics.defense).map(([k, v]) => `${k} ${v.name}: ${JSON.stringify({ ...v, name: undefined })}`).join('<br>')],
  ['ตารางแพ้ชนะแผน', Object.entries(D.combatTactics.matchups).map(([k, v]) => `${k}: ${v.tag}${v.atkMod ? ` atk ${pct(v.atkMod)}` : ''}${v.trapLoss ? ` กับดัก ${pct(v.trapLoss)}` : ''}${v.raidCap != null ? ` เผาได้ ≤${pct(v.raidCap)}` : ''}`).join(' · ')],
  ['ความยาก', Object.keys(D.difficulties).map(k => `${k}: ${JSON.stringify({ ...D.difficulties[k], id: undefined, nameTh: undefined })} ${JSON.stringify(D.combatTactics.difficulty[k])}`).join('<br>')],
  ['Hero', JSON.stringify(D.heroRules)],
  ['ค่าย Type B', JSON.stringify({ ...D.typeBRules, note: undefined })],
  ['สายเสบียง / ชื่อเสียง', `${JSON.stringify(D.advancedSystems.supplyLines)}<br>${JSON.stringify({ ...D.advancedSystems.reputation })}`],
  ['พระราชโองการ / สภา', `${JSON.stringify(D.advancedSystems.royalDecrees)}<br>${JSON.stringify(D.advancedSystems.council)}`],
  ['แรงต้านผู้ครองบัลลังก์ (AI)', JSON.stringify(D.advancedSystems.throneCoalition)],
]));

// G. เหตุการณ์
out.push('\n### ช. เหตุการณ์สุ่ม 15 แบบ (`DATA.events` · โอกาส ' + Math.round(M.eventChance * 100) + '%/ฤดู ไม่ซ้ำใน ' + M.eventNoRepeatWindow + ' ฤดู)');
out.push(table(['id', 'ชื่อ', 'เงื่อนไข', 'ทางเลือก A', 'ทางเลือก B'],
  D.events.map(e => [e.id, e.title, JSON.stringify(e.condition), ...e.choices.map(c => `${c.label}: ${c.summary || c.effects.map(x => x.type).join(', ')}`)])));

const begin = '<!-- APPENDIX:START -->', end = '<!-- APPENDIX:END -->';
let doc = fs.readFileSync(docPath, 'utf8');
const block = `${begin}\n${out.join('\n')}\n${end}`;
doc = doc.includes(begin) ? doc.replace(new RegExp(`${begin}[\\s\\S]*${end}`), block) : `${doc.trimEnd()}\n\n---\n\n${block}\n`;
fs.writeFileSync(docPath, doc);
console.log(`wrote appendix (${out.length} blocks) → docs/TECH_HANDOFF.md`);
