// Ludo Arena authentication & session controller (localStorage demo).
// Uses LudoStorage when available, with safe fallback.
(function () {
  'use strict';

  const storage = window.LudoStorage;

  function setMessage(id, message, success = false) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = message;
    el.className = success ? 'form-message success' : 'form-message';
  }

  document.querySelectorAll('.toggle').forEach(button => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.target);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? 'Hide' : 'Show';
    });
  });

  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', event => {
      event.preventDefault();
      const username = document.getElementById('username').value.trim();
      const email = document.getElementById('email').value.trim().toLowerCase();
      const password = document.getElementById('password').value;
      const confirm = document.getElementById('confirmPassword').value;

      if (username.length < 3) {
        return setMessage('signupMessage', 'Username must contain at least 3 characters.');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return setMessage('signupMessage', 'Please enter a valid email address.');
      }
      if (password.length < 8) {
        return setMessage('signupMessage', 'Password must contain at least 8 characters.');
      }
      if (password !== confirm) {
        return setMessage('signupMessage', 'Passwords do not match.');
      }

      const users = storage.getUsers();
      if (users.some(user => user.email === email)) {
        return setMessage('signupMessage', 'This email is already registered. Please log in.');
      }

      // Demo only: never store plain-text passwords in production.
      users.push({ username, email, password });
      storage.saveUsers(users);
      storage.setSession({ username, email, isGuest: false });
      setMessage('signupMessage', 'Account created! Opening your player lobby…', true);
      setTimeout(() => { location.href = 'dashboard.html'; }, 600);
    });
  }

  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', event => {
      event.preventDefault();
      const email = document.getElementById('loginEmail').value.trim().toLowerCase();
      const password = document.getElementById('loginPassword').value;
      const user = storage.getUsers().find(item => item.email === email && item.password === password);

      if (!user) {
        return setMessage('loginMessage', 'Incorrect email or password. If this is your first visit, create an account or continue as Guest.');
      }

      storage.setSession({ username: user.username, email: user.email, isGuest: false });
      setMessage('loginMessage', 'Login successful! Entering the arena…', true);
      setTimeout(() => { location.href = 'dashboard.html'; }, 500);
    });
  }

  const guestBtn = document.getElementById('guestPlayBtn');
  if (guestBtn) {
    guestBtn.addEventListener('click', () => {
      storage.loginAsGuest();
      location.href = 'dashboard.html';
    });
  }

  const forgot = document.getElementById('forgotLink');
  if (forgot) {
    forgot.addEventListener('click', event => {
      event.preventDefault();
      setMessage('loginMessage', 'Password recovery will be connected to email authentication in the backend stage.');
    });
  }

  const session = storage ? storage.getSession() : null;
  if (location.pathname.endsWith('dashboard.html')) {
    if (!session) {
      location.href = 'login.html';
    } else {
      const welcome = document.getElementById('welcomeName');
      if (welcome) welcome.textContent = session.username;
    }
  }

  const logout = document.getElementById('logoutBtn');
  if (logout) {
    logout.addEventListener('click', () => {
      storage.clearSession();
      location.href = 'login.html';
    });
  }
}());
