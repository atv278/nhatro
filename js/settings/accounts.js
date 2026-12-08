'use strict';
async function loadAccounts() {
  const box = $('#accBox'); if (!box) return;
  try {
    const [pd, ud] = await Promise.all([fb.getDocs(fb.collection(db, 'pending')), fb.getDocs(fb.collection(db, 'users'))]);
    const pend = pd.docs.map(x => ({uid: x.id, ...x.data()})), users = ud.docs.map(x => ({uid: x.id, ...x.data()}));
    if (!$('#accBox')) return;
    $('#accBox').innerHTML = `<h4 style="margin:0 0 6px">Chờ duyệt (${pend.length})</h4>
      ${pend.map(u => `<div class="row spread person"><b>${esc(u.id)}</b><span class="row"><button class="btn sm primary" data-act="approve" data-uid="${u.uid}" data-name="${esc(u.id)}">Duyệt</button><button class="btn sm danger" data-act="reject" data-uid="${u.uid}">Từ chối</button></span></div>`).join('') || '<div class="muted">Không có yêu cầu nào.</div>'}
      <h4 style="margin:14px 0 6px">Đã được cấp quyền (${users.length})</h4>
      ${users.map(u => `<div class="row spread person"><b>${esc(u.id)}</b><button class="btn sm danger" data-act="revoke" data-uid="${u.uid}">Thu hồi</button></div>`).join('') || '<div class="muted">Chưa có nhân viên nào.</div>'}`;
  } catch (e) { box.textContent = 'Không tải được danh sách tài khoản.'; }
}
async function accountAction(act, a) {
  const uid = a.dataset.uid;
  try {
    if (act === 'approve') { await fb.setDoc(fb.doc(db, 'users', uid), {id: a.dataset.name, role: 'staff', at: Date.now()}); await fb.deleteDoc(fb.doc(db, 'pending', uid)); }
    else if (act === 'reject') await fb.deleteDoc(fb.doc(db, 'pending', uid));
    else if (act === 'revoke') { if (!confirm('Thu hồi quyền truy cập của tài khoản này?')) return; await fb.deleteDoc(fb.doc(db, 'users', uid)); }
  } catch (e) { alert('Không thực hiện được: ' + (e.code || e)); }
  loadAccounts();
}
function pwDialog() {
  const d = $('#dlg2');
  d.innerHTML = `<form method="dialog" id="pwf"><h2 style="margin-bottom:12px">Đổi mật khẩu</h2>
    <label>Mật khẩu hiện tại</label><input name="old" type="password" required autocomplete="current-password">
    <label style="margin-top:10px">Mật khẩu mới (tối thiểu 6 ký tự)</label><input name="nw" type="password" required minlength="6" autocomplete="new-password">
    <label style="margin-top:10px">Nhập lại mật khẩu mới</label><input name="nw2" type="password" required minlength="6" autocomplete="new-password">
    <div id="pwerr" class="bad" style="min-height:22px;margin:8px 0"></div>
    <div class="row spread"><button type="button" class="btn" id="pwc">Hủy</button><button class="btn primary" id="pwok">Đổi mật khẩu</button></div></form>`;
  d.showModal();
  $('#pwc').onclick = () => d.close();
  $('#pwf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), err = t => { $('#pwerr').textContent = t; };
    if (f.get('nw') !== f.get('nw2')) return err('Mật khẩu nhập lại không khớp.');
    try {
      const u = auth.currentUser;
      await fb.reauthenticateWithCredential(u, fb.EmailAuthProvider.credential(u.email, f.get('old')));
      await fb.updatePassword(u, f.get('nw')); d.close(); alert('Đã đổi mật khẩu.');
    } catch (x) { err(authError(x)); }
  };
}



/* ---------- Thao tác (bấm nút) ---------- */
$('#view').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, rid = a.dataset.room;
  if (act === 'logout') doLogout();
  else if (act === 'chpw') pwDialog();
  else if (['approve', 'reject', 'revoke'].includes(act)) accountAction(act, a);
  else if (['bkNow', 'bkList', 'bkDl', 'bkRestore'].includes(act)) bkAction(act, a);
});
