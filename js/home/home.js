'use strict';
/* ================= Trang chủ (bố cục kiểu ứng dụng quản lý nhà trọ) ================= */
const ILL_ROOMS = `<svg viewBox="0 0 200 120" role="img" aria-label="Phòng"><rect width="200" height="120" fill="var(--soft)"/>
  <rect x="62" y="16" width="76" height="94" rx="5" fill="var(--brand)"/>
  ${[28, 48, 68].map(y => [72, 94, 116].map(x => `<rect x="${x}" y="${y}" width="12" height="13" rx="2" fill="${(y + x) % 3 === 0 ? '#fbbf24' : 'var(--card)'}" opacity=".92"/>`).join('')).join('')}
  <rect x="93" y="86" width="14" height="24" rx="2" fill="var(--bg)"/><rect x="28" y="110" width="144" height="4" rx="2" fill="var(--brand)" opacity=".3"/>
  <circle cx="36" cy="92" r="9" fill="var(--brand)" opacity=".35"/><rect x="34" y="98" width="4" height="12" fill="var(--brand)" opacity=".35"/>
  <circle cx="166" cy="94" r="8" fill="var(--brand)" opacity=".35"/><rect x="164" y="100" width="4" height="10" fill="var(--brand)" opacity=".35"/></svg>`;
const ILL_MONEY = `<svg viewBox="0 0 200 120" role="img" aria-label="Thu tiền"><rect width="200" height="120" fill="var(--soft)"/>
  <rect x="26" y="34" width="104" height="58" rx="8" fill="var(--brand)"/>
  <circle cx="78" cy="63" r="17" fill="var(--card)"/><text x="78" y="70" text-anchor="middle" font-size="22" font-weight="700" fill="var(--brand)" font-family="sans-serif">₫</text>
  <circle cx="40" cy="48" r="4" fill="var(--card)" opacity=".8"/><circle cx="116" cy="78" r="4" fill="var(--card)" opacity=".8"/>
  ${[96, 86, 76].map(y => `<ellipse cx="156" cy="${y}" rx="22" ry="8" fill="#f59e0b" stroke="#b45309" stroke-width="1.5"/>`).join('')}
  <ellipse cx="156" cy="68" rx="22" ry="8" fill="#fbbf24" stroke="#b45309" stroke-width="1.5"/></svg>`;

const tile = (ic, label, act, attrs = '', badge = '') => `<button class="tl" data-act="${act}" ${attrs}>${badge !== '' && badge != null && badge !== 0 ? `<i class="bdg">${badge}</i>` : ''}${IC[ic]}<span>${label}</span></button>`;
const hmonthBills = () => monthBills(curMonth());

function alertItems() {
  const m = curMonth(), out = [];
  S.rooms.forEach(r => { const c = activeContract(r.id); if (c) { const s = contractState(c); if (s[1] === 'warn' || s[1] === 'bad') out.push({text: `Phòng ${r.name}: hợp đồng ${s[0].toLowerCase()}`, go: () => roomDetail(r.id)}); } });
  const noTT = S.people.filter(p => p.roomId && !p.moveOut && p.tamtru !== 'yes').length;
  if (noTT) out.push({text: `${noTT} người ở chưa khai báo tạm trú`, go: () => { ui.tab = 'people'; ui.pg = 'in'; ui.pf = 'notam'; ui.q = ''; render(); }});
  const miss = S.rooms.filter(r => r.active && !(S.bills[m] || {})[r.id]).length;
  if (miss) out.push({text: `${miss} phòng chưa lập phiếu thu ${monthLabel(m)}`, go: () => { ui.tab = 'home'; ui.ht = 'manage'; render(); }});
  const unpaid = monthBills(m).filter(b => !b.paid).length;
  if (unpaid) out.push({text: `${unpaid} hóa đơn ${monthLabel(m)} chưa thu tiền`, go: () => { ui.month = m; ui.tab = 'bills'; render(); }});
  return out;
}
let alertsCache = [];

