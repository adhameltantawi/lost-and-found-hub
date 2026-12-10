/**
 * وحدة صفحة الأرشيف (browse.html)
 * تدير البحث الفوري، أزرار النوع، فلتر التصنيف والحالة، وعرض الكروت.
 */

document.addEventListener('DOMContentLoaded', async () => {
  await TraceUI.boot();

  const searchInput = document.getElementById('filter-search');
  const categorySelect = document.getElementById('filter-category');
  const statusSelect = document.getElementById('filter-status');
  const typeTabs = document.querySelectorAll('.filter-tab');
  const resetBtn = document.getElementById('reset-filters-btn');
  const countLabel = document.getElementById('results-count');
  const grid = document.getElementById('browse-grid');

  const state = {
    search: '',
    type: 'all',
    category: 'all',
    status: 'all',
  };

  // دعم الروابط المباشرة مثل browse.html?type=found
  const urlParams = new URLSearchParams(window.location.search);
  if (['found', 'lost'].includes(urlParams.get('type'))) {
    state.type = urlParams.get('type');
    typeTabs.forEach((btn) => btn.classList.toggle('active', btn.dataset.type === state.type));
  }

  function hasActiveFilters() {
    return (
      state.search.trim() !== '' ||
      state.type !== 'all' ||
      state.category !== 'all' ||
      state.status !== 'all'
    );
  }

  async function fetchAndRender() {
    resetBtn.style.display = hasActiveFilters() ? 'inline' : 'none';
    countLabel.textContent = 'جارٍ البحث في الأرشيف...';

    try {
      const res = await TraceAPI.items.list(state);
      const items = res.data.items;

      countLabel.textContent = `تم العثور على ${items.length} بلاغ`;

      if (!items.length) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <h3>لا توجد نتائج مطابقة للبحث</h3>
            <p>جرّب تعديل كلمات البحث أو الفلاتر، أو انشر بلاغاً جديداً ليساعدك الآخرون.</p>
            <a href="report.html" class="btn btn-accent">أبلغ عن غرض +</a>
          </div>
        `;
        return;
      }

      grid.innerHTML = items.map(TraceUI.renderItemCard).join('');
    } catch (err) {
      countLabel.textContent = 'فشل تحميل الأرشيف';
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>خطأ في الاتصال</h3>
          <p>${TraceUI.escapeHtml(err.message)}</p>
        </div>
      `;
    }
  }

  let debounceTimer;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.search = e.target.value.trim();
      fetchAndRender();
    }, 240);
  });

  categorySelect.addEventListener('change', (e) => {
    state.category = e.target.value;
    fetchAndRender();
  });

  statusSelect.addEventListener('change', (e) => {
    state.status = e.target.value;
    fetchAndRender();
  });

  typeTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.type = btn.dataset.type;
      typeTabs.forEach((b) => b.classList.toggle('active', b === btn));
      fetchAndRender();
    });
  });

  resetBtn.addEventListener('click', () => {
    state.search = '';
    state.type = 'all';
    state.category = 'all';
    state.status = 'all';
    searchInput.value = '';
    categorySelect.value = 'all';
    statusSelect.value = 'all';
    typeTabs.forEach((b) => b.classList.toggle('active', b.dataset.type === 'all'));
    fetchAndRender();
  });

  fetchAndRender();
});
