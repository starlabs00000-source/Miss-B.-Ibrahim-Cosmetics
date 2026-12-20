/*
 * Shared site script: loads brand + catalogue, renders header/footer,
 * runs the basket drawer and the zero-API WhatsApp checkout.
 * No secrets live here. Bank details are fetched from /api/bank-details
 * only when the customer reaches the payment step.
 */
(function () {
  'use strict';

  var CART_KEY = 'shop_cart_v1';
  var CUSTOMER_KEY = 'shop_customer_v1';
  var ORDER_KEY = 'shop_order_v1';
  var MAX_QTY = 20;

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
  function money(pence) { return gbp.format(pence / 100); }
  function toPence(price) { return typeof price === 'number' && isFinite(price) && price > 0 ? Math.round(price * 100) : null; }
  function isPlaceholder(v) { return typeof v !== 'string' || v.trim() === '' || v.indexOf('[EDIT]') === 0; }
  function clean(v) { return isPlaceholder(v) ? '' : v.trim(); }
  function readJSON(store, key, fallback) {
    try { var v = JSON.parse(store.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function writeJSON(store, key, v) { try { store.setItem(key, JSON.stringify(v)); } catch (e) { /* storage full / private mode */ } }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function digitsOnly(s) { return String(s || '').replace(/\D/g, ''); }

  var ICONS = {
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 5 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.3-1.6Z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    tick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>'
  };

  // ---------- data ----------
  var state = { site: null, products: [], bySlug: {} };

  // Data comes from data/site.js and data/products.js (plain scripts), so the
  // site also works when index.html is opened straight from disk.
  var ready = new Promise(function (resolve, reject) {
    var go = function () {
      if (!window.SHOP_SITE || !window.SHOP_PRODUCTS) return reject(new Error('data/site.js or data/products.js did not load (check for a typo in that file).'));
      resolve([window.SHOP_SITE, window.SHOP_PRODUCTS]);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }).then(function (res) {
    state.site = res[0];
    state.products = (res[1].products || []).map(function (p) {
      p.pence = toPence(p.price);
      p.buyable = p.pence !== null && p.inStock !== false;
      return p;
    });
    state.products.forEach(function (p) { state.bySlug[p.slug] = p; });
    renderChrome();
    return state;
  });

  // ---------- cart ----------
  function getCart() {
    var raw = readJSON(localStorage, CART_KEY, {});
    var cart = {};
    Object.keys(raw).forEach(function (slug) {
      var q = parseInt(raw[slug], 10);
      if (q > 0) cart[slug] = Math.min(q, MAX_QTY);
    });
    return cart;
  }
  function setCart(cart) { writeJSON(localStorage, CART_KEY, cart); updateCartCount(); }
  function cartLines() {
    var cart = getCart();
    return Object.keys(cart).map(function (slug) {
      var p = state.bySlug[slug];
      if (!p || !p.buyable) return null;
      return { product: p, qty: cart[slug], total: p.pence * cart[slug] };
    }).filter(Boolean);
  }
  function cartTotal(lines) { return (lines || cartLines()).reduce(function (s, l) { return s + l.total; }, 0); }
  function cartSignature(lines) { return (lines || cartLines()).map(function (l) { return l.product.slug + ':' + l.qty + ':' + l.product.pence; }).join('|'); }

  function addToCart(slug, qty) {
    var p = state.bySlug[slug];
    if (!p || !p.buyable) return;
    var cart = getCart();
    cart[slug] = Math.min((cart[slug] || 0) + (qty || 1), MAX_QTY);
    setCart(cart);
    toast('Added to basket: ' + p.name);
  }
  function setQty(slug, qty) {
    var cart = getCart();
    if (qty <= 0) delete cart[slug]; else cart[slug] = Math.min(qty, MAX_QTY);
    setCart(cart);
  }
  function updateCartCount() {
    var n = cartLines().reduce(function (s, l) { return s + l.qty; }, 0);
    $all('[data-cart-count]').forEach(function (el) { el.textContent = n; el.hidden = n === 0; });
  }

  // ---------- chrome (header / footer) ----------
  function brandMarkHTML(site) {
    if (site.logoImage) return '<span class="brand-mark"><img src="' + esc(site.logoImage) + '" alt=""></span>';
    var t = clean(site.logoText) || brandName(site).split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
    return '<span class="brand-mark" aria-hidden="true">' + esc(t) + '</span>';
  }
  function brandName(site) { return clean(site.brandName) || 'Our Shop'; }
  function waNumber(site) { return digitsOnly(site.whatsappNumber); }
  function waLink(site, text) { var n = waNumber(site); return n ? 'https://wa.me/' + n + (text ? '?text=' + encodeURIComponent(text) : '') : ''; }

  function renderChrome() {
    var site = state.site;
    document.title = document.title.replace('{brand}', brandName(site));

    $all('[data-brand]').forEach(function (el) {
      el.innerHTML = brandMarkHTML(site) + '<span class="brand-name">' + esc(brandName(site)) + '</span>';
    });
    var tiktok = clean(site.tiktokUrl);
    $all('[data-tiktok]').forEach(function (el) {
      if (tiktok) { el.href = tiktok; el.hidden = false; } else { el.hidden = true; }
    });

    var page = document.body.getAttribute('data-page');
    $all('.main-nav a').forEach(function (a) {
      if (a.getAttribute('data-nav') === page) a.setAttribute('aria-current', 'page');
    });

    var footer = $('#site-footer');
    if (footer) footer.innerHTML = footerHTML(site);

    updateCartCount();
  }

  function footerHTML(site) {
    var contact = [];
    var wa = waLink(site, 'Hello! I have a question about your products.');
    if (wa) contact.push('<li><a href="' + esc(wa) + '" target="_blank" rel="noopener">' + ICONS.whatsapp + '<span>WhatsApp</span></a></li>');
    if (clean(site.tiktokUrl)) contact.push('<li><a href="' + esc(site.tiktokUrl) + '" target="_blank" rel="noopener">' + ICONS.tiktok + '<span>TikTok</span></a></li>');
    if (clean(site.contactEmail)) contact.push('<li><a href="mailto:' + esc(site.contactEmail) + '">' + ICONS.mail + '<span>Email</span></a></li>');
    if (clean(site.location)) contact.push('<li><span style="display:inline-flex;gap:10px;align-items:center">' + ICONS.pin + '<span>' + esc(site.location) + '</span></span></li>');

    return '' +
      '<div class="container">' +
      '  <div class="footer-grid">' +
      '    <div class="footer-brand">' +
      '      <a class="brand" href="index.html" style="color:#fff">' + brandMarkHTML(site) + '<span class="brand-name">' + esc(brandName(site)) + '</span></a>' +
      '      <p>' + esc(clean(site.tagline)) + '</p>' +
      (clean(site.shippingNote) ? '      <p style="font-size:14px">' + esc(site.shippingNote) + '</p>' : '') +
      '    </div>' +
      '    <div><h3>Quick links</h3><ul class="footer-list">' +
      '      <li><a href="index.html">Home</a></li><li><a href="store.html">Store</a></li><li><a href="about.html">About</a></li>' +
      '      <li><button type="button" class="link-btn" style="color:#fff" data-open-cart>Your basket</button></li>' +
      '    </ul></div>' +
      '    <div><h3>Contact</h3><ul class="footer-list">' + contact.join('') + '</ul></div>' +
      '  </div>' +
      '  <div class="footer-bottom"><span>&copy; ' + new Date().getFullYear() + ' ' + esc(brandName(site)) + '</span><span>Payment by UK bank transfer &middot; Orders confirmed on WhatsApp</span></div>' +
      '</div>';
  }

  // ---------- toast ----------
  var toastTimer;
  function toast(msg) {
    var el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2200);
  }

  // ---------- clipboard ----------
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }
  function flashCopied(btn, label) {
    var orig = btn.getAttribute('data-label') || btn.textContent;
    btn.setAttribute('data-label', orig);
    btn.textContent = label || 'Copied';
    btn.classList.add('is-copied');
    setTimeout(function () { btn.textContent = orig; btn.classList.remove('is-copied'); }, 1800);
  }

  // ---------- order code ----------
  function newOrderCode() {
    var alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
    var out = '';
    var buf = new Uint32Array(4);
    (window.crypto || window.msCrypto).getRandomValues(buf);
    for (var i = 0; i < 4; i++) out += alphabet[buf[i] % alphabet.length];
    var prefix = (clean(state.site.orderCodePrefix) || 'ORD').toUpperCase();
    return prefix + '-' + out;
  }
  function currentOrder(lines) {
    var sig = cartSignature(lines);
    var o = readJSON(sessionStorage, ORDER_KEY, null);
    if (!o || o.sig !== sig) {
      o = { code: newOrderCode(), sig: sig, createdAt: new Date().toISOString(), transferRef: '' };
      writeJSON(sessionStorage, ORDER_KEY, o);
    }
    return o;
  }
  function saveOrder(o) { writeJSON(sessionStorage, ORDER_KEY, o); }

  // ---------- drawer & checkout ----------
  var STEPS = ['cart', 'details', 'pay', 'send'];
  var STEP_LABELS = { cart: 'Basket', details: 'Details', pay: 'Pay', send: 'Send' };
  var checkout = { step: 'cart', bank: null, bankError: null, bankLoading: false, lastFocus: null };

  function buildDrawer() {
    if ($('#drawer')) return;
    var overlay = document.createElement('div');
    overlay.className = 'overlay'; overlay.id = 'overlay'; overlay.hidden = true;
    overlay.addEventListener('click', closeDrawer);

    var d = document.createElement('aside');
    d.className = 'drawer'; d.id = 'drawer'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'drawer-title');
    d.innerHTML =
      '<div class="drawer-head">' +
      '  <button type="button" class="icon-btn" data-back aria-label="Back" hidden>' + ICONS.back + '</button>' +
      '  <h2 id="drawer-title">Your basket</h2>' +
      '  <button type="button" class="icon-btn" data-close aria-label="Close">' + ICONS.close + '</button>' +
      '</div>' +
      '<ol class="steps" aria-label="Checkout steps"></ol>' +
      '<div class="drawer-body" tabindex="-1"></div>' +
      '<div class="drawer-foot"></div>';
    document.body.appendChild(overlay);
    document.body.appendChild(d);

    d.querySelector('[data-close]').addEventListener('click', closeDrawer);
    d.querySelector('[data-back]').addEventListener('click', function () {
      var i = STEPS.indexOf(checkout.step);
      if (i > 0) goTo(STEPS[i - 1]);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !d.hidden) closeDrawer();
      if (e.key === 'Tab' && !d.hidden) trapFocus(e, d);
    });
  }

  function trapFocus(e, root) {
    var f = $all('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', root).filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function openDrawer(step) {
    buildDrawer();
    checkout.lastFocus = document.activeElement;
    var d = $('#drawer'), o = $('#overlay');
    d.hidden = false; o.hidden = false;
    requestAnimationFrame(function () { d.classList.add('is-open'); o.classList.add('is-open'); });
    document.body.classList.add('no-scroll');
    goTo(step || 'cart');
  }
  function closeDrawer() {
    var d = $('#drawer'), o = $('#overlay');
    if (!d) return;
    d.classList.remove('is-open'); o.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    setTimeout(function () { d.hidden = true; o.hidden = true; }, 250);
    if (checkout.lastFocus && checkout.lastFocus.focus) checkout.lastFocus.focus();
  }

  function goTo(step) {
    var lines = cartLines();
    if (step !== 'cart' && !lines.length) step = 'cart';
    if ((step === 'pay' || step === 'send') && !validCustomer(getCustomer())) step = 'details';
    if (step === 'send' && !(currentOrder(lines).transferRef || '').trim()) step = 'pay';
    checkout.step = step;
    renderDrawer();
    var body = $('#drawer .drawer-body');
    body.scrollTop = 0;
    body.focus({ preventScroll: true });
  }

  function renderSteps() {
    var idx = STEPS.indexOf(checkout.step);
    $('#drawer .steps').innerHTML = STEPS.map(function (s, i) {
      var cls = i < idx ? 'is-done' : i === idx ? 'is-active' : '';
      return '<li class="' + cls + '"' + (i === idx ? ' aria-current="step"' : '') + '>' + (i + 1) + '. ' + STEP_LABELS[s] + '</li>';
    }).join('');
  }

  function renderDrawer() {
    var d = $('#drawer');
    var title = { cart: 'Your basket', details: 'Your details', pay: 'Pay by bank transfer', send: 'Send your order' }[checkout.step];
    $('#drawer-title').textContent = title;
    d.querySelector('[data-back]').hidden = checkout.step === 'cart';
    renderSteps();
    ({ cart: renderCart, details: renderDetails, pay: renderPay, send: renderSend })[checkout.step]();
  }

  // Step 1: basket
  function renderCart() {
    var body = $('#drawer .drawer-body'), foot = $('#drawer .drawer-foot');
    var lines = cartLines();
    if (!lines.length) {
      body.innerHTML = '<div class="empty-cart">' + ICONS.bag + '<p><strong>Your basket is empty.</strong></p><p>Browse the store and tap “Add to basket”.</p></div>';
      foot.innerHTML = '<a class="btn btn-primary btn-block" href="store.html">Go to the store</a>';
      return;
    }
    body.innerHTML = '<ul class="line-items">' + lines.map(function (l) {
      var p = l.product;
      return '<li class="line-item">' +
        '<img src="' + esc(p.image) + '" alt="" loading="lazy" width="64" height="64">' +
        '<div><div class="li-name">' + esc(p.name) + '</div>' +
        '<div class="li-meta">' + money(p.pence) + (p.size ? ' &middot; ' + esc(p.size) : '') + '</div>' +
        '<div class="qty" role="group" aria-label="Quantity for ' + esc(p.name) + '">' +
        '<button type="button" data-dec="' + esc(p.slug) + '" aria-label="One less">&minus;</button>' +
        '<span aria-live="polite">' + l.qty + '</span>' +
        '<button type="button" data-inc="' + esc(p.slug) + '" aria-label="One more"' + (l.qty >= MAX_QTY ? ' disabled' : '') + '>+</button></div>' +
        '<button type="button" class="remove-btn" data-remove="' + esc(p.slug) + '">Remove</button></div>' +
        '<div class="li-total">' + money(l.total) + '</div></li>';
    }).join('') + '</ul>';
    foot.innerHTML =
      '<div class="totals"><span>Total (GBP)</span><strong>' + money(cartTotal(lines)) + '</strong></div>' +
      '<p class="note">Delivery is agreed with you on WhatsApp after you order.</p>' +
      '<button type="button" class="btn btn-primary btn-lg btn-block" data-next>Checkout</button>';

    body.onclick = function (e) {
      var t = e.target.closest('button'); if (!t) return;
      var cart = getCart();
      if (t.dataset.inc) setQty(t.dataset.inc, (cart[t.dataset.inc] || 0) + 1);
      else if (t.dataset.dec) setQty(t.dataset.dec, (cart[t.dataset.dec] || 0) - 1);
      else if (t.dataset.remove) setQty(t.dataset.remove, 0);
      else return;
      renderCart();
    };
    foot.querySelector('[data-next]').onclick = function () { goTo('details'); };
  }

  // Step 2: details
  var COUNTRIES = ['United Kingdom', 'Ireland', 'Ghana', 'Other'];
  function getCustomer() {
    return readJSON(sessionStorage, CUSTOMER_KEY, { name: '', phone: '', email: '', line1: '', line2: '', city: '', postcode: '', country: 'United Kingdom', countryOther: '' });
  }
  function customerCountry(c) { return c.country === 'Other' ? (c.countryOther || '').trim() : c.country; }
  function fieldErrors(c) {
    var e = {};
    if ((c.name || '').trim().length < 2) e.name = 'Please enter your full name.';
    var ph = digitsOnly(c.phone);
    if (ph.length < 7 || ph.length > 15) e.phone = 'Please enter a phone or WhatsApp number we can reach.';
    if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email.trim())) e.email = 'This email address does not look right.';
    if ((c.line1 || '').trim().length < 3) e.line1 = 'Please enter your street address.';
    if ((c.city || '').trim().length < 2) e.city = 'Please enter your town or city.';
    if ((c.postcode || '').trim().length < 2) e.postcode = 'Please enter your postcode.';
    if (!customerCountry(c)) e.country = 'Please enter your country.';
    return e;
  }
  function validCustomer(c) { return Object.keys(fieldErrors(c)).length === 0; }

  function field(id, label, value, opts) {
    opts = opts || {};
    return '<div class="field" data-field="' + id + '">' +
      '<label for="f-' + id + '">' + esc(label) + (opts.optional ? ' <span class="opt">(optional)</span>' : '') + '</label>' +
      '<input id="f-' + id + '" name="' + id + '" type="' + (opts.type || 'text') + '" value="' + esc(value) + '"' +
      (opts.autocomplete ? ' autocomplete="' + opts.autocomplete + '"' : '') +
      (opts.inputmode ? ' inputmode="' + opts.inputmode + '"' : '') +
      (opts.optional ? '' : ' required') + ' aria-describedby="e-' + id + (opts.hint ? ' h-' + id : '') + '">' +
      (opts.hint ? '<span class="hint" id="h-' + id + '">' + esc(opts.hint) + '</span>' : '') +
      '<span class="error" id="e-' + id + '"></span></div>';
  }

  function renderDetails() {
    var body = $('#drawer .drawer-body'), foot = $('#drawer .drawer-foot');
    var c = getCustomer();
    body.innerHTML =
      '<form class="form" id="details-form" novalidate>' +
      field('name', 'Full name', c.name, { autocomplete: 'name' }) +
      field('phone', 'Phone / WhatsApp number', c.phone, { type: 'tel', autocomplete: 'tel', inputmode: 'tel', hint: 'We will confirm your order on this number.' }) +
      field('email', 'Email', c.email, { type: 'email', autocomplete: 'email', optional: true }) +
      field('line1', 'Address line 1', c.line1, { autocomplete: 'address-line1' }) +
      field('line2', 'Address line 2', c.line2, { autocomplete: 'address-line2', optional: true }) +
      '<div class="row-2">' + field('city', 'Town / City', c.city, { autocomplete: 'address-level2' }) + field('postcode', 'Postcode', c.postcode, { autocomplete: 'postal-code' }) + '</div>' +
      '<div class="field" data-field="country"><label for="f-country">Country</label>' +
      '<select id="f-country" name="country" autocomplete="country-name">' + COUNTRIES.map(function (k) { return '<option' + (k === c.country ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>' +
      '<input id="f-countryOther" name="countryOther" type="text" placeholder="Type your country" value="' + esc(c.countryOther) + '"' + (c.country === 'Other' ? '' : ' hidden') + ' aria-label="Country name">' +
      '<span class="error" id="e-country"></span></div>' +
      '</form>';
    foot.innerHTML =
      '<div class="totals"><span>Total (GBP)</span><strong>' + money(cartTotal()) + '</strong></div>' +
      '<button type="submit" form="details-form" class="btn btn-primary btn-lg btn-block">Continue to payment</button>';

    var form = $('#details-form');
    var sel = $('#f-country'), other = $('#f-countryOther');
    sel.onchange = function () { other.hidden = sel.value !== 'Other'; if (!other.hidden) other.focus(); };
    form.oninput = function () { writeJSON(sessionStorage, CUSTOMER_KEY, readForm(form)); };
    form.onsubmit = function (e) {
      e.preventDefault();
      var data = readForm(form);
      writeJSON(sessionStorage, CUSTOMER_KEY, data);
      var errs = fieldErrors(data);
      $all('.field', form).forEach(function (f) {
        var k = f.getAttribute('data-field');
        f.classList.toggle('has-error', !!errs[k]);
        var er = $('#e-' + k); if (er) er.textContent = errs[k] || '';
        var inp = $('#f-' + k); if (inp) inp.setAttribute('aria-invalid', errs[k] ? 'true' : 'false');
      });
      var firstBad = Object.keys(errs)[0];
      if (firstBad) { var el = $('#f-' + firstBad); if (el) el.focus(); return; }
      goTo('pay');
    };
  }
  function readForm(form) {
    var o = {};
    ['name', 'phone', 'email', 'line1', 'line2', 'city', 'postcode', 'country', 'countryOther'].forEach(function (k) {
      var el = form.elements[k]; o[k] = el ? String(el.value).trim().slice(0, 200) : '';
    });
    return o;
  }

  // Step 3: pay
  function loadBank() {
    if (checkout.bank || checkout.bankLoading) return;
    if (location.protocol === 'file:') {
      checkout.bankError = 'Bank details only appear once the site is hosted (on Vercel or with "vercel dev"). Opened from a file, there is no server to send them.';
      return setTimeout(function () { if (checkout.step === 'pay') renderPay(); }, 0);
    }
    checkout.bankLoading = true; checkout.bankError = null;
    fetch('/api/bank-details', { cache: 'no-store', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Bank details are not available right now.'); return j; }); })
      .then(function (j) { checkout.bank = j; })
      .catch(function (err) { checkout.bankError = err.message || 'Bank details are not available right now.'; })
      .then(function () { checkout.bankLoading = false; if (checkout.step === 'pay') renderPay(); });
  }
  function bankRow(label, value) {
    return '<div class="bank-row"><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd><button type="button" class="copy-btn" data-copy="' + esc(value) + '">Copy</button></div>';
  }
  function renderPay() {
    var body = $('#drawer .drawer-body'), foot = $('#drawer .drawer-foot');
    var lines = cartLines();
    var order = currentOrder(lines);
    var total = cartTotal(lines);
    var bankHTML;
    if (checkout.bank) {
      var b = checkout.bank;
      bankHTML = '<dl class="bank-rows">' +
        bankRow('Bank', b.bankName) + bankRow('Account name', b.accountName) +
        bankRow('Sort code', b.sortCode) + bankRow('Account number', b.accountNumber) +
        (b.iban ? bankRow('IBAN (from outside the UK)', b.iban) : '') +
        bankRow('Payment reference', order.code) +
        '</dl>';
    } else if (checkout.bankError) {
      var help = waLink(state.site, 'Hello! I am trying to pay for order ' + order.code + ' but the bank details did not load. Please can you send them?');
      bankHTML = '<div class="callout error">' + esc(checkout.bankError) + (help ? ' <a href="' + esc(help) + '" target="_blank" rel="noopener">Ask for the bank details on WhatsApp</a>.' : '') + '</div>' +
        '<p style="margin-top:10px"><button type="button" class="link-btn" data-retry>Try again</button></p>';
    } else {
      bankHTML = '<div class="spinner" role="status" aria-label="Loading bank details"></div>';
      loadBank();
    }

    body.innerHTML =
      '<div class="amount-due"><span>Amount to pay</span><strong>' + money(total) + '</strong></div>' +
      '<div class="panel"><h3>1. Send a UK bank transfer to:</h3>' + bankHTML +
      '<p class="note" style="margin-top:10px">Please use <span class="order-code">' + esc(order.code) + '</span> as the payment reference so we can match your payment.</p></div>' +
      '<div class="panel"><h3>2. After paying, enter your transfer reference</h3>' +
      '<form class="form" id="pay-form" novalidate>' +
      '<div class="field" data-field="ref"><label for="f-ref">Transfer reference or transaction ID</label>' +
      '<input id="f-ref" name="ref" type="text" autocomplete="off" maxlength="80" value="' + esc(order.transferRef) + '" required aria-describedby="h-ref e-ref">' +
      '<span class="hint" id="h-ref">Shown in your banking app after the transfer — or the reference you typed, e.g. ' + esc(order.code) + '.</span>' +
      '<span class="error" id="e-ref">Please enter the reference from your bank transfer.</span></div>' +
      '</form></div>';
    foot.innerHTML = '<button type="submit" form="pay-form" class="btn btn-primary btn-lg btn-block">I have paid — continue</button>';

    body.onclick = function (e) {
      var c = e.target.closest('[data-copy]');
      if (c) { copyText(c.getAttribute('data-copy')).then(function () { flashCopied(c); }, function () { toast('Could not copy — please copy it by hand.'); }); return; }
      if (e.target.closest('[data-retry]')) { checkout.bankError = null; renderPay(); }
    };
    var form = $('#pay-form');
    form.oninput = function () { order.transferRef = form.elements.ref.value.slice(0, 80); saveOrder(order); };
    form.onsubmit = function (e) {
      e.preventDefault();
      var v = form.elements.ref.value.trim();
      var f = $('[data-field="ref"]', form);
      if (v.length < 3) { f.classList.add('has-error'); form.elements.ref.setAttribute('aria-invalid', 'true'); form.elements.ref.focus(); return; }
      order.transferRef = v; saveOrder(order);
      goTo('send');
    };
  }

  // Step 4: send on WhatsApp
  function orderMessage() {
    var lines = cartLines();
    var order = currentOrder(lines);
    var c = getCustomer();
    var date = new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    var addr = [c.line1, c.line2, c.city, c.postcode, customerCountry(c)].filter(function (x) { return x && x.trim(); }).join(', ');
    var out = [];
    out.push('Hello! I would like to place an order.');
    out.push('');
    out.push('Order code: ' + order.code);
    out.push('Date: ' + date);
    out.push('');
    out.push('ITEMS');
    lines.forEach(function (l) {
      out.push('• ' + l.qty + ' x ' + l.product.name + (l.product.size ? ' (' + l.product.size + ')' : '') + ' - ' + money(l.total));
    });
    out.push('TOTAL: ' + money(cartTotal(lines)));
    out.push('');
    out.push('DELIVER TO');
    out.push('Name: ' + c.name);
    out.push('Phone/WhatsApp: ' + c.phone);
    if (c.email) out.push('Email: ' + c.email);
    out.push('Address: ' + addr);
    out.push('');
    out.push('PAYMENT');
    out.push('Paid by UK bank transfer: ' + money(cartTotal(lines)));
    out.push('Transfer reference: ' + order.transferRef);
    out.push('');
    out.push('I am attaching my bank transfer screenshot below.');
    return { text: out.join('\n'), order: order };
  }

  function renderSend() {
    var body = $('#drawer .drawer-body'), foot = $('#drawer .drawer-foot');
    var m = orderMessage();
    var num = (checkout.bank && digitsOnly(checkout.bank.whatsappNumber)) || waNumber(state.site);
    var href = num ? 'https://wa.me/' + num + '?text=' + encodeURIComponent(m.text) : '';
    body.innerHTML =
      '<div class="success-head"><div class="tick">' + ICONS.tick + '</div>' +
      '<h3>Almost done!</h3><p style="margin:0">Your order code is <span class="order-code">' + esc(m.order.code) + '</span></p></div>' +
      '<div class="panel"><h3>What happens next</h3><ol class="steps-list">' +
      '<li>Tap the green button to open WhatsApp with your order already written.</li>' +
      '<li>Attach the <strong>screenshot of your bank transfer</strong> and press send.</li>' +
      '<li>We check the payment and confirm your order on WhatsApp.</li></ol></div>' +
      '<div class="panel"><h3>Your order message</h3><pre class="summary-pre" id="order-summary">' + esc(m.text) + '</pre></div>';
    foot.innerHTML =
      (href
        ? '<a class="btn btn-wa btn-lg btn-block" id="wa-send" href="' + esc(href) + '" target="_blank" rel="noopener">' + ICONS.whatsapp.replace('<svg', '<svg width="22" height="22"') + ' Send Order &amp; Payment Proof on WhatsApp</a>'
        : '<div class="callout error">WhatsApp number is not set up yet. Please copy your order details and send them to us.</div>') +
      '<button type="button" class="btn btn-outline btn-block" id="copy-order">Copy Order Details</button>' +
      '<button type="button" class="link-btn" id="finish-order" style="justify-self:center;margin-top:4px">I have sent it — empty my basket</button>';

    $('#copy-order').onclick = function () {
      var btn = this;
      copyText(m.text).then(function () { flashCopied(btn, 'Copied — paste it into WhatsApp'); }, function () {
        // Fallback: select the message so the customer can long-press / Ctrl+C it.
        var pre = $('#order-summary');
        var range = document.createRange(); range.selectNodeContents(pre);
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
        pre.scrollIntoView({ block: 'nearest' });
        toast('Text selected — press and hold to copy it.');
      });
    };
    $('#finish-order').onclick = function () {
      setCart({});
      sessionStorage.removeItem(ORDER_KEY);
      toast('Thank you! We will reply on WhatsApp soon.');
      closeDrawer();
    };
  }

  // ---------- global wiring ----------
  document.addEventListener('click', function (e) {
    var open = e.target.closest('[data-open-cart]');
    if (open) { e.preventDefault(); openDrawer('cart'); return; }
    var add = e.target.closest('[data-add]');
    if (add) { e.preventDefault(); addToCart(add.getAttribute('data-add'), 1); }
  });
  window.addEventListener('storage', function (e) { if (e.key === CART_KEY) updateCartCount(); });

  ready.catch(function (err) {
    console.error(err);
    var main = $('main');
    if (main) main.insertAdjacentHTML('afterbegin', '<div class="container"><div class="callout error" style="margin-top:20px">Sorry, the shop could not load. Please refresh the page.</div></div>');
  });

  // public API for page scripts
  window.Shop = {
    ready: ready,
    esc: esc,
    money: money,
    clean: clean,
    icons: ICONS,
    waLink: function (text) { return waLink(state.site, text); },
    openCart: function () { openDrawer('cart'); }
  };
})();
