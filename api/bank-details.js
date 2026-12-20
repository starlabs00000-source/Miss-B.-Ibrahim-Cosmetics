/**
 * GET /api/bank-details
 *
 * Returns the UK bank transfer details from Vercel environment variables so
 * they never appear in the public HTML or in the GitHub repository.
 * The checkout only calls this when the customer reaches the "Pay" step.
 *
 * Env vars (set in Vercel → Project → Settings → Environment Variables):
 *   UK_BANK_NAME, UK_BANK_ACCOUNT_NAME, UK_BANK_SORT_CODE, UK_BANK_ACCOUNT_NUMBER  (required)
 *   UK_BANK_IBAN      (optional, for payers outside the UK)
 *   WHATSAPP_NUMBER   (digits only, e.g. 447903059716 — used for the wa.me order link)
 */

function formatSortCode(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  return d.length === 6 ? `${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}` : String(raw || '').trim();
}

function formatIban(raw) {
  const s = String(raw || '').replace(/\s+/g, '').toUpperCase();
  return s ? s.replace(/(.{4})/g, '$1 ').trim() : null;
}

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const env = process.env;
  const details = {
    bankName: (env.UK_BANK_NAME || '').trim(),
    accountName: (env.UK_BANK_ACCOUNT_NAME || '').trim(),
    sortCode: formatSortCode(env.UK_BANK_SORT_CODE),
    accountNumber: String(env.UK_BANK_ACCOUNT_NUMBER || '').replace(/\s+/g, ''),
  };

  const missing = Object.entries(details).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) {
    console.error('bank-details: missing env vars for', missing.join(', '));
    return res.status(503).json({ error: 'Bank details are not available right now. Please contact us on WhatsApp.' });
  }

  return res.status(200).json({
    ...details,
    iban: formatIban(env.UK_BANK_IBAN),
    whatsappNumber: String(env.WHATSAPP_NUMBER || '').replace(/\D/g, '') || null,
  });
}
