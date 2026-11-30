// ข้อมูลโลก: อาณาจักรอัสดง
'use strict';

const HOUSES = [
  {
    id: 'ashvar', name: 'ตระกูลอัศวาร', sigil: '🦅', color: '#4a7bd0',
    motto: '“ปีกของเราคือกำแพง”', lord: 'ลอร์ดเรวัต อัศวาร', seat: 1, extra: 0,
    trait: 'atk', traitText: 'นักรบแดนเหนือ — กำลังโจมตี +15%',
    desc: 'ตระกูลเก่าแก่แห่งป่าเหยี่ยว ทหารแกร่งที่สุดในแผ่นดิน แต่คลังทองไม่เคยเต็ม',
  },
  {
    id: 'silathan', name: 'ตระกูลศิลาธาร', sigil: '⛰️', color: '#8d7bb5',
    motto: '“ศิลาไม่เคยคุกเข่า”', lord: 'ท่านหญิงกานดา ศิลาธาร', seat: 3, extra: 8,
    trait: 'def', traitText: 'ป้อมแห่งขุนเขา — การป้องกัน +25%',
    desc: 'ผู้เฝ้าช่องเขาตะวันตก ไม่เคยมีศัตรูใดตีป้อมของพวกเขาแตก',
  },
  {
    id: 'kanwari', name: 'ตระกูลกาฬวารี', sigil: '⚓', color: '#2fa39b',
    motto: '“ทะเลรับทุกสิ่ง”', lord: 'กัปตันวายุ กาฬวารี', seat: 4, extra: 9,
    trait: 'plunder', traitText: 'จอมปล้นทะเล — ปล้นทองได้ x2 เมื่อชนะศึก',
    desc: 'เจ้าแห่งท่าสมอดำ ร่ำรวยจากการปล้นสะดมและค้าของเถื่อน',
  },
  {
    id: 'morakot', name: 'ตระกูลมรกต', sigil: '🐍', color: '#3f9a4f',
    motto: '“ทองคำพูดดังกว่าดาบ”', lord: 'ลอร์ดภาคิน มรกต', seat: 7, extra: 12,
    trait: 'gold', traitText: 'นายวาณิช — รายได้ทอง +30%',
    desc: 'ผู้ครองสายน้ำมรกต พ่อค้าที่ซื้อได้แม้กระทั่งความภักดี',
  },
  {
    id: 'suriya', name: 'ตระกูลเพลิงสุริยา', sigil: '🔥', color: '#d9822b',
    motto: '“เราเผาไหม้แต่ไม่มอดดับ”', lord: 'เจ้าหญิงอรุณี สุริยา', seat: 11, extra: 13,
    trait: 'spy', traitText: 'เงาแห่งทราย — สายลับสำเร็จ +20%',
    desc: 'ราชนิกุลแห่งแดนใต้ เชี่ยวชาญยาพิษและแผนการลับ',
  },
];

const NEUTRAL = { id: 'neutral', name: 'ขุนนางอิสระ', sigil: '🏳️', color: '#7a6a55' };

// x,y บนแผนที่ขนาด 1000x700
const REGIONS = [
  { id: 0,  name: 'ยอดหิมะ',        x: 500, y: 70,  gold: 8,  food: 6,  fort: 1, troops: 25 },
  { id: 1,  name: 'ป่าเหยี่ยว',      x: 320, y: 140, gold: 14, food: 14, fort: 2, troops: 90 },
  { id: 2,  name: 'ทุ่งเงิน',        x: 670, y: 150, gold: 18, food: 16, fort: 0, troops: 30 },
  { id: 3,  name: 'ช่องเขาศิลา',     x: 160, y: 280, gold: 14, food: 10, fort: 3, troops: 80 },
  { id: 4,  name: 'ท่าสมอดำ',        x: 850, y: 260, gold: 20, food: 10, fort: 2, troops: 80 },
  { id: 5,  name: 'ที่ราบกลาง',      x: 370, y: 310, gold: 12, food: 22, fort: 0, troops: 30 },
  { id: 6,  name: 'นครบัลลังก์',     x: 540, y: 370, gold: 30, food: 8,  fort: 2, troops: 70, capital: true },
  { id: 7,  name: 'สายน้ำมรกต',      x: 720, y: 400, gold: 22, food: 16, fort: 1, troops: 80 },
  { id: 8,  name: 'หุบเขาหมอก',      x: 180, y: 460, gold: 10, food: 14, fort: 1, troops: 30 },
  { id: 9,  name: 'หมู่เกาะพายุ',     x: 920, y: 470, gold: 16, food: 6,  fort: 1, troops: 35 },
  { id: 10, name: 'ไร่องุ่นทอง',      x: 390, y: 520, gold: 20, food: 18, fort: 0, troops: 30 },
  { id: 11, name: 'ป้อมทราย',        x: 620, y: 570, gold: 16, food: 10, fort: 2, troops: 80 },
  { id: 12, name: 'ทะเลทรายเพลิง',    x: 820, y: 620, gold: 12, food: 4,  fort: 0, troops: 25 },
  { id: 13, name: 'ชายฝั่งใต้',       x: 280, y: 630, gold: 14, food: 14, fort: 0, troops: 30 },
];

const EDGES = [
  [0, 1], [0, 2], [1, 2], [1, 3], [1, 5], [2, 4], [2, 6], [3, 5], [3, 8],
  [4, 7], [4, 9], [5, 6], [5, 8], [5, 10], [6, 7], [6, 10], [6, 11],
  [7, 9], [7, 11], [7, 12], [8, 10], [8, 13], [9, 12], [10, 11], [10, 13],
  [11, 12], [11, 13],
];

const SEASONS = [
  { name: 'ใบไม้ผลิ', icon: '🌱', food: 1.0, gold: 1.0, upkeep: 1.0 },
  { name: 'คิมหันต์', icon: '☀️', food: 1.2, gold: 1.0, upkeep: 1.0 },
  { name: 'ใบไม้ร่วง', icon: '🍂', food: 1.4, gold: 1.1, upkeep: 1.0 },
  { name: 'เหมันต์', icon: '❄️', food: 0.0, gold: 0.7, upkeep: 1.5 },
];

const CONFIG = {
  apPerTurn: 3,
  maxTurns: 60,            // 15 ปี
  throneHoldToWin: 4,      // ครองนครบัลลังก์ครบ 4 ฤดูติดกัน
  recruitCost: 2,          // ทอง/ทหาร 1 นาย
  foodPerTroop: 0.1,
  goldPerTroop: 0.05,
  fortCost: [60, 120, 200],
  feastCost: 50,
  giftCost: 50,
  allianceInfluence: 20,
  marriageInfluence: 40,
  assassinCost: 120,
  sabotageCost: 60,
  taxGold: 4,              // ทอง/ดินแดน เมื่อรีดภาษี
};
