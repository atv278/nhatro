'use strict';
/* ---------- Bills ---------- */
const repaintBills = () => ui.tab === 'invoices' ? viewInvoices() : viewBills();
function viewBills() {
  const m = ui.month;
  const missing = S.rooms.filter(r => isOcc(r) && !(S.bills[m] || {})[r.id]).length;
  $('#view').innerHTML = `
    <div class="monthbar">
      <button class="btn" data-act="prev">‹</button>
      <input type="month" id="monthIn" value="${m}">
      <button class="btn" data-act="next">›</button>
    </div>
    ${missing ? `<button class="btn primary" data-act="create" style="width:100%;margin-bottom:10px">🧾 Lập tất cả hóa đơn (${missing} phòng)</button>` : ''}
    ${S.rooms.length === 0 ? `<div class="card empty">Chưa có phòng nào.<br><br><button class="btn primary" data-act="goRooms">Thêm phòng</button></div>` : `
    <div id="sum"></div>
    ${missing ? `<div class="card muted">${missing} phòng chưa có hóa đơn ${monthLabel(m)} (kể cả phòng quá hạn hợp đồng chưa thanh lý).</div>` : ''}
    <div id="cards">${floorGroups(monthBills(m))}</div>
    ${!monthBills(m).length && !missing ? `<div class="card empty">Chưa có hóa đơn.</div>` : ''}`}
  `;
  updateSummary();
}

