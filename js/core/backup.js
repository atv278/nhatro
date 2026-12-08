'use strict';
/* ---------- Sao lưu tự động ---------- */
let lastBackupAt = 0, bkTimer = null; const bkCache = {};
const backupText = () => CLOUD && me ? (lastBackupAt ? '🛡 Đã tự động sao lưu · lần gần nhất ' + new Date(lastBackupAt).toLocaleString('vi-VN') : '🛡 Tự động sao lưu hằng ngày') : '';
function scheduleBackup() { if (bkTimer) return; bkTimer = setTimeout(() => { bkTimer = null; autoBackup(true); }, 4000); }
async function autoBackup(force) {
  if (!CLOUD || !cloudReady || !me || !S.rooms.length) return false;
  const id = today(), ref = fb.doc(db, 'backups', id);
  try {
    if (!force && (await fb.getDoc(ref)).exists()) return true;
    const isNew = !(await fb.getDoc(ref)).exists();
    await fb.setDoc(ref, {json: JSON.stringify(S), at: Date.now(), by: me.id, rooms: S.rooms.length, people: S.people.length});
    lastBackupAt = Date.now();
    if (isNew) for (let k = 31; k <= 45; k++) { const d = new Date(); d.setDate(d.getDate() - k); fb.deleteDoc(fb.doc(db, 'backups', d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))).catch(() => {}); }
    if (ui.tab === 'home' && !editing()) render();
    return true;
  } catch (e) { return false; }
}
async function loadLastBackup() {
  try { const s = await fb.getDocs(fb.query(fb.collection(db, 'backups'), fb.orderBy('at', 'desc'), fb.limit(1))); if (!s.empty) lastBackupAt = s.docs[0].data().at; } catch (e) {}
}
async function listBackups() {
  const box = $('#bkBox'); if (!box) return; box.textContent = 'Đang tải…';
  try {
    const s = await fb.getDocs(fb.query(fb.collection(db, 'backups'), fb.orderBy('at', 'desc'), fb.limit(30)));
    s.docs.forEach(d => { bkCache[d.id] = d.data(); });
    if (!$('#bkBox')) return;
    $('#bkBox').innerHTML = s.docs.map(d => { const x = d.data(); return `<div class="row spread person"><span><b>${fmtDate(d.id.slice(0, 10))}${d.id.length > 10 ? ' (trước khi xóa)' : ''}</b> <span class="muted">${new Date(x.at).toLocaleTimeString('vi-VN')} · ${x.rooms || 0} phòng · ${x.people || 0} khách · ${esc(x.by || '')}</span></span>
      <span class="row"><button class="btn sm" data-act="bkDl" data-id="${d.id}">Tải</button>${me && me.admin ? `<button class="btn sm danger" data-act="bkRestore" data-id="${d.id}">Khôi phục</button>` : ''}</span></div>`; }).join('') || '<div class="muted">Chưa có bản sao lưu nào.</div>';
  } catch (e) { box.textContent = 'Không tải được danh sách sao lưu.'; }
}
function bkAction(act, a) {
  const id = a.dataset.id, x = bkCache[id];
  if (act === 'bkNow') { autoBackup(true).then(ok => { alert(ok ? 'Đã sao lưu.' : 'Sao lưu chưa thành công. Kiểm tra mạng.'); if (ui.tab === 'settings') listBackups(); }); }
  else if (act === 'bkList') listBackups();
  else if (act === 'bkDl' && x) { const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([x.json], {type: 'application/json'})); l.download = 'nha-tro-sao-luu-' + id + '.json'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 1000); }
  else if (act === 'bkRestore' && x && confirm('Khôi phục dữ liệu về bản sao lưu ngày ' + fmtDate(id) + '? Dữ liệu hiện tại sẽ bị thay thế (hệ thống sẽ sao lưu lại bản hiện tại trước).')) {
    autoBackup(true).then(() => { try { S = normalize(JSON.parse(x.json)); save(); render(); alert('Đã khôi phục.'); } catch (e) { alert('Bản sao lưu lỗi.'); } });
  }
}


