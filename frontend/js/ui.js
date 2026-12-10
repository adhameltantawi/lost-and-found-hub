/**
 * TRACE. Shared UI Helpers
 * Handles XSS-safe escaping, live navbar clock, auth state bar, item card rendering, and toasts.
 */

window.TraceUI = (function () {
  let currentUser = null;

  /**
   * Escapes HTML special characters to prevent XSS attacks whenever rendering user text.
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
   * Formats YYYY-MM-DD into a clean editorial date like "08 DEC 2026".
   */
  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d
      .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      .toUpperCase();
  }

  /**
   * Displays a clean floating toast message in the bottom-right corner.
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
   * Live digital clock in the navbar (echoing the OBSCURA reference top bar).
   */
  function initClock() {
    const el = document.getElementById('nav-clock');
    if (!el) return;

    const tick = () => {
      const now = new Date();
      const time = now.toLocaleTimeString('en-GB', { hour12: false });
      el.textContent = `LOC ${time}`;
    };

    tick();
    setInterval(tick, 1000);
  }

  /**
   * Mobile hamburger toggle.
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
   * Loads current PHP session user and renders either Sign In button or User + Sign Out.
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
        <a href="dashboard.html" class="status-pill" title="Open your dashboard">
          <span class="live-dot"></span>
          <span>${firstName}</span>
        </a>
        <button type="button" id="logout-btn" class="btn btn-ghost btn-sm">Sign Out</button>
      `;

      const logoutBtn = document.getElementById('logout-btn');
      logoutBtn.addEventListener('click', async () => {
        try {
          await TraceAPI.auth.logout();
          showToast('Signed out successfully.', 'info');
          setTimeout(() => {
            window.location.href = 'index.html';
          }, 400);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    } else {
      slot.innerHTML = `
        <a href="auth.html" class="btn btn-accent btn-sm">Sign In</a>
      `;
    }

    return currentUser;
  }

  /**
   * Renders a single editorial Item Card (used on Home & Browse pages).
   */
  function renderItemCard(item) {
    const imgUrl = TraceAPI.getImageUrl(item.image_path);
    const typeClass = item.type === 'found' ? 'badge--found' : 'badge--lost';
    const typeLabel = item.type === 'found' ? 'Found' : 'Lost';
    const returnedBadge =
      item.status === 'returned'
        ? '<span class="badge badge--returned">Returned</span>'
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
            <span class="item-card__arrow" aria-hidden="true">&rarr;</span>
          </div>
        </div>
      </a>
    `;
  }

  /**
   * Shared page bootstrapper called by every page.
   */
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