function floorGroups(bs) {
  const fl = [...new Set(bs.map(floorOf))];
  return fl.map(f => `<h3 class="floorh">${floorLbl(f)}</h3><div class="cards">${bs.filter(b => floorOf(b) === f).map(billCard).join('')}</div>`).join('');
}
function billCard(b) {
  const id = b.roomId;
  return `<div class="card" data-room="${id}">
    <div class="room-head">
      <div><h3>Phòng ${esc(b.roomName)} <span class="chip">${floorLbl(floorOf(b))}</span></h3><div class="muted">${esc(b.tenant) || '—'}${b.phone ? ' · ' + esc(b.phone) : ''}</div></div>
      <div><div class="total" data-out="total"></div><div class="muted" style="text-align:right;font-size:12px" data-out="state"></div></div>
    </div>
    <div class="f">
      <div><label>Số điện cũ</label><input type="number" inputmode="decimal" min="0" data-f="old" value="${b.old ?? ''}" ${isLocked(b) ? 'disabled' : ''}></div>
      <div><label>Số điện mới</label><input type="number" inputmode="decimal" min="0" data-f="new" value="${b.new ?? ''}" placeholder="nhập số mới" ${isLocked(b) ? 'disabled' : ''}></div>
      <div><label>Số người</label><input type="number" inputmode="numeric" min="0" data-f="people" value="${b.people ?? 0}"></div>
    </div>
    ${(() => { const pv = prevBillOf(id, ui.month); return pv ? `<div class="muted" style="font-size:12.5px;margin:4px 0 0">Tháng trước (${monthLabel(pv.m)}): số cũ ${fmtN(pv.b.old)} → số mới ${pv.b.new == null ? '—' : fmtN(pv.b.new)}</div>` : ''; })()}
    <div class="lines">
      <div class="muted"><span data-out="reading"></span><span></span></div>
      <div><span>Tiền phòng</span><span data-out="rent"></span></div>
      <div><span data-out="elecLbl"></span><span data-out="elec"></span></div>
      <div><span data-out="waterLbl"></span><span data-out="water"></span></div>
      <div><span>Tiền dịch vụ</span><span data-out="mgmt"></span></div>
      <div data-out-row="extra"><span data-out="extraLbl"></span><span data-out="extra"></span></div>
      <div data-out-svc style="display:block;padding:0"></div>
    </div>
    <div class="row spread" style="margin-top:10px">
      <div class="muted" data-out="state"></div>
      ${isLocked(b) ? `<div class="row" style="gap:6px"><button class="btn sm" data-act="unlockBill" data-room="${id}">🔓 Mở chốt</button><button class="btn sm primary" data-act="invoice" data-room="${id}">👁 Xem hóa đơn</button></div>` : `<button class="btn sm primary" data-act="lockBill" data-room="${id}">🔒 Chốt số</button>`}
    </div>
    <details><summary>Chỉnh giá / chi phí phát sinh / người thuê</summary>
      <div class="f" style="margin-top:8px">
        <div><label>Tên người thuê</label><input type="text" data-f="tenant" value="${esc(b.tenant)}"></div>
        <div><label>Số điện thoại</label><input type="tel" data-f="phone" value="${esc(b.phone)}"></div>
        <div><label>Tiền phòng</label><input type="number" inputmode="numeric" data-f="rent" value="${b.rent ?? 0}"></div>
        <div><label>Giá điện / kWh</label><input type="number" inputmode="numeric" data-f="elecPrice" value="${b.elecPrice ?? 0}"></div>
        <div><label>Nước / người</label><input type="number" inputmode="numeric" data-f="waterPrice" value="${b.waterPrice ?? 0}"></div>
        <div><label>Tiền dịch vụ</label><input type="number" inputmode="numeric" data-f="mgmt" value="${b.mgmt ?? 0}"></div>
        <div><label>Chi phí phát sinh khác</label><input type="number" inputmode="numeric" data-f="extra" value="${b.extra ?? 0}"></div>
        <div><label>Nội dung phát sinh</label><input type="text" data-f="extraNote" value="${esc(b.extraNote)}"></div>
      </div>
      <button class="btn sm danger" style="margin-top:10px" data-act="delBill" data-room="${id}">Xóa hóa đơn này</button>
    </details>
  </div>`;
}
function paintCard(card) {
  const b = (S.bills[ui.month] || {})[card.dataset.room]; if (!b) return;
  const c = calc(b), set = (k, v, cls) => { const el = card.querySelector(`[data-out="${k}"]`); if (el) { el.textContent = v; if (cls !== undefined) el.className = cls; } };
  set('total', fmt(c.total));
  set('rent', fmt(b.rent));
  set('elecLbl', b.new == null ? 'Tiền điện (chưa chốt số)' : `Tiền điện (${fmtN(c.kwh)} kWh × ${fmtN(b.elecPrice)})`);
  set('elec', fmt(c.elec), c.bad ? 'bad' : '');
  set('waterLbl', `Tiền nước (${b.people} người × ${fmtN(b.waterPrice)})`);
  set('water', fmt(c.water));
  set('mgmt', fmt(b.mgmt));
  set('reading', b.new == null ? `Số cũ ${fmtN(b.old)} → số mới chưa nhập` : `Số cũ ${fmtN(b.old)} → số mới ${fmtN(b.new)} = ${fmtN(c.kwh)} kWh`);
  set('extraLbl', 'Chi phí phát sinh' + (b.extraNote ? ': ' + b.extraNote : ''));
  set('extra', fmt(b.extra));
  const sv = card.querySelector('[data-out-svc]'); if (sv) sv.innerHTML = (b.svc || []).map(x => `<div style="display:flex;justify-content:space-between;gap:10px"><span>${esc(x.name)} (${fmtN(x.qty)} ${esc(x.unit)} × ${fmtN(x.price)})</span><span>${fmt(x.amount)}</span></div>`).join('');
  card.querySelector('[data-out-row="extra"]').style.display = b.extra ? '' : 'none';
  set('state', c.bad ? 'Số mới nhỏ hơn số cũ!' : isLocked(b) ? '🔒 Đã chốt số' : 'Chưa chốt số', c.bad ? 'bad' : isLocked(b) ? 'good' : 'warn');
}
function updateSummary() {
  const box = $('#sum'); if (!box) return;
  const bs = monthBills(ui.month);
  let total = 0, paid = 0, kwh = 0, n = 0, rent = 0, elec = 0, water = 0, svc = 0, extra = 0;
  bs.forEach(b => { const c = calc(b); total += c.total; kwh += c.kwh; rent += b.rent || 0; elec += c.elec; water += c.water; svc += (b.mgmt || 0) + c.svc; extra += b.extra || 0; if (b.paid) { paid += c.total; n++; } });
  box.innerHTML = `<div class="grid stats">
    <div class="stat"><small>Tổng phải thu</small><b>${fmt(total)}</b></div>
    <div class="stat"><small>Đã chốt số</small><b class="good">${bs.filter(isLocked).length}/${bs.length} phòng</b></div>
    <div class="stat"><small>Điện đã sử dụng</small><b>${fmtN(kwh)} kWh</b></div></div>
    <div class="card"><h3 style="font-size:15px;margin-bottom:6px">Danh mục thu ${monthLabel(ui.month)}</h3><div class="lines" style="border:0;margin:0;padding:0">
      <div><span>Tiền phòng</span><span>${fmt(rent)}</span></div>
      <div><span>Tiền điện (${fmtN(kwh)} kWh)</span><span>${fmt(elec)}</span></div>
      <div><span>Tiền nước</span><span>${fmt(water)}</span></div>
      <div><span>Tiền dịch vụ</span><span>${fmt(svc)}</span></div>
      <div><span>Chi phí phát sinh khác</span><span>${fmt(extra)}</span></div></div></div>`;
  document.querySelectorAll('#cards .card[data-room]').forEach(paintCard);
}

