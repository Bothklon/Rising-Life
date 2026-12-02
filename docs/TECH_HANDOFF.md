# Technical Handoff — DUSK OF CROWNS · ฉบับละเอียด

> **ฐานโค้ด:** branch `ccr-e521a77d-a2x4cb` · เกมเวอร์ชัน **2.2.0** (`saveVersion: 2` — v2.1/v2.2 ไม่เปลี่ยนรูปแบบเซฟ) · ปรับปรุงล่าสุด 2026-12-01
> **`main`** ยังเป็น v1.16.0 (ยังไม่ merge) · ส่วนที่ 1–7 เป็นคำอธิบายสถาปัตยกรรมและสูตร · ส่วนที่ 8–9 คือคู่มือต่อยอด · **ภาคผนวก ก–ช สร้างอัตโนมัติจาก JSON**

---

## 0. สรุปล่าสุด (Status)

### 0.1 สิ่งที่เสร็จแล้ว
| รอบ | เนื้อหา | commit |
|---|---|---|
| เฟส 1 | ข้อมูล 5 เผ่า · ยูนิต 18 ชนิด (`region.units`) · สายพัฒนา + พิธีกรรม · แผนที่ 21 โหนด · สูตรรบใหม่ · เซฟ v2 | `d5e24d7` |
| เฟส 2 | Hero ไม่ซ้ำ · นำทัพ/ย้ายเดี่ยว · บาดเจ็บ/ตายถาวร 3 เงื่อนไข · ถ้วยรางวัล · ผู้สืบทอด/Ironman · ชุด 85 ชิ้น · หุ่น SVG 5 เลเยอร์ · หอบัญชาการ | `ced6f70` |
| เฟส 3 | `MapRenderer` แบบ diff · 2.5D Paper Pop-up/2D · ตัวหมาก Hero · ค่าย Type B (ตั้งค่าย บุกฟรี ปิดช่องเขา ซ่อนทัพ วงล้อม) · AI เลือกสาย/ยูนิตผสม/พิธีกรรม/ค่าย | `76f4260` |
| เฟส 4 | ปุ่มลัด "ทัพหลัก" บน Bottom Sheet · คัตซีนใช้หุ่น Hero + ฉากสิ้นชีพ · ค่ายฝึกยุทธวิธี 5 บท · เสียงใหม่ 4 จุด | `6c31b83` |
| v2.2 (ก่อน merge) | ล้าง "อัสดง" ชุดสุดท้าย: แผ่นดินดัสก์แลนด์ / ทะเลดัสก์ซี (กรอบแผนที่ `DUSKLAND` · `DUSK SEA`) · บัลลังก์ดัสก์คราวน์ · CHANGELOG รวม v2.0–v2.2 เป็นรายการเดียว (ผู้เล่น v1.16 เห็นหน้าเดียวครบ) · ตาราง ค่ายฝึกยุทธวิธี ใน `RULES.md` 14 อัปเดตเป็น 5 บท v2 | ล่าสุด |
| v2.2 | รีแบรนด์ DUSK OF CROWNS: ชื่อเกม/เผ่า (+`raceTh`)/เมือง 21 จุด/Hero 20 ตัว/สาย/พิธีกรรม/ยูนิต 15 ชนิด/โองการ · ค่ายฝึกยุทธวิธี · id เดิมทั้งหมด · `migrateSave` อัปเดตชื่อ Hero/ประมุขในเซฟเก่า · เทสต์กันชื่อเดิมหลุด | `3302613` |
| v2.1 | คัตซีนปะทะ 4 จังหวะ (`BattleReport` จาก engine · ฉากหลัง 4 แบบ · หุ่น Hero/ทหารกระดาษ · ไคลแมกซ์) · รอยพับกระดาษบนหุ่น Hero · เสียงใหม่ 6 เสียง · ดู 4.1 | `3b9b6b2` |
| เก็บงาน | ป้ายแผนที่ไม่ซ้อน (`mapNodes[].label`) · `mod()` หลายขั้น · แท็กเผ่า · นิสัย AI/ตารางรายเผ่าย้ายเข้า JSON · AI รุมผู้นำ + แผนยึดเมือง (ระดับโหด) · รายงานสมดุล | `9b42eee` `cf9936e` |

### 0.2 ตัวชี้วัด ณ ตอนนี้
- **เทสต์:** กติกา 89 ข้อ (`tools/test-rules.js`) · บทเรียน 5 บทในเบราว์เซอร์ (`tools/test-lessons.js`) · ป้ายแผนที่ 2D/2.5D (`tools/test-map.js`) · คัตซีนปะทะในเบราว์เซอร์ (`tools/test-clash.js`) — ผ่านทั้งหมด
- **เซฟ:** ~16 KB ตอนเริ่ม → ~57 KB ที่ฤดู 47 · เซฟ v1 ถูกลบอัตโนมัติพร้อมแจ้งผู้เล่น
- **สมดุล (200 เกม หลังปรับรอบ pre-merge):** ระดับปกติ: คะแนนเฉลี่ย 746–866 · อันดับ 1 ทุกเผ่าอยู่ช่วง 6–39% (คนแคระ 1% → 13%) · ระดับโหด: ออร์คยังได้อันดับ 1 52% (เดิม 56%) — รายละเอียดส่วนที่ 7

### 0.3 เรื่องที่รอ Designer ตัดสิน
**ตัดสินแล้ว (ใช้ในข้อมูลแล้ว):** ตัดเส้นทาง `OUT_04`–`N03` · คนแคระ `recruitCountMult` 0.8 → 0.9 และ `D_SUB.baseFood` 25 → 35 · ออร์ค `plunderGoldMultBonus` 0.5 → 0.25 (คง `aiCampaign` ระดับโหด) · ยืนยันค่านอกสเปก: คนตาย `goldUpkeepMult 1.5` · Hero ประจำสายเกิดพร้อมอาวุธประจำสาย · `ironmanAppliesTo: "player"` · เหตุการณ์ใช้คำว่า "เผ่า" และ E05 ชี้ `human`

**ยังเปิดอยู่:**
1. **ระดับโหด:** ออร์คยังได้อันดับ 1 52% · มนุษย์/เอลฟ์รอดเพียง 28% / 22% → ยอมรับเป็นลักษณะของระดับโหด หรือปรับต่อ (เช่น ปิด `aiCampaign` ของออร์ค หรือเพิ่มทางให้ฝั่งมนุษย์เข้าถึงเมืองอิสระอีก 1 เมือง)
2. ~~**ข้อความ UI ใน JS**~~ ✅ เปลี่ยน "ตระกูล" → "เผ่า" ทั้งโค้ด CSS README และส่วนที่ยังใช้ของ `RULES.md` แล้ว · คงไว้เฉพาะชื่อไอเทม "ผ้าคลุมตระกูล" บันทึกเวอร์ชันก่อน 2.0 และส่วนกติกา v1 ที่ถูกแทนที่ · `test-rules` มีเทสต์กันคำหลุด

### 0.4 งานถัดไปที่วางไว้
- ทดสอบความรู้สึกคัตซีนปะทะกับผู้เล่นจริง (ความถี่โหมด `major` · ความยาว ~3.5s เมื่อมีไคลแมกซ์)
- ฉากเปิดแผนที่สไตล์ Intro Game of Thrones (ใช้ `MapView` + `.popup` เดิม · ดู 6.5)
- สายพัฒนาขั้น 2 (โค้ดพร้อมแล้ว เหลือเติมข้อมูล · ดู 8.3)
- ย้ายภูมิประเทศ/ทะเล/กรอบแผนที่เข้า JSON แล้วตัด `LEGACY_MAP`

---

## 1. โครงสร้างโปรเจกต์ (File Tree & Architecture)

**สแต็ก:** HTML + CSS + JavaScript ล้วน ไม่มี framework และไม่มีขั้นตอน build (เปิด `index.html` ผ่าน `file://` ได้) · โหลดเป็นสคริปต์แบบ global ตามลำดับ · state ทั้งเกมอยู่ในอ็อบเจกต์เดียว `G` · โค้ดรวมราว 19k บรรทัด

| ไฟล์ | บรรทัด | หน้าที่ | ชั้น |
|---|---:|---|---|
| `docs/dusk_of_crowns_data.json` | 4.5k | **แหล่งข้อมูลจริง** (เผ่า ยูนิต แผนที่ ชุด เหตุการณ์ ค่าสมดุล) | Data |
| `js/data.js` | 4.5k | สร้างอัตโนมัติจาก JSON ด้วย `node tools/build-data.js` (ห้ามแก้มือ) | Data |
| `js/version.js` | 141 | `CHANGELOG` + เลขเวอร์ชัน | Data |
| `js/engine.js` | 2.4k | **กติกาทั้งหมด**: state `G`, คำสั่ง `Cmd.*`, การรบ, เศรษฐกิจ, หมอก, Hero, ค่าย, เซฟ · **ไม่แตะ DOM** (ทดสอบด้วย Node ได้) | Logic |
| `js/ai.js` | 536 | AI ของเผ่าคอมพิวเตอร์ (เรียกผ่าน `Cmd.*` เหมือนผู้เล่น · ลำดับการตัดสินใจดู 3.8) | Logic |
| `js/ui.js` | 2.2k | HUD, แผงคำสั่ง/Bottom Sheet, ฟอร์มบุก, modal, `MapView` (กล้อง), ชิ้นส่วน SVG เมือง, `FX` | UI |
| `js/mapRenderer.js` | 219 | แผนที่ SVG แบบ diff + 2.5D + ตัวหมาก Hero + ค่าย | UI/SVG |
| `js/heroArt.js` | 194 | หุ่น Hero แบบ Modular SVG 5 เลเยอร์ | SVG |
| `js/commandHall.js` | 194 | หอบัญชาการ (Hero / คลังสรรพาวุธ / สายพัฒนา) และหน้าต่างเลือกยูนิต | UI |
| `js/cutscene.js` | ~690 | คัตซีนโรงละครกระดาษ 9 ฉาก (รวมคัตซีนปะทะ v2.1) · `shouldPlayClash` / `pickSeasonClashes` | UI/SVG |
| `js/tutorial.js` | 435 | ค่ายฝึกยุทธวิธี 5 บท | UI |
| `js/guide.js` · `chart.js` · `achievements.js` · `updates.js` | ~600 | เป้าหมาย/ป้ายใครเป็นใคร, กราฟคะแนน, ความสำเร็จ, แจ้งอัปเดต | UI |
| `js/audio.js` | 491 | SFX + BGM สังเคราะห์สดด้วย Web Audio (ไม่มีไฟล์เสียง) | UI |
| `js/icons.js` | 75 | ไอคอน path 24×24 + `FACTION_ICON` | SVG |
| `css/style.css` · `theme.css` · `paper.css` · `hero.css` · `map.css` | ~1.4k | โครงหน้าจอ · ธีม/อนิเมชัน · ธีมกระดาษ · หุ่น Hero · 2.5D/ตัวหมาก | UI |
| `tools/test-rules.js` · `simulate.js` · `test-lessons.js` · `test-map.js` · `test-clash.js` | ~1.3k | เทสต์กติกา 89 ข้อ · จำลอง AI (สมดุลรายเผ่า) · เล่นบทเรียนในเบราว์เซอร์ · ตรวจป้ายแผนที่ซ้อน · คัตซีนปะทะ 4 กรณี/ข้าม/ลดแอนิเมชัน/คิวตา AI | Tool |
| `tools/build-data.js` · `build-handoff-appendix.js` | ~135 | สร้าง `data.js`/`version.json` + cache-bust · สร้างภาคผนวกของเอกสารนี้จาก JSON | Tool |

**ลำดับโหลดและทิศทางการพึ่งพา**
```
data.js → icons → audio → achievements → engine.js → heroArt → ai.js → chart → ui.js → mapRenderer → commandHall → cutscene → guide → tutorial → updates
   DATA      ───────────────►  G, Cmd, กติกา (ห้ามเรียก UI)
                                         ▲ อ่าน/สั่งได้อย่างเดียว
   UI ทุกไฟล์: อ่าน state ผ่าน R()/F()/getVisibleRegionInfo() · เปลี่ยน state ผ่าน Cmd.* เท่านั้น · หลังเปลี่ยนเรียก UI.render()
```
**กฎสถาปัตยกรรม:** (1) แก้ตัวเลขที่ JSON แล้ว build (2) ข้อมูลของคนอื่นต้องอ่านผ่าน `getVisibleRegionInfo(viewer, rid)` เท่านั้น ทั้ง UI และ AI (กันมองทะลุหมอก) (3) `Cmd.check*()` คืนข้อความเหตุผลหรือ `null` · `Cmd.*()` คืน `{ ok }` หรือ `{ error }`

---

## 2. โครงสร้างข้อมูลปัจจุบัน (Current Data Schema)

**ชื่อที่แสดง** (`nameTh / shortName / raceTh / leaderName`, `mapNodes[].nameTh`, `meta.titleTh / taglineTh`) แก้ได้อิสระ · **ห้ามแก้ `id`** (เซฟ v2 อ้าง id) · ชื่อ Hero ในเซฟเก่าอัปเดตตาม JSON ตอนโหลด (`migrateSave`)

**`DATA` (คีย์ระดับบน):** `meta, palette, seasons, difficulties, actionsConfig, factions, neutralFactions, neutralOwnerAlias, units, unitRules, mapNodes, diplomacyBase, heroRules, gear, gearRules, heroArt, typeBRules, events, combatTactics, fogOfWar, advancedSystems`

