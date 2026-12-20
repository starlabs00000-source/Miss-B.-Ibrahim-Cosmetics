# Vercel setup

This site is three static pages plus **one** serverless function. There is no database, no login and no
email service. Running it costs nothing on Vercel's free Hobby plan, apart from the custom domain.

| Path | What it is |
|---|---|
| `/` → `index.html` | Landing page: hero, bestsellers, footer |
| `/store` → `store.html` | Full catalogue |
| `/about` → `about.html` | Story and contact |
| `/api/bank-details` → `api/bank-details.js` | Returns the bank details from environment variables |

`vercel.json` sets `"cleanUrls": true`, so `/store.html` is served as `/store`. Vercel serves `index.html` at `/`
by default. Any file in the `api/` folder becomes a serverless route, so `index.html` and `/api/*` live side by side
with no build step.

---

## 1. Environment variables

These are the only settings. They are **server-only**: `api/bank-details.js` reads them at request time.
They never appear in the HTML, the JavaScript files or GitHub.

| Variable | Required | Example |
|---|---|---|
| `UK_BANK_NAME` | yes | `Monzo` |
| `UK_BANK_ACCOUNT_NAME` | yes | `Jane Doe` |
| `UK_BANK_SORT_CODE` | yes | `04-00-04` (any format; shown as `04-00-04`) |
| `UK_BANK_ACCOUNT_NUMBER` | yes | `12345678` |
| `UK_BANK_IBAN` | no | Leave empty to hide the IBAN row |
| `WHATSAPP_NUMBER` | yes | `447903059716` — digits only, no `+`, spaces or dashes |

If any required bank variable is missing, the endpoint returns `503`. The checkout then shows
"Bank details are not available right now" with a button to ask on WhatsApp.

> **Good to know:** anyone who opens `/api/bank-details` directly can see the bank details. Keeping them out of
> the HTML and GitHub stops them being scraped from the source or the repository. It does not make them secret
> from someone who is determined to find them. That's normal for bank-transfer shops: the customer has to see them to pay.

The **public** brand details (shop name, story, TikTok, the WhatsApp number shown in the footer) are in
`data/site.js`. Prices are in `data/products.js`. Edit those files and redeploy.

---

## 2. Test on your computer (optional)

**Quick look, no setup:** double-click `index.html`. Everything works except the bank details in the Pay step,
which need a server (below or Vercel).

**Full test including bank details:** you need [Node.js 18+](https://nodejs.org) once.

```powershell
npm install -g vercel
```

```powershell
copy .env.example .env.local
```

Open `.env.local`, fill in your test bank details, then start the site:

```powershell
vercel dev
```

Open <http://localhost:3000> and check:

1. `/`, `/store` and `/about` all load.
2. <http://localhost:3000/api/bank-details> returns your details as JSON. The browser's Network tab should show
   `Cache-Control: no-store` on that response.
3. Put a price on a product in `data/products.js` (e.g. `"price": 9.99`), refresh, and add it to the basket.
4. Checkout → fill in your details → the **Pay** step shows the bank details and an order code like `ORD-7KQ2`.
5. Type any transfer reference → **I have paid — continue** → the green **Send Order & Payment Proof on WhatsApp** button opens
   WhatsApp with the full order written out. **Copy Order Details** copies the same text.
6. Remove one bank variable from `.env.local` and restart. The Pay step should now show the "not available" message.

`vercel dev` may ask you to log in and link a project the first time; that's fine.

---

## 3. Deploy to Vercel

1. **Put the code on GitHub.** Create a new **private** repository and upload this folder.
   `.gitignore` already keeps `.env.local` out.
2. Go to <https://vercel.com>, sign up with GitHub, and click **Add New… → Project**.
3. **Import** the repository. Vercel detects no framework. Leave every setting on its default:
   - Framework Preset: **Other**
   - Build Command: *(empty)*
   - Output Directory: *(empty)*
   - Root Directory: `./`
4. Open **Environment Variables** on the same screen and add each variable from section 1. Tick **Production**
   and **Preview** for each.
5. Click **Deploy**. After about a minute you get a link like `https://your-project.vercel.app`.
6. **Smoke test the live site:**
   - `https://your-project.vercel.app/` shows the home page
   - `/store` and `/about` load (no `.html` in the address)
   - `/api/bank-details` returns JSON with your details
   - Do one full test order and send it to your own WhatsApp

**Changing a bank detail later:** Vercel → Project → **Settings → Environment Variables** → edit → then
**Deployments → ⋯ → Redeploy**. New values only apply after a redeploy.

**Changing prices or text later:** edit `data/products.js` or `data/site.js` on GitHub and commit.
Vercel redeploys on its own within a minute.

---

## 4. Custom domain

1. **Buy a domain.** You can buy it inside Vercel (**Project → Settings → Domains → Buy**), which sets everything up
   for you. Or buy it from any registrar (Namecheap, Cloudflare, GoDaddy…).
2. In Vercel open **Project → Settings → Domains → Add** and type your domain, e.g. `yourshop.co.uk`.
   Add `www.yourshop.co.uk` too and let Vercel redirect one to the other.
3. If you bought the domain elsewhere, Vercel shows the DNS records to add at your registrar. Usually:
   - `A` record, name `@`, value `76.76.21.21`
   - `CNAME` record, name `www`, value `cname.vercel-dns.com`

   Always copy the exact values Vercel shows you on that screen.
4. Wait until Vercel shows **Valid Configuration**. This takes minutes to a few hours. HTTPS is added automatically.
5. Test `https://yourshop.co.uk`, `/store`, `/about` and `/api/bank-details` again.

---

## 5. Day-to-day: handling an order

1. The customer's WhatsApp message arrives with the order code, items, total, address and transfer reference,
   plus their payment screenshot.
2. **Check your banking app.** The money should be there, the amount should match the total, and the reference
   should match. A screenshot alone is not proof of payment.
3. Check the prices in the message against your price list. The basket runs in the customer's browser, so a
   determined person could edit the message before sending it.
4. Reply on WhatsApp to confirm, then pack and post the order.
