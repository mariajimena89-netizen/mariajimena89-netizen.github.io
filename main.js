document.documentElement.classList.remove('no-js');

// Reveal on scroll
(() => {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(e => io.observe(e));
})();

// Back to top
(() => {
  const btn = document.querySelector('.to-top');
  if (!btn) return;
  const onScroll = () => btn.classList.toggle('is-visible', window.scrollY > 600);
  window.addEventListener('scroll', onScroll, { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  onScroll();
})();

// Tabs (Before / After)
document.querySelectorAll('[data-tabs]').forEach(root => {
  const btns = root.querySelectorAll('[role="tab"]');
  const panels = root.querySelectorAll('[role="tabpanel"]');
  btns.forEach((b, i) => b.addEventListener('click', () => {
    btns.forEach((x, j) => x.setAttribute('aria-selected', String(i === j)));
    panels.forEach((p, j) => (p.hidden = i !== j));
  }));
});

// Carousels
document.querySelectorAll('[data-carousel]').forEach(root => {
  const track = root.querySelector('.carousel__track');
  const slides = [...track.children];
  const count = root.querySelector('.carousel__count');
  const current = () => {
    const mid = track.scrollLeft + track.clientWidth / 2;
    let best = 0, dist = Infinity;
    slides.forEach((s, i) => {
      const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid);
      if (d < dist) { dist = d; best = i; }
    });
    return best;
  };
  const go = (i) => {
    const s = slides[(i + slides.length) % slides.length];
    track.scrollTo({ left: s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2, behavior: 'smooth' });
  };
  root.querySelector('[data-prev]')?.addEventListener('click', () => go(current() - 1));
  root.querySelector('[data-next]')?.addEventListener('click', () => go(current() + 1));
  const update = () => { if (count) count.textContent = `${current() + 1} / ${slides.length}`; };
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  update();
});

// Footer year
document.querySelectorAll('[data-year]').forEach(e => (e.textContent = new Date().getFullYear()));