### 2.1 เผ่า — `DATA.factions[]` (static) + `G.factions[id]` (runtime)
```jsonc
{ "id": "dwarf", "nameTh": "มหาป้อมไอร์ออนโฮลด์", "shortName": "ไอร์ออนโฮลด์", "raceTh": "คนแคระ", "nameEn": "Ironhold Clans", "bodyType": "stout", "emblemKey": "anvil",
  "palette": { "primary": "#B85A2A", "secondary": "#4A3525", "trim": "#E5B84B" },
  "traits": { "maxAlliances": 2, "decreeCooldown": 4, "wallUpgradeCostMult": 0.75, "gearCraftCostMult": 0.7,
              "magicDamageTakenMult": 0.8, "recruitGoldMult": 1.0, "recruitCountMult": 0.9, "foodUpkeepMult": 1.0, "unrestDecayPerTurn": 5 },
  "starterHero": { "id": "dwarf_starter_high_king", "unique": true, "baseSkills": [{ "stat": "hero.armyDefMult", "value": 0.10 }],
                   "defaultGear": { "helm": "...", "armor": "...", "weapon": "...", "offhand": "...", "back": "..." } },
  "doctrineUnlockCost": { "influence": 25, "ap": 0 },
  "doctrines": [ { "id": "dwarf_runesmith", "tier": 1, "modifiers": [{ "stat": "tactic.siege", "op": "add", "value": 0.2 }],
                   "ritual": { "costInfluence": 20, "cooldown": 3, "targetType": "own_region", "effects": [...] },
                   "unlockUnit": "dwarf_thunderer", "unlockHero": {...}, "unlockGear": [4 ids], "nextTierIds": [] } ],   // 3 สาย/เผ่า
  "aiProfile": { "aggression": 0.45, "defense": 0.85, "diplomacy": 0.55, "intrigue": 0.2, "doctrineWeights": {...}, "tactics": {...} },
  /* ฟิลด์เสริมให้ UI เดิม: */ "shortName", "color", "leaderName", "lore", "traitSummary" }
```
- ตอนโหลด `engine.js` จะสร้าง `f.bonuses` (รูปแบบ v1) และ `f.ai = aiProfile` ขึ้นมาจาก `traits` ให้โค้ดเก่าอ่านได้
- **Runtime** `G.factions[id]`: `gold, food, influence, alive, capitalId, reputation (−100..100), council{general,treasurer,spymaster}, doctrine (สายขั้น 1), doctrines[] (ทุกสาย/ขั้นที่ปลด), ritualCooldown, armory[gearId], leaderName, leaderDeadTurns, buffs{warcry,…}, attackedThisTurn, decreeCooldown, aiPlan{target,stage,since} (AI ระดับโหด), …`
- ฟิลด์เสริมใน JSON ต่อเผ่า: `traits.raceTags` (แท็กเผ่าพันธุ์), `chartStyle`, `successorNames`, `territory` (สีเขตแดน), `aiProfile.tactics` (นิสัยแผนรบพิเศษ) — ดูภาคผนวก ก

### 2.2 เมือง/โหนด — `DATA.mapNodes[]` (21 โหนด) + `G.regions[id]`
```jsonc
{ "id": "OUT_01", "type": "outpost",            // city (15) | outpost (4) | landmark (2)
  "nameTh": "ค่ายดราก้อนพาส", "owner": "neutral", "x": 230, "y": 390,
  "neighbors": ["H_CAP","H_SUB","N01","LM_02"], "baseGold": 0, "baseFood": 0, "wall": 0, "maxWall": 1, "maxHeroes": 2,
  "chokepoint": true, "ambushBonus": 0.10, "initialUnits": {} }       // เมือง: isCapital:"dwarf" / isThrone:true · แลนด์มาร์ก: landmarkEffect
                                                                       // ป้ายชื่อชนเพื่อนบ้าน: "label": { "anchor": "end", "dx": 22, "dy": 0 }
```
- `DATA.regions` คือ view ที่ engine สร้างจาก `mapNodes` (`name`, `initialOwner`, พิกัดจอ `x/y`, พิกัดดิบ `mapX/mapY`, `seaNeighbors: []`)
- **Runtime** `G.regions[id]`: `owner, units{type:n}, wall, unrest(0–100), baseGold, defenseStance(hold|ambush|scorched), isolated, encamp{since,usedTurn}, defBuff/atkBuff{amount,turns}, mercUnits, mercTurns, scorchedTurns, fortBrokenTurns, cannotHoldTurns, wallSabotagedTurns, capturedThisTurn`
- `region.troops` เป็น **getter ที่ไม่ถูกเซฟ**: อ่านได้ยอดรวม · เขียนเพิ่มได้ทหารราบ · เขียนลดได้ลดทุกชนิดตามสัดส่วน (ให้โค้ด v1 ทำงานต่อได้)

### 2.3 ทรัพยากร / เทิร์น / ฤดูกาล
| ค่า | ปัจจุบัน |
|---|---|
| เวลา | 48 ฤดู = 12 ปี × (ใบไม้ผลิ ร้อน ใบไม้ร่วง หนาว) · `season() = seasons[(turn−1) % 4]` |
| แต้มคำสั่ง | `G.ap = 3`/ฤดู (หักเฉพาะผู้เล่น · AI นับเองในลูป 3 ครั้ง) |
| ทรัพยากรเริ่ม | ทอง 120 · เสบียง 120 · อิทธิพล 15 |
| ตัวคูณฤดู (food / gold / upkeep) | ใบไม้ผลิ 1.0/1.0/1.0 · ร้อน 1.2/1.0/1.0 · ใบไม้ร่วง 1.4/1.1/1.0 · **หนาว 0/0.7/1.5** |
| `G` (ราก) | `turn, ap, player, difficulty, ironman, factions, regions, heroes, relations{"a|b":n}, alliances, marriages, throneHolder, throneHoldSeasons, throneWar, intel[viewer][rid], log[≤300], chronicle, powerHistory, stats, saveVersion:2, version:2` |

### 2.4 กำลังพล — `DATA.units` (18 ชนิด) + `DATA.unitRules`
```jsonc
"vanguard":        { "isBase": true, "recruitCount": 80, "goldCost": 40, "foodCost": 15, "goldUpkeep": 0.05, "foodUpkeep": 0.10,
                     "atk": 1.00, "def": 1.15, "tags": ["infantry"], "frontlineWeight": 1.5 },
"dwarf_thunderer": { "faction": "dwarf", "doctrine": "dwarf_runesmith", "recruitCount": 35, "goldCost": 85, ...,
                     "atk": 1.85, "def": 0.95, "tags": ["dwarf","gunpowder","armor_pierce"], "frontlineWeight": 0.5 }
"unitRules": { "counters": [{ "attackerTag": "raider", "defenderTag": "ranged", "bonus": 0.45 }, ...6],
               "counterClamp": { "min": -0.2, "max": 0.25 }, "tacticSynergyBonus": 0.15, "tacticSynergy": { "assault": ["infantry","heavy"], ... },
               "wallPierceByTag": { "magic": 0.5, "gunpowder": 0.5 }, "combatRandomRange": [0.8, 1.2], "rebelMix": {...} }
```
ยูนิตพื้นฐาน 3 ชนิด (ราบ จู่โจม ยิงไกล) ใช้ได้ทุกเผ่า + ยูนิตประจำสาย 15 ชนิด (เผ่าละ 3 · ปลดล็อกเมื่อเลือกสายนั้น)

### 2.5 Hero และชุด
```jsonc
G.heroes["human_starter_heir"] = { "faction": "human", "kind": "starter|doctrine|successor", "status": "active|injured|slain",
  "location": "H_CAP", "recoverTurns": 0, "isLeader": true, "skills": [{ "stat": "hero.armyAtkMult", "value": 0.08 }],
  "gear": { "helm": "helm_steel_circlet", ... }, "colors": { "primary", "secondary", "trim" }, "lastGear", "killedBy", "battles", "kills" }
DATA.gear["helm_great"] = { "nameTh": "หมวกเกราะเต็มหน้า", "slot": "helm", "art": "greathelm", "faction": "human",
  "doctrine": "human_iron", "bonus": { "stat": "hero.armyDefMult", "value": 0.03 }, "craftGold": 60 }   // 85 ชิ้น
```

---

## 3. ลอจิกการรบและการเล่นหลัก (Core Loop & Combat Formulas)

### 3.1 วงรอบหนึ่งฤดู (`endSeason()`)
`ผู้เล่นสั่งการ (3 AP)` → `AI ทุกเผ่า (ลำดับสุ่ม)` → `phaseEconomy` → `phaseUnrest` (กบฏ + ความสัมพันธ์ไหลกลับหา 0) → `phaseThroneAndAdvance` (นับบัลลังก์ สงครามชิงบัลลังก์ เช็กแพ้ชนะ turn++) → `phaseStartSeason` (รีเซ็ต AP ลดคูลดาวน์ Hero หายป่วย หมดสัญญา สุ่มเหตุการณ์ 40%) → `saveGame()`

### 3.2 เศรษฐกิจ (ต่อฤดู)
- ทองเข้า = `Σ baseGold × goldMult(ฤดู) × (1 − unrest×0.005) × (goldIncomeMult + mod(economy.goldIncomeMult)) × (0.5 ถ้าถูกตัดขาด)` × ผู้ดูแลพระคลัง (+15% / ว่าง −15%) + พันธมิตร×5 + แลนด์มาร์ก (+15) × (AI: ตัวคูณความยาก)
- เสบียงเข้า = `Σ baseFood × foodMult × (1 − unrest×0.005) × iso`
- ค่าบำรุง = `Σ n × goldUpkeep × goldUpkeepMult` และ `Σ n × foodUpkeep × foodUpkeepMult × ตัวคูณฤดู` (คนตาย: เสบียง ×0 ทอง ×1.5)
- อิทธิพล = `⌊2 + 0.5 × จำนวนโหนด + 5 (ครองนครหลวง)⌋`
- ติดลบ: อดอยาก → ทหารหนี 15% · ล้มละลาย → หนี 10% (Hero ประจำเมืองลดลงครึ่งหนึ่ง · ยูนิต fearless/undead ไม่หนี)

### 3.3 เกณฑ์พลและเดินทัพ
- `Cmd.recruit(id, rid, unit)`: 1 AP · เฉพาะ `type: city` ที่ไม่ถูกตัดขาด · ทอง = `goldCost × recruitGoldMult × 0.9 (มีผู้ดูแลพระคลัง)` · จำนวน = `recruitCount × recruitCountMult` · ความไม่สงบ +10
- `Cmd.move / attack(id, from, to, n | {unit:n}, tactic, { heroes })`: 1 AP · ต้องเหลือเฝ้าเมือง ≥ 1 · เมืองที่เพิ่งยึดออกไม่ได้ในฤดูนั้น · ตัวเลข = แบ่งทุกชนิดตามสัดส่วน
- เป้าบุก = โหนดติดกัน + โหนดที่ไปถึงได้ผ่านแดนพันธมิตร 1 โหนด − โหนดที่ถูกค่าย chokepoint ขวาง
- ทหารรับจ้าง: 90 ทอง 0 AP ได้กองผสม 100 นาย อยู่ 3 ฤดู · `suggestArmy()` = ปุ่ม "ทัพหลัก"

### 3.4 การรบ (`resolveAttack` → `battlePowers`)
```
พลังบุก = Σ n·atk·(1 + synergy + โบนัสยูนิต) × attackMult × (TAC.atkMult + mod(tactic.X)) × (1 + matchup.atkMod)
          × (1 + counter + vsHeavyHero) × (1 + Hero ≤ 25%) × (1 + atkBuff) × สุ่ม[0.8, 1.2]
พลังรับ = Σ n·def·(1 + synergy + โบนัสยูนิต) × defenseMult × (1 + Hero ≤ 25%) × สุ่ม[0.8, 1.2]
defenseMult = (1.1 + 0.3·กำแพง·(1−pierce)·(1−wallDamage)·(1+wallBonus)·fortMult + นครหลวง 0.15 + flatDef + ซุ่มในค่าย 0.1)
              × (1 + mod(tactic.stance)) × (1 + defBuff)
attackMult = 1 + แม่ทัพ(+0.1 / ว่าง −0.1) + ทรยศ 0.2 + ตีกบฏแผ่นดิน 0.15 + warcry ออร์ค 0.1 + vsUndead − ประมุขเจ็บ 0.1
```
- **แผน 3×3** (`combatTactics.matchups`): โหมตี / ตีโอบ / ล้อม × ปักหลัก / ซุ่ม / ทิ้งเมือง · ชนะทาง/แพ้ทางปรับ atkMod และยอดตายทั้งสองฝ่าย
- **Counter:** `Σ bonus × สัดส่วนแท็กฝ่ายบุก × สัดส่วนแท็กฝ่ายรับ` ลบด้วยทิศกลับ แล้ว clamp ไว้ใน [−0.20, +0.25] · **Synergy:** แผนที่เข้ากับแท็ก +15% · **Wall pierce:** ค่าเฉลี่ยถ่วงน้ำหนัก (เวท/ดินปืน 0.5)
- **ยอดตาย:** ฝ่ายชนะ `n × clamp(Pแพ้/Pชนะ × 0.65, 0.05, 0.70) × lossMult` แล้วแจกตาม `n × frontlineWeight` (แนวหน้ารับก่อน) · ปลุกศพ (คนตาย) = `⌊ผู้ตายรวม × (0.15 + โบนัส)⌋` กลายเป็นทหารราบ
- **ผลศึก:** ยึดได้ → ความไม่สงบ 40, กำแพงพัง 50%, ปล้น `baseGold × plunderMult` · ล้อม → ไม่ยึด แต่ถ้าพลัง ≥ 65% ของฝ่ายรับจะเผาเสบียง 45 และป้อมพัง 1 ฤดู · ทิ้งเมือง → ถอย 65% มีกับดักไฟ แล้วตีกลับทันที
- **Hero:** แพ้ → บาดเจ็บ 3 ฤดู · ทัพที่นำตาย > 85% / ถูกโจมตีซ้ำตอนเจ็บ / ไร้ทางหนี → **ตายถาวร** (ชุด 1 ชิ้นตกเป็นถ้วยรางวัลของผู้สังหาร)

### 3.5 Fog of War (3 ระดับ แยกตามผู้มอง)
`2 ข่าวชัด` = ของเรา/พันธมิตร/สายลับส่องอยู่ (`G.intel[viewer][rid] > 0`) · `1 ข่าวชายแดน` = อยู่ในรัศมี `1 + visionTierBonus(เอลฟ์ +1) + หอคอย(+1)` ก้าว จะเห็นขนาดทัพเป็นช่วง (`troopBands`: น้อย ≤79 / กลาง ≤159 / ใหญ่ ≤299 / มหึมา) · `0 หมอก` = เดาค่าเฉลี่ย 100 · ค่ายซุ่มที่ระดับ 1 แสดงเป็น "ค่ายเปล่า" · ปะทะแล้วเห็นชัด 2 ฤดู

