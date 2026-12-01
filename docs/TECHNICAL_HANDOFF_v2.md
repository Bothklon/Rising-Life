# Technical Handoff — ศึกชิงบัลลังก์อัสดง (Dusk of Crowns) v1.16.0 → v2.0

> เอกสารสรุปโค้ดปัจจุบันเพื่อใช้วางแผนปรับใหญ่ v2.0 (เผ่าพันธุ์ · ยูนิต · Hero · ชุดแต่งตัวซ้อนเลเยอร์ · แผนที่ 2.5D Paper Pop-up)
> สแกนจาก branch `main` @ `541921e` (v1.16.0, 2026-11-30) · อ้างอิงบรรทัดเป็น `ไฟล์:บรรทัด`

---

## 1. โครงสร้างโปรเจกต์ (File Tree & Architecture)

**สถาปัตยกรรมรวม:** Vanilla JS ล้วน ไม่มี framework / bundler / module — ทุกไฟล์โหลดด้วย `<script>` ตามลำดับใน `index.html` และแชร์ตัวแปร global (`DATA`, `G`, `R()`, `F()`, `Cmd`, `UI` ฯลฯ) → **ลำดับโหลดสำคัญ** · เปิดผ่าน `file://` ได้ (ไม่มี fetch) · เสียงสังเคราะห์สดด้วย Web Audio ไม่มีไฟล์ภาพ/เสียงภายนอก

```
index.html                 โครง DOM: #start, #game (svg#map + HUD + sheet), #modal, #toast  ·  ลำดับโหลดสคริปต์
version.json               (สร้างอัตโนมัติ) ใช้เช็กอัปเดตตอนเปิดหน้าเว็บค้าง

docs/dusk_of_crowns_data.json  [DATA]  ★ แหล่งข้อมูลเกมเดียว: meta, ฤดู, ความยาก, ค่าคำสั่ง, ตระกูล, เมือง, อีเวนต์, แผนรบ, หมอก, ระบบขั้นสูง
js/data.js                 [DATA]  (สร้างอัตโนมัติจาก JSON ด้วย tools/build-data.js) → const DATA = {...}
js/version.js              [DATA]  GAME_VERSION + CHANGELOG
js/icons.js                [UI/SVG] ICON_PATHS (path 24×24 ชิ้นเดียว), FACTION_ICON, icon()

js/engine.js   (1,477 บรรทัด) [LOGIC] ★ สถานะเกม G, เศรษฐกิจ, การรบ, หมอก, แผนลับ, การทูต, เฟสเทิร์น, เงื่อนไขชนะ, เซฟ/โหลด
js/ai.js         (337)        [LOGIC] AI ตระกูลบอท (เรียกผ่าน Cmd เดียวกับผู้เล่น · มองผ่านหมอกเหมือนผู้เล่น)
js/achievements.js (126)      [LOGIC+UI] ความสำเร็จ (localStorage แยก)

js/ui.js       (2,174 บรรทัด) [UI/SVG] ★ ธีมสี, MapView (pan/zoom), สร้าง SVG แผนที่/เมือง/เขตแดน/FX, HUD, แผงคำสั่ง, Modal ทุกหน้าต่าง
js/cutscene.js   (378)        [UI/SVG] คัตซีนโรงละครกระดาษ 7 ฉาก (SVG + CSS keyframes) + คิว
js/chart.js      (112)        [UI/SVG] กราฟอำนาจ (SVG)
js/guide.js      (256)        [UI]     ป้าย legend, ความคืบหน้าเงื่อนไขชนะ, หน้าจอสรุป
js/tutorial.js   (565)        [UI+LOGIC] บทเรียน (ตั้งสถานะเมืองเฉพาะกิจ + สคริปต์ศัตรูบุก)
js/audio.js      (458)        [UI]     SFX + BGM สังเคราะห์ (Web Audio)
js/updates.js    (104)        [UI]     หน้าต่าง "มีอะไรใหม่"

css/style.css  (536)   เลย์เอาต์ HUD/แผงคำสั่ง/Modal/responsive
css/theme.css  (305)   ตัวแปรสีตระกูล/ฤดู, semantic zoom, แอนิเมชันแผนที่ + คัตซีน
css/paper.css  (393)   สไตล์กระดาษตัด (ปุ่ม, การ์ด, ขอบ)

tools/build-data.js    JSON → js/data.js, version.json, ติด ?v= ให้ไฟล์ใน index.html
tools/simulate.js      จำลองเกม AI ล้วนหลายร้อยเกม (รัน data+engine+ai ใน node:vm) เพื่อตรวจสมดุล
tools/test-rules.js    ชุดทดสอบกติกา (~79 กรณี) แบบ headless
docs/RULES.md          กติกาฉบับเต็ม (69 KB) · docs/TEST_REPORT.md ผลทดสอบ
```

**การไหลของข้อมูล:** `JSON → DATA (คงที่)` + `G (สถานะเกมเปลี่ยนได้)` → `Cmd.*` (ทั้งผู้เล่นและ AI) → `UI.render()` วาดใหม่ทั้งจอจาก `G`
**จุดแข็งที่ควรรักษา:** `engine.js + ai.js` ไม่แตะ DOM เลย (รันใน node ได้) → แยกชั้น Logic/View ได้สะอาดอยู่แล้ว

---

## 2. โครงสร้างข้อมูลปัจจุบัน (Current Data Schema)

มี 2 ชั้น: **Static** (`DATA` จาก JSON, อ่านอย่างเดียว) และ **Runtime** (`G`, สร้างใน `newGame()` `engine.js:172`)

