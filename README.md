# Cosmetics shop — static site with WhatsApp checkout

Three pages, one serverless function, no database.

```
index.html            Landing page (3 sections: hero, bestsellers, footer) — served at /
store.html            Catalogue, ~5-word teaser with in-place "Read more" — served at /store
about.html            Story + contact — served at /about
api/bank-details.js   GET → UK bank details from Vercel env vars (Cache-Control: no-store)
data/products.js    48 products: names, descriptions, images, PRICES (edit here)
data/site.js        Brand name, story, TikTok, WhatsApp display number (edit [EDIT] values)
assets/css/styles.css
assets/js/site.js     Header/footer, basket drawer, checkout, WhatsApp handoff
assets/js/cards.js    Product card markup + Read more / Read less
assets/products/      1:1 product photos (800×800)
assets/banners/       Store banner (1800×600). Swap banners for any page in data/site.js → "banners"
vercel.json           Clean URLs + headers
.env.example          Bank + WhatsApp variables
VERCEL_SETUP.md       Local testing, deployment, custom domain
PRODUCT_AUDIT.md      What was taken from the Word documents, what was left out, what to check
```

## Checkout flow

1. **Basket** — quantities and GBP total (prices from `data/products.js`).
2. **Details** — name, phone/WhatsApp, optional email, address, country.
3. **Pay** — fetches `/api/bank-details`, shows the amount and the bank details with copy buttons, and creates an
   order code (`ORD-XXXX`) to use as the payment reference. The customer then enters their transfer reference.
4. **Send** — a **Send Order & Payment Proof on WhatsApp** button opens `https://wa.me/<WHATSAPP_NUMBER>?text=…`
   with the order code, items, total, delivery details and transfer reference already written. The customer attaches
   their bank screenshot. A **Copy Order Details** button is the fallback.

The basket and the customer's details are kept only in the customer's own browser (localStorage / sessionStorage).

## Preview without hosting

Double-click `index.html` to open it in any browser. Pages, products, basket, checkout and the WhatsApp
button all work from the file. Only the bank details in the **Pay** step need hosting (Vercel or `vercel dev`),
because they come from the server. Opened from a file, the Pay step says so instead of showing them.

## Before launch

- Add prices in `data/products.js` (all are `null` now, so nothing can be bought yet).
- Replace the `[EDIT]` values in `data/site.js`.
- Set the environment variables in Vercel — see `VERCEL_SETUP.md`.
- Read `PRODUCT_AUDIT.md`.