### 3.6 แผนลับ (1 AP · ใส่เป้าหมายเดียวกันได้ฤดูละครั้ง)
โอกาส = `baseChance + espionage.chanceBonus + สายลับซื้อไว้ + หัวหน้าสายลับ 0.15 + (เป้าไม่มีหัวหน้าสายลับ +0.15) − espionage.defense ของเป้า − Hero ต้านสายลับ` แล้ว clamp ไว้ใน [0.05, 0.95]
ชนิด: สอดแนม (90%) · เผายุ้งฉาง (−50% เสบียง) · บ่อนทำลายกำแพง · ปลุกปั่นกบฏ · ปล่อยข่าวลือ · ลอบสังหาร Hero (สำเร็จ = เจ็บ 4 ฤดู · ถ้าเจ็บอยู่แล้ว = ตาย) · ลอบสังหารที่ปรึกษา · ถ้าล้มเหลวมีโอกาสถูกจับได้ → ความสัมพันธ์ลดลงและชื่อเสียงเสีย

### 3.7 เงื่อนไขชนะ / คะแนน
1. **ชิงบัลลังก์:** ครอง `C00` 6 ฤดูติดกัน · ระหว่างครองทุกเผ่าฉีกสัญญาพันธมิตรและความสัมพันธ์ถูกกดไว้ไม่เกิน −40
2. **พิชิต:** ครองเมือง (type city) 11/15 หรือเหลือเผ่าเดียว
3. **ครบ 48 ฤดู:** คะแนนสูงสุด = `โหนด×80 + ทหาร×1 + min(ทอง,400)×0.25 + min(อิทธิพล,200)×0.5 + ครองนครหลวง 200`
4. **แพ้:** เสียโหนดสุดท้าย

### 3.8 AI (`ai.js` · `aiTakeTurn` → วน `aiAct` สูงสุด 3 ครั้ง = 3 AP)
**ก่อนวน (0 AP):** ตั้งแผนรับชายแดน (`aiUpdateStances` · ค่ายชอบซุ่มเพื่อซ่อนทัพ) → จ้างทหารรับจ้างเมื่อถูกคุกคามและเลี้ยงไหว → แต่งตั้งผู้สืบทอด/ตีชุด → เลือกสายพัฒนา (`doctrineWeights`) → **บุกฟรีจากค่าย** → ตลาดมืดตอนหนาวเมื่อเสบียงจะติดลบ
**ลำดับใน `aiAct` (ทำข้อแรกที่ทำได้):** 0.5 โองการ (ถ้าครองนครหลวง) → 0.6 แต่งตั้งที่ปรึกษา → 1 งานเลี้ยงเมือง unrest ≥ 60 → **2–3 บุก** (เลือกตัวเลือกคะแนนสูงสุด) → 3.5 พิธีกรรม → 4 แผนลับ (โอกาส = intrigue) → 5 การทูต → 6 เสริมกำแพง → 6.5 รวมพลตามแผนยึดเมือง → 7 ย้ายทหารในสู่ชายแดน / 7b รวมพลจ่อนครหลวง → 8 เกณฑ์ยูนิตที่ชนะทาง (`aiPickUnit`) → 8.5 ขยับ Hero → 9 รีดภาษี
**หลังวน:** ออร์คที่ยังไม่ได้รบใช้แต้มที่เหลือปะทะเล็ก (ล้อมด้วยทัพ 30%) กันแยกฝูง
**การให้คะแนนเป้าบุก:** `min(ratio,3)×40 + baseGold` + บัลลังก์ (+40, รุมผู้ครอง) + ค่าย chokepoint +25 / แลนด์มาร์ก +20 / เมือง +15 + เป้าตามแผน +40 + **รุมผู้นำ** +45 (เผ่าอื่นตีกันเองลด 50%) − ความสัมพันธ์/4 · ส่งทัพพอดีเป้า `clamp(ประเมินรับ×2.2, 40, 85%)`
**เกณฑ์บุก:** ฉวยโอกาส `base × (1.2 − 0.25 × aggression)` (base อิสระ 1.25 · เผ่า 1.40) · ตามแผน 1.2 · ได้ 0.7–1.2 → ล้อมทุบป้อมก่อน · Hero นำเมื่อ ratio ≥ 1.7 · AI เห็นข้อมูลผ่านหมอกเหมือนผู้เล่น

**อื่น ๆ:** กบฏเมื่อความไม่สงบ > 75 (โอกาส `(unrest−60)/100`) · สายเสบียง BFS ไปเมืองหลวง (ถูกตัดขาด = ผลผลิตครึ่งเดียว เกณฑ์ไม่ได้ ค่ายเสียทหาร 10%/ฤดู) · ชื่อเสียง (ผู้ทรงธรรม/ทรราช) · พระราชโองการ · เหตุการณ์ 15 แบบมีทางเลือก

---

## 4. ระบบแสดงผลและกราฟิก (UI & SVG Rendering)

| ส่วน | เทคนิค |
|---|---|
| แผนที่ | **Inline SVG** ใน `<svg id="map">` (ไม่มี Canvas) · มีข้อยกเว้นเดียวคือพื้นกระดาษที่มี `feTurbulence` ถูก "อบ" ผ่าน Canvas เป็น JPEG ครั้งเดียวแล้วใส่กลับเป็น `<image>` |
| HUD / แผงคำสั่ง / Bottom Sheet / Modal | HTML + CSS ล้วน · `UI.modal({title, html, buttons, onOpen})` มีคิว · แผงเป็น `#sheet` ที่ลากได้ 3 สถานะบนมือถือ (peek/half/full) |
| คัตซีน | SVG "เวทีโรงละคร" `viewBox 0 0 400 300` + CSS keyframes (ม่าน ชิ้นกระดาษเด้ง ตกลง ฉีก) · คิวเป็น Promise · `snap()/diff()` อ่านเหตุการณ์จาก log |
| หุ่น Hero | SVG `viewBox 0 0 200 260` ซ้อน 5 กลุ่ม `back → body → armor → head → hands` · ซ้อนเป็น `<svg>` ลูกบนแผนที่และในคัตซีนได้ (`opts.attrs`) |
| อนิเมชัน | CSS (`transition`/`@keyframes`) + `FX` ใส่ชิ้น SVG ชั่วคราวใน `#fx-live` แล้วลบเองเมื่อจบ · เคารพ `prefers-reduced-motion` และโหมด `body.calm` |
| เสียง | Web Audio (oscillator + noise + filter) ทั้งหมด |

**สไตล์กระดาษตัด (convention):** ขอบตัดสีครีม `#F6ECD3` (แผนที่ คัตซีน และหุ่น Hero ตั้งแต่ v2.1) · รอยพับ = เงาครึ่งซีกขวา `#000` 9% + สันพับ `#FFF` 16% (เวกเตอร์ล้วน ไม่มี mask) · เงาเป็น "ชิ้นกระดาษเงา" โปร่งแสงเยื้องขวาล่าง (ไม่ใช้ filter บนแผนที่เพื่อให้ลื่นบนมือถือ) · Hero ใช้ `feDropShadow`

**สี/ธีมของเผ่า**
- `DATA.factions[].palette {primary, secondary, trim}` คือแหล่งเดียว → `THEME.fill[id] = primary`, `THEME.edge[id] = darken(primary, 42%)` (`ui.js`) · ฝ่ายอิสระกำหนดสีตายตัว
- ใช้ที่: ตราเผ่า (`emblem()`), สีเขตแดน (`TERRITORY_FILL` override บางเผ่า), ปราสาท/ค่าย, กราฟ (`CHART_STYLE` แยกเฉดสว่าง), คัตซีน
- Hero: ใส่ CSS variables `--hero-primary/-secondary/-trim/-skin/-hair` บน `<svg>` · ทุกชิ้นใช้คลาสสี (`.hp .hs .ht .hk .hr .hm .hd …`) ใน `css/hero.css` → **ย้อมสีรายตัวได้โดยไม่ต้องวาดใหม่**

**ระบบ Modular SVG Layer ที่มีแล้ว (ต่อยอดได้ทันที)**
- `DATA.heroArt.bodyAnchors[bodyType] = { skin, head{x,y,s}, torso{x,y,sx,sy}, legs{…}, handR{x,y}, handL{x,y}, back{x,y,s} }` — 5 โครงร่าง (standard/bulky/gaunt/stout/sleek)
- ชิ้นส่วนแต่ละชิ้นวาดในกรอบพิกัดท้องถิ่นของช่องนั้น (ศีรษะ r≈22 · ลำตัวไหล่ y=0 กว้าง ±34 · มือ: ด้ามจับที่ 0,0) แล้ว `transform` ไปวางตาม anchor
- ภาพ = ฟังก์ชันใน `HELM / ARMOR / WEAPON / OFFHAND / BACK` (รวม 59 แบบ) · ชิ้นชุดใน `DATA.gear` ชี้ไปที่ `art`
- **เพิ่มชุดใหม่** = เพิ่ม 1 entry ใน JSON (ถ้าใช้ art เดิม) หรือเพิ่ม 1 ฟังก์ชัน art · **เพิ่มโครงร่างใหม่** = เพิ่ม `bodyAnchors` + ใบหน้าใน `bodyLayer()`

### 4.1 คัตซีนปะทะ (v2.1)
![คัตซีนปะทะ 4 กรณี × 4 จังหวะ](screenshots/clash-cutscene.png)
*แถว: Hero ชน Hero (ยึดได้ + Hero ฝ่ายรับสิ้นชีพ) · ดัสก์คราวน์ · ติดกับดักค่าย · Hero ผู้เล่นตายถาวร + ชิงชุด + ปลุกศพ — คอลัมน์: 0.3s · 0.85s · 1.3s · 2.9s*

**สัญญาข้อมูล (engine ไม่แตะ DOM):** `resolveAttack()` แนบ `report.clash` = **BattleReport** และ `Cmd.attack()` คืน `{ ok, report, clash }`
- ฟิลด์: `regionId, regionName, nodeType, isThrone, isCapital, wallBefore, wallBroken, ambushTriggered, winner, captured, highlightTag, highlightLabel` + `attacker/defender { factionId, tactic|stance, tacticLabel|stanceLabel, dominantTag, troopsBefore, losses, raisedDead, heroIds, heroOutcomes[] }`
- `heroOutcomes[] = { heroId, nameTh, status: survived|injured|slain, trophyGearId, trophyGearName }` · ถ้วยรางวัลอ่านจาก `battleTrophies` (ตัวแปรระดับโมดูล ไม่อยู่ใน `G`)
- `highlightTag` เลือกอย่างเดียวตามลำดับ: `ambush` → `wall_pierce` (กำแพง > 0 และค่าเจาะ > 0 · ป้ายดินปืน/อาคมตามแท็กเด่น) → `tactic_win` (ผู้ชนะได้เปรียบแผน: `atkMod ≥ 0.15` หรือรับชนะทาง) → `counter_win` (`|counter| ≥ 0.10`) → `null`
- `dominantTag` = แท็กที่มีทหารลงรบมากที่สุด เสมอกันใช้ `gunpowder > magic > ranged > raider > heavy > infantry` (`dominantTagOf()`)
- `ambushTriggered` = ติดกับดักค่ายซ่อนทัพ หรือแผนรับซุ่มตีสวนชนะทาง · `wallBroken` = ระดับกำแพงลดลงหรือป้อมพังในศึกนี้

**คิวตา AI ไม่ลงเซฟ:** `endSeason()` ตั้ง `G.inEndSeason` และ `G._turnClashes` เป็น property แบบ non-enumerable · `Cmd.attack` ของ AI ที่ตีผู้เล่นเข้าคิว · UI อ่านด้วย `takeTurnClashes()` (อ่านแล้วล้าง) · `saveGame()` กรองคีย์ `_turnClashes / inEndSeason / clash` ซ้ำอีกชั้น

**การเล่น (`js/cutscene.js` + `css/paper.css`):**
- `Cutscene.shouldPlayClash(report, playerId)`: ปิดถ้าคัตซีนหลักปิด อยู่ในบทเรียน โหมด `off` หรือศึกไม่มีผู้เล่น · `major` = Hero ชน Hero / เมืองหลวง-นครหลวง / ติดกับดัก / Hero ตายถาวร · `heroes` = มี Hero ฝั่งใดฝั่งหนึ่ง
- `pickSeasonClashes(list, player, 2)`: คัดตาม Hero ตายถาวร > เมืองหลวง/นครหลวง > Hero ชน Hero > กับดัก แล้วเล่นตามลำดับเวลา
- 4 จังหวะ (`CT` ใน `cutscene.js`): 0–0.45s ประจันหน้า · 0.45–1.05s ป้ายแผน + ตราประทับ · 1.05–1.55s พุ่งชน/สั่น/เอฟเฟกต์ตามแท็ก · 1.55–2.2s ฝั่งแพ้ล้ม + ยอดสูญเสีย · ไคลแมกซ์ +0.8s (ฉีกหุ่น/ชิงชุด · วิญญาณ · ปักธง) · ค้างท้าย 0.45s
- ฉากหลัง: `throne` / `castle` (สูงตาม `wallBefore`, พับล้มถ้า `wallBroken`) / `outpost` / `field` · นักแสดง: หุ่น `HeroArt` (ฝั่งรับ `scale(-1 1)`) หรือ Garrison Standee 3 ตัวถืออาวุธตาม `dominantTag`
- ฉีกกระดาษ = หุ่นเดียวกันวาด 2 ครั้งในกรอบ `<svg overflow="hidden">` ครึ่งซ้าย/ขวา แล้วแยกออก (ไม่ใช้ mask/clipPath)
- เสียงตามจังหวะ (`sc.cues`): `sfxClashWhoosh · sfxClashStamp · sfxImpactMelee/Gunpowder/Magic · sfxPaperTear` · ข้ามฉาก = ล้างตัวจับเวลาเสียงทั้งหมด
- ข้าม: แตะ/คลิก หรือ Esc/Space/Enter · `body.calm`/`prefers-reduced-motion` = การ์ดเฟรมสุดท้ายนิ่ง 1.2s
- UI: ผู้เล่นบุก → `playClash` ทันทีหลังวาดแผนที่ (ม่านบังกันกดซ้ำ) แล้วจึงฉากอื่นและรายงานศึก · จบฤดู → `playClashes` ก่อนเปิดเทิร์นใหม่ · ฉาก `heroFall` ของ Hero ที่ฉีกไปแล้วถูกตัด (`UI.withoutClashFalls`)