### 2.1 ตระกูล (Factions)
```jsonc
// Static: DATA.factions[] (5 ตระกูล) — ตัวอย่างย่อ
{
  "id": "asawar", "nameTh": "ตระกูลอัศวาร", "shortName": "อัศวาร", "emblemKey": "hawk",
  "leaderName": "ลอร์ดเวหา อัศวาร", "color": "#B83B2A", "isPlayable": true,
  "bonuses": {                      // ★ โบนัสทั้งหมดเป็นตัวคูณ/flag แบบแบน ใช้ตรงในสูตร
    "attackMultBonus": 0.15, "defenseMultBonus": 0, "wallCostMult": 1, "goldIncomeMult": 1,
    "recruitGoldMult": 1, "plunderGoldMult": 1.5, "plunderBonusFood": 0, "freeSeaCrossing": false,
    "espionageChanceBonus": 0, "espionageCostMult": 1, "scoutExtraTurns": 0
  },
  "ability": null,                  // มีเฉพาะ morakot {id:"mercenaries",...} และ ploengsuriya {id:"flaglessRevolt",...}
  "ai": { "aggression": 0.85, "defense": 0.3, "diplomacy": 0.4, "intrigue": 0.15, "betrayal": 0.15,
          "tactics": { "attack": {"assault":0.35,"flank":0.5,"siege":0.15}, "defense": {"hold":0.5,"ambush":0.4,"scorched":0.1} } }
}
// ฝ่ายอิสระแยกไว้: DATA.neutralFactions = { neutral_royal: {nameTh, color}, neutral_lord: {...} }
// ความสัมพันธ์เริ่มต้น: DATA.initialRelations = [{ a, b, value, reason }]
```
```jsonc
// Runtime: G.factions[id]
{
  "id": "asawar", "isPlayer": true, "alive": true, "eliminated": false,
  "gold": 120, "food": 120, "influence": 15,              // ทรัพยากรเป็นของ "ตระกูล" (คลังรวม ไม่แยกเมือง)
  "leaderName": "ลอร์ดเวหา อัศวาร", "leaderDeadTurns": 0, "leadersLost": 0,   // ★ ผู้นำ = แค่ string + ตัวนับ
  "capitalId": "R02", "reputation": 0,                     // -100..100 (honor ≥ 40, dread ≤ -40)
  "council": { "general": {"status":"active","readyTurn":0}, "treasurer": {...}, "spymaster": {...} }, // ที่ปรึกษา = flag ไม่ใช่ตัวละคร
  "buffs": { "assassinResist":0, "nextEspionageBonus":0, "betrayalPrep":0, "secretTunnel":0, ... },
  "decreeCooldown": 0, "brandedTurns": 0, "offerCooldown": 0,
  "taxLevyUsed": false, "blackMarketUsed": false, "espionageTargetsUsed": [], "mercsHiredTurn": 0
}
```

### 2.2 เมือง (Regions / Nodes) — 14 เมือง
```jsonc
// Static: DATA.regions[]
{ "id": "R01", "name": "นครบัลลังก์", "initialOwner": "neutral_royal",
  "isThrone": true, "isCapital": true, "baseGold": 55, "baseFood": 50,
  "initialTroops": 380, "wallLevel": 2,
  "x": 500, "y": 500,                                  // ★ พิกัดบนผืน SVG 920×900 (ใช้ทั้งวาดและสร้าง Voronoi)
  "neighbors": ["R03","R05","R07","R09","R11"],        // ★ กราฟถนน (adjacency list, สองทาง)
  "seaNeighbors": [] }                                 // เส้นทะเล (ตอนนี้มีคู่เดียว R06↔R10)
```
```jsonc
// Runtime: G.regions[id]
{ "id": "R01", "owner": "neutral_royal",
  "troops": 380,                         // ★ กำลังพล = ตัวเลขเดียวต่อเมือง
  "mercs": 0, "mercTurns": 0,            // ทหารรับจ้าง (เป็น "ส่วนหนึ่ง" ของ troops เพื่อถอนออกตอนหมดสัญญา)
  "wall": 2, "unrest": 0, "baseGold": 55, "isolated": false,
  "defenseStance": "hold",               // แผนรับประจำเมือง: hold | ambush | scorched
  "scorchedTurns": 0, "fortBrokenTurns": 0, "cannotHoldTurns": 0, "wallSabotagedTurns": 0,
  "capturedThisTurn": false, "goldBlockedThisTurn": false }
```

### 2.3 ทรัพยากร / เทิร์น / ฤดูกาล
```jsonc
DATA.meta = { "maxYears": 12, "maxTurns": 48, "apPerTurn": 3, "throneWinSeasons": 4,
  "startingResources": {"gold":120,"food":120,"influence":15}, "seaCrossingCost": 20,
  "neutralRegenPerTurn": 15, "eventChance": 0.4, "saveVersion": 1,
  "scoring": {"perRegion":80,"perTroop":1,"goldRate":0.25,"goldCap":400,"influenceRate":0.5,"influenceCap":200,"throne":200} }
DATA.seasons = [ {"id":"spring","foodMult":1,"goldMult":1,"foodUpkeepMult":1},
                 {"id":"summer","foodMult":1.2,...}, {"id":"autumn","foodMult":1.4,"goldMult":1.1},
                 {"id":"winter","foodMult":0,"goldMult":0.7,"foodUpkeepMult":1.5} ]
// 1 เทิร์น = 1 ฤดู  ·  season = seasons[(turn-1) % 4]  ·  year = floor((turn-1)/4)+1   (engine.js:219)
```
```jsonc
// Runtime: G (ส่วนระดับเกม)
{ "saveVersion": 1, "turn": 1, "difficulty": "normal", "player": "asawar",
  "ap": 3,                                   // ★ AP มีตัวเดียวของผู้เล่น (AI นับในลูปของตัวเอง)
  "relations": {"asawar|silathan": -35},     // คีย์ = pairKey เรียงตัวอักษร
  "alliances": {"a|b": true}, "allianceSince": {}, "marriages": {},
  "throneHolder": null, "throneHoldSeasons": 0,
  "intel": { "<viewerId>": { "<regionId>": turnsLeft } },   // หมอกแยกของใครของมัน
  "pendingOffers": [], "currentEvent": null, "recentEvents": [], "usedOnceEvents": [],
  "log": [], "seasonLog": [], "chronicle": [], "powerHistory": [], "stats": {...}, "tacticStats": {...},
  "over": false, "result": null }
```

### 2.4 กำลังพล / ทหารในปัจจุบัน
- **ไม่มี entity "กองทัพ"** — ทหารมีอยู่แค่ `G.regions[id].troops` (int) ทหารทุกนายเหมือนกันหมด ไม่มีประเภท ไม่มีค่าพลังรายตัว ไม่มี Hero/General ที่เดินได้
- "พลังรบ" = `จำนวน × ตัวคูณ` (ตระกูล + แผนรบ + กำแพง + ที่ปรึกษา + สถานะ)
- ทหารเคลื่อนเฉพาะตอนสั่ง `move`/`attack` แบบ **ทันที** (ไม่มีทัพระหว่างทาง ไม่มีเทิร์นเดินทาง)
- อีเวนต์ (15 รายการ) ใช้ effect แบบ data-driven: `{ type: "regionTroopsPercent" | "blockRegionGold" | "regionUnrest" | ..., target, amount }` → `applyEffect()` `engine.js:1168` (เป็นแพตเทิร์นที่ขยายต่อได้ดี)

