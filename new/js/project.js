/**
 * UKSTAV SK — project detail page. Reads ?id= from the URL, builds the page from ../projects.js
 * (the same data as the current site / admin panel). Shows only what exists in the data.
 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const UK = window.UK || { root: '../', covers: {} };
  const PROJ = window.PROJECTS || {};
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = (n) => String(n).padStart(2, '0');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const abs = (p) => (/^(https?:)?\/\//.test(p) ? p : UK.root + p);
  const ids = typeof getOrderedProjectKeys === 'function' ? getOrderedProjectKeys() : Object.keys(PROJ);
  const id = new URLSearchParams(location.search).get('id');
  const p = id && Object.prototype.hasOwnProperty.call(PROJ, id) ? PROJ[id] : null;

  function cover(pid) {
    const c = UK.covers && UK.covers[pid];
    if (c) return c + '.webp';
    const q = PROJ[pid] || {};
    return abs((q.images && q.images[0]) || q.thumbnail || '');
  }
  function category(q) {
    try {
      const keys = typeof projectWorkTypes === 'function' ? projectWorkTypes(q) : q.keywords || [];
      const hit = (typeof WORK_TYPES !== 'undefined' ? WORK_TYPES : []).find((w) => keys.indexOf(w.key) > -1);
      return hit ? hit.label : '';
    } catch (e) { return ''; }
  }
  function thumb(src) {
    if (typeof workThumb === 'function') return abs(workThumb(src));
    return abs(src);
  }

  const title = $('#pjTitle');
  if (!p) {
    document.title = 'Realizácia sa nenašla — UKSTAV SK';
    title.textContent = 'Realizácia sa nenašla';
    $('#pjSub').textContent = 'Odkaz môže byť neplatný alebo projekt už nie je zverejnený.';
    ['.pj-info', '.pj-gallery', '#pjNext'].forEach((s) => { const e = $(s); if (e) e.hidden = true; });
    $('#pjCover').hidden = true;
    return;
  }

  /* ---------- head / meta ---------- */
  const desc = (p.subtitle || p.description || '').slice(0, 155);
  document.title = p.title + ' — UKSTAV SK';
  const setMeta = (sel, v) => { const m = $(sel); if (m) m.setAttribute('content', v); };
  setMeta('meta[name="description"]', desc);
  setMeta('meta[property="og:title"]', p.title + ' — UKSTAV SK');
  const ogi = document.createElement('meta'); ogi.setAttribute('property', 'og:image'); ogi.setAttribute('content', new URL(cover(id), location.href).href); document.head.appendChild(ogi);
  const ogd = document.createElement('meta'); ogd.setAttribute('property', 'og:description'); ogd.setAttribute('content', desc); document.head.appendChild(ogd);

  /* ---------- hero ---------- */
  const ci = $('#pjCoverImg');
  ci.src = cover(id);
  ci.alt = p.title;
  $('#pjEyebrow').innerHTML = '<span class="eyebrow__n">' + esc([category(p), p.year].filter(Boolean).join(' · ') || 'Realizácia') + '</span>';
  title.setAttribute('aria-label', p.title);
  title.innerHTML = p.title.trim().split(/\s+/).map((w, i) => '<span class="w" aria-hidden="true"><span style="--d:' + i * 55 + 'ms">' + esc(w) + '</span></span>').join(' ');
  $('#pjSub').textContent = p.subtitle || '';
  requestAnimationFrame(() => requestAnimationFrame(() => { title.classList.add('in'); document.body.classList.add('is-in'); }));

  /* gentle parallax on the cover */
  const heroEl = $('#pjHero');
  if (!RM) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, heroEl.offsetHeight);
        heroEl.style.setProperty('--py', (y * 0.18).toFixed(1) + 'px');
        heroEl.style.setProperty('--po', Math.max(0, 1 - y / (heroEl.offsetHeight * 0.9)).toFixed(3));
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---------- facts + description ---------- */
  const facts = [['Rok', p.year], ['Plocha', p.area], ['Trvanie', p.duration], ['Orientačná cena', p.price]].filter((f) => f[1]);
  $('#pjFacts').innerHTML = facts.map((f) => '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>').join('');
  if (!facts.length) $('#pjFacts').hidden = true;
  $('#pjDesc').textContent = p.description || p.subtitle || '';

  /* ---------- gallery ---------- */
  const seen = new Set();
  const photos = [].concat(p.images || [], p.gallery || []).filter((s) => s && !seen.has(s) && seen.add(s));
  $('#pjCount').textContent = photos.length ? pad(photos.length) + ' fotografií' : '';
  const grid = $('#pjGrid');
  grid.innerHTML = photos.map((src, i) => '<li class="pj-ph"><button type="button" data-i="' + i + '" data-cursor="Zväčšiť" aria-label="Zväčšiť fotografiu ' + (i + 1) + ' z ' + photos.length + '">' +
    '<img src="' + thumb(src) + '" alt="' + esc(p.title) + ' — foto ' + (i + 1) + '" loading="lazy" decoding="async" width="640" height="853"></button></li>').join('');
  if (!photos.length) $('#pjGallery').hidden = true;

  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -4% 0px' }) : null;
  $$('.pj-ph, .pj-facts > div, .pj-desc .lead, .pj-cta h2, .pj-cta p, .pj-cta__btns').forEach((el) => { if (io) io.observe(el); else el.classList.add('in'); });

  /* ---------- lightbox ---------- */
  const lb = $('#lb'), lbImg = $('#lbImg'), lbCount = $('#lbCount'), lbCap = $('#lbCap'), stage = $('#lbStage');
  let cur = 0, opener = null;
  const preload = (i) => { if (photos[i]) { const im = new Image(); im.src = abs(photos[i]); } };
  function show(i, dir) {
    cur = (i + photos.length) % photos.length;
    lbImg.classList.remove('is-in');
    lbImg.style.setProperty('--dx', (dir || 0) * 40 + 'px');
    const src = abs(photos[cur]);
    const done = () => { lbImg.classList.add('is-in'); };
    lbImg.onload = done;
    lbImg.src = src;
    lbImg.alt = p.title + ' — foto ' + (cur + 1);
    if (lbImg.complete) done();
    lbCount.textContent = pad(cur + 1) + ' / ' + pad(photos.length);
    lbCap.textContent = p.title;
    preload(cur + 1); preload(cur - 1);
  }
  function open(i, btn, ev) {
    opener = btn || document.activeElement;
    /* clear the custom-cursor label ("Zväčšiť") left over from the thumbnail */
    if (ev && window.PointerEvent) stage.dispatchEvent(new PointerEvent('pointermove', { clientX: ev.clientX, clientY: ev.clientY, bubbles: true }));
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('is-open'));
    lb.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lb-open');
    $$('main, footer, header, .menu').forEach((el) => el.setAttribute('inert', ''));
    show(i, 0);
    setTimeout(() => $('#lbClose').focus({ preventScroll: true }), 50);
  }
  function close() {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lb-open');
    $$('main, footer, header, .menu').forEach((el) => el.removeAttribute('inert'));
    setTimeout(() => { if (!lb.classList.contains('is-open')) lb.hidden = true; }, RM ? 0 : 450);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }
  grid.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) open(Number(b.dataset.i), b, e); });
  $('#lbClose').addEventListener('click', close);
  $('#lbPrev').addEventListener('click', () => show(cur - 1, -1));
  $('#lbNext').addEventListener('click', () => show(cur + 1, 1));
  stage.addEventListener('click', (e) => { if (e.target === stage) close(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden || !lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(cur - 1, -1);
    else if (e.key === 'ArrowRight') show(cur + 1, 1);
    else if (e.key === 'Tab') {
      const f = $$('button', lb), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  /* swipe */
  let sx = 0, sy = 0, sd = false;
  stage.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; sd = true; });
  stage.addEventListener('pointerup', (e) => {
    if (!sd) return; sd = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) show(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => { sd = false; });

  /* ---------- next project ---------- */
  const at = ids.indexOf(id);
  const nid = ids.length > 1 ? ids[(at + 1) % ids.length] : null;
  const next = $('#pjNext');
  if (nid && PROJ[nid]) {
    next.href = 'project.html?id=' + encodeURIComponent(nid);
    $('#pjNextImg').src = cover(nid);
    $('#pjNextTitle').textContent = PROJ[nid].title;
    next.addEventListener('click', () => {
      $('#pjCover').style.viewTransitionName = 'none';
      $('.pj-next__img', next).style.viewTransitionName = 'projimg';
    });
  } else {
    next.hidden = true;
  }
})();
