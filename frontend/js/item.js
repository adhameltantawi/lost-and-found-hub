/**
 * وحدة صفحة تفاصيل البلاغ وطلب إثبات الملكية (item.html)
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await TraceUI.boot();
  const root = document.getElementById('item-detail-root');
  const params = new URLSearchParams(window.location.search);
  const itemId = Number(params.get('id'));

  if (!itemId) {
    root.innerHTML = `
      <div class="empty-state" style="margin: 48px 0;">
        <h3>لم يتم تحديد البلاغ</h3>
        <p>اختر أحد البلاغات من الأرشيف لعرض تفاصيله.</p>
        <a href="browse.html" class="btn btn-accent">تصفح الأرشيف &larr;</a>
      </div>
    `;
    return;
  }

  async function loadItem() {
    try {
      const res = await TraceAPI.items.get(itemId);
      const item = res.data.item;
      document.title = `${item.title} — أثر.`;
      renderDetail(item, user);
    } catch (err) {
      root.innerHTML = `
        <div class="empty-state" style="margin: 48px 0;">
          <h3>البلاغ غير متاح</h3>
          <p>${TraceUI.escapeHtml(err.message)}</p>
          <a href="browse.html" class="btn btn-accent">العودة إلى الأرشيف</a>
        </div>
      `;
    }
  }

  function renderDetail(item, currentUser) {
    const esc = TraceUI.escapeHtml;
    const imgUrl = TraceAPI.getImageUrl(item.image_path);
    const typeClass = item.type === 'found' ? 'badge--found' : 'badge--lost';
    const typeLabel = item.type === 'found' ? 'تم العثور عليه' : 'بلاغ مفقود';
    const statusBadge =
      item.status === 'returned'
        ? '<span class="badge badge--returned">تم التسليم</span>'
        : '<span class="badge badge--pending">مفتوح</span>';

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
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap;">
            <span class="badge ${typeClass}">${typeLabel}</span>
            ${statusBadge}
            <span class="mono-num text-muted">#${String(item.id).padStart(4, '0')}</span>
          </div>

          <h1 style="font-size: clamp(1.75rem, 3.2vw, 2.45rem); font-weight: 800; line-height: 1.25; margin-bottom: 14px;">
            ${esc(item.title)}
          </h1>

          <p class="text-secondary" style="font-size: 1rem; line-height: 1.8;">
            ${esc(item.description)}
          </p>

          <div class="detail-meta-grid">
            <div class="detail-meta-item">
              <span>التصنيف</span>
              <strong>${esc(item.category)}</strong>
            </div>
            <div class="detail-meta-item">
              <span>تاريخ ${item.type === 'found' ? 'العثور' : 'الفقد'}</span>
              <strong>${TraceUI.formatDate(item.event_date)}</strong>
            </div>
            <div class="detail-meta-item">
              <span>المكان</span>
              <strong>${esc(item.location)}</strong>
            </div>
            <div class="detail-meta-item">
              <span>صاحب البلاغ</span>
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

    // الحالة ١: المستخدم الحالي هو صاحب البلاغ
    if (item.is_owner) {
      const nextStatus = item.status === 'open' ? 'returned' : 'open';
      const toggleLabel = item.status === 'open' ? 'تحديد كـ «تم التسليم»' : 'إعادة فتح البلاغ';

      panel.innerHTML = `
        <div class="detail-panel">
          <div class="mono-index" style="margin-bottom: 8px;">[بلاغك الخاص]</div>
          <p class="text-secondary" style="font-size: 0.94rem; margin-bottom: 18px;">
            يوجد حالياً <strong>${item.claims_count}</strong> طلب تحقق على هذا البلاغ.
          </p>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <a href="dashboard.html" class="btn btn-accent btn-sm">مراجعة الطلبات</a>
            <button type="button" id="toggle-status-btn" class="btn btn-success btn-sm">${toggleLabel}</button>
            <button type="button" id="delete-item-btn" class="btn btn-danger btn-sm">حذف البلاغ</button>
          </div>
        </div>
      `;

      document.getElementById('toggle-status-btn').addEventListener('click', async () => {
        try {
          const res = await TraceAPI.items.updateStatus(item.id, nextStatus);
          TraceUI.showToast(res.message, 'success');
          loadItem();
        } catch (err) {
          TraceUI.showToast(err.message, 'error');
        }
      });

      document.getElementById('delete-item-btn').addEventListener('click', async () => {
        if (!window.confirm('هل أنت متأكد من حذف هذا البلاغ نهائياً؟')) return;
        try {
          await TraceAPI.items.remove(item.id);
          TraceUI.showToast('تم حذف البلاغ بنجاح.', 'info');
          setTimeout(() => {
            window.location.href = 'browse.html';
          }, 500);
        } catch (err) {
          TraceUI.showToast(err.message, 'error');
        }
      });

      return;
    }

    // الحالة ٢: تم تسليم الغرض وإغلاق البلاغ
    if (item.status === 'returned') {
      panel.innerHTML = `
        <div class="detail-panel">
          <div class="mono text-secondary" style="margin-bottom: 6px;">[بلاغ مغلق]</div>
          <p class="text-secondary" style="font-size: 0.95rem;">
            تم تسليم هذا الغرض بنجاح إلى صاحبه وأُغلق البلاغ في الأرشيف.
          </p>
        </div>
      `;
      return;
    }

    // الحالة ٣: المستخدم لديه طلب موافق عليه -> إظهار بيانات التواصل!
    if (item.has_approved_claim) {
      panel.innerHTML = `
        <div class="detail-panel">
          <div class="mono" style="color: var(--status-found); margin-bottom: 6px;">✓ تمت الموافقة على طلبك</div>
          <h3 style="margin-bottom: 6px;">بيانات التواصل متاحة الآن</h3>
          <p class="text-secondary" style="font-size: 0.92rem;">
            وافق صاحب البلاغ على إثبات الملكية الخاص بك. يمكنك التواصل معه مباشرة لتنسيق التسليم الآمن:
          </p>
          <div class="contact-unlocked">
            <div style="margin-bottom: 6px;"><strong>الاسم:</strong> ${esc(item.reporter_name)}</div>
            <div style="margin-bottom: 6px;"><strong>رقم الهاتف:</strong> <span class="mono-num">${esc(item.reporter_phone || '—')}</span></div>
            <div><strong>البريد الإلكتروني:</strong> <span class="mono-num">${esc(item.reporter_email || '—')}</span></div>
          </div>
        </div>
      `;
      return;
    }

    // الحالة ٤: المستخدم أرسل طلباً بالفعل وبانتظار المراجعة
    if (item.has_active_claim) {
      panel.innerHTML = `
        <div class="detail-panel">
          <div class="mono" style="color: var(--status-pending); margin-bottom: 6px;">قيد المراجعة</div>
          <h3 style="margin-bottom: 8px;">طلب التحقق الخاص بك قيد المراجعة</h3>
          <p class="text-secondary" style="font-size: 0.92rem; margin-bottom: 16px;">
            لقد أرسلت طلباً على هذا الغرض بالفعل. فور موافقة صاحب البلاغ ستظهر بيانات التواصل في لوحة التحكم.
          </p>
          <a href="dashboard.html" class="btn btn-ghost btn-sm">متابعة الطلب في لوحة التحكم &larr;</a>
        </div>
      `;
      return;
    }

    // الحالة ٥: زائر غير مسجل دخول
    if (!currentUser) {
      const nextUrl = encodeURIComponent(`item.html?id=${item.id}`);
      panel.innerHTML = `
        <div class="detail-panel">
          <div class="mono-index" style="margin-bottom: 8px;">[التحقق مطلوب]</div>
          <h3 style="margin-bottom: 8px;">${item.type === 'found' ? 'هل هذا الغرض يخصك؟' : 'هل عثرت على هذا الغرض؟'}</h3>
          <p class="text-secondary" style="font-size: 0.92rem; margin-bottom: 18px;">
            سجّل دخولك لتقديم طلب إثبات ملكية أو إبلاغ صاحب الغرض. تبقى أرقام الهواتف محمية حتى يتم التحقق.
          </p>
          <a href="auth.html?next=${nextUrl}" class="btn btn-accent">تسجيل الدخول للمتابعة &larr;</a>
        </div>
      `;
      return;
    }

    // الحالة ٦: مستخدم مسجّل يمكنه إرسال طلب تحقق جديد
    const questionHtml = item.verification_question
      ? `
        <div class="verification-box">
          <div class="mono" style="color: var(--accent); margin-bottom: 4px;">سؤال التحقق من صاحب البلاغ:</div>
          <p style="font-size: 0.98rem; font-weight: 700;">${esc(item.verification_question)}</p>
        </div>
      `
      : '';

    const defaultContact = [currentUser.phone, currentUser.email].filter(Boolean).join(' / ');

    panel.innerHTML = `
      <div class="detail-panel">
        <div class="mono-index" style="margin-bottom: 8px;">[طلب إثبات ملكية]</div>
        <h3 style="margin-bottom: 6px;">
          ${item.type === 'found' ? 'أثبت ملكيتك لاستلام الغرض' : 'أبلغ المالك أنك وجدت غرضه'}
        </h3>
        <p class="text-secondary" style="font-size: 0.9rem; margin-bottom: 14px;">
          تصل رسالتك مباشرة لصاحب البلاغ، وفور موافقته تنفتح بيانات التواصل بينكما تلقائياً.
        </p>

        ${questionHtml}

        <form id="claim-form" style="display: flex; flex-direction: column; gap: 16px;">
          <div class="form-group">
            <label for="claim-message" class="form-label">
              ${item.verification_question ? 'إجابتك وتفاصيل إثبات الملكية' : 'تفاصيل مميزة / رسالتك لصاحب البلاغ'}
            </label>
            <textarea
              id="claim-message"
              class="form-control"
              required
              minlength="8"
              placeholder="${item.type === 'found'
                ? 'اذكر علامات مميزة أو محتويات داخلية أو أجب على سؤال التحقق أعلاه...'
                : 'اكتب أين ومتى عثرت على الغرض ليتواصل معك المالك...'}"
            ></textarea>
          </div>

          <div class="form-group">
            <label for="claim-contact" class="form-label">وسيلة التواصل الخاصة بك (هاتف أو بريد إلكتروني)</label>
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
            ${item.type === 'found' ? 'إرسال طلب إثبات الملكية ←' : 'إرسال إشعار العثور ←'}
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
        TraceUI.showToast('تم إرسال طلبك بنجاح! بانتظار موافقة صاحب البلاغ.', 'success');
        loadItem();
      } catch (err) {
        errorEl.textContent = err.message;
        submitBtn.disabled = false;
      }
    });
  }

  loadItem();
});