---

## 3. ลอจิกการรบและการเล่นหลัก (Core Loop & Combat Formulas)

### 3.1 วงจรเทิร์น (1 เทิร์น = 1 ฤดู)
1. **เริ่มฤดู** `phaseStartSeason()` — AP=3, ลดตัวนับทุกอย่าง (buff, cooldown, ป้อมพัง, สายลับ, สัญญาทหารรับจ้าง), เช็กสายเสบียง, สุ่มอีเวนต์ 40%
2. **ผู้เล่นสั่งการ** — ใช้ AP (ส่วนใหญ่ 1 AP/คำสั่ง) ผลออกทันทีทุกคำสั่ง
3. **กด "จบฤดู"** `endSeason()` `engine.js:1439` → AI แต่ละตระกูล (สุ่มลำดับ) เล่น 3 AP → `phaseEconomy` → `phaseUnrest` (กบฏ + ความสัมพันธ์ไหลกลับหา 0 ทีละ 2) → `phaseThroneAndAdvance` (นับบัลลังก์ + เช็กจบเกม + turn++) → `phaseStartSeason` → `saveGame()`

### 3.2 เศรษฐกิจ `incomeOf()` `engine.js:273`
- ทองต่อเมือง = `baseGold × season.goldMult × (1 − unrest×0.005) × faction.goldIncomeMult × (isolated ? 0.5 : 1)` (เมืองถูกเผา = 0)
- เสบียงต่อเมือง = `baseFood × season.foodMult × (1 − unrest×0.005) × isolatedMult`
- ทองรวม × (Treasurer ? 1.15 : 0.85) × (1 − goldIncomePenalty) + 5×จำนวนพันธมิตร; AI × `aiIncomeMult` ตามความยาก
- ค่าบำรุง: ทอง = `troops × 0.05` + ค่าทหารรับจ้าง · เสบียง = `troops × 0.10 × season.foodUpkeepMult` (หน้าหนาว ×1.5, เมืองถูกเผากินเพิ่ม ×1.5)
- อิทธิพล = `floor(2 + 0.5 × จำนวนเมือง + (ถือบัลลังก์ ? 5 : 0))`
- อดอยาก (food<0) → หนีทัพ 15% ทุกเมือง · ล้มละลาย (gold<0) → หนีทัพ 10% · เมืองถูกตัดขาดช่วงหน้าหนาว → ทหารตาย 15%

### 3.3 การเกณฑ์พล `Cmd.recruit` `engine.js:700`
- 1 AP · ทอง `40 × recruitGoldMult × (Treasurer ? 0.9 : 1)` · เสบียง 15 → **+80 ทหาร** · unrest +10
- เกณฑ์ไม่ได้ถ้าเมืองถูกตัดขาดจากเมืองหลวง
- ทางเลือกอื่น: ทหารรับจ้าง (มรกต, 0 AP, 70 ทอง → +100 นาน 3 ฤดู) · โองการระดมพล (+80 ทหาร, −60 เสบียง)

### 3.4 การเดินทัพ `moveTargets/attackTargets` `engine.js:318–348`
- **ย้ายทัพ:** 1 AP ไปเมืองตัวเองที่ติดกัน (ถนน/ทะเล) ทันที · ต้องเหลือ ≥1 · ข้ามทะเล 20 ทอง (วารีทมิฬฟรี) · เมืองที่เพิ่งยึดได้ในฤดูนี้สั่งออกไม่ได้
- **บุก:** เป้าหมาย = เพื่อนบ้านทางบก + ทะเล + เมืองที่ห่าง 1 hop โดย "เดินผ่านดินแดนพันธมิตร"
- **สายเสบียง:** BFS จากเมืองหลวงผ่านเมืองตัวเอง/พันธมิตร — เมืองที่ไปไม่ถึง = `isolated` (รายได้ครึ่ง, เกณฑ์ไม่ได้) `engine.js:52`

### 3.5 สูตรการรบ `resolveAttack()` `engine.js:470`
แผนบุก 3 × แผนรับ 3 (ค่าอยู่ใน `DATA.combatTactics`) — แผนรับตั้งค้างไว้ที่เมืองล่วงหน้า (ฟรี)

```
attackMult  = 1 + faction.attackMultBonus + (ทรยศ? 0.2) − (ผู้นำตาย? 0.1)
              + (General? +0.10 : ว่าง −0.10) + (เป้าหมายถูกตราหน้ากบฏ? +0.15)
tacticAtk   = attackMult × (tactic.atkMult + General 0.05 [assault/flank]) × (1 + matchup.atkMod)
defenseMult = 1.1 + 0.3 × effWall × stance.fortMult + (บัลลังก์? 0.15) + stance.flatDef
              + faction.defenseMultBonus − (ผู้นำตาย? 0.1) + (เตรียมรับการทรยศ? 0.15)
              effWall = 0 ถ้าป้อมพัง/อุโมงค์ลับ, −1 ถ้าถูกบ่อนทำลาย

atkPower = ทหารที่ส่ง × tacticAtk   × rand(0.75, 1.25)
defPower = ทหารในเมือง × defenseMult × rand(0.75, 1.25)
```
| ผล | สูตรความสูญเสีย |
|---|---|
| **ชนะ** (atk ≥ def) | ผู้บุกเสีย `sent × clamp(def/atk × 0.65, .05, .70) × lossAtk` · ยึดเมือง, ทหารที่เหลือเข้าเมือง, unrest=40, กำแพง −1 (50%), ปล้นทอง `baseGold × plunderGoldMult` |
| **แพ้** | ฝ่ายรับเสีย `def × clamp(atk/def × 0.65, .05, .75) × lossDef` · ผู้บุกรอดกลับ `sent × rand(.10,.30) × clamp(2 − lossAtk, .2, 1.5)` |

