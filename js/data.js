// ไฟล์นี้สร้างอัตโนมัติจาก docs/dusk_of_crowns_data.json — แก้ที่ JSON แล้วรัน node tools/build-data.js
'use strict';
const DATA = {
 "meta": {
  "titleTh": "ศึกชิงบัลลังก์อัสดง",
  "titleEn": "Dusk of Crowns",
  "saveVersion": 1,
  "maxYears": 12,
  "maxTurns": 48,
  "apPerTurn": 3,
  "throneWinSeasons": 4,
  "scoring": {
   "perRegion": 80,
   "perTroop": 1,
   "goldRate": 0.25,
   "goldCap": 400,
   "influenceRate": 0.5,
   "influenceCap": 200,
   "throne": 200
  },
  "eventChance": 0.4,
  "eventNoRepeatWindow": 3,
  "maxAlliancesPerFaction": 2,
  "neutralRegenPerTurn": 15,
  "seaCrossingCost": 20,
  "leaderDeadDuration": 3,
  "startingResources": {
   "gold": 120,
   "food": 120,
   "influence": 15
  },
  "introLore": "กษัตริย์โซลารัสที่ 4 สิ้นพระชนม์กลางเหมันต์อย่างเป็นปริศนาโดยไร้รัชทายาท ข่าวลือแพร่สะพัดว่าในจอกสุราหลวงมียาพิษ บัดนี้ห้าตระกูลใหญ่ต่างชักธงรบเพื่ออ้างสิทธิ์เหนือนครบัลลังก์ ก่อนที่เหมันต์ครั้งใหม่จะกลืนกินอาณาจักรอัสดง"
 },
 "palette": {
  "parchmentBg": "#F2E6D0",
  "parchmentEdge": "#D5C09C",
  "inkPrimary": "#2C221E",
  "inkMuted": "#5C4B42",
  "seaRoute": "#4A6B82",
  "uiBgDark": "#1B1714",
  "uiSurface": "#251F1B",
  "uiBorderGold": "#A8874A",
  "uiTextMain": "#F3EAD8",
  "uiTextMuted": "#B8A994"
 },
 "seasons": [
  {
   "id": "spring",
   "nameTh": "ใบไม้ผลิ",
   "foodMult": 1,
   "goldMult": 1,
   "foodUpkeepMult": 1
  },
  {
   "id": "summer",
   "nameTh": "คิมหันต์",
   "foodMult": 1.2,
   "goldMult": 1,
   "foodUpkeepMult": 1
  },
  {
   "id": "autumn",
   "nameTh": "ใบไม้ร่วง",
   "foodMult": 1.4,
   "goldMult": 1.1,
   "foodUpkeepMult": 1
  },
  {
   "id": "winter",
   "nameTh": "เหมันต์",
   "foodMult": 0,
   "goldMult": 0.7,
   "foodUpkeepMult": 1.5
  }
 ],
 "difficulties": {
  "easy": {
   "id": "easy",
   "nameTh": "ขุนนางหน้าใหม่ (ง่าย)",
   "aiIncomeMult": 0.85,
   "aiAggressionMult": 0.8,
   "aiBetrayalMult": 0.8
  },
  "normal": {
   "id": "normal",
   "nameTh": "เจ้าครองนคร (ปกติ)",
   "aiIncomeMult": 1,
   "aiAggressionMult": 1,
   "aiBetrayalMult": 1
  },
  "hard": {
   "id": "hard",
   "nameTh": "จอมราชันย์ (โหด)",
   "aiIncomeMult": 1.2,
   "aiAggressionMult": 1.25,
   "aiBetrayalMult": 1.25
  }
 },
 "actionsConfig": {
  "recruit": {
   "ap": 1,
   "goldCost": 40,
   "foodCost": 15,
   "troopsGain": 80,
   "unrestDelta": 10
  },
  "upgradeWall": {
   "ap": 1,
   "maxLevel": 3,
   "costsByNextLevel": {
    "1": 60,
    "2": 100,
    "3": 150
   }
  },
  "feast": {
   "ap": 1,
   "goldCost": 50,
   "unrestDelta": -35
  },
  "taxLevy": {
   "ap": 1,
   "maxPerTurn": 1,
   "unrestDeltaAll": 18
  },
  "blackMarket": {
   "ap": 0,
   "winterOnly": true,
   "maxPerTurn": 1,
   "goldCost": 60,
   "foodGain": 30
  },
  "diplomacy": {
   "tribute": {
    "ap": 1,
    "goldCost": 50,
    "relationGain": 15
   },
   "proposeAlliance": {
    "ap": 1,
    "influenceCost": 20,
    "minRelation": -20,
    "rejectRelationPenalty": -10,
    "rejectCooldownTurns": 4
   },
   "royalMarriage": {
    "ap": 1,
    "influenceCost": 40,
    "minRelation": -50,
    "relationGain": 40,
    "oncePerPair": true
   },
   "breakAlliance": {
    "ap": 1,
    "influenceCost": 10,
    "relationPenalty": -25
   }
  },
  "espionage": {
   "maxPerTargetPerTurn": 1,
   "burnGranary": {
    "ap": 1,
    "goldCost": 60,
    "influenceCost": 0,
    "baseChance": 0.55,
    "failDetectChance": 0.5,
    "failRelationPenalty": -30
   },
   "sabotageWall": {
    "ap": 1,
    "goldCost": 80,
    "influenceCost": 0,
    "baseChance": 0.5,
    "failDetectChance": 0.5,
    "failRelationPenalty": -30
   },
   "inciteRevolt": {
    "ap": 1,
    "goldCost": 70,
    "influenceCost": 0,
    "baseChance": 0.6,
    "unrestGain": 25,
    "failDetectChance": 0.5,
    "failRelationPenalty": -30
   },
   "spreadRumors": {
    "ap": 1,
    "goldCost": 40,
    "influenceCost": 10,
    "baseChance": 0.65,
    "relationDamage": -30,
    "failDetectChance": 0.4,
    "failRelationPenalty": -20
   },
   "assassinate": {
    "ap": 1,
    "goldCost": 120,
    "influenceCost": 0,
    "baseChance": 0.3,
    "successLeakChance": 0.3,
    "successLeakPenalty": -50,
    "targetUnrestGainAll": 25,
    "failDetectChance": 0.75,
    "failRelationPenalty": -60,
    "failGlobalPenalty": -10
   }
  },
  "betrayal": {
   "attackBonus": 0.2,
   "influencePenalty": -30,
   "victimRelationPenalty": -60,
   "globalRelationPenalty": -15
  }
 },
 "factions": [
  {
   "id": "asawar",
   "nameTh": "ตระกูลอัศวาร",
   "nameEn": "House Aswar",
   "shortName": "อัศวาร",
   "emblemKey": "hawk",
   "motto": "ปีกของเราคือกำแพง",
   "leaderName": "ลอร์ดเวหา อัศวาร",
   "lore": "อดีตแม่ทัพหลวงที่เชื่อว่าบัลลังก์ควรเป็นของผู้พิทักษ์อาณาจักร ไม่ใช่พวกพ่อค้า",
   "color": "#B83B2A",
   "isPlayable": true,
   "bonuses": {
    "attackMultBonus": 0.15,
    "defenseMultBonus": 0,
    "wallCostMult": 1,
    "goldIncomeMult": 1,
    "recruitGoldMult": 1,
    "plunderGoldMult": 1.5,
    "plunderBonusFood": 0,
    "freeSeaCrossing": false,
    "espionageChanceBonus": 0,
    "espionageCostMult": 1,
    "scoutExtraTurns": 0
   },
   "traitSummary": "โจมตี +15%",
   "ai": {
    "personality": "นักรบตรงไปตรงมา",
    "aggression": 0.85,
    "defense": 0.3,
    "diplomacy": 0.4,
    "intrigue": 0.15,
    "betrayal": 0.15,
    "tactics": {
     "attack": {
      "assault": 0.35,
      "flank": 0.5,
      "siege": 0.15
     },
     "defense": {
      "hold": 0.5,
      "ambush": 0.4,
      "scorched": 0.1
     },
     "note": "สมดุล ชอบอ่านจำนวนทหารก่อนเลือก"
    }
   }
  },
  {
   "id": "silathan",
   "nameTh": "ตระกูลศิลาธาร",
   "nameEn": "House Stoneveil",
   "shortName": "ศิลาธาร",
   "emblemKey": "mountain",
   "motto": "ศิลาไม่เคยคุกเข่า",
   "leaderName": "เลดี้เซลีน ศิลาธาร",
   "lore": "ผู้คุมเหมืองเหล็กและด่านตะวันออก เกลียดความวุ่นวายและพร้อมปิดประตูรบยาว",
   "color": "#5C646B",
   "isPlayable": true,
   "bonuses": {
    "attackMultBonus": 0,
    "defenseMultBonus": 0.25,
    "wallCostMult": 0.75,
    "goldIncomeMult": 1,
    "recruitGoldMult": 1,
    "plunderGoldMult": 1.5,
    "plunderBonusFood": 0,
    "freeSeaCrossing": false,
    "espionageChanceBonus": 0,
    "espionageCostMult": 1,
    "scoutExtraTurns": 0
   },
   "traitSummary": "ป้องกัน +25%, เสริมกำแพงถูกกว่า 25%",
   "ai": {
    "personality": "ป้อมปราการเหล็ก",
    "aggression": 0.35,
    "defense": 0.9,
    "diplomacy": 0.55,
    "intrigue": 0.2,
    "betrayal": 0.1,
    "tactics": {
     "attack": {
      "assault": 0.25,
      "flank": 0.3,
      "siege": 0.45
     },
     "defense": {
      "hold": 0.75,
      "ambush": 0.25,
      "scorched": 0
     },
     "note": "เน้นป้อมหนา ถ้าป้อมพังค่อยสลับซุ่มสวน"
    }
   }
  },
  {
   "id": "kalawari",
   "nameTh": "ตระกูลวารีทมิฬ",
   "nameEn": "House Blackwater",
   "shortName": "วารีทมิฬ",
   "emblemKey": "anchor",
   "motto": "ทะเลรับทุกสิ่ง",
   "leaderName": "กัปตันมอร์แกน วารีทมิฬ",
   "lore": "จ้าวสมุทรที่ถูกดูแคลนว่าเป็นโจรสลัด ต้องการยึดบัลลังก์เพื่อลบล้างคำสบประมาท",
   "color": "#1F4E78",
   "isPlayable": true,
   "bonuses": {
    "attackMultBonus": 0,
    "defenseMultBonus": 0,
    "wallCostMult": 1,
    "goldIncomeMult": 1,
    "recruitGoldMult": 1,
    "plunderGoldMult": 3,
    "plunderBonusFood": 25,
    "freeSeaCrossing": true,
    "espionageChanceBonus": 0,
    "espionageCostMult": 1,
    "scoutExtraTurns": 1
   },
   "traitSummary": "ชนะศึกปล้นทอง x2 และเสบียง +25, ข้ามทะเลฟรี, สอดแนมนานขึ้น 1 ฤดู",
   "ai": {
    "personality": "โจรสลัดฉวยโอกาส",
    "aggression": 0.8,
    "defense": 0.25,
    "diplomacy": 0.3,
    "intrigue": 0.45,
    "betrayal": 0.65,
    "tactics": {
     "attack": {
      "assault": 0.25,
      "flank": 0.25,
      "siege": 0.5
     },
     "defense": {
      "hold": 0.15,
      "ambush": 0.6,
      "scorched": 0.25
     },
     "note": "ก่อนเข้าหน้าหนาวจะเน้นล้อมตัดเสบียงหนักมาก"
    }
   }
  },
  {
   "id": "morakot",
   "nameTh": "ตระกูลมรกต",
   "nameEn": "House Emerald",
   "shortName": "มรกต",
   "emblemKey": "serpent",
   "motto": "ทองคำพูดดังกว่าดาบ",
   "leaderName": "มาสเตอร์ออเรล มรกต",
   "lore": "เจ้าหนี้ของอดีตกษัตริย์ มองว่าอาณาจักรนี้ตกเป็นของตนโดยสัญญาหนี้แล้ว",
   "color": "#2E7D4F",
   "isPlayable": true,
   "bonuses": {
    "attackMultBonus": 0,
    "defenseMultBonus": 0,
    "wallCostMult": 1,
    "goldIncomeMult": 1.3,
    "recruitGoldMult": 1.1,
    "plunderGoldMult": 1.5,
    "plunderBonusFood": 0,
    "freeSeaCrossing": false,
    "espionageChanceBonus": 0,
    "espionageCostMult": 1,
    "scoutExtraTurns": 0
   },
   "traitSummary": "รายได้ทอง +30% · จ้างทหารรับจ้าง 100 นายเข้าเมืองไหนก็ได้ทันที (70 ทอง ไม่ใช้แต้ม ค่าจ้าง 20 ทอง/ฤดู อยู่ 3 ฤดู)",
   "ai": {
    "personality": "นายทุนเจ้าเล่ห์",
    "aggression": 0.3,
    "defense": 0.55,
    "diplomacy": 0.85,
    "intrigue": 0.7,
    "betrayal": 0.6,
    "tactics": {
     "attack": {
      "assault": 0.15,
      "flank": 0.5,
      "siege": 0.35
     },
     "defense": {
      "hold": 0.55,
      "ambush": 0.15,
      "scorched": 0.3
     },
     "note": "หวงทหาร ถ้าทหารน้อยกว่าครึ่งของศัตรูมักชิงเผาเมืองถอย"
    }
   },
   "ability": {
    "id": "mercenaries",
    "name": "จ้างทหารรับจ้าง",
    "troops": 100,
    "goldCost": 70,
    "upkeepGold": 20,
    "contractSeasons": 3,
    "apCost": 0,
    "perSeason": 1
   }
  },
  {
   "id": "ploengsuriya",
   "nameTh": "ตระกูลเพลิงสุริยา",
   "nameEn": "House Sunflame",
   "shortName": "เพลิงสุริยา",
   "emblemKey": "flame",
   "motto": "เราเผาไหม้แต่ไม่มอดดับ",
   "leaderName": "ไฮพรีสต์อิกนิส",
   "lore": "ผู้นำลัทธิเพลิงนิรันดร์ เชื่อว่ากษัตริย์องค์ก่อนลบหลู่ศรัทธาจึงต้องล้างราชสำนักใหม่",
   "color": "#D97706",
   "isPlayable": true,
   "bonuses": {
    "attackMultBonus": 0,
    "defenseMultBonus": 0.1,
    "wallCostMult": 1,
    "goldIncomeMult": 1,
    "recruitGoldMult": 1,
    "plunderGoldMult": 1.5,
    "plunderBonusFood": 0,
    "freeSeaCrossing": false,
    "espionageChanceBonus": 0.2,
    "espionageCostMult": 0.8,
    "scoutExtraTurns": 0
   },
   "traitSummary": "แผนลับสำเร็จ +20% ถูกลง 20% · กบฏไร้ธง: ปลุกปั่นสำเร็จแล้วทหารศัตรู 15% แปรพักตร์ ลุกฮือตีเมืองทันที · ป้องกัน +10%",
   "ai": {
    "personality": "เงาแห่งแผนลับ",
    "aggression": 0.5,
    "defense": 0.7,
    "diplomacy": 0.35,
    "intrigue": 0.95,
    "betrayal": 0.75,
    "tactics": {
     "attack": {
      "assault": 0.6,
      "flank": 0.2,
      "siege": 0.2
     },
     "defense": {
      "hold": 0.5,
      "ambush": 0.5,
      "scorched": 0
     },
     "note": "ไม่ชอบเผาเมืองถอย ยอมสู้ตาย"
    }
   },
   "ability": {
    "id": "flaglessRevolt",
    "name": "กบฏไร้ธง",
    "defectRate": 0.15,
    "mobBase": 25,
    "mobPerUnrest": 0.5
   }
  }
 ],
 "neutralFactions": {
  "neutral_royal": {
   "id": "neutral_royal",
   "nameTh": "องครักษ์หลวง",
   "color": "#6B3FA0"
  },
  "neutral_lord": {
   "id": "neutral_lord",
   "nameTh": "ลอร์ดอิสระ",
   "color": "#A69683"
  }
 },
 "initialRelations": [
  {
   "a": "asawar",
   "b": "silathan",
   "value": -35,
   "reason": "เคยปะทะกันเพื่อแย่งสิทธิ์เก็บภาษีในทุ่งรวงทอง"
  },
  {
   "a": "kalawari",
   "b": "morakot",
   "value": -30,
   "reason": "กองเรือวารีทมิฬเคยดักปล้นเรือขนทองคำของมรกต"
  },
  {
   "a": "ploengsuriya",
   "b": "asawar",
   "value": -25,
   "reason": "อัศวารเคยส่งทัพกวาดล้างนักบวชหัวรุนแรงที่ชายแดน"
  },
  {
   "a": "silathan",
   "b": "morakot",
   "value": 20,
   "reason": "คู่ค้าแร่เหล็กและทองคำยาวนาน"
  },
  {
   "a": "kalawari",
   "b": "ploengsuriya",
   "value": 15,
   "reason": "ลักลอบค้าข่าวกรองและสินค้าต้องห้ามทางทะเล"
  }
 ],
 "regions": [
  {
   "id": "R01",
   "name": "นครบัลลังก์",
   "initialOwner": "neutral_royal",
   "isThrone": true,
   "isCapital": true,
   "baseGold": 55,
   "baseFood": 50,
   "initialTroops": 380,
   "wallLevel": 2,
   "x": 500,
   "y": 500,
   "neighbors": [
    "R03",
    "R05",
    "R07",
    "R09",
    "R11"
   ],
   "seaNeighbors": []
  },
  {
   "id": "R02",
   "name": "ปราการรังเหยี่ยว",
   "initialOwner": "asawar",
   "isThrone": false,
   "isCapital": true,
   "baseGold": 30,
   "baseFood": 30,
   "initialTroops": 250,
   "wallLevel": 1,
   "x": 350,
   "y": 120,
   "neighbors": [
    "R03",
    "R14"
   ],
   "seaNeighbors": []
  },
  {
   "id": "R03",
   "name": "ที่ราบสายลม",
   "initialOwner": "asawar",
   "isThrone": false,
   "isCapital": false,
   "baseGold": 25,
   "baseFood": 35,
   "initialTroops": 200,
   "wallLevel": 0,
   "x": 420,
   "y": 280,
   "neighbors": [
    "R01",
    "R02",
    "R12",
    "R14"
   ],
   "seaNeighbors": []
  },
  {
   "id": "R04",
   "name": "ขุนเขาศิลาธาร",
   "initialOwner": "silathan",
   "isThrone": false,
   "isCapital": true,
   "baseGold": 35,
   "baseFood": 25,
   "initialTroops": 220,
   "wallLevel": 2,
   "x": 860,
   "y": 260,
   "neighbors": [
    "R05",
    "R12"
   ],
   "seaNeighbors": []
  },
  {
   "id": "R05",
   "name": "ช่องเขาเหล็ก",
   "initialOwner": "silathan",
   "isThrone": false,
   "isCapital": false,
   "baseGold": 25,
   "baseFood": 35,
   "initialTroops": 180,
   "wallLevel": 1,
   "x": 700,
   "y": 420,
   "neighbors": [
    "R01",
    "R04",
    "R07",
    "R12"
   ],
   "seaNeighbors": []
  },
  {
   "id": "R06",
   "name": "อ่าวสมอทมิฬ",
   "initialOwner": "kalawari",
   "isThrone": false,
   "isCapital": true,
   "baseGold": 30,
   "baseFood": 40,
   "initialTroops": 240,
   "wallLevel": 1,
   "x": 820,
   "y": 760,
   "neighbors": [
    "R07",
    "R13"
   ],
   "seaNeighbors": [
    "R10"
   ]
  },
  {
   "id": "R07",
   "name": "แหลมคลื่นคลั่ง",
   "initialOwner": "kalawari",
   "isThrone": false,
   "isCapital": false,
   "baseGold": 25,
   "baseFood": 30,
   "initialTroops": 180,
   "wallLevel": 0,
   "x": 660,
   "y": 640,
   "neighbors": [
    "R01",
    "R05",
    "R06",
    "R13"
   ],
   "seaNeighbors": []
  },
  {
   "id": "R08",
   "name": "นครมรกต",
   "initialOwner": "morakot",
   "isThrone": false,
   "isCapital": true,
   "baseGold": 45,
   "baseFood": 20,
   "initialTroops": 200,
   "wallLevel": 1,
   "x": 220,
   "y": 800,
   "neighbors": [
    "R09",
    "R13"
   ],
   "seaNeighbors": []
  },
  {
   "id": "R09",
   "name": "ลุ่มน้ำหยก",
   "initialOwner": "morakot",
   "isThrone": false,
   "isCapital": false,
   "baseGold": 25,
   "baseFood": 35,
   "initialTroops": 160,
   "wallLevel": 0,
   "x": 340,
   "y": 640,
   "neighbors": [
    "R01",
    "R08",
    "R11",
    "R13"
   ],
   "seaNeighbors": []
  },
  {
   "id": "R10",
   "name": "วิหารสุริยอัสดง",
   "initialOwner": "ploengsuriya",
   "isThrone": false,
   "isCapital": true,
   "baseGold": 35,
   "baseFood": 25,
   "initialTroops": 210,
   "wallLevel": 2,
   "x": 140,
   "y": 380,
   "neighbors": [
    "R11",
    "R14"
   ],
   "seaNeighbors": [
    "R06"
   ]
  },
  {
   "id": "R11",
   "name": "ทุ่งเถ้าถ่าน",
   "initialOwner": "ploengsuriya",
   "isThrone": false,
   "isCapital": false,
   "baseGold": 25,
   "baseFood": 35,
   "initialTroops": 170,
   "wallLevel": 1,
   "x": 300,
   "y": 460,
   "neighbors": [
    "R01",
    "R09",
    "R10",
    "R14"
   ],
   "seaNeighbors": []
  },
  {
   "id": "R12",
   "name": "ทุ่งรวงทอง",
   "initialOwner": "neutral_lord",
   "isThrone": false,
   "isCapital": false,
   "baseGold": 20,
   "baseFood": 50,
   "initialTroops": 220,
   "wallLevel": 0,
   "x": 620,
   "y": 220,
   "neighbors": [
    "R03",
    "R04",
    "R05"
   ],
   "seaNeighbors": []
  },
  {
   "id": "R13",
   "name": "ท่าเรือเสรีวายุ",
   "initialOwner": "neutral_lord",
   "isThrone": false,
   "isCapital": false,
   "baseGold": 45,
   "baseFood": 25,
   "initialTroops": 260,
   "wallLevel": 1,
   "x": 520,
   "y": 820,
   "neighbors": [
    "R06",
    "R07",
    "R08",
    "R09"
   ],
   "seaNeighbors": []
  },
  {
   "id": "R14",
   "name": "ป้อมอัสดงเก่า",
   "initialOwner": "neutral_lord",
   "isThrone": false,
   "isCapital": false,
   "baseGold": 30,
   "baseFood": 30,
   "initialTroops": 280,
   "wallLevel": 1,
   "x": 200,
   "y": 200,
   "neighbors": [
    "R02",
    "R03",
    "R10",
    "R11"
   ],
   "seaNeighbors": []
  }
 ],
 "events": [
  {
   "id": "E01",
   "title": "โรคระบาดที่ชายแดน",
   "description": "โรคไข้หม่นเริ่มระบาดในหมู่บ้านแถบชายแดน หมอหลวงเตือนว่าอาจลามเข้าค่ายทหาร",
   "condition": {
    "type": "always",
    "needsRandomPlayerRegion": true
   },
   "choices": [
    {
     "id": "A",
     "label": "ปิดเมืองกักกัน",
     "summary": "รายได้ทองเมืองนี้เป็น 0 ในฤดูนี้, ความไม่สงบ +10%",
     "cost": {},
     "effects": [
      {
       "type": "blockRegionGold",
       "target": "selectedRegion"
      },
      {
       "type": "regionUnrest",
       "target": "selectedRegion",
       "amount": 10
      }
     ]
    },
    {
     "id": "B",
     "label": "ปล่อยผ่านเพื่อรักษาการค้า",
     "summary": "เสียทหาร 15% ในเมืองนี้, ความไม่สงบ +15%, ได้ทอง +20",
     "cost": {},
     "effects": [
      {
       "type": "regionTroopsPercent",
       "target": "selectedRegion",
       "percent": -0.15
      },
      {
       "type": "regionUnrest",
       "target": "selectedRegion",
       "amount": 15
      },
      {
       "type": "gold",
       "amount": 20
      }
     ]
    }
   ]
  },
  {
   "id": "E02",
   "title": "คาราวานพ่อค้าต่างแดน",
   "description": "คาราวานจากแดนไกลขอผ่านทางพร้อมสินค้าล้ำค่า แต่ขุนนางท้องถิ่นเสนอให้ยึดไว้ใช้ในศึก",
   "condition": {
    "type": "always"
   },
   "choices": [
    {
     "id": "A",
     "label": "เก็บภาษีผ่านทางอย่างเป็นธรรม",
     "summary": "ได้ทอง +40, อิทธิพล +5",
     "cost": {},
     "effects": [
      {
       "type": "gold",
       "amount": 40
      },
      {
       "type": "influence",
       "amount": 5
      }
     ],
     "reputation": 5
    },
    {
     "id": "B",
     "label": "ยึดกองคาราวาน",
     "summary": "ได้ทอง +95, เสบียง +30, อิทธิพล -15, ทุกตระกูลความสัมพันธ์ -5",
     "cost": {},
     "effects": [
      {
       "type": "gold",
       "amount": 95
      },
      {
       "type": "food",
       "amount": 30
      },
      {
       "type": "influence",
       "amount": -15
      },
      {
       "type": "allRelations",
       "amount": -5
      }
     ],
     "reputation": -10
    }
   ]
  },
  {
   "id": "E03",
   "title": "กองโจรภูเขาอาละวาด",
   "description": "กลุ่มโจรอดีตทหารหนีทัพดักปล้นเสบียงตามเส้นทางหลัก",
   "condition": {
    "type": "minRegionTroops",
    "minTroops": 50,
    "needsRandomPlayerRegion": true
   },
   "choices": [
    {
     "id": "A",
     "label": "ส่งทหารออกปราบปราม",
     "summary": "เสียทหาร -30 นาย, ความไม่สงบ -10%, อิทธิพล +5",
     "cost": {},
     "effects": [
      {
       "type": "regionTroops",
       "target": "selectedRegion",
       "amount": -30
      },
      {
       "type": "regionUnrest",
       "target": "selectedRegion",
       "amount": -10
      },
      {
       "type": "influence",
       "amount": 5
      }
     ]
    },
    {
     "id": "B",
     "label": "จ่ายค่าคุ้มครองให้สงบ",
     "summary": "เสียทอง -35, ความไม่สงบ +8%",
     "cost": {
      "gold": 35
     },
     "effects": [
      {
       "type": "gold",
       "amount": -35
      },
      {
       "type": "regionUnrest",
       "target": "selectedRegion",
       "amount": 8
      }
     ]
    }
   ]
  },
  {
   "id": "E04",
   "title": "อัศวินพเนจรขอสวามิภักดิ์",
   "description": "กองร้อยทหารรับจ้างไร้นาย 60 นายเสนอตัวรับใช้ แต่ชื่อเสียงด้านวินัยไม่สู้ดีนัก",
   "condition": {
    "type": "always",
    "needsRandomPlayerRegion": true
   },
   "choices": [
    {
     "id": "A",
     "label": "รับเข้ากองทัพ",
     "summary": "จ่ายทอง -45, ได้ทหาร +60 นาย, ความไม่สงบเมืองนี้ +8%",
     "cost": {
      "gold": 45
     },
     "effects": [
      {
       "type": "gold",
       "amount": -45
      },
      {
       "type": "regionTroops",
       "target": "selectedRegion",
       "amount": 60
      },
      {
       "type": "regionUnrest",
       "target": "selectedRegion",
       "amount": 8
      }
     ]
    },
    {
     "id": "B",
     "label": "ปฏิเสธและขับไล่",
     "summary": "ได้อิทธิพล +5, สุ่ม 1 ตระกูลศัตรูได้ทหาร +40 นาย",
     "cost": {},
     "effects": [
      {
       "type": "influence",
       "amount": 5
      },
      {
       "type": "randomEnemyTroops",
       "amount": 40
      }
     ]
    }
   ]
  },
  {
   "id": "E05",
   "title": "นักบวชปลุกระดมกลางจัตุรัส",
   "description": "นักบวชพเนจรเทศนาประณามสงครามชิงบัลลังก์ ทำให้ชาวบ้านเริ่มไม่ยอมจ่ายส่วย",
   "condition": {
    "type": "always",
    "needsRandomPlayerRegion": true
   },
   "choices": [
    {
     "id": "A",
     "label": "จับกุมและประหารเชือดไก่",
     "summary": "อิทธิพล -10, ความไม่สงบเมืองนี้ -10%, ความสัมพันธ์เพลิงสุริยา -15",
     "cost": {},
     "effects": [
      {
       "type": "influence",
       "amount": -10
      },
      {
       "type": "regionUnrest",
       "target": "selectedRegion",
       "amount": -10
      },
      {
       "type": "relation",
       "factionId": "ploengsuriya",
       "amount": -15
      }
     ],
     "reputation": -10
    },
    {
     "id": "B",
     "label": "บริจาคทองให้โบสถ์ช่วยไกล่เกลี่ย",
     "summary": "จ่ายทอง -40, อิทธิพล +8, ความไม่สงบเมืองนี้ -15%",
     "cost": {
      "gold": 40
     },
     "effects": [
      {
       "type": "gold",
       "amount": -40
      },
      {
       "type": "influence",
       "amount": 8
      },
      {
       "type": "regionUnrest",
       "target": "selectedRegion",
       "amount": -15
      }
     ],
     "reputation": 10
    }
   ]
  },
  {
   "id": "E06",
   "title": "กวีพเนจรแต่งเพลงเสียดสีประมุข",
   "description": "บทเพลงล้อเลียนตระกูลของคุณแพร่ไปทั่วโรงเตี๊ยม สร้างเสียงหัวเราะให้ศัตรู",
   "condition": {
    "type": "always"
   },
   "choices": [
    {
     "id": "A",
     "label": "จ้างกวีแต่งเพลงโจมตีศัตรูแทน",
     "summary": "จ่ายทอง -30, อิทธิพล +10, คู่แค้นหลักเสียอิทธิพล -8",
     "cost": {
      "gold": 30
     },
     "effects": [
      {
       "type": "gold",
       "amount": -30
      },
      {
       "type": "influence",
       "amount": 10
      },
      {
       "type": "rivalInfluence",
       "amount": -8
      }
     ]
    },
    {
     "id": "B",
     "label": "สั่งตัดลิ้นและห้ามร้อง",
     "summary": "ความไม่สงบทุกเมือง +12%, ลดโอกาสถูกลอบสังหารตานี้ -10%",
     "cost": {},
     "effects": [
      {
       "type": "allRegionsUnrest",
       "amount": 12
      },
      {
       "type": "assassinationResistBuff",
       "turns": 1,
       "amount": 0.1
      }
     ],
     "reputation": -8
    }
   ]
  },
  {
   "id": "E07",
   "title": "สายลับแปรพักตร์",
   "description": "ชายลึกลับอ้างว่าเป็นคนของตระกูลคู่แข่ง นำความลับคลังเสบียงมาขาย",
   "condition": {
    "type": "always"
   },
   "choices": [
    {
     "id": "A",
     "label": "ซื้อข่าวกรอง",
     "summary": "จ่ายทอง -45, โอกาสสำเร็จแผนลับครั้งถัดไป +25%",
     "cost": {
      "gold": 45
     },
     "effects": [
      {
       "type": "gold",
       "amount": -45
      },
      {
       "type": "nextEspionageBonus",
       "amount": 0.25
      }
     ]
    },
    {
     "id": "B",
     "label": "จับสอบสวน (เสี่ยง 50/50)",
     "summary": "50% ได้อิทธิพล +10 / 50% ถูกวางเพลิงเสียเสบียง -25",
     "cost": {},
     "effects": [
      {
       "type": "gamble",
       "chance": 0.5,
       "success": [
        {
         "type": "influence",
         "amount": 10
        }
       ],
       "fail": [
        {
         "type": "food",
         "amount": -25
        }
       ]
      }
     ]
    }
   ]
  },
  {
   "id": "E08",
   "title": "เพลิงไหม้ยุ้งฉางหลวง",
   "description": "ไฟปริศนาลุกไหม้คลังเสบียงในคืนไร้จันทร์ ไม่แน่ชัดว่าเป็นอุบัติเหตุหรือฝีมือศัตรู",
   "condition": {
    "type": "notSeason",
    "season": "winter",
    "needsRandomPlayerRegion": true
   },
   "choices": [
    {
     "id": "A",
     "label": "เกณฑ์ทหารช่วยดับไฟ",
     "summary": "เสียเสบียง -20, เสียทหารเมืองสุ่ม -20 นาย",
     "cost": {},
     "effects": [
      {
       "type": "food",
       "amount": -20
      },
      {
       "type": "regionTroops",
       "target": "selectedRegion",
       "amount": -20
      }
     ]
    },
    {
     "id": "B",
     "label": "ปล่อยไหม้แล้วรีดเสบียงชดเชยจากหมู่บ้าน",
     "summary": "เสบียงไม่ลด, ความไม่สงบเมืองนี้ +18%",
     "cost": {},
     "effects": [
      {
       "type": "regionUnrest",
       "target": "selectedRegion",
       "amount": 18
      }
     ],
     "reputation": -5
    }
   ]
  },
  {
   "id": "E09",
   "title": "พายุหิมะถล่มเส้นทางลำเลียง",
   "description": "หิมะตกหนักปิดเส้นทางเข้าออก ชาวบ้านเริ่มหนาวตายและร้องขอฟืนกับอาหาร",
   "condition": {
    "type": "season",
    "season": "winter"
   },
   "choices": [
    {
     "id": "A",
     "label": "เปิดคลังแจกจ่ายประชาชน",
     "summary": "เสียเสบียง -35, ความไม่สงบทุกเมือง -15%, อิทธิพล +8",
     "cost": {
      "food": 35
     },
     "effects": [
      {
       "type": "food",
       "amount": -35
      },
      {
       "type": "allRegionsUnrest",
       "amount": -15
      },
      {
       "type": "influence",
       "amount": 8
      }
     ],
     "reputation": 12
    },
    {
     "id": "B",
     "label": "เก็บเสบียงไว้ให้กองทัพเท่านั้น",
     "summary": "ไม่เสียเสบียง, ความไม่สงบทุกเมือง +22%",
     "cost": {},
     "effects": [
      {
       "type": "allRegionsUnrest",
       "amount": 22
      }
     ],
     "reputation": -8
    }
   ]
  },
  {
   "id": "E10",
   "title": "คลื่นผู้อพยพหนีหนาว",
   "description": "ชาวบ้านนับร้อยจากดินแดนที่ถูกสงครามทำลายมาขอพึ่งพิงหน้าประตูเมือง",
   "condition": {
    "type": "season",
    "season": "winter",
    "needsRandomPlayerRegion": true
   },
   "choices": [
    {
     "id": "A",
     "label": "รับเข้าเมืองและเกณฑ์ชายฉกรรจ์",
     "summary": "เสียเสบียง -30, ได้ทหาร +50 นาย, รายได้ทองเมืองนี้ +3 ถาวร",
     "cost": {
      "food": 30
     },
     "effects": [
      {
       "type": "food",
       "amount": -30
      },
      {
       "type": "regionTroops",
       "target": "selectedRegion",
       "amount": 50
      },
      {
       "type": "regionBaseGoldPermanent",
       "target": "selectedRegion",
       "amount": 3
      }
     ],
     "reputation": 10
    },
    {
     "id": "B",
     "label": "ปิดประตูเมือง",
     "summary": "อิทธิพล -8, ความไม่สงบเมืองนี้ +5%",
     "cost": {},
     "effects": [
      {
       "type": "influence",
       "amount": -8
      },
      {
       "type": "regionUnrest",
       "target": "selectedRegion",
       "amount": 5
      }
     ],
     "reputation": -5
    }
   ]
  },
  {
   "id": "E11",
   "title": "พ่อค้าเถื่อนกักตุนธัญพืช",
   "description": "พบกลุ่มพ่อค้าแอบกักตุนเสบียงไว้ขายโก่งราคากลางฤดูหนาว",
   "condition": {
    "type": "season",
    "season": "winter"
   },
   "choices": [
    {
     "id": "A",
     "label": "บุกยึดเสบียงแจกจ่ายและเก็บเข้าคลัง",
     "summary": "ได้เสบียง +45, ความไม่สงบทุกเมือง -10%, รายได้ทองตานี้ลด 20%",
     "cost": {},
     "effects": [
      {
       "type": "food",
       "amount": 45
      },
      {
       "type": "allRegionsUnrest",
       "amount": -10
      },
      {
       "type": "goldIncomePenaltyThisTurn",
       "percent": 0.2
      }
     ],
     "reputation": 10
    },
    {
     "id": "B",
     "label": "รับสินบนปิดตาข้างหนึ่ง",
     "summary": "ได้ทอง +55, ความไม่สงบทุกเมือง +15%",
     "cost": {},
     "effects": [
      {
       "type": "gold",
       "amount": 55
      },
      {
       "type": "allRegionsUnrest",
       "amount": 15
      }
     ],
     "reputation": -5
    }
   ]
  },
  {
   "id": "E12",
   "title": "ฝูงหมาป่าเหมันต์บุกคอกปศุสัตว์",
   "description": "ความอดอยากบีบให้ฝูงสัตว์ป่าลงมาโจมตีหมู่บ้านและกองเสบียง",
   "condition": {
    "type": "season",
    "season": "winter",
    "needsRandomPlayerRegion": true
   },
   "choices": [
    {
     "id": "A",
     "label": "ส่งหน่วยลาดตระเวนออกล่า",
     "summary": "เสียทหาร -15 นาย, ได้เสบียง +15, ความไม่สงบเมืองนี้ -5%",
     "cost": {},
     "effects": [
      {
       "type": "regionTroops",
       "target": "selectedRegion",
       "amount": -15
      },
      {
       "type": "food",
       "amount": 15
      },
      {
       "type": "regionUnrest",
       "target": "selectedRegion",
       "amount": -5
      }
     ],
     "reputation": 5
    },
    {
     "id": "B",
     "label": "สั่งชาวบ้านหลบในกำแพงและทิ้งปศุสัตว์",
     "summary": "เสียเสบียง -25, ทหารไม่บาดเจ็บ",
     "cost": {},
     "effects": [
      {
       "type": "food",
       "amount": -25
      }
     ]
    }
   ]
  },
  {
   "id": "E13",
   "title": "ข่าวลือเรื่องการทรยศในราชสำนัก",
   "description": "สายสืบรายงานว่าพันธมิตรของคุณกำลังแอบส่งจดหมายติดต่อกับศัตรูตัวฉกาจ",
   "condition": {
    "type": "hasAlliance",
    "needsRandomAlly": true
   },
   "choices": [
    {
     "id": "A",
     "label": "ส่งทูตไปทวงคำสาบาน",
     "summary": "จ่ายอิทธิพล -10, ความสัมพันธ์พันธมิตร +15",
     "cost": {
      "influence": 10
     },
     "effects": [
      {
       "type": "influence",
       "amount": -10
      },
      {
       "type": "relation",
       "factionId": "selectedAlly",
       "amount": 15
      }
     ]
    },
    {
     "id": "B",
     "label": "แสร้งไม่รู้แต่แอบซ้อนแผน",
     "summary": "ความสัมพันธ์ -10, ได้โบนัสป้องกัน +15% หากถูกทรยศภายใน 3 ฤดู",
     "cost": {},
     "effects": [
      {
       "type": "relation",
       "factionId": "selectedAlly",
       "amount": -10
      },
      {
       "type": "betrayalPrepBuff",
       "turns": 3
      }
     ]
    }
   ]
  },
  {
   "id": "E14",
   "title": "ขุนนางท้องถิ่นขู่ก่อกบฏ",
   "description": "ขุนนางเจ้าถิ่นในเมืองที่วุ่นวายยื่นคำขาดให้ลดภาษี มิฉะนั้นจะเปิดประตูต้อนรับศัตรู",
   "condition": {
    "type": "minRegionUnrest",
    "minUnrest": 50,
    "needsTargetHighUnrestRegion": true
   },
   "choices": [
    {
     "id": "A",
     "label": "ยอมลดภาษีและให้ตำแหน่ง",
     "summary": "จ่ายทอง -50, ความไม่สงบเมืองนี้ -30%",
     "cost": {
      "gold": 50
     },
     "effects": [
      {
       "type": "gold",
       "amount": -50
      },
      {
       "type": "regionUnrest",
       "target": "selectedRegion",
       "amount": -30
      }
     ],
     "reputation": 10
    },
    {
     "id": "B",
     "label": "ส่งมือสังหารไปเก็บเงียบ ๆ",
     "summary": "จ่ายทอง -25, 65% ลดความไม่สงบ -20% / 35% ถูกจับได้ +25%",
     "cost": {
      "gold": 25
     },
     "effects": [
      {
       "type": "gold",
       "amount": -25
      },
      {
       "type": "gamble",
       "chance": 0.65,
       "success": [
        {
         "type": "regionUnrest",
         "target": "selectedRegion",
         "amount": -20
        }
       ],
       "fail": [
        {
         "type": "regionUnrest",
         "target": "selectedRegion",
         "amount": 25
        }
       ]
      }
     ],
     "reputation": -8
    }
   ]
  },
  {
   "id": "E15",
   "title": "แผนผังท่อระบายน้ำนครบัลลังก์",
   "description": "อดีตช่างหลวงผู้ตกอับแอบมาเสนอแผนที่ทางลับใต้กำแพงนครบัลลังก์แลกกับทองคำก้อนโต",
   "condition": {
    "type": "secretTunnelEligible",
    "minYear": 3,
    "oncePerGame": true
   },
   "choices": [
    {
     "id": "A",
     "label": "จ่ายเงินซื้อแผนที่ลับ",
     "summary": "จ่ายทอง -80, การบุกนครบัลลังก์ครั้งถัดไปภายใน 4 ฤดูไม่คิดโบนัสกำแพง",
     "cost": {
      "gold": 80
     },
     "effects": [
      {
       "type": "gold",
       "amount": -80
      },
      {
       "type": "secretTunnelBuff",
       "turns": 4
      }
     ]
    },
    {
     "id": "B",
     "label": "จับส่งให้ผู้ครองนครบัลลังก์เอาหน้า",
     "summary": "ได้ความสัมพันธ์กับผู้ครองบัลลังก์ +25 และอิทธิพล +15 (ถ้าเป็นองครักษ์หลวงได้อิทธิพล +12)",
     "cost": {},
     "effects": [
      {
       "type": "reportTunnelToThroneHolder"
      }
     ]
    }
   ]
  }
 ],
 "combatTactics": {
  "attack": {
   "assault": {
    "name": "โหมตีแตกหัก",
    "atkMult": 1.15,
    "atkLossMult": 1.3,
    "defLossMult": 1,
    "winterExtraLoss": 0.15
   },
   "flank": {
    "name": "ตีโอบคุมเชิง",
    "atkMult": 1,
    "atkLossMult": 0.85,
    "defLossMult": 1
   },
   "siege": {
    "name": "ล้อมตัดเสบียง",
    "atkMult": 0.7,
    "atkLossMult": 0.45,
    "defLossMult": 0.45,
    "noCapture": true,
    "foodBurn": 45,
    "unrestAdd": 15,
    "fortBreakTurns": 1,
    "raidThreshold": 0.65
   }
  },
  "defense": {
   "hold": {
    "name": "ปักหลักหลังกำแพง",
    "fortMult": 1.5,
    "defLossMult": 0.75,
    "flatDef": 0.1
   },
   "ambush": {
    "name": "ซุ่มตีสวนกลับ",
    "fortMult": 0.7,
    "defLossMult": 1,
    "flatDef": 0.1
   },
   "scorched": {
    "name": "ทิ้งเมืองเผาเสบียง",
    "retreatRate": 0.65,
    "influenceCost": 5,
    "scorchedTurns": 2,
    "scorchedUpkeepMult": 1.5,
    "counterMult": 1
   }
  },
  "matchups": {
   "assault_hold": {
    "tag": "neutral",
    "atkMod": 0,
    "atkLossMod": 0,
    "defLossMod": 0
   },
   "assault_ambush": {
    "tag": "def_win",
    "atkMod": -0.2,
    "atkLossMod": 0.35,
    "defLossMod": -0.1
   },
   "flank_hold": {
    "tag": "def_win",
    "atkMod": -0.05,
    "atkLossMod": 0,
    "defLossMod": -0.15
   },
   "flank_ambush": {
    "tag": "atk_win",
    "atkMod": 0.25,
    "atkLossMod": -0.15,
    "defLossMod": 0.25
   },
   "siege_hold": {
    "tag": "atk_win",
    "atkMod": 0.25,
    "atkLossMod": -0.1,
    "defLossMod": 0
   },
   "siege_ambush": {
    "tag": "def_win",
    "atkMod": -0.2,
    "atkLossMod": 0.3,
    "defLossMod": -0.2
   },
   "assault_scorched": {
    "tag": "def_win",
    "trapLoss": 0.5
   },
   "flank_scorched": {
    "tag": "neutral",
    "trapLoss": 0.4
   },
   "siege_scorched": {
    "tag": "atk_win",
    "trapLoss": 0.3
   }
  },
  "difficulty": {
   "easy": {
    "aiBlunderChance": 0.35,
    "playerGraceSeasons": 4,
    "allowScorched": false
   },
   "normal": {
    "aiBlunderChance": 0.1,
    "playerGraceSeasons": 0,
    "allowScorched": true
   },
   "hard": {
    "aiBlunderChance": 0,
    "playerGraceSeasons": 0,
    "allowScorched": true,
    "counterPlayerMemory": true
   }
  },
  "battleRoll": [
   0.75,
   1.25
  ]
 },
 "fogOfWar": {
  "enabled": true,
  "scoutAction": {
   "name": "ส่งสายลับสอดแนม",
   "apCost": 1,
   "goldCost": 30,
   "successRate": 0.9,
   "revealTurns": 3,
   "revealNeighborsAsScouted": true,
   "failDetectChance": 0.3,
   "failRelationPenalty": -10
  },
  "battleRevealTurns": 2,
  "troopBands": [
   {
    "max": 79,
    "label": "น้อย",
    "aiEstimate": 50
   },
   {
    "max": 159,
    "label": "กลาง",
    "aiEstimate": 120
   },
   {
    "max": 299,
    "label": "ใหญ่",
    "aiEstimate": 210
   },
   {
    "max": 9999,
    "label": "มหึมา",
    "aiEstimate": 350
   }
  ],
  "fogTroopEstimate": 100
 },
 "advancedSystems": {
  "supplyLines": {
   "enabled": true,
   "isolatedYieldMult": 0.5,
   "isolatedUnrestPerSeason": -10,
   "isolatedWinterAttrition": 0.15
  },
  "reputation": {
   "min": -100,
   "max": 100,
   "honorThreshold": 40,
   "dreadThreshold": -40,
   "honor": {
    "diplomacyBonus": 0.2,
    "unrestRecovery": 5,
    "coalitionReduction": 0.25
   },
   "dread": {
    "enemyCasualtyBonus": 0.15,
    "goldBonus": 0.15,
    "diplomacyPenalty": -0.3,
    "rebelRiskBonus": 0.1,
    "rebelRiskUnrest": 50
   },
   "changes": {
    "allianceKeptYear": 10,
    "marriage": 5,
    "tributeToAlly": 5,
    "destructivePlot": -5,
    "assassination": -10,
    "scorchedEarth": -15,
    "betrayal": -30
   }
  },
  "royalDecrees": {
   "cooldownSeasons": 4,
   "apCost": 1,
   "list": {
    "imperialTax": {
     "name": "โองการเก็บส่วยแผ่นดิน",
     "goldGain": 150,
     "relationAll": -15
    },
    "royalLevy": {
     "name": "โองการระดมพลหลวง",
     "troopsGain": 80,
     "foodCost": 60
    },
    "brandTraitor": {
     "name": "โองการตราหน้ากบฏ",
     "duration": 2,
     "atkBonusAgainst": 0.15,
     "relationDrop": -20
    }
   }
  },
  "council": {
   "recruitApCost": 1,
   "recruitGoldCost": 80,
   "recruitDelaySeasons": 1,
   "roles": {
    "general": {
     "name": "แม่ทัพใหญ่",
     "atkBonus": 0.1,
     "tacticBonus": 0.05,
     "vacantPenalty": -0.1
    },
    "treasurer": {
     "name": "ผู้ดูแลพระคลัง",
     "goldBonus": 0.15,
     "recruitDiscount": 0.1,
     "vacantPenalty": -0.15
    },
    "spymaster": {
     "name": "หัวหน้าสายลับ",
     "spyBonus": 0.15,
     "freeScoutsPerYear": 1,
     "vacantSpyVuln": 0.15
    }
   },
   "assassinate": {
    "name": "ลอบสังหารที่ปรึกษา",
    "goldCost": 90,
    "baseChance": 0.4,
    "failDetectChance": 0.6,
    "failRelationPenalty": -40
   }
  },
  "throneCoalition": {
   "threatWeight": 50,
   "infightReduction": 0.6,
   "easyScale": 0.5,
   "supplyCutBonus": 20
  }
 }
};