---

## 5. จุดที่ผูกตายตัวและข้อจำกัด (Hardcoded Constraints)

### 5.1 เทียบกับโจทย์เดิม (v1.16 บน `main` → v2.0 บน branch นี้)
| ข้อจำกัดใน v1 | สถานะใน v2 |
|---|---|
| ล็อก 5 ตระกูล + id ตายตัวกระจายหลายไฟล์ | ✅ ข้อมูลเผ่าเป็น data-driven (`MAIN_IDS` มาจาก JSON) · ยังเหลือ id ตายตัวบางจุด (ดู 5.2) |
| ทหารเป็นตัวเลขเดียว `region.troops` | ✅ `region.units {type:n}` · `troops` เหลือเป็น getter ที่ไม่ถูกเซฟ |
| ไม่มี Hero / ไม่มีชุด | ✅ `G.heroes` + ชุด 5 ช่อง + หุ่น SVG |
| ความสามารถตระกูลเป็น `ability` เฉพาะ (มรกต/เพลิงสุริยา) | ✅ แทนด้วย `traits` + `doctrines.modifiers` (ระบบ stat/op ทั่วไป) |
| แผนที่ 14 จุดผูกกับกรอบ 920×900 | ⚠️ 21 โหนดแล้ว แต่ยังวาดบนกรอบเดิมผ่าน `LEGACY_MAP` |
| เซฟ v1 | ✅ `saveVersion 2` · เซฟเก่าถูกลบอัตโนมัติพร้อมแจ้งผู้เล่น |

### 5.2 จุดที่ยังผูกตายตัวในโค้ดปัจจุบัน
**ล้างแล้ว (รีแฟกเตอร์ก่อนทำสายขั้น 2):**
- `mod()` รวมค่าจาก `F.doctrines[]` ทุกสาย/ทุกขั้น (op `set` ของขั้นหลังชนะ) · ขั้น > 1 ปลดล็อกผ่าน `nextTierIds` ของสายแม่ · ราคาต่อสาย `unlockCost`
- `combat.vsUndead` เช็ก `traits.raceTags` แทน id
- นิสัย AI รายเผ่าอยู่ใน `aiProfile.tactics` (`seasonAttackMult`, `readRatio`, `noWallStance`, `desperateStance`)
- สีกราฟ (`chartStyle`), ตรา (`emblemKey`), ชื่อผู้สืบทอด (`successorNames`), สีเขตแดน (`territory`), สี/ขอบ/ตราฝ่ายอิสระ อยู่ใน JSON ทั้งหมด
- เทสต์ป้องกัน: `engine.js`/`ai.js` ห้ามเปรียบเทียบกับ id เผ่าตรง ๆ

**ยังเหลือ:**
| จุด | ที่อยู่ | ผลกระทบ |
|---|---|---|
| ไอคอนตราเผ่าเป็น path ใน `ICON_PATHS` | `icons.js` | เผ่าใหม่ต้องวาดไอคอนเพิ่ม (คีย์อ้างจาก `emblemKey`) |
| ฝ่ายอิสระมี 2 id (`neutral_royal`, `neutral_lord`) + alias `"neutral"` | JSON | เพิ่มฝ่ายกลางใหม่ = เพิ่ม entry ใน `neutralFactions` + alias |
| มีนครหลวงเดียว (`THRONE_ID`) | `engine.js` | หลายบัลลังก์ต้องรื้อเงื่อนไขชนะ/วงแหวน/AI coalition |
| ช่องชุด 5 ช่อง · Hero ≤ 2/โหนด · บัฟ ≤ 25% | `gearRules`, `heroRules` | ช่องใหม่ต้องเพิ่มเลเยอร์ใน `heroArt.js` |
| stat ของ Hero อ่านแยกเป็นกรณีใน `heroCombatBonus` | `engine.js` | stat ใหม่ต้องเพิ่มโค้ดอ่าน (ยังไม่มี registry) |
| บทเรียนผูกกับ id โหนด/เผ่ามนุษย์ | `tutorial.js` | เปลี่ยนแผนที่ = ปรับบทเรียน |
| ภูมิประเทศ ทะเล กรอบ (`terrainSVG`, `SEA_PATH`, 920×900) | `ui.js` | ดู 6.5 · ตำแหน่งป้ายชื่อย้ายเป็นข้อมูลแล้ว (`mapNodes[].label`) |

### 5.3 State / Save
- เซฟ = `JSON.stringify(G)` ทั้งก้อน · มี **1 ช่อง** ใน `localStorage['dusk-of-crowns-save']` (ขนาด ~16 KB ตอนเริ่ม → ~57 KB ที่ฤดู 47; log ถูกตัดไว้ที่ 300 รายการ)
- เซฟทุกครั้งที่จบฤดู (ไม่มี autosave ระหว่างฤดู · บทเรียนไม่เซฟทับ) · ถ้าเผ่า/ยูนิต/ชุดเปลี่ยน id ต้องเพิ่ม `saveVersion` แล้วเขียน migrate ใน `migrateSave()`
- **Global state:** `G` เป็น singleton และ `Rng.random` ถูกแทนในบทเรียน/เทสต์ → ยังไม่รองรับหลายเกมพร้อมกันหรือ replay

---

## 6. โครงสร้างแผนที่และระบบกล้อง (Map Geometry, Rendering & Camera)

### 6.1 ข้อมูลเรขาคณิต
- **จุดโหนด:** `mapNodes[].x/y` (พิกัดออกแบบ ~120–860 × 75–610) → `LEGACY_MAP` ย่อลงพิกัดจอ `x = 150 + (x−120)·1.027`, `y = 100 + (y−75)·1.383` บนกรอบ 920×900
- **เส้นทาง:** มาจาก `neighbors` (กราฟไม่มีทิศ ตรวจสมมาตรใน build) → `ROUTES` เป็นเส้นตรง `M a L b` · `DIST` = BFS ทุกคู่ (ใช้กับรัศมีการมองเห็น)
- **เขตแดน:** Power diagram (Voronoi ถ่วงน้ำหนัก: นครหลวงมีน้ำหนัก 5200 จึงกว้างกว่า) ตัดด้วยกรอบ แล้วทำ "ขอบกระดาษฉีก" (`tornPath`: สุ่มจากพิกัดขอบแบบคงที่ ขอบที่ใช้ร่วมกันจึงหยักตรงกัน) → `TERRITORY_PATHS` คำนวณครั้งเดียวตอนโหลด
- **ภูมิประเทศ:** ภูเขา ป่า ไร่ แม่น้ำ คลื่น เข็มทิศ เป็นพิกัดตายตัวใน `terrainSVG()` · ทะเลเป็น `SEA_PATH` · ดินแดนใช้ clip ทะเลแบบ evenodd

### 6.2 การเรนเดอร์ (`MapRenderer`)
ชั้นใน `<svg>`: `map-ground [parchment · terrain · territories · routes]` → `layer-nodes` → `layer-heroes` → `layer-fx (fx-persist, fx-live)` → `layer-season`
- `init()` สร้าง element ครั้งเดียว (เขตแดน 21 path, เส้นทาง, กลุ่มโหนด 21 กลุ่มที่ผูก event ครั้งเดียว)
- `update()` เป็น **diff:** เขตแดนแก้ attribute เมื่อ `owner|fog` เปลี่ยน · เส้นทางแก้ class (เส้นที่ไฮไลต์ย้ายขึ้นบน) · โหนดเปลี่ยน innerHTML เฉพาะเมื่อ markup ของโหนดนั้นต่างจากเดิม · ตัวหมาก Hero สร้าง/ย้าย/ลบตาม id
- **ป้ายชื่อ:** ใต้โหนดเป็นค่าเริ่มต้น · โหนดที่ชนเพื่อนบ้านเลื่อนด้วย `mapNodes[].label` (LM_01, N01, D_SUB, U_CAP) · `tools/test-map.js` ตรวจทุกครั้ง
- **ตัวหมากกระดาษตั้ง:** ปราสาทตามระดับกำแพง (`castleParts(wall)`) · รั้ว+กระโจม (ค่าย) · หอคอย/ท่าเรือ (แลนด์มาร์ก) · ป้ายข้างโหนด (ทหาร, คุณ, แผนรับ, ดวงตาสายลับ, โซ่ขาด, ค่ายพร้อมบุก, วงแหวนช่องเขา)
- **2.5D:** `.map-area { perspective: 1100px }` + `#map { transform: rotateX(16deg) }` · ตัวหมากในกลุ่ม `.popup` ใช้ `translateY(-6px) scaleY(1.04)` (= ภาพฉายของ `rotateX(-16deg)`) และมีเงาค้างบนพื้น · สลับเป็น 2D ได้และจำค่าไว้
  - ⚠️ Chrome คำนวณ CSS 3D transform บน element ลูกใน SVG จากรากของ SVG (ตัวหมากหลุดตำแหน่ง) → **3D จริงทำได้เฉพาะระดับ element HTML**

### 6.3 กล้อง (`MapView` ใน `ui.js`)
- กล้อง = **คำนวณ viewBox ใหม่** จาก `{cx, cy, s}` (จุดกลาง + pixel ต่อหน่วยแผนที่) · ไม่ใช้ CSS transform กับเนื้อแผนที่
- Pointer Events: ลากนิ้วเดียว (เลื่อนเกิน 8px จึงนับเป็นลาก → `MapView.moved` กันการแตะเมืองผิด) · หยิกสองนิ้วซูมรอบจุดกลาง · ล้อเมาส์ ×1.15 · ปุ่ม + − ◎ 2D
- `clamp`: สเกล `[min(fit×0.8, 0.3), max(fit×4, 2.4)]` และห้ามเลื่อนพ้นขอบกระดาษ · `insets()` หักพื้นที่ที่ HUD/แผง/การ์ดบทเรียนบังอยู่ · `focus(rid)` / `focusStart()` / `reset()`
- **Semantic zoom:** คลาส `zoom-far/mid/near` บน `#map` ซ่อน/ขยายป้าย
- **Hitbox:** คลิกได้ทั้งพื้นเขตแดน (`path.territory`) และทั้งกลุ่มโหนด (`g.city` · โฟกัสคีย์บอร์ดได้ Enter/Space) · ตัวหมาก Hero คลิกแล้วเปิดหอบัญชาการ · `rect()` อิงกรอบของ parent ที่ไม่เอียง

### 6.4 Fog of War และอนิเมชันบนแผนที่
- **หมอก:** เขตแดนถูกผสมเทา (`mixHex(…,0.45)`) + **เมฆกระดาษ 2 ชั้น** คลุมตัวหมาก · ป้ายทหารแสดงช่วงกำลัง (เส้นประ) หรือ `?` · Hero ของศัตรูเห็นเฉพาะตอนข่าวชัด
- **อนิเมชัน:** ลูกศรเดินทัพโค้ง (แถบกระดาษ + รอยปรุ) · ดาบปะทะ + โหนดสั่น · ตัวเลขลอย · ควันกบฏ · ตัวหมาก Hero เลื่อนด้วย CSS transition · อนุภาคฤดูกาล (กลีบดอก/ใบไม้/หิมะ) + โทนสีตาม `body[data-season]`

### 6.5 ประเมินการรื้อเป็น 2.5D Pop-up แบบ Intro Game of Thrones

| ใช้ต่อได้ (Reusable) | ปรับ/ขยาย | เขียนใหม่ |
|---|---|---|
| `engine.js` + `ai.js` ทั้งหมด (ไม่ผูกกับภาพ อ่านแค่กราฟ `neighbors`) | `MapView`: เพิ่ม **tween กล้อง** (เคลื่อน `cx,cy,s` + มุมเอียงตามเวลา) สำหรับฉากบินผ่าน | **ภูมิประเทศ/ทะเล/กรอบ** (`terrainSVG`, `SEA_PATH`, กรอบ 920×900, `LEGACY_MAP`) → ควรมาจาก JSON ของแผนที่ใหม่ |
| ชิ้นส่วนกระดาษตั้ง (`castleParts`, ค่าย, หอคอย), เมฆหมอก, `FX`, ป้ายโหนด | `.popup` มีอยู่แล้ว → เพิ่ม **ลำดับ "พับตั้งขึ้น"** ทีละโหนด (`scaleY 0→1` ไล่เวลา) แบบอินโทร GoT | **ฉากอินโทรบินผ่านแผนที่** (ยังไม่มี): สคริปต์เส้นทางกล้อง + อาคารพับตั้ง + ชื่อเมืองขึ้นตามจังหวะ |
| `MapRenderer` diff + ชั้น + hitbox | เขตแดน Voronoi ใช้ต่อได้ถ้ายังเป็นโหนดอิสระ · ถ้าเปลี่ยนเป็นกระเบื้อง/hex ต้องเปลี่ยนตัวสร้าง polygon | การวางป้ายอัตโนมัติ (ตอนนี้กำหนดมือใน `label` + เทสต์ตรวจ) ถ้าแผนที่ใหม่หนาแน่นขึ้น |
| `heroArt.js`, เวทีคัตซีน, ธีมสี/ตัวแปร CSS, เสียง | 2.5D ปัจจุบันเป็น CSS 3D ของทั้งกระดาน → พอสำหรับเอียงคงที่ แต่ **กล้องหมุน/บินเฉียงแบบ GoT ทำใน SVG ล้วนได้จำกัด** | ถ้าต้องการกล้อง 3D จริง (มุมต่ำ หมุนรอบ เงาตามแสง): ย้ายกระดานไป **CSS 3D แบบหลายเลเยอร์ HTML** หรือ **Canvas/WebGL** แล้วซ้อน SVG UI ไว้ด้านบน |

**ข้อแนะนำ:** ทำ "Map Intro" เป็นฉากพิเศษก่อน (ใช้ `MapView` tween + พับ `.popup` ไล่ลำดับ + การ์ดชื่อเผ่า) โดยไม่รื้อแผนที่ที่เล่นได้อยู่ เพราะเกมเพลย์ทั้งหมดอิงกราฟโหนด ไม่ได้อิงเรขาคณิต · ถ้าจะเปลี่ยนรูปแผนที่ ให้ย้าย **กรอบ ภูมิประเทศ ทะเล และพิกัดจอ** เข้า JSON ก่อนเป็นขั้นแรก แล้วจึงตัด `LEGACY_MAP` ทิ้ง

