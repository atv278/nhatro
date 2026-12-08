'use strict';
/* ---------- Shell ---------- */
const svgi = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  home: svgi('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  door: svgi('<path d="M6 21V4a1 1 0 011-1h9a1 1 0 011 1v17"/><path d="M4 21h16"/><circle cx="14" cy="12" r=".9" fill="currentColor"/>'),
  users: svgi('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c3 .2 5 2.2 5 5.3"/>'),
  user: svgi('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>'),
  userplus: svgi('<circle cx="10" cy="8" r="3.5"/><path d="M3 20c0-3.6 3-6 7-6"/><path d="M18 12v6M15 15h6"/>'),
  receipt: svgi('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
  menu: svgi('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  bell: svgi('<path d="M6 16v-5a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 21h4"/>'),
  docpen: svgi('<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/><path d="M9 17l.5-2.5L15 9l2 2-5.5 5.5z"/>'),
  docx: svgi('<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/><path d="M9.5 12.5l5 5M14.5 12.5l-5 5"/>'),
  invoice: svgi('<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>'),
  wallet: svgi('<path d="M4 7h14a2 2 0 012 2v9a2 2 0 01-2 2H6a2 2 0 01-2-2z"/><path d="M4 7l11-3v3"/><circle cx="16" cy="13.5" r="1" fill="currentColor"/>'),
  gauge: svgi('<path d="M4 18a8 8 0 1116 0"/><path d="M12 18l4-6"/><circle cx="12" cy="18" r="1.2" fill="currentColor"/>'),
  chart: svgi('<path d="M4 20V4"/><path d="M4 20h16"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="14" width="3" height="4"/>'),
  gear: svgi('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'),
  shield: svgi('<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
  building: svgi('<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>'),
  logout: svgi('<path d="M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h4"/><path d="M14 8l4 4-4 4M18 12H9"/>'),
  coin: svgi('<circle cx="12" cy="12" r="8"/><path d="M12 7.5v9M9.5 10c0-1 1-1.7 2.5-1.7s2.5.7 2.5 1.7-1 1.4-2.5 1.7S9.5 13 9.5 14s1 1.7 2.5 1.7 2.5-.7 2.5-1.7"/>')
};
const TABS = [['home', IC.home, 'Trang chủ'], ['rooms', IC.door, 'Phòng'], ['people', IC.users, 'Khách'], ['bills', IC.gauge, 'Chốt số'], ['invoices', IC.receipt, 'DS hóa đơn'], ['paid', IC.coin, 'Đã thu'], ['menu', IC.menu, 'Menu']];
function renderNav() {
  $('#nav').innerHTML = TABS.map(([k, ic, l]) => `<button class="${ui.tab === k || (k === 'menu' && ['revenue', 'settings'].includes(ui.tab)) ? 'on' : ''}" data-tab="${k}"><span class="ic">${ic}</span>${l}</button>`).join('');
}
$('#nav').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { ui.tab = b.dataset.tab; ui.group = ''; render(); window.scrollTo(0, 0); } });
let navLast = null, navHist = [], navBack = false;
function goBack() { const p = navHist.pop() || {tab: 'home', group: ''}; ui.tab = p.tab; ui.group = p.group; navBack = true; render(); window.scrollTo(0, 0); }
function render() {
  if (navLast && !navBack && (navLast.tab !== ui.tab || navLast.group !== ui.group)) { navHist.push(navLast); if (navHist.length > 30) navHist.shift(); }
  navBack = false; navLast = {tab: ui.tab, group: ui.group}; if (ui.tab !== 'rooms') ui.liq = false;
  const bb = $('#backBtn'); if (bb) bb.hidden = ui.tab === 'home' && !ui.group;
  const hb = $('#hback'); if (hb) hb.hidden = ui.tab === 'home' && !ui.group;
  renderNav();
  $('#title').textContent = ui.tab === 'home' ? (S.house || 'Nhà trọ') : (({invoices: [0, 0, 'Danh sách hóa đơn']}[ui.tab]) || TABS.find(x => x[0] === ui.tab) || [0, 0, {revenue: 'Doanh thu', settings: 'Cài đặt'}[ui.tab]])[2];
  paintWho();
  if (CLOUD && !cloudReady) return;
  ({home: viewHome, menu: viewMenu, bills: viewBills, invoices: viewInvoices, paid: viewPaid, rooms: viewRooms, people: viewPeople, revenue: viewRevenue, settings: viewSettings})[ui.tab]();
}


document.querySelector('header').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  if (a.dataset.act === 'back') goBack();
  else if (a.dataset.act === 'bell') bellDialog();
  else if (a.dataset.act === 'acct') acctDialog();
  else if (a.dataset.act === 'menuBtn') { ui.tab = 'menu'; ui.group = ''; render(); window.scrollTo(0, 0); }
});

