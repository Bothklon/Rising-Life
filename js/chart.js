// กราฟเส้นคะแนนอำนาจของแต่ละตระกูลตามเวลา (SVG + crosshair tooltip)
'use strict';

/* global DATA, FACTION, MAIN_IDS, shortName */

// สีเส้นบนพื้นการ์ดมืด: ใช้เฉดสว่างของสีตระกูลชุด Imperial War Table (สีจริงเข้มเกินจะอ่านบนพื้นมืด)
// แยกด้วยความสว่าง + เส้นประ + ป้ายท้ายเส้น เพื่อให้ผู้มองสีบกพร่องยังแยกได้ (ตรวจด้วย validate_palette แล้ว)
const CHART_STYLE = {
  ploengsuriya: { color: '#E0503F', dash: '' },
  asawar: { color: '#3B82D0', dash: '' },
  morakot: { color: '#3FA877', dash: '2 3' },
  kalawari: { color: '#D4A8F2', dash: '' },
  silathan: { color: '#E3B566', dash: '7 4' },
};

function turnLabel(turn) {
  if (turn === 0) return 'เริ่มเกม';
  const s = DATA.seasons[(turn - 1) % 4];
  return `ปี ${Math.floor((turn - 1) / 4) + 1} ${s.nameTh}`;
}

function powerChartHTML(history, player) {
  if (history.length < 2) return '<p class="muted">กราฟจะแสดงเมื่อผ่านไปอย่างน้อย 1 ฤดู</p>';
  const W = 760, H = 300, m = { l: 44, r: 92, t: 12, b: 28 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const maxY = Math.max(100, ...history.flatMap(h => MAIN_IDS.map(id => h.scores[id])));
  const step = maxY > 1500 ? 500 : maxY > 600 ? 200 : 100;
  const top = Math.ceil(maxY / step) * step;
  const n = history.length;
  const x = i => m.l + (n === 1 ? 0 : (i / (n - 1)) * iw);
  const y = v => m.t + ih - (v / top) * ih;

  let grid = '';
  for (let v = 0; v <= top; v += step) {
    grid += `<line x1="${m.l}" x2="${m.l + iw}" y1="${y(v)}" y2="${y(v)}" stroke="#4A3E2F" stroke-width="1"/>`
      + `<text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#B8A994">${v}</text>`;
  }
  // ป้ายแกน x: จุดเริ่มเกม และจุดสิ้นปีแต่ละปี (สิ้นเหมันต์)
  const yearTicks = history.map((h, i) => ({ h, i })).filter(({ h }) => h.turn % 4 === 0);
  const every = Math.ceil(yearTicks.length / 7);
  yearTicks.forEach(({ h, i }, k) => {
    if (k % every) return;
    grid += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#B8A994">${h.turn === 0 ? 'เริ่ม' : 'สิ้นปี ' + h.turn / 4}</text>`;
  });

  let lines = '';
  const ends = [];
  MAIN_IDS.forEach(id => {
    const st = CHART_STYLE[id];
    const pts = history.map((h, i) => `${x(i).toFixed(1)},${y(h.scores[id]).toFixed(1)}`).join(' ');
    const w = id === player ? 3 : 2;
    lines += `<polyline points="${pts}" fill="none" stroke="${st.color}" stroke-width="${w}" stroke-dasharray="${st.dash}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const last = history[n - 1].scores[id];
    lines += `<circle cx="${x(n - 1)}" cy="${y(last)}" r="4" fill="${st.color}" stroke="#26201A" stroke-width="2"/>`;
    ends.push({ id, y: y(last), v: last });
  });
  // ป้ายท้ายเส้น: ดันไม่ให้ซ้อนกัน
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;
  const labels = ends.map(e => `<text x="${m.l + iw + 10}" y="${e.y + 4}" font-size="12" fill="#F3EAD8"${e.id === player ? ' font-weight="700"' : ''}>${shortName(e.id)} ${e.v}</text>`).join('');

  const legend = MAIN_IDS.map(id => {
    const st = CHART_STYLE[id];
    return `<span><svg width="22" height="8" aria-hidden="true"><line x1="1" y1="4" x2="21" y2="4" stroke="${st.color}" stroke-width="3" stroke-dasharray="${st.dash}"/></svg>${shortName(id)}${id === player ? ' (คุณ)' : ''}</span>`;
  }).join('');

  const rows = history.filter((h, i) => h.turn % 4 === 0 || i === n - 1).map(h =>
    `<tr><td>${turnLabel(h.turn)}</td>${MAIN_IDS.map(id => `<td>${h.scores[id]}</td>`).join('')}</tr>`).join('');

  return `<div class="legend">${legend}</div>
    <div class="chart-wrap" data-chart='${JSON.stringify({ n, W, l: m.l, iw })}'>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="กราฟคะแนนอำนาจของแต่ละตระกูล">
        ${grid}${lines}${labels}
        <line class="xhair" x1="0" x2="0" y1="${m.t}" y2="${m.t + ih}" stroke="#E5B84B" stroke-width="1" opacity="0"/>
        <rect class="hit" x="${m.l - 10}" y="${m.t}" width="${iw + 20}" height="${ih}" fill="transparent"/>
      </svg>
    </div>
    <details class="table-view"><summary>ดูเป็นตาราง</summary><div class="scroll-x">
      <table class="rank"><thead><tr><th>ช่วงเวลา</th>${MAIN_IDS.map(id => `<th>${shortName(id)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    </div></details>`;
}

function bindPowerChart(root, history) {
  const wrap = root.querySelector('.chart-wrap');
  if (!wrap) return;
  const cfg = JSON.parse(wrap.dataset.chart);
  const svg = wrap.querySelector('svg');
  const hit = svg.querySelector('.hit'), xh = svg.querySelector('.xhair');
  const tip = document.getElementById('tip');
  const show = ev => {
    const pt = ev.touches ? ev.touches[0] : ev;
    const rect = svg.getBoundingClientRect();
    const sx = ((pt.clientX - rect.left) / rect.width) * cfg.W;
    const i = Math.round(Math.max(0, Math.min(1, (sx - cfg.l) / cfg.iw)) * (cfg.n - 1));
    const h = history[i];
    const px = cfg.l + (cfg.n === 1 ? 0 : (i / (cfg.n - 1)) * cfg.iw);
    xh.setAttribute('x1', px); xh.setAttribute('x2', px); xh.setAttribute('opacity', '1');
    const sorted = MAIN_IDS.slice().sort((a, b) => h.scores[b] - h.scores[a]);
    tip.innerHTML = `<div class="muted">${turnLabel(h.turn)}</div>` + sorted.map(id =>
      `<div class="row"><span><i style="background:${CHART_STYLE[id].color}"></i> ${shortName(id)}</span><b>${h.scores[id]}</b></div>`).join('');
    tip.classList.remove('hidden');
    const tx = Math.min(window.innerWidth - tip.offsetWidth - 8, pt.clientX + 14);
    tip.style.left = `${Math.max(8, tx)}px`;
    tip.style.top = `${Math.max(8, pt.clientY - tip.offsetHeight - 10)}px`;
  };
  const hide = () => { tip.classList.add('hidden'); xh.setAttribute('opacity', '0'); };
  hit.addEventListener('mousemove', show);
  hit.addEventListener('touchstart', show, { passive: true });
  hit.addEventListener('touchmove', show, { passive: true });
  hit.addEventListener('mouseleave', hide);
  hit.addEventListener('touchend', () => setTimeout(hide, 1500));
}