- `lossAtk = tactic.atkLossMult × (1 + matchup.atkLossMod) × (assault หน้าหนาว ? 1.15 : 1)` · `lossDef = tactic.defLossMult × stance.defLossMult × (1 + matchup.defLossMod)` · ทรราช (dread) ทำให้อีกฝ่ายเสีย +15%
- ค่าแผน: assault ×1.15 พลัง/×1.3 เสีย · flank ×1.0/×0.85 · siege ×0.7/×0.45 · hold ป้อม ×1.5 · ambush ป้อม ×0.7
- ตารางแพ้ทาง (`matchups`): flank ชนะ ambush · siege ชนะ hold · assault แพ้ ambush · flank แพ้ hold · siege แพ้ ambush
- **Siege** ไม่ยึดเมือง: ถ้า `atkPower ≥ defPower × 0.65` และผ่านโอกาส `raidCap` (เจอ ambush = 50%) → เผาเสบียง 45, unrest +15, ป้อมพัง 1 ฤดู
- **Scorched** (ทิ้งเมือง): ฝ่ายรับถอย 65% ไปเมืองติดกันที่ทหารมากสุด, ผู้บุกโดนกับดัก 30–50% แล้วโดนตีกลับทันที
- Preview ให้ผู้เล่นดู: `ratio = atk/def` → ≥1.35 ได้เปรียบมาก · ≥1.05 เล็กน้อย · ≥0.8 สูสี · ต่ำกว่านั้นเสียเปรียบ

### 3.6 Fog of War (3 ระดับต่อผู้มอง) `getVisibleRegionInfo()` `engine.js:143`
| ระดับ | เงื่อนไข | เห็นอะไร |
|---|---|---|
| 2 ข่าวชัด | เมืองตัวเอง/พันธมิตร/มีสายลับส่อง (`G.intel`) | ทหารจริง, กำแพง, แผนรับ, unrest |
| 1 ข่าวชายแดน | ติดเมืองเรา หรือติดเมืองที่สอดแนมอยู่ | ช่วงทหาร (น้อย<80 · กลาง<160 · ใหญ่<300 · มหึมา) + กำแพง |
| 0 หมอกทึบ | นอกเหนือจากนั้น | `?` (AI เดา 100) |
- สอดแนม: 1 AP, 30 ทอง, สำเร็จ 90%, ส่อง 3 ฤดู · หลังปะทะเห็นชัด 2 ฤดูทั้งสองฝ่าย
- **กฎสำคัญ:** UI และ AI ต้องอ่านข้อมูลเมืองคนอื่นผ่าน `getVisibleRegionInfo()` เท่านั้น (AI ไม่โกง)

### 3.7 แผนลับ (Espionage) `Cmd.espionage` `engine.js:980`
```
โอกาสสำเร็จ = baseChance + faction.espionageChanceBonus + buff.nextEspionageBonus
             + (Spymaster? 0.15) + (เป้าหมายไม่มี Spymaster? 0.15) − (เป้าหมายมีกันลอบสังหาร)
             → clamp(0.05, 0.95)   ·   1 แผน/ตระกูลเป้าหมาย/ฤดู
```
| แผน | ทอง | โอกาส | ผล |
|---|---|---|---|
| เผายุ้งฉาง | 60 | 55% | เสบียงเป้าหมาย −50% |
| บ่อนทำลายกำแพง | 80 | 50% | กำแพง −1 ชั่วคราว, ปักหลักไม่ได้ |
| ปลุกปั่นกบฏ | 70 | 60% | unrest +25 (เพลิงสุริยา: ทหารแปรพักตร์ 15%) |
| ปล่อยข่าวลือ | 40 + 10 อิทธิพล | 65% | ความสัมพันธ์ 2 ตระกูล −30 |
| ลอบสังหารประมุข | 120 | 30% | ผู้นำตาย 3 ฤดู (−10% รุก/รับ), unrest +25 ทุกเมือง |
| ลอบสังหารที่ปรึกษา | 90 | 40% | ตำแหน่งว่าง |
ล้มเหลว → มีโอกาสถูกจับได้ (40–75%) → ความสัมพันธ์ −20 ถึง −60 · แผนสายทำลาย/ลอบสังหารลดชื่อเสียง

### 3.8 ระบบเสริมอื่น (สั้น ๆ)
- **การทูต:** ส่งบรรณาการ, ขอเป็นพันธมิตร (สูงสุด 2), แต่งงาน, ฉีกสัญญา, ทรยศ (บุกพันธมิตร: +20% พลัง แต่ชื่อเสียง −30 และทุกคนเกลียด)
- **ความไม่สงบ/กบฏ:** ลด 5/ฤดู · >75% เสี่ยงกบฏ `(unrest−60)/100` (ทรราช >50%) · กบฏ `120 + unrest×2` คนสู้กับทหารประจำเมือง
- **โองการหลวง** (cooldown 4 ฤดู), **สภาที่ปรึกษา** 3 ตำแหน่ง, **ชื่อเสียง** honor/dread, **พันธมิตรต่อต้านผู้ถือบัลลังก์** (AI)

### 3.9 เงื่อนไขชนะ/แพ้ `checkGameOver()` `engine.js:1279`
1. **บัลลังก์:** ครองนครบัลลังก์ (R01) ติดต่อกัน 4 ฤดู (นับตอนจบฤดู)
2. **พิชิต:** เหลือตระกูลหลักรอดตระกูลเดียว
3. **อำนาจ:** ครบ 48 เทิร์น → คะแนนสูงสุด = `เมือง×80 + ทหาร×1 + min(ทอง,400)×0.25 + min(อิทธิพล,200)×0.5 + บัลลังก์ 200`
4. **แพ้:** ผู้เล่นไม่เหลือเมือง หรือคนอื่นชนะข้อ 1–3

---

## 4. ระบบแสดงผลและกราฟิก (UI & SVG Rendering)

### 4.1 แนวทางรวม
- **ทั้งหมดเป็น Inline SVG + HTML/CSS** — ไม่มี Canvas/WebGL ในเกม (ใช้ Canvas ครั้งเดียวเพื่อ "อบ" ลายกระดาษเป็น JPEG)
- สร้าง markup เป็น **template string แล้ว `innerHTML`** แทบทุกจุด · `UI.render()` `ui.js:1598` วาดใหม่ทั้ง HUD + แผนที่ + แผงคำสั่ง ทุกครั้งที่มีการกระทำ (ไม่มี virtual DOM / diff)
- สไตล์ "กระดาษตัดซ้อนชั้น": ทุกชิ้น = **ชิ้นเงาสีเข้มโปร่งแสงเยื้องขวาล่าง + ชิ้นสี + เส้นตัดสีครีม** (`paperShadow()` `ui.js:318`, `piece()/shade()` ใน cutscene) — **ไม่ใช้ SVG filter** เพื่อให้ลื่นบนมือถือ

