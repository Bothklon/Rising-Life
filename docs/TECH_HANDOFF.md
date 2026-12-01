# Technical Handoff — ศึกชิงบัลลังก์อัสดง (Dusk of Crowns)

> **สแกนจาก:** branch `ccr-e521a77d-a2x4cb` (อัปเดตหลังรีแฟกเตอร์ก่อนทำสายขั้น 2) · เกมเวอร์ชัน **2.0.0** (`saveVersion: 2`) · 2026-12-01
> **สถานะ:** `main` ยังเป็น v1.16.0 · branch นี้ทำ v2.0 ครบ 4 เฟสแล้ว: 5 เผ่า · ยูนิต 18 ชนิด · Hero ตายถาวร · ชุดซ้อน 5 เลเยอร์ · แผนที่ 2.5D Paper Pop-up · ค่าย Type B
> ⇒ เอกสารนี้คือ **baseline สำหรับวางแผนรอบถัดไป** ส่วนที่ 5 มีตาราง v1 → v2 ไว้เทียบกับโจทย์เดิม
> **ยังไม่มีเลย:** ฉากเปิดแผนที่แบบ Intro Game of Thrones (กล้องบินผ่านแผนที่ อาคารพับตั้งขึ้นทีละจุด) — ดูข้อ 6.5

---

## 1. โครงสร้างโปรเจกต์ (File Tree & Architecture)

**สแต็ก:** HTML + CSS + JavaScript ล้วน ไม่มี framework และไม่มีขั้นตอน build (เปิด `index.html` ผ่าน `file://` ได้) · โหลดเป็นสคริปต์แบบ global ตามลำดับ · state ทั้งเกมอยู่ในอ็อบเจกต์เดียว `G` · โค้ดรวมราว 19k บรรทัด

| ไฟล์ | บรรทัด | หน้าที่ | ชั้น |
|---|---:|---|---|
| `docs/dusk_of_crowns_data.json` | 4.5k | **แหล่งข้อมูลจริง** (เผ่า ยูนิต แผนที่ ชุด เหตุการณ์ ค่าสมดุล) | Data |
| `js/data.js` | 4.5k | สร้างอัตโนมัติจาก JSON ด้วย `node tools/build-data.js` (ห้ามแก้มือ) | Data |
| `js/version.js` | 141 | `CHANGELOG` + เลขเวอร์ชัน | Data |
| `js/engine.js` | 2.4k | **กติกาทั้งหมด**: state `G`, คำสั่ง `Cmd.*`, การรบ, เศรษฐกิจ, หมอก, Hero, ค่าย, เซฟ · **ไม่แตะ DOM** (ทดสอบด้วย Node ได้) | Logic |
| `js/ai.js` | 471 | AI ของเผ่าคอมพิวเตอร์ (เรียกผ่าน `Cmd.*` เหมือนผู้เล่น) | Logic |
| `js/ui.js` | 2.2k | HUD, แผงคำสั่ง/Bottom Sheet, ฟอร์มบุก, modal, `MapView` (กล้อง), ชิ้นส่วน SVG เมือง, `FX` | UI |
| `js/mapRenderer.js` | 219 | แผนที่ SVG แบบ diff + 2.5D + ตัวหมาก Hero + ค่าย | UI/SVG |
| `js/heroArt.js` | 194 | หุ่น Hero แบบ Modular SVG 5 เลเยอร์ | SVG |
| `js/commandHall.js` | 194 | หอบัญชาการ (Hero / คลังสรรพาวุธ / สายพัฒนา) และหน้าต่างเลือกยูนิต | UI |
| `js/cutscene.js` | 416 | คัตซีนโรงละครกระดาษ 8 ฉาก | UI/SVG |
| `js/tutorial.js` | 435 | โรงเรียนนายทัพ 5 บท | UI |
| `js/guide.js` · `chart.js` · `achievements.js` · `updates.js` | ~600 | เป้าหมาย/ป้ายใครเป็นใคร, กราฟคะแนน, ความสำเร็จ, แจ้งอัปเดต | UI |
| `js/audio.js` | 491 | SFX + BGM สังเคราะห์สดด้วย Web Audio (ไม่มีไฟล์เสียง) | UI |
| `js/icons.js` | 75 | ไอคอน path 24×24 + `FACTION_ICON` | SVG |
| `css/style.css` · `theme.css` · `paper.css` · `hero.css` · `map.css` | ~1.4k | โครงหน้าจอ · ธีม/อนิเมชัน · ธีมกระดาษ · หุ่น Hero · 2.5D/ตัวหมาก | UI |
| `tools/test-rules.js` · `simulate.js` · `test-lessons.js` | ~900 | เทสต์กติกา 70 ข้อ · จำลอง AI · เล่นบทเรียนในเบราว์เซอร์ | Tool |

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

**`DATA` (คีย์ระดับบน):** `meta, palette, seasons, difficulties, actionsConfig, factions, neutralFactions, neutralOwnerAlias, units, unitRules, mapNodes, diplomacyBase, heroRules, gear, gearRules, heroArt, typeBRules, events, combatTactics, fogOfWar, advancedSystems`

