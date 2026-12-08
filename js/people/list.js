'use strict';
/* ---------- Tab Khách ---------- */
function viewPeople() {
  const opts = [['all', 'Tất cả'], ['notam', 'Chưa tạm trú'], ['noroom', 'Chưa xếp phòng']];
  const nIn = S.people.filter(p => !p.moveOut).length, nOut = S.people.length - nIn, pg = ui.pg || 'in';
  $('#view').innerHTML = `<div class="row" style="margin-bottom:10px;flex-wrap:nowrap;gap:8px">
      <button class="btn ${pg === 'in' ? 'primary' : ''}" style="flex:1" data-act="pg" data-v="in">🏠 Đang lưu trú (${nIn})</button>
      <button class="btn ${pg === 'out' ? 'primary' : ''}" style="flex:1" data-act="pg" data-v="out">🚪 Đã rời đi (${nOut})</button></div>
    <div class="row" style="margin-bottom:10px;flex-wrap:nowrap"><input id="q" type="search" placeholder="🔍 Tìm tên, SĐT, CCCD, quê quán, phòng…" value="${esc(ui.q)}">${pg === 'in' ? `<select id="pf" style="width:auto">${opts.map(([k, l]) => `<option value="${k}" ${ui.pf === k ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}</div>
    <div class="row spread" style="margin-bottom:10px"><span class="muted" id="pcount"></span><div class="row"><label class="btn" style="margin:0;color:var(--ink)">📥 Nhập Excel<input type="file" id="xlsIn" accept=".xlsx" hidden></label><button class="btn primary" data-act="addPerson">+ Thêm khách</button></div></div>
    <div id="plist" class="cards"></div>`;
  paintPeople();
}
function paintPeople() {
  const q = norm(ui.q).trim();
  const pg = ui.pg || 'in', grp = S.people.filter(p => pg === 'out' ? !!p.moveOut : !p.moveOut);
  const list = grp.filter(p => {
    const inRoom = p.roomId && !p.moveOut;
    if (pg === 'in' && ui.pf === 'notam' && !(inRoom && p.tamtru !== 'yes')) return false;
    if (pg === 'in' && ui.pf === 'noroom' && p.roomId) return false;
    if (!q) return true;
    const r = roomOf(p.roomId);
    return norm([p.name, p.phone, p.cccd, p.hometown, p.plate, p.note, r ? 'phong ' + r.name : ''].join(' ')).includes(q);
  }).sort((a, b) => pg === 'out' ? String(b.moveOut).localeCompare(String(a.moveOut)) : nat(a.name, b.name));
  $('#pcount').textContent = list.length + ' / ' + grp.length + (pg === 'out' ? ' khách đã rời đi' : ' khách đang lưu trú');
  $('#plist').innerHTML = list.map(p => {
    const r = roomOf(p.roomId), inRoom = p.roomId && !p.moveOut;
    const where = !p.roomId ? 'Chưa xếp phòng' : p.moveOut ? `Đã rời ${r ? 'phòng ' + esc(r.name) : ''} (${fmtDate(p.moveOut)})` : `${r ? floorLbl(r.floor) : 'Tầng ?'} · Phòng ${r ? esc(r.name) : '?'}`;
    const info = [['Quê quán', p.hometown], ['Ngày sinh', fmtDate(p.dob)], ['Biển số xe', p.plate], ['Ngày vào ở', fmtDate(p.moveIn)], ['Ghi chú', p.note]].filter(x => x[1]);
    return `<div class="card"><div class="room-head"><div><h3>${esc(p.name)}</h3><div class="muted">${p.phone ? '📞 ' + esc(p.phone) : 'Chưa có SĐT'}${p.cccd ? ' · CCCD ' + esc(p.cccd) : ''}</div></div>
      ${inRoom ? (p.tamtru === 'yes' ? '<span class="chip">Đã tạm trú</span>' : '<span class="chip warn">Chưa tạm trú</span>') : ''}</div>
      <div class="lines" style="border:0;margin:0;padding:0"><div><span>Nơi ở</span><span>${where}</span></div>${info.map(([l, v]) => `<div><span>${l}</span><span>${esc(v)}</span></div>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn sm" data-act="editPerson" data-id="${p.id}">Sửa</button>${r ? `<button class="btn sm" data-act="viewRoom" data-room="${r.id}">Xem phòng</button>` : ''}</div></div>`;
  }).join('') || '<div class="card empty" style="grid-column:1/-1">' + (pg === 'out' ? 'Chưa có khách nào rời đi.' : 'Không có khách nào.') + '</div>';
}



$('#view').addEventListener('click', e => { const a = e.target.closest('[data-act="pg"]'); if (a) { ui.pg = a.dataset.v; viewPeople(); } });
$('#view').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { ui.q = t.value; paintPeople(); }
  else if (t.id === 'pf') { ui.pf = t.value; paintPeople(); }
});
