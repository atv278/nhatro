'use strict';
/* ---------- Revenue ---------- */
function viewRevenue() {
  const y = ui.year, rows = [];
  for (let i = 1; i <= 12; i++) {
    const m = y + '-' + String(i).padStart(2, '0');
    const r = {m: i, total: 0, paid: 0, rent: 0, elec: 0, water: 0, mgmt: 0, extra: 0, kwh: 0, n: 0};
    monthBills(m).forEach(b => {
      const c = calc(b); r.n++; r.total += c.total; r.rent += b.rent || 0; r.elec += c.elec; r.water += c.water;
      r.mgmt += b.mgmt || 0; r.extra += b.extra || 0; r.kwh += c.kwh; if (b.paid) r.paid += c.total;
    });
    rows.push(r);
  }
  const sum = k => rows.reduce((a, r) => a + r[k], 0), max = Math.max(1, ...rows.map(r => r.total));
  $('#view').innerHTML = `
    <div class="monthbar"><button class="btn" data-act="yPrev">‹</button><input value="Năm ${y}" readonly><button class="btn" data-act="yNext">›</button></div>
    <div class="grid stats">
      <div class="stat"><small>Tổng doanh thu năm</small><b>${fmt(sum('total'))}</b></div>
      <div class="stat"><small>Đã thu</small><b class="good">${fmt(sum('paid'))}</b></div>
      <div class="stat"><small>Chưa thu</small><b class="${sum('total') - sum('paid') ? 'warn' : ''}">${fmt(sum('total') - sum('paid'))}</b></div>
      <div class="stat"><small>Tiền điện / nước</small><b style="font-size:15px">${fmt(sum('elec'))} / ${fmt(sum('water'))}</b></div>
    </div>
    <div class="card">
      <div class="chart">${rows.map(r => `<div class="col"><em>${r.total ? short(r.total) : ''}</em><div class="bar" style="height:${r.total / max * 100 * 0.82}%"><i style="height:${r.total ? r.paid / r.total * 100 : 0}%"></i></div><small>T${r.m}</small></div>`).join('')}</div>
      <div class="legend"><span><s style="background:var(--bar2)"></s>Đã thu</span><span><s style="background:var(--bar)"></s>Chưa thu</span></div>
    </div>
    <div class="card scroll"><table>
      <tr><th>Tháng</th><th>Tổng</th><th>Đã thu</th><th>Còn thiếu</th><th>Phòng</th><th>Điện</th><th>Nước</th><th>Dịch vụ</th><th>Phát sinh</th><th>kWh</th></tr>
      ${rows.map(r => `<tr><td>T${r.m}</td><td><b>${r.total ? fmt(r.total) : '—'}</b></td><td class="good">${r.paid ? fmt(r.paid) : '—'}</td><td class="${r.total - r.paid ? 'warn' : ''}">${r.total - r.paid ? fmt(r.total - r.paid) : '—'}</td><td>${r.rent ? fmt(r.rent) : '—'}</td><td>${r.elec ? fmt(r.elec) : '—'}</td><td>${r.water ? fmt(r.water) : '—'}</td><td>${r.mgmt ? fmt(r.mgmt) : '—'}</td><td>${r.extra ? fmt(r.extra) : '—'}</td><td>${r.kwh ? fmtN(r.kwh) : '—'}</td></tr>`).join('')}
      <tr><td><b>Cả năm</b></td><td><b>${fmt(sum('total'))}</b></td><td class="good">${fmt(sum('paid'))}</td><td>${fmt(sum('total') - sum('paid'))}</td><td>${fmt(sum('rent'))}</td><td>${fmt(sum('elec'))}</td><td>${fmt(sum('water'))}</td><td>${fmt(sum('mgmt'))}</td><td>${fmt(sum('extra'))}</td><td>${fmtN(sum('kwh'))}</td></tr>
    </table></div>
    ${(() => {
      const paidList = [];
      for (let i = 1; i <= 12; i++) monthBills(y + '-' + String(i).padStart(2, '0')).forEach(b => { if (b.paid) paidList.push({b, m: i}); });
      paidList.sort((a, b) => (b.b.paidAt || '').localeCompare(a.b.paidAt || ''));
      return `<h3 class="floorh">Lịch sử thu tiền ${y}</h3><div class="card scroll">${paidList.length ? `<table><tr><th>Ngày thu</th><th>Phòng</th><th>Hóa đơn</th><th>Số tiền</th></tr>
        ${paidList.map(({b, m}) => `<tr><td>${b.paidAt ? fmtDate(b.paidAt) : '—'}</td><td>T${floorOf(b)} · P${esc(b.roomName)}</td><td>Tháng ${m}</td><td>${fmt(calc(b).total)}</td></tr>`).join('')}</table>` : '<div class="muted">Chưa có khoản nào đã thu.</div>'}</div>`;
    })()}`;
}



/* ---------- Thao tác (bấm nút) ---------- */
$('#view').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, rid = a.dataset.room;
  if (act === 'yPrev') { ui.year--; viewRevenue(); }
  else if (act === 'yNext') { ui.year++; viewRevenue(); }
});