### 4.2 แผนที่ (`svg#map`, `UI.buildMap()` `ui.js:1172`)
ชั้น (ล่าง → บน):
```
layer-parchment   พื้นกระดาษ (อบเป็นภาพ) + ทะเล (SEA_PATH วาดมือ) + กรอบ
layer-terrain     ภูเขา/ต้นไม้กระดาษพับ (ตำแหน่งตายตัวใน terrainSVG())
layer-territories เขตแดน Voronoi ลงสีตระกูล + ขอบกระดาษฉีก   ← คลิกได้
layer-routes      ถนน/ทะเล + ไฮไลต์เส้นที่เดินได้
layer-cities      หมุดเมือง: ปราสาทกระดาษตามระดับกำแพง, แคปซูลทหาร, ชื่อ, ไอคอนสถานะ   ← คลิกได้
layer-fx          fx-persist (ควันกบฏ, ลูกศรแผน) + fx-live (ตัวเลขลอย, ดาบปะทะ, ลูกศรเดินทัพ)
layer-season      ฟิลเตอร์สีฤดู + อนุภาค (กลีบ/ใบไม้/หิมะ) ด้วย CSS animation
```
- เมือง 1 จุด = `cityNodeSVG()` `ui.js:461` → `<g class="city" data-r="R01" transform="translate(x y)">` ภายในมีปราสาท `castleSVG()` ที่ประกอบจากชิ้น `back / mid / front` ตาม `castleParts(wall, throne)` `ui.js:389`

### 4.3 คัตซีน Paper-cut (`js/cutscene.js`)
- เป็น overlay `<div id="cutscene">` แยกจากแผนที่ มี SVG เวที (ม่าน, ฉาก) + คำบรรยาย · เล่นด้วย **CSS keyframes** (`cs-rise`, `cs-popup` = scaleY 0→1, `cs-drop`, `cs-topple`…) ตั้ง delay ทีละชิ้น
- 7 ฉาก: intro · throne · victory · defeat · assassination · betrayal · eliminated
- กลไก: `Cutscene.snap()` ก่อนคำสั่ง → `Cutscene.diff(snap)` หลังคำสั่ง → ได้รายการฉาก → `Cutscene.run([...])` เข้าคิวเล่นทีละฉาก (ข้ามได้, ปิดได้, เคารพ reduced-motion) — **เป็นชั้นแสดงผลล้วน ไม่แก้ G**
- นำชิ้นส่วนจากแผนที่มาใช้ซ้ำ (`castleParts`, `banner`, `crown`, `glyph`) → ฉาก throne คือ "ปราสาทพับตั้งขึ้น 3 ชั้น" ซึ่งเป็นต้นแบบของ Pop-up อยู่แล้ว

### 4.4 Modal / หน้าต่าง
- มี `#modal` ตัวเดียว + คิว: `UI.modal({ title, sub, emblemId, html, buttons:[{label, kind, onClick}], wide, onOpen, onClose })` `ui.js:1606`
- เนื้อหาเป็น HTML string · ปุ่ม `onClick` คืน `'keep'` เพื่อไม่ปิด · หลังปิดเรียก `UI.render()` อัตโนมัติ
- แผงคำสั่งเมือง (`#sheet`) เป็น bottom sheet ลากได้บนมือถือ / แผงข้างบนเดสก์ท็อป

### 4.5 สีและธีมตระกูล — ⚠️ กระจาย 4 แหล่ง และไม่ตรงกัน
| แหล่ง | ใช้ที่ | หมายเหตุ |
|---|---|---|
| `DATA.factions[].color` (JSON) | แทบไม่ได้ใช้ (fallback ในคัตซีน) | **สีไม่ตรงกับที่แสดงจริง** เช่น อัศวาร JSON = แดง `#B83B2A` แต่จอ = น้ำเงิน |
| `THEME.fill / THEME.edge` `ui.js:13` | แผนที่, ตรา, คัตซีน | ★ สีจริงของเกม (fill + edge ต่อ id) + `TERRITORY_FILL` override บางตระกูล |
| `SERIES` ใน `chart.js:9` | กราฟอำนาจ | ชุดสีแยกอีกชุด (ปรับให้อ่านบนพื้นมืด) |
| `--house-*` ใน `theme.css:15` | CSS | ใช้ชื่อคีย์ต่างออกไป (`plerng`, `kanwari`) |
- ตราตระกูล: `FACTION_ICON[id]` → `ICON_PATHS[name]` = path เดียว 24×24 (`icons.js:66`)
- สีเฉดมืด/สว่างคำนวณสดด้วย `mixHex(a, b, t)` (`ui.js:317`) — ใช้ต่อกับระบบ layer ได้ดี

### 4.6 ข้อสังเกตสำหรับระบบตัวละคร Modular SVG Layer
- มีรูปแบบ "ประกอบชิ้น + เงา + ขอบตัด + ใส่สีตามตระกูลด้วย mixHex" อยู่แล้ว (`castleSVG`, `banner()`) → ขยายเป็น `characterSVG({ race, body, outfit[], weapon, colors })` ได้ตรงสาย
- ควรสร้าง **`<symbol>`/`<use>` ใน `<defs>`** สำหรับชิ้นที่ใช้ซ้ำ แทนการต่อ string path เต็มทุกครั้ง (ตอนนี้ไม่มีการใช้ `<use>` เลย)
- ควรรวมสีเป็น **Palette token เดียว** ต่อตระกูล/เผ่า (`primary, edge, accent, skin…`) แล้วส่งผ่าน CSS variables ใน `<g style="--c1:..">` เพื่อเปลี่ยนสีชุดโดยไม่ต้องสร้าง markup ใหม่

---

## 5. จุดที่ผูกตายตัวและข้อจำกัด (Hardcoded Constraints)