### 2.1 เผ่า — `DATA.factions[]` (static) + `G.factions[id]` (runtime)
```jsonc
{ "id": "dwarf", "nameTh": "กลุ่มอาณาจักรขุนเขา", "bodyType": "stout", "emblemKey": "anvil",
  "palette": { "primary": "#B85A2A", "secondary": "#4A3525", "trim": "#E5B84B" },
  "traits": { "maxAlliances": 2, "decreeCooldown": 4, "wallUpgradeCostMult": 0.75, "gearCraftCostMult": 0.7,
              "magicDamageTakenMult": 0.8, "recruitGoldMult": 1.0, "recruitCountMult": 0.8, "foodUpkeepMult": 1.0, "unrestDecayPerTurn": 5 },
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
- **Runtime** `G.factions[id]`: `gold, food, influence, alive, capitalId, reputation (−100..100), council{general,treasurer,spymaster}, doctrine, ritualCooldown, armory[gearId], leaderName, leaderDeadTurns, buffs{warcry,…}, attackedThisTurn, decreeCooldown, …`

### 2.2 เมือง/โหนด — `DATA.mapNodes[]` (21 โหนด) + `G.regions[id]`
```jsonc
{ "id": "OUT_01", "type": "outpost",            // city (15) | outpost (4) | landmark (2)
  "nameTh": "ค่ายช่องเขามังกร", "owner": "neutral", "x": 230, "y": 390,
  "neighbors": ["H_CAP","H_SUB","N01","LM_02"], "baseGold": 0, "baseFood": 0, "wall": 0, "maxWall": 1, "maxHeroes": 2,
  "chokepoint": true, "ambushBonus": 0.10, "initialUnits": {} }       // เมือง: isCapital:"dwarf" / isThrone:true · แลนด์มาร์ก: landmarkEffect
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

**สไตล์กระดาษตัด (convention):** ขอบตัดสีครีม (`#F6ECD3` แผนที่ / `#F7F3E8` Hero) · เงาเป็น "ชิ้นกระดาษเงา" โปร่งแสงเยื้องขวาล่าง (ไม่ใช้ filter บนแผนที่เพื่อให้ลื่นบนมือถือ) · Hero ใช้ `feDropShadow`

**สี/ธีมของเผ่า**
- `DATA.factions[].palette {primary, secondary, trim}` คือแหล่งเดียว → `THEME.fill[id] = primary`, `THEME.edge[id] = darken(primary, 42%)` (`ui.js`) · ฝ่ายอิสระกำหนดสีตายตัว
- ใช้ที่: ตราเผ่า (`emblem()`), สีเขตแดน (`TERRITORY_FILL` override บางเผ่า), ปราสาท/ค่าย, กราฟ (`CHART_STYLE` แยกเฉดสว่าง), คัตซีน
- Hero: ใส่ CSS variables `--hero-primary/-secondary/-trim/-skin/-hair` บน `<svg>` · ทุกชิ้นใช้คลาสสี (`.hp .hs .ht .hk .hr .hm .hd …`) ใน `css/hero.css` → **ย้อมสีรายตัวได้โดยไม่ต้องวาดใหม่**

**ระบบ Modular SVG Layer ที่มีแล้ว (ต่อยอดได้ทันที)**
- `DATA.heroArt.bodyAnchors[bodyType] = { skin, head{x,y,s}, torso{x,y,sx,sy}, legs{…}, handR{x,y}, handL{x,y}, back{x,y,s} }` — 5 โครงร่าง (standard/bulky/gaunt/stout/sleek)
- ชิ้นส่วนแต่ละชิ้นวาดในกรอบพิกัดท้องถิ่นของช่องนั้น (ศีรษะ r≈22 · ลำตัวไหล่ y=0 กว้าง ±34 · มือ: ด้ามจับที่ 0,0) แล้ว `transform` ไปวางตาม anchor
- ภาพ = ฟังก์ชันใน `HELM / ARMOR / WEAPON / OFFHAND / BACK` (รวม 59 แบบ) · ชิ้นชุดใน `DATA.gear` ชี้ไปที่ `art`
- **เพิ่มชุดใหม่** = เพิ่ม 1 entry ใน JSON (ถ้าใช้ art เดิม) หรือเพิ่ม 1 ฟังก์ชัน art · **เพิ่มโครงร่างใหม่** = เพิ่ม `bodyAnchors` + ใบหน้าใน `bodyLayer()`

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
| `MapRenderer` diff + ชั้น + hitbox | เขตแดน Voronoi ใช้ต่อได้ถ้ายังเป็นโหนดอิสระ · ถ้าเปลี่ยนเป็นกระเบื้อง/hex ต้องเปลี่ยนตัวสร้าง polygon | การวางป้ายกันซ้อน (ตอนนี้ไม่มี เช่นหอคอยเนตรนภาซ้อนเมืองปราการตะวันออก) |
| `heroArt.js`, เวทีคัตซีน, ธีมสี/ตัวแปร CSS, เสียง | 2.5D ปัจจุบันเป็น CSS 3D ของทั้งกระดาน → พอสำหรับเอียงคงที่ แต่ **กล้องหมุน/บินเฉียงแบบ GoT ทำใน SVG ล้วนได้จำกัด** | ถ้าต้องการกล้อง 3D จริง (มุมต่ำ หมุนรอบ เงาตามแสง): ย้ายกระดานไป **CSS 3D แบบหลายเลเยอร์ HTML** หรือ **Canvas/WebGL** แล้วซ้อน SVG UI ไว้ด้านบน |

