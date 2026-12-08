'use strict';
/* ---------- Nhập danh sách khách từ Excel ---------- */
async function unzipFile(buf, want) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf); let e = -1;
  for (let i = u8.length - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('Không phải file Excel (.xlsx)');
  let off = dv.getUint32(e + 16, true); const n = dv.getUint16(e + 10, true), dec = new TextDecoder();
  for (let k = 0; k < n; k++) {
    const nl = dv.getUint16(off + 28, true), el = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true);
    const name = dec.decode(u8.subarray(off + 46, off + 46 + nl)), method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true), lh = dv.getUint32(off + 42, true);
    if (name === want) {
      const start = lh + 30 + dv.getUint16(lh + 26, true) + dv.getUint16(lh + 28, true), data = u8.subarray(start, start + csize);
      if (method === 0) return dec.decode(data);
      const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(data); w.close();
      return dec.decode(await new Response(ds.readable).arrayBuffer());
    }
    off += 46 + nl + el + cl;
  }
  return null;
}
async function readXlsxRows(file) {
  const buf = await file.arrayBuffer(), P = x => new DOMParser().parseFromString(x, 'application/xml');
  const sstXml = await unzipFile(buf, 'xl/sharedStrings.xml'), shXml = await unzipFile(buf, 'xl/worksheets/sheet1.xml');
  if (!shXml) throw new Error('Không đọc được bảng tính');
  const sst = sstXml ? [...P(sstXml).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  return [...P(shXml).getElementsByTagName('row')].map(r => {
    const o = {};
    [...r.getElementsByTagName('c')].forEach(c => {
      const col = (c.getAttribute('r').match(/[A-Z]+/) || [''])[0], v = c.getElementsByTagName('v')[0], t = c.getAttribute('t');
      if (t === 'inlineStr') o[col] = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
      else if (v) o[col] = t === 's' ? sst[Number(v.textContent)] : v.textContent;
    });
    return o;
  });
}
function xlDate(v) {
  v = String(v || '').trim(); if (!v) return '';
  let m = v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  if (/^\d{4,6}(\.\d+)?$/.test(v)) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(v)) * 864e5); return d.toISOString().slice(0, 10); }
  return '';
}
async function importGuests(file) {
  let rows;
  try { rows = await readXlsxRows(file); } catch (e) { alert('Không đọc được file: ' + e.message); return; }
  const hi = rows.findIndex(r => norm(r.A || '').includes('ten khach')); if (hi < 0) { alert('Không thấy dòng tiêu đề "Tên khách thuê" trong file.'); return; }
  const col = {}; Object.entries(rows[hi]).forEach(([c, t]) => { const x = norm(t); if (x.includes('ten khach')) col.name = c; else if (x.includes('sdt') || x.includes('dien thoai')) col.phone = c; else if (x.includes('ngay sinh')) col.dob = c; else if (x.includes('cccd') || x.includes('cmnd')) col.cccd = c; else if (x.includes('dia chi')) col.addr = c; else if (x.startsWith('xe')) col.plate = c; else if (x.includes('tam tru') || x.includes('visa')) col.tt = c; else if (x.includes('het han')) col.ttEnd = c; });
  let room = '', list = [];
  rows.slice(hi + 1).forEach(r => {
    const a = String(r.A || '').trim(); if (!a) return;
    if (/^phòng\s*:/i.test(a) || /^phong\s*:/i.test(norm(a))) { room = a.replace(/^[^:]*:\s*/, '').replace(/^P\.?\s*/i, '').trim(); return; }
    list.push({room, name: a, phone: String(r[col.phone] || '').trim(), dob: xlDate(r[col.dob]), cccd: String(r[col.cccd] || '').trim(), hometown: String(r[col.addr] || '').trim(), plate: String(r[col.plate] || '').trim(), tt: String(r[col.tt] || '').trim(), ttEnd: xlDate(r[col.ttEnd])});
  });
  if (!list.length) { alert('File không có khách nào.'); return; }
  const dup = g => S.people.some(p => norm(p.name) === norm(g.name) && (p.phone || '') === g.phone);
  const fresh = list.filter(g => !dup(g)), roomsNew = [...new Set(fresh.map(g => g.room))].filter(n => n && !S.rooms.some(r => r.name === n));
  if (!fresh.length) { alert('Tất cả ' + list.length + ' khách trong file đã có trong danh sách, không cần nhập thêm.'); return; }
  if (!confirm(`File có ${list.length} khách. Sẽ nhập ${fresh.length} khách mới (bỏ qua ${list.length - fresh.length} khách đã có)` + (roomsNew.length ? ` và tạo ${roomsNew.length} phòng chưa có: ${roomsNew.join(', ')}` : '') + '. Tiếp tục?')) return;
  fresh.forEach(g => {
    let r = g.room ? S.rooms.find(x => x.name === g.room) : null;
    if (!r && g.room) {
      const fl = /^\d/.test(g.room) ? Number(g.room[0]) - 1 : -1; if (!S.floors.includes(fl)) S.floors.push(fl);
      r = {id: uid(), floor: fl, name: g.room, rent: S.settings.rent || 0, people: 0, mgmt: null, tenant: '', phone: '', startReading: 0, active: true}; S.rooms.push(r);
    }
    if (r) r.active = true;
    S.people.push({id: uid(), name: g.name, phone: g.phone, cccd: g.cccd, dob: g.dob, hometown: g.hometown, plate: g.plate, roomId: r ? r.id : '', moveIn: r ? today() : '', moveOut: '', tamtru: g.tt ? 'yes' : 'no', tamtruDate: g.ttEnd || '', note: ''});
  });
  afterChange();
  alert('Đã nhập ' + fresh.length + ' khách vào danh sách khách thuê.');
}
document.addEventListener('change', e => { if (e.target.id === 'xlsIn' && e.target.files[0]) { importGuests(e.target.files[0]); e.target.value = ''; } });


