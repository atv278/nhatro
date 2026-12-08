'use strict';
/* ---------- Invoice (image) ---------- */
let inv = {blob: null, url: null, b: null};
function invoiceCanvas(b, month) {
  month = month || ui.month;
  const c = calc(b), W = 760, P = 36, house = S.house || 'Nhà trọ';
  const rows = [['Tiền phòng', rentTxt(b) + ' · tính từ 01/' + month.slice(5) + '/' + month.slice(0, 4), fmt(b.rent)],
    ['Tiền điện', b.new == null ? 'Chưa chốt số điện' : `Số cũ ${fmtN(b.old)} → Số mới ${fmtN(b.new)} = ${fmtN(c.kwh)} kWh × ${fmtN(b.elecPrice)} VNĐ/kWh`, fmt(c.elec)],
    ['Tiền nước', `${fmtN(b.people)} ${bWaterU(b)} × ${fmtN(b.waterPrice)} VNĐ`, fmt(c.water)],
    ['Tiền dịch vụ', mgmtTxt(b) + ' VNĐ', fmt(b.mgmt)]];
  svcShown(b).forEach(x => rows.push([x.name, `${fmtN(x.qty)} ${x.unit} × ${fmtN(x.price)} VNĐ`, fmt(x.amount)]));
  if (b.extra) rows.push(['Chi phí phát sinh khác', b.extraNote || '', fmt(b.extra)]);
  const H = 250 + rows.length * 66 + 120, k = 2;
  const cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k;
  const g = cv.getContext('2d'); g.scale(k, k);
  const F = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif';
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#4f46e5'; g.fillRect(0, 0, W, 104);
  g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = `700 28px ${F}`; g.fillText(house.toUpperCase(), W / 2, 46, W - 2 * P);
  g.font = `500 18px ${F}`; g.fillText('HÓA ĐƠN TIỀN PHÒNG — ' + monthLabel(month).toUpperCase(), W / 2, 78);
  g.textAlign = 'left'; g.fillStyle = '#1b1f3b';
  let y = 148;
  const info = [['Phòng', `Phòng ${b.roomName} (${floorLbl(floorOf(b))})`], ['Người thuê', b.tenant || '—'], ['Số điện thoại', b.phone || '—']];
  info.forEach(([l, v]) => { g.font = `400 18px ${F}`; g.fillStyle = '#6b7090'; g.fillText(l, P, y); g.font = `600 20px ${F}`; g.fillStyle = '#1b1f3b'; g.fillText(v, P + 150, y, W - P * 2 - 150); y += 34; });
  y += 4; g.strokeStyle = '#d5dcd9'; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(P, y); g.lineTo(W - P, y); g.stroke(); g.setLineDash([]); y += 38;
  rows.forEach(([l, d, a]) => {
    g.fillStyle = '#1b1f3b'; g.font = `600 21px ${F}`; g.textAlign = 'left'; g.fillText(l, P, y);
    g.textAlign = 'right'; g.font = `600 21px ${F}`; g.fillText(a, W - P, y);
    if (d) { g.textAlign = 'left'; g.fillStyle = '#6b7090'; g.font = `400 16px ${F}`; g.fillText(d, P, y + 24, W - P * 2); }
    y += 66;
  });
  g.strokeStyle = '#4f46e5'; g.lineWidth = 2; g.beginPath(); g.moveTo(P, y - 28); g.lineTo(W - P, y - 28); g.stroke();
  y += 14; g.textAlign = 'left'; g.fillStyle = '#1b1f3b'; g.font = `700 24px ${F}`; g.fillText('TỔNG CỘNG', P, y);
  g.textAlign = 'right'; g.fillStyle = '#4f46e5'; g.font = `800 32px ${F}`; g.fillText(fmt(c.total), W - P, y + 2);
  y += 48; g.textAlign = 'left'; g.font = `600 18px ${F}`;
  g.fillStyle = b.paid ? '#15803d' : '#b45309';
  g.fillText(b.paid ? '✓ Đã thu' + (b.paidAt ? ' ngày ' + fmtDate(b.paidAt) : '') : 'Chưa thu tiền', P, y);
  g.textAlign = 'right'; g.fillStyle = '#9aa0c3'; g.font = `400 14px ${F}`; g.fillText('Cảm ơn quý khách', W - P, y);
  return cv;
}
const billMonth = new WeakMap();
const bmOf = b => billMonth.get(b) || ui.month;
const billBlob = b => new Promise(r => invoiceCanvas(b, bmOf(b)).toBlob(r, 'image/png'));
const billFile = (b, blob) => new File([blob], `hoadon-P${b.roomName}-${bmOf(b)}.png`, {type: 'image/png'});
function saveBlob(blob, name) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
function sendZalo(b) {
  const ph = String(b.phone || '').replace(/[^\d+]/g, '');
  if (ph.length < 9) { alert('Phòng ' + b.roomName + ' chưa có số điện thoại người thuê. Hãy nhập số điện thoại vào hóa đơn hoặc hồ sơ khách.'); return; }
  const num84 = ph.startsWith('+') ? ph.slice(1) : ph.startsWith('84') ? ph : '84' + ph.replace(/^0/, '');
  const p = billBlob(b); let copied = false;
  try { navigator.clipboard.write([new ClipboardItem({'image/png': p})]).then(() => { copied = true; }).catch(() => {}); } catch (e) {}
  window.open('https://zalo.me/' + num84, '_blank');
  p.then(blob => setTimeout(() => {
    if (copied) alert('Đã sao chép ảnh hóa đơn phòng ' + b.roomName + '. Trong Zalo: chạm giữ ô chat → Dán → Gửi.');
    else { saveBlob(blob, billFile(b, blob).name); alert('Đã lưu ảnh hóa đơn về máy. Trong Zalo: bấm biểu tượng ảnh/đính kèm để chọn ảnh vừa lưu rồi gửi.'); }
  }, 600));
}
const CRC_T = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function makeZip(files) { // files: [{name, data:Uint8Array}] — lưu không nén (PNG đã nén sẵn)
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  files.forEach(f => {
    const nm = enc.encode(f.name), crc = crc32(f.data), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(h.buffer), nm, f.data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, f.data.length, true); c.setUint32(24, f.data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    cen.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + f.data.length;
  });
  const cl = cen.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], {type: 'application/zip'});
}