---
## 7. สมดุล 5 เผ่า (จำลอง AI ล้วน 200 เกม/ระดับ · `node tools/simulate.js 200 <ระดับ>`)

| ระดับ | มนุษย์ | ออร์ค | คนตาย | คนแคระ | เอลฟ์ | หมายเหตุ |
|---|---|---|---|---|---|---|
| ปกติ · อันดับ 1 | 33% (เดิม 35%) | 6% (8%) | 10% (19%) | 13% (**1%**) | 39% (39%) | เกมนิ่ง: AI ไม่ยึดเมืองอิสระ จบด้วยคะแนน |
| ปกติ · คะแนนเฉลี่ย / รอด | 775 / 73% | 849 / 98% | 816 / 96% | 866 / 97% | 746 / 72% | เดิม 708 / 850 / 812 / 807 / 816 |
| โหด · อันดับ 1 | 7% (5%) | **52%** (56%) | 24% (25%) | 11% (11%) | 6% (4%) | เปิดแผนยึดเมือง (`aiCampaign`) |
| โหด · คะแนนเฉลี่ย / รอด | 232 / 28% | 1173 / 86% | 977 / 89% | 516 / 60% | 185 / 22% | 60% ของเกมจบแบบเหลือเผ่าเดียว |

*ตัวเลขหลังปรับรอบ pre-merge (ตัด `OUT_04`–`N03` · คนแคระ 0.9 + `D_SUB` เสบียง 35 · ออร์คปล้นทอง +0.25) · ในวงเล็บ = รอบก่อนปรับ*

- **ไม่มีเผ่าไหนโกงในเชิงพลัง** (ระดับปกติ คะแนนเฉลี่ยห่างกันไม่ถึง 20% และรอดเกือบทุกเผ่า) · คนตายถูกคุมด้วยค่าบำรุงทอง ×1.5 แล้ว
- **สัดส่วนอันดับ 1 เอียงเพราะแผนที่** (ทดลองตัดตัวแปร: ทุกเผ่าใช้นิสัย AI และความสามารถเหมือนกัน เหลือแต่ตำแหน่ง → ออร์ค 36% · มนุษย์ 9%)
  - เดิมค่ายสการ์คลิฟ (`OUT_04`) ของออร์คติดเมืองอิสระ 2 เมือง (N03, N04) → ตัด N03 แล้ว · ค่ายดราก้อนพาส (`OUT_01`) ของมนุษย์ยังติดแค่ N01 และมนุษย์ถูกเอลฟ์/คนแคระประกบ
  - ระดับปกติ: มนุษย์/เอลฟ์แย่งค่ายฝั่งตะวันตกกัน ใครรอดได้ที่ 1 · ระดับโหด: ออร์คขยายเร็วที่สุดแล้วกลืนแผนที่
- **AI ที่เพิ่มในรอบนี้:** แผนยึดเมือง (รวมพลข้ามฤดู ล้อมทุบป้อมก่อนตี · เฉพาะระดับโหด) · รุมผู้นำที่ทิ้งห่าง ≥ 2 เมือง (ทุกระดับ)
- **ผลการปรับ:** ระดับปกติแก้ปัญหาคนแคระได้ (1% → 13%, คะแนนสูงสุด 866) · ระดับโหดออร์คลดลงเพียงเล็กน้อย (56% → 52%) เพราะยังเข้าถึง N04 ผ่าน `OUT_04`/`O_SUB` และแผนยึดเมืองทำงานเต็มที่
- **ทางเลือกถัดไป (ถ้าต้องการให้ระดับโหดสมดุลขึ้น):** ปิด `aiCampaign` เฉพาะออร์ค · เพิ่มเส้นทางให้ฝั่งมนุษย์ (`OUT_01`) เข้าถึงเมืองอิสระอีก 1 เมือง · หรือยอมรับเป็นลักษณะของระดับโหด

## 8. คู่มือต่อยอด (Checklists)

### 8.1 เพิ่มเผ่าใหม่
1. JSON `factions[]`: `id, nameTh, bodyType, emblemKey, palette, traits (+raceTags), starterHero, doctrineUnlockCost, doctrines[3], aiProfile (+tactics, doctrineWeights), shortName, color, leaderName, lore, motto, traitSummary, chartStyle, successorNames` (ดูภาคผนวก ก)
2. ยูนิตประจำสาย 3 ชนิดใน `units` · ชุด `gear` (defaultGear + unlockGear) · ความสัมพันธ์ใน `diplomacyBase` · เมืองหลวง/เมืองรองใน `mapNodes` (`isCapital: "<id>"`)
3. ไอคอนตรา: เพิ่ม path ใน `ICON_PATHS` (`icons.js`) ตาม `emblemKey` · โครงร่างใหม่: `heroArt.bodyAnchors` + ใบหน้าใน `bodyLayer()`
4. `node tools/build-data.js` → `node tools/test-rules.js` → `node tools/simulate.js 200 normal` (ดูสมดุลรายเผ่า)

### 8.2 เพิ่มยูนิต / แท็ก
- เพิ่มใน `units` (ระบุ `faction` + `doctrine` ถ้าเป็นยูนิตประจำสาย) · แท็กใหม่ที่ต้องมีผลในการรบ: เพิ่มใน `unitRules.counters` / `tacticSynergy` / `wallPierceByTag`
- แท็กพิเศษในโค้ด: `fearless`/`undead` (ไม่หนีทัพ), `ranged`/`magic`/`armor_pierce` (รับโบนัสสาย), `heavy` (เป้า vsHeavyAndHero)

### 8.3 เพิ่มสายพัฒนาขั้น 2 (โค้ดรองรับแล้ว)
1. เพิ่ม entry ใน `factions[].doctrines` ด้วย `tier: 2`, `modifiers`, (`ritual`), `unlockUnit`, `unlockHero`, `unlockGear`, `unlockCost` (ไม่ใส่ = 25 อิทธิพล)
2. ใส่ id ขั้น 2 ใน `nextTierIds` ของสายขั้น 1 ที่เป็นแม่ · `mod()` จะรวมค่าทุกขั้นเอง (`set` ของขั้นหลังชนะ) · พิธีกรรมใช้ของสายล่าสุด
3. stat ใหม่ที่ยังไม่มีในตารางส่วน 0.3 ของ `RULES.md` ต้องเพิ่มโค้ดอ่าน `mod(id, 'stat')` ณ จุดที่มีผล
4. หอบัญชาการแสดงปุ่ม "ปลดล็อกขั้นนี้" เองเมื่อเข้าเงื่อนไข · AI ยังเลือกเฉพาะขั้น 1 (ต้องเพิ่มใน `aiChooseDoctrine`)

### 8.4 เพิ่มชุด / ภาพชิ้นส่วน
- ใช้ภาพเดิม: เพิ่ม entry ใน `gear` (`slot`, `art`, `bonus`, `craftGold`, `faction`, `doctrine`) — ไม่ต้องแก้โค้ด
- ภาพใหม่: เพิ่มฟังก์ชันใน `HELM/ARMOR/WEAPON/OFFHAND/BACK` (`heroArt.js`) วาดในกรอบท้องถิ่นของช่อง · ใช้คลาสสี `.hp .hs .ht` เพื่อให้ย้อมสีได้ · ตรวจด้วยเทสต์ "ทุกชิ้นวาดเป็น SVG ได้"

### 8.5 แก้แผนที่
- โหนด/เส้นทาง: `mapNodes` (`neighbors` ต้องสมมาตร · มีเทสต์) · ป้ายชนกัน: `label` แล้วรัน `node tools/test-map.js`
- ภูมิประเทศ/ทะเล/กรอบยังอยู่ใน `ui.js` (`terrainSVG`, `SEA_PATH`, `MapView.full`) และพิกัดจอผ่าน `LEGACY_MAP` (`engine.js`)
- บทเรียน (`tutorial.js`) อ้าง id โหนด → ต้องปรับตาม · ผลรบในบทเรียนตรวจด้วย `node tools/test-lessons.js`

### 8.6 ออกเวอร์ชัน
เพิ่มรายการบนสุดของ `CHANGELOG` (`js/version.js`) → `node tools/build-data.js` (สร้าง `version.json` + ติด `?v=` ท้ายไฟล์ใน `index.html`) → ถ้าข้อมูลเปลี่ยน รัน `node tools/build-handoff-appendix.js` ด้วย · ถ้าโครงสร้าง `G` เปลี่ยนแบบเข้ากันไม่ได้: เพิ่ม `meta.saveVersion`

## 9. ที่เก็บข้อมูลในเครื่อง (localStorage)
| key | เนื้อหา |
|---|---|
| `dusk-of-crowns-save` | เซฟเกม (`JSON.stringify(G)`) ช่องเดียว |
| `dusk-seen-version` | เวอร์ชันที่ผู้เล่นเห็นหน้าต่าง "มีอะไรใหม่" แล้ว |
| `dusk-intro-seen` · `dusk-cutscenes` | ดูบทนำแล้ว · เปิด/ปิดคัตซีน |
| `dusk-clash-mode` | คัตซีนปะทะ `major` (ค่าเริ่มต้น) / `heroes` / `off` |
| `dusk-lessons-done` | บทเรียนที่ผ่านแล้ว |
| `dusk-achievements` | ทำเนียบเกียรติยศ |
| `dusk-map-mode` | `25d` / `flat` |
| `dusk-sound` · `dusk-bgm` · `dusk-calm` · `dusk-speed` | เสียง · เพลง · ลดการเคลื่อนไหว · ความเร็วตาบอท |

---
*เครื่องมือ:* `node tools/build-data.js` (สร้าง data.js/version.json + cache-bust) · `node tools/test-rules.js` (89 ข้อ) · `node tools/test-clash.js [โฟลเดอร์ภาพ]` (คัตซีนปะทะในเบราว์เซอร์) · `node tools/simulate.js 200 normal` · `node tools/test-lessons.js` · `node tools/test-map.js` (ป้ายบนแผนที่ไม่ซ้อน) · `node tools/build-handoff-appendix.js` (ภาคผนวกของเอกสารนี้) · เอกสารกติกาเต็ม: `docs/RULES.md` ส่วนที่ 0

---

<!-- APPENDIX:START -->
## ภาคผนวก — ข้อมูลอ้างอิง (สร้างอัตโนมัติจาก JSON)
> สร้างด้วย `node tools/build-handoff-appendix.js` · แก้ข้อมูลที่ `docs/dusk_of_crowns_data.json` แล้วรันใหม่ ห้ามแก้ตารางในส่วนนี้ด้วยมือ

### ก. เผ่า 5 เผ่า (`DATA.factions`)
| id | ชื่อ | โครงร่าง · ตรา | สี primary / secondary / trim | แท็กเผ่า | ลักษณะ (traits ที่ไม่ใช่ค่าเริ่มต้น) |
| --- | --- | --- | --- | --- | --- |
| human | จักรวรรดิวัลโดเรีย | standard · star | #2B5B84 / #A63429 / #D4AF37 | living, human | maxAlliances 3 · decreeCooldown 3 |
| orc | พยุหะไอร์ออนแฟง | bulky · fang | #8C2318 / #262322 / #D9CDB8 | living, greenskin | maxAlliances 2 · decreeCooldown 4 · plunderGoldMultBonus 0.25 · plunderFoodBonus 25 · winAttackBuffNextTurn 0.1 · unrestDecayPerTurn 3 · idleDesertRate 0.05 |
| undead | กองทัพมรณะมอธาริส | gaunt · skull | #4A3259 / #36393F / #9BD4E4 | undead | maxAlliances 1 · decreeCooldown 4 · foodUpkeepMult 0 · immuneToStarvation true · immuneToDesertion true · raiseDeadBaseRate 0.15 · recruitGoldMult 1.25 · goldUpkeepMult 1.5 |
| dwarf | มหาป้อมไอร์ออนโฮลด์ | stout · anvil | #B85A2A / #4A3525 / #E5B84B | living, dwarf | maxAlliances 2 · decreeCooldown 4 · wallUpgradeCostMult 0.75 · gearCraftCostMult 0.7 · magicDamageTakenMult 0.8 · recruitCountMult 0.9 |
| elf | วงศ์พงไพรซิลวาเรีย | sleek · leaf_star | #236B4E / #F2EAD3 / #D9B85C | living, elf | maxAlliances 2 · decreeCooldown 4 · visionTierBonus 1 · scoutDurationBonus 1 · tacticAmbushBonus 0.15 · recruitGoldMult 1.15 · recruitCountMult 0.75 |

**ผู้นำเริ่มต้นและนิสัย AI**
| เผ่า | ผู้นำเริ่มต้น | ทักษะ | aggression / defense / diplomacy / intrigue / betrayal | นิสัยแผนรบพิเศษ (aiProfile.tactics) |
| --- | --- | --- | --- | --- |
| human | ลอร์ดอัลริค แวนซ์ | hero.moraleAnchor +50%, hero.armyAtkMult +8% | 0.55 / 0.6 / 0.75 / 0.35 / 0.1 | readRatio: {"threshold":1.6,"above":{"assault":0.25},"below":{"flank":0.2}} |
| orc | กรอมม์ เขี้ยวเหล็ก | hero.armyAtkMult +10% | 0.9 / 0.25 / 0.25 / 0.2 / 0.25 | — |
| undead | ลอร์ดมาลาคอร์ | undead.raiseRateBonus +10% | 0.65 / 0.7 / 0.15 / 0.45 / 0.3 | seasonAttackMult: {"autumn":{"siege":2.5}} |
| dwarf | กษัตริย์ธอร์กริน | hero.armyDefMult +10% | 0.45 / 0.85 / 0.55 / 0.2 / 0.08 | noWallStance: "ambush" |
| elf | เอลารอน ผู้พิทักษ์ | hero.ambushBonus +10% | 0.5 / 0.55 / 0.6 / 0.65 / 0.18 | desperateStance: {"threatRatio":2,"stance":"scorched","add":0.5} |

