/**
 * UKSTAV SK — home page behaviour. No libraries: native scroll + one rAF loop that lerps the scroll value
 * and writes CSS variables / transforms. Respects prefers-reduced-motion and touch devices.
 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const UK = window.UK;
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const eo = (t) => 1 - Math.pow(1 - t, 3);
  const pad = (n) => String(n).padStart(2, '0');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const img = (p) => (/^(https?:)?\/\//.test(p) ? p : UK.root + p);
  const isMobile = () => window.innerWidth < 900;
  const html = document.documentElement;

  /* ---------- data ---------- */
  const ids = typeof getOrderedProjectKeys === 'function' ? getOrderedProjectKeys() : Object.keys(window.PROJECTS || {});
  const PROJ = window.PROJECTS || {};
  function cover(id) {
    const c = UK.covers[id];
    if (c) return { src: c + '.webp', small: c + '-s.webp' };
    const p = PROJ[id];
    const s = img((p.images && p.images[0]) || p.thumbnail || '');
    return { src: s, small: s };
  }
  function category(p) {
    try {
      const keys = typeof projectWorkTypes === 'function' ? projectWorkTypes(p) : p.keywords || [];
      const hit = (window.WORK_TYPES || (typeof WORK_TYPES !== 'undefined' ? WORK_TYPES : [])).find((w) => keys.indexOf(w.key) > -1);
      return hit ? hit.label : '';
    } catch (e) { return ''; }
  }

  /* ---------- build sections from config ---------- */
  const scenes = UK.scenes;
  $('#jFrame').innerHTML = scenes.map((s, i) => '<div class="j__slide" data-i="' + i + '"><img src="' + s.img + '.webp" alt="' + esc(s.title + ' — ' + s.text) + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '" decoding="async" width="960" height="1280"></div>').join('');
  $('#jBack').innerHTML = scenes.map((s, i) => '<img src="' + s.img + '-s.webp" alt="" loading="lazy" decoding="async" data-i="' + i + '">').join('');
  $('#jText').innerHTML = scenes.map((s, i) => '<div class="j__t" data-i="' + i + '"><span class="j__n" aria-hidden="true">' + pad(i + 1) + '</span><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p><small>' + esc(s.place) + ' · ' + pad(i + 1) + ' / ' + pad(scenes.length) + '</small></div>').join('');
  $('#jRail').innerHTML = scenes.map(() => '<i></i>').join('') + '<b></b>';
  $('.journey').style.setProperty('--n', scenes.length);

  const statsEl = $('#stats');
  statsEl.innerHTML = UK.stats.filter((s) => s.value != null || s.text).map((s) =>
    s.text ? '<li><b class="is-text">' + esc(s.text) + '</b><span>' + esc(s.label) + '</span></li>'
      : '<li><b data-count="' + s.value + '" data-suffix="' + esc(s.suffix || '') + '">0' + esc(s.suffix || '') + '</b><span>' + esc(s.label) + '</span></li>').join('');

  const svcList = $('#svcList'), svcStage = $('#svcStage');
  svcList.innerHTML = UK.services.map((s, i) => {
    const refs = (s.projects || []).filter((id) => PROJ[id]);
    return '<li class="svc" data-i="' + i + '"><button type="button" class="svc__btn" aria-expanded="false" aria-controls="svcP' + i + '"><span class="n">' + pad(i + 1) + '</span><span class="t">' + esc(s.title) + '</span><i aria-hidden="true"></i></button>' +
      '<div class="svc__panel" id="svcP' + i + '"><div><img class="svc__mimg" src="' + s.img + '-s.webp" alt="' + esc(s.title) + '" loading="lazy" decoding="async" width="560" height="746"><p>' + esc(s.text) + '</p>' +
      (refs.length ? '<a class="svc__more" href="project.html?id=' + refs[0] + '">Pozrieť realizáciu <i aria-hidden="true">→</i></a>' : '') + '</div></div></li>';
  }).join('');
  svcStage.innerHTML = UK.services.map((s, i) => '<figure data-i="' + i + '"><img src="' + s.img + '.webp" alt="" loading="lazy" decoding="async" width="1100" height="1467"></figure>').join('') + '<p class="svc__count"><b id="svcNum">01</b> / ' + pad(UK.services.length) + '</p>';

  const track = $('#workTrack');
  track.innerHTML = ids.map((id, i) => {
    const p = PROJ[id], c = cover(id);
    const meta = [p.year, p.area].filter(Boolean).join(' · ');
    return '<article class="wp" data-i="' + i + '"><a class="wp__link" href="project.html?id=' + id + '" data-cursor="Zobraziť" aria-label="Zobraziť projekt: ' + esc(p.title) + '">' +
      '<div class="wp__img"><img src="' + c.src + '" alt="' + esc(p.title) + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '" decoding="async" width="825" height="1100"></div></a>' +
      '<div class="wp__meta"><span class="wp__n">' + pad(i + 1) + '</span><div><small>' + esc(category(p)) + (meta ? ' · ' + esc(meta) : '') + '</small><h3>' + esc(p.title) + '</h3>' +
      '<a class="wp__btn" href="project.html?id=' + id + '">Zobraziť projekt <i aria-hidden="true">→</i></a></div></div></article>';
  }).join('');
  $('#workTotal').textContent = pad(ids.length);

  $('#procBig').innerHTML = '<b>01</b>';
  $('#procImg').innerHTML = UK.process.map((s, i) => '<img src="' + s.img + '-s.webp" alt="" loading="lazy" decoding="async" data-i="' + i + '" class="' + (i === 0 ? 'on' : '') + '">').join('');
  $('#procList').innerHTML = UK.process.map((s, i) => '<li class="step" data-i="' + i + '"><span class="step__n">' + pad(i + 1) + '</span><div><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p></div></li>').join('');

  const fType = $('#fType');
  UK.workTypes.forEach((t) => { const o = document.createElement('option'); o.value = t; o.textContent = t; fType.appendChild(o); });

  /* ---------- split headings into words ---------- */
  $$('[data-split]').forEach((el) => {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(/\s+/).map((w, i) => '<span class="w" aria-hidden="true"><span style="--d:' + i * 55 + 'ms">' + esc(w) + '</span></span>').join(' ');
  });

  /* ---------- measuring ---------- */
  const hero = $('#domov'), journey = $('#scena'), work = $('#realizacie'), workPin = $('#workPin');
  const M = { vh: 1, vw: 1, hero: 0, heroH: 1, jTop: 0, jH: 1, wTop: 0, wH: 1, dist: 0, panels: [] };
  const top = (el) => el.getBoundingClientRect().top + window.scrollY;
  let native = false;
  function measure() {
    M.vh = window.innerHeight; M.vw = window.innerWidth;
    native = isMobile() || RM;
    work.classList.toggle('is-native', native);
    html.style.setProperty('--vh', M.vh + 'px');
    if (!native) {
      work.style.height = '';
      M.dist = Math.max(0, track.scrollWidth - M.vw);
      work.style.height = M.dist + M.vh + 'px';
    } else {
      work.style.height = '';
      M.dist = 0;
    }
    M.hero = top(hero); M.heroH = hero.offsetHeight;
    M.jTop = top(journey); M.jH = journey.offsetHeight;
    M.wTop = top(work); M.wH = work.offsetHeight;
    M.panels = $$('.wp', track).map((p) => ({ el: p, left: p.offsetLeft, w: p.offsetWidth, img: $('.wp__img img', p) }));
    M.pTop = top($('#proces'));
    needs = true;
  }

  /* ---------- scroll-driven update ---------- */
  let sy = window.scrollY, needs = true, lastSy = -1;
  const heroEl = $('.hero'), jSlides = $$('.j__slide'), jBack = $$('#jBack img'), jTexts = $$('.j__t'), jRail = $('#jRail'), jPlan = $('#jPlan');
  const railTicks = $$('i', jRail), railFill = $('b', jRail);
  const procSteps = $$('.step'), procImgs = $$('#procImg img'), procBig = $('#procBig'), procList = $('#procList');
  const workCount = $('#workCount'), svcNum = $('#svcNum');
  let procActive = 0, workIdx = -1;

  function update(y) {
    const vh = M.vh, vw = M.vw;
    /* hero: dive into the photo */
    const hp = RM ? 0 : clamp(y / Math.max(1, M.heroH - vh));
    if (y < M.heroH + vh) heroEl.style.setProperty('--p', hp.toFixed(4));

    /* journey */
    if (y > M.jTop - vh && y < M.jTop + M.jH + vh) {
      const n = scenes.length;
      const pr = clamp((y - M.jTop) / Math.max(1, M.jH - vh));
      const t = pr * n;
      let active = 0;
      jSlides.forEach((el, i) => {
        const raw = i === 0 ? 1 : clamp((t - (i - 0.5)) / 0.5);
        const r = RM ? (raw > 0.5 ? 1 : 0) : eio(raw);
        const z = RM ? 1 : 1 + 0.16 * clamp((t - (i - 0.5)) / 1.5);
        el.style.clipPath = 'inset(' + ((1 - r) * 100).toFixed(2) + '% 0 0 0)';
        el.firstElementChild.style.transform = 'scale(' + z.toFixed(4) + ') translate3d(0,' + ((1 - r) * -6).toFixed(2) + '%,0)';
        if (jBack[i]) jBack[i].style.opacity = i === 0 ? 1 : r;
        if (r > 0.5) active = i;
        el.style.visibility = r <= 0 && i > 0 ? 'hidden' : 'visible';
      });
      jTexts.forEach((el, i) => {
        const tt = t - i;
        const enter = i === 0 ? 1 : clamp((tt + 0.2) / 0.25);
        const exit = i === n - 1 ? 1 : clamp((1.0 - tt) / 0.25);
        const o = RM ? (active === i ? 1 : 0) : Math.min(enter, exit);
        el.style.opacity = o.toFixed(3);
        el.style.visibility = o <= 0.01 ? 'hidden' : 'visible';
        const ty = RM ? 0 : (1 - enter) * 50 - (1 - exit) * 50 - (tt - 0.5) * 36;
        el.style.transform = 'translate3d(0,' + ty.toFixed(1) + 'px,0)';
        el.firstElementChild.style.transform = 'translate3d(0,' + (RM ? 0 : ((tt - 0.5) * -90).toFixed(1)) + 'px,0)';
      });
      /* blueprint lines draw while the next photo is revealed, then fade */
      let d = 1, po = 0;
      for (let i = 1; i < n; i++) {
        const a = clamp((t - (i - 0.62)) / 0.45);
        if (a > 0 && a < 1) { d = 1 - a; po = Math.sin(a * Math.PI); }
      }
      if (!RM) { jPlan.style.strokeDashoffset = d.toFixed(3); jPlan.style.opacity = po.toFixed(3); }
      railTicks.forEach((tk, i) => tk.classList.toggle('on', i <= active));
      railFill.style.transform = 'scaleY(' + pr.toFixed(3) + ')';
    }

    /* work: vertical scroll → horizontal travel */
    if (!native && y > M.wTop - vh && y < M.wTop + M.wH + vh) {
      const p = clamp((y - M.wTop) / Math.max(1, M.wH - vh));
      const x = -p * M.dist;
      track.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
      M.panels.forEach((pn) => {
        const c = pn.left + pn.w / 2 + x;
        if (c < -pn.w || c > vw + pn.w) return;
        const dd = (c - vw / 2) / vw;
        pn.img.style.transform = 'translate3d(' + (-dd * 11).toFixed(2) + '%,0,0) scale(' + (1.08 + Math.abs(dd) * 0.05).toFixed(4) + ')';
      });
      const idx = Math.round(p * (ids.length - 1));
      if (idx !== workIdx) { workIdx = idx; workCount.textContent = pad(idx + 1); }
    }

    /* process: closest step to the middle of the screen */
    if (y > M.pTop - vh && y < M.pTop + $('#proces').offsetHeight) {
      let best = 0, bd = 1e9;
      procSteps.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const dd = Math.abs(r.top + r.height / 2 - vh * 0.52);
        if (dd < bd) { bd = dd; best = i; }
      });
      if (best !== procActive) {
        procActive = best;
        procSteps.forEach((el, i) => el.classList.toggle('on', i === best));
        procImgs.forEach((el, i) => el.classList.toggle('on', i === best));
        procBig.innerHTML = '<b>' + pad(best + 1) + '</b>';
      }
      const lr = procList.getBoundingClientRect();
      procList.style.setProperty('--pp', clamp((vh * 0.52 - lr.top) / lr.height).toFixed(3));
    }
  }

  function frame() {
    const ty = window.scrollY;
    sy = RM ? ty : lerp(sy, ty, 0.16);
    if (Math.abs(sy - ty) < 0.08) sy = ty;
    if (sy !== lastSy || needs) { lastSy = sy; needs = false; update(sy); }
    requestAnimationFrame(frame);
  }

  /* ---------- reveal on view ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' }) : null;
  $$('[data-split], .reveal-img, .stats li, .team__list li, .wp, .step, .contact__list li, .form .f, .lead, .ln').forEach((el) => {
    if (io && !el.closest('.hero')) io.observe(el); else el.classList.add('in');
  });
  const cio = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      const el = e.target, to = Number(el.dataset.count), suf = el.dataset.suffix || '';
      if (RM) { el.textContent = to + suf; return; }
      const t0 = performance.now();
      (function tick(now) {
        const k = clamp((now - t0) / 1600);
        el.textContent = Math.round(to * eo(k)) + suf;
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }, { threshold: 0.6 }) : null;
  $$('[data-count]').forEach((el) => (cio ? cio.observe(el) : (el.textContent = el.dataset.count + el.dataset.suffix)));

  /* ---------- hero slideshow ---------- */
  const heroImgs = $$('#heroImgs img'), heroNum = $('#heroNum'), heroCap = $('#heroCap');
  let hi = 0;
  function heroGo(n) {
    heroImgs[hi].classList.remove('on');
    hi = (n + heroImgs.length) % heroImgs.length;
    heroImgs[hi].classList.add('on');
    heroNum.textContent = pad(hi + 1);
    heroCap.textContent = scenes[hi].title;
  }
  heroCap.textContent = scenes[0].title;
  if (!RM) setInterval(() => { if (!document.hidden && window.scrollY < M.heroH) heroGo(hi + 1); }, 5200);

  /* ---------- services ---------- */
  const svcItems = $$('.svc', svcList), svcFigs = $$('figure', svcStage);
  let svcOn = -1;
  function svcSet(i) {
    if (i === svcOn) return;
    svcFigs.forEach((f) => f.classList.remove('was'));
    if (svcOn > -1) { svcFigs[svcOn].classList.remove('on'); svcFigs[svcOn].classList.add('was'); }
    svcOn = i;
    svcFigs[i].classList.remove('was');
    svcFigs[i].classList.add('on');
    svcItems.forEach((li, k) => {
      const on = k === i;
      li.classList.toggle('on', on);
      $('.svc__btn', li).setAttribute('aria-expanded', String(on));
    });
    svcNum.textContent = pad(i + 1);
  }
  svcItems.forEach((li, i) => {
    const b = $('.svc__btn', li);
    b.addEventListener('click', () => svcSet(i));
    b.addEventListener('focus', () => svcSet(i));
    if (window.matchMedia('(hover: hover)').matches) li.addEventListener('pointerenter', () => { if (!isMobile()) svcSet(i); });
  });
  svcSet(0);

  /* ---------- 3D model ---------- */
  const stage = $('#modelStage'), canvas = $('#houseCanvas');
  let house = null, houseTried = false;
  function startHouse() {
    if (houseTried) return;
    houseTried = true;
    try {
      house = window.UKHouse ? window.UKHouse.init(canvas, { reduceMotion: RM, maxDpr: isMobile() ? 1.5 : 2 }) : null;
    } catch (e) { house = null; console.warn('3D unavailable', e); }
    if (!house) { stage.classList.add('no-gl'); return; }
    stage.classList.add('is-gl');
    const vis = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? house.start() : house.stop())), { threshold: 0.05 });
    vis.observe(stage);
    $$('[data-view]').forEach((b) => b.addEventListener('click', () => {
      house.view(b.dataset.view);
      $$('[data-view]').forEach((x) => x.classList.toggle('is-on', x === b));
    }));
    const bp = $('#bpBtn');
    bp.addEventListener('click', () => {
      const on = !house.isBlueprint();
      house.blueprint(on);
      stage.classList.toggle('is-bp', on);
      bp.setAttribute('aria-pressed', String(on));
      bp.textContent = on ? 'Farebne' : 'Výkres';
    });
    document.addEventListener('visibilitychange', () => (document.hidden ? house.stop() : house.start()));
  }
  const modelIO = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { startHouse(); modelIO.disconnect(); } }, { rootMargin: '600px 0px' });
  modelIO.observe($('#model'));
  window.addEventListener('load', () => { if (!houseTried && 'requestIdleCallback' in window) requestIdleCallback(startHouse, { timeout: 4000 }); });

  /* ---------- mobile work counter (native swipe) ---------- */
  track.addEventListener('scroll', () => {
    if (!native) return;
    const w = M.panels[0] ? M.panels[0].w : 1;
    workCount.textContent = pad(clamp(Math.round(track.scrollLeft / (w * 0.9)) + 1, 1, ids.length));
  }, { passive: true });

  /* ---------- view-transition hint for project links ---------- */
  track.addEventListener('click', (e) => {
    const a = e.target.closest('.wp__link');
    if (a) a.querySelector('.wp__img').style.viewTransitionName = 'projimg';
  });

  /* ---------- active link in the header ---------- */
  const links = $$('[data-link]');
  const secIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['o-nas', 'sluzby', 'realizacie', 'kontakt'].forEach((id) => { const s = document.getElementById(id); if (s) secIO.observe(s); });

  /* ---------- contact form ---------- */
  const form = $('#leadForm'), statusEl = $('#formStatus'), formBtn = $('#formBtn');
  const t0 = Date.now();
  const setErr = (id, msg) => { const el = $('#' + id); el.textContent = msg; el.parentElement.classList.toggle('has-err', !!msg); };
  function validate(d) {
    let ok = true;
    const rules = [
      ['eName', d.name.trim().length >= 2, 'Zadajte meno a priezvisko.'],
      ['ePhone', d.phone.replace(/[\s()+-]/g, '').length >= 9 && /^[+\d][\d\s()+-]{7,}$/.test(d.phone.trim()), 'Zadajte platné telefónne číslo.'],
      ['eMail', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim()), 'Zadajte platný e-mail.'],
      ['eType', !!d.type, 'Vyberte typ prác.'],
      ['eConsent', d.consent, 'Pre odoslanie je potrebný súhlas.'],
    ];
    rules.forEach((r) => { setErr(r[0], r[1] ? '' : r[2]); if (!r[1]) ok = false; });
    if (!ok) { const first = form.querySelector('.has-err input, .has-err select'); if (first) first.focus(); }
    return ok;
  }
  function sentUI() {
    form.classList.add('is-sent');
    form.innerHTML = '<div class="sent" role="status"><svg viewBox="0 0 64 64" width="72" height="72" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="32" cy="32" r="28" pathLength="1"/><path d="M19 33l9 9 17-19" pathLength="1"/></svg><h3>Ďakujeme.</h3><p>Váš dopyt sme prijali. Ozveme sa vám čo najskôr.</p><button type="button" class="btn btn--line" id="again"><span>Odoslať ďalší dopyt</span></button></div>';
    $('#again').addEventListener('click', () => location.reload());
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const d = { name: fd.get('name') || '', phone: fd.get('phone') || '', email: fd.get('email') || '', type: fd.get('type') || '', location: (fd.get('location') || '').trim(), message: (fd.get('message') || '').trim(), consent: !!fd.get('consent'), hp: fd.get('website') || '' };
    statusEl.textContent = ''; statusEl.className = 'form__status';
    if (!validate(d)) return;
    // spam protection: honeypot + "too fast to be human" + simple client throttle (the database has its own limits)
    if (d.hp || Date.now() - t0 < 3500) { sentUI(); return; }
    let last = 0;
    try { last = Number(localStorage.getItem('uk_lead_at') || 0); } catch (x) { /* private mode */ }
    if (Date.now() - last < 45000) { statusEl.textContent = 'Dopyt ste už odoslali. Skúste to prosím o chvíľu.'; statusEl.className = 'form__status is-err'; return; }
    const description = ['E-mail: ' + d.email.trim(), 'Typ prác: ' + d.type, d.location ? 'Lokalita: ' + d.location : '', d.message ? 'Správa: ' + d.message : ''].filter(Boolean).join('\n');
    formBtn.disabled = true; formBtn.classList.add('is-busy');
    statusEl.textContent = 'Odosielam…';
    try {
      const api = window.UkstavLeads;
      if (!api || !api.configured) throw new Error('not-configured');
      await Promise.race([api.submitLead({ name: d.name, phone: d.phone, description: description, source: 'contact' }), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 12000))]);
      try { localStorage.setItem('uk_lead_at', String(Date.now())); } catch (x) { /* ignore */ }
      sentUI();
    } catch (err) {
      console.warn('Lead not sent', err);
      statusEl.innerHTML = 'Dopyt sa nepodarilo odoslať. Zavolajte nám prosím: <a href="tel:+421950405659">+421 950 405 659</a>.';
      statusEl.className = 'form__status is-err';
      formBtn.disabled = false; formBtn.classList.remove('is-busy');
    }
  });
  $$('input, select', form).forEach((el) => el.addEventListener('input', () => { const em = el.parentElement.querySelector('em'); if (em && em.textContent) setErr(em.id, ''); }));

  /* ---------- preloader tied to real readiness ---------- */
  const pre = $('#pre'), preNum = $('#preNum'), prePaths = $$('.pre__plan path');
  prePaths.forEach((p, i) => { p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1'; p.dataset.i = i; });
  const tasks = [];
  const wait = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
  const imgReady = (el) => (el.complete && el.naturalWidth ? Promise.resolve() : new Promise((r) => { el.addEventListener('load', r, { once: true }); el.addEventListener('error', r, { once: true }); }));
  tasks.push(wait(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(), 3000));
  tasks.push(wait(imgReady(heroImgs[0]).then(() => (heroImgs[0].decode ? heroImgs[0].decode().catch(() => {}) : null)), 4000));
  tasks.push(wait(Promise.all(heroImgs.slice(1, 3).map(imgReady)), 3000));
  tasks.push(wait(Promise.all(jSlides.slice(0, 2).map((s) => imgReady(s.firstElementChild))), 3000));
  let done = 0, shown = 0, finished = false;
  tasks.forEach((t) => t.then(() => { done++; }));
  function preFrame() {
    const target = (done / tasks.length) * 100;
    shown = RM ? target : shown + (target - shown) * 0.12 + (target > shown ? 0.35 : 0);
    if (shown > target) shown = target;
    const v = Math.round(shown);
    preNum.textContent = v;
    const prog = shown / 100;
    prePaths.forEach((p, i) => { p.style.strokeDashoffset = String(1 - clamp(prog * 1.25 - i * 0.07, 0, 1)); });
    if (shown >= 99.4 && !finished) { finished = true; finish(); return; }
    requestAnimationFrame(preFrame);
  }
  function finish() {
    preNum.textContent = '100';
    prePaths.forEach((p) => (p.style.strokeDashoffset = '0'));
    setTimeout(() => {
      pre.classList.add('is-out');
      html.classList.remove('is-loading');
      html.classList.add('is-ready');
      $$('.hero .ln, .hero .eyebrow, .hero__sub, .hero__cta, .hero__bar').forEach((el) => el.classList.add('in'));
      setTimeout(() => { pre.remove(); }, 1500);
      if (location.hash && document.getElementById(location.hash.slice(1))) setTimeout(() => document.getElementById(location.hash.slice(1)).scrollIntoView(), 300);
    }, RM ? 0 : 380);
  }
  requestAnimationFrame(preFrame);

  /* ---------- go ---------- */
  measure();
  window.addEventListener('resize', () => { clearTimeout(measure.t); measure.t = setTimeout(measure, 120); });
  window.addEventListener('load', () => { measure(); setTimeout(measure, 600); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  $$('img[loading="lazy"]').forEach((im) => im.addEventListener('load', () => { clearTimeout(measure.t2); measure.t2 = setTimeout(measure, 200); }, { once: true }));
  if (window.UKShell) window.UKShell.magnetic(document);
  requestAnimationFrame(frame);
})();
