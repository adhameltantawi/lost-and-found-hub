/**
 * Home Page Controller (index.html)
 * Loads live archive statistics and the 6 most recent Lost & Found reports.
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
      liveLabel.textContent = `Archive Live · ${s.found_open + s.lost_open} Open`;
    }
  } catch (err) {
    console.error('Stats load failed:', err);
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
          <h3>No reports logged yet</h3>
          <p>Be the first to report a found or lost item in the archive.</p>
          <a href="report.html" class="btn btn-accent">Report an Item +</a>
        </div>
      `;
      return;
    }

    grid.innerHTML = items.map(TraceUI.renderItemCard).join('');
  } catch (err) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <h3>Could not load archive</h3>
        <p>${TraceUI.escapeHtml(err.message)}</p>
      </div>
    `;
  }
}
