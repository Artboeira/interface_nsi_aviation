/* ─────────────────────────────────────────────────────────────────
   utils.js — shared helpers + the global JHSF namespace.
   Loaded first; every other file augments `window.JHSF`.
   ─────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  const JHSF = (window.JHSF = window.JHSF || {});

  /* DOM ----------------------------------------------------------- */
  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /**
   * Tiny hyperscript helper.
   *   el('div.brand-tile', { 'data-id': 'estates' }, [ el('span', {}, 'Estates') ])
   * `tag` accepts `tagname.class.class` shorthand.
   */
  function el(tag, attrs = {}, children = []) {
    const parts = String(tag).split('.');
    const node = document.createElement(parts[0] || 'div');
    if (parts.length > 1) node.className = parts.slice(1).join(' ');
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = [node.className, v].filter(Boolean).join(' ');
      else if (k === 'html') node.innerHTML = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
      else node.setAttribute(k, v);
    }
    const kids = Array.isArray(children) ? children : [children];
    for (const c of kids) {
      if (c == null || c === false) continue;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return node;
  }

  /* Async --------------------------------------------------------- */
  async function fetchJSON(url) {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`fetch ${url} → ${res.status}`);
    return res.json();
  }

  // SVG fetch + cache, so the data-driven `logo` / `icon` paths can be
  // inlined (inline markup lets `currentColor` tint the glyph).
  const _svgCache = new Map();
  async function fetchSVG(url) {
    if (_svgCache.has(url)) return _svgCache.get(url);
    const p = fetch(url, { cache: 'force-cache' })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`svg ${url} → ${r.status}`))))
      .catch((e) => { console.warn('[utils] svg load failed', url, e); return ''; });
    _svgCache.set(url, p);
    return p;
  }

  /** Inject an inline SVG (from `fetchSVG`) into `mount`. No-ops on failure. */
  async function mountSVG(mount, url) {
    if (!mount || !url) return;
    const markup = await fetchSVG(url);
    if (markup) mount.innerHTML = markup;
  }

  /** Inject a raster image (PNG/JPG) as an <img> inside `mount`. */
  function mountImage(mount, url, alt = '') {
    if (!mount || !url) return;
    const img = document.createElement('img');
    img.src = url;
    img.alt = alt;
    img.draggable = false;
    mount.innerHTML = '';
    mount.appendChild(img);
  }

  /** Mount a brand asset — auto-detects SVG vs raster by extension. */
  function mountBrandAsset(mount, url, alt = '') {
    if (!mount || !url) return;
    const isSvg = /\.svg($|\?)/i.test(url);
    if (isSvg) return mountSVG(mount, url);
    return mountImage(mount, url, alt);
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /** Coalesce rapid calls (used for resize / idle bookkeeping). */
  function debounce(fn, ms) {
    let t;
    return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
  }

  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

  function log(tag, ...rest) { console.log(`%c[${tag}]`, 'color:#8A7547', ...rest); }

  JHSF.util = { $, $$, el, fetchJSON, fetchSVG, mountSVG, mountImage, mountBrandAsset, sleep, debounce, clamp, log };
})();