### 5.1 จำนวนตระกูล / id ตระกูล
- **Engine รองรับจำนวนตระกูลตามข้อมูลแล้ว** (`MAIN_IDS = DATA.factions.map(f => f.id)`) แต่ **id ถูกฝังในไฟล์อื่น ~25 จุด:**
  - `ui.js:13–30` THEME สี · `icons.js:66` FACTION_ICON · `chart.js:9` สีกราฟ · `theme.css:15` ตัวแปร CSS
  - `ai.js:85–103` พฤติกรรมพิเศษรายตระกูล (`if (id === 'kalawari' ...)`)
  - `tutorial.js` ใช้ id ตระกูล + id เมือง (R03, R12, R14, R07) ตรง ๆ
  - `cutscene.js:132` intro วางธง 5 ผืนด้วยพิกัด `xs = [62,128,272,338,200]`
  - ข้อความ "กำจัดอีก 4 ตระกูล" / `${4 - rivals}/4` ใน `index.html:41`, `guide.js:58,75,205,235`, "ห้าตระกูล" ใน tutorial/achievements
- ความสามารถพิเศษ: `abilityOf(id, 'mercenaries' | 'flaglessRevolt')` — โค้ดแยกเฉพาะแต่ละความสามารถ ไม่ใช่ระบบ ability ทั่วไป

### 5.2 กำลังพล / ยูนิต / Hero — ข้อจำกัดใหญ่ที่สุด
- `region.troops` = **ตัวเลขเดียว** ถูกอ่าน/เขียนตรง ๆ ในทุกที่: สูตรรบ, เศรษฐกิจ (ค่าบำรุง), กบฏ, คะแนน (`perTroop`), หมอก (`troopBands`), AI (ประมาณกำลัง), UI (แคปซูล), อีเวนต์ (`regionTroopsPercent`), tutorial
- ไม่มี entity กองทัพ → **ไม่มีทัพอยู่นอกเมือง ไม่มีการเดินหลายเทิร์น ไม่มีตำแหน่ง Hero**
- ผู้นำ = `leaderName` string + `leaderDeadTurns` · ที่ปรึกษา = `{status}` ไม่มีตัวตน/ค่าสถานะ/อุปกรณ์
- การรบเป็นการคำนวณครั้งเดียวแบบ aggregate (ไม่มีรอบ ไม่มี counter ระหว่างประเภทยูนิต) — แผนรบ 3×3 คือ "เป่ายิ้งฉุบ" ระดับกองทัพเท่านั้น
- โบนัสตระกูลเป็น flat key ตายตัว (`attackMultBonus`, …) — การเพิ่มเผ่า/Hero/ไอเท็มที่ให้ modifier ซ้อนกันได้ ต้องเปลี่ยนเป็นระบบ **modifier stack** (`[{source, stat, op, value, duration}]`)

### 5.3 แผนที่ / ฤดู / เวลา
- พิกัดผืนแผนที่ตายตัว 920×900 (`viewBox 40 40 920 900`, `MapView.full`, กรอบ Voronoi, `reset()` กลาง (500,490))
- `SEA_PATH` วาดมือ · เส้นทางทะเลเป็นโค้งตายตัวเลี้ยวรอบชายฝั่งตะวันตก (ใช้ได้กับคู่ R06↔R10 เท่านั้น) · ภูเขา/ต้นไม้วางพิกัดตายตัว
- บัลลังก์มีได้ 1 เมือง (`THRONE_ID = find(isThrone)`) · วงความคืบหน้าบัลลังก์วาด 4 ช่องตายตัว
- ฤดู 4 ฤดูผูกกับเลข 4 ในสูตร `turn % 4`, ปี, อายุพันธมิตรครบปี (`age % 4`)
- AP มีตัวแปรเดียว `G.ap` สำหรับผู้เล่น (ไม่มี AP ต่อ Hero/ต่อกองทัพ)

### 5.4 State / Save
- เซฟ **ช่องเดียว** ใน `localStorage['dusk-of-crowns-save']` = `JSON.stringify(G)` ทั้งก้อน (เซฟอัตโนมัติท้ายทุกฤดู, ลบเมื่อจบเกม)
- `readSave()` **ทิ้งเซฟทันทีถ้า `saveVersion` ไม่ตรง** (`engine.js:1459`) — ตอนนี้ใช้ `migrateSave()` เติมฟิลด์ที่ขาดแทนการขึ้นเวอร์ชัน → v2.0 ต้องตัดสินใจ: ทำ migration v1→v2 จริง หรือประกาศล้างเซฟ
- `G.log`, `chronicle`, `powerHistory` โตเรื่อย ๆ ในเซฟ (โควตา localStorage ~5MB — ถ้าเพิ่ม Hero/อุปกรณ์/ชุดแต่งตัว ต้องระวัง)
- ไม่มีเซฟหลายช่อง ไม่มี export/import ไม่มีคลาวด์ · ค่าตั้งค่าอื่นแยกคีย์ (`dusk-sound`, `dusk-speed`, `dusk-achievements` ฯลฯ 10 คีย์)
- `G` เป็น global ตัวเดียวที่ทุกไฟล์แก้ได้ตรง (tutorial ใช้ `Object.assign(R('R12'), {...})`) — ไม่มีชั้น action/reducer
- สุ่มด้วย `Rng.random = Math.random` (ห่อไว้แล้ว → ใส่ seed ได้ง่ายถ้าต้องการ replay)

### 5.5 จุดเชื่อมสำคัญที่ต้องแก้เมื่อเพิ่ม เผ่า / ยูนิต / Hero
| ระบบใหม่ | จุดเชื่อมที่ต้องแตะ |
|---|---|
| **เผ่าพันธุ์** | `DATA.factions[]` (เพิ่ม `raceId`) → ย้าย `bonuses` เป็น modifier · รวมสี 4 แหล่งเป็น palette เดียว · `FACTION_ICON` → data |
| **ยูนิตหลายประเภท** | เปลี่ยน `region.troops:number` → `region.units: {[unitType]: count}` + getter `troopsOf()` เพื่อให้โค้ดเดิมยังทำงาน · แก้ `resolveAttack`, `incomeOf` (บำรุงตามชนิด), `desert`, rebellion, `scoreParts`, `troopBand`, AI estimate, อีเวนต์ `regionTroopsPercent` |
| **Hero** | entity ใหม่ `G.heroes[id] = {owner, locationId, stats, equipment, outfitLayers, status}` · ผูกเข้าสูตร `attackMult/defenseMult` และ `espionageChance` (แทน/คู่กับ council) · ลอบสังหารเปลี่ยนเป้าเป็น Hero ได้ |
| **กองทัพเคลื่อนที่** (ถ้าต้องการ) | entity `G.armies[]` + เทิร์นเดินทาง → กระทบ `attackTargets/moveTargets`, การรบ, หมอก (เห็นทัพกลางทาง), AI ทั้งหมด |
| **ชุดแต่งตัวซ้อนเลเยอร์** | ข้อมูลอุปกรณ์/ชุดใน DATA + ตัวเรนเดอร์ SVG แบบ `<symbol>` (ไม่ต้องแตะ engine ถ้าชุดเป็นแค่ cosmetic) |

