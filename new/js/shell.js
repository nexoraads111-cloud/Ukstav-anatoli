/**
 * Shared behaviour for every page: header state, full-screen menu, custom cursor, magnetic buttons.
 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (RM) document.documentElement.classList.add('rm');
  if (FINE) document.documentElement.classList.add('fine');

  /* header: hide on scroll down, show on up */
  const top = $('#top');
  let lastY = window.scrollY, hideT = 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (!top) return;
    top.classList.toggle('is-solid', y > 40);
    if (Math.abs(y - lastY) > 8) {
      top.classList.toggle('is-hidden', y > lastY && y > 400 && !document.body.classList.contains('menu-open'));
      lastY = y;
    }
  }, { passive: true });

  /* menu */
  const btn = $('#menuBtn'), menu = $('#menu'), bg = $('#menuBg');
  const page = () => $$('main, footer, .skip');
  let lastFocus = null;
  function setMenu(open) {
    if (!btn || !menu) return;
    document.body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
    btn.querySelector('.top__menu-label').textContent = open ? 'Zavrieť' : 'Menu';
    page().forEach((el) => (open ? el.setAttribute('inert', '') : el.removeAttribute('inert')));
    if (open) {
      lastFocus = document.activeElement;
      setTimeout(() => { const a = $('[data-menu-link]', menu); if (a) a.focus({ preventScroll: true }); }, 380);
    } else if (lastFocus) {
      lastFocus.focus({ preventScroll: true });
    }
  }
  if (btn && menu) {
    btn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
      if (e.key === 'Tab' && document.body.classList.contains('menu-open')) {
        const f = $$('a, button', menu).concat(btn).filter((x) => x.offsetParent !== null || x === btn);
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    $$('[data-menu-link]', menu).forEach((a) => {
      const swap = () => {
        const src = a.dataset.bg;
        if (!src || !bg) return;
        const cur = bg.querySelector('img.on');
        if (cur && cur.dataset.src === src) return;
        const im = new Image();
        im.alt = '';
        im.dataset.src = src;
        im.src = src + '.webp';
        im.className = 'on';
        if (cur) cur.classList.remove('on');
        bg.appendChild(im);
        setTimeout(() => { $$('img', bg).filter((x) => !x.classList.contains('on')).forEach((x) => x.remove()); }, 900);
      };
      a.addEventListener('pointerenter', swap);
      a.addEventListener('focus', swap);
      a.addEventListener('click', (e) => {
        const href = a.getAttribute('href');
        setMenu(false);
        if (href && href.charAt(0) === '#') {
          const t = document.getElementById(href.slice(1));
          if (t) { e.preventDefault(); setTimeout(() => t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }), 120); history.replaceState(null, '', href); }
        }
      });
    });
    // preload first menu photo
    if (bg) { const im = new Image(); im.alt = ''; im.className = 'on'; im.dataset.src = 'img/dom-1'; im.src = 'img/dom-1.webp'; bg.appendChild(im); }
  }

  /* smooth in-page anchors */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('data-menu-link')) return;
    const id = a.getAttribute('href').slice(1);
    const t = id ? document.getElementById(id) : null;
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
    history.replaceState(null, '', '#' + id);
  });

  /* custom cursor (fine pointers only) */
  const cur = $('.cursor');
  if (cur && FINE && !RM) {
    const dot = $('.cursor__dot', cur), ring = $('.cursor__ring', cur), lab = $('em', ring);
    let x = -100, y = -100, rx = -100, ry = -100, on = false;
    window.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY;
      if (!on) { on = true; cur.classList.add('is-on'); rx = x; ry = y; }
      const t = e.target.closest ? e.target.closest('a, button, [data-cursor], input, select, textarea, label') : null;
      /* label comes from the nearest [data-cursor] area; a plain button/link inside it (e.g. the 3D view buttons) keeps the link ring */
      const lc = e.target.closest ? e.target.closest('[data-cursor]') : null;
      const label = lc && !(t && !t.hasAttribute('data-cursor')) ? lc.dataset.cursor : '';
      cur.classList.toggle('is-link', !!t && !label);
      cur.classList.toggle('is-label', !!label);
      if (lab.textContent !== label) lab.textContent = label;
    }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    document.addEventListener('pointerdown', () => cur.classList.add('is-down'));
    document.addEventListener('pointerup', () => cur.classList.remove('is-down'));
    (function loop() {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
      dot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      requestAnimationFrame(loop);
    })();
  }

  /* magnetic buttons */
  function magnetic(root) {
    if (!FINE || RM) return;
    $$('[data-magnetic]', root).forEach((el) => {
      if (el.__mag) return;
      el.__mag = true;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = 'translate(' + (e.clientX - (r.left + r.width / 2)) * 0.22 + 'px,' + (e.clientY - (r.top + r.height / 2)) * 0.3 + 'px)';
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }
  magnetic(document);

  const yr = $('#yr');
  if (yr) yr.textContent = new Date().getFullYear();

  window.UKShell = { magnetic, setMenu };
})();