**ข้อแนะนำ:** ทำ "Map Intro" เป็นฉากพิเศษก่อน (ใช้ `MapView` tween + พับ `.popup` ไล่ลำดับ + การ์ดชื่อเผ่า) โดยไม่รื้อแผนที่ที่เล่นได้อยู่ เพราะเกมเพลย์ทั้งหมดอิงกราฟโหนด ไม่ได้อิงเรขาคณิต · ถ้าจะเปลี่ยนรูปแผนที่ ให้ย้าย **กรอบ ภูมิประเทศ ทะเล และพิกัดจอ** เข้า JSON ก่อนเป็นขั้นแรก แล้วจึงตัด `LEGACY_MAP` ทิ้ง

---
## 7. สมดุล 5 เผ่า (จำลอง AI ล้วน 200 เกม/ระดับ · `node tools/simulate.js 200 <ระดับ>`)

| ระดับ | มนุษย์ | ออร์ค | คนตาย | คนแคระ | เอลฟ์ | หมายเหตุ |
|---|---|---|---|---|---|---|
| ปกติ · อันดับ 1 | 35% | 8% | 19% | **1%** | 39% | เกมนิ่ง: AI ไม่ยึดเมืองอิสระ จบด้วยคะแนน |
| ปกติ · คะแนนเฉลี่ย / รอด | 708 / 70% | 850 / 99% | 812 / 97% | 807 / 98% | 816 / 80% | พลังแต่ละเผ่าใกล้กัน |
| โหด · อันดับ 1 | 5% | **56%** | 25% | 11% | 4% | เปิดแผนยึดเมือง (`aiCampaign`) |

- **ไม่มีเผ่าไหนโกงในเชิงพลัง** (ระดับปกติ คะแนนเฉลี่ยห่างกันไม่ถึง 20% และรอดเกือบทุกเผ่า) · คนตายถูกคุมด้วยค่าบำรุงทอง ×1.5 แล้ว
- **สัดส่วนอันดับ 1 เอียงเพราะแผนที่** (ทดลองตัดตัวแปร: ทุกเผ่าใช้นิสัย AI และความสามารถเหมือนกัน เหลือแต่ตำแหน่ง → ออร์ค 36% · มนุษย์ 9%)
  - ค่ายด่านหินผา (`OUT_04`) ของออร์คติดเมืองอิสระ 2 เมือง (N03, N04) · ค่ายช่องเขามังกร (`OUT_01`) ของมนุษย์ติดแค่ N01 และมนุษย์ถูกเอลฟ์/คนแคระประกบ
  - ระดับปกติ: มนุษย์/เอลฟ์แย่งค่ายฝั่งตะวันตกกัน ใครรอดได้ที่ 1 · ระดับโหด: ออร์คขยายเร็วที่สุดแล้วกลืนแผนที่
- **AI ที่เพิ่มในรอบนี้:** แผนยึดเมือง (รวมพลข้ามฤดู ล้อมทุบป้อมก่อนตี · เฉพาะระดับโหด) · รุมผู้นำที่ทิ้งห่าง ≥ 2 เมือง (ทุกระดับ)
- **ข้อเสนอให้ Designer ตัดสิน** (แตะตัวเลข/แผนที่ในสเปก):
  1. ปรับเส้นทาง `OUT_04` ให้ติดเมืองอิสระเพียง 1 เมือง หรือเพิ่มเส้นทางให้ `OUT_01`/ฝั่งมนุษย์เข้าถึงเมืองอิสระอีก 1 เมือง
  2. คนแคระ: `recruitCountMult 0.8` + เสบียงฐานต่ำ (55) ทำให้โตช้า → พิจารณา 0.9 หรือเพิ่ม `baseFood` เหมืองศิลาแดง
  3. ออร์ค (ระดับโหด): ลดโบนัสปล้นทอง +0.5 → +0.25 ลดอันดับ 1 จาก ~50% → ~40% (ทดลองแล้ว)

---
*เครื่องมือ:* `node tools/build-data.js` (สร้าง data.js/version.json + cache-bust) · `node tools/test-rules.js` (77 ข้อ) · `node tools/simulate.js 200 normal` · `node tools/test-lessons.js` · `node tools/test-map.js` (ป้ายบนแผนที่ไม่ซ้อน) · เอกสารกติกาเต็ม: `docs/RULES.md` ส่วนที่ 0
