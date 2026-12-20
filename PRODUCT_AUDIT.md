# Product audit

Source: the three Word documents in `TT Shop.zip` (`Document (2).docx`, `Document (3).docx`, `Document (4).docx`).
`Document (3)` and `Document (4)` are byte-for-byte identical, so only one was used.
The 11 images in `pictures/` were set aside, as instructed.

The catalogue is in [`data/products.js`](data/products.js) — **48 products**. Each image was taken from the
photo that sits directly above that product's description in the Word document, then centre-cropped to a
1:1 square (800×800) in `assets/products/<slug>.jpg`.

## Must fix before launch

1. **No prices anywhere.** Every product has `"price": null`. The store shows "Price coming soon" and the
   Add button is disabled until a number is entered. There is no server checking orders, so always check
   the total in the customer's WhatsApp message against your price list and your bank statement before
   you post anything.
2. **Brand details are placeholders.** Every value starting with `[EDIT]` in [`data/site.js`](data/site.js).
   The WhatsApp number (+44 7903 059716) is already filled in.
3. **Bank details** are Vercel environment variables, not files (see `.env.example` and `VERCEL_SETUP.md`).

## Left out on purpose (medicines, not cosmetics)

These were in the Word documents but are prescription or pharmacy medicines in the UK. Selling them online
without a prescription is illegal, and the steroids cause serious skin damage when used for lightening.

| Item in document | Why |
|---|---|
| Tenovate Gel | Clobetasol propionate — potent steroid, prescription-only |
| Naomi "Triple Action" cream | Pack lists betamethasone dipropionate + gentamicin — steroid/antibiotic, prescription-only |
| H20 Jours "Naturel Gel Aloé Véra" | Pack lists clobetasol propionate 0.05% — prescription-only steroid |
| Adaferin (adapalene 0.1%) gel | Prescription-only retinoid (image only, no description) |
| Ketoral (ketoconazole 2%) cream | Antifungal medicine (image only, no description) |
| Glossy & Botanicals "HQ Cream" | "HQ" = hydroquinone, banned in UK cosmetics |

## Left out: image with no description

| Item | Note |
|---|---|
| "Jaune Crème Traitante & Clarifiante 7 jours" | Photo only, no text and no ingredient list. Add it back only once you know what is in it. |

## Merged or de-duplicated

- **Skin Rehab White Illuminator Shower Gel** appears in both documents with identical text — listed once.
- **Eraser Body Milk**: the photo (`ERASER Michael Jackson Milk`) had a one-line title; its description was taken
  from the "Eraser Body Milk Super Lightening Body Lotion" text in Document (3).
- **Muradila Half Cast**: the document describes a lotion, a Stage 2 face cream and a body oil under one photo —
  listed as one set.
- **Baby Secret**, **Fay's Body Milk + Crystal Noir**, **Day 12 soap + cream**: one photo with two products each —
  listed as one set. Split them if you sell them separately.

## Check these listings

| Product (slug) | What to check |
|---|---|
| `secret-glow-half-caste-lotion` | Text says "Secret Glow … body **lotion**, 500ml"; the photo shows Everfume Glow Secret **shower gel**, 1000ml. Confirm which you sell. |
| `new-experience-stage-2-cream` | Document text was generic ("clears dark spots"), name taken from the photo. No ingredient list. |
| `molato-black-scrub-bath` | Text had no product name; name taken from the photo. |
| `goat-milk-scrub-shower-gel` | Text had no brand name; brand on photo not readable. |
| `dermaliss-cleaner-body-lotion` | Name taken from the photo. |
| `kizzy-gold-glow-oil`, `terminus-clarifying-shower-gel`, `muradila-carrot-combo` | Only a one-line title in the document. No ingredients. |
| `eucerin-advanced-repair-lotion`, `hatomugi-uv-milky-gel`, `carenel-anti-melasma-cica-cream`, `skin-perfection-glow-lotion`, `lissy-lightening-body-milk`, `glow-influence-beauty-milk`, `carrot-glow-beauty-milk`, `eraser-body-milk`, `rose-water-toner`, `juli-gold-beauty-box`, `jhalak-4-in-1-face-cream`, `dermaliss-cleaner-body-lotion`, `easy-glow-body-milk`, `fays-body-milk-crystal-noir`, `day-12-soap-and-cream`, `muradila-carrot-combo` | **No size** in the document. |
| `new-experience-stage-2-cream`, `shenic-perfect-legs`, `veetgold-turmeric-oil` | The photo is a screenshot and shows a small "Find similar" button in a corner. Replace with a clean photo if you have one. |
| `white-now-clarifying-oil` | Contains retinol. UK rules limit retinol in body products to 0.05% — check the pack. |
| Products with "whitening"/"lightening" in the name | TikTok Shop and UK advertising rules restrict "skin whitening" claims. Wording in descriptions was softened to "brightening" / "even tone" where the source allowed; product names were kept as printed on the pack. |

## Small clean-ups made to the text

Scanning leftovers ("Back to top", "About the produci", stray symbols), duplicated paragraphs, typos
("sott", "Allantion", "niancinamide"), and filler lines (e.g. "presented in British English") were removed.
No benefits or ingredients were added that are not in the documents.
