# Crochet shop site

Static site: plain HTML, CSS and vanilla JavaScript. No framework and no npm dependencies. One small Python script, `tools/make-deploy.py`, builds the pages into `deploy/`, and that folder is uploaded to Netlify. Never edit `deploy/` by hand.

## Build
- `python tools/make-deploy.py`: runs the product check, fills in the shop's details and writes `deploy/`.
- `python tools/preview.py`: builds, then serves `deploy/` on http://localhost:8000 and accepts the forms.
- In the HTML, `{{email}}` is a value from data/site.json. A part between `<!-- if address -->` and `<!-- end -->` is only built when the condition is true. The names are listed in `details()` in tools/make-deploy.py. These parts cannot be nested.

## data/site.json: the only place for business facts
- `businessName`, `trader`, `legalForm`, `email`, `address`, `city`, `instagramHandle`, `instagramUrl`.
- `orgNumber`: null until Skatteverket has issued it. While it is null there is no line for it.
- `vatRegistered`, `fSkatt`: the matching text shows only when true. While `vatRegistered` is false, villkor.html says that no VAT is added.
- `payment.method`: `paypal` or `stripe`. It picks the payment sentence in `paymentText`, which is the only place a payment method is described. `paypalDetail` and `paypalFee` show only for `paypal`. Do not set `stripe` before a checkout exists.
- The shop is open when both `address` and `email` are set. Otherwise the build has no order form, no order button and no betalning.html.
- The file is not published.

## data/products.json
- `status`: `in_stock` (finished, can be posted now), `made_to_order` or `sold`. They are shown in that order. Never set `in_stock` without a list from the owner.
- `price_sek`: whole kronor, required. Format prices only with `formatPrice` in assets/js/shop.js, never inline.
- `lead_time_weeks`: null when unknown. The page then gives no time.

## Conventions
- Swedish copy for everything a visitor reads, in the HTML or in data/. Never build sentences in JavaScript.
- The site speaks as the shop, never in the first person as the maker. Never say that the trader makes the pieces.
- A fact that is not known is left out: no placeholder, no dash, no made-up value. PLACEHOLDERS.md lists what is missing.
- No phone number, private email address or payment link anywhere in the project.
- One CSS file, assets/css/style.css, mobile first, custom properties at the top for colour, spacing and type.
- Class names: block-element, lowercase, hyphenated. No utility classes.
- Every page has lang="sv", a unique title, and a meta description.
- Images live in assets/img/<group>/ and are referenced from JSON by filename only.

## Do not
- Do not add dependencies, a bundler, a framework or a CMS.
- Do not invent legal text, prices, lead times or shipping costs. Leave them out and ask.
- Do not edit data/site.json values without being asked; they are the shop's real details.
- Do not touch .claude/ or this file without asking.
- Do not commit secrets. There are none, and there should never be.

## Check before saying a round is done
- python tools/make-deploy.py passes
- every page opens from a local server at 320, 390 and 1280 px with no horizontal scroll
- no console errors
- Lighthouse mobile performance >= 90, accessibility >= 95
