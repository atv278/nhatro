'use strict';
/* ================= Tài khoản & đồng bộ đám mây (Firebase) ================= */
let fb, auth, db, me = null, unsub = null, cloudReady = false, syncStatus = 'loading', syncTimer = null;
const lastJson = {};
const FB_BASE = 'https://www.gstatic.com/firebasejs/10.14.1/';

function paintWho() {
  const el = $('#sub'); if (!el) return;
  $('#hmenu').innerHTML = IC.menu;
  if (CLOUD && !me) { el.textContent = ''; $('#hmenu').style.visibility = 'hidden'; return; }
  $('#hmenu').style.visibility = '';
  const n = alertItems().length, dot = !CLOUD ? 'off' : syncStatus === 'synced' ? 'ok' : syncStatus === 'offline' ? 'bad' : 'warn';
  el.innerHTML = `<button class="iconbtn" data-act="bell" aria-label="Thông báo">${IC.bell}${n ? `<i class="badge">${n}</i>` : ''}</button><button class="iconbtn avatar" data-act="acct" aria-label="Tài khoản">${CLOUD && me ? esc(me.id[0].toUpperCase()) : IC.user}<i class="dot ${dot}"></i></button>`;
}
function setStatus(s) { syncStatus = s; paintWho(); }

function gate(html) { document.body.classList.add('locked'); $('#gate').innerHTML = `<div class="gate"><div class="card">${html}</div></div>`; }
function unlock() { document.body.classList.remove('locked'); $('#gate').innerHTML = ''; }
function authError(x) {
  const c = x && x.code || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return 'Sai ID hoặc mật khẩu.';
  if (c === 'auth/email-already-in-use') return 'ID này đã được dùng.';
  if (c === 'auth/weak-password') return 'Mật khẩu quá yếu (tối thiểu 6 ký tự).';
  if (c === 'auth/too-many-requests') return 'Thử quá nhiều lần. Vui lòng đợi vài phút.';
  if (c === 'auth/network-request-failed') return 'Không có mạng.';
  if (c === 'auth/operation-not-allowed') return 'Chưa bật đăng nhập Email/Mật khẩu trên Firebase.';
  return 'Có lỗi xảy ra (' + (c || x) + ').';
}
async function initCloud() {
  const [app, au, fs] = await Promise.all([import(FB_BASE + 'firebase-app.js'), import(FB_BASE + 'firebase-auth.js'), import(FB_BASE + 'firebase-firestore.js')]);
  fb = {...app, ...au, ...fs};
  const a = fb.initializeApp(FIREBASE_CONFIG);
  auth = fb.getAuth(a);
  db = fb.initializeFirestore(a, {localCache: fb.persistentLocalCache({tabManager: fb.persistentMultipleTabManager()})});
  fb.onAuthStateChanged(auth, onUser);
}
async function onUser(user) {
  if (unsub) { unsub(); unsub = null; }
  cloudReady = false; Object.keys(lastJson).forEach(k => delete lastJson[k]);
  if (!user) { me = null; S = normalize(null); ['#dlg', '#dlg2'].forEach(s => { try { $(s).close(); } catch (e) {} }); paintWho(); showLogin(); return; }
  const id = user.email.split('@')[0];
  me = {uid: user.uid, id, admin: user.email === ADMIN_ID + EMAIL_DOMAIN};
  if (!me.admin) {
    let ok = false;
    try { ok = (await fb.getDoc(fb.doc(db, 'users', user.uid))).exists(); } catch (e) {}
    if (!ok) {
      try { await fb.setDoc(fb.doc(db, 'pending', user.uid), {id, at: Date.now()}); } catch (e) {}
      gate(`<h2 style="margin-bottom:6px">⏳ Chờ duyệt</h2><p class="muted">Tài khoản <b>${esc(id)}</b> đã được tạo và đang chờ quản trị viên duyệt. Khi được duyệt bạn bấm "Kiểm tra lại".</p>
        <div class="row"><button class="btn primary" id="gRe">Kiểm tra lại</button><button class="btn" id="gOut">Đăng xuất</button></div>`);
      $('#gRe').onclick = () => onUser(auth.currentUser); $('#gOut').onclick = doLogout;
      return;
    }
  }
  paintWho(); startData();
}
function showLogin(mode = 'login', msg = '') {
  const reg = mode === 'register';
  gate(`<h2 style="margin-bottom:4px">🏠 Quản lý nhà trọ</h2><p class="muted" style="margin:0 0 14px">${reg ? 'Tạo tài khoản mới. Sau khi đăng ký, quản trị viên cần duyệt thì bạn mới vào được.' : 'Đăng nhập để tiếp tục.'}</p>
    <form id="lf"><label>ID đăng nhập</label><input name="id" required autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false">
    <label style="margin-top:10px">Mật khẩu</label><input name="pw" type="password" required minlength="6" autocomplete="${reg ? 'new-password' : 'current-password'}">
    ${reg ? '<label style="margin-top:10px">Nhập lại mật khẩu</label><input name="pw2" type="password" required minlength="6" autocomplete="new-password">' : ''}
    <div id="lerr" class="bad" style="min-height:22px;margin:8px 0">${esc(msg)}</div>
    <button class="btn primary" style="width:100%" id="lbtn">${reg ? 'Đăng ký' : 'Đăng nhập'}</button></form>
    <p style="text-align:center;margin:14px 0 0"><a href="#" id="lsw" style="color:var(--brand)">${reg ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}</a></p>`);
  $('#lsw').onclick = e => { e.preventDefault(); showLogin(reg ? 'login' : 'register'); };
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), id = String(f.get('id')).trim().toLowerCase().replace(/@nhatro\.app$/, ''), pw = String(f.get('pw')), err = t => { $('#lerr').textContent = t; };
    if (!/^[a-z0-9._-]{3,20}$/.test(id)) return err('ID gồm 3–20 ký tự: chữ không dấu, số, . _ -');
    if (reg && pw !== f.get('pw2')) return err('Mật khẩu nhập lại không khớp.');
    $('#lbtn').disabled = true; err('');
    try {
      const email = id + EMAIL_DOMAIN;
      if (reg) await fb.createUserWithEmailAndPassword(auth, email, pw); else await fb.signInWithEmailAndPassword(auth, email, pw);
    } catch (x) { err(authError(x)); $('#lbtn').disabled = false; }
  };
}
async function doLogout() { try { await fb.signOut(auth); } catch (e) {} }

