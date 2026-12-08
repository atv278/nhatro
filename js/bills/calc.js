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
const mgmtAmt = () => (S.settings.mgmt || 0) * (S.settings.qty.mgmt || 1);
const extraAmt = () => (S.settings.extra || 0) * (S.settings.qty.extra || 1);
const svcSnap = r => (S.settings.services || []).filter(x => x.name).map(x => { const q = x.perRoom ? ((r && r.bikes) || 0) : (x.qty || 1); return {name: x.name, price: x.price || 0, qty: q, unit: x.unit || '', amount: (x.price || 0) * q}; }).filter(x => x.qty > 0);
function makeBill(r, month) {
  const old = prevReading(r.id, month);
  return {
    roomId: r.id, roomName: r.name, floor: r.floor ?? 1, tenant: roomTenant(r).name, phone: roomTenant(r).phone, paidAt: null,
    old: old != null ? old : (r.startReading || 0), new: null,
    people: roomPeople(r), rent: r.rent || 0,
    elecPrice: r.elecPrice != null ? r.elecPrice : S.settings.elec, waterPrice: S.settings.water,
    mgmt: r.mgmt != null ? r.mgmt : mgmtAmt(), svc: svcSnap(r),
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


