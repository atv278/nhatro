'use strict';
/* ---------- Hạn chế xem/sửa mã nguồn (chỉ mang tính cản trở; bảo mật thật nằm ở đăng nhập + luật Firestore) ---------- */
document.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); });
document.addEventListener('keydown', e => {
  const k = String(e.key).toLowerCase(), m = e.ctrlKey || e.metaKey;
  if (e.key === 'F12' || (m && (e.shiftKey || e.altKey) && ['i', 'j', 'c'].includes(k)) || (m && k === 'u')) e.preventDefault();
});


