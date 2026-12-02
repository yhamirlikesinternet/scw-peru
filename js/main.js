/* SCW Perú · motion (inspirado en la estructura de Don Marco) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches && !html.classList.contains('force-motion');
  const fine = matchMedia('(pointer: fine)').matches;
  const store = (() => { try { return sessionStorage; } catch { return { getItem() {}, setItem() {}, removeItem() {} }; } })();

  /* 1. Títulos: palabra por palabra */
  $$('[data-split]').forEach(el => {
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const s = document.createElement('span'); s.textContent = tok; s.style.setProperty('--i', i++);
          w.appendChild(s); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
  });

  /* 2. Galería: duplica las fotos para un bucle sin saltos */
  $$('.rail__row').forEach(row => {
    [...row.children].forEach(f => { const c = f.cloneNode(true); c.setAttribute('aria-hidden', 'true'); row.appendChild(c); });
  });

  /* 3. Aparición al entrar en pantalla + contadores */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in'); io.unobserve(e.target);
    if (e.target.matches('.stats')) countUp(e.target);
  }), { threshold: .15, rootMargin: '0px 0px -40px 0px' });
  const watch = () => $$('.reveal, [data-split], .stats').forEach(el => io.observe(el));

  function countUp(box) {
    $$('[data-count]', box).forEach(el => {
      const end = +el.dataset.count;
      if (reduce) { el.textContent = end; return; }
      const t0 = performance.now(), dur = 1600;
      const tick = now => {
        const p = Math.min((now - t0) / dur, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* 4. Cortina entre páginas (rojo) */
  const curtain = $('#curtain');
  const arrived = store.getItem('scw-t') === '1';
  store.removeItem('scw-t');
  addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.target || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname === location.pathname || !/\.html$|\/$/.test(u.pathname)) return;
    e.preventDefault();
    store.setItem('scw-t', '1');
    if (reduce) { location.href = a.href; return; }
    curtain.className = 'curtain cover';
    setTimeout(() => { location.href = a.href; }, 650);
  });
  addEventListener('pageshow', e => { if (e.persisted) curtain.className = 'curtain'; });

  /* 5. Entrada: loader del logo (solo la primera vez) o cortina que se va */
  function ready() { html.classList.add('is-ready'); document.body.classList.remove('lock'); watch(); }
  const L = $('#loader');
  if (L && !reduce && !store.getItem('scw-seen') && !arrived) {
    store.setItem('scw-seen', '1');
    document.body.classList.add('lock');
    const n = $('#loader-n'), bar = $('#loader-bar'), t0 = performance.now(), dur = 2600;
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      L.classList.add('is-done');
      setTimeout(ready, 500);
      setTimeout(() => L.remove(), 1400);
    };
    const step = now => {
      const p = Math.min((now - t0) / dur, 1), v = Math.round(100 * (1 - Math.pow(1 - p, 3)));
      n.textContent = v; bar.style.width = v + '%';
      if (p < 1) return requestAnimationFrame(step);
      finish();
    };
    requestAnimationFrame(step);
    /* red de seguridad: si la pestaña está en segundo plano, rAF se pausa y el loader no terminaría nunca */
    setTimeout(finish, dur + 1200);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && performance.now() - t0 > dur) finish(); });
  } else {
    L && L.remove();
    if (arrived && !reduce) {
      curtain.className = 'curtain enter';
      void curtain.offsetWidth;
      curtain.className = 'curtain leave';
      setTimeout(() => { curtain.className = 'curtain'; }, 900);
      setTimeout(ready, 350);
    } else ready();
  }

  /* 6. Menú */
  const nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
  const setMenu = o => { burger.setAttribute('aria-expanded', o); menu.classList.toggle('is-open', o); };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* 7. Cursor + botones magnéticos */
  if (fine && !reduce) {
    html.classList.add('has-cursor');
    const c = $('#cursor'); let tx = 0, ty = 0, x = 0, y = 0;
    addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; c.classList.add('is-on'); }, { passive: true });
    document.addEventListener('mouseleave', () => c.classList.remove('is-on'));
    document.addEventListener('mouseover', e => c.classList.toggle('is-hover', !!e.target.closest('a, button, .step, .ev, .rail figure, .list li')));
    (function loop() { x += (tx - x) * .3; y += (ty - y) * .3; c.style.transform = `translate(${x}px,${y}px)`; requestAnimationFrame(loop); })();
    $$('.btn, .brand').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * .2).toFixed(1) + 'px');
        el.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * .3).toFixed(1) + 'px');
      });
      el.addEventListener('mouseleave', () => { el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px'); });
    });
  }

  /* 8. Scroll: barra, nav, parallax y galería que corre */
  const progress = $('#progress'), hero = $('.hero');
  let q = false;
  function frame() {
    q = false;
    nav.classList.toggle('is-scrolled', scrollY > 24);
    const max = html.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(scrollY / max, 1) : 0})`;
    if (hero) hero.style.setProperty('--hp', Math.min(1, scrollY / hero.offsetHeight).toFixed(3));
    if (reduce) return;
    const vh = innerHeight;
    $$('[data-speed]').forEach(el => {
      const b = el.parentElement.getBoundingClientRect();
      if (b.bottom < -200 || b.top > vh + 200) return;
      const lim = b.height * .1;
      const v = (b.top + b.height / 2 - vh / 2) * parseFloat(el.dataset.speed);
      el.style.setProperty('--py', Math.max(-lim, Math.min(lim, v)).toFixed(1) + 'px');
    });
    $$('.pimg').forEach(el => {
      const b = el.parentElement.getBoundingClientRect();
      if (b.bottom < -100 || b.top > vh + 100) return;
      const c = Math.max(-1, Math.min(1, (b.top + b.height / 2 - vh / 2) / vh));
      el.style.setProperty('--py', (c * b.height * .06).toFixed(1) + 'px');
      el.style.setProperty('--sc', (1.1 + (1 - Math.abs(c)) * .08).toFixed(3));
    });
    $$('.rail').forEach(r => {
      const b = r.getBoundingClientRect();
      if (b.bottom < 0 || b.top > vh) return;
      const row = r.firstElementChild, span = row.scrollWidth / 2;
      const dir = +r.dataset.dir || -1, p = (vh - b.top) / (vh + b.height);
      row.style.setProperty('--rx', (dir < 0 ? -span * p * .6 : -span * .6 + span * p * .6).toFixed(0) + 'px');
    });
  }
  const req = () => { if (!q) { q = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  frame();
})();

/* filtro de graduados (Todos / Perú / Mundo) */
document.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.chip').forEach(x => x.classList.toggle('is-on', x === b));
  const f = b.dataset.f;
  document.querySelectorAll('.plist li').forEach(li => li.classList.toggle('hide', (f === 'pe' && li.dataset.p !== '1') || (f === 'world' && li.dataset.p === '1')));
  document.querySelectorAll('.belt').forEach(bl => bl.classList.toggle('hide', !bl.querySelector('li:not(.hide)')));
}));
