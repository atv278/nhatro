'use strict';
/* ---------- State ---------- */
let S = CLOUD ? normalize(null) : load();
let ui = {tab: 'home', ht: 'manage', group: '', hm: curMonth(), month: curMonth(), year: new Date().getFullYear(), q: '', pf: 'all'};
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  return normalize(d && d.rooms ? d : null);
}
function normalize(d) {
  d = d || {settings: {elec: 3500, water: 100000, mgmt: 0}, rooms: [], bills: {}};
  d.house = d.house || '';
  d.settings = d.settings || {elec: 3500, water: 100000, mgmt: 0};
  d.settings.services = d.settings.services || []; d.settings.hidden = d.settings.hidden || [];
  d.settings.units = Object.assign({elec: 'KWh', water: 'Người', mgmt: 'Tháng', extra: 'Tháng'}, d.settings.units || {});
  d.settings.qty = Object.assign({mgmt: 1, extra: 1}, d.settings.qty || {});
  if (d.settings.rent == null) d.settings.rent = 0; if (d.settings.extra == null) d.settings.extra = 0; if (d.settings.extraNote == null) d.settings.extraNote = '';
  if (!d.settings.xeInit) { d.settings.xeInit = true; if (!d.settings.services.some(x => x.id === 'xe' || /gửi xe|giữ xe/i.test(x.name || ''))) d.settings.services.push({id: 'xe', name: 'Gửi xe', price: 0, qty: 1, unit: 'Xe', perRoom: true}); }
  d.people = d.people || []; d.contracts = d.contracts || [];
  d.rooms.forEach(r => { if (r.floor == null || r.floor === '') r.floor = 1; });
  if (!d.floors || !d.floors.length) d.floors = [...new Set(d.rooms.map(r => r.floor))].sort((a, b) => a - b);
  if (!d.floors.length) d.floors = [1];
  return d;
}
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fmtDate = s => s ? s.split('-').reverse().join('/') : '';
const roomOf = id => S.rooms.find(r => r.id === id);
const floorOf = b => b.floor != null ? b.floor : ((roomOf(b.roomId) || {}).floor ?? 1);
function save() {
  if (!CLOUD) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} return; }
  if (!cloudReady) return;
  setStatus('saving'); clearTimeout(syncTimer); syncTimer = setTimeout(pushDocs, 300);
}


