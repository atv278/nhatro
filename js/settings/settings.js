'use strict';
/* ---------- Settings ---------- */
function viewSettings() {
  const s = S.settings, admin = !CLOUD || (me && me.admin);
  $('#view').innerHTML = `
    <div class="card"><h3 style="margin-bottom:6px">Tài khoản</h3>
      ${CLOUD && me ? `<p style="margin:0 0 10px">Đang đăng nhập: <b>${esc(me.id)}</b> <span class="chip">${me.admin ? 'Quản trị viên' : 'Nhân viên'}</span></p>
        <div class="row"><button class="btn" data-act="chpw">Đổi mật khẩu</button><button class="btn" data-act="logout">Đăng xuất</button></div>`
        : '<p class="muted" style="margin:0">Chế độ thử: chưa kết nối đám mây nên chưa có đăng nhập và dữ liệu chỉ lưu trên thiết bị này.</p>'}</div>
    ${CLOUD && me && me.admin ? `<div class="card"><h3 style="margin-bottom:6px">Quản lý tài khoản</h3><p class="muted" style="margin:0 0 10px">Người mới đăng ký sẽ hiện ở đây để bạn duyệt.</p><div id="accBox" class="muted">Đang tải…</div></div>` : ''}
    <div class="card"><h3 style="margin-bottom:8px">Thông tin nhà trọ</h3>
      <label>Tên nhà trọ (in trên hóa đơn)</label><input type="text" data-h="1" value="${esc(S.house)}" placeholder="VD: Nhà trọ Hoa Mai"></div>
    <div class="card"><h3 style="margin-bottom:4px">Giá mặc định</h3>
      <p class="muted" style="margin:0 0 10px">Áp dụng cho hóa đơn tạo mới. Hóa đơn cũ giữ nguyên giá đã tạo.</p>
      <div class="f">
        <div><label>Giá điện (đ / kWh)</label>${moneyIn('data-s="elec"', s.elec)}</div>
        <div><label>Tiền nước (đ / người / tháng)</label>${moneyIn('data-s="water"', s.water)}</div>
        <div><label>Tiền dịch vụ (đ / phòng / tháng)</label>${moneyIn('data-s="mgmt"', s.mgmt)}</div>
        <div><label>Giá phòng mặc định (phòng thêm sau)</label>${moneyIn('data-s="rent"', s.rent || 0)}</div>
        <div><label>Chi phí khác (đ / phòng / tháng)</label>${moneyIn('data-s="extra"', s.extra || 0)}</div>
      </div></div>
    ${admin ? `<div class="card"><h3 style="margin-bottom:4px">Thiết lập tầng &amp; phòng</h3><p class="muted" style="margin:0 0 10px">Xóa toàn bộ khách, hợp đồng, phòng và tầng cũ, rồi tạo lại: Tầng trệt (Mặt bằng), Tầng lửng (101–106), Tầng 1 (201–206), Tầng 2 (301–306), Tầng 3 (401–406). Có tự sao lưu trước khi xóa.</p><button class="btn danger" data-act="resetBuilding">Xóa &amp; tạo lại tầng, phòng</button></div>` : ''}
    <div class="card"><h3 style="margin-bottom:4px">Sao lưu dữ liệu</h3>
      <p class="muted" style="margin:0 0 10px">${CLOUD ? 'Dữ liệu được tự động lưu lên đám mây và dùng chung trên mọi thiết bị đăng nhập. Bạn vẫn có thể xuất thêm một file sao lưu.' : 'Dữ liệu lưu trên trình duyệt của thiết bị này. Hãy xuất file để sao lưu hoặc chuyển sang máy khác.'}</p>
      <div class="row">${CLOUD ? '<button class="btn primary" data-act="bkNow">Sao lưu ngay</button><button class="btn" data-act="bkList">Xem các bản sao lưu</button>' : ''}<button class="btn" data-act="export">Xuất file sao lưu</button>
      ${admin ? `<label class="btn" style="margin:0;color:var(--ink)">Nhập file<input type="file" id="imp" accept="application/json" hidden></label>
      <button class="btn danger" data-act="reset">Xóa tất cả</button>` : ''}</div><div id="bkBox" style="margin-top:10px"></div></div>`;
  if (CLOUD && me && me.admin) loadAccounts();
}
$('#view').addEventListener('input', e => { if (e.target.dataset.h) { S.house = e.target.value; save(); return; } const k = e.target.dataset.s; if (k) { S.settings[k] = parseMoney(e.target.value); save(); } });
$('#view').addEventListener('change', e => {
  if (e.target.id !== 'imp' || !e.target.files[0]) return;
  const rd = new FileReader();
  rd.onload = () => { try { const d = JSON.parse(rd.result); if (!d.rooms || !d.bills || !d.settings) throw 0; if (confirm('Thay toàn bộ dữ liệu hiện tại bằng file này?')) { S = normalize(d); save(); render(); } } catch (err) { alert('File không hợp lệ.'); } };
  rd.readAsText(e.target.files[0]);
});
function exportData() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], {type: 'application/json'}));
  a.download = 'nha-tro-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function resetBuilding() {
  if (!confirm('Xóa TẤT CẢ khách, hợp đồng, phòng và tầng hiện có, rồi tạo lại:\n• Tầng trệt: 1 phòng "Mặt bằng"\n• Tầng lửng: phòng 101–106\n• Tầng 1: phòng 201–206\n• Tầng 2: phòng 301–306\n• Tầng 3: phòng 401–406\n\nHóa đơn đã thu được giữ lại. Hóa đơn chưa thu của các phòng cũ sẽ bị xóa. App tự sao lưu trước khi xóa.')) return;
  if (!confirm('Chắc chắn xóa dữ liệu cũ? Có thể khôi phục từ bản sao lưu "trước khi xóa" trong Cài đặt.')) return;
  if (CLOUD && cloudReady && me) {
    try { const t = new Date(); await fb.setDoc(fb.doc(db, 'backups', today() + '~truoc-xoa-' + String(t.getHours()).padStart(2, '0') + String(t.getMinutes()).padStart(2, '0')), {json: JSON.stringify(S), at: Date.now(), by: me.id, rooms: S.rooms.length, people: S.people.length}); }
    catch (e) { alert('Không sao lưu được nên chưa xóa gì cả. Kiểm tra mạng rồi thử lại.'); return; }
  }
  const oldIds = new Set(S.rooms.map(r => r.id));
  Object.values(S.bills).forEach(mb => Object.keys(mb).forEach(id => { if (oldIds.has(id) && !mb[id].paid) delete mb[id]; }));
  S.people = []; S.contracts = []; S.rooms = []; S.floors = [-1, 0, 1, 2, 3];
  S.rooms.push({id: uid(), floor: -1, name: 'Mặt bằng', rent: S.settings.rent || 0, people: 0, mgmt: null, tenant: '', phone: '', startReading: 0, active: false});
  [[0, 101], [1, 201], [2, 301], [3, 401]].forEach(([fl, st]) => { for (let i = 0; i < 6; i++) S.rooms.push({id: uid(), floor: fl, name: String(st + i), rent: S.settings.rent || 0, people: 0, mgmt: null, tenant: '', phone: '', startReading: 0, active: false}); });
  save(); ui.tab = 'rooms'; render(); window.scrollTo(0, 0);
  alert('Đã tạo lại 5 tầng, 25 phòng (đều đang trống). Hãy dùng "Lập hợp đồng mới" hoặc "Nhập Excel" để thêm khách.');
}
function resetAll() {
  if (confirm('Xóa TOÀN BỘ phòng và hóa đơn? Không thể hoàn tác.') && confirm('Chắc chắn xóa tất cả?')) {
    S = normalize({settings: S.settings, house: S.house, rooms: [], bills: {}}); save(); render();
  }
}
function loadSample() {
  const names = [['101', 2200000, 2, 'Nguyễn Văn An'], ['102', 2500000, 3, 'Trần Thị Bình'], ['201', 2800000, 1, 'Lê Hoàng Cường'], ['202', 2800000, 2, '']];
  S.rooms = names.map(([name, rent, people, tenant], i) => ({id: uid(), floor: i < 2 ? 1 : 2, name, rent, people, tenant, phone: '09' + (10000000 + i * 1111111), mgmt: null, startReading: 100 * (i + 1), active: !!tenant || i < 3}));
  S.floors = [1, 2]; S.house = S.house || 'Nhà trọ Hoa Mai'; S.settings.mgmt = 50000;
  S.people = []; S.contracts = [];
  const soon = new Date(); soon.setDate(soon.getDate() + 20);
  const soonStr = soon.getFullYear() + '-' + String(soon.getMonth() + 1).padStart(2, '0') + '-' + String(soon.getDate()).padStart(2, '0');
  S.rooms.forEach((r, i) => {
    if (!r.tenant) return;
    for (let k = 0; k < r.people; k++) S.people.push({id: uid(), name: k ? 'Người ở ' + (k + 1) + ' (P' + r.name + ')' : r.tenant, phone: k ? '' : r.phone, cccd: '0790' + (10000000 + i * 100 + k), dob: '', hometown: 'Long An', plate: '', roomId: r.id, moveIn: '2026-01-05', moveOut: '', tamtru: k === 1 ? 'no' : 'yes', tamtruDate: k === 1 ? '' : '2026-01-10', note: ''});
    S.contracts.push({id: uid(), roomId: r.id, tenantId: S.people.find(p => p.roomId === r.id).id, signed: '2026-01-04', start: '2026-01-05', end: i === 0 ? soonStr : '2027-01-04', deposit: r.rent, note: '', ended: ''});
  });
  save(); render();
}



/* ---------- Thao tác (bấm nút) ---------- */
$('#view').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, rid = a.dataset.room;
  if (act === 'sample') loadSample();
  else if (act === 'export') exportData();
  else if (act === 'reset') resetAll();
  else if (act === 'resetBuilding') resetBuilding();
});
