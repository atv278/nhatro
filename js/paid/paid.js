'use strict';
/* ---------- Tab Đã thu tiền ---------- */
function viewPaid() {
  const m = ui.month, bs = monthBills(m).filter(b => b.paid);
  const total = bs.reduce((a, b) => a + calc(b).total, 0);
  $('#view').innerHTML = `
    <div class="monthbar"><button class="btn" data-act="prev">‹</button><input type="month" id="monthIn" value="${m}"><button class="btn" data-act="next">›</button></div>
    <div class="grid stats"><div class="stat"><small>Đã thu ${monthLabel(m)}</small><b class="good">${fmt(total)}</b></div><div class="stat"><small>Số phòng đã thu</small><b>${bs.length}</b></div></div>
    ${bs.length ? `<button class="btn primary" data-act="capAll" style="width:100%;margin-bottom:10px">📦 Chụp & lưu tất cả ${bs.length} hóa đơn đã thu (ZIP)</button>` : ''}
    ${bs.length ? [...new Set(bs.map(floorOf))].map(f => `<h3 class="floorh">${floorLbl(f)}</h3><div class="cards">${bs.filter(b => floorOf(b) === f).map(b => paidCard(b)).join('')}</div>`).join('') : `<div class="card empty">Chưa thu tiền phòng nào trong ${monthLabel(m)}.</div>`}`;
}
function paidCard(b) {
  return invCard(b).replace(/<div class="total">/, `<div class="total good">`).replace(/(<div class="muted">)/, `<div class="muted">✓ Đã thu ${b.paidAt ? fmtDate(b.paidAt) : ''} · `);
}
