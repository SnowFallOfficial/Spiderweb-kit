import { supabase } from './supabase-client.js';

async function updateAccountUI() {
  const container = document.querySelector('[data-home-actions]');
  if (!container) return;

  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    container.innerHTML = `
      <div class="home-actions__buttons">
        <a class="button button--ghost" href="login.html">Login</a>
        <div class="home-actions__skull" aria-hidden="true">
          <span class="home-actions__skull-face">☠</span>
        </div>
        <a class="button button--solid" href="signup.html">Sign Up</a>
      </div>
    `;
    return;
  }

  const { user } = session;
  const meta = user.user_metadata || {};
  const displayName = meta.username || meta.firstName || user.email || 'Spider';

  container.innerHTML = `
    <div class="home-actions__buttons home-actions__buttons--session">
      <div class="home-actions__welcome" aria-hidden="true">
        <span class="home-actions__skull-face">☠</span>
      </div>
      <span class="home-actions__greeting">Welcome, ${displayName}</span>
      <button class="button button--solid" data-logout>Logout</button>
    </div>
  `;

  const logoutBtn = container.querySelector('[data-logout]');
  logoutBtn.addEventListener('click', async () => {
    logoutBtn.disabled = true;
    logoutBtn.textContent = 'Signing out…';
    await supabase.auth.signOut();
    updateAccountUI();
  });
}

supabase.auth.onAuthStateChange((_event, _session) => {
  updateAccountUI();
});

updateAccountUI();
