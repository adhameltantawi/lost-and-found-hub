/**
 * Authentication Page Controller (auth.html)
 * Handles Login, Registration, mode switching, and demo credential quick-fill.
 */

document.addEventListener('DOMContentLoaded', async () => {
  const existingUser = await TraceUI.boot();
  const params = new URLSearchParams(window.location.search);
  const nextPage = params.get('next') || 'dashboard.html';

  // Prevent open-redirect: only allow safe relative frontend pages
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

  // Quick-fill demo users for presentation & testing
  document.getElementById('fill-layla').addEventListener('click', () => {
    setMode('login');
    document.getElementById('login-email').value = 'layla@trace.local';
    document.getElementById('login-password').value = 'demo1234';
  });

  document.getElementById('fill-omar').addEventListener('click', () => {
    setMode('login');
    document.getElementById('login-email').value = 'omar@trace.local';
    document.getElementById('login-password').value = 'demo1234';
  });

  // Login submit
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
      TraceUI.showToast('Signed in successfully.', 'success');
      setTimeout(() => {
        window.location.href = safeNext;
      }, 400);
    } catch (err) {
      errEl.textContent = err.message;
      btn.disabled = false;
    }
  });

  // Register submit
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
      TraceUI.showToast('Account created! Welcome to TRACE.', 'success');
      setTimeout(() => {
        window.location.href = safeNext;
      }, 450);
    } catch (err) {
      errEl.textContent = err.message;
      btn.disabled = false;
    }
  });
});
