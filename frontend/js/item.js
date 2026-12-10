/**
 * Single Item Detail & Ownership Claim Page Controller (item.html)
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await TraceUI.boot();
  const root = document.getElementById('item-detail-root');
  const params = new URLSearchParams(window.location.search);
  const itemId = Number(params.get('id'));

  if (!itemId) {
    root.innerHTML = `
      <div class="empty-state" style="margin: 48px 0;">
        <h3>Report not specified</h3>
        <p>Select an item from the archive to inspect its details.</p>
        <a href="browse.html" class="btn btn-accent">Open Archive &rarr;</a>
      </div>
    `;
    return;
  }

  async function loadItem() {
    try {
      const res = await TraceAPI.items.get(itemId);
      const item = res.data.item;
      document.title = `${item.title} — TRACE.`;
      renderDetail(item, user);
    } catch (err) {
      root.innerHTML = `
        <div class="empty-state" style="margin: 48px 0;">
          <h3>Report unavailable</h3>
          <p>${TraceUI.escapeHtml(err.message)}</p>
          <a href="browse.html" class="btn btn-accent">Back to Archive</a>
        </div>
      `;
    }
  }

  function renderDetail(item, currentUser) {
    const esc = TraceUI.escapeHtml;
    const imgUrl = TraceAPI.getImageUrl(item.image_path);
    const typeClass = item.type === 'found' ? 'badge--found' : 'badge--lost';
    const typeLabel = item.type === 'found' ? 'Found Item' : 'Lost Notice';
    const statusBadge =
      item.status === 'returned'
        ? '<span class="badge badge--returned">Returned</span>'
        : '<span class="badge badge--pending">Open</span>';

    root.innerHTML = `
      <div class="detail-layout">
        <div>
          <div class="detail-media">
            <img
              src="${esc(imgUrl)}"
              alt="${esc(item.title)}"
              onerror="this.src='assets/images/placeholder.svg'"
            >
          </div>
        </div>

        <div>
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 16px; flex-wrap: wrap;">
            <span class="badge ${typeClass}">${typeLabel}</span>
            ${statusBadge}
            <span class="mono text-muted">ID #${String(item.id).padStart(4, '0')}</span>
          </div>

          <h1 style="font-size: clamp(1.9rem, 3.6vw, 2.75rem); font-weight: 800; letter-spacing: -0.035em; line-height: 1.1; margin-bottom: 16px;">
            ${esc(item.title)}
          </h1>

          <p class="text-secondary" style="font-size: 0.98rem; line-height: 1.7;">
            ${esc(item.description)}
          </p>

          <div class="detail-meta-grid">
            <div class="detail-meta-item">
              <span>Category</span>
              <strong>${esc(item.category)}</strong>
            </div>
            <div class="detail-meta-item">
              <span>Date ${item.type === 'found' ? 'Found' : 'Lost'}</span>
              <strong>${TraceUI.formatDate(item.event_date)}</strong>
            </div>
            <div class="detail-meta-item">
              <span>Location</span>
              <strong>${esc(item.location)}</strong>
            </div>
            <div class="detail-meta-item">
              <span>Reported By</span>
              <strong>${esc(item.reporter_name)}</strong>
            </div>
          </div>

          <div id="action-panel"></div>
        </div>
      </div>
    `;

    renderActionPanel(item, currentUser);
  }

  function renderActionPanel(item, currentUser) {
    const esc = TraceUI.escapeHtml;
    const panel = document.getElementById('action-panel');

    // Case 1: Logged-in user owns this report
    if (item.is_owner) {
      const nextStatus = item.status === 'open' ? 'returned' : 'open';
      const toggleLabel = item.status === 'open' ? 'Mark as Returned' : 'Reopen Report';

      panel.innerHTML = `
        <div class="detail-panel">
          <div class="mono-index" style="margin-bottom: 8px;">[YOUR REPORT]</div>
          <p class="text-secondary" style="font-size: 0.9rem; margin-bottom: 18px;">
            This report currently has <strong>${item.claims_count}</strong> claim request${Number(item.claims_count) === 1 ? '' : 's'}.
          </p>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <a href="dashboard.html" class="btn btn-accent btn-sm">Review Claims</a>
            <button type="button" id="toggle-status-btn" class="btn btn-success btn-sm">${toggleLabel}</button>
            <button type="button" id="delete-item-btn" class="btn btn-danger btn-sm">Delete Report</button>
          </div>
        </div>
      `;

      document.getElementById('toggle-status-btn').addEventListener('click', async () => {
        try {
          await TraceAPI.items.updateStatus(item.id, nextStatus);
          TraceUI.showToast(`Report marked as ${nextStatus}.`, 'success');
          loadItem();
        } catch (err) {
          TraceUI.showToast(err.message, 'error');
        }
      });

      document.getElementById('delete-item-btn').addEventListener('click', async () => {
        if (!window.confirm('Are you sure you want to permanently delete this report?')) return;
        try {
          await TraceAPI.items.remove(item.id);
          TraceUI.showToast('Report deleted.', 'info');
          setTimeout(() => {
            window.location.href = 'browse.html';
          }, 500);
        } catch (err) {
          TraceUI.showToast(err.message, 'error');
        }
      });

      return;
    }

    // Case 2: Item is already returned
    if (item.status === 'returned') {
      panel.innerHTML = `
        <div class="detail-panel">
          <div class="mono text-secondary" style="margin-bottom: 6px;">[CLOSED RECORD]</div>
          <p class="text-secondary" style="font-size: 0.92rem;">
            This item has already been reunited with its owner and closed in the archive.
          </p>
        </div>
      `;
      return;
    }

    // Case 3: Viewer has an approved claim -> Contact Details Unlocked!
    if (item.has_approved_claim) {
      panel.innerHTML = `
        <div class="detail-panel">
          <div class="mono" style="color: var(--status-found); margin-bottom: 6px;">[CLAIM APPROVED]</div>
          <h3 style="margin-bottom: 8px;">Contact details unlocked</h3>
          <p class="text-secondary" style="font-size: 0.9rem;">
            The reporter approved your verification. Reach out directly to arrange a safe handover:
          </p>
          <div class="contact-unlocked">
            <div style="margin-bottom: 6px;"><strong>Name:</strong> ${esc(item.reporter_name)}</div>
            <div style="margin-bottom: 6px;"><strong>Phone:</strong> ${esc(item.reporter_phone || '—')}</div>
            <div><strong>Email:</strong> ${esc(item.reporter_email || '—')}</div>
          </div>
        </div>
      `;
      return;
    }

    // Case 4: Viewer already sent a pending claim
    if (item.has_active_claim) {
      panel.innerHTML = `
        <div class="detail-panel">
          <div class="mono" style="color: var(--status-pending); margin-bottom: 6px;">[CLAIM PENDING]</div>
          <h3 style="margin-bottom: 8px;">Verification under review</h3>
          <p class="text-secondary" style="font-size: 0.9rem; margin-bottom: 16px;">
            You have already submitted a claim for this item. Once the poster approves it, their contact info will unlock in your dashboard.
          </p>
          <a href="dashboard.html" class="btn btn-ghost btn-sm">Track in Dashboard &rarr;</a>
        </div>
      `;
      return;
    }

    // Case 5: Visitor not signed in
    if (!currentUser) {
      const nextUrl = encodeURIComponent(`item.html?id=${item.id}`);
      panel.innerHTML = `
        <div class="detail-panel">
          <div class="mono-index" style="margin-bottom: 8px;">[VERIFICATION REQUIRED]</div>
          <h3 style="margin-bottom: 8px;">${item.type === 'found' ? 'Is this your item?' : 'Did you find this item?'}</h3>
          <p class="text-secondary" style="font-size: 0.9rem; margin-bottom: 18px;">
            Sign in to submit an ownership claim or contact notice. Reporter phone numbers remain private until verified.
          </p>
          <a href="auth.html?next=${nextUrl}" class="btn btn-accent">Sign In to Continue &rarr;</a>
        </div>
      `;
      return;
    }

    // Case 6: Logged-in user can submit a new claim
    const questionHtml = item.verification_question
      ? `
        <div class="verification-box">
          <div class="mono-index" style="margin-bottom: 4px;">Finder&rsquo;s Verification Question</div>
          <p style="font-size: 0.95rem; font-weight: 500;">${esc(item.verification_question)}</p>
        </div>
      `
      : '';

    const defaultContact = [currentUser.phone, currentUser.email].filter(Boolean).join(' / ');

    panel.innerHTML = `
      <div class="detail-panel">
        <div class="mono-index" style="margin-bottom: 8px;">[CLAIM PROTOCOL]</div>
        <h3 style="margin-bottom: 6px;">
          ${item.type === 'found' ? 'Prove ownership to claim this item' : 'Let the owner know you found it'}
        </h3>
        <p class="text-secondary" style="font-size: 0.88rem; margin-bottom: 14px;">
          Your message goes directly to the reporter. Once approved, their contact info unlocks immediately.
        </p>

        ${questionHtml}

        <form id="claim-form" style="display: flex; flex-direction: column; gap: 16px;">
          <div class="form-group">
            <label for="claim-message" class="form-label">
              ${item.verification_question ? 'Your Answer & Proof of Ownership' : 'Identifying Details / Message'}
            </label>
            <textarea
              id="claim-message"
              class="form-control"
              required
              minlength="8"
              placeholder="${item.type === 'found'
                ? 'Describe unique marks, contents, serial info, or answer the verification question...'
                : 'Share where and when you found it so the owner can confirm...'}"
            ></textarea>
          </div>

          <div class="form-group">
            <label for="claim-contact" class="form-label">Your Contact Info (Phone / Email)</label>
            <input
              type="text"
              id="claim-contact"
              class="form-control"
              required
              value="${esc(defaultContact)}"
            >
          </div>

          <div class="form-error" id="claim-error"></div>

          <button type="submit" id="claim-submit-btn" class="btn btn-accent">
            ${item.type === 'found' ? 'Submit Ownership Claim →' : 'Send Found Notice →'}
          </button>
        </form>
      </div>
    `;

    const form = document.getElementById('claim-form');
    const errorEl = document.getElementById('claim-error');
    const submitBtn = document.getElementById('claim-submit-btn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorEl.textContent = '';
      submitBtn.disabled = true;

      try {
        await TraceAPI.claims.create({
          item_id: item.id,
          message: document.getElementById('claim-message').value.trim(),
          contact_info: document.getElementById('claim-contact').value.trim(),
        });
        TraceUI.showToast('Claim submitted! Waiting for poster approval.', 'success');
        loadItem();
      } catch (err) {
        errorEl.textContent = err.message;
        submitBtn.disabled = false;
      }
    });
  }

  loadItem();
});
