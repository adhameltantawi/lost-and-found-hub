/**
 * أثر. — عميل الاتصال بالـ API
 * يجمع كل طلبات fetch() للتواصل مع الباك إند المنفصل (PHP JSON REST API).
 */

window.TraceAPI = (function () {
  const API_BASE = '../backend/api';
  const UPLOADS_BASE = '../backend/uploads';

  async function request(endpoint, options = {}) {
    const config = {
      credentials: 'same-origin',
      ...options,
    };

    if (config.body && !(config.body instanceof FormData)) {
      config.headers = {
        'Content-Type': 'application/json',
        ...(config.headers || {}),
      };
      config.body = JSON.stringify(config.body);
    }

    let response;
    try {
      response = await fetch(`${API_BASE}/${endpoint}`, config);
    } catch (networkErr) {
      throw new Error('تعذر الاتصال بالسيرفر. تأكد من أن سيرفر PHP يعمل.');
    }

    let payload;
    try {
      payload = await response.json();
    } catch (parseErr) {
      throw new Error('استجابة غير متوقعة من السيرفر. تأكد من تشغيل PHP بشكل صحيح.');
    }

    if (!response.ok || !payload.success) {
      const error = new Error(payload.message || 'حدث خطأ أثناء تنفيذ الطلب.');
      error.status = response.status;
      error.errors = payload.errors || {};
      throw error;
    }

    return payload;
  }

  return {
    getImageUrl(imagePath) {
      if (!imagePath) {
        return 'assets/images/placeholder.svg';
      }
      return `${UPLOADS_BASE}/${encodeURIComponent(imagePath)}`;
    },

    auth: {
      me: () => request('auth.php?action=me'),
      login: (email, password) =>
        request('auth.php?action=login', {
          method: 'POST',
          body: { email, password },
        }),
      register: (data) =>
        request('auth.php?action=register', {
          method: 'POST',
          body: data,
        }),
      logout: () =>
        request('auth.php?action=logout', {
          method: 'POST',
        }),
    },

    items: {
      stats: () => request('items.php?action=stats'),
      list: (params = {}) => {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
          if (val !== undefined && val !== null && val !== '' && val !== 'all') {
            query.set(key, val);
          }
        });
        const qs = query.toString();
        return request(`items.php${qs ? `?${qs}` : ''}`);
      },
      get: (id) => request(`items.php?id=${encodeURIComponent(id)}`),
      create: (formData) =>
        request('items.php?action=create', {
          method: 'POST',
          body: formData,
        }),
      updateStatus: (id, status) =>
        request('items.php?action=status', {
          method: 'POST',
          body: { id, status },
        }),
      remove: (id) =>
        request('items.php?action=delete', {
          method: 'POST',
          body: { id },
        }),
    },

    claims: {
      list: () => request('claims.php'),
      create: (data) =>
        request('claims.php?action=create', {
          method: 'POST',
          body: data,
        }),
      respond: (claimId, decision) =>
        request('claims.php?action=respond', {
          method: 'POST',
          body: { claim_id: claimId, decision },
        }),
    },
  };
})();
