'use strict';
/* ---------- Invoice (image) ---------- */
let inv = {blob: null, url: null, b: null};
function invoiceCanvas(b, month) {
  month = month || ui.month;
  const c = calc(b), house = S.house || 'Nhà trọ', d = n => fmtN(n) + 'đ';
  const [yy, mm] = month.split('-').map(Number), days = new Date(yy, mm, 0).getDate();
  const p2 = n => String(n).padStart(2, '0'), nx = new Date(yy, mm, 1);
  const R = bRent(b), M = bMgmt(b), rentIsMonth = true;
  // mỗi dòng: [khoản thu, đơn giá, [dòng sử dụng...], thành tiền]
  const rows = [
    ['Tiền phòng', d(b.rent) + '/tháng', [days + ' Ngày', `01/${p2(mm)}/${yy} - 01/${p2(nx.getMonth() + 1)}/${nx.getFullYear()}`], b.rent],
    ['Tiền điện', d(b.elecPrice) + '/KWh', b.new == null ? ['Chưa chốt số điện'] : [fmtN(c.kwh) + ' KWh', `Số cũ: ${b.old}, Số mới: ${b.new}`], c.elec],
    ['Tiền nước (người)', d(b.waterPrice) + '/' + bWaterU(b), [fmtN(b.people) + ' ' + bWaterU(b)], c.water],
    ['Dịch vụ', d(M.p) + '/' + M.u, [fmtN(M.q) + ' ' + M.u], b.mgmt]
  ];
  svcShown(b).forEach(x => rows.push([x.name, d(x.price) + '/' + x.unit, [fmtN(x.qty) + ' ' + x.unit], x.amount]));
  if (b.extra) rows.push(['Chi phí khác' + (b.extraNote ? ' (' + b.extraNote + ')' : ''), '', [''], b.extra]);
  const remain = b.paid ? 0 : c.total;
  const W = 1100, P = 40, k = 2, F = '"Times New Roman",Times,"Noto Serif",serif', SS = '"Times New Roman",Times,serif';
  const col = [P, P + 270, P + 560, P + 860, W - P]; // 4 cột
  const rowH = r => Math.max(46, 18 + r[2].length * 28);
  const hdrH = 36, totH = 40;
  const tableH = hdrH + rows.reduce((a, r) => a + rowH(r), 0) + totH * 2;
  const H = 110 + 70 + 28 + tableH + 190;
  const cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k;
  const g = cv.getContext('2d'); g.scale(k, k);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  const txt = (t, x, y, o = {}) => { g.font = `${o.i ? 'italic ' : ''}${o.b ? 'bold ' : ''}${o.s || 18}px ${F}`; g.fillStyle = o.c || '#000'; g.textAlign = o.a || 'left'; g.fillText(t, x, y, o.w); };
  txt('HÓA ĐƠN TIỀN THUÊ NHÀ', W / 2, 52, {b: 1, s: 30, a: 'center'});
  txt(`${house} - T.${p2(mm)}-${yy}`, W / 2, 84, {b: 1, s: 20, a: 'center'});
  // thông tin
  const who = b.tenant || '—', room = /^phòng/i.test(String(b.roomName)) ? b.roomName : 'Phòng ' + b.roomName;
  const lab = (l, v, x, y, al) => { g.font = `18px ${F}`; const wl = g.measureText(l + ' ').width; g.font = `bold 18px ${F}`; const wv = g.measureText(v).width; const sx = al === 'right' ? x - wl - wv : x; txt(l + ' ', sx, y, {s: 18}); txt(v, sx + wl, y, {b: 1, s: 18}); };
  lab('Kính gửi:', who, P + 150, 126); lab('Số điện thoại:', b.phone || '—', W - P - 150, 126, 'right');
  lab('Phòng:', room, P + 150, 154); 
  g.font = `italic 18px ${F}`; const w2 = g.measureText('Thu tiền hàng tháng').width; g.font = `bold 18px ${F}`; const w1 = g.measureText('Lý do thu: ').width;
  txt('Lý do thu: ', W - P - 150 - w1 - w2, 154, {b: 1, s: 18}); txt('Thu tiền hàng tháng', W - P - 150 - w2, 154, {i: 1, s: 18});
  // bảng
  lab('Ngày lập hóa đơn:', fmtDate(billCreated(b)), P + 150, 182); lab('Hạn thanh toán:', fmtDate(billDue(b)), W - P - 150, 182, 'right');
  let y = 208;
  const line = (x1, y1, x2, y2, w = 1.2) => { g.strokeStyle = '#1f2937'; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  g.fillStyle = '#eaf0f8'; g.fillRect(P, y, W - 2 * P, hdrH);
  ['Khoản thu', 'Đơn giá', 'Sử dụng', 'Thành tiền'].forEach((h, i) => txt(h, (col[i] + col[i + 1]) / 2, y + 24, {b: 1, s: 17, a: 'center', c: '#1e3a8a'}));
  const top = y; y += hdrH;
  rows.forEach(r => {
    const h = rowH(r), mid = y + h / 2;
    txt(r[0], col[0] + 8, mid + 6, {b: 1, s: 18, w: col[1] - col[0] - 16});
    txt(r[1], col[1] + 8, mid + 6, {s: 17, w: col[2] - col[1] - 16});
    r[2].forEach((t, i) => txt(t, col[2] + 8, y + 30 + i * 26, {b: i === 0, s: i === 0 ? 18 : 17, w: col[3] - col[2] - 16}));
    txt(d(r[3]), col[4] - 10, mid + 7, {b: 1, s: 21, a: 'right'});
    y += h; line(P, y, W - P, y);
  });
  txt('Tổng tiền', col[0] + 8, y + 27, {b: 1, s: 18}); txt(d(c.total), col[4] - 10, y + 28, {b: 1, s: 22, a: 'right', c: '#111'}); y += totH; line(P, y, W - P, y);
  txt('Còn lại', col[0] + 8, y + 27, {b: 1, s: 18}); txt(d(remain), col[4] - 10, y + 28, {b: 1, s: 22, a: 'right', c: remain ? '#c81e1e' : '#15803d'}); y += totH; line(P, y, W - P, y, 2);
  // khung
  line(P, top, P, y, 2); line(W - P, top, W - P, y, 2); line(P, top, W - P, top, 2);
  for (let i = 1; i < 4; i++) line(col[i], top, col[i], y - totH * 2, 1.2);
  line(col[1], y - totH * 2, col[1], y - totH * 2, 1);
  // chữ ký
  y += 34;
  txt('Người đại diện thu', P + 190, y, {b: 1, s: 18, a: 'center'}); txt('Khách thuê', W - P - 190, y, {b: 1, s: 18, a: 'center'});
  txt(house, P + 190, y + 26, {s: 17, a: 'center'}); txt(who, W - P - 190, y + 26, {s: 17, a: 'center'});
  y += 90;
  txt('Ghi chú:', P, y, {b: 1, s: 18});
  g.font = `17px ${F}`; const pre = '* Vui lòng thanh toán đúng hạn trước ngày ', due = fmtDate(billDue(b));
  txt(pre, P, y + 28, {s: 17}); const wp = g.measureText(pre).width; txt(due, P + wp, y + 28, {b: 1, s: 17});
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

