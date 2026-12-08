'use strict';
function viewInvoices() {
  const m = ui.month, all = monthBills(m), bs = all.filter(b => isLocked(b) && !b.paid), pend = all.filter(b => !isLocked(b)).length;
  $('#view').innerHTML = `
    <div class="monthbar"><button class="btn" data-act="prev">‹</button><input type="month" id="monthIn" value="${m}"><button class="btn" data-act="next">›</button></div>
    ${bs.length ? `<button class="btn primary" data-act="capAll" style="width:100%;margin-bottom:8px">📦 Chụp & lưu tất cả ${bs.length} hóa đơn (1 file ZIP)</button>
      <button class="btn" data-act="shareAll" style="width:100%;margin-bottom:10px">📷 Chụp & chia sẻ tất cả (iPhone: Lưu vào Ảnh)</button>` : ''}
    ${pend ? `<div class="card muted">${pend} phòng chưa chốt số nên chưa có hóa đơn. Vào tab <b>Chốt số</b> để nhập số điện và chốt.</div>` : ''}
    ${bs.length ? [...new Set(bs.map(floorOf))].map(f => `<h3 class="floorh">${floorLbl(f)}</h3><div class="cards">${bs.filter(b => floorOf(b) === f).map(b => invCard(b, m)).join('')}</div>`).join('') : `<div class="card empty">Không có hóa đơn nào đang chờ thu tiền trong ${monthLabel(m)}.</div>`}`;
}
function invCard(b, m = ui.month) {
  const c = calc(b), row = (l, v) => `<div style="display:flex;justify-content:space-between;gap:10px"><span>${l}</span><span>${v}</span></div>`;
  return `<div class="card">
    <div class="room-head"><div><h3>Phòng ${esc(b.roomName)}</h3><div class="muted">${esc(b.tenant) || '—'}${b.phone ? ' · ' + esc(b.phone) : ''}</div></div><div class="total">${fmt(c.total)}</div></div>
    <div class="muted" style="font-size:12.5px">Ngày lập: ${fmtDate(billCreated(b))} · Hạn thanh toán: <b>${fmtDate(billDue(b))}</b></div>
    <div class="lines">
      ${row('Số điện', `${fmtN(b.old)} → ${fmtN(b.new)} = ${fmtN(c.kwh)} kWh`)}
      ${row('Tiền phòng', fmt(b.rent))}
      ${row(`Tiền điện (${fmtN(c.kwh)} kWh × ${fmtN(b.elecPrice)})`, fmt(c.elec))}
      ${row(`Tiền nước (${fmtN(b.people)} ${bWaterU(b)} × ${fmtN(b.waterPrice)})`, fmt(c.water))}
      ${row(`Tiền dịch vụ (${mgmtTxt(b)})`, fmt(b.mgmt))}
      ${svcShown(b).map(x => row(`${esc(x.name)} (${fmtN(x.qty)} ${esc(x.unit)} × ${fmtN(x.price)})`, fmt(x.amount))).join('')}
      ${b.extra ? row('Chi phí phát sinh' + (b.extraNote ? ': ' + esc(b.extraNote) : ''), fmt(b.extra)) : ''}
    </div>
    <button class="btn sm primary" style="margin-top:10px" data-act="capRoom" data-room="${b.roomId}" data-m="${m}">📷 Chụp ảnh hóa đơn</button> <button class="btn sm" style="margin-top:10px" data-act="invoice" data-room="${b.roomId}" data-m="${m}">👁 Xem hóa đơn</button>
    ${b.paid ? '' : `<button class="btn sm" style="margin-top:10px" data-act="unlockBill" data-room="${b.roomId}" data-m="${m}">🔓 Mở chốt</button> `}
    ${b.paid ? `<button class="btn sm" style="margin-top:10px" data-act="unpayBill" data-room="${b.roomId}" data-m="${m}">↩ Hủy thu</button>` : `<button class="btn sm" style="margin-top:10px;background:#16a34a;color:#fff;border-color:#16a34a;font-weight:700" data-act="payBill" data-room="${b.roomId}" data-m="${m}">💵 Thu tiền</button>`}
  </div>`;
}
async function capRoom(b) {
  const blob = await billBlob(b), f = billFile(b, blob);
  try { if (navigator.canShare && navigator.canShare({files: [f]})) { await navigator.share({files: [f], title: 'Hóa đơn phòng ' + b.roomName}); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  saveBlob(blob, f.name);
}
async function capAll(btn, share) {
  const bs = ui.tab === 'paid' ? paidInMonth(ui.month).map(x => { billMonth.set(x.b, x.m); return x.b; }) : monthBills(ui.month).filter(b => isLocked(b) && !b.paid), t = btn.textContent; btn.disabled = true; btn.textContent = 'Đang tạo ảnh…';
  try {
    const out = []; for (const b of bs) out.push({b, blob: await billBlob(b)});
    if (share) {
      const files = out.map(({b, blob}) => billFile(b, blob));
      try { if (navigator.canShare && navigator.canShare({files})) await navigator.share({files, title: 'Hóa đơn ' + monthLabel(ui.month)}); else alert('Thiết bị này không hỗ trợ chia sẻ nhiều ảnh. Hãy dùng nút ZIP.'); } catch (e) {}
    } else {
      const files = [];
      for (const {b, blob} of out) files.push({name: `hoadon-${bmOf(b)}-tang${floorOf(b)}-P${String(b.roomName).replace(/[^\p{L}\p{N}]+/gu, '-')}.png`, data: new Uint8Array(await blob.arrayBuffer())});
      saveBlob(makeZip(files), `hoadon-${ui.month}.zip`);
    }
  } finally { btn.disabled = false; btn.textContent = t; }
}


/* ---------- Thao tác (bấm nút) ---------- */
$('#view').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, rid = a.dataset.room;
  const bm = a.dataset.m || ui.month;
  if (act === 'capRoom') { const b = (S.bills[bm] || {})[rid]; if (b) { billMonth.set(b, bm); capRoom(b); } }
  else if (act === 'payBill') { const b = (S.bills[bm] || {})[rid]; if (b && confirm('Thu tiền phòng ' + b.roomName + ': ' + fmt(calc(b).total) + '?\nHóa đơn sẽ chuyển sang tab Đã thu.')) { b.paid = true; b.paidAt = today(); save(); repaintBills(); } }
  else if (act === 'unpayBill') { const b = (S.bills[bm] || {})[rid]; if (b && confirm('Hủy thu tiền phòng ' + b.roomName + '? Hóa đơn sẽ quay lại tab Hóa đơn.')) { b.paid = false; b.paidAt = null; save(); repaintBills(); } }
  else if (act === 'capAll' || act === 'shareAll') capAll(a, act === 'shareAll');
});