### ข. สายพัฒนา 15 สาย (`factions[].doctrines` · ปลดล็อก 25 อิทธิพล 0 AP)
| เผ่า | id · ชื่อ | ค่าปรับ (modifiers) | ยูนิต | Hero ประจำสาย · ทักษะ | พิธีกรรม |
| --- | --- | --- | --- | --- | --- |
| human | human_iron · สายเหล็กกล้า | tactic.assault +10%<br>tactic.hold +15%<br>capture.unrest =25 | human_iron_knight | เซอร์กาเรน เกราะเหล็ก · hero.armyDefMult +12% | — |
| human | human_blackpowder · สายดินปืน | tactic.siege +20%<br>siege.wallBreakChance +35%<br>economy.goldIncomeMult +10% | human_musketeer | นายพลวิกเตอร์ ฟลินท์ · hero.siegeBonus +15% | — |
| human | human_faith_arcana · สายอินควิซิชัน | espionage.defense +20%<br>region.unrestDecay 3<br>combat.vsUndead +15% | human_battle_mage | อินควิซิเตอร์ แคสเซียน · hero.espionageDef +15% | พิธีชำระล้าง (own_region, 20 อิทธิพล, CD 3): regionUnrest -25, regionDefBuff +20%/2ฤดู |
| orc | orc_ironjaw · สายเขี้ยวเหล็ก | tactic.assault +15%<br>siege.wallDamage +20%<br>capture.wallLossChance =+75% | orc_ironjaw_brute | ออร์กรัก สกัลครัชเชอร์ · hero.armyAtkMult +12% | — |
| orc | orc_raiders · สายกองโจร | tactic.flank +20%<br>plunder.goldMult +25%<br>plunder.foodBonus 20 | orc_wolf_raider | วาร์ก เงาหมาป่า · hero.flankBonus +15% | — |
| orc | orc_blood_shaman · สายบลัดชาแมน | combat.magicPenetration +25%<br>capture.unrestBonus 10 | orc_blood_shaman | ซูลกอร์ บลัดชาแมน · hero.magicBonus +15% | คลั่งโลหิต (own_region, 20 อิทธิพล, CD 3): regionAtkBuff +25%/1ฤดู, regionUnrest 15 |
| undead | undead_bone_legion · สายกองพลโครงกระดูก | tactic.hold +15%<br>combat.damageTakenMult -10%<br>undead.raiseRateBonus +10% | undead_bone_guard | ลอร์ดดราเวน · hero.armyDefMult +12% | — |
| undead | undead_necromancy · สายเนโครแมนซี | combat.magicPenetration +25%<br>espionage.chanceBonus +15% | undead_necromancer | เวสเปอร์ เนโครแมนเซอร์ · hero.magicBonus +15% | คำสาปกาฬโรค (enemy_region, 20 อิทธิพล, CD 3): regionFoodLoss 35, regionUnrest 20 |
| undead | undead_wraith · สายเรธ | tactic.flank +15%<br>tactic.ambush +20%<br>movement.terrainPenaltyIgnore =true | undead_wraith_blade | ไนแล็กซ์ เรธ · hero.ambushBonus +15% | — |
| dwarf | dwarf_iron_bastion · สายปราการเหล็ก | tactic.hold +20%<br>wall.defenseBonus +25%<br>combat.defenseDamageTakenMult -15% | dwarf_ironbreaker | โบริน ปราการศิลา · hero.armyDefMult +14% | — |
| dwarf | dwarf_runesmith · สายรูนสมิธ | tactic.siege +20%<br>combat.armorPierceBonus +20%<br>economy.goldIncomeMult +10% | dwarf_thunderer | ดวาลิน ช่างรูน · hero.siegeBonus +15% | รูนพิทักษ์ (own_region, 20 อิทธิพล, CD 3): regionDefBuff +20%/2ฤดู, regionAtkBuff +20%/1ฤดู |
| dwarf | dwarf_slayer · สายสเลเยอร์ | tactic.assault +15%<br>combat.vsHeavyAndHero +20%<br>unit.immuneToDesertion =true | dwarf_slayer | ครากก์ สเลเยอร์ · hero.armyAtkMult +14% | — |
| elf | elf_waywatcher · สายเวย์วอตเชอร์ | tactic.ambush +20%<br>unit.rangedAtkBonus +20%<br>defense.rangedVolley =true | elf_waywatcher | ไลรา เวย์วอตเชอร์ · hero.rangedBonus +15% | — |
| elf | elf_high_arcana · สายไฮอาร์คานา | unit.magicAtkBonus +25%<br>espionage.chanceBonus +15% | elf_arcanist | อาร์คเมจเธเลียน · hero.magicBonus +15% | พายุอาร์เคน (enemy_region, 20 อิทธิพล, CD 3): regionTroopsPercent -15%, regionDefBuff -20%/1ฤดู |
| elf | elf_wardancer · สายวอร์แดนเซอร์ | tactic.flank +20%<br>tactic.assault +15%<br>combat.evasionChance +10% | elf_wardancer | คาเอล วอร์แดนเซอร์ · hero.flankBonus +15% | — |

### ค. ยูนิต 18 ชนิด (`DATA.units`)
| id | ชื่อ | เผ่า · สาย | ต่อครั้ง | ทอง / เสบียง | บำรุง ทอง / เสบียง | atk | def | แท็ก | แนวหน้า |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| vanguard | ทหารราบแนวหน้า | พื้นฐาน (ทุกเผ่า) | 80 | 40 / 15 | 0.05 / 0.1 | 1 | 1.15 | infantry | 1.5 |
| raider | หน่วยจู่โจมเร็ว | พื้นฐาน (ทุกเผ่า) | 60 | 45 / 20 | 0.07 / 0.12 | 1.25 | 0.85 | raider | 1.1 |
| ranged | พลยิงระยะไกล | พื้นฐาน (ทุกเผ่า) | 60 | 45 / 15 | 0.06 / 0.1 | 1.15 | 0.9 | ranged | 0.5 |
| human_iron_knight | อัศวินเหล็กกล้า | human · human_iron | 40 | 70 / 25 | 0.12 / 0.15 | 1.6 | 1.85 | heavy, infantry | 1.2 |
| human_musketeer | พลปืนมัสเก็ต | human · human_blackpowder | 40 | 80 / 15 | 0.15 / 0.1 | 1.85 | 0.8 | gunpowder, armor_pierce | 0.5 |
| human_battle_mage | แบทเทิลเมจ | human · human_faith_arcana | 40 | 75 / 20 | 0.1 / 0.12 | 1.55 | 1.45 | magic, fearless | 0.8 |
| orc_ironjaw_brute | บรู๊ตเขี้ยวเหล็ก | orc · orc_ironjaw | 35 | 75 / 25 | 0.13 / 0.15 | 1.85 | 1.5 | heavy, infantry | 1.3 |
| orc_wolf_raider | วูล์ฟไรเดอร์ | orc · orc_raiders | 45 | 70 / 25 | 0.11 / 0.14 | 1.75 | 1.05 | raider, fast | 1.1 |
| orc_blood_shaman | บลัดชาแมน | orc · orc_blood_shaman | 35 | 75 / 20 | 0.11 / 0.12 | 1.7 | 1.1 | magic, frenzy | 0.6 |
| undead_bone_guard | โบนการ์ด | undead · undead_bone_legion | 40 | 85 / 0 | 0.13 / 0 | 1.45 | 1.9 | undead, heavy, infantry | 1.3 |
| undead_necromancer | เนโครแมนเซอร์ | undead · undead_necromancy | 35 | 90 / 0 | 0.14 / 0 | 1.65 | 1.05 | undead, magic | 0.5 |
| undead_wraith_blade | เรธเบลด | undead · undead_wraith | 40 | 85 / 0 | 0.12 / 0 | 1.7 | 1.15 | undead, spectral, raider | 1 |
| dwarf_ironbreaker | ไอร์ออนเบรกเกอร์ | dwarf · dwarf_iron_bastion | 35 | 75 / 20 | 0.12 / 0.12 | 1.5 | 1.95 | dwarf, heavy, infantry | 1.3 |
| dwarf_thunderer | ธันเดอเรอร์ | dwarf · dwarf_runesmith | 35 | 85 / 15 | 0.14 / 0.1 | 1.85 | 0.95 | dwarf, gunpowder, armor_pierce | 0.5 |
| dwarf_slayer | สเลเยอร์ | dwarf · dwarf_slayer | 35 | 75 / 15 | 0.11 / 0.1 | 1.9 | 1 | dwarf, frenzy, anti_heavy, fearless | 1.2 |
| elf_waywatcher | เวย์วอตเชอร์ | elf · elf_waywatcher | 35 | 80 / 15 | 0.12 / 0.1 | 1.85 | 0.9 | elf, ranged, ambush | 0.5 |
| elf_arcanist | อาร์คานิสต์ | elf · elf_high_arcana | 35 | 85 / 15 | 0.13 / 0.1 | 1.8 | 0.95 | elf, magic | 0.5 |
| elf_wardancer | วอร์แดนเซอร์ | elf · elf_wardancer | 35 | 80 / 15 | 0.12 / 0.1 | 1.85 | 1.05 | elf, flank, fast | 1 |

**ทางแพ้ชนะ:** infantry > raider (+45%) · raider > ranged (+45%) · raider > magic (+45%) · ranged > infantry (+45%) · armor_pierce > heavy (+45%) · magic > heavy (+45%) · clamp [-0.2, 0.25]
**Synergy +15%:** assault → infantry/heavy · hold → infantry/heavy · flank → raider/fast · ambush → raider/fast · siege → ranged/gunpowder/magic · **เจาะกำแพง:** magic 0.5, gunpowder 0.5 · **สุ่ม:** 0.8–1.2 · **กบฏ:** {"vanguard":0.6,"raider":0.25,"ranged":0.15}

### ง. แผนที่ 21 โหนด (`DATA.mapNodes`)
| id | ชื่อ | ชนิด | เจ้าของเริ่ม | x, y | ทอง / เสบียง | กำแพง / สูงสุด | ทหารเริ่ม | เพื่อนบ้าน | พิเศษ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C00 | ดัสก์คราวน์ | city | neutral | 500, 350 | 70 / 50 | 3 / 3 | vanguard 220, ranged 120, human_iron_knight 60 | N01 N02 N03 N04 LM_01 | นครหลวง |
| H_CAP | นครวัลโดเรีย | city | จักรวรรดิวัลโดเรีย | 120, 330 | 45 / 35 | 2 / 3 | vanguard 160, raider 60, ranged 60 | H_SUB N01 OUT_01 | เมืองหลวง human |
| H_SUB | พอร์ตเวสต์ | city | จักรวรรดิวัลโดเรีย | 150, 450 | 35 / 30 | 1 / 3 | vanguard 100, raider 40, ranged 40 | H_CAP OUT_01 LM_02 | — |
| D_CAP | คารัก-ไอร์ออน | city | มหาป้อมไอร์ออนโฮลด์ | 480, 75 | 45 / 30 | 2 / 3 | vanguard 160, raider 40, ranged 60 | D_SUB N02 OUT_02 | เมืองหลวง dwarf |
| D_SUB | เรดฟอร์จ | city | มหาป้อมไอร์ออนโฮลด์ | 330, 110 | 40 / 35 | 1 / 3 | vanguard 100, raider 30, ranged 40 | D_CAP N01 OUT_02 | ป้าย {"anchor":"end","dx":22,"dy":0} |
| U_CAP | มอธาริส | city | กองทัพมรณะมอธาริส | 850, 150 | 50 / 20 | 2 / 3 | vanguard 180, raider 50, ranged 50 | U_SUB N03 OUT_03 | เมืองหลวง undead · ป้าย {"anchor":"middle","dx":22,"dy":-104} |
| U_SUB | แอชเฟล | city | กองทัพมรณะมอธาริส | 730, 110 | 40 / 20 | 1 / 3 | vanguard 110, raider 40, ranged 30 | U_CAP N02 OUT_03 | — |
| O_CAP | กราซ-ดอร์ | city | พยุหะไอร์ออนแฟง | 860, 520 | 45 / 35 | 2 / 3 | vanguard 170, raider 70, ranged 40 | O_SUB N03 OUT_04 | เมืองหลวง orc |
| O_SUB | บลัดร็อก | city | พยุหะไอร์ออนแฟง | 720, 590 | 35 / 30 | 1 / 3 | vanguard 110, raider 40, ranged 30 | O_CAP N04 OUT_04 | — |
| E_CAP | ซิลวาเรีย | city | วงศ์พงไพรซิลวาเรีย | 160, 580 | 45 / 35 | 2 / 3 | vanguard 130, raider 60, ranged 80 | E_SUB LM_02 | เมืองหลวง elf |
| E_SUB | มิสต์วูด | city | วงศ์พงไพรซิลวาเรีย | 300, 610 | 35 / 30 | 1 / 3 | vanguard 90, raider 40, ranged 50 | E_CAP N04 LM_02 | — |
| N01 | เวสต์วอช | city | neutral | 330, 310 | 35 / 30 | 1 / 3 | vanguard 110, raider 40, ranged 50 | C00 H_CAP D_SUB OUT_01 OUT_02 | ป้าย {"anchor":"start","dx":-22,"dy":0} |
| N02 | ฟรอสต์เวล | city | neutral | 530, 200 | 35 / 30 | 1 / 3 | vanguard 110, raider 40, ranged 50 | C00 D_CAP U_SUB OUT_02 OUT_03 LM_01 | — |
| N03 | อีสต์การ์ด | city | neutral | 690, 340 | 35 / 30 | 1 / 3 | vanguard 110, raider 40, ranged 50 | C00 U_CAP O_CAP OUT_03 LM_01 | — |
| N04 | ริเวอร์ฟอล | city | neutral | 480, 510 | 35 / 30 | 1 / 3 | vanguard 110, raider 40, ranged 50 | C00 O_SUB E_SUB OUT_04 LM_02 | — |
| OUT_01 | ค่ายดราก้อนพาส | outpost | neutral | 230, 390 | 0 / 0 | 0 / 1 | ว่าง | H_CAP H_SUB N01 LM_02 | chokepoint · ซุ่ม +0.1 |
| OUT_02 | ค่ายสโตนบริดจ์ | outpost | neutral | 410, 190 | 0 / 0 | 0 / 1 | ว่าง | D_CAP D_SUB N01 N02 | chokepoint · ซุ่ม +0.1 |
| OUT_03 | ค่ายแอชเกต | outpost | neutral | 760, 240 | 0 / 0 | 0 / 1 | ว่าง | U_CAP U_SUB N02 N03 | chokepoint · ซุ่ม +0.1 |
| OUT_04 | ค่ายสการ์คลิฟ | outpost | neutral | 610, 540 | 0 / 0 | 0 / 1 | ว่าง | O_CAP O_SUB N04 | chokepoint · ซุ่ม +0.1 |
| LM_01 | หอคอยสกายอาย | landmark | neutral | 600, 340 | 0 / 0 | 0 / 0 | ว่าง | C00 N02 N03 | visionRadiusBonus 1 · ป้าย {"anchor":"middle","dx":0,"dy":-128} |
| LM_02 | ดัสก์ฮาร์เบอร์ | landmark | neutral | 260, 500 | 15 / 0 | 0 / 0 | ว่าง | H_SUB E_CAP E_SUB N04 OUT_01 | goldIncomeBonus 15 |

