'use strict';
function pickDialog(rid) {
  const free = S.people.filter(p => !p.roomId || p.moveOut).sort((a, b) => nat(a.name, b.name)), d = $('#dlg2');
  d.innerHTML = `<form method="dialog" id="kf"><h2 style="margin-bottom:12px">Chọn khách vào phòng</h2>
    ${free.length ? `<label>Khách chưa có phòng / đã rời</label><select name="pid">${free.map(p => `<option value="${p.id}">${esc(p.name)}${p.phone ? ' · ' + esc(p.phone) : ''}</option>`).join('')}</select>` : '<div class="muted">Không có khách nào chưa xếp phòng. Hãy dùng "Thêm người".</div>'}
    <div class="row spread" style="margin-top:16px"><button type="button" class="btn" id="kcancel">Hủy</button>${free.length ? '<button class="btn primary">Cho vào phòng</button>' : ''}</div></form>`;
  d.showModal();
  $('#kcancel').onclick = () => d.close();
  $('#kf').onsubmit = () => { const p = personOf(new FormData($('#kf')).get('pid')); if (p) { p.roomId = rid; p.moveIn = today(); p.moveOut = ''; afterChange(); } };
}
function contractDialog(cid, rid) {
  const c = S.contracts.find(x => x.id === cid) || {roomId: rid, tenantId: (peopleOf(rid)[0] || {}).id || '', signed: today(), start: today(), end: '', deposit: 0, note: ''};
  const cand = peopleOf(c.roomId); if (c.tenantId && !cand.some(p => p.id === c.tenantId) && personOf(c.tenantId)) cand.push(personOf(c.tenantId));
  const d = $('#dlg2');
  d.innerHTML = `<form method="dialog" id="cf"><h2 style="margin-bottom:12px">${cid ? 'Sửa hợp đồng' : 'Thêm hợp đồng'}</h2>
    <div class="f">
      <div style="grid-column:1/-1"><label>Người đứng tên hợp đồng</label><select name="tenantId" required>${cand.length ? cand.map(p => `<option value="${p.id}" ${p.id === c.tenantId ? 'selected' : ''}>${esc(p.name)}</option>`).join('') : '<option value="">(Hãy thêm người vào phòng trước)</option>'}</select></div>
      <div><label>Ngày ký hợp đồng</label><input name="signed" type="date" required value="${esc(c.signed || c.start)}"></div>
      <div><label>Ngày bắt đầu</label><input name="start" type="date" required value="${esc(c.start)}"></div>
      <div><label>Ngày hết hạn (trống = không thời hạn)</label><input name="end" type="date" value="${esc(c.end)}"></div>
      <div><label>Tiền cọc</label>${moneyIn('name="deposit"', c.deposit || 0)}</div>
      <div><label>Ghi chú</label><input name="note" value="${esc(c.note)}"></div>
    </div>
    <div class="row spread" style="margin-top:16px"><button type="button" class="btn" id="ccancel">Hủy</button><button class="btn primary">Lưu</button></div></form>`;
  d.showModal();
  $('#ccancel').onclick = () => d.close();
  $('#cf').onsubmit = () => {
    const f = new FormData($('#cf')), o = cid ? S.contracts.find(x => x.id === cid) : {id: uid(), roomId: c.roomId, ended: ''};
    Object.assign(o, {tenantId: f.get('tenantId'), signed: f.get('signed'), start: f.get('start'), end: f.get('end'), deposit: parseMoney(f.get('deposit')), note: String(f.get('note') || '').trim()});
    if (!cid) S.contracts.push(o);
    afterChange();
  };
}