function splitState() {
  /* Mỗi loại dữ liệu lưu thành một tài liệu riêng trên Firestore (collection "data"):
     core = thông tin nhà + cài đặt giá/dịch vụ | rooms = số tầng + số phòng | people = khách đang lưu trú
     people_left = khách đã rời đi | contracts = hợp đồng | bills_YYYY = hóa đơn từng năm */
  const {bills, floors, rooms, people, contracts, ...core} = S, by = {};
  const docs = {
    core: JSON.stringify(core),
    rooms: JSON.stringify({floors, rooms}),
    people: JSON.stringify(people.filter(p => !p.moveOut)),
    people_left: JSON.stringify(people.filter(p => p.moveOut)),
    contracts: JSON.stringify(contracts)
  };
  for (const [m, v] of Object.entries(bills)) { if (!Object.keys(v).length) continue; (by[m.slice(0, 4)] = by[m.slice(0, 4)] || {})[m] = v; }
  for (const [y, months] of Object.entries(by)) docs['bills_' + y] = JSON.stringify(months);
  return docs;
}
function pushDocs() {
  if (!cloudReady || !me) return;
  const docs = splitState();
  for (const [name, json] of Object.entries(docs)) {
    if (lastJson[name] === json) continue;
    lastJson[name] = json;
    fb.setDoc(fb.doc(db, 'data', name), {json, by: me.id, at: Date.now()}).catch(() => setStatus('offline'));
  }
  for (const name of Object.keys(lastJson)) if (!(name in docs)) { delete lastJson[name]; fb.deleteDoc(fb.doc(db, 'data', name)).catch(() => {}); }
  scheduleBackup();
}
function applySnapshot(snap) {
  let core = null, rm = null, pe = null, left = null, ct = null; const bills = {}, names = new Set();
  snap.forEach(d => {
    const j = d.data().json; names.add(d.id); lastJson[d.id] = j;
    try { const o = JSON.parse(j); if (d.id === 'core') core = o; else if (d.id === 'rooms') rm = o; else if (d.id === 'people') pe = o; else if (d.id === 'people_left') left = o; else if (d.id === 'contracts') ct = o; else if (d.id.startsWith('bills_')) Object.assign(bills, o); } catch (e) {}
  });
  Object.keys(lastJson).forEach(k => { if (!names.has(k)) delete lastJson[k]; });
  if (core) {
    const d = {...core, bills};
    if (rm) { d.floors = rm.floors; d.rooms = rm.rooms; }            // dữ liệu cũ nằm chung trong core thì vẫn đọc được
    if (pe || left) d.people = [...(pe || []), ...(left || [])];
    if (ct) d.contracts = ct;
    S = normalize(d);
  } else S = normalize(null);
}
function snapChanged(snap) {
  if (snap.size !== Object.keys(lastJson).length) return true;
  let ch = false; snap.forEach(d => { if (lastJson[d.id] !== d.data().json) ch = true; });
  return ch;
}
const editing = () => { const a = document.activeElement; return $('#dlg').open || $('#dlg2').open || (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && $('#view').contains(a)); };
function startData() {
  setStatus('loading');
  gate('<div class="empty">Đang tải dữ liệu…</div>');
  unsub = fb.onSnapshot(fb.collection(db, 'data'), {includeMetadataChanges: true}, snap => {
    const pend = snap.metadata.hasPendingWrites, cache = snap.metadata.fromCache;
    if (!cloudReady) {
      if (cache && snap.empty) { if (!navigator.onLine) gate('<h2>Không có mạng</h2><p class="muted">Cần kết nối mạng để tải dữ liệu lần đầu trên thiết bị này.</p>'); return; }
      applySnapshot(snap); cloudReady = true; unlock();
      if (snap.empty && !cache) offerMigration();
      loadLastBackup().then(() => setTimeout(() => autoBackup(false), 1500));
      setStatus(pend ? 'saving' : cache ? 'offline' : 'synced'); render(); return;
    }
    if (!pend && snapChanged(snap)) { applySnapshot(snap); if (!editing()) render(); }
    setStatus(pend ? 'saving' : (cache && !navigator.onLine) ? 'offline' : 'synced');
  }, err => {
    gate(`<h2>Không truy cập được dữ liệu</h2><p class="muted">${/permission/i.test(err.code || err.message) ? 'Tài khoản chưa được cấp quyền. Hãy nhờ quản trị viên duyệt.' : 'Lỗi kết nối: ' + esc(err.code || err.message)}</p><button class="btn" id="gOut">Đăng xuất</button>`);
    $('#gOut').onclick = doLogout;
  });
}
function offerMigration() {
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (old && old.rooms && old.rooms.length && confirm('Tìm thấy dữ liệu cũ lưu trên thiết bị này. Tải lên đám mây để dùng chung trên mọi thiết bị?')) { S = normalize(old); save(); }
}