---

## 6. โครงสร้างแผนที่และระบบกล้อง (Map Geometry, Rendering & Camera)

### 6.1 การสร้างแผนที่
- **โหนด:** 14 เมือง พิกัด `x,y` เขียนมือใน JSON · **เส้นทาง:** adjacency list `neighbors` / `seaNeighbors` (สองทาง) — เป็น **กราฟล้วน** ไม่มี grid หรือ tile
- **เขตแดน:** คำนวณตอนโหลดหน้า (`TERRITORY_PATHS` `ui.js:281`) ด้วย **Power Diagram (Voronoi ถ่วงน้ำหนัก)** จากพิกัดเมือง — นครบัลลังก์ได้น้ำหนัก 5200 ให้กว้างกว่า — ตัดด้วยกรอบ `[56..944]×[56..924]` โดย half-plane clipping แล้วทำขอบหยักด้วย `tornPath()` (สุ่มแบบ deterministic จาก hash ของพิกัดขอบ → ขอบที่ติดกันหยักเหมือนกันไม่มีรูรั่ว)
- ทะเล = path วาดมือ `SEA_PATH` + `land-clip` (evenodd) ใช้ตัดเขตแดนไม่ให้ลงทะเล → **เขตแดนกับเส้นทะเลไม่ได้สัมพันธ์กันทางข้อมูล** (ถ้าย้ายเมืองต้องแก้ SEA_PATH มือ)
- ถนน = เส้นตรงจุดต่อจุด · ทะเล = โค้งสูตรตายตัว (`ROUTES` `ui.js:237`)

### 6.2 กล้อง Pan/Zoom (`MapView` `ui.js:91`)
- สถานะกล้อง `{ cx, cy, s }` (จุดกลาง + พิกเซลต่อหน่วยแผนที่) → แปลงเป็น **`viewBox` ของ SVG** (ไม่ใช้ CSS transform)
- อินพุต: Pointer Events — ลากนิ้วเดียว (เกณฑ์ 8px), pinch สองนิ้ว (ซูมรอบจุดกึ่งกลางนิ้ว), ล้อเมาส์ ×1.15
- `clamp()` จำกัดซูม (`0.3`/`fit×0.8` ถึง `fit×4`/`2.4`) และกันเลื่อนพ้นขอบกระดาษ โดยคิด **insets** ส่วนที่ HUD/แผงคำสั่งบังจอ
- `focus(rid)`, `focusStart()`, `centerOn()` — เลื่อนไปเมือง (ไม่มี tween/easing; กระโดดทันที)
- **Semantic zoom:** `zoom-far | zoom-mid | zoom-near` บน `<svg>` → CSS ซ่อน/แสดงรายละเอียด (แคปซูลทหาร, รายได้, ไอคอน)

### 6.3 Hitbox การแตะเมือง
- คลิกได้ 2 ชั้น: `.territory` (ทั้งเขต Voronoi = hitbox ใหญ่) และ `.city` (ทั้ง `<g>` รวมปราสาท/ป้าย) → ทั้งคู่เรียก `UI.onRegion(rid)`
- กันคลิกหลังลาก: `if (!MapView.moved)` · คีย์บอร์ด: `.city` มี `tabindex=0` + Enter/Space
- ผูก listener ใหม่ทุกครั้งที่ render (เพราะ innerHTML ทับ)

### 6.4 Fog of War บนแผนที่
- เขตแดนในหมอก: สีผสมเทา (`mixHex(color, '#5E574C', .45)`) · ปราสาทสีหม่น + **เมฆกระดาษ 2 ชั้น** (`fogCloudSVG()`) คลุม
- แคปซูลทหาร: ระดับ 2 = ตัวเลข · ระดับ 1 = ป้ายช่วง เส้นประ · ระดับ 0 = `?` สีเทา · ไอคอนตา = สายลับเหลือกี่ฤดู
- หมอกคำนวณราย "เมือง" ไม่ใช่รายพื้นที่ (ไม่มี mask/visibility polygon)

### 6.5 อนิเมชันบนแผนที่
- ทั้งหมดเป็น **CSS animation บน SVG element** ที่ฉีดเข้า `#fx-live` แล้วลบด้วย `setTimeout`
- `FX.march` (ลูกศรกระดาษโค้ง quadratic + รอยปรุวิ่ง), `FX.clash` (ดาบไขว้ + เมืองสั่น), `FX.smokeBurst`, `spawnFloatText` (+85 ทอง), ควันกบฏถาวร, อนุภาคฤดู
- ความเร็ว: `FX.pace()` (×0.5 เมื่อเร่ง 2x) · ปิดได้ด้วยโหมด calm / `prefers-reduced-motion`
- ไม่มี timeline engine (ใช้ `animation-delay` + `setTimeout` ต่อกันเอง)

### 6.6 ประเมิน: รื้อเป็น 2.5D Paper Pop-up / กลไกแบบ Intro Game of Thrones

**แนวคิดเป้าหมาย:** ผืนแผนที่เอียง (perspective tilt) · เมือง/ภูเขา/ปราสาท "พับตั้งขึ้น" จากพื้นแบบหนังสือป๊อปอัป · กล้องบินเลื่อนข้ามแผนที่ · ฟันเฟือง/กลไกหมุนให้สิ่งปลูกสร้างผุดขึ้น

