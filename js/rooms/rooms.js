'use strict';
/* ---------- Rooms ---------- */
function viewRooms() {
  const rented = S.rooms.filter(r => r.active).length;
  const floors = [...S.floors].sort((a, b) => a - b);
  $('#view').innerHTML = `
    ${ui.liq ? `<div class="card" style="border-left-color:#ef4444;background:color-mix(in srgb,#ef4444 10%,var(--card))"><b>Thanh lý hợp đồng</b><div class="muted">Chọn phòng cần thanh lý, bấm nút đỏ <b>⏹ Kết thúc hợp đồng</b> ở phòng đó.</div></div>` : ''}
    <div class="row spread" style="margin-bottom:12px"><span class="muted">${floors.length} tầng · ${S.rooms.length} phòng · ${rented} đang thuê</span><button class="btn primary" data-act="floorDlg">+ Thêm tầng / phòng</button></div>
    ${S.rooms.length === 0 ? `<div class="card empty">Thêm phòng vào từng tầng bên dưới, hoặc<br><br><button class="btn" data-act="sample">Thêm dữ liệu mẫu</button></div>` : ''}
    ${floors.map(f => {
      const rooms = S.rooms.filter(r => r.floor === f).sort((a, b) => nat(a.name, b.name));
      return `<div class="row spread" style="margin:14px 0 8px"><h3 class="floorh" style="margin:0">${floorLbl(f)} <span class="muted" style="font-weight:400;font-size:13px">· ${rooms.length} phòng</span></h3>
        <div class="row"><button class="btn sm primary" data-act="addRoomFloor" data-floor="${f}">+ Thêm phòng</button>${rooms.length ? '' : `<button class="btn sm danger" data-act="delFloor" data-floor="${f}">Xóa tầng</button>`}</div></div>
        <div class="cards">${rooms.map(r => `
        <div class="card" ${ui.liq && !(activeContract(r.id) || peopleOf(r.id).length) ? 'style="opacity:.6"' : ''}>
          <div class="room-head"><div><h3>Phòng ${esc(r.name)}</h3><div class="muted">${esc(roomTenant(r).name) || 'Chưa có người thuê'}${roomTenant(r).phone ? ' · ' + esc(roomTenant(r).phone) : ''}</div></div>
          <span class="chip ${r.active ? '' : 'off'}">${r.active ? 'Đang thuê' : 'Trống'}</span></div>
          <div class="lines" style="border:0;margin:0;padding:0">
            <div><span>Giá phòng</span><span>${fmt(r.rent)}</span></div>
            <div><span>Người ở</span><span>${roomPeople(r)} người</span></div>
            ${(() => { const t = tamtruInfo(r.id); return t.n ? `<div><span>Tạm trú</span><span class="${t.done === t.n ? 'good' : 'warn'}">${t.done}/${t.n} đã khai báo</span></div>` : ''; })()}
            ${(() => { const c = activeContract(r.id); if (!c) return '<div><span>Hợp đồng</span><span class="muted">Chưa có</span></div>'; const [t, cl] = contractState(c); return `<div><span>Hợp đồng</span><span class="${cl === 'bad' ? 'bad' : cl === 'warn' ? 'warn' : 'good'}">${t}</span></div>`; })()}
            <div><span>Tiền dịch vụ</span><span>${fmt(r.mgmt != null ? r.mgmt : mgmtAmt())}</span></div>
          </div>
          <div class="row" style="margin-top:10px"><button class="btn sm primary" data-act="roomDetail" data-room="${r.id}">👥 Người ở & hợp đồng</button><button class="btn sm" data-act="viewInv" data-room="${r.id}">👁 Xem hóa đơn</button><button class="btn sm" data-act="editRoom" data-room="${r.id}">Sửa</button>${(activeContract(r.id) || peopleOf(r.id).length) ? `<button class="btn sm danger" data-act="endContract" data-room="${r.id}" ${ui.liq ? 'style="background:#ef4444;color:#fff;border-color:#ef4444;font-weight:700"' : ''}>⏹ Kết thúc hợp đồng</button>` : ''}${(!activeContract(r.id) && !peopleOf(r.id).length) ? `<button class="btn sm primary" data-act="fillRoom" data-room="${r.id}">➕ Lấp phòng</button>` : ''}</div>
        </div>`).join('')}</div>`;
    }).join('')}`;
}
function roomDialog(id, floor) {
  const r = S.rooms.find(x => x.id === id) || {active: true, people: 1, rent: S.settings.rent || 0, startReading: 0, floor: floor ?? S.floors[0]};
  const d = $('#dlg');
  d.innerHTML = `<form method="dialog" id="rf">
    <h2 style="margin-bottom:12px">${id ? 'Sửa phòng' : 'Thêm phòng — ' + floorLbl(r.floor)}</h2>
    <div class="f">
      <div><label>Tầng</label><select name="floor">${[...S.floors].sort((a, b) => a - b).map(f => `<option value="${f}" ${f === r.floor ? 'selected' : ''}>${floorLbl(f)}</option>`).join('')}</select></div>
      <div><label>Số phòng</label><input name="name" required value="${esc(r.name)}"></div>
      <div><label>Giá phòng / tháng</label><input name="rent" type="number" inputmode="numeric" min="0" value="${r.rent}"></div>
      <div><label>Số người ở (tự tính nếu đã nhập danh sách người ở)</label><input name="people" type="number" inputmode="numeric" min="0" value="${r.people}"></div>
      <div><label>Tiền dịch vụ (trống = mặc định)</label><input name="mgmt" type="number" inputmode="numeric" min="0" value="${r.mgmt ?? ''}" placeholder="${S.settings.mgmt}"></div>
      ${(() => { const lk = id && activeContract(id), t = id ? roomTenant(r) : {name: r.tenant, phone: r.phone}; return lk ? `<div><label>Người thuê (gắn với hợp đồng, không sửa)</label><input value="${esc(t.name)}" readonly></div>
      <div><label>Số điện thoại (gắn với hợp đồng)</label><input value="${esc(t.phone)}" readonly></div>` : `<div><label>Người thuê</label><input name="tenant" value="${esc(r.tenant)}"></div>
      <div><label>Số điện thoại</label><input name="phone" type="tel" value="${esc(r.phone)}"></div>`; })()}
      <div><label>Số xe gửi (tính tiền gửi xe)</label><input name="bikes" type="number" inputmode="numeric" min="0" value="${r.bikes ?? 0}"></div>
      <div><label>Số điện ban đầu</label><input name="startReading" type="number" inputmode="decimal" min="0" value="${r.startReading ?? 0}"></div>
      <div><label>Trạng thái</label><select name="active"><option value="1" ${r.active ? 'selected' : ''}>Đang thuê</option><option value="0" ${!r.active ? 'selected' : ''}>Trống</option></select></div>
    </div>
    <div class="row spread" style="margin-top:16px">
      <div>${id ? '<button type="button" class="btn danger" id="delRoom">Xóa phòng</button>' : ''}</div>
      <div class="row"><button type="button" class="btn" id="cancelRoom">Hủy</button><button class="btn primary" value="ok">Lưu</button></div>
    </div></form>`;
  d.showModal();
  $('#cancelRoom').onclick = () => d.close();
  if (id) $('#delRoom').onclick = () => { if (confirm('Xóa phòng ' + r.name + '? Hóa đơn cũ vẫn được giữ lại.')) { S.rooms = S.rooms.filter(x => x.id !== id); save(); d.close(); viewRooms(); } };
  $('#rf').onsubmit = () => {
    const f = new FormData($('#rf')), o = id ? S.rooms.find(x => x.id === id) : {id: uid()};
    Object.assign(o, {floor: Number(f.get('floor')), name: f.get('name').trim(), rent: num(f.get('rent')) ?? 0, people: num(f.get('people')) ?? 0,
      mgmt: num(f.get('mgmt')), bikes: num(f.get('bikes')) ?? 0,
      startReading: num(f.get('startReading')) ?? 0, active: f.get('active') === '1'});
    if (f.get('tenant') != null) { o.tenant = f.get('tenant').trim(); o.phone = (f.get('phone') || '').trim(); }
    if (!id) S.rooms.push(o);
    const mb = (S.bills[curMonth()] || {})[o.id]; if (mb && !isLocked(mb)) { mb.svc = svcSnap(o); mb.rent = o.rent || 0; mb.rentPrice = mb.rent; mb.rentQty = 1; }
    save(); viewRooms();
  };
}

