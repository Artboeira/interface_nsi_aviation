/* ─────────────────────────────────────────────────────────────────
   screens.js — v2 layout (post site-visit, 2026-05-19).

   Templates (4 unique):
     • splash       — mocha cheio, JHSF + INÍCIO embedded na footer hairline
     • main-menu    — mocha cheio, JHSF + 9 logos em 2 fileiras hairline-separated
     • clubs-hub    — mocha cheio, JHSF CLUBS wordmark + 2 club logos
     • brand-home   — split 25/75 (rail mocha c/ logo + cream c/ ícones-categoria)
     • gallery      — split + header bar `| CATEGORIA` + caixa preta central c/ chevrons
     • submenu      — split + header bar + grid 2×2 (ou 2×2+1) de pílulas

   Cada renderer constrói a tela completa incluindo seu próprio chrome
   (header/hairlines/voltar) — não há mais header/footer globais.
   ─────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  const JHSF = (window.JHSF = window.JHSF || {});
  const { el, mountSVG, mountImage, mountBrandAsset, clamp, log } = JHSF.util;
  const SVGNS = 'http://www.w3.org/2000/svg';

  /* ── helpers ─────────────────────────────────────────────────── */

  function screenEl(name, children) {
    return el(`section.screen.screen--${name}`, { 'data-screen': name }, children);
  }

  // Box-style action button embedded in the footer hairline rule.
  // ground = 'mocha' → cream outline; ground = 'cream' → mocha outline.
  function actionBox(label, action, ground = 'mocha') {
    return el(
      `button.action-box.action-box--on-${ground}`,
      { 'data-action': action },
      label
    );
  }

  // Footer hairline rule that fills the bottom edge, with an optional
  // action box anchored to the right. Used in every screen.
  function footerRule(ground = 'mocha', actionLabel = 'VOLTAR', action = 'back') {
    return el(`footer.footer-rule.footer-rule--on-${ground}`, {}, [
      el('div.footer-rule__line'),
      actionLabel ? actionBox(actionLabel, action, ground) : null,
    ]);
  }

  // Header bar (`| CATEGORIA`) used by gallery / submenu screens at the
  // top of the cream panel — narrow mocha strip with a mono caps label.
  function categoryHeader(label) {
    return el('div.cat-header', {}, [
      el('span.cat-header__pipe', {}, '|'),
      el('span.cat-header__label', {}, String(label || '').toUpperCase()),
    ]);
  }

  // Inline chevron glyph wrapped in a circle (used by gallery prev/next).
  function chevronCircle(dir) {
    const wrap = el('div.chevron-circle');
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.5');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    // circle outline
    const circle = document.createElementNS(SVGNS, 'circle');
    circle.setAttribute('cx', '12'); circle.setAttribute('cy', '12'); circle.setAttribute('r', '10');
    svg.appendChild(circle);
    // chevron path
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('d', dir === 'left' ? 'M14 8 L10 12 L14 16' : 'M10 8 L14 12 L10 16');
    svg.appendChild(path);
    wrap.appendChild(svg);
    return wrap;
  }

  function findBrand(brandId) {
    const list = (JHSF.app.config && JHSF.app.config.brands) || [];
    for (const b of list) {
      if (b.id === brandId) return b;
      if (b.type === 'hub' && Array.isArray(b.subBrands)) {
        const sub = b.subBrands.find((s) => s.id === brandId);
        if (sub) return sub;
      }
    }
    return null;
  }

  function findCategory(brand, categoryId) {
    return brand && (brand.categories || []).find((c) => c.id === categoryId);
  }

  // Resolve a content node from params (gallery/submenu). For a plain
  // category the node is the category itself; for a sub-item it's
  // `category.items[subId]`.
  function resolveContent(params) {
    const brand = findBrand(params.brandId);
    const category = findCategory(brand, params.categoryId);
    if (!brand || !category) return null;
    if (params.subId != null) {
      const item = (category.items || []).find((i) => i.id === params.subId);
      if (!item) return null;
      return { brand, category, item, isSub: true };
    }
    return { brand, category, item: category, isSub: false };
  }

  function bailToHome(reason) {
    log('screens', reason, '→ main-menu');
    setTimeout(() => JHSF.router.home(), 360);
  }

  /* ════════════════════════════════════════════════════════════════
     splash
     ══════════════════════════════════════════════════════════════ */
  function renderSplash() {
    return screenEl('splash', [
      el('div.splash__wordmark', {}, [
        el('img.splash__wordmark-img', { src: 'assets/icons/JHSF.png', alt: 'JHSF', draggable: 'false' }),
      ]),
      el('footer.footer-rule.footer-rule--on-mocha.footer-rule--center', {}, [
        el('div.footer-rule__line'),
        actionBox('INÍCIO', 'start', 'mocha'),
      ]),
    ]);
  }

  /* ════════════════════════════════════════════════════════════════
     main-menu — 2 fileiras horizontais com 9 logos, separados por
                 hairlines verticais. Top "JHSF" + hairline horizontal.
     ══════════════════════════════════════════════════════════════ */
  function renderMainMenu() {
    const cfg = JHSF.app.config;
    const brands = cfg.brands || [];

    // The brand-logo "tile" is just the inline SVG of the brand wordmark,
    // tappable. The tap goes to brand-home or, for a hub (`clubs`), to
    // the clubs-hub screen.
    function logoTile(brand) {
      const available = brand.available !== false;
      const tile = el(
        `div.brand-logo${available ? ' is-available' : ' is-unavailable'}`,
        available
          ? { 'data-action': 'open-brand', 'data-brand': brand.id, role: 'button', tabindex: '0' }
          : { 'aria-disabled': 'true' },
        [
          el('div.brand-logo__mark', { 'data-logo-src': brand.logo || '' }),
        ]
      );
      return tile;
    }

    // Split 9 brands into two visual rows — design ships ~5/4.
    const rowSize = Math.ceil(brands.length / 2);
    const rowA = brands.slice(0, rowSize);
    const rowB = brands.slice(rowSize);

    function logoRow(items) {
      const out = [];
      items.forEach((b, i) => {
        if (i > 0) out.push(el('div.brand-row__sep'));
        out.push(logoTile(b));
      });
      return el('div.brand-row', {}, out);
    }

    const scr = screenEl('main', [
      el('header.menu-header.menu-header--mocha', {}, [
        el('div.menu-header__wordmark', {}, [
          el('img.menu-header__wordmark-img', { src: 'assets/icons/JHSF.png', alt: 'JHSF', draggable: 'false' }),
        ]),
        el('div.menu-header__rule'),
      ]),
      el('div.brand-grid', {}, [
        logoRow(rowA),
        rowB.length ? logoRow(rowB) : null,
      ]),
      footerRule('mocha', 'VOLTAR', 'back'),
    ]);

    queueMicrotask(() => {
      scr.querySelectorAll('[data-logo-src]').forEach((m) => {
        const src = m.getAttribute('data-logo-src');
        if (src) mountBrandAsset(m, src);
      });
    });

    return scr;
  }

  /* ════════════════════════════════════════════════════════════════
     clubs-hub — JHSF CLUBS wordmark + 2 club logos lado a lado
     ══════════════════════════════════════════════════════════════ */
  function renderClubsHub(params) {
    const hub = findBrand(params.brandId);
    if (!hub || hub.type !== 'hub') {
      bailToHome(`bad clubs-hub params ${JSON.stringify(params)}`);
      return screenEl('clubs', []);
    }

    const subs = (hub.subBrands || []).filter((s) => s.available !== false);

    const logos = [];
    subs.forEach((sub, i) => {
      if (i > 0) logos.push(el('div.club-hub__sep'));
      logos.push(
        el(
          'div.club-hub__logo',
          { 'data-action': 'open-brand', 'data-brand': sub.id, role: 'button', tabindex: '0' },
          [el('div.club-hub__mark', { 'data-logo-src': sub.logo || '' })]
        )
      );
    });

    const scr = screenEl('clubs-hub', [
      el('header.clubs-hub__top', {}, [
        el('div.clubs-hub__wordmark', { 'data-logo-src': hub.logo || '' }),
        el('div.clubs-hub__rule'),
      ]),
      el('div.club-hub__body', {}, logos),
      footerRule('mocha', 'VOLTAR', 'back'),
    ]);

    queueMicrotask(() => {
      scr.querySelectorAll('[data-logo-src]').forEach((m) => {
        const src = m.getAttribute('data-logo-src');
        if (src) mountBrandAsset(m, src);
      });
    });

    return scr;
  }

  /* ════════════════════════════════════════════════════════════════
     brand-home — split 25/75
       rail mocha:   logo da marca centralizado
       painel cream: fileira de ícones-categoria (square outline + label)
     ══════════════════════════════════════════════════════════════ */
  function renderBrandHome(params) {
    const brand = findBrand(params.brandId);
    if (!brand) { bailToHome(`unknown brand "${params.brandId}"`); return screenEl('brand', []); }

    // A hub brand belongs on `clubs-hub`; `open-brand` already routes there,
    // but if something lands here directly, redirect.
    if (brand.type === 'hub') {
      setTimeout(() => JHSF.router.replace('clubs-hub', { brandId: brand.id }), 360);
      return screenEl('brand', []);
    }

    const cats = brand.categories || [];

    function catTile(cat) {
      return el(
        'button.cat-tile',
        { 'data-action': 'open-category', 'data-brand': brand.id, 'data-category': cat.id },
        [
          el('div.cat-tile__icon', { 'data-icon': cat.icon || 'camera' }),
          el('div.cat-tile__label', {}, cat.label.toUpperCase()),
        ]
      );
    }

    const tiles = cats.length
      ? cats.map(catTile)
      : [el('div.brand-home__empty', {}, 'Conteúdo em breve')];

    const scr = screenEl('brand-home', [
      el('aside.split-rail', {}, [
        el('div.split-rail__logo', { 'data-logo-src': brand.logo || '' }),
      ]),
      el('div.split-main', {}, [
        el('div.brand-home__cats', {}, tiles),
        footerRule('cream', 'VOLTAR', 'back'),
      ]),
    ]);

    queueMicrotask(() => {
      const logo = scr.querySelector('.split-rail__logo[data-logo-src]');
      if (logo) mountBrandAsset(logo, logo.getAttribute('data-logo-src'));
      scr.querySelectorAll('.cat-tile__icon[data-icon]').forEach((m) => {
        const ic = m.getAttribute('data-icon');
        if (ic) mountImage(m, `assets/icons/${ic}.png`, ic);
      });
    });

    return scr;
  }

  /* ════════════════════════════════════════════════════════════════
     submenu — split 25/75 + header bar + grid de pílulas
     ══════════════════════════════════════════════════════════════ */
  function renderSubmenu(params) {
    const brand = findBrand(params.brandId);
    const category = findCategory(brand, params.categoryId);
    if (!brand || !category || category.type !== 'submenu') {
      bailToHome(`bad submenu params ${JSON.stringify(params)}`);
      return screenEl('submenu', []);
    }

    const items = Array.isArray(category.items) ? category.items : [];
    const pills = items.map((it) =>
      el('button.pill-tile',
        { 'data-action': 'open-subitem', 'data-brand': brand.id, 'data-category': category.id, 'data-sub': it.id },
        it.label.toUpperCase()
      )
    );

    // 5 items → 2×2 with 1 centered below; otherwise 2-col grid.
    const gridCls = items.length === 5 ? 'pill-grid pill-grid--five' : 'pill-grid';

    const scr = screenEl('submenu', [
      el('aside.split-rail', {}, [
        el('div.split-rail__logo', { 'data-logo-src': brand.logo || '' }),
      ]),
      el('div.split-main', {}, [
        categoryHeader(category.label),
        el(`div.${gridCls}`, {}, pills.length ? pills : [el('div.split-empty', {}, 'Conteúdo em breve')]),
        footerRule('cream', 'VOLTAR', 'back'),
      ]),
    ]);

    queueMicrotask(() => {
      const logo = scr.querySelector('.split-rail__logo[data-logo-src]');
      if (logo) mountBrandAsset(logo, logo.getAttribute('data-logo-src'));
    });

    return scr;
  }

  /* ════════════════════════════════════════════════════════════════
     gallery — split 25/75 + header bar + caixa preta central + chevrons
     ══════════════════════════════════════════════════════════════ */
  function renderGallery(params) {
    const r = resolveContent(params);
    if (!r || (r.item.type !== 'gallery' && r.item.type !== 'video')) {
      bailToHome(`bad gallery params ${JSON.stringify(params)}`);
      return screenEl('gallery', []);
    }
    const { brand, category, item, isSub } = r;
    const headerLabel = isSub ? item.label : category.label;

    const assets = Array.isArray(item.assets) ? item.assets : (item.src ? [item.src] : []);
    let idx = clamp(Number(params.index) || 0, 0, Math.max(0, assets.length - 1));

    const stage = el('div.media-frame__stage');
    const counter = el('div.media-counter');
    const pad2 = (n) => String(n).padStart(2, '0');
    const SLOT_FADE_MS = 200;

    function placeholder(label, mark) {
      return el('div.media-placeholder', {}, [
        el('div.media-placeholder__mark', {}, mark),
        el('div.media-placeholder__label', {}, label),
      ]);
    }

    function buildSlot(i) {
      const slot = el('div.media-frame__slot');
      if (!assets.length) { slot.appendChild(placeholder('Sem mídia', '—')); return slot; }
      const img = el('img.media-frame__img', { src: assets[i], alt: '', draggable: 'false' });
      img.addEventListener('error', () => {
        slot.innerHTML = '';
        slot.appendChild(placeholder('Imagem indisponível', pad2(i + 1)));
      });
      slot.appendChild(img);
      return slot;
    }

    function show(i) {
      idx = assets.length ? ((i % assets.length) + assets.length) % assets.length : 0;
      const slot = buildSlot(idx);
      const outgoing = Array.from(stage.querySelectorAll('.media-frame__slot:not(.is-leaving)'));
      stage.appendChild(slot);
      slot.offsetHeight;
      slot.classList.add('is-active');
      outgoing.forEach((o) => o.classList.add('is-leaving'));
      setTimeout(() => outgoing.forEach((o) => { if (o.parentNode) o.remove(); }), SLOT_FADE_MS + 40);
      counter.textContent = assets.length ? `${pad2(idx + 1)} / ${pad2(assets.length)}` : '00 / 00';
    }

    const prev = el('button.media-nav.media-nav--prev',
      { 'aria-label': 'Anterior', onClick: () => show(idx - 1) }, chevronCircle('left'));
    const next = el('button.media-nav.media-nav--next',
      { 'aria-label': 'Próximo', onClick: () => show(idx + 1) }, chevronCircle('right'));
    if (assets.length <= 1) { prev.classList.add('is-hidden'); next.classList.add('is-hidden'); }

    const scr = screenEl('gallery', [
      el('aside.split-rail', {}, [
        el('div.split-rail__logo', { 'data-logo-src': brand.logo || '' }),
      ]),
      el('div.split-main', {}, [
        categoryHeader(headerLabel),
        el('div.media-viewport', {}, [
          prev,
          el('div.media-frame', {}, [stage]),
          next,
        ]),
        el('div.media-bottom', {}, [counter]),
        footerRule('cream', 'VOLTAR', 'back'),
      ]),
    ]);

    queueMicrotask(() => {
      const logo = scr.querySelector('.split-rail__logo[data-logo-src]');
      if (logo) mountBrandAsset(logo, logo.getAttribute('data-logo-src'));
      show(idx);
    });

    // Exposed for keyboard (← / →) navigation during dev.
    scr._galleryStep = (delta) => show(idx + delta);

    return scr;
  }

  /* ── registry ────────────────────────────────────────────────── */
  const REGISTRY = {
    'splash':     { render: renderSplash    },
    'main-menu':  { render: renderMainMenu  },
    'clubs-hub':  { render: renderClubsHub  },
    'brand-home': { render: renderBrandHome },
    'submenu':    { render: renderSubmenu   },
    'gallery':    { render: renderGallery   },
  };

  function build(name, params = {}) {
    const entry = REGISTRY[name];
    if (!entry) throw new Error(`[screens] no renderer for "${name}"`);
    return entry.render(params);
  }

  function meta(name) { return REGISTRY[name] || null; }

  JHSF.screens = { build, meta };
})();
