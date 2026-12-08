'use strict';
/* ---------- Calculation ---------- */
function calc(b) {
  const hasNew = b.new != null;
  const kwh = hasNew ? Math.max(0, b.new - (b.old || 0)) : 0;
  const elec = kwh * (b.elecPrice || 0);
  const water = (b.people || 0) * (b.waterPrice || 0);
  const svc = (b.svc || []).reduce((a, x) => a + (x.amount || 0), 0);
  const total = (b.rent || 0) + elec + water + (b.mgmt || 0) + (b.extra || 0) + svc;
  return {kwh, elec, water, svc, total, bad: hasNew && b.new < (b.old || 0)};
}
const isLocked = b => !!(b && (b.locked || b.paid));
function monthBills(m) { return Object.values(S.bills[m] || {}).sort((a, b) => (floorOf(a) - floorOf(b)) || nat(a.roomName, b.roomName)); }
function carryReading(month, b) { // số mới của tháng này thành số cũ của tháng kế tiếp (nếu đã lập phiếu), tháng trước giữ nguyên
  if (b.new == null) return;
  const nm = Object.keys(S.bills).filter(m => m > month && S.bills[m][b.roomId]).sort()[0];
  const nb = nm && S.bills[nm][b.roomId]; if (nb && !nb.paid) nb.old = b.new;
}
function prevBillOf(roomId, month) {
  const ms = Object.keys(S.bills).filter(m => m < month && S.bills[m][roomId]).sort();
  return ms.length ? {m: ms[ms.length - 1], b: S.bills[ms[ms.length - 1]][roomId]} : null;
}
function prevReading(roomId, month) {
  const ms = Object.keys(S.bills).filter(m => m < month && S.bills[m][roomId]).sort();
  if (!ms.length) return null;
  const b = S.bills[ms[ms.length - 1]][roomId];
  return b.new != null ? b.new : b.old;
}
const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number), x = new Date(y, m - 1, d + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const billCreated = b => b.lockedAt || b.createdAt || today();
const billDueDays = b => Math.min(5, Math.max(1, Number(b.dueDays) || 5));
const billDue = b => addDays(billCreated(b), billDueDays(b));
const BILL_UNITS = ['Người', 'Xe', 'Phòng', 'Tháng'];
const bRent = b => ({p: b.rentPrice ?? b.rent ?? 0, q: b.rentQty ?? 1, u: b.rentUnit || 'Phòng'});
const bMgmt = b => ({p: b.mgmtPrice ?? b.mgmt ?? 0, q: b.mgmtQty ?? 1, u: b.mgmtUnit || 'Tháng'});
const bWaterU = b => b.waterUnit || (S.settings.units && S.settings.units.water) || 'Người';
const svcShown = b => (b.svc || []).filter(x => x.qty > 0);
const xeOf = b => (b.svc || []).find(x => x.perRoom);
const rentTxt = b => { const r = bRent(b); return `${fmtN(r.q)} ${r.u} × ${fmtN(r.p)}`; };
const mgmtTxt = b => { const r = bMgmt(b); return `${fmtN(r.q)} ${r.u} × ${fmtN(r.p)}`; };
const syncBillParts = b => { b.rentPrice = b.rent || 0; b.rentQty = 1; b.mgmtPrice = b.mgmt || 0; b.mgmtQty = 1; };
const mgmtAmt = () => (S.settings.mgmt || 0) * (S.settings.qty.mgmt || 1);
const extraAmt = () => (S.settings.extra || 0) * (S.settings.qty.extra || 1);
const svcSnap = r => (S.settings.services || []).filter(x => x.name).map(x => { const q = x.perRoom ? ((r && r.bikes) || 0) : (x.qty || 1); return {name: x.name, perRoom: !!x.perRoom, price: x.price || 0, qty: q, unit: x.unit || '', amount: (x.price || 0) * q}; }).filter(x => x.qty > 0);
function makeBill(r, month) {
  const old = prevReading(r.id, month);
  return {
    createdAt: today(), dueDays: 5, roomId: r.id, roomName: r.name, floor: r.floor ?? 1, tenant: roomTenant(r).name, phone: roomTenant(r).phone, paidAt: null,
    old: old != null ? old : (r.startReading || 0), new: null,
    people: roomPeople(r), rent: r.rent || 0, rentPrice: r.rent || 0, rentQty: 1, rentUnit: 'Phòng', waterUnit: (S.settings.units && S.settings.units.water) || 'Người',
    elecPrice: r.elecPrice != null ? r.elecPrice : S.settings.elec, waterPrice: S.settings.water,
    mgmt: r.mgmt != null ? r.mgmt : mgmtAmt(), mgmtPrice: r.mgmt != null ? r.mgmt : (S.settings.mgmt || 0), mgmtQty: r.mgmt != null ? 1 : (S.settings.qty.mgmt || 1), mgmtUnit: (S.settings.units && S.settings.units.mgmt) || 'Tháng', svc: svcSnap(r),
    extra: r.extra != null ? r.extra : extraAmt(), extraNote: r.extra != null ? (r.extraNote || '') : (S.settings.extraNote || ''), paid: false
  };
}
const isOcc = r => r.active || peopleOf(r.id).length > 0 || !!activeContract(r.id);
function createBills(month, only) {
  S.bills[month] = S.bills[month] || {};
  S.rooms.filter(r => isOcc(r) && (!only || r.id === only)).forEach(r => {
    if (S.bills[month][r.id]) return;
    S.bills[month][r.id] = makeBill(r, month);
  });
  save();
}