function viewHome() {
  if (ui.group === 'rooms') return viewGroupRooms();
  if (ui.group === 'money') return viewGroupMoney();
  const m = curMonth(), bs = monthBills(m);
  const act = S.rooms.filter(r => r.active), rented = act.length, residents = S.people.filter(p => p.roomId && !p.moveOut).length;
  const noContract = act.filter(r => !activeContract(r.id)).length;
  const expiring = S.rooms.filter(r => { const c = activeContract(r.id); return c && ['warn', 'bad'].includes(contractState(c)[1]); }).length;
  const missing = S.rooms.filter(r => isOcc(r) && !(S.bills[m] || {})[r.id]).length, unpaid = bs.filter(b => !b.paid).length, noRead = bs.filter(b => b.new == null).length;
  let paid = 0; bs.forEach(b => { if (b.paid) paid += calc(b).total; });
  const h = new Date().getHours(), greet = h < 11 ? 'Chào buổi sáng' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const dstr = new Date().toLocaleDateString('vi-VN', {weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric'});
  const manage = `
    <h3 class="sec">Thao tác nhà trọ</h3><p class="secsub">Các thao tác nhanh để quản lý nhà trọ</p>
    <div class="tg">
      ${tile('docpen', 'Lập hợp đồng mới', 'newContract', '', noContract)}
      ${tile('userplus', 'Thêm khách', 'addPerson')}
      ${tile('building', 'Thêm tầng / phòng', 'floorDlg')}
      ${tile('docx', 'Thanh lý hợp đồng', 'liquidate', '', expiring)}
      ${tile('wallet', 'Hóa đơn nhập số: điện, nước, dịch vụ', 'goTab', 'data-tab="bills"', Math.max(0, bs.length - bs.filter(isLocked).length))}
    </div>
    <h3 class="sec">Menu quản lý nhanh</h3><p class="secsub">Một số lối tắt để truy cập nhanh</p>
    <div class="tg">
      ${tile('door', 'Danh sách phòng', 'goTab', 'data-tab="rooms"', rented + '/' + S.rooms.length)}
      ${tile('users', 'Danh sách khách thuê', 'goTab', 'data-tab="people"', residents)}
      ${tile('receipt', 'Danh sách hóa đơn', 'goTab', 'data-tab="invoices"', bs.filter(isLocked).length)}
      ${tile('building', 'Chi tiết phòng', 'openGroup', 'data-g="rooms"')}
      ${tile('coin', 'Thu tiền cả nhà', 'openGroup', 'data-g="money"')}
      ${tile('chart', 'Doanh thu', 'goTab', 'data-tab="revenue"')}
    </div>`;
  alertsCache = alertItems();
  const status = `
    <div class="grid stats" style="margin-top:4px">
      <div class="stat"><small>Tổng số phòng</small><b>${S.rooms.length}</b></div>
      <div class="stat"><small>Đang thuê / Trống</small><b>${rented} / ${S.rooms.length - rented}</b></div>
      <div class="stat"><small>Khách đang ở</small><b>${residents} người</b></div>
      <div class="stat"><small>Đã thu ${monthLabel(m)}</small><b class="good">${fmt(paid)}</b></div>
    </div>
    <h3 class="sec">Nhóm thông tin</h3><p class="secsub">Bấm vào hình để xem chi tiết</p>
    <div class="tiles">
      <button class="tile" data-act="openGroup" data-g="rooms">${ILL_ROOMS}<div class="tile-t"><b>Phòng</b><span>${S.floors.length} tầng · ${S.rooms.length} phòng · khách &amp; hợp đồng</span></div></button>
      <button class="tile" data-act="openGroup" data-g="money">${ILL_MONEY}<div class="tile-t"><b>Thu tiền</b><span>Tổng đã thu · dịch vụ · điện nước từng phòng</span></div></button>
    </div>
    <h3 class="sec">Cần chú ý</h3><p class="secsub">Những việc nên xử lý</p>
    ${alertsCache.length ? alertsCache.map((a, i) => `<div class="card row spread" style="padding:12px"><span>${esc(a.text)}</span><button class="btn sm" data-act="alertGo" data-i="${i}">Xem</button></div>`).join('') : '<div class="card muted">Không có việc cần chú ý. 🎉</div>'}`;
  $('#view').innerHTML = `
    <div class="hero"><div class="muted">${greet}</div><h2>Chào mừng, ${esc(CLOUD && me ? me.id : 'bạn')} 👋</h2>
      <div class="muted">${esc(S.house || 'Nhà trọ của bạn')} · ${dstr}</div>
      ${backupText() ? `<div class="muted" style="font-size:12.5px;margin-top:4px">${backupText()}</div>` : ''}</div>
    <div class="seg"><button class="${ui.ht === 'manage' ? 'on' : ''}" data-act="ht" data-v="manage">Quản Lý</button><button class="${ui.ht === 'status' ? 'on' : ''}" data-act="ht" data-v="status">Tình Trạng</button></div>
    ${ui.ht === 'manage' ? manage : status}`;
}
function viewMenu() {
  $('#view').innerHTML = `
    <h3 class="sec" style="margin-top:4px">Báo cáo</h3><p class="secsub">Thông tin tổng hợp</p>
    <div class="tg">${tile('chart', 'Doanh thu', 'goTab', 'data-tab="revenue"')}${tile('coin', 'Thu tiền cả nhà', 'openGroup', 'data-g="money"')}${tile('building', 'Chi tiết phòng', 'openGroup', 'data-g="rooms"')}</div>
    <h3 class="sec">Hệ thống</h3><p class="secsub">Cài đặt, sao lưu và tài khoản</p>
    <div class="tg">${tile('gear', 'Cài đặt', 'goTab', 'data-tab="settings"')}${tile('shield', 'Sao lưu', 'goTab', 'data-tab="settings"')}${tile('user', 'Tài khoản', 'acct')}${CLOUD ? tile('logout', 'Đăng xuất', 'logout') : ''}</div>`;
}

/* ---------- Hộp thoại thao tác nhanh ---------- */

function bellDialog() {
  alertsCache = alertItems();
  const d = $('#dlg2');
  d.innerHTML = `<div class="row spread" style="margin-bottom:8px"><h2>Thông báo</h2><button class="btn sm" id="bc">Đóng</button></div>
    ${alertsCache.length ? alertsCache.map((a, i) => `<div class="row spread person"><span>${esc(a.text)}</span><button class="btn sm" data-ba="${i}">Xem</button></div>`).join('') : '<div class="muted">Không có thông báo mới.</div>'}`;
  d.showModal();
  $('#bc').onclick = () => d.close();
  d.querySelectorAll('[data-ba]').forEach(b => { b.onclick = () => { d.close(); const a = alertsCache[Number(b.dataset.ba)]; if (a) a.go(); }; });
}
function acctDialog() {
  const d = $('#dlg2');
  const st = {synced: 'Đã đồng bộ', saving: 'Đang lưu…', offline: 'Ngoại tuyến', loading: 'Đang tải…'}[syncStatus] || '';
  d.innerHTML = `<div class="row spread" style="margin-bottom:8px"><h2>Tài khoản</h2><button class="btn sm" id="ac">Đóng</button></div>
    ${CLOUD && me ? `<p style="margin:0 0 4px">ID: <b>${esc(me.id)}</b> <span class="chip">${me.admin ? 'Quản trị viên' : 'Nhân viên'}</span></p>
      <p class="muted" style="margin:0 0 4px">☁ ${st}</p><p class="muted" style="margin:0 0 12px">${backupText() || ''}</p>
      <div class="row"><button class="btn" id="aset">Cài đặt</button><button class="btn danger" id="aout">Đăng xuất</button></div>` : '<p class="muted">Chế độ thử: chưa đăng nhập.</p>'}`;
  d.showModal();
  $('#ac').onclick = () => d.close();
  if (CLOUD && me) { $('#aset').onclick = () => { d.close(); ui.tab = 'settings'; render(); }; $('#aout').onclick = () => { d.close(); doLogout(); }; }
}

function groupHead(title, sub) {
  return `<div class="row spread" style="margin-bottom:10px"><button class="btn sm" data-act="homeBack">‹ Quay lại</button><span class="muted">${sub || ''}</span></div><h2 style="margin-bottom:8px">${title}</h2>`;
}
function viewGroupRooms() {
  const floors = [...S.floors].sort((a, b) => a - b), rented = S.rooms.filter(r => r.active).length;
  $('#view').innerHTML = groupHead('🏢 Phòng', `${floors.length} tầng · ${S.rooms.length} phòng · ${rented} đang thuê`) + (floors.map(f => {
    const rooms = S.rooms.filter(r => r.floor === f).sort((a, b) => nat(a.name, b.name));
    return `<h3 class="floorh">${floorLbl(f)} <span class="muted" style="font-weight:400;font-size:13px">· ${rooms.length} phòng · ${rooms.filter(r => r.active).length} đang thuê</span></h3>
      <div class="cards">${rooms.map(r => {
        const c = activeContract(r.id), ps = peopleOf(r.id), t = tamtruInfo(r.id), rt = roomTenant(r), cs = c ? contractState(c) : null;
        return `<div class="card"><div class="room-head"><div><h3>Phòng ${esc(r.name)}</h3><div class="muted">${esc(rt.name) || 'Chưa có người thuê'}${rt.phone ? ' · ' + esc(rt.phone) : ''}</div></div><span class="chip ${r.active ? '' : 'off'}">${r.active ? 'Đang thuê' : 'Trống'}</span></div>
          <div class="lines" style="border:0;margin:0;padding:0">
            <div><span>Giá phòng</span><span>${fmt(r.rent)}</span></div>
            <div><span>Số người ở</span><span>${roomPeople(r)} người</span></div>
            <div><span>Tạm trú</span><span class="${t.n && t.done === t.n ? 'good' : t.n ? 'warn' : 'muted'}">${t.n ? t.done + '/' + t.n + ' đã khai báo' : '—'}</span></div>
            <div><span>Ngày ký hợp đồng</span><span>${c ? fmtDate(c.signed || c.start) || '—' : '<i class="muted">Chưa có hợp đồng</i>'}</span></div>
            ${c ? `<div><span>Thời hạn</span><span>${fmtDate(c.start) || '—'} → ${c.end ? fmtDate(c.end) : 'không thời hạn'}</span></div>
            <div><span>Tình trạng HĐ</span><span class="${cs[1] === 'bad' ? 'bad' : cs[1] === 'warn' ? 'warn' : 'good'}">${cs[0]}</span></div>
            ${c.deposit ? `<div><span>Tiền cọc</span><span>${fmt(c.deposit)}</span></div>` : ''}` : ''}
          </div>
          ${ps.length ? `<details open><summary>Khách đang ở (${ps.length})</summary>${ps.map(p => `<div class="person"><b>${esc(p.name)}</b> <span class="chip ${p.tamtru === 'yes' ? '' : 'warn'}">${p.tamtru === 'yes' ? 'Đã tạm trú' : 'Chưa tạm trú'}</span>
            <div class="muted" style="font-size:13px">${[p.phone && '📞 ' + esc(p.phone), p.cccd && 'CCCD ' + esc(p.cccd), p.hometown && esc(p.hometown), p.moveIn && 'vào ở ' + fmtDate(p.moveIn)].filter(Boolean).join(' · ') || '—'}</div></div>`).join('')}</details>` : ''}
          <div class="row" style="margin-top:10px"><button class="btn sm primary" data-act="roomDetail" data-room="${r.id}">Chi tiết / chỉnh sửa</button>${(activeContract(r.id) || peopleOf(r.id).length) ? `<button class="btn sm danger" data-act="endContract" data-room="${r.id}" ${ui.liq ? 'style="background:#ef4444;color:#fff;border-color:#ef4444;font-weight:700"' : ''}>⏹ Kết thúc hợp đồng</button>` : ''}${(!activeContract(r.id) && !peopleOf(r.id).length) ? `<button class="btn sm primary" data-act="fillRoom" data-room="${r.id}">➕ Lấp phòng</button>` : ''}</div></div>`;
      }).join('') || '<div class="muted">Tầng này chưa có phòng.</div>'}</div>`;
  }).join('') || '<div class="card empty">Chưa có phòng nào. Vào tab Phòng để thêm.</div>');
}
function viewGroupMoney() {
  const m = ui.hm, bs = monthBills(m), y = m.slice(0, 4);
  const T = {rent: 0, elec: 0, water: 0, svc: 0, extra: 0, kwh: 0, total: 0, paid: 0};
  bs.forEach(b => { const c = calc(b); T.rent += b.rent || 0; T.elec += c.elec; T.water += c.water; T.svc += (b.mgmt || 0) + c.svc; T.extra += b.extra || 0; T.kwh += c.kwh; T.total += c.total; if (b.paid) T.paid += c.total; });
  let yearPaid = 0, allPaid = 0, yearSvc = 0;
  Object.entries(S.bills).forEach(([mm, v]) => Object.values(v).forEach(b => { const c = calc(b); if (b.paid) { allPaid += c.total; if (mm.slice(0, 4) === y) yearPaid += c.total; } if (mm.slice(0, 4) === y) yearSvc += (b.mgmt || 0) + c.svc; }));
  $('#view').innerHTML = groupHead('💰 Thu tiền', 'Cả nhà trọ') + `
    <div class="monthbar"><button class="btn" data-act="hmPrev">‹</button><input type="month" id="hmIn" value="${m}"><button class="btn" data-act="hmNext">›</button></div>
    <div class="grid stats">
      <div class="stat"><small>Tổng phải thu ${monthLabel(m)}</small><b>${fmt(T.total)}</b></div>
      <div class="stat"><small>Đã thu</small><b class="good">${fmt(T.paid)}</b></div>
      <div class="stat"><small>Còn thiếu</small><b class="${T.total - T.paid ? 'warn' : ''}">${fmt(T.total - T.paid)}</b></div>
      <div class="stat"><small>Tiền dịch vụ cả nhà</small><b>${fmt(T.svc)}</b></div>
    </div>
    <div class="grid stats">
      <div class="stat"><small>Đã thu cả năm ${y}</small><b class="good">${fmt(yearPaid)}</b></div>
      <div class="stat"><small>Dịch vụ cả năm ${y}</small><b>${fmt(yearSvc)}</b></div>
      <div class="stat"><small>Tổng đã thu từ trước đến nay</small><b class="good">${fmt(allPaid)}</b></div>
    </div>
    <div class="card"><h3 style="font-size:15px;margin-bottom:6px">Tổng hợp theo danh mục</h3><div class="lines" style="border:0;margin:0;padding:0">
      <div><span>Tiền phòng</span><span>${fmt(T.rent)}</span></div><div><span>Tiền điện (${fmtN(T.kwh)} kWh)</span><span>${fmt(T.elec)}</span></div>
      <div><span>Tiền nước</span><span>${fmt(T.water)}</span></div><div><span>Tiền dịch vụ</span><span>${fmt(T.svc)}</span></div><div><span>Chi phí phát sinh</span><span>${fmt(T.extra)}</span></div></div></div>
    <h3 class="floorh">Từng phòng: điện, nước, dịch vụ</h3>
    ${bs.length ? `<div class="card scroll"><table><tr><th>Phòng</th><th>Tiền phòng</th><th>Điện (kWh)</th><th>Tiền điện</th><th>Người</th><th>Tiền nước</th><th>Dịch vụ</th><th>Phát sinh</th><th>Tổng</th><th>Thu</th></tr>
      ${bs.map(b => { const c = calc(b); return `<tr><td>T${floorOf(b)} · ${esc(b.roomName)}</td><td>${fmt(b.rent)}</td><td>${b.new == null ? '—' : fmtN(c.kwh)}</td><td>${fmt(c.elec)}</td><td>${b.people}</td><td>${fmt(c.water)}</td><td>${fmt(b.mgmt)}</td><td>${b.extra ? fmt(b.extra) : '—'}</td><td><b>${fmt(c.total)}</b></td><td class="${b.paid ? 'good' : 'warn'}">${b.paid ? '✓ ' + (b.paidAt ? fmtDate(b.paidAt) : '') : 'Chưa'}</td></tr>`; }).join('')}
      <tr><td><b>Tổng</b></td><td>${fmt(T.rent)}</td><td>${fmtN(T.kwh)}</td><td>${fmt(T.elec)}</td><td></td><td>${fmt(T.water)}</td><td>${fmt(T.svc)}</td><td>${fmt(T.extra)}</td><td><b>${fmt(T.total)}</b></td><td class="good">${fmt(T.paid)}</td></tr></table></div>`
      : '<div class="card empty">Chưa có hóa đơn tháng này. Vào tab Hóa đơn để tạo.</div>'}`;
}



$('#view').addEventListener('input', e => { if (e.target.id === 'hmIn' && e.target.value) { ui.hm = e.target.value; render(); } });

/* ---------- Thao tác (bấm nút) ---------- */
$('#view').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, rid = a.dataset.room;
  if (act === 'ht') { ui.ht = a.dataset.v; render(); }
  else if (act === 'goTab') { ui.tab = a.dataset.tab; ui.group = ''; render(); window.scrollTo(0, 0); }
  else if (act === 'openGroup') { ui.group = a.dataset.g; render(); window.scrollTo(0, 0); }
  else if (act === 'homeBack' || act === 'back') goBack();
  else if (act === 'hmPrev') { ui.hm = shiftMonth(ui.hm, -1); render(); }
  else if (act === 'hmNext') { ui.hm = shiftMonth(ui.hm, 1); render(); }
  else if (act === 'acct') acctDialog();
  else if (act === 'alertGo') { const al = alertsCache[Number(a.dataset.i)]; if (al) al.go(); }
});
