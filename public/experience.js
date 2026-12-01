// Optional enhancements. All program information and links render without JavaScript.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const header = document.querySelector('[data-site-header]');
const progress = document.querySelector('[data-reading-progress]');
let frame = 0;
function updateReadingPosition() {
  frame = 0;
  const distance = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  if (progress) progress.value = distance ? Math.min(100, Math.max(0, scrollY / distance * 100)) : 0;
  if (header) header.classList.toggle('is-scrolled', scrollY > 24);
}
function requestReadingPosition() {
  if (!frame) frame = requestAnimationFrame(updateReadingPosition);
}
window.addEventListener('scroll', requestReadingPosition, { passive: true });
window.addEventListener('resize', requestReadingPosition, { passive: true });
updateReadingPosition();

// Keep direct links to calendar disclosures useful, including the fellowship CTA.
function openLinkedOpportunity() {
  let id;
  try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { return; }
  if (!id) return;
  const target = document.getElementById(id);
  if (target instanceof HTMLDetailsElement && target.classList.contains('opportunity-entry')) {
    target.open = true;
    requestReadingPosition();
  }
}
window.addEventListener('hashchange', openLinkedOpportunity);
document.addEventListener('click', event => {
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (anchor instanceof HTMLAnchorElement && anchor.origin === location.origin && anchor.pathname === location.pathname && anchor.hash === location.hash) openLinkedOpportunity();
});
document.addEventListener('toggle', requestReadingPosition, true);
openLinkedOpportunity();

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  document.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
  root.classList.toggle('motion-enabled', !reducedMotion.matches);
  reducedMotion.addEventListener('change', event => {
    root.classList.toggle('motion-enabled', !event.matches);
  });
}

// Manual carousel: no automatic rotation, announcements, or focus movement.
document.querySelectorAll('[data-quote-carousel]').forEach(carousel => {
  const items = Array.from(carousel.querySelectorAll('[data-quote-item]'));
  const controls = carousel.querySelector('[data-quote-controls]');
  const previous = carousel.querySelector('[data-quote-prev]');
  const next = carousel.querySelector('[data-quote-next]');
  const status = carousel.querySelector('[data-quote-status]');
  if (items.length < 2 || !controls || !previous || !next || !status) return;
  let current = 0;
  function show(index) {
    current = (index + items.length) % items.length;
    items.forEach((item, position) => { item.hidden = position !== current; });
    status.textContent = `Reflection ${current + 1} of ${items.length}`;
    requestReadingPosition();
  }
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  controls.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  carousel.classList.add('quotes-enhanced');
  controls.hidden = false;
  show(0);
});

// This prepares a local mail draft. It does not send, store, or track form data.
document.querySelectorAll('[data-contact-form]').forEach(form => {
  const fields = form.querySelector('[data-contact-fields]');
  const status = form.querySelector('[data-contact-status]');
  const recipient = form.dataset.recipient;
  if (!fields || !status || !recipient) return;
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const firstName = String(data.get('firstName') || '').trim();
    const lastName = String(data.get('lastName') || '').trim();
    const email = String(data.get('email') || '').trim();
    const message = String(data.get('message') || '').trim();
    if (!firstName || !lastName || !email || !message) {
      status.textContent = 'Complete all four fields before preparing your email.';
      return;
    }
    const subject = `ASAP enquiry from ${firstName} ${lastName}`;
    const body = `Name: ${firstName} ${lastName}\nEmail: ${email}\n\n${message}`;
    status.textContent = 'Email draft prepared. If your email app did not open, use the email link to contact the team directly.';
    window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
  fields.disabled = false;
  status.textContent = 'Prepare a draft, then review and send it in your email app.';
});
