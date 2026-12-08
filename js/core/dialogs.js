'use strict';
/* Nút quay lại tự động cho mọi cửa sổ (trừ cửa sổ đã có sẵn) */
{ const sm = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () {
    sm.call(this);
    if (this.id === 'dlg' || this.id === 'dlg2') {
      const old = this.querySelector('.dbk'); if (old) old.remove();
      if (!this.querySelector('#ncb')) {
        const b = document.createElement('div'); b.className = 'dbk';
        b.style.cssText = 'position:sticky;top:-18px;z-index:3;background:var(--card);margin:-18px -18px 8px;padding:12px 18px 8px;border-bottom:1px solid var(--line)';
        b.innerHTML = '<button type="button" class="btn sm">‹ Quay lại</button>';
        b.firstChild.onclick = () => this.close();
        this.insertBefore(b, this.firstChild);
      }
    }
  };
}

