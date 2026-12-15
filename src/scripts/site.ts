// Site-wide behaviour: header state, mobile menu, scroll reveal, WhatsApp hint, phone action bar.

const header = document.querySelector<HTMLElement>('[data-header]');
const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 80); // AN-05
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Mobile menu (FR-02, AN-08)
const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const menu = document.querySelector<HTMLElement>('[data-mobile-menu]');
const closeBtn = document.querySelector<HTMLButtonElement>('[data-menu-close]');
function setMenu(open: boolean) {
  if (!menu || !toggle) return;
  menu.hidden = !open;
  menu.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) closeBtn?.focus();
  else toggle.focus();
}
toggle?.addEventListener('click', () => setMenu(true));
closeBtn?.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && !menu.hidden) setMenu(false); });

// Scroll reveal with stagger (AN-04)
const revealEls = document.querySelectorAll<HTMLElement>('[data-reveal]');
document.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach((group) => {
  group.querySelectorAll<HTMLElement>(':scope > [data-reveal]').forEach((el, i) => el.style.setProperty('--reveal-delay', `${i * 80}ms`));
});
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}

// WhatsApp button: one gentle pulse and a tooltip on the first visit (AN-13)
const wa = document.querySelector<HTMLElement>('[data-wa-float]');
let seen = false;
try { seen = sessionStorage.getItem('sj-wa-hint') === '1'; } catch { /* storage unavailable */ }
if (wa && !seen) {
  window.setTimeout(() => {
    wa.classList.add('pulse', 'show-tip');
    window.setTimeout(() => wa.classList.remove('show-tip'), 4000);
    try { sessionStorage.setItem('sj-wa-hint', '1'); } catch { /* ignore */ }
  }, 3000);
}

// Phone action bar appears after the first screen
const bar = document.querySelector<HTMLElement>('[data-mobile-bar]');
const showBar = () => bar?.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.6);
showBar();
window.addEventListener('scroll', showBar, { passive: true });
