/* Product card markup shared by the home page and the store. */
(function () {
  'use strict';
  var TEASER_WORDS = 5;

  function teaser(text) {
    var words = String(text || '').trim().split(/\s+/);
    return words.slice(0, TEASER_WORDS).join(' ') + (words.length > TEASER_WORDS ? '…' : '');
  }

  function priceHTML(p) {
    var money = window.Shop.money;
    return p.pence !== null
      ? '<div class="card-price">' + money(p.pence) + '</div>'
      : '<div class="card-price is-pending">Price coming soon</div>';
  }

  function addButton(p) {
    var esc = window.Shop.esc;
    if (!p.buyable) {
      var why = p.pence === null ? 'Price coming soon' : 'Out of stock';
      return '<button type="button" class="btn btn-ghost" disabled aria-disabled="true">' + why + '</button>';
    }
    return '<button type="button" class="btn btn-primary" data-add="' + esc(p.slug) + '" aria-label="Add ' + esc(p.name) + ' to basket">Add to basket</button>';
  }

  /** Store card: ~5-word teaser that expands in place with Read more / Read less. */
  function storeCard(p) {
    var esc = window.Shop.esc;
    var id = 'more-' + p.slug;
    var details = (p.details || []).length ? '<h4>Highlights</h4><ul>' + p.details.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' : '';
    var how = p.howToUse ? '<h4>How to use</h4><p>' + esc(p.howToUse) + '</p>' : '';
    var ing = p.ingredients ? '<h4>Ingredients</h4><p class="ingredients">' + esc(p.ingredients) + '</p>' : '';
    return '' +
      '<article class="card" data-slug="' + esc(p.slug) + '">' +
      '  <div class="card-media"><img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy" width="800" height="800">' +
      '    <span class="card-badge">' + esc(p.category) + '</span></div>' +
      '  <div class="card-body">' +
      '    <h3 class="card-title">' + esc(p.name) + '</h3>' +
      (p.size ? '    <div class="card-size">' + esc(p.size) + '</div>' : '') +
      priceHTML(p) +
      '    <div class="card-desc">' +
      '      <div class="teaser-wrap"><span class="teaser">' + esc(teaser(p.description)) + '</span>' +
      '        <button type="button" class="link-btn read-toggle" aria-expanded="false" aria-controls="' + esc(id) + '" data-toggle>Read more</button></div>' +
      '      <div class="full" id="' + esc(id) + '"><p>' + esc(p.description) + '</p>' + details + how + ing +
      '        <button type="button" class="link-btn read-toggle" aria-expanded="true" aria-controls="' + esc(id) + '" data-toggle>Read less</button></div>' +
      '    </div>' +
      '    <div class="card-actions">' + addButton(p) + '</div>' +
      '  </div>' +
      '</article>';
  }

  /** Featured card on the home page: short and simple. */
  function featuredCard(p) {
    var esc = window.Shop.esc;
    return '' +
      '<article class="card">' +
      '  <a class="card-media" href="store.html#' + esc(p.slug) + '"><img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy" width="800" height="800"></a>' +
      '  <div class="card-body">' +
      '    <h3 class="card-title">' + esc(p.name) + '</h3>' +
      (p.size ? '    <div class="card-size">' + esc(p.size) + '</div>' : '') +
      priceHTML(p) +
      '    <div class="card-actions">' + addButton(p) + '</div>' +
      '  </div>' +
      '</article>';
  }

  /** In-place expand/collapse for any container of store cards. */
  function wireToggles(container) {
    container.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-toggle]');
      if (!btn) return;
      var card = btn.closest('.card');
      var open = !card.classList.contains('is-expanded');
      card.classList.toggle('is-expanded', open);
      card.querySelectorAll('[data-toggle]').forEach(function (b) { b.setAttribute('aria-expanded', String(open)); });
      var focusTarget = card.querySelector(open ? '.full [data-toggle]' : '.teaser-wrap [data-toggle]');
      if (focusTarget) focusTarget.focus({ preventScroll: true });
      if (!open) {
        var r = card.getBoundingClientRect();
        if (r.top < 80) card.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
    });
  }

  window.ShopCards = { storeCard: storeCard, featuredCard: featuredCard, wireToggles: wireToggles };
})();
