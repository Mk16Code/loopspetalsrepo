# What is still missing

Nothing unknown is shown on the site: a line without a value is left out. These are the values that would add something.

## Before the first order

- Point the form notifications in Netlify at the shop's inbox (Forms, Form notifications).
- Send yourself a test order from the live site and see that it reaches the shop's inbox.

## Can wait

| What | Where |
|---|---|
| Organisation number | `orgNumber` in `data/site.json`. **For a sole trader it is normally the personal identity number, and setting it prints it on every page.** Ask Skatteverket or an adviser first |
| F-skatt, when it is approved | `fSkatt` |
| Which pieces are finished | `status` in `data/products.json`, see the README |
| Weeks per piece. Until then the site says 1–6 veckor | `lead_time_weeks` in `data/products.json` |

## Products: still unknown

- Care instructions: all 13
- Materials: all except the bamboo bag, the cherry bag and the sunflower keyring. The seed file said cotton for the bamboo bag and the keyring but marked it "to confirm", so the pages only say "garn"
- Measurements: all 13
- Sizes: the vest and the pompom beanie

## Guessed, please confirm

- **Weeks.** The old numbers were guesses too, so they were removed: beanies 2, bags 3 to 4, vest 6, small pieces 1.
- **What some pieces are**, named from the photos: is the round purple piece a keyring or a case? Is the flower square a hanger? Is the red bow for hair? Are the two round pieces coasters, sold as a pair?
- **Two working days** for the receipt after a withdrawal: the same time as for an order reply. The law says without delay, so send it the same day if you can.

## Photos

| File in `assets/img/` | Now | Replace with |
|---|---|---|
| `products/vaska-med-bambuhandtag-1.webp`, `-2.webp`, `products/grov-vaska-med-korsbar-1.webp`, `om/fardig-1.webp` | From the covers of her Instagram reels, small | The original photos, same file names |
| `products/randig-vaska-med-rosett-1.webp` | The café background looks computer-made | A plain photo |
| `products/vast-med-sicksackmonster-1.webp` | Instagram labels this reel "AI content" | **A real photo of the real vest, before it is sold** |

## Decisions

- **Logo:** `assets/img/logo/` is cut out from the logo pictures. The logo's own tagline says Malmö and is left out, because the site says Göteborg. A vector file (SVG) would be sharper if there is one.
- **Street address:** left out on purpose, the site shows only the city. Ask an adviser: a shop that sells online normally has to show its full postal address.
- **Place:** the site used to say Malmö. It now says Göteborg everywhere, from `city` in `data/site.json`.
- **Legal texts:** written from the brief, not by a lawyer. Let an adviser read `villkor.html`, `angerratt.html` and `integritet.html`.
- **Right to withdraw:** every product has `made_to_spec: false`, so customers have the 14-day right. For a customer's own design or measurements, use line B in the README templates.
- **The beanie with red eyes:** her post calls it "Spider-Man Eye Beanie". Spider-Man is a trademark, and the design itself can also be a problem. Check before selling it.
- **Plush and dolls:** toys for children under 14 must be CE marked. The check refuses a product with `is_toy: true` until there is safety wording for it.
- **Empty categories:** animals and patterns have no products.
- **Shipping:** 105 kr up to 1 kg and 145 kr up to 2 kg, in `data/shop.json`. PostNord's prices on 26 December 2026, a starting point.
- **Shipping abroad:** the request form does not ask for a country.
