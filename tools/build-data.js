// สร้าง js/data.js จาก docs/dusk_of_crowns_data.json (ให้เปิดเกมผ่าน file:// ได้โดยไม่ต้อง fetch)
// ใช้: node tools/build-data.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'docs/dusk_of_crowns_data.json'), 'utf8'));
const out = '// ไฟล์นี้สร้างอัตโนมัติจาก docs/dusk_of_crowns_data.json — แก้ที่ JSON แล้วรัน node tools/build-data.js\n'
  + "'use strict';\nconst DATA = " + JSON.stringify(data, null, 1) + ';\n';
fs.writeFileSync(path.join(root, 'js/data.js'), out);
console.log('wrote js/data.js');
