/**
 * Browse Archive Page Controller (browse.html)
 * Handles live keyword search, type tabs, category/status filters, and card rendering.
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

  // Support deep links such as browse.html?type=found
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
    countLabel.textContent = 'Searching archive...';

    try {
      const res = await TraceAPI.items.list(state);
      const items = res.data.items;

      countLabel.textContent = `Showing ${items.length} report${items.length === 1 ? '' : 's'}`;

      if (!items.length) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <h3>No matching reports found</h3>
            <p>Try adjusting your filters or post a new notice so others can help.</p>
            <a href="report.html" class="btn btn-accent">Report an Item +</a>
          </div>
        `;
        return;
      }

      grid.innerHTML = items.map(TraceUI.renderItemCard).join('');
    } catch (err) {
      countLabel.textContent = 'Failed to load archive';
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>Connection Error</h3>
          <p>${TraceUI.escapeHtml(err.message)}</p>
        </div>
      `;
    }
  }

  // Debounced live search so we don't fire a fetch on every single keystroke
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
