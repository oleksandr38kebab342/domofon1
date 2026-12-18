/* Навігація, анімації появи, скрол-ефекти (sticky-стек, пін продуктів, горизонтальний таймлайн), дрібні утиліти. */
(() => {
  const root = document.documentElement;
  root.classList.remove('no-js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = window.matchMedia('(min-width: 1024px)');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Мобільне меню ---------- */
  const header = $('.site-header');
  const burger = $('[data-burger]');
  const menu = $('[data-menu]');
  if (burger && menu) {
    const menuLinks = $$('a', menu);
    // Усе, що має бути недосяжним, поки меню відкрите
    const behind = $$('main, footer.site-footer, .skip-link, .brand, .nav-links, .nav-cta');
    const setMenu = (open, restoreFocus) => {
      menu.classList.toggle('is-open', open);
      if (open && header) header.classList.remove('is-hidden');
      document.body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
      burger.querySelector('[data-i-open]').hidden = open;
      burger.querySelector('[data-i-close]').hidden = !open;
      menu.toggleAttribute('inert', !open);
      behind.forEach((el) => el.toggleAttribute('inert', open));
      if (open) {
        // меню ще visibility:hidden на старті transition — фокусуємо після кадру, коли воно стане видимим
        const focusFirst = () => { if (menu.classList.contains('is-open')) menuLinks[0].focus(); };
        requestAnimationFrame(() => requestAnimationFrame(focusFirst));
        setTimeout(() => { if (menu.classList.contains('is-open') && !menu.contains(document.activeElement)) focusFirst(); }, 120);
      } else if (restoreFocus) burger.focus();
    };
    setMenu(false);
    burger.addEventListener('click', () => { const open = !menu.classList.contains('is-open'); setMenu(open, !open); });
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (!menu.classList.contains('is-open')) return;
      if (e.key === 'Escape') { setMenu(false, true); return; }
      if (e.key !== 'Tab') return;
      // простий focus trap: бургер + пункти меню
      const first = menuLinks[0], last = menuLinks[menuLinks.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === burger)) { e.preventDefault(); (a === burger ? last : burger).focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); burger.focus(); }
    });
    window.matchMedia('(min-width: 1100px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });
  }

  /* ---------- Поява елементів ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add('is-in'));

  /* ---------- Лічильники ---------- */
  $$('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count);
    if (reduce || !('IntersectionObserver' in window)) { el.textContent = target; return; }
    el.textContent = '0';
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 1200;
      const step = (now) => {
        const k = clamp((now - t0) / dur, 0, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.6 });
    io.observe(el);
  });

  /* ---------- Продукти: картки 01/02/03 ---------- */
  const pin = $('[data-product-pin]');
  const cards = $$('[data-pcard]');
  const fallbackImgs = $$('[data-product-stage] [data-fallback]');
  const track = $('[data-pcards]');
  const dots = $$('[data-pdots] button');
  let activeIdx = -1;
  const emit = (value) => document.dispatchEvent(new CustomEvent('product:progress', { detail: { value } }));
  const setActive = (i) => {
    if (i === activeIdx) return;
    activeIdx = i;
    cards.forEach((c, k) => {
      c.classList.toggle('is-active', k === i);
      c.setAttribute('aria-selected', String(k === i));
      c.tabIndex = k === i ? 0 : -1;
    });
    dots.forEach((d, k) => { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    fallbackImgs.forEach((im, k) => im.classList.toggle('is-active', k === i));
    const label = $('[data-product-label]');
    if (label && cards[i]) label.textContent = cards[i].dataset.label;
  };
  const pinned = () => wide.matches && !reduce;
  const prodPinned = () => pinned() && !root.classList.contains('no-3d');
  const syncPinClass = () => root.classList.toggle('is-pinned', pinned());
  syncPinClass();
  wide.addEventListener('change', () => { syncPinClass(); layoutHow(); update(); });

  // <1024: картки — горизонтальна карусель зі scroll-snap, без пін-скролу
  const carousel = () => !wide.matches;
  const scrollToCard = (i) => {
    const c = cards[i];
    if (!c || !track) return;
    const left = c.offsetLeft - (parseFloat(getComputedStyle(track).paddingLeft) || 0);
    track.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
  };
  const go = (i) => {
    if (prodPinned()) {
      const total = pin.offsetHeight - window.innerHeight;
      const top = pin.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + (i / (cards.length - 1)) * total + 2, behavior: 'smooth' });
    } else {
      setActive(i); emit(i);
      if (carousel()) scrollToCard(i);
    }
  };
  if (pin && cards.length) {
    setActive(0);
    cards.forEach((c, i) => c.addEventListener('click', () => go(i)));
    dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
    track.addEventListener('keydown', (e) => {
      const k = e.key;
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(k)) return;
      e.preventDefault();
      const n = k === 'Home' ? 0 : k === 'End' ? cards.length - 1 : clamp(activeIdx + (k === 'ArrowRight' ? 1 : -1), 0, cards.length - 1);
      cards[n].focus({ preventScroll: true });
      go(n);
    });
    // Карусель: модель слідує за пальцем. Геометрію кешуємо (resize), у scroll — лише scrollLeft, без layout.
    let pitch = 1, maxScroll = 0, trackTick = false, settleTimer = 0;
    const measureTrack = () => {
      if (!carousel() || cards.length < 2) return;
      pitch = Math.max(1, cards[1].offsetLeft - cards[0].offsetLeft);
      maxScroll = track.scrollWidth - track.clientWidth;
    };
    const trackValue = () => {
      const x = track.scrollLeft;
      return x >= maxScroll - 2 ? cards.length - 1 : clamp(x / pitch, 0, cards.length - 1);
    };
    const onTrackFrame = () => {
      trackTick = false;
      if (!carousel()) return;
      const v = trackValue();
      const n = Math.round(v);
      if (n !== activeIdx) setActive(n);
      emit(v);
    };
    const settle = () => { if (carousel()) { const n = Math.round(trackValue()); setActive(n); emit(n); } };
    track.addEventListener('scroll', () => {
      if (!trackTick) { trackTick = true; requestAnimationFrame(onTrackFrame); }
      clearTimeout(settleTimer); settleTimer = setTimeout(settle, 140);   // запасний варіант, де немає scrollend
    }, { passive: true });
    if ('onscrollend' in window) track.addEventListener('scrollend', settle);
    if ('ResizeObserver' in window) new ResizeObserver(measureTrack).observe(track); else window.addEventListener('resize', measureTrack);
    window.addEventListener('load', measureTrack);
    measureTrack();
    emit(0);
  }

  /* ---------- Горизонтальний таймлайн ---------- */
  const how = $('[data-how]');
  const howTrack = how && $('[data-how-track]', how);
  const howBar = how && $('[data-how-bar]', how);
  let howShift = 0;
  function layoutHow() {
    if (!how) return;
    if (pinned()) {
      const vw = document.documentElement.clientWidth;
      howShift = Math.max(0, howTrack.scrollWidth - vw);
      how.style.height = `${howShift + window.innerHeight}px`;
    } else {
      howShift = 0; how.style.height = ''; howTrack.style.transform = '';
      if (howBar) howBar.style.transform = '';
    }
  }
  layoutHow();
  window.addEventListener('resize', () => { layoutHow(); update(); });
  window.addEventListener('load', () => { layoutHow(); update(); });

  /* ---------- Страховка: якщо 3D не стартувала за 3 с — показуємо фото ---------- */
  setTimeout(() => {
    const hs = $('[data-hero-stage]');
    if (!hs || hs.classList.contains('is-ready') || hs.classList.contains('is-fallback')) return;
    $$('[data-hero-stage], [data-product-stage]').forEach((st) => {
      st.classList.add('is-fallback');
      $$('[data-fallback]', st).forEach((el) => { el.hidden = false; });
      const c = $('canvas', st);
      if (c) c.hidden = true;
    });
    root.classList.add('no-3d');
    update();
  }, 3000);

  /* ---------- Скрол ---------- */
  const hero = $('[data-hero]');
  let ticking = false, heroH = hero ? hero.offsetHeight : 1, lastHp = -1, lastY = window.scrollY;
  const measureHero = () => { if (hero) heroH = hero.offsetHeight || 1; };
  window.addEventListener('resize', measureHero);
  window.addEventListener('load', measureHero);
  function update() {
    ticking = false;
    const vh = window.innerHeight, y = window.scrollY;
    if (hero) {
      const hp = clamp(y / heroH, 0, 1).toFixed(3);
      if (hp !== lastHp) { lastHp = hp; hero.style.setProperty('--hp', hp); }   // не чіпаємо стиль, коли значення те саме
    }
    // Шапка <1024: ховається при скролі вниз, з'являється при скролі вгору; нагорі й при відкритому меню видима
    if (header && !wide.matches) {
      const dy = y - lastY;
      if (y <= 8 || document.body.classList.contains('menu-open')) header.classList.remove('is-hidden');
      else if (dy > 6) header.classList.add('is-hidden');
      else if (dy < -6) header.classList.remove('is-hidden');
      if (Math.abs(dy) > 6 || y <= 8) lastY = y;
    } else if (header) header.classList.remove('is-hidden');
    if (pin && prodPinned()) {
      const rect = pin.getBoundingClientRect();
      const total = pin.offsetHeight - vh;
      const prog = clamp(-rect.top / total, 0, 1);
      const value = prog * (cards.length - 1);
      setActive(Math.round(value));
      emit(value);
    }
    if (how && pinned() && howShift > 0) {
      const rect = how.getBoundingClientRect();
      const prog = clamp(-rect.top / (how.offsetHeight - vh), 0, 1);
      howTrack.style.transform = `translate3d(${(-prog * howShift).toFixed(1)}px,0,0)`;
      if (howBar) howBar.style.transform = `scaleX(${prog.toFixed(3)})`;
    }
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  update();

  /* ---------- Зміст договору: підсвітка розділу ---------- */
  const tocLinks = $$('[data-toc] a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const map = new Map(tocLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const a = map.get(e.target.id);
      if (a && e.isIntersecting) { tocLinks.forEach((l) => l.removeAttribute('aria-current')); a.setAttribute('aria-current', 'true'); }
    }), { rootMargin: '-20% 0px -70% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Копіювання реквізитів ---------- */
  const toast = $('[data-toast]');
  let toastTimer;
  const legacyCopy = (text) => {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { /* ігноруємо */ }
    ta.parentNode.removeChild(ta);
  };
  $$('[data-copy]').forEach((btn) => btn.addEventListener('click', () => {
    const text = btn.dataset.copy;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
    else legacyCopy(text);
    if (toast) {
      toast.textContent = `Скопійовано: ${btn.dataset.copyLabel || text}`;
      toast.classList.add('is-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('is-show'), 2400);
    }
  }));

  /* ---------- Зміст договору: на мобільному згорнутий ---------- */
  const tocDetails = $('[data-toc] details');
  if (tocDetails) {
    const sync = () => { tocDetails.open = wide.matches; };
    sync();
    wide.addEventListener('change', sync);
    $$('a', tocDetails).forEach((a) => a.addEventListener('click', () => { if (!wide.matches) tocDetails.open = false; }));
  }

  /* ---------- Форма зворотного зв'язку: відкриває поштовий клієнт ---------- */
  const form = $('[data-mailform]');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const subject = (d.get('subject') || '').toString().trim() || 'Повідомлення з сайту';
    const body = `${d.get('message') || ''}\n\nІм'я: ${d.get('name') || '—'}\nE-mail: ${d.get('email') || '—'}`;
    window.location.href = `mailto:domofonservic@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
})();
