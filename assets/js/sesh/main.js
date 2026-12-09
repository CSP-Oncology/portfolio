---
---
// Site-wide behavior: mobile menu and "Log in" → your name when logged in
import { pythonURI, fetchOptions } from '{{ site.baseurl }}/assets/js/api/config.js';

const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('site-nav');

if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
}

// Dyslexia-friendly text: the button in Settings > Accessibility turns it on or off on every page and remembers the choice
const root = document.documentElement;
const dyslexiaButtons = document.querySelectorAll('[data-dyslexia-toggle]');
function showDyslexia(on) {
  root.classList.toggle('dyslexia', on);
  dyslexiaButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(on));
    const state = button.querySelector('[data-dyslexia-state]');
    if (state) state.textContent = on ? 'On' : 'Off';
  });
}
showDyslexia(root.classList.contains('dyslexia'));
dyslexiaButtons.forEach(button => button.addEventListener('click', () => {
  const on = !root.classList.contains('dyslexia');
  showDyslexia(on);
  try { localStorage.setItem('seshDyslexia', on ? 'on' : 'off'); } catch (e) {}
}));

// Logged in (GET /api/id)? The account button shows your name and opens your profile, as on OCS
function showAccount(user) {
  document.querySelectorAll('[data-account-link]').forEach(link => {
    link.href = '{{ "/profile" | relative_url }}';
    link.textContent = link.hasAttribute('data-account-menu') ? 'Profile' : (user.name || user.uid);
    link.setAttribute('aria-label', 'Open your profile');
    link.title = `Signed in as ${user.uid}. Open your profile`;
  });
}

fetch(pythonURI + '/api/id', { ...fetchOptions, cache: 'no-store' })
  .then(response => response.ok ? response.json() : null)
  .then(user => { if (user) showAccount(user); })
  .catch(() => {});

// Profile page saved a new name
document.addEventListener('sesh:user', event => showAccount(event.detail));
