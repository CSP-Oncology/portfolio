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

// Dyslexia-friendly text: the "Dyslexia font" button in Settings > Accessibility turns it on or off on every page and remembers the choice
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

// Reading ruler: a clear band that follows the pointer (mouse or finger) and dims the lines above and below it,
// so it's easier to keep your place. The "Reading ruler" button in Settings > Accessibility turns it on or off on every page;
// the choice is saved. It never blocks clicks. Escape turns it off. (_sass/sesh/_reading-ruler.scss)
const ruler = document.createElement('div');
ruler.className = 'reading-ruler';
ruler.setAttribute('aria-hidden', 'true');
ruler.hidden = true;
document.body.append(ruler);

const rulerButtons = document.querySelectorAll('[data-ruler-toggle]');
let rulerOn = false;
let rulerY = window.innerHeight / 2;  // where the band sits until the pointer moves
let rulerFrame = 0;

// The band: about one and a half lines of body text, so the line you're on and a little air around it
function bandHeight() {
  const lineHeight = parseFloat(getComputedStyle(document.body).lineHeight) || 26;
  return Math.max(44, Math.round(lineHeight * 1.6));
}

function placeRuler() {
  rulerFrame = 0;
  const half = bandHeight() / 2;
  const y = Math.min(Math.max(rulerY, half), window.innerHeight - half);
  ruler.style.setProperty('--ruler-top', `${y - half}px`);
  ruler.style.setProperty('--ruler-bottom', `${y + half}px`);
}

function moveRuler(event) {
  if (!rulerOn) return;
  rulerY = event.clientY;
  if (!rulerFrame) rulerFrame = requestAnimationFrame(placeRuler);  // at most once per frame
}

function showRuler(on) {
  rulerOn = on;
  ruler.hidden = !on;
  root.classList.toggle('ruler-on', on);
  rulerButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(on));
    const state = button.querySelector('[data-ruler-state]');
    if (state) state.textContent = on ? 'On' : 'Off';
  });
  if (on) placeRuler();
}

function setRuler(on) {
  showRuler(on);
  try { localStorage.setItem('seshRuler', on ? 'on' : 'off'); } catch (e) {}
}

window.addEventListener('pointermove', moveRuler, { passive: true });
window.addEventListener('pointerdown', moveRuler, { passive: true });
window.addEventListener('resize', () => { if (rulerOn) placeRuler(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && rulerOn && !document.querySelector('dialog[open]')) setRuler(false);
});
rulerButtons.forEach(button => button.addEventListener('click', () => setRuler(!rulerOn)));
try { showRuler(localStorage.getItem('seshRuler') === 'on'); } catch (e) { showRuler(false); }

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
