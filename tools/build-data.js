// สร้าง js/data.js จาก docs/dusk_of_crowns_data.json (ให้เปิดเกมผ่าน file:// ได้โดยไม่ต้อง fetch)
// และสร้าง version.json จาก js/version.js (ให้หน้าเว็บที่เปิดค้างไว้เช็กว่ามีอัปเดต)
// ใช้: node tools/build-data.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'docs/dusk_of_crowns_data.json'), 'utf8'));
const out = '// ไฟล์นี้สร้างอัตโนมัติจาก docs/dusk_of_crowns_data.json — แก้ที่ JSON แล้วรัน node tools/build-data.js\n'
  + "'use strict';\nconst DATA = " + JSON.stringify(data, null, 1) + ';\n';
fs.writeFileSync(path.join(root, 'js/data.js'), out);
console.log('wrote js/data.js');

const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/version.js'), 'utf8') + ';this.v = { GAME_VERSION, latest: CHANGELOG[0] };', ctx);
const { latest } = ctx.v;
fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify({ version: latest.version, date: latest.date, title: latest.title, items: latest.items }, null, 2) + '\n');
console.log(`wrote version.json (${latest.version})`);

// ติดเลขเวอร์ชันท้ายไฟล์ js/css ใน index.html ให้เบราว์เซอร์โหลดไฟล์ใหม่ทุกครั้งที่ออกเวอร์ชัน (ไม่ค้างแคช)
const indexPath = path.join(root, 'index.html');
const html = fs.readFileSync(indexPath, 'utf8');
const busted = html.replace(/(src|href)="((?:js|css)\/[^"?]+)(?:\?v=[^"]*)?"/g, `$1="$2?v=${latest.version}"`);
if (busted !== html) { fs.writeFileSync(indexPath, busted); console.log(`stamped index.html assets with ?v=${latest.version}`); }
