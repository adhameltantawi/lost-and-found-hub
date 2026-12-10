/**
 * وحدة الصفحة الرئيسية (index.html)
 * تقوم بجلب الإحصائيات الحية وأحدث ٦ بلاغات من السيرفر.
 */

document.addEventListener('DOMContentLoaded', async () => {
  await TraceUI.boot();
  loadStats();
  loadRecentItems();
});

async function loadStats() {
  try {
    const res = await TraceAPI.items.stats();
    const s = res.data.stats;

    document.getElementById('stat-total').textContent = s.total_items;
    document.getElementById('stat-found').textContent = s.found_open;
    document.getElementById('stat-lost').textContent = s.lost_open;
    document.getElementById('stat-returned').textContent = s.returned_items;

    const liveLabel = document.getElementById('nav-live-count');
    if (liveLabel) {
      liveLabel.textContent = `الأرشيف نشط · ${s.found_open + s.lost_open} بلاغ مفتوح`;
    }
  } catch (err) {
    console.error('فشل تحميل الإحصائيات:', err);
  }
}

async function loadRecentItems() {
  const grid = document.getElementById('recent-items-grid');

  try {
    const res = await TraceAPI.items.list({ limit: 6 });
    const items = res.data.items;

    if (!items.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>لا توجد بلاغات مسجّلة حتى الآن</h3>
          <p>كن أول من يسجّل غرضاً موجوداً أو مفقوداً لمساعدة الآخرين.</p>
          <a href="report.html" class="btn btn-accent">أبلغ عن غرض +</a>
        </div>
      `;
      return;
    }

    grid.innerHTML = items.map(TraceUI.renderItemCard).join('');
  } catch (err) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <h3>تعذر تحميل الأرشيف</h3>
        <p>${TraceUI.escapeHtml(err.message)}</p>
      </div>
    `;
  }
}
