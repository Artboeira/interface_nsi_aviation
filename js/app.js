/* ─────────────────────────────────────────────────────────────────
   app.js — bootstrap + global state.

   • loads config.json
   • fits the fixed 1920×1080 stage to the viewport (kiosk = exact 1:1;
     dev machines get a letterboxed downscale)
   • starts the router on the splash screen
   • wires the single delegated tap handler (data-action="…")
   • runs the idle timeout → back to splash
   ─────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  const JHSF = (window.JHSF = window.JHSF || {});
  const { fetchJSON, debounce, clamp, log } = JHSF.util;

  const STAGE_W = 1920;
  const STAGE_H = 1080;

  const state = {
    config: null,
    idleMs: 120000,
  };

  // expose live config under JHSF.app.config (screens/router read it)
  JHSF.app = {
    get config() { return state.config; },
    get idleMs() { return state.idleMs; },
  };

  /* ── stage scaling ──────────────────────────────────────────────── */
  function fitStage() {
    const s = clamp(Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H), 0.1, 1);
    document.documentElement.style.setProperty('--stage-scale', String(s));
  }

  /* ── config lookups ─────────────────────────────────────────────── */
  function findBrand(brandId) {
    const list = (state.config && state.config.brands) || [];
    for (const b of list) {
      if (b.id === brandId) return b;
      if (b.type === 'hub' && Array.isArray(b.subBrands)) {
        const sub = b.subBrands.find((s) => s.id === brandId);
        if (sub) return sub;
      }
    }
    return null;
  }

  // Navigate only if the target screen actually has a renderer registered —
  // a config that references an unimplemented screen type no-ops instead of throwing.
  function goScreen(screen, params) {
    if (!JHSF.screens.meta(screen)) { log('app', `screen "${screen}" not implemented yet — ignoring`); return; }
    JHSF.router.navigate(screen, params);
  }

  function openBrand(brandId) {
    const brand = findBrand(brandId);
    if (!brand) { log('app', `unknown brand ${brandId}`); return; }
    if (brand.type === 'hub') goScreen('clubs-hub', { brandId });
    else JHSF.router.navigate('brand-home', { brandId });
  }

  function openCategory(brandId, categoryId) {
    const brand = findBrand(brandId);
    const cat = brand && (brand.categories || []).find((c) => c.id === categoryId);
    if (!cat) { log('app', `unknown category ${brandId}/${categoryId}`); return; }
    switch (cat.type) {
      case 'gallery': goScreen('gallery', { brandId, categoryId, index: 0 }); break;
      case 'submenu': goScreen('submenu', { brandId, categoryId }); break;
      default:        log('app', `category "${categoryId}" has unhandled type "${cat.type}"`);
    }
  }

  function openSubitem(brandId, categoryId, subId) {
    const brand = findBrand(brandId);
    const cat = brand && (brand.categories || []).find((c) => c.id === categoryId);
    const item = cat && (cat.items || []).find((i) => i.id === subId);
    if (!item) { log('app', `unknown sub-item ${brandId}/${categoryId}/${subId}`); return; }
    switch (item.type || 'gallery') {
      case 'gallery': goScreen('gallery', { brandId, categoryId, subId, index: 0 }); break;
      default:        log('app', `sub-item "${subId}" has unhandled type "${item.type}"`);
    }
  }

  /* ── delegated tap handling ─────────────────────────────────────── */
  function onTap(ev) {
    const target = ev.target.closest('[data-action]');
    if (!target) return;
    const action = target.getAttribute('data-action');
    switch (action) {
      case 'start':
        JHSF.router.navigate('main-menu');
        break;
      case 'open-brand': {
        const brandId = target.getAttribute('data-brand');
        if (brandId) openBrand(brandId);
        break;
      }
      case 'open-category': {
        const brandId = target.getAttribute('data-brand');
        const categoryId = target.getAttribute('data-category');
        if (brandId && categoryId) openCategory(brandId, categoryId);
        break;
      }
      case 'open-subitem': {
        const brandId = target.getAttribute('data-brand');
        const categoryId = target.getAttribute('data-category');
        const subId = target.getAttribute('data-sub');
        if (brandId && categoryId && subId) openSubitem(brandId, categoryId, subId);
        break;
      }
      case 'back':
        JHSF.router.back();
        break;
      default:
        log('app', 'unhandled action:', action);
    }
  }

  // keyboard parity for desktop dev — never reaches the kiosk (no keyboard
  // attached). Esc/Backspace = back; ←/→ = step a gallery prev/next.
  function onKey(ev) {
    if (ev.key === 'Escape' || ev.key === 'Backspace') {
      ev.preventDefault();
      JHSF.router.back();
      return;
    }
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      const cur = JHSF.router.current();
      if (!cur || cur.screen !== 'gallery') return;
      const scr = document.querySelector('.screen--gallery.is-active');
      if (scr && typeof scr._galleryStep === 'function') {
        ev.preventDefault();
        scr._galleryStep(ev.key === 'ArrowLeft' ? -1 : 1);
      }
    }
  }

  /* ── idle timeout ───────────────────────────────────────────────── */
  let idleTimer = null;
  function armIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      const cur = JHSF.router.current();
      if (cur && cur.screen !== 'splash') {
        log('app', `idle ${state.idleMs}ms → splash`);
        JHSF.router.reset();
      } else {
        armIdle(); // already on splash; keep watching
      }
    }, state.idleMs);
  }
  function bumpIdle() { armIdle(); }

  /* ── boot ───────────────────────────────────────────────────────── */
  async function boot() {
    fitStage();
    window.addEventListener('resize', debounce(fitStage, 120));

    try {
      state.config = await fetchJSON('config.json');
    } catch (e) {
      console.error('[app] could not load config.json — aborting', e);
      document.getElementById('screen-root').innerHTML =
        '<section class="screen is-active" style="align-items:center;justify-content:center;color:var(--jhsf-on-mocha);font-family:var(--jhsf-font-label)">CONFIG.JSON NÃO ENCONTRADO</section>';
      return;
    }

    if (typeof state.config.idleTimeoutMs === 'number') state.idleMs = state.config.idleTimeoutMs;

    const qs = new URLSearchParams(location.search);

    // Kiosk mode → hides the cursor (CSS) so a stray pointer doesn't linger
    // on the totem. Triggered by `?kiosk=1` (set by the launcher scripts) or
    // by `"kiosk": true` in config.json.
    if (qs.has('kiosk') || state.config.kiosk === true) {
      document.body.setAttribute('data-kiosk', '');
      log('app', 'kiosk mode active');
    }

    // global wiring
    document.addEventListener('click', onTap);
    document.addEventListener('keydown', onKey);
    ['pointerdown', 'touchstart', 'mousedown', 'wheel'].forEach((evt) =>
      document.addEventListener(evt, bumpIdle, { passive: true })
    );

    log('app', `config loaded — ${state.config.brands ? state.config.brands.length : 0} brands, idle ${state.idleMs}ms`);

    await JHSF.router.start('splash');
    armIdle();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
