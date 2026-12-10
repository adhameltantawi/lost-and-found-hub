/**
 * وحدة صفحة تسجيل الدخول وإنشاء الحساب (auth.html)
 */

document.addEventListener('DOMContentLoaded', async () => {
  const existingUser = await TraceUI.boot();
  const params = new URLSearchParams(window.location.search);
  const nextPage = params.get('next') || 'dashboard.html';

  // حماية ضد التحويل لروابط خارجية
  const safeNext = /^[a-zA-Z0-9_-]+\.html(\?[a-zA-Z0-9_=&-]+)?$/.test(nextPage)
    ? nextPage
    : 'dashboard.html';

  if (existingUser) {
    window.location.href = safeNext;
    return;
  }

  const loginModeBtn = document.getElementById('mode-login-btn');
  const regModeBtn = document.getElementById('mode-register-btn');
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');

  function setMode(mode) {
    const isLogin = mode === 'login';
    loginModeBtn.classList.toggle('active', isLogin);
    regModeBtn.classList.toggle('active', !isLogin);
    loginForm.style.display = isLogin ? 'flex' : 'none';
    regForm.style.display = isLogin ? 'none' : 'flex';
  }

  loginModeBtn.addEventListener('click', () => setMode('login'));
  regModeBtn.addEventListener('click', () => setMode('register'));

  // ملء سريع لحسابات التجربة والمناقشة
  document.getElementById('fill-adham').addEventListener('click', () => {
    setMode('login');
    document.getElementById('login-email').value = 'adham@athar.local';
    document.getElementById('login-password').value = 'demo1234';
  });

  document.getElementById('fill-ahmed').addEventListener('click', () => {
    setMode('login');
    document.getElementById('login-email').value = 'ahmed@athar.local';
    document.getElementById('login-password').value = 'demo1234';
  });

  // تسجيل الدخول
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('login-error');
    const btn = document.getElementById('login-submit');
    errEl.textContent = '';
    btn.disabled = true;

    try {
      await TraceAPI.auth.login(
        document.getElementById('login-email').value.trim(),
        document.getElementById('login-password').value
      );
      TraceUI.showToast('تم تسجيل الدخول بنجاح.', 'success');
      setTimeout(() => {
        window.location.href = safeNext;
      }, 400);
    } catch (err) {
      errEl.textContent = err.message;
      btn.disabled = false;
    }
  });

  // إنشاء حساب جديد
  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('register-error');
    const btn = document.getElementById('register-submit');
    errEl.textContent = '';
    btn.disabled = true;

    try {
      await TraceAPI.auth.register({
        full_name: document.getElementById('reg-name').value.trim(),
        email: document.getElementById('reg-email').value.trim(),
        phone: document.getElementById('reg-phone').value.trim(),
        password: document.getElementById('reg-password').value,
      });
      TraceUI.showToast('تم إنشاء حسابك بنجاح! أهلاً بك في أثر.', 'success');
      setTimeout(() => {
        window.location.href = safeNext;
      }, 450);
    } catch (err) {
      errEl.textContent = err.message;
      btn.disabled = false;
    }
  });
});
