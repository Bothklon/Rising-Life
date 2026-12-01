// ไฟล์นี้สร้างอัตโนมัติจาก docs/dusk_of_crowns_data.json — แก้ที่ JSON แล้วรัน node tools/build-data.js
'use strict';
const DATA = {
 "meta": {
  "titleTh": "ศึกชิงบัลลังก์อัสดง",
  "titleEn": "Dusk of Crowns",
  "saveVersion": 2,
  "maxYears": 12,
  "maxTurns": 48,
  "apPerTurn": 3,
  "throneWinSeasons": 6,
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
  "introLore": "กษัตริย์โซลารัสที่ 4 สิ้นพระชนม์กลางฤดูหนาวโดยไร้รัชทายาท นครหลวงอัสดงว่างลง ห้าเผ่าพันธุ์ — มนุษย์ ออร์ค คนตาย คนแคระแห่งขุนเขา และเอลฟ์ — ต่างยกทัพมาชิงบัลลังก์ก่อนที่ฤดูหนาวครั้งใหม่จะมาเยือน",
  "gameVersion": "2.0.0",
  "conquestCityGoal": 11,
  "mapLabelNote": "mapNodes[].label = { anchor: start|middle|end, dx, dy } เลื่อนป้ายชื่อ/รายได้ของโหนดที่ซ้อนกับโหนดข้างเคียง (หน่วยกระดาน) · ตรวจด้วย tools/test-map.js"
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
   "nameTh": "ร้อน",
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
   "nameTh": "หนาว",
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
   "defaultUnit": "vanguard",
   "goldCost": 40,
   "foodCost": 15,
   "troopsGain": 80,
   "unrestDelta": 10,
   "note": "goldCost/foodCost/troopsGain = ค่าของ vanguard (ไว้ให้หน้าจอเดิมอ่าน) ค่าจริงคิดจาก DATA.units × traits"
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
  },
  "mercenaries": {
   "id": "mercenaries",
   "apCost": 0,
   "goldCost": 90,
   "units": {
    "vanguard": 40,
    "raider": 30,
    "ranged": 30
   },
   "troops": 100,
   "contractSeasons": 3,
   "upkeepGold": 15
  },
  "doctrine": {
   "ap": 0,
   "influenceCost": 25,
   "maxPerGame": 1
  },
  "ritual": {
   "ap": 1
  }
 },
 "factions": [
  {
   "id": "human",
   "nameTh": "ภาคีมนุษย์",
   "nameEn": "Realm of Men",
   "bodyType": "standard",
   "emblemKey": "star",
   "palette": {
    "primary": "#2B5B84",
    "secondary": "#A63429",
    "trim": "#D4AF37"
   },
   "traits": {
    "maxAlliances": 3,
    "decreeCooldown": 3,
    "heroCrossBranchPenalty": false,
    "recruitGoldMult": 1,
    "recruitCountMult": 1,
    "foodUpkeepMult": 1,
    "unrestDecayPerTurn": 5,
    "raceTags": [
     "living",
     "human"
    ]
   },
   "starterHero": {
    "id": "human_starter_heir",
    "nameTh": "ลอร์ดผู้สืบทอดแห่งภาคี",
    "unique": true,
    "baseSkills": [
     {
      "stat": "hero.moraleAnchor",
      "value": 0.5
     },
     {
      "stat": "hero.armyAtkMult",
      "value": 0.08
     }
    ],
    "defaultGear": {
     "helm": "helm_steel_circlet",
     "armor": "armor_royal_tunic",
     "weapon": "wpn_longsword",
     "offhand": "shield_heater",
     "back": "banner_standard_cape"
    }
   },
   "doctrineUnlockCost": {
    "influence": 25,
    "ap": 0
   },
   "doctrines": [
    {
     "id": "human_iron",
     "tier": 1,
     "nameTh": "สายเหล็กกล้า",
     "modifiers": [
      {
       "stat": "tactic.assault",
       "op": "add",
       "value": 0.1
      },
      {
       "stat": "tactic.hold",
       "op": "add",
       "value": 0.15
      },
      {
       "stat": "capture.unrest",
       "op": "set",
       "value": 25
      }
     ],
     "unlockUnit": "human_iron_knight",
     "unlockHero": {
      "id": "human_hero_iron",
      "nameTh": "ผู้บัญชาการเกราะเหล็ก",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.armyDefMult",
        "value": 0.12
       }
      ]
     },
     "unlockGear": [
      "helm_great",
      "armor_full_plate",
      "shield_kite",
      "wpn_greatsword"
     ],
     "nextTierIds": []
    },
    {
     "id": "human_blackpowder",
     "tier": 1,
     "nameTh": "สายดินปืน",
     "modifiers": [
      {
       "stat": "tactic.siege",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "siege.wallBreakChance",
       "op": "add",
       "value": 0.35
      },
      {
       "stat": "economy.goldIncomeMult",
       "op": "add",
       "value": 0.1
      }
     ],
     "unlockUnit": "human_musketeer",
     "unlockHero": {
      "id": "human_hero_gunner",
      "nameTh": "นายพลปืนใหญ่",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.siegeBonus",
        "value": 0.15
       }
      ]
     },
     "unlockGear": [
      "helm_plumed_hat",
      "armor_cuirass",
      "wpn_flintlock",
      "banner_cog"
     ],
     "nextTierIds": []
    },
    {
     "id": "human_faith_arcana",
     "tier": 1,
     "nameTh": "สายศรัทธาและอาคม",
     "modifiers": [
      {
       "stat": "espionage.defense",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "region.unrestDecay",
       "op": "add",
       "value": 3
      },
      {
       "stat": "combat.vsUndead",
       "op": "add",
       "value": 0.15
      }
     ],
     "ritual": {
      "id": "ritual_purify",
      "nameTh": "เปลวเพลิงชำระล้าง",
      "costInfluence": 20,
      "cooldown": 3,
      "targetType": "own_region",
      "effects": [
       {
        "type": "regionUnrest",
        "amount": -25
       },
       {
        "type": "regionDefBuff",
        "amount": 0.2,
        "duration": 2
       }
      ]
     },
     "unlockUnit": "human_battle_mage",
     "unlockHero": {
      "id": "human_hero_inquisitor",
      "nameTh": "ผู้พิพากษาอาคม",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.espionageDef",
        "value": 0.15
       }
      ]
     },
     "unlockGear": [
      "helm_inquisitor",
      "armor_vestment",
      "wpn_war_staff",
      "banner_censer"
     ],
     "nextTierIds": []
    }
   ],
   "aiProfile": {
    "aggression": 0.55,
    "defense": 0.6,
    "diplomacy": 0.75,
    "intrigue": 0.35,
    "doctrineWeights": {
     "human_iron": 0.4,
     "human_blackpowder": 0.35,
     "human_faith_arcana": 0.25
    },
    "personality": "นักการทูตผู้ยึดหลัก",
    "betrayal": 0.1,
    "tactics": {
     "attack": {
      "assault": 0.35,
      "flank": 0.45,
      "siege": 0.2
     },
     "defense": {
      "hold": 0.55,
      "ambush": 0.35,
      "scorched": 0.1
     },
     "note": "สมดุล ชอบปักหลักป้องกันเมืองหลวง",
     "readRatio": {
      "threshold": 1.6,
      "above": {
       "assault": 0.25
      },
      "below": {
       "flank": 0.2
      }
     }
    }
   },
   "shortName": "มนุษย์",
   "color": "#2B5B84",
   "leaderName": "ลอร์ดผู้สืบทอดแห่งภาคี",
   "motto": "โล่เดียวกัน ธงเดียวกัน",
   "lore": "ทายาทราชวงศ์เก่าที่รวมแคว้นมนุษย์ไว้ใต้ธงดาวทอง เชื่อว่าบัลลังก์อัสดงคือมรดกที่ต้องทวงคืน",
   "traitSummary": "พันธมิตรได้ 3 · โองการคูลดาวน์ 3 ฤดู",
   "isPlayable": true,
   "chartStyle": {
    "color": "#5B9BD5",
    "dash": ""
   },
   "successorNames": [
    "ลอร์ดอัลริก",
    "เลดี้อิซาเบล",
    "เจ้าชายเอเดรียน",
    "เลดี้เอเลนอร์"
   ]
  },
  {
   "id": "orc",
   "nameTh": "ชนเผ่าเขี้ยวอสูร",
   "nameEn": "Ironfang Horde",
   "bodyType": "bulky",
   "emblemKey": "fang",
   "palette": {
    "primary": "#8C2318",
    "secondary": "#262322",
    "trim": "#D9CDB8"
   },
   "traits": {
    "maxAlliances": 2,
    "decreeCooldown": 4,
    "plunderGoldMultBonus": 0.5,
    "plunderFoodBonus": 25,
    "winAttackBuffNextTurn": 0.1,
    "unrestDecayPerTurn": 3,
    "idleDesertRate": 0.05,
    "recruitGoldMult": 1,
    "recruitCountMult": 1,
    "foodUpkeepMult": 1,
    "raceTags": [
     "living",
     "greenskin"
    ]
   },
   "starterHero": {
    "id": "orc_starter_warlord",
    "nameTh": "ขุนศึกใหญ่แห่งเขี้ยวอสูร",
    "unique": true,
    "baseSkills": [
     {
      "stat": "hero.armyAtkMult",
      "value": 0.1
     }
    ],
    "defaultGear": {
     "helm": "helm_raw_hide",
     "armor": "armor_studded_hide",
     "weapon": "wpn_crude_axe",
     "offhand": "shield_wood_spike",
     "back": "banner_bone_cape"
    }
   },
   "doctrineUnlockCost": {
    "influence": 25,
    "ap": 0
   },
   "doctrines": [
    {
     "id": "orc_ironjaw",
     "tier": 1,
     "nameTh": "สายเขี้ยวเหล็ก",
     "modifiers": [
      {
       "stat": "tactic.assault",
       "op": "add",
       "value": 0.15
      },
      {
       "stat": "siege.wallDamage",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "capture.wallLossChance",
       "op": "set",
       "value": 0.75
      }
     ],
     "unlockUnit": "orc_ironjaw_brute",
     "unlockHero": {
      "id": "orc_hero_ironjaw",
      "nameTh": "จอมทัพเขี้ยวเหล็ก",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.armyAtkMult",
        "value": 0.12
       }
      ]
     },
     "unlockGear": [
      "helm_iron_jaw",
      "armor_spiked_pauldron",
      "shield_iron_spike",
      "wpn_great_cleaver"
     ],
     "nextTierIds": []
    },
    {
     "id": "orc_raiders",
     "tier": 1,
     "nameTh": "สายกองโจร",
     "modifiers": [
      {
       "stat": "tactic.flank",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "plunder.goldMult",
       "op": "add",
       "value": 0.25
      },
      {
       "stat": "plunder.foodBonus",
       "op": "add",
       "value": 20
      }
     ],
     "unlockUnit": "orc_wolf_raider",
     "unlockHero": {
      "id": "orc_hero_raider",
      "nameTh": "หัวหน้าฝูงหมาป่าล่าเหยื่อ",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.flankBonus",
        "value": 0.15
       }
      ]
     },
     "unlockGear": [
      "helm_horned_pelt",
      "armor_wolf_hide",
      "wpn_twin_choppas",
      "banner_wolf_totem"
     ],
     "nextTierIds": []
    },
    {
     "id": "orc_blood_shaman",
     "tier": 1,
     "nameTh": "สายหมอผีชาแมน",
     "modifiers": [
      {
       "stat": "combat.magicPenetration",
       "op": "add",
       "value": 0.25
      },
      {
       "stat": "capture.unrestBonus",
       "op": "add",
       "value": 10
      }
     ],
     "ritual": {
      "id": "ritual_blood_frenzy",
      "nameTh": "ปลุกเลือดคลั่ง",
      "costInfluence": 20,
      "cooldown": 3,
      "targetType": "own_region",
      "effects": [
       {
        "type": "regionAtkBuff",
        "amount": 0.25,
        "duration": 1
       },
       {
        "type": "regionUnrest",
        "amount": 15
       }
      ]
     },
     "unlockUnit": "orc_blood_shaman",
     "unlockHero": {
      "id": "orc_hero_shaman",
      "nameTh": "มหาชาแมนโลหิต",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.magicBonus",
        "value": 0.15
       }
      ]
     },
     "unlockGear": [
      "helm_skull_mask",
      "armor_shaman_mantle",
      "wpn_totem_staff",
      "banner_spirit_torch"
     ],
     "nextTierIds": []
    }
   ],
   "aiProfile": {
    "aggression": 0.9,
    "defense": 0.25,
    "diplomacy": 0.25,
    "intrigue": 0.2,
    "doctrineWeights": {
     "orc_ironjaw": 0.4,
     "orc_raiders": 0.35,
     "orc_blood_shaman": 0.25
    },
    "personality": "นักล่าเลือดร้อน",
    "betrayal": 0.25,
    "tactics": {
     "attack": {
      "assault": 0.6,
      "flank": 0.3,
      "siege": 0.1
     },
     "defense": {
      "hold": 0.3,
      "ambush": 0.6,
      "scorched": 0.1
     },
     "note": "ชอบโหมตีและซุ่มตีสวน"
    }
   },
   "shortName": "ออร์ค",
   "color": "#8C2318",
   "leaderName": "ขุนศึกใหญ่แห่งเขี้ยวอสูร",
   "motto": "เลือดคือภาษี เขี้ยวคือกฎหมาย",
   "lore": "ฝูงชนเผ่าที่รวมกันได้เพราะขุนศึกผู้แข็งแกร่งที่สุด จะแตกฉานทันทีที่หยุดรบ",
   "traitSummary": "ปล้นทอง ×1.5 เสบียง +25 · ชนะแล้วบุก +10% ฤดูถัดไป · ไม่บุกเลย ทหารหนีทัพ 5%",
   "isPlayable": true,
   "chartStyle": {
    "color": "#E0503F",
    "dash": ""
   },
   "successorNames": [
    "ขุนศึกกรอมม์",
    "นางพญาอูร์ซา",
    "หัวหน้าโกรธาค",
    "ขุนศึกมอร์กา"
   ]
  },
  {
   "id": "undead",
   "nameTh": "อาณาจักรคนตาย",
   "nameEn": "Undead Legions",
   "bodyType": "gaunt",
   "emblemKey": "skull",
   "palette": {
    "primary": "#4A3259",
    "secondary": "#36393F",
    "trim": "#9BD4E4"
   },
   "traits": {
    "maxAlliances": 1,
    "decreeCooldown": 4,
    "foodUpkeepMult": 0,
    "immuneToStarvation": true,
    "immuneToDesertion": true,
    "raiseDeadBaseRate": 0.15,
    "recruitGoldMult": 1.25,
    "recruitCountMult": 1,
    "unrestDecayPerTurn": 5,
    "goldUpkeepMult": 1.5,
    "raceTags": [
     "undead"
    ]
   },
   "starterHero": {
    "id": "undead_starter_fallen_lord",
    "nameTh": "ขุนพลผู้ล่วงลับแห่งอาณาจักรคนตาย",
    "unique": true,
    "baseSkills": [
     {
      "stat": "undead.raiseRateBonus",
      "value": 0.1
     }
    ],
    "defaultGear": {
     "helm": "helm_rusted_crest",
     "armor": "armor_tattered_plate",
     "weapon": "wpn_rusted_blade",
     "offhand": "shield_broken_kite",
     "back": "banner_tattered_cape"
    }
   },
   "doctrineUnlockCost": {
    "influence": 25,
    "ap": 0
   },
   "doctrines": [
    {
     "id": "undead_bone_legion",
     "tier": 1,
     "nameTh": "สายกองทัพโครงกระดูก",
     "modifiers": [
      {
       "stat": "tactic.hold",
       "op": "add",
       "value": 0.15
      },
      {
       "stat": "combat.damageTakenMult",
       "op": "add",
       "value": -0.1
      },
      {
       "stat": "undead.raiseRateBonus",
       "op": "add",
       "value": 0.1
      }
     ],
     "unlockUnit": "undead_bone_guard",
     "unlockHero": {
      "id": "undead_hero_bone_lord",
      "nameTh": "ลอร์ดกระดูกนิรันดร์",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.armyDefMult",
        "value": 0.12
       }
      ]
     },
     "unlockGear": [
      "helm_bone_crown",
      "armor_rib_plate",
      "shield_crypt",
      "wpn_grave_greatsword"
     ],
     "nextTierIds": []
    },
    {
     "id": "undead_necromancy",
     "tier": 1,
     "nameTh": "สายเนโครแมนซี",
     "modifiers": [
      {
       "stat": "combat.magicPenetration",
       "op": "add",
       "value": 0.25
      },
      {
       "stat": "espionage.chanceBonus",
       "op": "add",
       "value": 0.15
      }
     ],
     "ritual": {
      "id": "ritual_plague_curse",
      "nameTh": "คำสาปโรคร้าย",
      "costInfluence": 20,
      "cooldown": 3,
      "targetType": "enemy_region",
      "effects": [
       {
        "type": "regionFoodLoss",
        "amount": 35
       },
       {
        "type": "regionUnrest",
        "amount": 20
       }
      ]
     },
     "unlockUnit": "undead_necromancer",
     "unlockHero": {
      "id": "undead_hero_necromancer",
      "nameTh": "จอมเวทเนโครอาวุโส",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.magicBonus",
        "value": 0.15
       }
      ]
     },
     "unlockGear": [
      "helm_lich_hood",
      "armor_necromancer_robe",
      "wpn_soul_staff",
      "banner_soul_lantern"
     ],
     "nextTierIds": []
    },
    {
     "id": "undead_wraith",
     "tier": 1,
     "nameTh": "สายวิญญาณอาฆาต",
     "modifiers": [
      {
       "stat": "tactic.flank",
       "op": "add",
       "value": 0.15
      },
      {
       "stat": "tactic.ambush",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "movement.terrainPenaltyIgnore",
       "op": "set",
       "value": true
      }
     ],
     "unlockUnit": "undead_wraith_blade",
     "unlockHero": {
      "id": "undead_hero_wraith",
      "nameTh": "แม่ทัพวิญญาณอาฆาต",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.ambushBonus",
        "value": 0.15
       }
      ]
     },
     "unlockGear": [
      "helm_wraith_mask",
      "armor_spectral_shroud",
      "wpn_wraith_scythe",
      "banner_tattered_wraith"
     ],
     "nextTierIds": []
    }
   ],
   "aiProfile": {
    "aggression": 0.65,
    "defense": 0.7,
    "diplomacy": 0.15,
    "intrigue": 0.45,
    "doctrineWeights": {
     "undead_bone_legion": 0.4,
     "undead_necromancy": 0.3,
     "undead_wraith": 0.3
    },
    "personality": "เงาเย็นชาที่ไม่เจรจา",
    "betrayal": 0.3,
    "tactics": {
     "attack": {
      "assault": 0.4,
      "flank": 0.2,
      "siege": 0.4
     },
     "defense": {
      "hold": 0.6,
      "ambush": 0.3,
      "scorched": 0.1
     },
     "note": "ล้อมช้า ๆ ให้ศพสะสม",
     "seasonAttackMult": {
      "autumn": {
       "siege": 2.5
      }
     }
    }
   },
   "shortName": "คนตาย",
   "color": "#4A3259",
   "leaderName": "ขุนพลผู้ล่วงลับแห่งอาณาจักรคนตาย",
   "motto": "ความตายคือการเกณฑ์ทหารครั้งสุดท้าย",
   "lore": "กองทัพไร้วิญญาณจากสุสานทมิฬ ไม่กิน ไม่หนี และลุกขึ้นใหม่จากซากของทุกสนามรบ",
   "traitSummary": "ไม่กินเสบียง ไม่หนีทัพ · ปลุกศพ 15% ของผู้ตายในศึก · เกณฑ์แพงขึ้น 25% · ค่าบำรุงทอง ×1.5",
   "isPlayable": true,
   "chartStyle": {
    "color": "#C9A8F2",
    "dash": "2 3"
   },
   "successorNames": [
    "ลอร์ดมอร์เทน",
    "ราชินีศพเวสเปอร์",
    "ขุนพลกรีฟ",
    "ลิชอาซาเรล"
   ]
  },
  {
   "id": "dwarf",
   "nameTh": "กลุ่มอาณาจักรขุนเขา",
   "nameEn": "Ironhold Clans",
   "bodyType": "stout",
   "emblemKey": "anvil",
   "palette": {
    "primary": "#B85A2A",
    "secondary": "#4A3525",
    "trim": "#E5B84B"
   },
   "traits": {
    "maxAlliances": 2,
    "decreeCooldown": 4,
    "wallUpgradeCostMult": 0.75,
    "gearCraftCostMult": 0.7,
    "magicDamageTakenMult": 0.8,
    "recruitGoldMult": 1,
    "recruitCountMult": 0.8,
    "foodUpkeepMult": 1,
    "unrestDecayPerTurn": 5,
    "raceTags": [
     "living",
     "dwarf"
    ]
   },
   "starterHero": {
    "id": "dwarf_starter_high_king",
    "nameTh": "กษัตริย์ขุนเขาแห่งกลุ่มอาณาจักร",
    "unique": true,
    "baseSkills": [
     {
      "stat": "hero.armyDefMult",
      "value": 0.1
     }
    ],
    "defaultGear": {
     "helm": "helm_iron_cap",
     "armor": "armor_chain_tunic",
     "weapon": "wpn_smith_hammer",
     "offhand": "shield_round_iron",
     "back": "banner_clan_cloak"
    }
   },
   "doctrineUnlockCost": {
    "influence": 25,
    "ap": 0
   },
   "doctrines": [
    {
     "id": "dwarf_iron_bastion",
     "tier": 1,
     "nameTh": "สายป้อมปราการเหล็กกล้า",
     "modifiers": [
      {
       "stat": "tactic.hold",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "wall.defenseBonus",
       "op": "add",
       "value": 0.25
      },
      {
       "stat": "combat.defenseDamageTakenMult",
       "op": "add",
       "value": -0.15
      }
     ],
     "unlockUnit": "dwarf_ironbreaker",
     "unlockHero": {
      "id": "dwarf_hero_bastion",
      "nameTh": "ผู้พิทักษ์ป้อมขุนเขา",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.armyDefMult",
        "value": 0.14
       }
      ]
     },
     "unlockGear": [
      "helm_bastion_crown",
      "armor_bastion_plate",
      "shield_tower_dwarf",
      "wpn_war_maul"
     ],
     "nextTierIds": []
    },
    {
     "id": "dwarf_runesmith",
     "tier": 1,
     "nameTh": "สายช่างกลและปืนใหญ่ขุนเขา",
     "modifiers": [
      {
       "stat": "tactic.siege",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "combat.armorPierceBonus",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "economy.goldIncomeMult",
       "op": "add",
       "value": 0.1
      }
     ],
     "ritual": {
      "id": "ritual_rune_ward",
      "nameTh": "ตีตรารูนพิทักษ์",
      "costInfluence": 20,
      "cooldown": 3,
      "targetType": "own_region",
      "effects": [
       {
        "type": "regionDefBuff",
        "amount": 0.2,
        "duration": 2
       },
       {
        "type": "regionAtkBuff",
        "amount": 0.2,
        "duration": 1
       }
      ]
     },
     "unlockUnit": "dwarf_thunderer",
     "unlockHero": {
      "id": "dwarf_hero_runesmith",
      "nameTh": "ปรมาจารย์ช่างกลรูน",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.siegeBonus",
        "value": 0.15
       }
      ]
     },
     "unlockGear": [
      "helm_engineer_goggles",
      "armor_tinker_rig",
      "wpn_heavy_cannon",
      "banner_rune_gear"
     ],
     "nextTierIds": []
    },
    {
     "id": "dwarf_slayer",
     "tier": 1,
     "nameTh": "สายนักรบสาบานเลือด",
     "modifiers": [
      {
       "stat": "tactic.assault",
       "op": "add",
       "value": 0.15
      },
      {
       "stat": "combat.vsHeavyAndHero",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "unit.immuneToDesertion",
       "op": "set",
       "value": true
      }
     ],
     "unlockUnit": "dwarf_slayer",
     "unlockHero": {
      "id": "dwarf_hero_slayer",
      "nameTh": "จอมนักล่าสาบานเลือด",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.armyAtkMult",
        "value": 0.14
       }
      ]
     },
     "unlockGear": [
      "helm_slayer_crest",
      "armor_slayer_harness",
      "wpn_twin_runeblade",
      "banner_slayer_oath"
     ],
     "nextTierIds": []
    }
   ],
   "aiProfile": {
    "aggression": 0.45,
    "defense": 0.85,
    "diplomacy": 0.55,
    "intrigue": 0.2,
    "doctrineWeights": {
     "dwarf_iron_bastion": 0.4,
     "dwarf_runesmith": 0.35,
     "dwarf_slayer": 0.25
    },
    "personality": "ผู้พิทักษ์หัวแข็ง",
    "betrayal": 0.08,
    "tactics": {
     "attack": {
      "assault": 0.3,
      "flank": 0.2,
      "siege": 0.5
     },
     "defense": {
      "hold": 0.75,
      "ambush": 0.2,
      "scorched": 0.05
     },
     "note": "ปักหลักหลังกำแพงเกือบตลอด",
     "noWallStance": "ambush"
    }
   },
   "shortName": "ขุนเขา",
   "color": "#B85A2A",
   "leaderName": "กษัตริย์ขุนเขาแห่งกลุ่มอาณาจักร",
   "motto": "หินไม่เคยลืม",
   "lore": "ตระกูลช่างตีเหล็กใต้ภูผา ป้อมของพวกเขาไม่เคยแตก และไม่เคยลืมหนี้แค้น",
   "traitSummary": "กำแพงถูกลง 25% · เวทมนตร์ทำร้ายลดลง 20% · เกณฑ์ได้ทีละ 80%",
   "isPlayable": true,
   "chartStyle": {
    "color": "#E3A866",
    "dash": "7 4"
   },
   "successorNames": [
    "ราชาบรอมมิร์",
    "นางพญาเฮลกา",
    "ขุนค้อนทอริน",
    "ราชาดูริน"
   ],
   "territory": {
    "color": "#C8631A",
    "op": 0.5
   }
  },
  {
   "id": "elf",
   "nameTh": "ภาคีพงไพรและมหาเวท",
   "nameEn": "Highborn & Sylvan Elves",
   "bodyType": "sleek",
   "emblemKey": "leaf_star",
   "palette": {
    "primary": "#236B4E",
    "secondary": "#F2EAD3",
    "trim": "#D9B85C"
   },
   "traits": {
    "maxAlliances": 2,
    "decreeCooldown": 4,
    "visionTierBonus": 1,
    "scoutDurationBonus": 1,
    "tacticAmbushBonus": 0.15,
    "recruitGoldMult": 1.15,
    "recruitCountMult": 0.75,
    "foodUpkeepMult": 1,
    "unrestDecayPerTurn": 5,
    "raceTags": [
     "living",
     "elf"
    ]
   },
   "starterHero": {
    "id": "elf_starter_warden",
    "nameTh": "ผู้พิทักษ์แห่งพงไพรโบราณ",
    "unique": true,
    "baseSkills": [
     {
      "stat": "hero.ambushBonus",
      "value": 0.1
     }
    ],
    "defaultGear": {
     "helm": "helm_sylvan_hood",
     "armor": "armor_leaf_cloak",
     "weapon": "wpn_elven_bow",
     "offhand": "shield_sylvan_buckler",
     "back": "banner_leaf_mantle"
    }
   },
   "doctrineUnlockCost": {
    "influence": 25,
    "ap": 0
   },
   "doctrines": [
    {
     "id": "elf_waywatcher",
     "tier": 1,
     "nameTh": "สายพลธนูพงไพร",
     "modifiers": [
      {
       "stat": "tactic.ambush",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "unit.rangedAtkBonus",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "defense.rangedVolley",
       "op": "set",
       "value": true
      }
     ],
     "unlockUnit": "elf_waywatcher",
     "unlockHero": {
      "id": "elf_hero_waywatcher",
      "nameTh": "จอมธนูเนตรเหยี่ยว",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.rangedBonus",
        "value": 0.15
       }
      ]
     },
     "unlockGear": [
      "helm_waywatcher_hood",
      "armor_ranger_leathers",
      "wpn_star_longbow",
      "banner_star_quiver"
     ],
     "nextTierIds": []
    },
    {
     "id": "elf_high_arcana",
     "tier": 1,
     "nameTh": "สายมหาเวทชั้นสูง",
     "modifiers": [
      {
       "stat": "unit.magicAtkBonus",
       "op": "add",
       "value": 0.25
      },
      {
       "stat": "espionage.chanceBonus",
       "op": "add",
       "value": 0.15
      }
     ],
     "ritual": {
      "id": "ritual_sylvan_tempest",
      "nameTh": "พายุพฤกษาและอาคม",
      "costInfluence": 20,
      "cooldown": 3,
      "targetType": "enemy_region",
      "effects": [
       {
        "type": "regionTroopsPercent",
        "amount": -0.15
       },
       {
        "type": "regionDefBuff",
        "amount": -0.2,
        "duration": 1
       }
      ]
     },
     "unlockUnit": "elf_arcanist",
     "unlockHero": {
      "id": "elf_hero_arcanist",
      "nameTh": "มหาจอมเวทพงไพร",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.magicBonus",
        "value": 0.15
       }
      ]
     },
     "unlockGear": [
      "helm_archmage_circlet",
      "armor_arcane_robes",
      "wpn_crystal_staff",
      "banner_arcane_sigil"
     ],
     "nextTierIds": []
    },
    {
     "id": "elf_wardancer",
     "tier": 1,
     "nameTh": "สายนักดาบระบำคมมีด",
     "modifiers": [
      {
       "stat": "tactic.flank",
       "op": "add",
       "value": 0.2
      },
      {
       "stat": "tactic.assault",
       "op": "add",
       "value": 0.15
      },
      {
       "stat": "combat.evasionChance",
       "op": "add",
       "value": 0.1
      }
     ],
     "unlockUnit": "elf_wardancer",
     "unlockHero": {
      "id": "elf_hero_wardancer",
      "nameTh": "ปรมาจารย์ระบำคมมีด",
      "unique": true,
      "baseSkills": [
       {
        "stat": "hero.flankBonus",
        "value": 0.15
       }
      ]
     },
     "unlockGear": [
      "helm_dancer_crest",
      "armor_wardancer_mail",
      "wpn_twin_blades",
      "banner_dance_ribbon"
     ],
     "nextTierIds": []
    }
   ],
   "aiProfile": {
    "aggression": 0.5,
    "defense": 0.55,
    "diplomacy": 0.6,
    "intrigue": 0.65,
    "doctrineWeights": {
     "elf_waywatcher": 0.4,
     "elf_high_arcana": 0.35,
     "elf_wardancer": 0.25
    },
    "personality": "นักวางกลจากเงาไม้",
    "betrayal": 0.18,
    "tactics": {
     "attack": {
      "assault": 0.2,
      "flank": 0.55,
      "siege": 0.25
     },
     "defense": {
      "hold": 0.25,
      "ambush": 0.6,
      "scorched": 0.15
     },
     "note": "ชอบซุ่มตีสวนและตีโอบ",
     "desperateStance": {
      "threatRatio": 2,
      "stance": "scorched",
      "add": 0.5
     }
    }
   },
   "shortName": "เอลฟ์",
   "color": "#236B4E",
   "leaderName": "ผู้พิทักษ์แห่งพงไพรโบราณ",
   "motto": "ป่ามองเห็นทุกสิ่ง",
   "lore": "ภาคีเอลฟ์ชั้นสูงและพงไพรที่ซ่อนตัวในป่าหมอก มองเห็นศัตรูก่อนที่ศัตรูจะรู้ตัว",
   "traitSummary": "มองไกลขึ้น 1 ขั้น · สอดแนมนานขึ้น 1 ฤดู · ซุ่มตีสวน +15% · เกณฑ์ได้ทีละ 75%",
   "isPlayable": true,
   "chartStyle": {
    "color": "#4FBF8A",
    "dash": ""
   },
   "successorNames": [
    "เจ้าชายแอเลียน",
    "เลดี้ไซลิเอล",
    "ผู้พิทักษ์เธลลอน",
    "เลดี้นิมเรล"
   ]
  }
 ],
 "neutralFactions": {
  "neutral_royal": {
   "id": "neutral_royal",
   "nameTh": "องครักษ์หลวง",
   "color": "#D4A017",
   "edge": "#7A5600",
   "emblemKey": "tower"
  },
  "neutral_lord": {
   "id": "neutral_lord",
   "nameTh": "ลอร์ดอิสระ",
   "color": "#847B6E",
   "edge": "#4A443C",
   "emblemKey": "banner",
   "territory": {
    "color": "#8C877D",
    "op": 0.3
   }
  }
 },
 "neutralOwnerAlias": {
  "neutral": {
   "throne": "neutral_royal",
   "default": "neutral_lord"
  }
 },
 "units": {
  "vanguard": {
   "nameTh": "ทหารราบแนวหน้า",
   "isBase": true,
   "recruitCount": 80,
   "goldCost": 40,
   "foodCost": 15,
   "goldUpkeep": 0.05,
   "foodUpkeep": 0.1,
   "atk": 1,
   "def": 1.15,
   "tags": [
    "infantry"
   ],
   "frontlineWeight": 1.5
  },
  "raider": {
   "nameTh": "หน่วยจู่โจมเร็ว",
   "isBase": true,
   "recruitCount": 60,
   "goldCost": 45,
   "foodCost": 20,
   "goldUpkeep": 0.07,
   "foodUpkeep": 0.12,
   "atk": 1.25,
   "def": 0.85,
   "tags": [
    "raider"
   ],
   "frontlineWeight": 1.1
  },
  "ranged": {
   "nameTh": "พลยิงระยะไกล",
   "isBase": true,
   "recruitCount": 60,
   "goldCost": 45,
   "foodCost": 15,
   "goldUpkeep": 0.06,
   "foodUpkeep": 0.1,
   "atk": 1.15,
   "def": 0.9,
   "tags": [
    "ranged"
   ],
   "frontlineWeight": 0.5
  },
  "human_iron_knight": {
   "nameTh": "อัศวินเกราะเหล็ก",
   "faction": "human",
   "doctrine": "human_iron",
   "recruitCount": 40,
   "goldCost": 70,
   "foodCost": 25,
   "goldUpkeep": 0.12,
   "foodUpkeep": 0.15,
   "atk": 1.6,
   "def": 1.85,
   "tags": [
    "heavy",
    "infantry"
   ],
   "frontlineWeight": 1.2
  },
  "human_musketeer": {
   "nameTh": "พลปืนคาบศิลา",
   "faction": "human",
   "doctrine": "human_blackpowder",
   "recruitCount": 40,
   "goldCost": 80,
   "foodCost": 15,
   "goldUpkeep": 0.15,
   "foodUpkeep": 0.1,
   "atk": 1.85,
   "def": 0.8,
   "tags": [
    "gunpowder",
    "armor_pierce"
   ],
   "frontlineWeight": 0.5
  },
  "human_battle_mage": {
   "nameTh": "นักรบศรัทธาและอาคม",
   "faction": "human",
   "doctrine": "human_faith_arcana",
   "recruitCount": 40,
   "goldCost": 75,
   "foodCost": 20,
   "goldUpkeep": 0.1,
   "foodUpkeep": 0.12,
   "atk": 1.55,
   "def": 1.45,
   "tags": [
    "magic",
    "fearless"
   ],
   "frontlineWeight": 0.8
  },
  "orc_ironjaw_brute": {
   "nameTh": "ออร์คเกราะเหล็กหนัก",
   "faction": "orc",
   "doctrine": "orc_ironjaw",
   "recruitCount": 35,
   "goldCost": 75,
   "foodCost": 25,
   "goldUpkeep": 0.13,
   "foodUpkeep": 0.15,
   "atk": 1.85,
   "def": 1.5,
   "tags": [
    "heavy",
    "infantry"
   ],
   "frontlineWeight": 1.3
  },
  "orc_wolf_raider": {
   "nameTh": "พลขี่หมาป่าจู่โจม",
   "faction": "orc",
   "doctrine": "orc_raiders",
   "recruitCount": 45,
   "goldCost": 70,
   "foodCost": 25,
   "goldUpkeep": 0.11,
   "foodUpkeep": 0.14,
   "atk": 1.75,
   "def": 1.05,
   "tags": [
    "raider",
    "fast"
   ],
   "frontlineWeight": 1.1
  },
  "orc_blood_shaman": {
   "nameTh": "นักรบหมอผีคลั่งอาคม",
   "faction": "orc",
   "doctrine": "orc_blood_shaman",
   "recruitCount": 35,
   "goldCost": 75,
   "foodCost": 20,
   "goldUpkeep": 0.11,
   "foodUpkeep": 0.12,
   "atk": 1.7,
   "def": 1.1,
   "tags": [
    "magic",
    "frenzy"
   ],
   "frontlineWeight": 0.6
  },
  "undead_bone_guard": {
   "nameTh": "องครักษ์โครงกระดูก",
   "faction": "undead",
   "doctrine": "undead_bone_legion",
   "recruitCount": 40,
   "goldCost": 85,
   "foodCost": 0,
   "goldUpkeep": 0.13,
   "foodUpkeep": 0,
   "atk": 1.45,
   "def": 1.9,
   "tags": [
    "undead",
    "heavy",
    "infantry"
   ],
   "frontlineWeight": 1.3
  },
  "undead_necromancer": {
   "nameTh": "จอมขมังเวทปลุกศพ",
   "faction": "undead",
   "doctrine": "undead_necromancy",
   "recruitCount": 35,
   "goldCost": 90,
   "foodCost": 0,
   "goldUpkeep": 0.14,
   "foodUpkeep": 0,
   "atk": 1.65,
   "def": 1.05,
   "tags": [
    "undead",
    "magic"
   ],
   "frontlineWeight": 0.5
  },
  "undead_wraith_blade": {
   "nameTh": "ภูตวิญญาณนักล่า",
   "faction": "undead",
   "doctrine": "undead_wraith",
   "recruitCount": 40,
   "goldCost": 85,
   "foodCost": 0,
   "goldUpkeep": 0.12,
   "foodUpkeep": 0,
   "atk": 1.7,
   "def": 1.15,
   "tags": [
    "undead",
    "spectral",
    "raider"
   ],
   "frontlineWeight": 1
  },
  "dwarf_ironbreaker": {
   "nameTh": "พลเกราะเหล็กทลายทัพ",
   "faction": "dwarf",
   "doctrine": "dwarf_iron_bastion",
   "recruitCount": 35,
   "goldCost": 75,
   "foodCost": 20,
   "goldUpkeep": 0.12,
   "foodUpkeep": 0.12,
   "atk": 1.5,
   "def": 1.95,
   "tags": [
    "dwarf",
    "heavy",
    "infantry"
   ],
   "frontlineWeight": 1.3
  },
  "dwarf_thunderer": {
   "nameTh": "พลปืนหนักขุนเขา",
   "faction": "dwarf",
   "doctrine": "dwarf_runesmith",
   "recruitCount": 35,
   "goldCost": 85,
   "foodCost": 15,
   "goldUpkeep": 0.14,
   "foodUpkeep": 0.1,
   "atk": 1.85,
   "def": 0.95,
   "tags": [
    "dwarf",
    "gunpowder",
    "armor_pierce"
   ],
   "frontlineWeight": 0.5
  },
  "dwarf_slayer": {
   "nameTh": "นักรบสาบานเลือด",
   "faction": "dwarf",
   "doctrine": "dwarf_slayer",
   "recruitCount": 35,
   "goldCost": 75,
   "foodCost": 15,
   "goldUpkeep": 0.11,
   "foodUpkeep": 0.1,
   "atk": 1.9,
   "def": 1,
   "tags": [
    "dwarf",
    "frenzy",
    "anti_heavy",
    "fearless"
   ],
   "frontlineWeight": 1.2
  },
  "elf_waywatcher": {
   "nameTh": "พลธนูซุ่มยิงพงไพร",
   "faction": "elf",
   "doctrine": "elf_waywatcher",
   "recruitCount": 35,
   "goldCost": 80,
   "foodCost": 15,
   "goldUpkeep": 0.12,
   "foodUpkeep": 0.1,
   "atk": 1.85,
   "def": 0.9,
   "tags": [
    "elf",
    "ranged",
    "ambush"
   ],
   "frontlineWeight": 0.5
  },
  "elf_arcanist": {
   "nameTh": "จอมเวทชั้นสูงแห่งเอลฟ์",
   "faction": "elf",
   "doctrine": "elf_high_arcana",
   "recruitCount": 35,
   "goldCost": 85,
   "foodCost": 15,
   "goldUpkeep": 0.13,
   "foodUpkeep": 0.1,
   "atk": 1.8,
   "def": 0.95,
   "tags": [
    "elf",
    "magic"
   ],
   "frontlineWeight": 0.5
  },
  "elf_wardancer": {
   "nameTh": "นักดาบระบำคมมีด",
   "faction": "elf",
   "doctrine": "elf_wardancer",
   "recruitCount": 35,
   "goldCost": 80,
   "foodCost": 15,
   "goldUpkeep": 0.12,
   "foodUpkeep": 0.1,
   "atk": 1.85,
   "def": 1.05,
   "tags": [
    "elf",
    "flank",
    "fast"
   ],
   "frontlineWeight": 1
  }
 },
 "unitRules": {
  "counters": [
   {
    "attackerTag": "infantry",
    "defenderTag": "raider",
    "bonus": 0.45
   },
   {
    "attackerTag": "raider",
    "defenderTag": "ranged",
    "bonus": 0.45
   },
   {
    "attackerTag": "raider",
    "defenderTag": "magic",
    "bonus": 0.45
   },
   {
    "attackerTag": "ranged",
    "defenderTag": "infantry",
    "bonus": 0.45
   },
   {
    "attackerTag": "armor_pierce",
    "defenderTag": "heavy",
    "bonus": 0.45
   },
   {
    "attackerTag": "magic",
    "defenderTag": "heavy",
    "bonus": 0.45
   }
  ],
  "counterClamp": {
   "min": -0.2,
   "max": 0.25
  },
  "tacticSynergyBonus": 0.15,
  "wallPierceByTag": {
   "magic": 0.5,
   "gunpowder": 0.5
  },
  "combatRandomRange": [
   0.8,
   1.2
  ],
  "tacticSynergy": {
   "assault": [
    "infantry",
    "heavy"
   ],
   "hold": [
    "infantry",
    "heavy"
   ],
   "flank": [
    "raider",
    "fast"
   ],
   "ambush": [
    "raider",
    "fast"
   ],
   "siege": [
    "ranged",
    "gunpowder",
    "magic"
   ]
  },
  "rebelMix": {
   "vanguard": 0.6,
   "raider": 0.25,
   "ranged": 0.15
  },
  "rangedVolleyLossPerShare": 0.3,
  "vsHeavyAndHeroHeroShare": 0.5
 },
 "mapNodes": [
  {
   "id": "C00",
   "type": "city",
   "isThrone": true,
   "nameTh": "นครหลวงอัสดง",
   "owner": "neutral",
   "x": 500,
   "y": 350,
   "neighbors": [
    "N01",
    "N02",
    "N03",
    "N04",
    "LM_01"
   ],
   "baseGold": 70,
   "baseFood": 50,
   "wall": 3,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 220,
    "ranged": 120,
    "human_iron_knight": 60
   }
  },
  {
   "id": "H_CAP",
   "type": "city",
   "isCapital": "human",
   "nameTh": "นครอัศวาร",
   "owner": "human",
   "x": 120,
   "y": 330,
   "neighbors": [
    "H_SUB",
    "N01",
    "OUT_01"
   ],
   "baseGold": 45,
   "baseFood": 35,
   "wall": 2,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 160,
    "raider": 60,
    "ranged": 60
   }
  },
  {
   "id": "H_SUB",
   "type": "city",
   "nameTh": "เมืองท่าชายฝั่ง",
   "owner": "human",
   "x": 150,
   "y": 450,
   "neighbors": [
    "H_CAP",
    "OUT_01",
    "LM_02"
   ],
   "baseGold": 35,
   "baseFood": 30,
   "wall": 1,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 100,
    "raider": 40,
    "ranged": 40
   }
  },
  {
   "id": "D_CAP",
   "type": "city",
   "isCapital": "dwarf",
   "nameTh": "ป้อมขุนเขาเหล็ก",
   "owner": "dwarf",
   "x": 480,
   "y": 75,
   "neighbors": [
    "D_SUB",
    "N02",
    "OUT_02"
   ],
   "baseGold": 45,
   "baseFood": 30,
   "wall": 2,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 160,
    "raider": 40,
    "ranged": 60
   }
  },
  {
   "id": "D_SUB",
   "type": "city",
   "nameTh": "เหมืองศิลาแดง",
   "owner": "dwarf",
   "x": 330,
   "y": 110,
   "neighbors": [
    "D_CAP",
    "N01",
    "OUT_02"
   ],
   "baseGold": 40,
   "baseFood": 25,
   "wall": 1,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 100,
    "raider": 30,
    "ranged": 40
   },
   "label": {
    "anchor": "end",
    "dx": 22,
    "dy": 0
   }
  },
  {
   "id": "U_CAP",
   "type": "city",
   "isCapital": "undead",
   "nameTh": "มหาสุสานทมิฬ",
   "owner": "undead",
   "x": 850,
   "y": 150,
   "neighbors": [
    "U_SUB",
    "N03",
    "OUT_03"
   ],
   "baseGold": 50,
   "baseFood": 20,
   "wall": 2,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 180,
    "raider": 50,
    "ranged": 50
   },
   "label": {
    "anchor": "middle",
    "dx": 0,
    "dy": -104
   }
  },
  {
   "id": "U_SUB",
   "type": "city",
   "nameTh": "ทุ่งเถ้ากระดูก",
   "owner": "undead",
   "x": 730,
   "y": 110,
   "neighbors": [
    "U_CAP",
    "N02",
    "OUT_03"
   ],
   "baseGold": 40,
   "baseFood": 20,
   "wall": 1,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 110,
    "raider": 40,
    "ranged": 30
   }
  },
  {
   "id": "O_CAP",
   "type": "city",
   "isCapital": "orc",
   "nameTh": "ค่ายเขี้ยวอสูร",
   "owner": "orc",
   "x": 860,
   "y": 520,
   "neighbors": [
    "O_SUB",
    "N03",
    "OUT_04"
   ],
   "baseGold": 45,
   "baseFood": 35,
   "wall": 2,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 170,
    "raider": 70,
    "ranged": 40
   }
  },
  {
   "id": "O_SUB",
   "type": "city",
   "nameTh": "หุบเขาหินแดง",
   "owner": "orc",
   "x": 720,
   "y": 590,
   "neighbors": [
    "O_CAP",
    "N04",
    "OUT_04"
   ],
   "baseGold": 35,
   "baseFood": 30,
   "wall": 1,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 110,
    "raider": 40,
    "ranged": 30
   }
  },
  {
   "id": "E_CAP",
   "type": "city",
   "isCapital": "elf",
   "nameTh": "พฤกษานคร",
   "owner": "elf",
   "x": 160,
   "y": 580,
   "neighbors": [
    "E_SUB",
    "LM_02"
   ],
   "baseGold": 45,
   "baseFood": 35,
   "wall": 2,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 130,
    "raider": 60,
    "ranged": 80
   }
  },
  {
   "id": "E_SUB",
   "type": "city",
   "nameTh": "ป่าหมอกเงิน",
   "owner": "elf",
   "x": 300,
   "y": 610,
   "neighbors": [
    "E_CAP",
    "N04",
    "LM_02"
   ],
   "baseGold": 35,
   "baseFood": 30,
   "wall": 1,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 90,
    "raider": 40,
    "ranged": 50
   }
  },
  {
   "id": "N01",
   "type": "city",
   "nameTh": "เมืองหน้าด่านตะวันตก",
   "owner": "neutral",
   "x": 330,
   "y": 310,
   "neighbors": [
    "C00",
    "H_CAP",
    "D_SUB",
    "OUT_01",
    "OUT_02"
   ],
   "baseGold": 35,
   "baseFood": 30,
   "wall": 1,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 110,
    "raider": 40,
    "ranged": 50
   },
   "label": {
    "anchor": "start",
    "dx": -22,
    "dy": 0
   }
  },
  {
   "id": "N02",
   "type": "city",
   "nameTh": "นครหุบเขาเหนือ",
   "owner": "neutral",
   "x": 530,
   "y": 200,
   "neighbors": [
    "C00",
    "D_CAP",
    "U_SUB",
    "OUT_02",
    "OUT_03",
    "LM_01"
   ],
   "baseGold": 35,
   "baseFood": 30,
   "wall": 1,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 110,
    "raider": 40,
    "ranged": 50
   }
  },
  {
   "id": "N03",
   "type": "city",
   "nameTh": "เมืองปราการตะวันออก",
   "owner": "neutral",
   "x": 690,
   "y": 340,
   "neighbors": [
    "C00",
    "U_CAP",
    "O_CAP",
    "OUT_03",
    "OUT_04",
    "LM_01"
   ],
   "baseGold": 35,
   "baseFood": 30,
   "wall": 1,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 110,
    "raider": 40,
    "ranged": 50
   }
  },
  {
   "id": "N04",
   "type": "city",
   "nameTh": "เมืองลุ่มน้ำใต้",
   "owner": "neutral",
   "x": 480,
   "y": 510,
   "neighbors": [
    "C00",
    "O_SUB",
    "E_SUB",
    "OUT_04",
    "LM_02"
   ],
   "baseGold": 35,
   "baseFood": 30,
   "wall": 1,
   "maxWall": 3,
   "maxHeroes": 2,
   "initialUnits": {
    "vanguard": 110,
    "raider": 40,
    "ranged": 50
   }
  },
  {
   "id": "OUT_01",
   "type": "outpost",
   "nameTh": "ค่ายช่องเขามังกร",
   "owner": "neutral",
   "x": 230,
   "y": 390,
   "neighbors": [
    "H_CAP",
    "H_SUB",
    "N01",
    "LM_02"
   ],
   "baseGold": 0,
   "baseFood": 0,
   "wall": 0,
   "maxWall": 1,
   "maxHeroes": 2,
   "chokepoint": true,
   "ambushBonus": 0.1,
   "initialUnits": {}
  },
  {
   "id": "OUT_02",
   "type": "outpost",
   "nameTh": "ค่ายสะพานศิลา",
   "owner": "neutral",
   "x": 410,
   "y": 190,
   "neighbors": [
    "D_CAP",
    "D_SUB",
    "N01",
    "N02"
   ],
   "baseGold": 0,
   "baseFood": 0,
   "wall": 0,
   "maxWall": 1,
   "maxHeroes": 2,
   "chokepoint": true,
   "ambushBonus": 0.1,
   "initialUnits": {}
  },
  {
   "id": "OUT_03",
   "type": "outpost",
   "nameTh": "ค่ายช่องแคบเถ้าถ่าน",
   "owner": "neutral",
   "x": 760,
   "y": 240,
   "neighbors": [
    "U_CAP",
    "U_SUB",
    "N02",
    "N03"
   ],
   "baseGold": 0,
   "baseFood": 0,
   "wall": 0,
   "maxWall": 1,
   "maxHeroes": 2,
   "chokepoint": true,
   "ambushBonus": 0.1,
   "initialUnits": {}
  },
  {
   "id": "OUT_04",
   "type": "outpost",
   "nameTh": "ค่ายด่านหินผา",
   "owner": "neutral",
   "x": 610,
   "y": 540,
   "neighbors": [
    "O_CAP",
    "O_SUB",
    "N03",
    "N04"
   ],
   "baseGold": 0,
   "baseFood": 0,
   "wall": 0,
   "maxWall": 1,
   "maxHeroes": 2,
   "chokepoint": true,
   "ambushBonus": 0.1,
   "initialUnits": {}
  },
  {
   "id": "LM_01",
   "type": "landmark",
   "nameTh": "หอคอยเนตรนภา",
   "owner": "neutral",
   "x": 600,
   "y": 340,
   "neighbors": [
    "C00",
    "N02",
    "N03"
   ],
   "baseGold": 0,
   "baseFood": 0,
   "wall": 0,
   "maxWall": 0,
   "maxHeroes": 2,
   "landmarkEffect": {
    "type": "visionRadiusBonus",
    "value": 1
   },
   "initialUnits": {},
   "label": {
    "anchor": "middle",
    "dx": 0,
    "dy": -128
   }
  },
  {
   "id": "LM_02",
   "type": "landmark",
   "nameTh": "ท่าเรือการค้าโบราณ",
   "owner": "neutral",
   "x": 260,
   "y": 500,
   "neighbors": [
    "H_SUB",
    "E_CAP",
    "E_SUB",
    "N04",
    "OUT_01"
   ],
   "baseGold": 15,
   "baseFood": 0,
   "wall": 0,
   "maxWall": 0,
   "maxHeroes": 2,
   "landmarkEffect": {
    "type": "goldIncomeBonus",
    "value": 15
   },
   "initialUnits": {}
  }
 ],
 "diplomacyBase": {
  "human": {
   "dwarf": 0,
   "elf": 0,
   "orc": -15,
   "undead": -35
  },
  "orc": {
   "human": -15,
   "dwarf": -15,
   "elf": -15,
   "undead": -25
  },
  "undead": {
   "human": -35,
   "dwarf": -35,
   "elf": -35,
   "orc": -25
  },
  "dwarf": {
   "human": 0,
   "orc": -15,
   "elf": -15,
   "undead": -35
  },
  "elf": {
   "human": 0,
   "dwarf": -15,
   "orc": -15,
   "undead": -35
  }
 },
 "heroRules": {
  "maxPerNode": 2,
  "buffCap": 0.25,
  "desertionReduction": 0.5,
  "injuredSeasons": 3,
  "assassinatedInjuredSeasons": 4,
  "overrunLossThreshold": 0.85,
  "soloMoveAp": 1,
  "successorCost": {
   "gold": 120,
   "influence": 25,
   "ap": 0
  },
  "trophyPieces": 1,
  "ironmanAppliesTo": "player",
  "successorSkills": []
 },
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
       "factionId": "undead",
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
   "title": "แผนผังท่อระบายน้ำนครหลวงอัสดง",
   "description": "อดีตช่างหลวงผู้ตกอับแอบมาเสนอแผนที่ทางลับใต้กำแพงนครหลวงอัสดงแลกกับทองคำก้อนโต",
   "condition": {
    "type": "secretTunnelEligible",
    "minYear": 3,
    "oncePerGame": true
   },
   "choices": [
    {
     "id": "A",
     "label": "จ่ายเงินซื้อแผนที่ลับ",
     "summary": "จ่ายทอง -80, การบุกนครหลวงอัสดงครั้งถัดไปภายใน 4 ฤดูไม่คิดโบนัสกำแพง",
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
     "label": "จับส่งให้ผู้ครองนครหลวงอัสดงเอาหน้า",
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
    "atkMod": -0.1,
    "atkLossMod": 0.3,
    "defLossMod": -0.2,
    "raidCap": 0.5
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
    "allowScorched": false,
    "aiCampaign": false
   },
   "normal": {
    "aiBlunderChance": 0.1,
    "playerGraceSeasons": 0,
    "allowScorched": true,
    "aiCampaign": false
   },
   "hard": {
    "aiBlunderChance": 0,
    "playerGraceSeasons": 0,
    "allowScorched": true,
    "counterPlayerMemory": true,
    "aiCampaign": true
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
 },
 "gear": {
  "helm_steel_circlet": {
   "nameTh": "มงกุฎเหล็กกล้า",
   "slot": "helm",
   "art": "circlet",
   "faction": "human",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "armor_royal_tunic": {
   "nameTh": "เสื้อคลุมราชวงศ์",
   "slot": "armor",
   "art": "tunic",
   "faction": "human",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "wpn_longsword": {
   "nameTh": "ดาบยาว",
   "slot": "weapon",
   "art": "sword",
   "faction": "human",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "shield_heater": {
   "nameTh": "โล่ฮีตเตอร์",
   "slot": "offhand",
   "art": "heater",
   "faction": "human",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "banner_standard_cape": {
   "nameTh": "ผ้าคลุมธงประจำทัพ",
   "slot": "back",
   "art": "cape",
   "faction": "human",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "helm_great": {
   "nameTh": "หมวกเกราะเต็มหน้า",
   "slot": "helm",
   "art": "greathelm",
   "faction": "human",
   "doctrine": "human_iron",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_full_plate": {
   "nameTh": "เกราะเหล็กเต็มตัว",
   "slot": "armor",
   "art": "plate",
   "faction": "human",
   "doctrine": "human_iron",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "shield_kite": {
   "nameTh": "โล่ว่าว",
   "slot": "offhand",
   "art": "kite",
   "faction": "human",
   "doctrine": "human_iron",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_greatsword": {
   "nameTh": "ดาบใหญ่สองมือ",
   "slot": "weapon",
   "art": "greatsword",
   "faction": "human",
   "doctrine": "human_iron",
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_plumed_hat": {
   "nameTh": "หมวกขนนก",
   "slot": "helm",
   "art": "hat",
   "faction": "human",
   "doctrine": "human_blackpowder",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_cuirass": {
   "nameTh": "เกราะอกเหล็ก",
   "slot": "armor",
   "art": "cuirass",
   "faction": "human",
   "doctrine": "human_blackpowder",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_flintlock": {
   "nameTh": "ปืนคาบศิลา",
   "slot": "weapon",
   "art": "gun",
   "faction": "human",
   "doctrine": "human_blackpowder",
   "bonus": {
    "stat": "hero.siegeBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "banner_cog": {
   "nameTh": "ธงฟันเฟือง",
   "slot": "back",
   "art": "cog",
   "faction": "human",
   "doctrine": "human_blackpowder",
   "bonus": {
    "stat": "hero.siegeBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_inquisitor": {
   "nameTh": "หมวกผู้พิพากษา",
   "slot": "helm",
   "art": "mitre",
   "faction": "human",
   "doctrine": "human_faith_arcana",
   "bonus": {
    "stat": "hero.espionageDef",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_vestment": {
   "nameTh": "อาภรณ์นักบวช",
   "slot": "armor",
   "art": "robe",
   "faction": "human",
   "doctrine": "human_faith_arcana",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_war_staff": {
   "nameTh": "คทาศึก",
   "slot": "weapon",
   "art": "staff",
   "faction": "human",
   "doctrine": "human_faith_arcana",
   "bonus": {
    "stat": "hero.magicBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "banner_censer": {
   "nameTh": "กระถางกำยานศักดิ์สิทธิ์",
   "slot": "back",
   "art": "censer",
   "faction": "human",
   "doctrine": "human_faith_arcana",
   "bonus": {
    "stat": "hero.espionageDef",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_raw_hide": {
   "nameTh": "หมวกหนังดิบ",
   "slot": "helm",
   "art": "cap_fur",
   "faction": "orc",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "armor_studded_hide": {
   "nameTh": "เกราะหนังหมุด",
   "slot": "armor",
   "art": "hide",
   "faction": "orc",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "wpn_crude_axe": {
   "nameTh": "ขวานหยาบ",
   "slot": "weapon",
   "art": "axe",
   "faction": "orc",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "shield_wood_spike": {
   "nameTh": "โล่ไม้หนาม",
   "slot": "offhand",
   "art": "spike_round",
   "faction": "orc",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "banner_bone_cape": {
   "nameTh": "ผ้าคลุมกระดูก",
   "slot": "back",
   "art": "bonecape",
   "faction": "orc",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "helm_iron_jaw": {
   "nameTh": "หมวกขากรรไกรเหล็ก",
   "slot": "helm",
   "art": "jawhelm",
   "faction": "orc",
   "doctrine": "orc_ironjaw",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_spiked_pauldron": {
   "nameTh": "บ่าเกราะหนาม",
   "slot": "armor",
   "art": "pauldron",
   "faction": "orc",
   "doctrine": "orc_ironjaw",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "shield_iron_spike": {
   "nameTh": "โล่เหล็กหนาม",
   "slot": "offhand",
   "art": "spike_round",
   "faction": "orc",
   "doctrine": "orc_ironjaw",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_great_cleaver": {
   "nameTh": "มีดสับยักษ์",
   "slot": "weapon",
   "art": "cleaver",
   "faction": "orc",
   "doctrine": "orc_ironjaw",
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_horned_pelt": {
   "nameTh": "หนังสัตว์มีเขา",
   "slot": "helm",
   "art": "horned",
   "faction": "orc",
   "doctrine": "orc_raiders",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_wolf_hide": {
   "nameTh": "หนังหมาป่า",
   "slot": "armor",
   "art": "hide",
   "faction": "orc",
   "doctrine": "orc_raiders",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_twin_choppas": {
   "nameTh": "มีดสับคู่",
   "slot": "weapon",
   "art": "twin",
   "faction": "orc",
   "doctrine": "orc_raiders",
   "bonus": {
    "stat": "hero.flankBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "banner_wolf_totem": {
   "nameTh": "เสาโทเท็มหมาป่า",
   "slot": "back",
   "art": "totem",
   "faction": "orc",
   "doctrine": "orc_raiders",
   "bonus": {
    "stat": "hero.flankBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_skull_mask": {
   "nameTh": "หน้ากากกะโหลก",
   "slot": "helm",
   "art": "skullmask",
   "faction": "orc",
   "doctrine": "orc_blood_shaman",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_shaman_mantle": {
   "nameTh": "ผ้าคลุมชาแมน",
   "slot": "armor",
   "art": "mantle",
   "faction": "orc",
   "doctrine": "orc_blood_shaman",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_totem_staff": {
   "nameTh": "ไม้เท้าโทเท็ม",
   "slot": "weapon",
   "art": "staff",
   "faction": "orc",
   "doctrine": "orc_blood_shaman",
   "bonus": {
    "stat": "hero.magicBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "banner_spirit_torch": {
   "nameTh": "คบไฟวิญญาณ",
   "slot": "back",
   "art": "torch",
   "faction": "orc",
   "doctrine": "orc_blood_shaman",
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_rusted_crest": {
   "nameTh": "หมวกหงอนสนิม",
   "slot": "helm",
   "art": "crested",
   "faction": "undead",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "armor_tattered_plate": {
   "nameTh": "เกราะเหล็กผุ",
   "slot": "armor",
   "art": "plate_torn",
   "faction": "undead",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "wpn_rusted_blade": {
   "nameTh": "ดาบสนิม",
   "slot": "weapon",
   "art": "sword",
   "faction": "undead",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "shield_broken_kite": {
   "nameTh": "โล่ว่าวแตก",
   "slot": "offhand",
   "art": "kite_broken",
   "faction": "undead",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "banner_tattered_cape": {
   "nameTh": "ผ้าคลุมขาดวิ่น",
   "slot": "back",
   "art": "cape_torn",
   "faction": "undead",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "helm_bone_crown": {
   "nameTh": "มงกุฎกระดูก",
   "slot": "helm",
   "art": "crown",
   "faction": "undead",
   "doctrine": "undead_bone_legion",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_rib_plate": {
   "nameTh": "เกราะซี่โครง",
   "slot": "armor",
   "art": "ribcage",
   "faction": "undead",
   "doctrine": "undead_bone_legion",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "shield_crypt": {
   "nameTh": "โล่สุสาน",
   "slot": "offhand",
   "art": "tower",
   "faction": "undead",
   "doctrine": "undead_bone_legion",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_grave_greatsword": {
   "nameTh": "ดาบใหญ่หลุมศพ",
   "slot": "weapon",
   "art": "greatsword",
   "faction": "undead",
   "doctrine": "undead_bone_legion",
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_lich_hood": {
   "nameTh": "ฮู้ดลิช",
   "slot": "helm",
   "art": "hood",
   "faction": "undead",
   "doctrine": "undead_necromancy",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_necromancer_robe": {
   "nameTh": "เสื้อคลุมจอมเวทปลุกศพ",
   "slot": "armor",
   "art": "robe",
   "faction": "undead",
   "doctrine": "undead_necromancy",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_soul_staff": {
   "nameTh": "ไม้เท้าดวงวิญญาณ",
   "slot": "weapon",
   "art": "staff",
   "faction": "undead",
   "doctrine": "undead_necromancy",
   "bonus": {
    "stat": "hero.magicBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "banner_soul_lantern": {
   "nameTh": "ตะเกียงวิญญาณ",
   "slot": "back",
   "art": "lantern",
   "faction": "undead",
   "doctrine": "undead_necromancy",
   "bonus": {
    "stat": "hero.magicBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_wraith_mask": {
   "nameTh": "หน้ากากภูต",
   "slot": "helm",
   "art": "mask",
   "faction": "undead",
   "doctrine": "undead_wraith",
   "bonus": {
    "stat": "hero.ambushBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_spectral_shroud": {
   "nameTh": "ผ้าห่อวิญญาณ",
   "slot": "armor",
   "art": "robe",
   "faction": "undead",
   "doctrine": "undead_wraith",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_wraith_scythe": {
   "nameTh": "เคียวภูต",
   "slot": "weapon",
   "art": "scythe",
   "faction": "undead",
   "doctrine": "undead_wraith",
   "bonus": {
    "stat": "hero.ambushBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "banner_tattered_wraith": {
   "nameTh": "ผ้าภูตขาดวิ่น",
   "slot": "back",
   "art": "cape_torn",
   "faction": "undead",
   "doctrine": "undead_wraith",
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_iron_cap": {
   "nameTh": "หมวกเหล็กครอบ",
   "slot": "helm",
   "art": "cap_nasal",
   "faction": "dwarf",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "armor_chain_tunic": {
   "nameTh": "เสื้อเกราะโซ่",
   "slot": "armor",
   "art": "chain",
   "faction": "dwarf",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "wpn_smith_hammer": {
   "nameTh": "ค้อนช่างตีเหล็ก",
   "slot": "weapon",
   "art": "hammer",
   "faction": "dwarf",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "shield_round_iron": {
   "nameTh": "โล่กลมเหล็ก",
   "slot": "offhand",
   "art": "round",
   "faction": "dwarf",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "banner_clan_cloak": {
   "nameTh": "ผ้าคลุมตระกูล",
   "slot": "back",
   "art": "cape",
   "faction": "dwarf",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "helm_bastion_crown": {
   "nameTh": "มงกุฎป้อมปราการ",
   "slot": "helm",
   "art": "crown",
   "faction": "dwarf",
   "doctrine": "dwarf_iron_bastion",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_bastion_plate": {
   "nameTh": "เกราะป้อมปราการ",
   "slot": "armor",
   "art": "plate",
   "faction": "dwarf",
   "doctrine": "dwarf_iron_bastion",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "shield_tower_dwarf": {
   "nameTh": "โล่หอคอยขุนเขา",
   "slot": "offhand",
   "art": "tower",
   "faction": "dwarf",
   "doctrine": "dwarf_iron_bastion",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_war_maul": {
   "nameTh": "ค้อนศึกใหญ่",
   "slot": "weapon",
   "art": "maul",
   "faction": "dwarf",
   "doctrine": "dwarf_iron_bastion",
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_engineer_goggles": {
   "nameTh": "แว่นช่างกล",
   "slot": "helm",
   "art": "goggles",
   "faction": "dwarf",
   "doctrine": "dwarf_runesmith",
   "bonus": {
    "stat": "hero.siegeBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_tinker_rig": {
   "nameTh": "ชุดช่างกล",
   "slot": "armor",
   "art": "harness",
   "faction": "dwarf",
   "doctrine": "dwarf_runesmith",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_heavy_cannon": {
   "nameTh": "ปืนใหญ่มือถือ",
   "slot": "weapon",
   "art": "cannon",
   "faction": "dwarf",
   "doctrine": "dwarf_runesmith",
   "bonus": {
    "stat": "hero.siegeBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "banner_rune_gear": {
   "nameTh": "เฟืองรูน",
   "slot": "back",
   "art": "cog",
   "faction": "dwarf",
   "doctrine": "dwarf_runesmith",
   "bonus": {
    "stat": "hero.siegeBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_slayer_crest": {
   "nameTh": "หงอนนักล่า",
   "slot": "helm",
   "art": "mohawk",
   "faction": "dwarf",
   "doctrine": "dwarf_slayer",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_slayer_harness": {
   "nameTh": "สายรัดนักล่า",
   "slot": "armor",
   "art": "harness",
   "faction": "dwarf",
   "doctrine": "dwarf_slayer",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_twin_runeblade": {
   "nameTh": "ขวานรูนคู่",
   "slot": "weapon",
   "art": "twin",
   "faction": "dwarf",
   "doctrine": "dwarf_slayer",
   "bonus": {
    "stat": "hero.flankBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "banner_slayer_oath": {
   "nameTh": "ธงคำสาบาน",
   "slot": "back",
   "art": "banner",
   "faction": "dwarf",
   "doctrine": "dwarf_slayer",
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_sylvan_hood": {
   "nameTh": "ฮู้ดพงไพร",
   "slot": "helm",
   "art": "hood_leaf",
   "faction": "elf",
   "doctrine": null,
   "bonus": {
    "stat": "hero.ambushBonus",
    "value": 0.02
   },
   "craftGold": null
  },
  "armor_leaf_cloak": {
   "nameTh": "เสื้อคลุมใบไม้",
   "slot": "armor",
   "art": "leaf",
   "faction": "elf",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "wpn_elven_bow": {
   "nameTh": "ธนูเอลฟ์",
   "slot": "weapon",
   "art": "bow",
   "faction": "elf",
   "doctrine": null,
   "bonus": {
    "stat": "hero.rangedBonus",
    "value": 0.02
   },
   "craftGold": null
  },
  "shield_sylvan_buckler": {
   "nameTh": "โล่เล็กพงไพร",
   "slot": "offhand",
   "art": "buckler",
   "faction": "elf",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "banner_leaf_mantle": {
   "nameTh": "ผ้าคลุมใบไม้",
   "slot": "back",
   "art": "cape",
   "faction": "elf",
   "doctrine": null,
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.02
   },
   "craftGold": null
  },
  "helm_waywatcher_hood": {
   "nameTh": "ฮู้ดผู้เฝ้าทาง",
   "slot": "helm",
   "art": "hood_leaf",
   "faction": "elf",
   "doctrine": "elf_waywatcher",
   "bonus": {
    "stat": "hero.ambushBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_ranger_leathers": {
   "nameTh": "ชุดหนังพราน",
   "slot": "armor",
   "art": "leaf",
   "faction": "elf",
   "doctrine": "elf_waywatcher",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_star_longbow": {
   "nameTh": "ธนูยาวดวงดาว",
   "slot": "weapon",
   "art": "bow",
   "faction": "elf",
   "doctrine": "elf_waywatcher",
   "bonus": {
    "stat": "hero.rangedBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "banner_star_quiver": {
   "nameTh": "ซองธนูดวงดาว",
   "slot": "back",
   "art": "quiver",
   "faction": "elf",
   "doctrine": "elf_waywatcher",
   "bonus": {
    "stat": "hero.rangedBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_archmage_circlet": {
   "nameTh": "รัดเกล้าจอมเวท",
   "slot": "helm",
   "art": "circlet",
   "faction": "elf",
   "doctrine": "elf_high_arcana",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_arcane_robes": {
   "nameTh": "เสื้อคลุมมหาเวท",
   "slot": "armor",
   "art": "robe",
   "faction": "elf",
   "doctrine": "elf_high_arcana",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_crystal_staff": {
   "nameTh": "ไม้เท้าคริสตัล",
   "slot": "weapon",
   "art": "staff",
   "faction": "elf",
   "doctrine": "elf_high_arcana",
   "bonus": {
    "stat": "hero.magicBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "banner_arcane_sigil": {
   "nameTh": "ตรามหาเวท",
   "slot": "back",
   "art": "sigil",
   "faction": "elf",
   "doctrine": "elf_high_arcana",
   "bonus": {
    "stat": "hero.magicBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "helm_dancer_crest": {
   "nameTh": "หงอนนักระบำ",
   "slot": "helm",
   "art": "crested",
   "faction": "elf",
   "doctrine": "elf_wardancer",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "armor_wardancer_mail": {
   "nameTh": "เกราะนักระบำ",
   "slot": "armor",
   "art": "chain",
   "faction": "elf",
   "doctrine": "elf_wardancer",
   "bonus": {
    "stat": "hero.armyDefMult",
    "value": 0.03
   },
   "craftGold": 60
  },
  "wpn_twin_blades": {
   "nameTh": "ดาบคู่",
   "slot": "weapon",
   "art": "twin",
   "faction": "elf",
   "doctrine": "elf_wardancer",
   "bonus": {
    "stat": "hero.flankBonus",
    "value": 0.03
   },
   "craftGold": 60
  },
  "banner_dance_ribbon": {
   "nameTh": "ริบบิ้นระบำ",
   "slot": "back",
   "art": "ribbon",
   "faction": "elf",
   "doctrine": "elf_wardancer",
   "bonus": {
    "stat": "hero.armyAtkMult",
    "value": 0.03
   },
   "craftGold": 60
  }
 },
 "gearRules": {
  "slots": [
   "back",
   "armor",
   "helm",
   "weapon",
   "offhand"
  ],
  "note": "ชุดประจำสายตีได้เมื่อเลือกสายนั้น (ทอง × gearCraftCostMult) · ชุดเริ่มต้นได้มาเป็นถ้วยรางวัลเท่านั้น · ถือได้ชิ้นละ 1 ต่อเผ่า",
  "craftAp": 0,
  "equipAp": 0
 },
 "heroArt": {
  "viewBox": "0 0 200 260",
  "layers": [
   "back",
   "body",
   "armor",
   "head",
   "hands"
  ],
  "paperCut": "#F7F3E8",
  "bodyAnchors": {
   "standard": {
    "skin": "#E2B48C",
    "head": {
     "x": 100,
     "y": 62,
     "s": 1
    },
    "torso": {
     "x": 100,
     "y": 95,
     "sx": 1,
     "sy": 1
    },
    "legs": {
     "x": 100,
     "y": 170,
     "sx": 1,
     "sy": 1
    },
    "handR": {
     "x": 54,
     "y": 166
    },
    "handL": {
     "x": 146,
     "y": 152
    },
    "back": {
     "x": 100,
     "y": 96,
     "s": 1
    }
   },
   "bulky": {
    "skin": "#7C9A52",
    "head": {
     "x": 100,
     "y": 72,
     "s": 1.06
    },
    "torso": {
     "x": 100,
     "y": 100,
     "sx": 1.3,
     "sy": 0.95
    },
    "legs": {
     "x": 100,
     "y": 172,
     "sx": 1.22,
     "sy": 0.94
    },
    "handR": {
     "x": 40,
     "y": 170
    },
    "handL": {
     "x": 160,
     "y": 156
    },
    "back": {
     "x": 100,
     "y": 101,
     "s": 1.2
    }
   },
   "gaunt": {
    "skin": "#D8D2C0",
    "head": {
     "x": 100,
     "y": 58,
     "s": 0.95
    },
    "torso": {
     "x": 100,
     "y": 92,
     "sx": 0.84,
     "sy": 1.05
    },
    "legs": {
     "x": 100,
     "y": 171,
     "sx": 0.8,
     "sy": 1.05
    },
    "handR": {
     "x": 62,
     "y": 168
    },
    "handL": {
     "x": 138,
     "y": 154
    },
    "back": {
     "x": 100,
     "y": 93,
     "s": 0.92
    }
   },
   "stout": {
    "skin": "#D9A47E",
    "head": {
     "x": 100,
     "y": 88,
     "s": 1.06
    },
    "torso": {
     "x": 100,
     "y": 118,
     "sx": 1.2,
     "sy": 0.78
    },
    "legs": {
     "x": 100,
     "y": 177,
     "sx": 1.16,
     "sy": 0.79
    },
    "handR": {
     "x": 46,
     "y": 178
    },
    "handL": {
     "x": 154,
     "y": 168
    },
    "back": {
     "x": 100,
     "y": 119,
     "s": 1.05
    }
   },
   "sleek": {
    "skin": "#EBCDA8",
    "head": {
     "x": 100,
     "y": 52,
     "s": 0.95
    },
    "torso": {
     "x": 100,
     "y": 84,
     "sx": 0.88,
     "sy": 1.1
    },
    "legs": {
     "x": 100,
     "y": 166,
     "sx": 0.84,
     "sy": 1.11
    },
    "handR": {
     "x": 60,
     "y": 162
    },
    "handL": {
     "x": 140,
     "y": 148
    },
    "back": {
     "x": 100,
     "y": 85,
     "s": 0.95
    }
   }
  }
 },
 "typeBRules": {
  "campTypes": [
   "outpost",
   "landmark"
  ],
  "encampAp": 1,
  "freeStrikesPerSeason": 1,
  "chokepointMinTroops": 30,
  "concealStance": "ambush",
  "concealTypes": [
   "outpost"
  ],
  "ambushTrapLossMult": 1.2,
  "encircledAttrition": 0.1,
  "note": "ตั้งค่าย = เดินทัพเข้าค่าย/แลนด์มาร์ก (1 AP) · ตั้งแต่ฤดูถัดไปบุกจากค่ายฟรีฤดูละ 1 ครั้ง · ค่าย chokepoint ที่มีทัพ ≥ 30 ปิดเส้นทางระหว่างโหนดรอบค่ายสำหรับศัตรู · ค่ายที่ตั้งซุ่มตีสวนดูเป็นค่ายเปล่าจนกว่าจะสอดแนม · ค่ายถูกตัดขาดเสียทหาร 10%/ฤดู"
 }
};