**ความสัมพันธ์เริ่มต้น (diplomacyBase):** human–orc -15, human–undead -35 · orc–undead -25 · dwarf–human 0, dwarf–orc -15, dwarf–undead -35, dwarf–elf -15 · elf–human 0, elf–orc -15, elf–undead -35

### จ. ชุดเกราะ 85 ชิ้น (`DATA.gear` · ช่อง: back, armor, helm, weapon, offhand)
| เผ่า | ที่มา | ชิ้น (id · ชื่อ · ช่อง · ภาพ · โบนัส) |
| --- | --- | --- |
| human | ชุดเริ่มต้น (ถ้วยรางวัลเท่านั้น) | helm_steel_circlet · มงกุฎเหล็กกล้า · helm · circlet · hero.armyDefMult +2%<br>armor_royal_tunic · เสื้อคลุมราชวงศ์ · armor · tunic · hero.armyDefMult +2%<br>wpn_longsword · ดาบยาว · weapon · sword · hero.armyAtkMult +2%<br>shield_heater · โล่ฮีตเตอร์ · offhand · heater · hero.armyDefMult +2%<br>banner_standard_cape · ผ้าคลุมธงประจำทัพ · back · cape · hero.armyAtkMult +2% |
| human | human_iron (ตี 60 ทอง) | helm_great · หมวกเกราะเต็มหน้า · helm · greathelm · hero.armyDefMult +3%<br>armor_full_plate · เกราะเหล็กเต็มตัว · armor · plate · hero.armyDefMult +3%<br>shield_kite · โล่ว่าว · offhand · kite · hero.armyDefMult +3%<br>wpn_greatsword · ดาบใหญ่สองมือ · weapon · greatsword · hero.armyAtkMult +3% |
| human | human_blackpowder (ตี 60 ทอง) | helm_plumed_hat · หมวกขนนก · helm · hat · hero.armyDefMult +3%<br>armor_cuirass · เกราะอกเหล็ก · armor · cuirass · hero.armyDefMult +3%<br>wpn_flintlock · ปืนคาบศิลา · weapon · gun · hero.siegeBonus +3%<br>banner_cog · ธงฟันเฟือง · back · cog · hero.siegeBonus +3% |
| human | human_faith_arcana (ตี 60 ทอง) | helm_inquisitor · หมวกผู้พิพากษา · helm · mitre · hero.espionageDef +3%<br>armor_vestment · อาภรณ์นักบวช · armor · robe · hero.armyDefMult +3%<br>wpn_war_staff · คทาศึก · weapon · staff · hero.magicBonus +3%<br>banner_censer · กระถางกำยานศักดิ์สิทธิ์ · back · censer · hero.espionageDef +3% |
| orc | ชุดเริ่มต้น (ถ้วยรางวัลเท่านั้น) | helm_raw_hide · หมวกหนังดิบ · helm · cap_fur · hero.armyDefMult +2%<br>armor_studded_hide · เกราะหนังหมุด · armor · hide · hero.armyDefMult +2%<br>wpn_crude_axe · ขวานหยาบ · weapon · axe · hero.armyAtkMult +2%<br>shield_wood_spike · โล่ไม้หนาม · offhand · spike_round · hero.armyDefMult +2%<br>banner_bone_cape · ผ้าคลุมกระดูก · back · bonecape · hero.armyAtkMult +2% |
| orc | orc_ironjaw (ตี 60 ทอง) | helm_iron_jaw · หมวกขากรรไกรเหล็ก · helm · jawhelm · hero.armyDefMult +3%<br>armor_spiked_pauldron · บ่าเกราะหนาม · armor · pauldron · hero.armyDefMult +3%<br>shield_iron_spike · โล่เหล็กหนาม · offhand · spike_round · hero.armyDefMult +3%<br>wpn_great_cleaver · มีดสับยักษ์ · weapon · cleaver · hero.armyAtkMult +3% |
| orc | orc_raiders (ตี 60 ทอง) | helm_horned_pelt · หนังสัตว์มีเขา · helm · horned · hero.armyDefMult +3%<br>armor_wolf_hide · หนังหมาป่า · armor · hide · hero.armyDefMult +3%<br>wpn_twin_choppas · มีดสับคู่ · weapon · twin · hero.flankBonus +3%<br>banner_wolf_totem · เสาโทเท็มหมาป่า · back · totem · hero.flankBonus +3% |
| orc | orc_blood_shaman (ตี 60 ทอง) | helm_skull_mask · หน้ากากกะโหลก · helm · skullmask · hero.armyDefMult +3%<br>armor_shaman_mantle · ผ้าคลุมชาแมน · armor · mantle · hero.armyDefMult +3%<br>wpn_totem_staff · ไม้เท้าโทเท็ม · weapon · staff · hero.magicBonus +3%<br>banner_spirit_torch · คบไฟวิญญาณ · back · torch · hero.armyAtkMult +3% |
| undead | ชุดเริ่มต้น (ถ้วยรางวัลเท่านั้น) | helm_rusted_crest · หมวกหงอนสนิม · helm · crested · hero.armyDefMult +2%<br>armor_tattered_plate · เกราะเหล็กผุ · armor · plate_torn · hero.armyDefMult +2%<br>wpn_rusted_blade · ดาบสนิม · weapon · sword · hero.armyAtkMult +2%<br>shield_broken_kite · โล่ว่าวแตก · offhand · kite_broken · hero.armyDefMult +2%<br>banner_tattered_cape · ผ้าคลุมขาดวิ่น · back · cape_torn · hero.armyAtkMult +2% |
| undead | undead_bone_legion (ตี 60 ทอง) | helm_bone_crown · มงกุฎกระดูก · helm · crown · hero.armyDefMult +3%<br>armor_rib_plate · เกราะซี่โครง · armor · ribcage · hero.armyDefMult +3%<br>shield_crypt · โล่สุสาน · offhand · tower · hero.armyDefMult +3%<br>wpn_grave_greatsword · ดาบใหญ่หลุมศพ · weapon · greatsword · hero.armyAtkMult +3% |
| undead | undead_necromancy (ตี 60 ทอง) | helm_lich_hood · ฮู้ดลิช · helm · hood · hero.armyDefMult +3%<br>armor_necromancer_robe · เสื้อคลุมจอมเวทปลุกศพ · armor · robe · hero.armyDefMult +3%<br>wpn_soul_staff · ไม้เท้าดวงวิญญาณ · weapon · staff · hero.magicBonus +3%<br>banner_soul_lantern · ตะเกียงวิญญาณ · back · lantern · hero.magicBonus +3% |
| undead | undead_wraith (ตี 60 ทอง) | helm_wraith_mask · หน้ากากภูต · helm · mask · hero.ambushBonus +3%<br>armor_spectral_shroud · ผ้าห่อวิญญาณ · armor · robe · hero.armyDefMult +3%<br>wpn_wraith_scythe · เคียวภูต · weapon · scythe · hero.ambushBonus +3%<br>banner_tattered_wraith · ผ้าภูตขาดวิ่น · back · cape_torn · hero.armyAtkMult +3% |
| dwarf | ชุดเริ่มต้น (ถ้วยรางวัลเท่านั้น) | helm_iron_cap · หมวกเหล็กครอบ · helm · cap_nasal · hero.armyDefMult +2%<br>armor_chain_tunic · เสื้อเกราะโซ่ · armor · chain · hero.armyDefMult +2%<br>wpn_smith_hammer · ค้อนช่างตีเหล็ก · weapon · hammer · hero.armyAtkMult +2%<br>shield_round_iron · โล่กลมเหล็ก · offhand · round · hero.armyDefMult +2%<br>banner_clan_cloak · ผ้าคลุมตระกูล · back · cape · hero.armyAtkMult +2% |
| dwarf | dwarf_iron_bastion (ตี 60 ทอง) | helm_bastion_crown · มงกุฎป้อมปราการ · helm · crown · hero.armyDefMult +3%<br>armor_bastion_plate · เกราะป้อมปราการ · armor · plate · hero.armyDefMult +3%<br>shield_tower_dwarf · โล่หอคอยขุนเขา · offhand · tower · hero.armyDefMult +3%<br>wpn_war_maul · ค้อนศึกใหญ่ · weapon · maul · hero.armyAtkMult +3% |
| dwarf | dwarf_runesmith (ตี 60 ทอง) | helm_engineer_goggles · แว่นช่างกล · helm · goggles · hero.siegeBonus +3%<br>armor_tinker_rig · ชุดช่างกล · armor · harness · hero.armyDefMult +3%<br>wpn_heavy_cannon · ปืนใหญ่มือถือ · weapon · cannon · hero.siegeBonus +3%<br>banner_rune_gear · เฟืองรูน · back · cog · hero.siegeBonus +3% |
| dwarf | dwarf_slayer (ตี 60 ทอง) | helm_slayer_crest · หงอนนักล่า · helm · mohawk · hero.armyDefMult +3%<br>armor_slayer_harness · สายรัดนักล่า · armor · harness · hero.armyDefMult +3%<br>wpn_twin_runeblade · ขวานรูนคู่ · weapon · twin · hero.flankBonus +3%<br>banner_slayer_oath · ธงคำสาบาน · back · banner · hero.armyAtkMult +3% |
| elf | ชุดเริ่มต้น (ถ้วยรางวัลเท่านั้น) | helm_sylvan_hood · ฮู้ดพงไพร · helm · hood_leaf · hero.ambushBonus +2%<br>armor_leaf_cloak · เสื้อคลุมใบไม้ · armor · leaf · hero.armyDefMult +2%<br>wpn_elven_bow · ธนูเอลฟ์ · weapon · bow · hero.rangedBonus +2%<br>shield_sylvan_buckler · โล่เล็กพงไพร · offhand · buckler · hero.armyDefMult +2%<br>banner_leaf_mantle · ผ้าคลุมใบไม้ · back · cape · hero.armyAtkMult +2% |
| elf | elf_waywatcher (ตี 60 ทอง) | helm_waywatcher_hood · ฮู้ดผู้เฝ้าทาง · helm · hood_leaf · hero.ambushBonus +3%<br>armor_ranger_leathers · ชุดหนังพราน · armor · leaf · hero.armyDefMult +3%<br>wpn_star_longbow · ธนูยาวดวงดาว · weapon · bow · hero.rangedBonus +3%<br>banner_star_quiver · ซองธนูดวงดาว · back · quiver · hero.rangedBonus +3% |
| elf | elf_high_arcana (ตี 60 ทอง) | helm_archmage_circlet · รัดเกล้าจอมเวท · helm · circlet · hero.armyDefMult +3%<br>armor_arcane_robes · เสื้อคลุมมหาเวท · armor · robe · hero.armyDefMult +3%<br>wpn_crystal_staff · ไม้เท้าคริสตัล · weapon · staff · hero.magicBonus +3%<br>banner_arcane_sigil · ตรามหาเวท · back · sigil · hero.magicBonus +3% |
| elf | elf_wardancer (ตี 60 ทอง) | helm_dancer_crest · หงอนนักระบำ · helm · crested · hero.armyDefMult +3%<br>armor_wardancer_mail · เกราะนักระบำ · armor · chain · hero.armyDefMult +3%<br>wpn_twin_blades · ดาบคู่ · weapon · twin · hero.flankBonus +3%<br>banner_dance_ribbon · ริบบิ้นระบำ · back · ribbon · hero.armyAtkMult +3% |

