'use strict';
/* ---------- Khởi động ---------- */
if (CLOUD) {
  gate('<div class="empty">Đang kết nối…</div>');
  initCloud().catch(() => gate('<h2>Không kết nối được</h2><p class="muted">Kiểm tra mạng rồi tải lại trang.</p>'));
} else render();

