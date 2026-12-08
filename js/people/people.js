'use strict';
/* ================= Khách, người ở, hợp đồng ================= */
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const peopleOf = rid => S.people.filter(p => p.roomId === rid && !p.moveOut);
const personOf = id => S.people.find(p => p.id === id);
const roomPeople = r => Math.max(peopleOf(r.id).length, r.people || 0);
const contractsOf = rid => S.contracts.filter(c => c.roomId === rid).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
const activeContract = rid => contractsOf(rid).find(c => !c.ended);
function roomTenant(r) {
  const c = activeContract(r.id), p = (c && personOf(c.tenantId)) || peopleOf(r.id)[0];
  const legacy = !p && r.active && !S.people.some(x => x.roomId === r.id);
  return {name: p ? p.name : (legacy ? r.tenant || '' : ''), phone: p ? (p.phone || '') : (legacy ? r.phone || '' : '')};
}
function tamtruInfo(rid) { const ps = peopleOf(rid); return {n: ps.length, done: ps.filter(p => p.tamtru === 'yes').length}; }
function contractState(c) {
  if (c.ended) return ['Đã kết thúc ' + fmtDate(c.ended), 'off'];
  if (!c.end) return ['Đang hiệu lực', 'ok'];
  const days = Math.ceil((new Date(c.end + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5);
  if (days < 0) return ['Quá hạn ' + (-days) + ' ngày', 'bad'];
  if (days <= 30) return ['Sắp hết hạn (' + days + ' ngày)', 'warn'];
  return ['Đang hiệu lực', 'ok'];
}
function syncBillPeople() {
  Object.values(S.bills[ui.month] || {}).forEach(b => {
    const r = roomOf(b.roomId); if (!r || b.paid) return;
    const n = peopleOf(r.id).length; if (n) b.people = n;
    const t = roomTenant(r); if (t.name) { b.tenant = t.name; b.phone = t.phone; } else if (!n) { b.tenant = ''; b.phone = ''; }
  });
}
let detailRoom = null;
$('#dlg').addEventListener('close', () => { detailRoom = null; });
function afterChange() { syncBillPeople(); save(); render(); if (detailRoom && $('#dlg').open) roomDetail(detailRoom); }

function personLine(p, inRoom) {
  const tt = p.tamtru === 'yes' ? `<span class="chip">Đã tạm trú${p.tamtruDate ? ' ' + fmtDate(p.tamtruDate) : ''}</span>` : '<span class="chip warn">Chưa tạm trú</span>';
  const meta = [p.phone && '📞 ' + esc(p.phone), p.cccd && 'CCCD ' + esc(p.cccd), p.moveIn && 'vào ' + fmtDate(p.moveIn), p.moveOut && 'rời ' + fmtDate(p.moveOut)].filter(Boolean).join(' · ');
  return `<div class="person"><div class="row spread"><b>${esc(p.name)}</b>${inRoom ? tt : ''}</div>
    <div class="muted" style="font-size:13px">${meta}</div>
    <div class="row" style="margin-top:6px"><button class="btn sm" data-rd="editPerson" data-id="${p.id}">Sửa</button>${inRoom ? `<button class="btn sm danger" data-rd="leave" data-id="${p.id}">Cho rời phòng</button>` : ''}</div></div>`;
}
function roomDetail(rid) {
  const r = roomOf(rid); if (!r) return;
  detailRoom = rid;
  const ps = peopleOf(rid), past = S.people.filter(p => p.roomId === rid && p.moveOut), cs = contractsOf(rid), d = $('#dlg');
  d.innerHTML = `<div class="row spread" style="margin-bottom:6px"><h2>Phòng ${esc(r.name)} <span class="chip">${floorLbl(r.floor)}</span></h2><button class="btn sm" data-rd="close">Đóng</button></div>
    <div class="muted">Giá phòng ${fmt(r.rent)} · ${ps.length} người đang ở</div>
    <h3 class="floorh">Người ở (${ps.length})</h3>
    ${ps.map(p => personLine(p, true)).join('') || '<div class="muted">Chưa có ai trong phòng.</div>'}
    <div class="row" style="margin-top:8px"><button class="btn sm primary" data-rd="addPerson">+ Thêm người</button><button class="btn sm" data-rd="pick">+ Chọn khách đã có</button></div>
    <h3 class="floorh">Hợp đồng</h3>
    ${cs.map(c => { const [t, cl] = contractState(c), p = personOf(c.tenantId); return `<div class="person"><div class="row spread"><b>${p ? esc(p.name) : '(không rõ)'}</b><span class="chip ${cl}">${t}</span></div>
      <div class="muted" style="font-size:13px">Ký ${fmtDate(c.signed || c.start) || '—'} · ${fmtDate(c.start) || '—'} → ${c.end ? fmtDate(c.end) : 'không thời hạn'}${c.deposit ? ' · Cọc ' + fmt(c.deposit) : ''}${c.note ? ' · ' + esc(c.note) : ''}</div>
      <div class="row" style="margin-top:6px"><button class="btn sm" data-rd="editContract" data-id="${c.id}">Sửa</button>${c.ended ? '' : `<button class="btn sm" data-rd="endContract" data-id="${c.id}">Kết thúc</button>`}<button class="btn sm danger" data-rd="delContract" data-id="${c.id}">Xóa</button></div></div>`; }).join('') || '<div class="muted">Chưa có hợp đồng.</div>'}
    <div style="margin-top:8px"><button class="btn sm primary" data-rd="addContract">+ Thêm hợp đồng</button></div>
    ${past.length ? `<details><summary>Người đã rời (${past.length})</summary>${past.map(p => personLine(p, false)).join('')}</details>` : ''}`;
  if (!d.open) d.showModal();
}
$('#dlg').addEventListener('click', e => {
  const a = e.target.closest('[data-rd]'); if (!a || !detailRoom) return;
  const k = a.dataset.rd, id = a.dataset.id;
  if (k === 'close') $('#dlg').close();
  else if (k === 'addPerson') personDialog(null, detailRoom);
  else if (k === 'pick') pickDialog(detailRoom);
  else if (k === 'editPerson') personDialog(id);
  else if (k === 'leave') { const p = personOf(id); if (p && confirm('Cho ' + p.name + ' rời phòng?')) { p.moveOut = today(); afterChange(); } }
  else if (k === 'addContract') contractDialog(null, detailRoom);
  else if (k === 'editContract') contractDialog(id);
  else if (k === 'endContract') { const c = S.contracts.find(x => x.id === id); if (c && confirm('Kết thúc hợp đồng này?')) { c.ended = today(); afterChange(); } }
  else if (k === 'delContract') { if (confirm('Xóa hợp đồng này?')) { S.contracts = S.contracts.filter(x => x.id !== id); afterChange(); } }
});
const roomOptions = sel => [...S.rooms].sort((a, b) => (a.floor - b.floor) || nat(a.name, b.name)).map(r => `<option value="${r.id}" ${r.id === sel ? 'selected' : ''}>${floorLbl(r.floor)} · Phòng ${esc(r.name)}</option>`).join('');
function personDialog(pid, rid) {
  const p = personOf(pid) || {name: '', phone: '', cccd: '', dob: '', hometown: '', plate: '', roomId: rid || '', moveIn: rid ? today() : '', moveOut: '', tamtru: 'no', tamtruDate: '', note: ''};
  const d = $('#dlg2');
  d.innerHTML = `<form method="dialog" id="pf2"><h2 style="margin-bottom:12px">${pid ? 'Sửa thông tin khách' : 'Thêm khách'}</h2>
    <div class="f">
      ${(() => { const lk = pid && S.contracts.some(c => !c.ended && c.tenantId === pid); return lk ? `<div><label>Họ và tên (người thuê, không sửa khi còn hợp đồng)</label><input name="name" required readonly value="${esc(p.name)}"></div>
      <div><label>Số điện thoại (gắn với hợp đồng)</label><input name="phone" type="tel" readonly value="${esc(p.phone)}"></div>` : `<div><label>Họ và tên *</label><input name="name" required value="${esc(p.name)}"></div>
      <div><label>Số điện thoại</label><input name="phone" type="tel" value="${esc(p.phone)}"></div>`; })()}
      <div><label>Số CCCD / CMND</label><input name="cccd" inputmode="numeric" value="${esc(p.cccd)}"></div>
      <div><label>Ngày sinh</label><input name="dob" type="date" value="${esc(p.dob)}"></div>
      <div><label>Quê quán</label><input name="hometown" value="${esc(p.hometown)}"></div>
      <div><label>Biển số xe</label><input name="plate" value="${esc(p.plate)}"></div>
      <div><label>Phòng</label><select name="roomId"><option value="">— Chưa xếp phòng —</option>${roomOptions(p.roomId)}</select></div>
      <div><label>Ngày vào ở</label><input name="moveIn" type="date" value="${esc(p.moveIn)}"></div>
      <div><label>Ngày rời (trống = đang ở)</label><input name="moveOut" type="date" value="${esc(p.moveOut)}"></div>
      <div><label>Tạm trú</label><select name="tamtru"><option value="no" ${p.tamtru !== 'yes' ? 'selected' : ''}>Chưa khai báo</option><option value="yes" ${p.tamtru === 'yes' ? 'selected' : ''}>Đã khai báo</option></select></div>
      <div><label>Ngày khai báo tạm trú</label><input name="tamtruDate" type="date" value="${esc(p.tamtruDate)}"></div>
      <div><label>Ghi chú</label><input name="note" value="${esc(p.note)}"></div>
    </div>
    <div class="row spread" style="margin-top:16px"><div>${pid ? '<button type="button" class="btn danger" id="pdel">Xóa khách</button>' : ''}</div>
      <div class="row"><button type="button" class="btn" id="pcancel">Hủy</button><button class="btn primary">Lưu</button></div></div></form>`;
  d.showModal();
  $('#pcancel').onclick = () => d.close();
  if (pid) $('#pdel').onclick = () => { if (confirm('Xóa hẳn khách ' + p.name + ' khỏi danh sách?')) { S.people = S.people.filter(x => x.id !== pid); d.close(); afterChange(); } };
  $('#pf2').onsubmit = () => {
    const f = new FormData($('#pf2')), o = pid ? personOf(pid) : {id: uid()}, g = k => String(f.get(k) || '').trim();
    Object.assign(o, {name: g('name'), phone: g('phone'), cccd: g('cccd'), dob: g('dob'), hometown: g('hometown'), plate: g('plate'), roomId: g('roomId'), moveIn: g('moveIn'), moveOut: g('moveOut'), tamtru: g('tamtru'), tamtruDate: g('tamtruDate'), note: g('note')});
    if (o.roomId && !o.moveIn) o.moveIn = today();
    if (!pid) S.people.push(o);
    afterChange();
  };
}


/* ---------- Thao tác (bấm nút) ---------- */
$('#view').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, rid = a.dataset.room;
  if (act === 'roomDetail' || act === 'viewRoom') roomDetail(rid);
  else if (act === 'addPerson') personDialog();
  else if (act === 'editPerson') personDialog(a.dataset.id);
});
