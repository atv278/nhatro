'use strict';
async function bulkInvoiceDialog() {
  const d = $('#dlg2'); let opened = false;
  const paint = () => {
    const m = ui.month, bs = monthBills(m), rooms = [...S.rooms].filter(r => isOcc(r) || (S.bills[m] || {})[r.id]).sort((a, b) => (a.floor - b.floor) || nat(a.name, b.name));
    const missing = rooms.filter(r => isOcc(r) && !(S.bills[m] || {})[r.id]).length, lbs = bs.filter(isLocked);
    d.innerHTML = `<div class="row spread" style="margin-bottom:8px"><h2>Lập phiếu thu</h2><button class="btn sm" id="bic">Đóng</button></div>
      <div class="monthbar" style="margin-bottom:8px"><button type="button" class="btn" id="bm1">‹</button><input type="month" id="bmi" value="${m}"><button type="button" class="btn" id="bm2">›</button></div>
      <div class="muted" style="margin-bottom:8px">${rooms.length} phòng có khách · ${bs.length} phiếu đã lập · ${missing} phòng chưa lập</div>
      ${missing ? `<button class="btn primary" id="biMk" style="width:100%;margin-bottom:8px">➕ Lập phiếu cho tất cả ${missing} phòng chưa có</button>` : ''}
      ${lbs.length ? `<button class="btn" id="biAll" style="width:100%">📦 Chụp & lưu tất cả ${lbs.length} phiếu đã chốt (1 file ZIP)</button>
      <button class="btn" id="biShare" style="width:100%;margin-top:8px">📷 Chụp & chia sẻ tất cả (iPhone: Lưu vào Ảnh)</button>` : ''}
      <div style="margin-top:10px">${rooms.map(r => { const ex = (S.bills[m] || {})[r.id], b = ex || makeBill(r, m), c = calc(b);
        const det = [['Tiền phòng', fmt(b.rent)], ['Tiền điện', `${fmt(b.elecPrice)}/kWh · số cũ ${fmtN(b.old)}${b.new != null ? ' → mới ' + fmtN(b.new) : ' (chưa chốt số mới)'}`], ['Tiền nước', `${b.people} người × ${fmt(b.waterPrice)} = ${fmt(c.water)}`], ['Dịch vụ', fmt(b.mgmt)]]
          .concat(svcShown(b).map(x => [x.name, `${fmtN(x.qty)} ${x.unit} × ${fmt(x.price)} = ${fmt(x.amount)}`])).concat(b.extra ? [['Chi phí khác' + (b.extraNote ? ' (' + b.extraNote + ')' : ''), fmt(b.extra)]] : []);
        const who = roomTenant(r);
        return `<div class="person"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span><b>${floorLbl(r.floor)} · P${esc(r.name)}</b> ${ex ? '<span class="chip">Đã lập phiếu</span>' : '<span class="chip warn">Chưa lập</span>'}<br><span class="muted" style="font-size:13px">${esc(who.name || '—')}${who.phone ? ' · ' + esc(who.phone) : ''}</span></span>
        <span class="row" style="gap:6px">${ex && !isLocked(ex) ? '<span class="muted" style="font-size:12.5px">Chưa chốt số</span>' : ex ? `<button class="btn sm" data-bv="${r.id}">Xem</button><button class="btn sm primary" data-bp="${r.id}">📷 Chụp ảnh</button><button class="btn sm" data-bz="${r.id}">Zalo</button>` : `<button class="btn sm primary" data-bn="${r.id}">Lập phiếu</button>`}</span></div>
        <div style="margin-top:6px;font-size:13px;color:var(--muted)">${det.map(([l, v]) => `<div style="display:flex;justify-content:space-between;gap:10px"><span style="white-space:nowrap">${esc(l)}</span><span style="text-align:right">${v}</span></div>`).join('')}<div style="display:flex;justify-content:space-between;gap:10px;color:var(--ink);font-weight:600"><span>Tạm tính${b.new == null ? ' (chưa gồm tiền điện)' : ''}</span><span>${fmt(c.total)}</span></div></div></div>`; }).join('') || '<div class="muted">Chưa có phòng nào có khách ở.</div>'}</div>
      <p class="muted" style="font-size:12.5px;margin-top:8px">Khi lập phiếu, số điện cũ lấy từ số mới của tháng trước; số của các tháng trước được giữ nguyên. "📷 Chụp ảnh" lưu ảnh hóa đơn của một phòng; Zalo mở chat theo số điện thoại và sao chép sẵn ảnh để bạn dán và gửi.</p>`;
    if (!opened) { opened = true; d.showModal(); }
    else { const old = d.querySelector('.dbk'); if (old) old.remove(); }
    $('#bic').onclick = () => d.close();
    $('#bm1').onclick = () => { ui.month = shiftMonth(ui.month, -1); paint(); }; $('#bm2').onclick = () => { ui.month = shiftMonth(ui.month, 1); paint(); };
    $('#bmi').onchange = e => { if (e.target.value) { ui.month = e.target.value; paint(); } };
    const mkAll = $('#biMk'); if (mkAll) mkAll.onclick = () => { createBills(m); paint(); };
    d.querySelectorAll('[data-bn]').forEach(x => { x.onclick = () => { createBills(m, x.dataset.bn); paint(); }; });
    d.querySelectorAll('[data-bv]').forEach(x => { x.onclick = () => showInvoice(S.bills[m][x.dataset.bv], true); });
    d.querySelectorAll('[data-bz]').forEach(x => { x.onclick = () => sendZalo(S.bills[m][x.dataset.bz]); });
    d.querySelectorAll('[data-bp]').forEach(x => { x.onclick = async () => {
      const b = S.bills[m][x.dataset.bp], blob = await billBlob(b), f = billFile(b, blob);
      try { if (navigator.canShare && navigator.canShare({files: [f]})) { await navigator.share({files: [f], title: 'Hóa đơn phòng ' + b.roomName}); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      saveBlob(blob, f.name);
    }; });
    const all = $('#biAll'); if (!all) return;
    const mk = async btn => { const t = btn.textContent; btn.disabled = true; btn.textContent = 'Đang tạo ảnh…'; const out = []; for (const b of lbs) { const blob = await billBlob(b); out.push({b, blob}); } return {out, done: () => { btn.disabled = false; btn.textContent = t; }}; };
    all.onclick = async () => {
      const {out, done} = await mk(all);
      const files = [];
      for (const {b, blob} of out) files.push({name: `hoadon-${ui.month}-tang${floorOf(b)}-P${String(b.roomName).replace(/[^\p{L}\p{N}]+/gu, '-')}.png`, data: new Uint8Array(await blob.arrayBuffer())});
      saveBlob(makeZip(files), `hoadon-${ui.month}.zip`); done();
    };
    $('#biShare').onclick = async () => {
      const btn = $('#biShare'), {out, done} = await mk(btn);
      const files = out.map(({b, blob}) => billFile(b, blob));
      try { if (navigator.canShare && navigator.canShare({files})) await navigator.share({files, title: 'Hóa đơn ' + monthLabel(m)}); else alert('Thiết bị này không hỗ trợ chia sẻ nhiều ảnh. Hãy dùng nút ZIP.'); } catch (e) {}
      done();
    };
  };
  paint();
}
function showInvoice(b, fromList) {
  if (!isLocked(b)) { alert('Phòng ' + b.roomName + ' chưa chốt số. Vào tab Chốt số, nhập số điện mới rồi bấm "Chốt số" thì mới xem được hóa đơn.'); return; }
  const d = $('#dlg'); inv = {blob: null, url: null, b};
  d.innerHTML = `<h2 style="margin-bottom:10px">Hóa đơn phòng ${esc(b.roomName)}</h2>
    <img id="invImg" alt="Hóa đơn" style="width:100%;border:1px solid var(--line);border-radius:10px;background:#fff">
    <p class="muted" style="font-size:12.5px;margin:6px 0">Trên iPhone: bấm "Chia sẻ / Lưu ảnh" rồi chọn "Lưu hình ảnh" hoặc gửi qua Zalo, Messenger…</p>
    <div class="row spread"><button class="btn" id="invClose">${fromList ? '‹ Quay lại danh sách' : 'Đóng'}</button>
      <div class="row"><button class="btn" id="invZalo">Zalo</button><button class="btn" id="invPrint">In</button><button class="btn primary" id="invShare">📷 Chia sẻ / Lưu ảnh</button></div></div>`;
  d.showModal();
  invoiceCanvas(b, bmOf(b)).toBlob(blob => {
    inv.blob = blob; inv.url = URL.createObjectURL(blob);
    const im = $('#invImg'); if (im) im.src = inv.url;
  }, 'image/png');
  $('#invClose').onclick = () => d.close();
  $('#invZalo').onclick = () => sendZalo(b);
  $('#invPrint').onclick = () => { if (!inv.url) return; $('#printArea').innerHTML = `<img src="${inv.url}" style="width:100%;max-width:700px;display:block;margin:0 auto">`; setTimeout(() => window.print(), 100); };
  $('#invShare').onclick = () => {
    if (!inv.blob) return;
    const name = `hoadon-P${b.roomName}-${bmOf(b)}.png`, file = new File([inv.blob], name, {type: 'image/png'});
    if (navigator.canShare && navigator.canShare({files: [file]})) {
      navigator.share({files: [file], title: 'Hóa đơn phòng ' + b.roomName}).catch(() => {});
    } else {
      const a = document.createElement('a'); a.href = inv.url; a.download = name; a.click();
    }
  };
}



/* ---------- Thao tác (bấm nút) ---------- */
$('#view').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, rid = a.dataset.room;
  if (act === 'invoice') { const bm = a.dataset.m || ui.month, b = (S.bills[bm] || {})[rid]; if (b) { billMonth.set(b, bm); showInvoice(b); } }
  else if (act === 'viewInv') { const m = curMonth(); ui.month = m; createBills(m); const b = (S.bills[m] || {})[rid]; if (b) showInvoice(b); else alert('Phòng này chưa có hóa đơn ' + monthLabel(m) + ' (phòng đang trống).'); }
  else if (act === 'bulkInv') { if (ui.tab === 'home') ui.month = curMonth(); bulkInvoiceDialog(); }
  else if (act === 'mkBills') { ui.month = curMonth(); bulkInvoiceDialog(); }
});
