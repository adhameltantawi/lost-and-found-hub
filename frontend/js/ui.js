/**
 * أثر. — أدوات الواجهة المشتركة
 * تشمل الحماية من XSS، الساعة الحية، حالة تسجيل الدخول في الشريط العلوي، كروت البلاغات، والتنبيهات.
 */

window.TraceUI = (function () {
  let currentUser = null;

  /**
   * تنظيف النصوص قبل عرضها في HTML للحماية من هجمات XSS.
   */
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * تنسيق التاريخ بالعربية مثل "١٠ ديسمبر ٢٠٢٦".
   */
  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  /**
   * عرض إشعار عائم في أسفل يسار الشاشة.
   */
  function showToast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }

  /**
   * ساعة رقمية حية في الشريط العلوي.
   */
  function initClock() {
    const el = document.getElementById('nav-clock');
    if (!el) return;

    const tick = () => {
      const now = new Date();
      el.textContent = now.toLocaleTimeString('en-GB', { hour12: false });
    };

    tick();
    setInterval(tick, 1000);
  }

  /**
   * زر فتح القائمة على شاشات الموبايل.
   */
  function initMobileNav() {
    const toggle = document.getElementById('nav-toggle');
    const links = document.getElementById('nav-links');
    if (!toggle || !links) return;

    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  /**
   * جلب بيانات المستخدم الحالي من جلسة PHP وتحديث أزرار الشريط العلوي.
   */
  async function initAuthNav() {
    const slot = document.getElementById('nav-auth-slot');
    if (!slot) return null;

    try {
      const res = await TraceAPI.auth.me();
      currentUser = res.data.user;
    } catch {
      currentUser = null;
    }

    if (currentUser) {
      const firstName = escapeHtml(currentUser.full_name.split(' ')[0]);
      slot.innerHTML = `
        <a href="dashboard.html" class="status-pill" title="الانتقال إلى لوحة التحكم">
          <span class="live-dot"></span>
          <span>مرحباً، ${firstName}</span>
        </a>
        <button type="button" id="logout-btn" class="btn btn-ghost btn-sm">خروج</button>
      `;

      const logoutBtn = document.getElementById('logout-btn');
      logoutBtn.addEventListener('click', async () => {
        try {
          await TraceAPI.auth.logout();
          showToast('تم تسجيل الخروج بنجاح.', 'info');
          setTimeout(() => {
            window.location.href = 'index.html';
          }, 400);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    } else {
      slot.innerHTML = `
        <a href="auth.html" class="btn btn-accent btn-sm">تسجيل الدخول</a>
      `;
    }

    return currentUser;
  }

  /**
   * بناء كارت عنصر مفقود أو موجود (يُستخدم في الرئيسية والأرشيف).
   */
  function renderItemCard(item) {
    const imgUrl = TraceAPI.getImageUrl(item.image_path);
    const typeClass = item.type === 'found' ? 'badge--found' : 'badge--lost';
    const typeLabel = item.type === 'found' ? 'تم العثور عليه' : 'مفقود';
    const returnedBadge =
      item.status === 'returned'
        ? '<span class="badge badge--returned">تم التسليم</span>'
        : '';

    return `
      <a href="item.html?id=${encodeURIComponent(item.id)}" class="item-card">
        <div class="item-card__media">
          <img
            src="${escapeHtml(imgUrl)}"
            alt="${escapeHtml(item.title)}"
            loading="lazy"
            onerror="this.src='assets/images/placeholder.svg'"
          >
          <div class="item-card__badges">
            <span class="badge ${typeClass}">${typeLabel}</span>
            ${returnedBadge}
          </div>
        </div>
        <div class="item-card__body">
          <div class="item-card__category">${escapeHtml(item.category)} &middot; ${formatDate(item.event_date)}</div>
          <h3 class="item-card__title">${escapeHtml(item.title)}</h3>
          <p class="item-card__desc">${escapeHtml(item.description)}</p>
          <div class="item-card__footer">
            <span class="item-card__location">${escapeHtml(item.location)}</span>
            <span class="item-card__arrow" aria-hidden="true">&larr;</span>
          </div>
        </div>
      </a>
    `;
  }

  async function boot() {
    initClock();
    initMobileNav();
    return initAuthNav();
  }

  return {
    escapeHtml,
    formatDate,
    showToast,
    renderItemCard,
    boot,
    getUser: () => currentUser,
  };
})();