function floorDialog() {
  const d = $('#dlg2'), fl = [...S.floors].sort((a, b) => a - b), next = (fl[fl.length - 1] || 0) + 1;
  d.innerHTML = `<form method="dialog" id="ff"><h2 style="margin-bottom:10px">Thêm tầng / phòng</h2>
    <label>Tầng</label><select name="floor">${fl.map(f => `<option value="${f}">${floorLbl(f)} (đã có ${S.rooms.filter(r => r.floor === f).length} phòng)</option>`).join('')}<option value="new" selected>+ Tầng mới (tầng ${next})</option></select>
    <div class="f" style="margin-top:10px"><div><label>Số phòng muốn thêm</label><input name="n" type="number" inputmode="numeric" min="0" max="50" value="4"></div>
    <div><label>Giá phòng / tháng</label><input name="rent" type="number" inputmode="numeric" min="0" value="${S.settings.rent || (S.rooms.length ? S.rooms[S.rooms.length - 1].rent : 0)}"></div></div>
    <p class="muted" style="font-size:13px">Tên phòng tự đặt theo tầng, ví dụ tầng lửng: 101, 102…; tầng 1: 201, 202… Có thể sửa từng phòng sau.</p>
    <div class="row spread" style="margin-top:14px"><button type="button" class="btn" id="ffc">Hủy</button><button class="btn primary">Thêm</button></div></form>`;
  d.showModal(); $('#ffc').onclick = () => d.close();
  $('#ff').onsubmit = () => {
    const f = new FormData($('#ff')), fv = f.get('floor'), fl2 = fv === 'new' ? next : Number(fv), n = Math.max(0, Math.min(50, Number(f.get('n')) || 0)), rent = num(f.get('rent')) ?? 0;
    if (!S.floors.includes(fl2)) S.floors.push(fl2);
    let k = S.rooms.filter(r => r.floor === fl2).length;
    for (let i = 0; i < n; i++) {
      let name; do { k++; name = fl2 < 0 ? (k === 1 ? 'Mặt bằng' : 'Mặt bằng ' + k) : String((fl2 + 1) * 100 + k); } while (S.rooms.some(r => r.name === name));
      S.rooms.push({id: uid(), floor: fl2, name, rent, people: 0, mgmt: null, tenant: '', phone: '', startReading: 0, active: false});
    }
    save(); render();
  };
}



/* ---------- Thao tác (bấm nút) ---------- */
$('#view').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, rid = a.dataset.room;
  if (act === 'goRooms') { ui.tab = 'rooms'; render(); }
  else if (act === 'addFloor') { S.floors.push(Math.max(0, ...S.floors) + 1); save(); viewRooms(); }
  else if (act === 'delFloor') { S.floors = S.floors.filter(f => f !== Number(a.dataset.floor)); save(); viewRooms(); }
  else if (act === 'addRoomFloor') roomDialog(null, Number(a.dataset.floor));
  else if (act === 'addRoom') roomDialog();
  else if (act === 'editRoom') roomDialog(rid);
  else if (act === 'floorDlg') floorDialog();
});