function endContractDialog(rid) {
  const r = roomOf(rid); if (!r) return;
  const ps = peopleOf(rid), c = activeContract(rid), d = $('#dlg2');
  d.innerHTML = `<form method="dialog" id="ecf"><h2 style="margin-bottom:6px">Kết thúc hợp đồng</h2>
    <div style="margin-bottom:8px"><b>${floorLbl(r.floor)} · Phòng ${esc(r.name)}</b>${c ? `<div class="muted">Hợp đồng ký ${fmtDate(c.signed || c.start) || '—'}${c.deposit ? ' · cọc ' + fmt(c.deposit) : ''}</div>` : '<div class="muted">Phòng chưa có hợp đồng, chỉ cho khách rời phòng.</div>'}</div>
    ${ps.length ? `<div class="muted" style="margin-bottom:4px">Khách đang ở (${ps.length}):</div>${ps.map(p => `<div class="person"><b>${esc(p.name)}</b>${p.phone ? ' <span class="muted">· ' + esc(p.phone) + '</span>' : ''}</div>`).join('')}` : '<div class="muted">Phòng không có khách đang ở.</div>'}
    <label style="margin-top:12px">Ngày kết thúc / khách rời phòng</label><input type="date" name="day" required value="${today()}">
    <label style="margin-top:10px;display:flex;gap:8px;align-items:center"><input type="checkbox" name="leave" checked style="width:auto"> Cho tất cả khách trong phòng rời đi</label>
    <label style="margin-top:8px;display:flex;gap:8px;align-items:center"><input type="checkbox" name="empty" checked style="width:auto"> Chuyển phòng sang Trống</label>
    <div class="row spread" style="margin-top:16px"><button type="button" class="btn" id="ecc">Hủy</button><button class="btn danger">Kết thúc hợp đồng</button></div></form>`;
  d.showModal(); $('#ecc').onclick = () => d.close();
  $('#ecf').onsubmit = () => {
    const f = new FormData($('#ecf')), day = f.get('day') || today();
    if (c) c.ended = day;
    if (f.get('leave')) ps.forEach(p => { p.moveOut = day; });
    if (f.get('empty')) r.active = false;
    if (f.get('leave')) r.people = 0;
    afterChange();
  };
}
function newContractDialog(pre) {
  const d = $('#dlg2'), all = [...S.rooms].sort((a, b) => (a.floor - b.floor) || nat(a.name, b.name));
  const vac = all.filter(r => !activeContract(r.id) && !peopleOf(r.id).length);
  const free = S.people.filter(p => !p.roomId || p.moveOut).sort((a, b) => nat(a.name, b.name));
  const floors = [...new Set(vac.map(r => r.floor))];
  const sumTxt = floors.length ? floors.map(f => `${floorLbl(f)}: ${vac.filter(r => r.floor === f).length}/${all.filter(r => r.floor === f).length}`).join(' · ') : '';
  d.innerHTML = `<form method="dialog" id="ncf"><div style="position:sticky;top:-18px;z-index:3;background:var(--card);margin:-18px -18px 8px;padding:12px 18px 8px;border-bottom:1px solid var(--line)"><button type="button" class="btn sm" id="ncb">‹ Quay lại</button></div><h2 style="margin-bottom:4px">Lập hợp đồng mới</h2>
    <div class="muted" style="margin-bottom:10px">Còn <b>${vac.length}</b>/${all.length} phòng trống${sumTxt ? ' · ' + sumTxt : ''}</div>
    ${vac.length ? `<h3 style="margin:6px 0">1. Chọn phòng trống <span class="muted" style="font-weight:400;font-size:13px">(cuộn để xem thêm)</span></h3>
    <div class="row" style="gap:6px;margin-bottom:6px"><button type="button" class="btn sm primary" data-rf="all">Tất cả ${all.length}</button><button type="button" class="btn sm" data-rf="vac">🟢 Trống ${vac.length}</button><button type="button" class="btn sm" data-rf="occ">🔴 Đã ở ${all.length - vac.length}</button></div>
    <div id="ncl" style="max-height:230px;overflow-y:auto;border:1px solid var(--line);border-radius:12px;padding:0 10px;-webkit-overflow-scrolling:touch">
    ${all.map(r => { const free = vac.includes(r), t = free ? null : roomTenant(r), first = free && r.id === (pre && vac.some(v => v.id === pre) ? pre : vac[0].id); return `<label class="person" data-st="${free ? 'vac' : 'occ'}" style="display:flex;gap:10px;align-items:center;${free ? 'cursor:pointer' : 'opacity:.6;cursor:not-allowed'}"><input type="radio" name="rid" value="${r.id}" ${first ? 'checked' : ''} ${free ? '' : 'disabled'} ${first ? 'required' : ''} style="width:auto">
      <span style="flex:1"><b>${floorLbl(r.floor)} · Phòng ${esc(r.name)}</b> <span class="chip ${free ? '' : 'bad'}" style="margin-left:4px">${free ? '✔ Trống' : '✖ Đã ở'}</span><br><span class="muted" style="font-size:13px">${free ? 'Giá ' + fmt(r.rent) + '/tháng · Dịch vụ ' + fmt(r.mgmt != null ? r.mgmt : S.settings.mgmt) : esc((t && t.name) || 'Có khách thuê') + ' đang ở'}</span></span></label>`; }).join('')}
    </div>
    <h3 style="margin:14px 0 6px">2. Khách thuê</h3>
    <select name="pid" id="ncp"><option value="">+ Thêm khách mới</option>${free.map(p => `<option value="${p.id}">${esc(p.name)}${p.phone ? ' · ' + esc(p.phone) : ''}</option>`).join('')}</select>
    <div class="f" id="ncn" style="margin-top:8px">
      <div><label>Họ và tên *</label><input name="name"></div>
      <div><label>Số điện thoại</label><input name="phone" type="tel"></div>
      <div><label>Số CCCD / CMND</label><input name="cccd" inputmode="numeric"></div>
      <div><label>Ngày sinh</label><input name="dob" type="date"></div>
      <div><label>Quê quán</label><input name="hometown"></div>
      <div><label>Biển số xe</label><input name="plate"></div>
      <div><label>Tạm trú</label><select name="tamtru"><option value="no">Chưa khai báo</option><option value="yes">Đã khai báo</option></select></div>
      <div><label>Ngày khai báo tạm trú</label><input name="tamtruDate" type="date"></div>
    </div>
    <h3 style="margin:14px 0 6px">3. Hợp đồng</h3>
    <div class="f">
      <div><label>Ngày ký hợp đồng</label><input name="signed" type="date" required value="${today()}"></div>
      <div><label>Ngày bắt đầu ở</label><input name="start" type="date" required value="${today()}"></div>
      <div><label>Ngày hết hạn (trống = không thời hạn)</label><input name="end" type="date"></div>
      <div><label>Tiền cọc</label>${moneyIn('name="deposit"', 0)}</div>
      <div style="grid-column:1/-1"><label>Ghi chú</label><input name="note"></div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:14px 0 6px;flex-wrap:wrap"><h3 style="margin:0">4. Dịch vụ của phòng</h3><span class="row" style="gap:6px"><button type="button" class="btn sm" id="svEdit">✔ Xong</button><button type="button" class="btn sm primary" id="svAdd">+ Thêm dịch vụ</button></span></div>
    <div id="svBox" style="border:1px solid var(--line);border-radius:14px;overflow:hidden"></div>
    <div id="svRestoreBox" style="margin-top:6px"></div>
    <style>.svr{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:12px 14px;border-top:1px solid var(--line)}.svr:first-child{border-top:0}.svr .nm{min-width:0;flex:1}.svr b.pv{font-size:16px;display:block}.svr .chip{white-space:nowrap;flex:none}.mny{display:inline-flex;align-items:center;gap:6px}.mny input{max-width:150px;text-align:right}.mny b{font-size:13px}.svr input{margin-top:4px}.svr .unit{display:flex;gap:6px;align-items:center;margin-top:6px;font-size:13px}.svr .unit input{width:70px;margin:0}.svr .unit select{padding:6px 8px}.svx{border:0;background:none;color:var(--bad);font-size:18px;cursor:pointer;padding:2px 4px}</style>` : '<div class="muted" style="margin:10px 0">Không còn phòng trống. Hãy thêm phòng mới hoặc thanh lý hợp đồng.</div>'}
    <div class="row spread" style="margin-top:16px"><button type="button" class="btn" id="ncc">Hủy</button>${vac.length ? '<button class="btn primary">Tạo hợp đồng</button>' : '<button type="button" class="btn primary" id="ncadd">Thêm phòng</button>'}</div></form>`;
  d.showModal();
  let dirty = false; const ask = () => !dirty || confirm('Bạn đã nhập dữ liệu. Bạn có muốn hủy thêm khách hàng / hợp đồng này không? Dữ liệu đã nhập sẽ bị xóa.');
  const back = () => { if (ask()) { dirty = false; d.dataset.guard = ''; d.close(); } };
  $('#ncc').onclick = back; $('#ncb').onclick = back;
  d.dataset.guard = 'nc'; d._ncAsk = ask;
  if (!d._guarded) { d._guarded = true; d.addEventListener('cancel', e => { if (d.dataset.guard === 'nc' && d._ncAsk && !d._ncAsk()) e.preventDefault(); }); d.addEventListener('close', () => { d.dataset.guard = ''; }); }
  $('#ncf').addEventListener('input', () => { dirty = true; }); $('#ncf').addEventListener('change', e => { if (e.target.name !== 'rid') dirty = true; });
  { const ck = d.querySelector('#ncl input:checked'); if (ck) ck.closest('label').scrollIntoView({block: 'nearest'}); }
  if (!vac.length) { $('#ncadd').onclick = () => { d.close(); floorDialog(); }; return; }
  const sync = () => { const nw = !$('#ncp').value; $('#ncn').style.display = nw ? '' : 'none'; $('#ncn').querySelector('[name=name]').required = nw; };
  $('#ncp').onchange = sync; sync();
  const U = S.settings.units, Q = S.settings.qty;
  let hidden = [...S.settings.hidden], edit = true;
  const mk = k => ({rent: {k: 'rent', name: 'Tiền phòng', price: 0}, elec: {k: 'elec', name: 'Tiền điện', price: S.settings.elec, unit: U.elec, start: 0},
    water: {k: 'water', name: 'Tiền nước (người)', price: S.settings.water, unit: U.water, qty: 1}, mgmt: {k: 'mgmt', name: 'Dịch vụ chung (rác, wifi, máy giặt…)', price: S.settings.mgmt || 0, qty: Q.mgmt, unit: U.mgmt},
    extra: {k: 'extra', name: 'Chi phí khác', price: S.settings.extra || 0, qty: Q.extra, unit: U.extra, note: S.settings.extraNote || ''}})[k];
  const sv = ['rent', 'elec', 'water', 'mgmt', 'extra'].filter(k => !hidden.includes(k)).map(mk).concat((S.settings.services || []).map(x => ({k: 'c', id: x.id, name: x.name, price: x.price, qty: x.qty || 1, unit: x.unit || 'Tháng', perRoom: !!x.perRoom})));
  const roomLbl = () => { const r = roomOf($('#ncf').rid.value); return r ? floorLbl(r.floor) + ' · P.' + r.name : ''; };
  const unitSel = (i, cur) => { const o = ['Tháng', 'Người', 'Xe']; if (cur && !o.includes(cur)) o.push(cur); return `<select data-i="${i}" data-p="unit" style="width:auto;margin:0">${o.map(x => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`; };
  const rowH = (r, i) => {
    const del = r.k === 'rent' || r.k === 'elec' ? '' : `<button type="button" class="svx" data-sx="${i}" title="Xóa dịch vụ này">🗑</button>`;
    const nm = r.k === 'c' ? esc(r.name || '(chưa đặt tên)') : esc(r.name) + (r.k === 'extra' && r.note ? ` (${esc(r.note)})` : '');
    if (!edit) {
      const price = `${moneyStr(r.price) || 0} VNĐ` + (r.k === 'rent' ? '' : r.k === 'elec' ? ' /1 ' + esc(r.unit) : ` /${r.k === 'water' ? 1 : r.qty || 1} ${esc(r.unit)}`);
      const chip = r.k === 'rent' ? roomLbl() : r.k === 'elec' ? 'Số hiện tại: <b>' + (r.start || 0) + '</b>' : r.k === 'water' ? (r.qty || 1) + ' ' + esc(r.unit) : (r.qty || 1) + ' ' + esc(r.unit);
      return `<div class="svr"><div class="nm"><div>${nm}</div><b class="pv">${price}</b></div><span class="chip">${chip}</span></div>`;
    }
    const nameIn = r.k === 'c' ? `<input data-i="${i}" data-p="name" value="${esc(r.name)}" placeholder="Tên dịch vụ (VD: Giữ xe, Wifi…)">` : `<div>${esc(r.name)}</div>`;
    const noteIn = r.k === 'extra' ? `<input data-i="${i}" data-p="note" value="${esc(r.note)}" placeholder="Nội dung: rác, wifi, giữ xe…">` : '';
    let right = '', unit = '';
    if (r.k === 'rent') right = `<span class="chip">${roomLbl()}</span>`;
    else if (r.k === 'elec') { right = `<span class="chip">Số hiện tại <input type="number" inputmode="decimal" min="0" data-i="${i}" data-p="start" value="${r.start || 0}" style="width:80px"></span>`; unit = `<div class="unit">/ 1 ${unitSel(i, r.unit)}</div>`; }
    else if (r.k === 'water') unit = `<div class="unit">Số người: <input type="number" inputmode="numeric" min="0" data-i="${i}" data-p="qty" value="${r.qty ?? 1}"> ${unitSel(i, r.unit)}</div>`;
    else unit = `<div class="unit">/ <input type="number" inputmode="decimal" min="0" step="any" data-i="${i}" data-p="qty" value="${r.qty ?? 1}"> ${unitSel(i, r.unit)}</div>`;
    return `<div class="svr"><div class="nm">${nameIn}${noteIn}${moneyIn(`data-i="${i}" data-p="price" style="margin-top:6px"`, r.price)}${unit}</div><span style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">${right}${del}</span></div>`;
  };
  const draw = () => {
    $('#svBox').innerHTML = sv.length ? sv.map(rowH).join('') : '<div class="muted" style="padding:14px">Chưa có dịch vụ. Bấm "+ Thêm dịch vụ".</div>';
    $('#svEdit').textContent = edit ? '✔ Xong' : '✎ Chỉnh sửa dịch vụ';
    $('#svRestoreBox').innerHTML = hidden.length ? '<button type="button" class="btn sm" id="svRes">↺ Khôi phục dịch vụ đã xóa</button>' : '';
    const rs = $('#svRes'); if (rs) rs.onclick = () => { hidden.forEach(k => sv.splice(Math.min(sv.length, 5), 0, mk(k))); hidden = []; draw(); };
  };
  const fillRoom = () => { const f = $('#ncf'), r = roomOf(f.rid.value); if (!r) return; const rent = sv.find(x => x.k === 'rent'), el = sv.find(x => x.k === 'elec'), w = sv.find(x => x.k === 'water');
    if (rent) rent.price = r.rent || S.settings.rent || 0; if (el) el.start = r.startReading || 0; if (w) w.qty = Math.max(1, r.people || 1); sv.filter(x => x.perRoom).forEach(x => { x.qty = r.bikes || 0; }); draw(); };
  $('#svBox').addEventListener('input', e => { const t = e.target, i = t.dataset.i; if (i == null) return; const r = sv[Number(i)], p = t.dataset.p; if (!r) return; r[p] = p === 'price' ? parseMoney(t.value) : (p === 'qty' || p === 'start') ? (t.value === '' ? '' : Number(t.value)) : t.value; });
  $('#svBox').addEventListener('click', e => { const x = e.target.closest('[data-sx]'); if (!x) return; const i = Number(x.dataset.sx), r = sv[i]; if (!r) return; if (r.k !== 'c' && !hidden.includes(r.k)) hidden.push(r.k); sv.splice(i, 1); draw(); });
  $('#svEdit').onclick = () => { edit = !edit; draw(); };
  $('#svAdd').onclick = () => { sv.push({k: 'c', id: uid(), name: '', price: 0, qty: 1, unit: 'Tháng'}); edit = true; draw(); const ins = $('#svBox').querySelectorAll('[data-p=name]'); if (ins.length) ins[ins.length - 1].focus(); };
  $('#ncf').querySelectorAll('[name=rid]').forEach(x => x.addEventListener('change', fillRoom)); fillRoom();
  d.querySelectorAll('[data-rf]').forEach(bt => { bt.onclick = () => { d.querySelectorAll('[data-rf]').forEach(x => x.classList.toggle('primary', x === bt)); d.querySelectorAll('#ncl [data-st]').forEach(l => { l.style.display = bt.dataset.rf === 'all' || l.dataset.st === bt.dataset.rf ? 'flex' : 'none'; }); }; });
  $('#ncf').onsubmit = () => {
    const f = new FormData($('#ncf')), g = k => String(f.get(k) || '').trim(), rid = f.get('rid'), r = roomOf(rid); if (!r) return;
    let p = f.get('pid') ? personOf(f.get('pid')) : null;
    if (!p) { p = {id: uid()}; Object.assign(p, {name: g('name'), phone: g('phone'), cccd: g('cccd'), dob: g('dob'), hometown: g('hometown'), plate: g('plate'), tamtru: g('tamtru'), tamtruDate: g('tamtruDate'), note: '', moveOut: ''}); S.people.push(p); }
    Object.assign(p, {roomId: rid, moveIn: g('start') || today(), moveOut: ''});
    S.contracts.push({id: uid(), roomId: rid, tenantId: p.id, signed: g('signed'), start: g('start'), end: g('end'), deposit: parseMoney(f.get('deposit')), note: g('note'), ended: ''});
    r.active = true;
    const g1 = k => sv.find(x => x.k === k), has = k => !!g1(k);
    const rent = has('rent') ? g1('rent').price : 0, elec = has('elec') ? g1('elec').price : S.settings.elec;
    r.startReading = has('elec') ? (Number(g1('elec').start) || 0) : 0;
    const m = curMonth(), upd = (rm, b) => { if (!b || b.paid) return; b.rent = rm.rent || 0; b.elecPrice = rm.elecPrice != null ? rm.elecPrice : S.settings.elec; b.mgmt = rm.mgmt != null ? rm.mgmt : mgmtAmt(); b.extra = rm.extra != null ? rm.extra : extraAmt(); b.extraNote = rm.extra != null ? (rm.extraNote || '') : (S.settings.extraNote || ''); b.waterPrice = S.settings.water; b.svc = svcSnap(rm); syncBillParts(b); if (b.new == null && prevReading(rm.id, m) == null) b.old = rm.startReading || 0; };
    const st = S.settings;
    Object.assign(st, {rent, elec, water: has('water') ? g1('water').price : 0, mgmt: has('mgmt') ? g1('mgmt').price : 0, extra: has('extra') ? g1('extra').price : 0, extraNote: has('extra') ? (g1('extra').note || '').trim() : '', hidden: [...hidden]});
    st.units = {elec: has('elec') ? (g1('elec').unit || 'KWh') : U.elec, water: has('water') ? (g1('water').unit || 'Người') : U.water, mgmt: has('mgmt') ? (g1('mgmt').unit || 'Tháng') : U.mgmt, extra: has('extra') ? (g1('extra').unit || 'Tháng') : U.extra};
    st.qty = {mgmt: has('mgmt') ? (Number(g1('mgmt').qty) || 1) : 1, extra: has('extra') ? (Number(g1('extra').qty) || 1) : 1};
    const xr = sv.find(x => x.perRoom); if (xr) r.bikes = Number(xr.qty) || 0;
    st.services = sv.filter(x => x.k === 'c' && x.name.trim()).map(x => ({id: x.id, name: x.name.trim(), price: x.price || 0, qty: x.perRoom ? 1 : (Number(x.qty) || 1), unit: (x.unit || '').trim() || 'Tháng', perRoom: !!x.perRoom}));
    S.rooms.forEach(x => { x.mgmt = null; x.elecPrice = null; x.extra = null; x.extraNote = ''; });
    r.rent = rent; if (has('water')) r.people = Math.max(0, Number(g1('water').qty) || 0);
    S.rooms.forEach(x => upd(x, (S.bills[m] || {})[x.id]));
    afterChange();
  };
}
function liquidateDialog() {
  const d = $('#dlg2'), floors = [...S.floors].sort((a, b) => a - b), occ = r => !!activeContract(r.id) || peopleOf(r.id).length > 0;
  const n = S.rooms.filter(occ).length;
  d.innerHTML = `<form method="dialog" id="lqf"><h2 style="margin-bottom:4px">Thanh lý hợp đồng</h2>
    <div class="muted" style="margin-bottom:8px">Chọn phòng cần thanh lý · <b>${n}</b>/${S.rooms.length} phòng đang có khách</div>
    <div id="lql" style="max-height:340px;overflow-y:auto;border:1px solid var(--line);border-radius:12px;padding:0 10px">
    ${floors.map(f => { const rs = S.rooms.filter(r => r.floor === f).sort((a, b) => nat(a.name, b.name)); return `<div style="position:sticky;top:0;background:var(--card);padding:8px 0 4px;z-index:1"><b style="color:#ec4899">${floorLbl(f)}</b> <span class="muted" style="font-size:13px">· ${rs.length} phòng · ${rs.filter(occ).length} đang ở</span></div>` +
      (rs.map(r => { const o = occ(r), t = roomTenant(r), c = activeContract(r.id); return `<label class="person" style="display:flex;gap:10px;align-items:center;${o ? 'cursor:pointer' : 'opacity:.55;cursor:not-allowed'}"><input type="radio" name="rid" value="${r.id}" ${o ? '' : 'disabled'} required style="width:auto"><span style="flex:1"><b>Phòng ${esc(r.name)}</b> <span class="chip ${o ? 'bad' : ''}" style="margin-left:4px">${o ? '✖ Đã ở' : '✔ Trống'}</span><br><span class="muted" style="font-size:13px">${o ? esc(t.name || 'Có khách') + (t.phone ? ' · ' + esc(t.phone) : '') + (c ? ' · HĐ ký ' + (fmtDate(c.signed || c.start) || '—') : ' · chưa có hợp đồng') : 'Phòng trống, không cần thanh lý'}</span></span></label>`; }).join('') || '<div class="muted" style="padding:8px 0">Tầng chưa có phòng.</div>'); }).join('') || '<div class="muted" style="padding:12px 0">Chưa có phòng nào.</div>'}
    </div>
    <div class="row spread" style="margin-top:14px"><button type="button" class="btn" id="lqc">Hủy</button>${n ? '<button class="btn danger">Tiếp tục thanh lý</button>' : ''}</div></form>`;
  d.showModal(); $('#lqc').onclick = () => d.close();
  $('#lqf').onsubmit = () => { const rid = new FormData($('#lqf')).get('rid'); if (rid) setTimeout(() => endContractDialog(rid), 50); };
}
function pickRoomDialog(kind) {
  const d = $('#dlg2');
  let rooms = S.rooms.filter(r => kind === 'contract' ? (!activeContract(r.id) && !peopleOf(r.id).length) : !!activeContract(r.id));
  rooms = [...rooms].sort((a, b) => (a.floor - b.floor) || nat(a.name, b.name));
  const title = kind === 'contract' ? 'Lập hợp đồng mới' : 'Thanh lý hợp đồng';
  d.innerHTML = `<form method="dialog" id="prf"><h2 style="margin-bottom:12px">${title}</h2>
    ${rooms.length ? `<label>Chọn phòng</label><select name="rid">${rooms.map(r => `<option value="${r.id}">${floorLbl(r.floor)} · Phòng ${esc(r.name)}${roomTenant(r).name ? ' — ' + esc(roomTenant(r).name) : ''}</option>`).join('')}</select>
      ${kind === 'liquidate' ? `<label style="margin-top:12px;display:flex;gap:8px;align-items:center"><input type="checkbox" name="leave" checked style="width:auto"> Cho tất cả người ở rời phòng</label>
      <label style="margin-top:8px;display:flex;gap:8px;align-items:center"><input type="checkbox" name="empty" checked style="width:auto"> Chuyển phòng sang trạng thái Trống</label>` : ''}`
      : `<div class="muted">${kind === 'contract' ? 'Không còn phòng trống (phòng đang có khách thuê không được chọn). Hãy thêm phòng mới hoặc thanh lý hợp đồng.' : 'Không có phòng nào đang có hợp đồng.'}</div>`}
    <div class="row spread" style="margin-top:16px"><button type="button" class="btn" id="prc">Hủy</button>${rooms.length ? `<button class="btn primary">${kind === 'contract' ? 'Tiếp tục' : 'Thanh lý'}</button>` : ''}</div></form>`;
  d.showModal();
  $('#prc').onclick = () => d.close();
  $('#prf').onsubmit = () => {
    const f = new FormData($('#prf')), rid = f.get('rid'), r = roomOf(rid); if (!r) return;
    if (kind === 'contract') {
      setTimeout(() => {
        if (!peopleOf(rid).length) { roomDetail(rid); alert('Phòng chưa có người ở. Hãy thêm người ở, rồi bấm "+ Thêm hợp đồng".'); } else contractDialog(null, rid);
      }, 50);
    } else {
      const c = activeContract(rid); if (c) c.ended = today();
      if (f.get('leave')) peopleOf(rid).forEach(p => { p.moveOut = today(); });
      if (f.get('empty')) r.active = false;
      afterChange();
    }
  };
}


/* ---------- Thao tác (bấm nút) ---------- */
$('#view').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, rid = a.dataset.room;
  if (act === 'endContract') endContractDialog(rid);
  else if (act === 'fillRoom') newContractDialog(rid);
  else if (act === 'newContract') newContractDialog();
  else if (act === 'liquidate') { ui.liq = true; ui.tab = 'rooms'; ui.group = ''; render(); window.scrollTo(0, 0); }
});