**แบบภาพที่ใช้อยู่ (art):** helm: circlet, greathelm, hat, mitre, cap_fur, jawhelm, horned, skullmask, crested, crown, hood, mask, cap_nasal, goggles, mohawk, hood_leaf · armor: tunic, plate, cuirass, robe, hide, pauldron, mantle, plate_torn, ribcage, chain, harness, leaf · weapon: sword, greatsword, gun, staff, axe, cleaver, twin, scythe, hammer, maul, cannon, bow · offhand: heater, kite, spike_round, kite_broken, tower, round, buckler · back: cape, cog, censer, bonecape, totem, torch, cape_torn, lantern, banner, quiver, sigil, ribbon
**โครงร่าง (bodyAnchors):** standard (ผิว #E2B48C, หัว 100,62×1, ลำตัว ×1/1) · bulky (ผิว #7C9A52, หัว 100,72×1.06, ลำตัว ×1.3/0.95) · gaunt (ผิว #D8D2C0, หัว 100,58×0.95, ลำตัว ×0.84/1.05) · stout (ผิว #D9A47E, หัว 100,88×1.06, ลำตัว ×1.2/0.78) · sleek (ผิว #EBCDA8, หัว 100,52×0.95, ลำตัว ×0.88/1.1)

### ฉ. ค่าคงที่ของกติกา
| ระบบ | ค่า |
| --- | --- |
| เวลา | 48 ฤดู (12 ปี) · AP 3/ฤดู · ทรัพยากรเริ่ม {"gold":120,"food":120,"influence":15} |
| ชนะ | บัลลังก์ 6 ฤดูติดกัน · พิชิต 11 เมือง · คะแนน {"perRegion":80,"perTroop":1,"goldRate":0.25,"goldCap":400,"influenceRate":0.5,"influenceCap":200,"throne":200} |
| ฤดูกาล (food/gold/upkeep) | ใบไม้ผลิ 1/1/1 · ร้อน 1.2/1/1 · ใบไม้ร่วง 1.4/1.1/1 · หนาว 0/0.7/1.5 |
| เกณฑ์ / กำแพง / เลี้ยง / ภาษี | เกณฑ์ 1 AP unrest +10 · กำแพง {"1":60,"2":100,"3":150} · งานเลี้ยง 50 ทอง unrest -35 · รีดภาษี = Σ baseGold, unrest +18 ทุกเมือง · ตลาดมืด (หนาว) 60 ทอง → เสบียง 30 |
| ทหารรับจ้าง | 90 ทอง 0 AP · {"vanguard":40,"raider":30,"ranged":30} · 3 ฤดู · ค่าจ้าง 15/ฤดู |
| การทูต | tribute {"ap":1,"goldCost":50,"relationGain":15}<br>proposeAlliance {"ap":1,"influenceCost":20,"minRelation":-20,"rejectRelationPenalty":-10,"rejectCooldownTurns":4}<br>royalMarriage {"ap":1,"influenceCost":40,"minRelation":-50,"relationGain":40,"oncePerPair":true}<br>breakAlliance {"ap":1,"influenceCost":10,"relationPenalty":-25} |
| แผนลับ | burnGranary: 60 ทอง · 55% · จับได้ 50% (-30)<br>sabotageWall: 80 ทอง · 50% · จับได้ 50% (-30)<br>inciteRevolt: 70 ทอง · 60% · จับได้ 50% (-30)<br>spreadRumors: 40 ทอง+10 อิทธิพล · 65% · จับได้ 40% (-20)<br>assassinate: 120 ทอง · 30% · จับได้ 75% (-60) |
| สอดแนม | 30 ทอง · 90% · เห็นชัด 3 ฤดู · ปะทะแล้วเห็นชัด 2 ฤดู · ช่วงทัพ น้อย ≤79 (AI เดา 50), กลาง ≤159 (AI เดา 120), ใหญ่ ≤299 (AI เดา 210), มหึมา ≤9999 (AI เดา 350) |
| แผนรบ (attack) | assault โหมตีแตกหัก: {"atkMult":1.15,"atkLossMult":1.3,"defLossMult":1,"winterExtraLoss":0.15}<br>flank ตีโอบคุมเชิง: {"atkMult":1,"atkLossMult":0.85,"defLossMult":1}<br>siege ล้อมตัดเสบียง: {"atkMult":0.7,"atkLossMult":0.45,"defLossMult":0.45,"noCapture":true,"foodBurn":45,"unrestAdd":15,"fortBreakTurns":1,"raidThreshold":0.65} |
| แผนรับ (defense) | hold ปักหลักหลังกำแพง: {"fortMult":1.5,"defLossMult":0.75,"flatDef":0.1}<br>ambush ซุ่มตีสวนกลับ: {"fortMult":0.7,"defLossMult":1,"flatDef":0.1}<br>scorched ทิ้งเมืองเผาเสบียง: {"retreatRate":0.65,"influenceCost":5,"scorchedTurns":2,"scorchedUpkeepMult":1.5,"counterMult":1} |
| ตารางแพ้ชนะแผน | assault_hold: neutral · assault_ambush: def_win atk -20% · flank_hold: def_win atk -5% · flank_ambush: atk_win atk +25% · siege_hold: atk_win atk +25% · siege_ambush: def_win atk -10% เผาได้ ≤+50% · assault_scorched: def_win กับดัก +50% · flank_scorched: neutral กับดัก +40% · siege_scorched: atk_win กับดัก +30% |
| ความยาก | easy: {"aiIncomeMult":0.85,"aiAggressionMult":0.8,"aiBetrayalMult":0.8} {"aiBlunderChance":0.35,"playerGraceSeasons":4,"allowScorched":false,"aiCampaign":false}<br>normal: {"aiIncomeMult":1,"aiAggressionMult":1,"aiBetrayalMult":1} {"aiBlunderChance":0.1,"playerGraceSeasons":0,"allowScorched":true,"aiCampaign":false}<br>hard: {"aiIncomeMult":1.2,"aiAggressionMult":1.25,"aiBetrayalMult":1.25} {"aiBlunderChance":0,"playerGraceSeasons":0,"allowScorched":true,"counterPlayerMemory":true,"aiCampaign":true} |
| Hero | {"maxPerNode":2,"buffCap":0.25,"desertionReduction":0.5,"injuredSeasons":3,"assassinatedInjuredSeasons":4,"overrunLossThreshold":0.85,"soloMoveAp":1,"successorCost":{"gold":120,"influence":25,"ap":0},"trophyPieces":1,"ironmanAppliesTo":"player","successorSkills":[]} |
| ค่าย Type B | {"campTypes":["outpost","landmark"],"encampAp":1,"freeStrikesPerSeason":1,"chokepointMinTroops":30,"concealStance":"ambush","concealTypes":["outpost"],"ambushTrapLossMult":1.2,"encircledAttrition":0.1} |
| สายเสบียง / ชื่อเสียง | {"enabled":true,"isolatedYieldMult":0.5,"isolatedUnrestPerSeason":-10,"isolatedWinterAttrition":0.15}<br>{"min":-100,"max":100,"honorThreshold":40,"dreadThreshold":-40,"honor":{"diplomacyBonus":0.2,"unrestRecovery":5,"coalitionReduction":0.25},"dread":{"enemyCasualtyBonus":0.15,"goldBonus":0.15,"diplomacyPenalty":-0.3,"rebelRiskBonus":0.1,"rebelRiskUnrest":50},"changes":{"allianceKeptYear":10,"marriage":5,"tributeToAlly":5,"destructivePlot":-5,"assassination":-10,"scorchedEarth":-15,"betrayal":-30}} |
| พระราชโองการ / สภา | {"cooldownSeasons":4,"apCost":1,"list":{"imperialTax":{"name":"ภาษีสงคราม","goldGain":150,"relationAll":-15},"royalLevy":{"name":"ระดมพลหลวง","troopsGain":80,"foodCost":60},"brandTraitor":{"name":"ประกาศิตกบฏ","duration":2,"atkBonusAgainst":0.15,"relationDrop":-20}}}<br>{"recruitApCost":1,"recruitGoldCost":80,"recruitDelaySeasons":1,"roles":{"general":{"name":"แม่ทัพใหญ่","atkBonus":0.1,"tacticBonus":0.05,"vacantPenalty":-0.1},"treasurer":{"name":"ผู้ดูแลพระคลัง","goldBonus":0.15,"recruitDiscount":0.1,"vacantPenalty":-0.15},"spymaster":{"name":"หัวหน้าสายลับ","spyBonus":0.15,"freeScoutsPerYear":1,"vacantSpyVuln":0.15}},"assassinate":{"name":"ลอบสังหารที่ปรึกษา","goldCost":90,"baseChance":0.4,"failDetectChance":0.6,"failRelationPenalty":-40}} |
| แรงต้านผู้ครองบัลลังก์ (AI) | {"threatWeight":50,"infightReduction":0.6,"easyScale":0.5,"supplyCutBonus":20} |

### ช. เหตุการณ์สุ่ม 15 แบบ (`DATA.events` · โอกาส 40%/ฤดู ไม่ซ้ำใน 3 ฤดู)
| id | ชื่อ | เงื่อนไข | ทางเลือก A | ทางเลือก B |
| --- | --- | --- | --- | --- |
| E01 | โรคระบาดที่ชายแดน | {"type":"always","needsRandomPlayerRegion":true} | ปิดเมืองกักกัน: รายได้ทองเมืองนี้เป็น 0 ในฤดูนี้, ความไม่สงบ +10% | ปล่อยผ่านเพื่อรักษาการค้า: เสียทหาร 15% ในเมืองนี้, ความไม่สงบ +15%, ได้ทอง +20 |
| E02 | คาราวานพ่อค้าต่างแดน | {"type":"always"} | เก็บภาษีผ่านทางอย่างเป็นธรรม: ได้ทอง +40, อิทธิพล +5 | ยึดกองคาราวาน: ได้ทอง +95, เสบียง +30, อิทธิพล -15, ทุกเผ่าความสัมพันธ์ -5 |
| E03 | กองโจรภูเขาอาละวาด | {"type":"minRegionTroops","minTroops":50,"needsRandomPlayerRegion":true} | ส่งทหารออกปราบปราม: เสียทหาร -30 นาย, ความไม่สงบ -10%, อิทธิพล +5 | จ่ายค่าคุ้มครองให้สงบ: เสียทอง -35, ความไม่สงบ +8% |
| E04 | อัศวินพเนจรขอสวามิภักดิ์ | {"type":"always","needsRandomPlayerRegion":true} | รับเข้ากองทัพ: จ่ายทอง -45, ได้ทหาร +60 นาย, ความไม่สงบเมืองนี้ +8% | ปฏิเสธและขับไล่: ได้อิทธิพล +5, สุ่ม 1 เผ่าศัตรูได้ทหาร +40 นาย |
| E05 | นักบวชปลุกระดมกลางจัตุรัส | {"type":"always","needsRandomPlayerRegion":true} | จับกุมและประหารเชือดไก่: อิทธิพล -10, ความไม่สงบเมืองนี้ -10%, ความสัมพันธ์จักรวรรดิวัลโดเรีย -15 | บริจาคทองให้โบสถ์ช่วยไกล่เกลี่ย: จ่ายทอง -40, อิทธิพล +8, ความไม่สงบเมืองนี้ -15% |
| E06 | กวีพเนจรแต่งเพลงเสียดสีประมุข | {"type":"always"} | จ้างกวีแต่งเพลงโจมตีศัตรูแทน: จ่ายทอง -30, อิทธิพล +10, คู่แค้นหลักเสียอิทธิพล -8 | สั่งตัดลิ้นและห้ามร้อง: ความไม่สงบทุกเมือง +12%, ลดโอกาสถูกลอบสังหารตานี้ -10% |
| E07 | สายลับแปรพักตร์ | {"type":"always"} | ซื้อข่าวกรอง: จ่ายทอง -45, โอกาสสำเร็จแผนลับครั้งถัดไป +25% | จับสอบสวน (เสี่ยง 50/50): 50% ได้อิทธิพล +10 / 50% ถูกวางเพลิงเสียเสบียง -25 |
| E08 | เพลิงไหม้ยุ้งฉางหลวง | {"type":"notSeason","season":"winter","needsRandomPlayerRegion":true} | เกณฑ์ทหารช่วยดับไฟ: เสียเสบียง -20, เสียทหารเมืองสุ่ม -20 นาย | ปล่อยไหม้แล้วรีดเสบียงชดเชยจากหมู่บ้าน: เสบียงไม่ลด, ความไม่สงบเมืองนี้ +18% |
| E09 | พายุหิมะถล่มเส้นทางลำเลียง | {"type":"season","season":"winter"} | เปิดคลังแจกจ่ายประชาชน: เสียเสบียง -35, ความไม่สงบทุกเมือง -15%, อิทธิพล +8 | เก็บเสบียงไว้ให้กองทัพเท่านั้น: ไม่เสียเสบียง, ความไม่สงบทุกเมือง +22% |
| E10 | คลื่นผู้อพยพหนีหนาว | {"type":"season","season":"winter","needsRandomPlayerRegion":true} | รับเข้าเมืองและเกณฑ์ชายฉกรรจ์: เสียเสบียง -30, ได้ทหาร +50 นาย, รายได้ทองเมืองนี้ +3 ถาวร | ปิดประตูเมือง: อิทธิพล -8, ความไม่สงบเมืองนี้ +5% |
| E11 | พ่อค้าเถื่อนกักตุนธัญพืช | {"type":"season","season":"winter"} | บุกยึดเสบียงแจกจ่ายและเก็บเข้าคลัง: ได้เสบียง +45, ความไม่สงบทุกเมือง -10%, รายได้ทองตานี้ลด 20% | รับสินบนปิดตาข้างหนึ่ง: ได้ทอง +55, ความไม่สงบทุกเมือง +15% |
| E12 | ฝูงหมาป่าเหมันต์บุกคอกปศุสัตว์ | {"type":"season","season":"winter","needsRandomPlayerRegion":true} | ส่งหน่วยลาดตระเวนออกล่า: เสียทหาร -15 นาย, ได้เสบียง +15, ความไม่สงบเมืองนี้ -5% | สั่งชาวบ้านหลบในกำแพงและทิ้งปศุสัตว์: เสียเสบียง -25, ทหารไม่บาดเจ็บ |
| E13 | ข่าวลือเรื่องการทรยศในราชสำนัก | {"type":"hasAlliance","needsRandomAlly":true} | ส่งทูตไปทวงคำสาบาน: จ่ายอิทธิพล -10, ความสัมพันธ์พันธมิตร +15 | แสร้งไม่รู้แต่แอบซ้อนแผน: ความสัมพันธ์ -10, ได้โบนัสป้องกัน +15% หากถูกทรยศภายใน 3 ฤดู |
| E14 | ขุนนางท้องถิ่นขู่ก่อกบฏ | {"type":"minRegionUnrest","minUnrest":50,"needsTargetHighUnrestRegion":true} | ยอมลดภาษีและให้ตำแหน่ง: จ่ายทอง -50, ความไม่สงบเมืองนี้ -30% | ส่งมือสังหารไปเก็บเงียบ ๆ: จ่ายทอง -25, 65% ลดความไม่สงบ -20% / 35% ถูกจับได้ +25% |
| E15 | แผนผังท่อระบายน้ำดัสก์คราวน์ | {"type":"secretTunnelEligible","minYear":3,"oncePerGame":true} | จ่ายเงินซื้อแผนที่ลับ: จ่ายทอง -80, การบุกดัสก์คราวน์ครั้งถัดไปภายใน 4 ฤดูไม่คิดโบนัสกำแพง | จับส่งให้ผู้ครองดัสก์คราวน์เอาหน้า: ได้ความสัมพันธ์กับผู้ครองบัลลังก์ +25 และอิทธิพล +15 (ถ้าเป็นองครักษ์หลวงได้อิทธิพล +12) |
<!-- APPENDIX:END -->
