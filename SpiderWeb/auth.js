import { supabase } from './supabase-client.js';

function showError(form, message) {
  let el = form.querySelector('[data-auth-error]');
  if (!el) {
    el = document.createElement('p');
    el.className = 'auth-error';
    el.setAttribute('data-auth-error', '');
    el.setAttribute('role', 'alert');
    form.appendChild(el);
  }
  el.textContent = message;
}

function clearError(form) {
  const el = form.querySelector('[data-auth-error]');
  if (el) el.textContent = '';
}

function humanizeAuthError(error) {
  if (!error) return 'Something went wrong. Please try again.';
  const msg = error.message || String(error);
  if (msg.includes('User already registered')) return 'An account with this email already exists.';
  if (msg.includes('Invalid login credentials')) return 'Incorrect email or password.';
  if (msg.includes('Email not confirmed')) return 'Email confirmation is required.';
  if (msg.includes('Password should be at least')) return 'Password must be at least 6 characters.';
  if (msg.includes('Unable to validate email')) return 'Please enter a valid email address.';
  return msg;
}

function redirectAfterAuth() {
  const params = new URLSearchParams(window.location.search);
  const next = params.get('next');
  window.location.assign(next && next.startsWith('/') ? next : 'index.html');
}

function setLoading(form, loading) {
  const submit = form.querySelector('button[type="submit"]');
  if (!submit) return;
  submit.disabled = loading;
  submit.dataset.label = submit.dataset.label || submit.textContent;
  submit.textContent = loading ? 'Please wait…' : submit.dataset.label;
}

async function handleSignup(form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(form);

    const data = new FormData(form);
    const email = (data.get('email') || '').toString().trim();
    const password = (data.get('password') || '').toString();
    const confirm = (data.get('confirmPassword') || '').toString();
    const username = (data.get('username') || '').toString().trim();
    const firstName = (data.get('firstName') || '').toString().trim();
    const lastName = (data.get('lastName') || '').toString().trim();
    const dob = (data.get('dob') || '').toString().trim();

    if (password !== confirm) {
      showError(form, 'Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      showError(form, 'Password must be at least 6 characters.');
      return;
    }

    setLoading(form, true);
    const { data: result, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username, firstName, lastName, dob },
      },
    });
    setLoading(form, false);

    if (error) {
      showError(form, humanizeAuthError(error));
      return;
    }

    if (result.session) {
      redirectAfterAuth();
    } else {
      showError(form, 'Account created. Check your email to confirm before signing in.');
      form.reset();
    }
  });
}

async function handleLogin(form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(form);

    const data = new FormData(form);
    const identifier = (data.get('username') || '').toString().trim();
    const password = (data.get('password') || '').toString();

    if (!identifier || !password) {
      showError(form, 'Please enter your email and password.');
      return;
    }

    setLoading(form, true);
    const { data: result, error } = await supabase.auth.signInWithPassword({
      email: identifier,
      password,
    });
    setLoading(form, false);

    if (error) {
      showError(form, humanizeAuthError(error));
      return;
    }

    if (result.session) {
      redirectAfterAuth();
    } else {
      showError(form, 'Sign-in failed. Please try again.');
    }
  });
}

function initAuth() {
  const signupForm = document.querySelector('[data-auth-form="signup"]');
  const loginForm = document.querySelector('[data-auth-form="login"]');
  if (signupForm) handleSignup(signupForm);
  if (loginForm) handleLogin(loginForm);
}

initAuth();

async function guardAuthPages() {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    if (document.querySelector('[data-auth-form="login"]') || document.querySelector('[data-auth-form="signup"]')) {
      window.location.replace('index.html');
    }
  }
}

guardAuthPages();
