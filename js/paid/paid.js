'use strict';
/* ---------- Tab Đã thu tiền: tính theo NGÀY THU TIỀN ---------- */
// Các hóa đơn đã thu có ngày thu nằm trong tháng được chọn (kể cả hóa đơn của tháng trước thu muộn)
function paidInMonth(m) {
  const out = [];
  for (const [bm, bills] of Object.entries(S.bills)) for (const b of Object.values(bills)) {
    if (b.paid && String(b.paidAt || bm + '-01').slice(0, 7) === m) out.push({b, m: bm, day: b.paidAt || bm + '-01'});
  }
  return out.sort((x, y) => y.day.localeCompare(x.day) || (floorOf(x.b) - floorOf(y.b)) || nat(x.b.roomName, y.b.roomName));
}
function viewPaid() {
  const m = ui.month, list = paidInMonth(m), total = list.reduce((a, x) => a + calc(x.b).total, 0);
  const days = [...new Set(list.map(x => x.day))];
  list.forEach(x => billMonth.set(x.b, x.m));
  $('#view').innerHTML = `
    <div class="monthbar"><button class="btn" data-act="prev">‹</button><input type="month" id="monthIn" value="${m}"><button class="btn" data-act="next">›</button></div>
    <div class="grid stats"><div class="stat"><small>Đã thu trong ${monthLabel(m)}</small><b class="good">${fmt(total)}</b></div><div class="stat"><small>Số hóa đơn · số ngày thu</small><b>${list.length} · ${days.length}</b></div></div>
    ${list.length ? `<button class="btn primary" data-act="capAll" style="width:100%;margin-bottom:10px">📦 Chụp & lưu tất cả ${list.length} hóa đơn đã thu (ZIP)</button>` : ''}
    ${days.map(d => { const xs = list.filter(x => x.day === d), sum = xs.reduce((a, x) => a + calc(x.b).total, 0);
      return `<h3 class="floorh">Ngày thu ${fmtDate(d)} · ${xs.length} phòng · <span class="good">${fmt(sum)}</span></h3><div class="cards">${xs.map(x => paidCard(x.b, x.m)).join('')}</div>`; }).join('')
      || `<div class="card empty">Chưa thu tiền ngày nào trong ${monthLabel(m)}.</div>`}`;
}
function paidCard(b, bm) {
  return invCard(b, bm).replace(/<div class="total">/, `<div class="total good">`).replace(/(<div class="muted">)/, `<div class="muted">${floorLbl(floorOf(b))} · hóa đơn ${monthLabel(bm)} · `);
}
