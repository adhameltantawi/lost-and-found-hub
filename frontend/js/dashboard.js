/**
 * وحدة لوحة التحكم (dashboard.html)
 * تدير بلاغات المستخدم، الطلبات الواردة (قبول / رفض)، والطلبات الصادرة.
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

  const CLAIM_STATUS_LABELS = {
    pending: 'قيد المراجعة',
    approved: 'مقبول',
    rejected: 'مرفوض',
  };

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

      document.getElementById('tab-reports').textContent = `بلاغاتي (${myReports.length})`;
      document.getElementById('tab-incoming').textContent = `طلبات واردة (${incomingClaims.length})`;
      document.getElementById('tab-outgoing').textContent = `طلباتي المرسلة (${outgoingClaims.length})`;

      renderActiveTab();
    } catch (err) {
      contentEl.innerHTML = `
        <div class="empty-state">
          <h3>تعذر تحميل لوحة التحكم</h3>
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
          <h3>لم تنشر أي بلاغات بعد</h3>
          <p>هل عثرت على شيء أو فقدت أحد متعلقاتك؟ انشر أول بلاغ الآن.</p>
          <a href="report.html" class="btn btn-accent">أبلغ عن غرض +</a>
        </div>
      `;
      return;
    }

    contentEl.innerHTML = myReports
      .map((item) => {
        const typeBadge = item.type === 'found' ? 'badge--found' : 'badge--lost';
        const typeLabel = item.type === 'found' ? 'تم العثور عليه' : 'مفقود';
        const statusBadge = item.status === 'returned' ? 'badge--returned' : 'badge--pending';
        const statusLabel = item.status === 'returned' ? 'تم التسليم' : 'مفتوح';
        const nextStatus = item.status === 'open' ? 'returned' : 'open';
        const toggleText = item.status === 'open' ? 'تحديد كـ «تم التسليم»' : 'إعادة الفتح';

        return `
          <div class="dash-row">
            <div class="dash-row__main">
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <span class="badge ${typeBadge}">${typeLabel}</span>
                <span class="badge ${statusBadge}">${statusLabel}</span>
                <span class="mono text-muted">${esc(item.category)} &middot; ${TraceUI.formatDate(item.event_date)}</span>
              </div>
              <a href="item.html?id=${encodeURIComponent(item.id)}" style="font-size: 1.15rem; font-weight: 800;">
                ${esc(item.title)}
              </a>
              <div class="text-secondary" style="font-size: 0.9rem;">
                ${esc(item.location)} &middot; عدد طلبات التحقق: ${item.claims_count}
              </div>
            </div>

            <div class="dash-row__actions">
              <a href="item.html?id=${encodeURIComponent(item.id)}" class="btn btn-ghost btn-sm">عرض</a>
              <button type="button" class="btn btn-success btn-sm js-toggle-status" data-id="${item.id}" data-status="${nextStatus}">
                ${toggleText}
              </button>
              <button type="button" class="btn btn-danger btn-sm js-delete-item" data-id="${item.id}">
                حذف
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    contentEl.querySelectorAll('.js-toggle-status').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await TraceAPI.items.updateStatus(Number(btn.dataset.id), btn.dataset.status);
          TraceUI.showToast(res.message, 'success');
          loadAllData();
        } catch (err) {
          TraceUI.showToast(err.message, 'error');
        }
      });
    });

    contentEl.querySelectorAll('.js-delete-item').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm('هل تريد حذف هذا البلاغ نهائياً؟')) return;
        try {
          await TraceAPI.items.remove(Number(btn.dataset.id));
          TraceUI.showToast('تم حذف البلاغ.', 'info');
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
          <h3>لا توجد طلبات واردة حالياً</h3>
          <p>عندما يتقدم شخص ما بطلب إثبات ملكية على أحد بلاغاتك، سيظهر هنا لتتمكن من قبوله أو رفضه.</p>
        </div>
      `;
      return;
    }

    contentEl.innerHTML = incomingClaims
      .map((claim) => {
        const badgeClass = `badge--${claim.status}`;
        const statusText = CLAIM_STATUS_LABELS[claim.status] || claim.status;
        const actionButtons =
          claim.status === 'pending'
            ? `
              <button type="button" class="btn btn-success btn-sm js-respond-claim" data-id="${claim.id}" data-decision="approved">
                موافقة
              </button>
              <button type="button" class="btn btn-danger btn-sm js-respond-claim" data-id="${claim.id}" data-decision="rejected">
                رفض
              </button>
            `
            : `<span class="mono text-muted">تمت المراجعة</span>`;

        return `
          <div class="dash-row">
            <div class="dash-row__main">
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <span class="badge ${badgeClass}">${esc(statusText)}</span>
                <span class="mono text-muted">على البلاغ: ${esc(claim.item_title)}</span>
              </div>
              <div style="font-weight: 700;">مقدّم الطلب: ${esc(claim.claimant_name)}</div>
              <p class="text-secondary" style="font-size: 0.94rem;">«${esc(claim.message)}»</p>
              <div class="text-secondary" style="font-size: 0.85rem;">
                وسيلة التواصل: <span class="mono-num">${esc(claim.contact_info)}</span>
              </div>
            </div>

            <div class="dash-row__actions">
              <a href="item.html?id=${encodeURIComponent(claim.item_id)}" class="btn btn-ghost btn-sm">فتح البلاغ</a>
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
          <h3>لم ترسل أي طلبات تحقق بعد</h3>
          <p>تصفح الأرشيف للبحث عن مفقوداتك وإرسال طلب إثبات ملكية.</p>
          <a href="browse.html" class="btn btn-accent">تصفح الأرشيف &larr;</a>
        </div>
      `;
      return;
    }

    contentEl.innerHTML = outgoingClaims
      .map((claim) => {
        const badgeClass = `badge--${claim.status}`;
        const statusText = CLAIM_STATUS_LABELS[claim.status] || claim.status;
        const unlockedContact =
          claim.status === 'approved'
            ? `
              <div class="contact-unlocked" style="margin-top: 10px;">
                <div class="mono" style="color: var(--status-found); margin-bottom: 4px;">✓ تم فتح بيانات التواصل</div>
                <div>
                  <strong>${esc(claim.owner_name)}</strong> &mdash;
                  <span class="mono-num">${esc(claim.owner_phone || '')}</span> &middot;
                  <span class="mono-num">${esc(claim.owner_email || '')}</span>
                </div>
              </div>
            `
            : '';

        return `
          <div class="dash-row">
            <div class="dash-row__main">
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <span class="badge ${badgeClass}">${esc(statusText)}</span>
                <span class="mono text-muted">${esc(claim.item_location)}</span>
              </div>
              <a href="item.html?id=${encodeURIComponent(claim.item_id)}" style="font-size: 1.12rem; font-weight: 800;">
                ${esc(claim.item_title)}
              </a>
              <p class="text-secondary" style="font-size: 0.9rem;">رسالتك: «${esc(claim.message)}»</p>
              ${unlockedContact}
            </div>

            <div class="dash-row__actions">
              <a href="item.html?id=${encodeURIComponent(claim.item_id)}" class="btn btn-ghost btn-sm">عرض البلاغ &larr;</a>
            </div>
          </div>
        `;
      })
      .join('');
  }

  loadAllData();
});
