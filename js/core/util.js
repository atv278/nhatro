'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0)) + ' VNĐ';
const floorLbl = f => Number(f) === -1 ? 'Tầng trệt' : Number(f) === 0 ? 'Tầng lửng' : 'Tầng ' + f;
const moneyStr = n => n ? new Intl.NumberFormat('vi-VN').format(Math.round(n)) : '';
const parseMoney = v => Number(String(v == null ? '' : v).replace(/\D/g, '')) || 0;
const moneyIn = (attrs, val) => `<span class="mny"><input type="text" inputmode="numeric" data-money ${attrs} value="${moneyStr(val)}" placeholder="0"><b>VNĐ</b></span>`;
document.addEventListener('input', e => { const t = e.target; if (t && t.dataset && t.dataset.money !== undefined) { const dg = t.value.replace(/\D/g, ''); t.value = dg ? Number(dg).toLocaleString('vi-VN') : ''; } }, true);
const fmtN = n => new Intl.NumberFormat('vi-VN').format(Math.round((n || 0) * 100) / 100);
const short = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '') + 'tr' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n));
const uid = () => Math.random().toString(36).slice(2, 10);
const num = v => (v === '' || v == null || isNaN(Number(v))) ? null : Number(v);
const nat = (a, b) => String(a).localeCompare(String(b), 'vi', {numeric: true});
const curMonth = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
const shiftMonth = (m, k) => { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + k, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
const monthLabel = m => 'Tháng ' + Number(m.slice(5)) + '/' + m.slice(0, 4);