function readingsDialog() {
  const m = curMonth(); createBills(m);
  const bs = monthBills(m), d = $('#dlg2');
  d.innerHTML = `<form method="dialog" id="rdf"><h2 style="margin-bottom:4px">Ghi chỉ số điện</h2><div class="muted" style="margin-bottom:10px">${monthLabel(m)} · có thể sửa cả số cũ và số mới</div>
    ${bs.length ? bs.map(b => `<div class="person"><b>${floorLbl(floorOf(b))} · P${esc(b.roomName)}</b>
      <div class="f" style="margin-top:6px"><div><label>Số cũ</label><input type="number" inputmode="decimal" min="0" name="o_${b.roomId}" value="${b.old ?? 0}"></div>
      <div><label>Số mới</label><input type="number" inputmode="decimal" min="0" name="n_${b.roomId}" value="${b.new ?? ''}" placeholder="số mới"></div></div></div>`).join('') : '<div class="muted">Chưa có phòng nào đang thuê.</div>'}
    <div class="row spread" style="margin-top:16px"><button type="button" class="btn" id="rdc">Hủy</button>${bs.length ? '<button class="btn primary">Lưu chỉ số</button>' : ''}</div></form>`;
  d.showModal();
  $('#rdc').onclick = () => d.close();
  $('#rdf').onsubmit = () => {
    const f = new FormData($('#rdf'));
    bs.forEach(b => { const o = num(f.get('o_' + b.roomId)); if (o !== null) b.old = o; const v = num(f.get('n_' + b.roomId)); b.new = v; });
    save(); render();
  };
}


/* ---------- Nhập liệu & thao tác ---------- */
$('#view').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'monthIn') { if (t.value) { ui.month = t.value; repaintBills(); } return; }
  const f = t.dataset.f, card = t.closest('.card[data-room]');
  if (ui.tab !== 'bills' || !f || !card) return;
  const b = S.bills[ui.month][card.dataset.room];
  if (f === 'extraNote' || f === 'tenant' || f === 'phone') b[f] = t.value;
  else if (f === 'new') { b.new = num(t.value); carryReading(ui.month, b); }
  else b[f] = num(t.value) ?? 0;
  save(); updateSummary();
});

/* ---------- Thao tác (bấm nút) ---------- */
$('#view').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, rid = a.dataset.room;
  if (act === 'prev') { ui.month = shiftMonth(ui.month, -1); repaintBills(); }
  else if (act === 'next') { ui.month = shiftMonth(ui.month, 1); repaintBills(); }
  else if (act === 'create') { createBills(ui.month); viewBills(); }
  else if (act === 'delBill') { if (confirm('Xóa hóa đơn phòng này của ' + monthLabel(ui.month) + '?')) { delete S.bills[ui.month][rid]; save(); viewBills(); } }
  else if (act === 'lockBill' || act === 'unlockBill') {
    const b = S.bills[ui.month][rid], card = a.closest('.card[data-room]');
    if (act === 'lockBill') {
      if (b.new == null) { alert('Hãy nhập số điện mới trước khi chốt số.'); return; }
      if (calc(b).bad) { alert('Số điện mới đang nhỏ hơn số cũ. Hãy kiểm tra lại trước khi chốt.'); return; }
      b.locked = true; b.lockedAt = today(); carryReading(ui.month, b);
    } else { if (b.paid && !confirm('Phòng này đã thu tiền. Vẫn mở chốt để sửa?')) return; b.locked = false; }
    save(); card.outerHTML = billCard(b); updateSummary();
  }
  else if (act === 'readings') readingsDialog();
});
