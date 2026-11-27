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

// Interactive dot grid (hero + footer), like the original uxfolio background:
// 2px dots every 20px; dots near the pointer light up in the accent color,
// a fast pointer pushes them and they spring back; a click sends a shockwave.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CFG = {
    size: 2, cell: 20,
    base: [36, 36, 36], active: [240, 255, 31],
    proximity: 140,       // px: radius where dots light up / can be pushed
    speedTrigger: 100,    // px/s: pointer speed needed to push dots
    push: 0.09,           // how much pointer velocity turns into a push
    shockRadius: 220, shockStrength: 7,
    stiffness: 0.045, damping: 0.86, maxOffset: 45,
  };

  const grids = [];

  function makeGrid(host, getHeight) {
    const canvas = document.createElement('canvas');
    canvas.className = 'dot-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.prepend(canvas);
    host.classList.add('has-dot-canvas');
    const ctx = canvas.getContext('2d');
    const g = { host, canvas, ctx, dots: [], w: 0, h: 0, active: true, getHeight };

    g.resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      g.w = host.clientWidth;
      g.h = getHeight ? getHeight() : host.clientHeight;
      canvas.style.height = g.h + 'px';
      canvas.width = Math.round(g.w * dpr);
      canvas.height = Math.round(g.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = Math.floor(g.w / CFG.cell), rows = Math.floor(g.h / CFG.cell);
      const offX = (g.w - cols * CFG.cell) / 2 + CFG.cell / 2;
      const offY = (g.h - rows * CFG.cell) / 2 + CFG.cell / 2;
      g.dots = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        g.dots.push({ x: offX + c * CFG.cell, y: offY + r * CFG.cell, ox: 0, oy: 0, vx: 0, vy: 0 });
      }
      wake();
    };
    grids.push(g);
    return g;
  }

  // Hero (home): full-width layer from the top of the page to the end of the hero
  if (document.body.classList.contains('dots')) {
    const hero = document.querySelector('.hero');
    const layer = document.createElement('div');
    layer.className = 'dot-layer';
    document.body.prepend(layer);
    makeGrid(layer, () => (hero ? hero.getBoundingClientRect().bottom + window.scrollY + 24 : 600));
  }
  // Footer on every page
  document.querySelectorAll('.dots--footer').forEach(f => makeGrid(f));
  if (!grids.length) return;

  // Pointer tracking (page coordinates)
  const ptr = { x: -9999, y: -9999, vx: 0, vy: 0, t: 0, inside: false };
  window.addEventListener('pointermove', (e) => {
    const now = performance.now();
    const px = e.clientX, py = e.clientY + window.scrollY;
    const dt = Math.max(now - ptr.t, 1);
    if (ptr.t) { ptr.vx = (px - ptr.x) / dt * 1000; ptr.vy = (py - ptr.y) / dt * 1000; }
    ptr.x = px; ptr.y = py; ptr.t = now; ptr.inside = true;
    if (reduce) return;
    const speed = Math.hypot(ptr.vx, ptr.vy);
    if (speed > CFG.speedTrigger) {
      grids.forEach(g => {
        const r = g.canvas.getBoundingClientRect();
        const lx = e.clientX - r.left, ly = e.clientY - r.top;
        if (ly < -CFG.proximity || ly > g.h + CFG.proximity) return;
        for (const d of g.dots) {
          const dx = d.x - lx, dy = d.y - ly, dist = Math.hypot(dx, dy);
          if (dist < CFG.proximity) {
            const f = 1 - dist / CFG.proximity;
            d.vx += (ptr.vx * CFG.push * 0.01 + dx * 0.04) * f;
            d.vy += (ptr.vy * CFG.push * 0.01 + dy * 0.04) * f;
          }
        }
      });
    }
    wake();
  }, { passive: true });
  document.addEventListener('pointerleave', () => { ptr.inside = false; ptr.x = ptr.y = -9999; wake(); });
  window.addEventListener('blur', () => { ptr.inside = false; ptr.x = ptr.y = -9999; wake(); });
  window.addEventListener('scroll', wake, { passive: true });

  if (!reduce) window.addEventListener('click', (e) => {
    grids.forEach(g => {
      const r = g.canvas.getBoundingClientRect();
      const lx = e.clientX - r.left, ly = e.clientY - r.top;
      for (const d of g.dots) {
        const dx = d.x - lx, dy = d.y - ly, dist = Math.hypot(dx, dy);
        if (dist < CFG.shockRadius && dist > 0) {
          const f = (1 - dist / CFG.shockRadius) * CFG.shockStrength;
          d.vx += dx / dist * f; d.vy += dy / dist * f;
        }
      }
    });
    wake();
  });

  // Only draw grids that are on screen
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { es.forEach(en => {
      const g = grids.find(x => x.canvas === en.target); if (g) g.active = en.isIntersecting;
    }); wake(); });
    grids.forEach(g => io.observe(g.canvas));
  }

  let raf = 0;
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  function frame() {
    raf = 0;
    let moving = false;
    const [br, bg, bb] = CFG.base, [ar, ag, ab] = CFG.active;
    for (const g of grids) {
      if (!g.active) continue;
      const r = g.canvas.getBoundingClientRect();
      const lx = ptr.x - window.scrollX - r.left, ly = ptr.y - window.scrollY - r.top;
      const { ctx } = g;
      ctx.clearRect(0, 0, g.w, g.h);
      const prox2 = CFG.proximity * CFG.proximity;
      for (const d of g.dots) {
        // spring back to rest position
        if (d.ox || d.oy || d.vx || d.vy) {
          d.vx = (d.vx - d.ox * CFG.stiffness) * CFG.damping;
          d.vy = (d.vy - d.oy * CFG.stiffness) * CFG.damping;
          d.ox = Math.max(-CFG.maxOffset, Math.min(CFG.maxOffset, d.ox + d.vx));
          d.oy = Math.max(-CFG.maxOffset, Math.min(CFG.maxOffset, d.oy + d.vy));
          if (Math.abs(d.ox) < .05 && Math.abs(d.oy) < .05 && Math.abs(d.vx) < .05 && Math.abs(d.vy) < .05) {
            d.ox = d.oy = d.vx = d.vy = 0;
          } else moving = true;
        }
        const x = d.x + d.ox, y = d.y + d.oy;
        const dx = x - lx, dy = y - ly, dd = dx * dx + dy * dy;
        if (dd < prox2) {
          const t = 1 - Math.sqrt(dd) / CFG.proximity;
          ctx.fillStyle = `rgb(${br + (ar - br) * t | 0},${bg + (ag - bg) * t | 0},${bb + (ab - bb) * t | 0})`;
        } else {
          ctx.fillStyle = `rgb(${br},${bg},${bb})`;
        }
        ctx.beginPath();
        ctx.arc(x, y, CFG.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (moving) wake();
  }

  let rt;
  const resizeAll = () => grids.forEach(g => g.resize());
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resizeAll, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resizeAll);
  resizeAll();
})();
