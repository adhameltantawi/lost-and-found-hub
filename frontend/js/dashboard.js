/**
 * User Dashboard Controller (dashboard.html)
 * Manages the user's posted items, incoming ownership claims, and outgoing claim requests.
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await TraceUI.boot();

  if (!user) {
    window.location.href = 'auth.html?next=dashboard.html';
    return;
  }

  document.getElementById('dash-user-meta').textContent =
    `${user.full_name} · ${user.email} · ${user.phone}`;

  const tabs = document.querySelectorAll('.dash-tab');
  const contentEl = document.getElementById('dash-content');

  let activeTab = 'reports';
  let myReports = [];
  let incomingClaims = [];
  let outgoingClaims = [];

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeTab = tab.dataset.tab;
      tabs.forEach((t) => t.classList.toggle('active', t === tab));
      renderActiveTab();
    });
  });

  async function loadAllData() {
    try {
      const [reportsRes, claimsRes] = await Promise.all([
        TraceAPI.items.list({ mine: 1 }),
        TraceAPI.claims.list(),
      ]);

      myReports = reportsRes.data.items;
      incomingClaims = claimsRes.data.incoming;
      outgoingClaims = claimsRes.data.outgoing;

      document.getElementById('tab-reports').textContent = `My Reports (${myReports.length})`;
      document.getElementById('tab-incoming').textContent = `Incoming Claims (${incomingClaims.length})`;
      document.getElementById('tab-outgoing').textContent = `My Claims (${outgoingClaims.length})`;

      renderActiveTab();
    } catch (err) {
      contentEl.innerHTML = `
        <div class="empty-state">
          <h3>Could not load dashboard</h3>
          <p>${TraceUI.escapeHtml(err.message)}</p>
        </div>
      `;
    }
  }

  function renderActiveTab() {
    if (activeTab === 'reports') {
      renderMyReports();
    } else if (activeTab === 'incoming') {
      renderIncomingClaims();
    } else {
      renderOutgoingClaims();
    }
  }

  function renderMyReports() {
    const esc = TraceUI.escapeHtml;

    if (!myReports.length) {
      contentEl.innerHTML = `
        <div class="empty-state">
          <h3>You haven&rsquo;t posted any reports yet</h3>
          <p>Found something on the street or misplaced an item? Publish your first report now.</p>
          <a href="report.html" class="btn btn-accent">Report an Item +</a>
        </div>
      `;
      return;
    }

    contentEl.innerHTML = myReports
      .map((item) => {
        const typeBadge = item.type === 'found' ? 'badge--found' : 'badge--lost';
        const statusBadge = item.status === 'returned' ? 'badge--returned' : 'badge--pending';
        const nextStatus = item.status === 'open' ? 'returned' : 'open';
        const toggleText = item.status === 'open' ? 'Mark Returned' : 'Reopen';

        return `
          <div class="dash-row">
            <div class="dash-row__main">
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <span class="badge ${typeBadge}">${esc(item.type)}</span>
                <span class="badge ${statusBadge}">${esc(item.status)}</span>
                <span class="mono text-muted">${esc(item.category)} &middot; ${TraceUI.formatDate(item.event_date)}</span>
              </div>
              <a href="item.html?id=${encodeURIComponent(item.id)}" style="font-size: 1.15rem; font-weight: 700;">
                ${esc(item.title)}
              </a>
              <div class="text-secondary" style="font-size: 0.88rem;">
                ${esc(item.location)} &middot; ${item.claims_count} claim${Number(item.claims_count) === 1 ? '' : 's'}
              </div>
            </div>

            <div class="dash-row__actions">
              <a href="item.html?id=${encodeURIComponent(item.id)}" class="btn btn-ghost btn-sm">View</a>
              <button type="button" class="btn btn-success btn-sm js-toggle-status" data-id="${item.id}" data-status="${nextStatus}">
                ${toggleText}
              </button>
              <button type="button" class="btn btn-danger btn-sm js-delete-item" data-id="${item.id}">
                Delete
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    contentEl.querySelectorAll('.js-toggle-status').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await TraceAPI.items.updateStatus(Number(btn.dataset.id), btn.dataset.status);
          TraceUI.showToast(`Report marked as ${btn.dataset.status}.`, 'success');
          loadAllData();
        } catch (err) {
          TraceUI.showToast(err.message, 'error');
        }
      });
    });

    contentEl.querySelectorAll('.js-delete-item').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm('Delete this report permanently?')) return;
        try {
          await TraceAPI.items.remove(Number(btn.dataset.id));
          TraceUI.showToast('Report deleted.', 'info');
          loadAllData();
        } catch (err) {
          TraceUI.showToast(err.message, 'error');
        }
      });
    });
  }

  function renderIncomingClaims() {
    const esc = TraceUI.escapeHtml;

    if (!incomingClaims.length) {
      contentEl.innerHTML = `
        <div class="empty-state">
          <h3>No incoming claims yet</h3>
          <p>When someone submits an ownership claim on one of your reports, it will appear here for review.</p>
        </div>
      `;
      return;
    }

    contentEl.innerHTML = incomingClaims
      .map((claim) => {
        const badgeClass = `badge--${claim.status}`;
        const actionButtons =
          claim.status === 'pending'
            ? `
              <button type="button" class="btn btn-success btn-sm js-respond-claim" data-id="${claim.id}" data-decision="approved">
                Approve
              </button>
              <button type="button" class="btn btn-danger btn-sm js-respond-claim" data-id="${claim.id}" data-decision="rejected">
                Reject
              </button>
            `
            : `<span class="mono text-muted">Reviewed</span>`;

        return `
          <div class="dash-row">
            <div class="dash-row__main">
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <span class="badge ${badgeClass}">${esc(claim.status)}</span>
                <span class="mono text-muted">On: ${esc(claim.item_title)}</span>
              </div>
              <div style="font-weight: 600;">From: ${esc(claim.claimant_name)}</div>
              <p class="text-secondary" style="font-size: 0.9rem;">&ldquo;${esc(claim.message)}&rdquo;</p>
              <div class="mono text-secondary" style="font-size: 0.7rem;">
                Claimant Contact: ${esc(claim.contact_info)}
              </div>
            </div>

            <div class="dash-row__actions">
              <a href="item.html?id=${encodeURIComponent(claim.item_id)}" class="btn btn-ghost btn-sm">Open Item</a>
              ${actionButtons}
            </div>
          </div>
        `;
      })
      .join('');

    contentEl.querySelectorAll('.js-respond-claim').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await TraceAPI.claims.respond(Number(btn.dataset.id), btn.dataset.decision);
          TraceUI.showToast(res.message, 'success');
          loadAllData();
        } catch (err) {
          TraceUI.showToast(err.message, 'error');
        }
      });
    });
  }

  function renderOutgoingClaims() {
    const esc = TraceUI.escapeHtml;

    if (!outgoingClaims.length) {
      contentEl.innerHTML = `
        <div class="empty-state">
          <h3>You haven&rsquo;t submitted any claims</h3>
          <p>Browse the archive to find lost belongings and verify your ownership.</p>
          <a href="browse.html" class="btn btn-accent">Explore Archive &rarr;</a>
        </div>
      `;
      return;
    }

    contentEl.innerHTML = outgoingClaims
      .map((claim) => {
        const badgeClass = `badge--${claim.status}`;
        const unlockedContact =
          claim.status === 'approved'
            ? `
              <div class="contact-unlocked" style="margin-top: 10px;">
                <div class="mono" style="color: var(--status-found); margin-bottom: 4px;">Contact Unlocked</div>
                <div><strong>${esc(claim.owner_name)}</strong> &mdash; ${esc(claim.owner_phone || '')} &middot; ${esc(claim.owner_email || '')}</div>
              </div>
            `
            : '';

        return `
          <div class="dash-row">
            <div class="dash-row__main">
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <span class="badge ${badgeClass}">${esc(claim.status)}</span>
                <span class="mono text-muted">${esc(claim.item_location)}</span>
              </div>
              <a href="item.html?id=${encodeURIComponent(claim.item_id)}" style="font-size: 1.1rem; font-weight: 700;">
                ${esc(claim.item_title)}
              </a>
              <p class="text-secondary" style="font-size: 0.88rem;">Your proof: &ldquo;${esc(claim.message)}&rdquo;</p>
              ${unlockedContact}
            </div>

            <div class="dash-row__actions">
              <a href="item.html?id=${encodeURIComponent(claim.item_id)}" class="btn btn-ghost btn-sm">View Report &rarr;</a>
            </div>
          </div>
        `;
      })
      .join('');
  }

  loadAllData();
});