| ส่วน | สถานะ | เหตุผล |
|---|---|---|
| `engine.js`, `ai.js` (กติกา, กราฟเมือง, หมอก, เซฟ) | ✅ **ใช้ต่อได้ทั้งหมด** | ไม่แตะ DOM, ทำงานบนกราฟ `neighbors` ไม่สนรูปแบบภาพ |
| `getVisibleRegionInfo()` | ✅ ใช้ต่อ | เป็น API กลางที่ renderer ใหม่ควรอ่าน |
| `DATA.regions` x/y + กราฟ | ✅ ใช้ต่อ (เพิ่มฟิลด์ `z`/`elevation`, `terrain`, `landmarkType`) | ตำแหน่งเมืองบนระนาบพื้นยังใช้ได้ |
| Voronoi + `tornPath()` | ✅ ใช้ต่อ | ใช้ทำแผ่นพื้นเขตแดนบนระนาบที่เอียง (texture/path เดิม) |
| `castleParts()` (back/mid/front) + `piece()/shade()` + `cs-popup` | ✅ **ต้นแบบ Pop-up ที่ดีมาก** | แยกชิ้นตามความลึกอยู่แล้ว → แปลงเป็นการ์ดตั้ง 3 ระนาบ (หลัง/กลาง/หน้า) ได้ตรง |
| `Cutscene` (คิว + snap/diff) | ✅ ใช้ต่อ | ระบบคิวและการตรวจเหตุการณ์ไม่ขึ้นกับภาพ |
| `ICON_PATHS`, `mixHex`, palette, ระบบเสียง | ✅ ใช้ต่อ | |
| สูตรกล้อง `MapView` (clamp, insets, pinch math) | 🟡 ใช้แนวคิดต่อ เขียนใหม่บางส่วน | ปัจจุบันผูกกับ `viewBox` 2D; 2.5D ต้องมี tilt/rotation + projection + tween |
| `cityNodeSVG()` (ป้าย, แคปซูล, ไอคอน) | 🟡 แยกเป็น 2 ส่วน | ส่วน "ป้ายข้อมูล" ใช้ต่อเป็น billboard HUD · ส่วน "ตัวอาคาร" ต้องย้ายไปเป็นการ์ดตั้ง |
| ลูกศรเดินทัพ / FX | 🟡 ปรับ | path โค้งยังใช้ได้บนระนาบพื้น แต่ต้องคิดลำดับความลึก (z-order) กับอาคารที่ตั้งขึ้น |
| ชั้นแผนที่ `buildMap()`/`renderMap()` แบบ innerHTML ทั้งก้อน | 🔴 **เขียนใหม่** | การวาดใหม่ทั้งหมดทุก action จะทำลายแอนิเมชันป๊อปอัปที่กำลังเล่น และช้าเมื่อมีตัวละครหลายเลเยอร์ → ต้องเป็น scene graph ที่อัปเดตเฉพาะส่วน (keyed update) |
| `SEA_PATH`, `ROUTES` ทะเล, `terrainSVG()` ตำแหน่งตายตัว | 🔴 เขียนใหม่ | ต้องเป็น data-driven (ชายฝั่ง/ภูเขา/ป่าเป็นข้อมูล) |
| Hit-testing | 🔴 เขียนใหม่ | ในมุมเอียง การแตะต้อง unproject จากจอ → ระนาบพื้น หรือใช้ hitbox ของการ์ดที่ตั้งขึ้น |
| Fog (เมฆคลุมรายเมือง) | 🟡 ปรับ | ตรรกะเดิมใช้ได้ · ภาพเปลี่ยนเป็นเมฆกระดาษลอยระดับความสูง หรือ "อาคารยังพับแบนอยู่" สำหรับเมืองที่มองไม่เห็น (เข้ากับธีม pop-up มาก) |
| Semantic zoom | 🟡 ปรับ | เปลี่ยนจาก scale → ระยะกล้อง/มุมเอียง |

**ทางเลือกเทคนิค (ข้อเสนอสั้น ๆ สำหรับทีม):**
1. **CSS 3D + SVG เดิม** — ระนาบพื้น `transform: rotateX(…)` + การ์ดอาคาร/ตัวละครเป็น SVG แยกชิ้นที่ `rotateX` กลับให้ตั้งตรง: ใช้ asset SVG เดิมได้ทั้งหมด, เหมาะกับ 14–30 เมือง, แอนิเมชัน "พับตั้งขึ้น" ทำได้ด้วย `rotateX(90deg→0)` · ข้อจำกัด: z-sorting และประสิทธิภาพบนมือถือเมื่อชิ้นเยอะ
2. **Canvas/WebGL (เช่น PixiJS / Three.js)** — คุมกล้อง, z-order, แอนิเมชันกลไกแบบ GoT ได้เต็มที่ ลื่นกว่ามาก · ต้อง rasterize SVG เป็น texture (เสียความคมเมื่อซูมลึก) และเพิ่ม dependency ครั้งแรกของโปรเจกต์
- ไม่ว่าเลือกทางไหน: แนะนำสร้าง **ชั้น `MapRenderer` interface** (`init(data)`, `sync(G, view)`, `playFx(event)`, `pick(screenX, screenY) → regionId`) ให้ `UI` เรียกผ่านตัวนี้ แทนการเรียก `renderTerritories/renderCities` ตรง ๆ — เพื่อให้เปลี่ยน renderer ได้โดยไม่แตะ engine/แผงคำสั่ง/Modal

---

### ภาคผนวก: จุดอ้างอิงด่วน
| เรื่อง | ตำแหน่ง |
|---|---|
| สร้างเกมใหม่ / โครง `G` | `js/engine.js:172` |
| สูตรรบ | `js/engine.js:357–430`, `470` |
| เศรษฐกิจ | `js/engine.js:273` |
| หมอก | `js/engine.js:126–161` |
| คำสั่งทั้งหมด (`Cmd`) | `js/engine.js:636` |
| จบฤดู / เฟส | `js/engine.js:1297–1450` |
| เซฟ/โหลด/migrate | `js/engine.js:1454–1477` |
| AI | `js/ai.js:123` (`aiTakeTurn`) |
| ธีมสี | `js/ui.js:13` |
| กล้อง | `js/ui.js:91` |
| Voronoi / ขอบฉีก | `js/ui.js:253–312` |
| หมุดเมือง / ปราสาท | `js/ui.js:389–541` |
| FX | `js/ui.js:553–635` |
| สร้าง/วาดแผนที่ | `js/ui.js:1172–1390` |
| Modal | `js/ui.js:1606` |
| คัตซีน | `js/cutscene.js:129` (SCENES), `250+` (คิว) |
| แก้ข้อมูลเกม | แก้ `docs/dusk_of_crowns_data.json` แล้วรัน `node tools/build-data.js` |
| ทดสอบ/จำลอง | `node tools/test-rules.js` · `node tools/simulate.js 200 normal` |
