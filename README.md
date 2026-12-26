# Loops & Petals

A static website: HTML, CSS and a little JavaScript, with one small build script and no dependencies. The text visitors read is in Swedish.

**Status:** https://loopspetals.netlify.app is public. The address is filled in, so the next deploy opens the shop for orders. To hide the site: Netlify, Manage, Who can see it.

## Look at the site

From this folder:

```
python tools/preview.py
```

Then open http://localhost:8000. Stop it with Ctrl+C. You can fill in and send the forms here to see the pages that follow, but no email is sent: that only works on Netlify. Double-clicking an HTML file is not enough: browsers do not let a page opened that way read `data/products.json`, so the products will not show.

Changed something while it is running? Run `python tools/make-deploy.py` in another window and reload the page.

## Open or close the shop

The shop takes orders only when both `address` and `email` are filled in in `data/site.json`. Without an address there is no order form, no order button and no `forfragan-tack.html` in the build, so an order cannot be sent. The site shows only the city, so the return address must be in every reply (`<BUTIKENS ADRESS>` in the templates). To close the shop, empty `address`, run `python tools/make-deploy.py` and deploy.

The pages write `{{email}}`, `{{address}}` and so on where a detail goes. `tools/make-deploy.py` fills them in. A part between `<!-- if address -->` and `<!-- end -->` is left out while there is no address.

## Add a product

1. Pick a slug: lowercase a-z, digits and hyphens, for example `vaska-med-bambuhandtag`.
2. Save the photos in `assets/img/products/` as `<slug>-1.webp`, `<slug>-2.webp` and so on. One to five photos, 4:5 portrait, long edge 1600 px, under 200 kB each.
3. In `data/products.json`, copy an existing product, paste it after the last one and change the values. Every field must be there, even when it is empty. Put a comma between products.
4. Run `python tools/check-products.py` and fix anything it lists as a problem. It will say that the list in `sortiment.html` is out of date and print the new lines: paste them where it says. That list is what visitors without JavaScript see.
5. Deploy.

The product appears on `sortiment.html` and gets its own page, `produkt.html?slug=<slug>`, without any other change.

`category` is one of `vaskor`, `mjuka-leksaker`, `klader`, `blommor`, `nyckelringar`, `hemmet`, `monster`.

Set `made_to_spec` to `true` only for a piece made to the customer's own design, size or combination. A colour from the normal range does not count.

## Change the featured pieces

Exactly three products have `"featured": true`. Their name and price are also written in `index.html`, so the home page works without JavaScript. Change both; the check fails if they differ.

## Change a price

Change `price_sek` in `data/products.json`, whole kronor and no `kr`. If the piece is featured, change it in `index.html` too. Run the check, paste the new list into `sortiment.html` when it asks, then deploy.

## Put a finished piece in stock

Set `"status": "in_stock"` on a piece that is finished and can be posted now. JSON files cannot hold comments, so this is the example. Only the status line changes:

```
    "slug": "vaska-med-bambuhandtag",
    "price_sek": 950,
    "status": "in_stock",
```

`sortiment.html` shows pieces in stock first, labelled `I lager`, then the made-to-order ones. Both use the same request form, and the customer always waits for the reply before paying. If the piece is featured, change its label in `index.html` to `I lager` too: the check tells you.

## Mark a piece as sold

There is no cart and no live stock count, so this is done by hand. Do it as soon as a piece in stock is ordered.

1. Set `"status": "sold"` on the product.
2. If it was featured, feature another piece instead.
3. Run the check, paste the new list into `sortiment.html` when it asks, then deploy.

Sold pieces stay visible, labelled `Såld`, without a price or an order button.

## When you add a new page

Add it to `sitemap.xml`. Products do not need to be there.

A shared link to a product shows the shop's general picture, not the product's. Instagram and WhatsApp do not run JavaScript, and all products share one HTML file.

## Payment

The site never touches money and holds no payment link.

1. The customer sends the request form: an email address and what they want.
2. Reply with `MEJL-SVAR.md`: the price, the shipping and the lead time.
3. When the customer says yes and has sent name and address, send template 1 or 2 below, and a payment request from the PayPal app to the customer's email, for the whole amount with shipping. Write the order number in it.
4. Start working, or post a piece in stock, when the money has arrived.

The request pages name no payment provider. The payment sentence in `villkor.html` comes from `data/site.json`. Change it there, never in a page:

- `payment.method`: `paypal` or `stripe`. It picks the sentence in `paymentText`.
- `paymentText.paypalDetail` and `paymentText.paypalFee` are shown only for `paypal`.

Do not set `stripe` before card payment works: the site has no checkout.

## When a request arrives

A request is an email from Netlify, also kept under Forms in the Netlify dashboard. Sometimes one is wrongly sorted as spam, so look at the spam list there too.

1. Use the number in the email (`ordernummer`, for example `LP-7K3MQP`). If it is empty, the customer had no JavaScript: make one up.
2. Reply within two working days, which is what the site promises, with `MEJL-SVAR.md`. When the customer says yes, send template 1 or 2 and the payment request.
3. When the payment has arrived with the right order number, send template 3. For a made-to-order piece, start working now and not before.
4. If it was a piece in stock, mark it as sold on the site.
5. When a made-to-order piece is finished, post it and send template 4.
6. Keep the emails.

Check the price against `data/products.json` before replying. The product name in the request can be changed by the customer.

## When someone withdraws from a purchase

The form on `angerratt.html` arrives as an email named `anger`. The law says the customer must get a receipt without delay, and nothing here sends it automatically. Look at the inbox every day and send template 5 the same day.

1. Send template 5, by email or post as the customer chose. It says only that the message arrived. It does not say that the withdrawal is approved, because the right may not apply to that piece.
2. Then check whether the 14-day right applies, and write separately about the return and the refund.

## Email templates

Copy and fill in everything in `<...>`, then send.

### 1. After the yes, made to order

```
Ämne: Din beställning <ORDERNUMMER>

Hej <NAMN>!

Tack för din beställning. Så här blir det:

Vara: <VARA, FÄRG, STORLEK>
Det här ingår: <VAD SOM INGÅR>
Pris: <PRIS> kr
Frakt: <FRAKT> kr
Totalt: <PRIS + FRAKT> kr

Leveranstid: cirka <ANTAL> veckor från att betalningen har kommit in.

Vi skickar en betalningsförfrågan till din e-postadress. Vi börjar virka när betalningen har kommit in.

<ÅNGERRÄTT A ELLER B>

Är det fel på varan kan du reklamera den inom tre år. Villkoren finns på https://loopspetals.netlify.app/villkor.html.

Vänliga hälsningar
<DITT NAMN>
Loops & Petals
<BUTIKENS ADRESS>
loopsandpetalsshop@gmail.com
```

### 2. After the yes, piece in stock

```
Ämne: Din beställning <ORDERNUMMER>

Hej <NAMN>!

Tack för din beställning. Varan finns färdig och vi håller den åt dig till <DATUM>.

Vara: <VARA, FÄRG, STORLEK>
Pris: <PRIS> kr
Frakt: <FRAKT> kr
Totalt: <PRIS + FRAKT> kr

Vi skickar en betalningsförfrågan till din e-postadress. Vi skickar varan när betalningen har kommit in.

<ÅNGERRÄTT A>

Är det fel på varan kan du reklamera den inom tre år. Villkoren finns på https://loopspetals.netlify.app/villkor.html.

Vänliga hälsningar
<DITT NAMN>
Loops & Petals
<BUTIKENS ADRESS>
loopsandpetalsshop@gmail.com
```

### 3. Order confirmation

This is the confirmation the customer must be able to keep, so send it for every order.

```
Ämne: Orderbekräftelse <ORDERNUMMER>

Hej <NAMN>!

Vi har fått din betalning på <BELOPP> kr. Det här mejlet är din orderbekräftelse, så spara det.

Vara: <VARA, FÄRG, STORLEK>
Pris: <PRIS> kr
Frakt: <FRAKT> kr
Betalt: <BELOPP> kr
Skickas till: <ADRESS>

<VÄLJ EN RAD>
Vi har börjat virka och räknar med att skicka varan vecka <VECKA>.
Vi skickar varan vecka <VECKA>.

<ÅNGERRÄTT A ELLER B>

Är det fel på varan kan du reklamera den inom tre år. Villkoren finns på https://loopspetals.netlify.app/villkor.html.

Vänliga hälsningar
<DITT NAMN>
Loops & Petals
<BUTIKENS ADRESS>
loopsandpetalsshop@gmail.com
```

### 4. The piece is finished and posted

```
Ämne: Din beställning <ORDERNUMMER> är klar

Hej <NAMN>!

Nu är <VARA> färdig och på väg till dig.

Vänliga hälsningar
<DITT NAMN>
Loops & Petals
```

### 5. Receipt for a withdrawal

```
Ämne: Vi har tagit emot ditt meddelande om ånger

Hej <NAMN>!

Ditt meddelande om att du ångrar ditt köp har kommit fram.

Vara: <VARA>
Ordernummer: <ORDERNUMMER>
Meddelandet kom fram: <DATUM OCH KLOCKSLAG>
Returadress: <DIN FULLSTÄNDIGA ADRESS>

Det här är en bekräftelse på att meddelandet har kommit fram. Vi hör av oss igen om vad som händer nu.

Vänliga hälsningar
<DITT NAMN>
Loops & Petals
<BUTIKENS ADRESS>
loopsandpetalsshop@gmail.com
```

### Right to withdraw: which line to use

**A**, for pieces in stock and for pieces from the normal range, also in a colour from that range:

```
Du har 14 dagars ångerrätt, räknat från den dag du får varan. Du ångrar köpet på https://loopspetals.netlify.app/angerratt.html#angra.
```

**B**, only when the piece is made to the customer's own design, size or combination (`made_to_spec`):

```
Varan görs efter dina egna önskemål, så 14 dagars ångerrätt gäller inte.
```

## Deploy to Netlify

### First time

1. Create an account at netlify.com, or log in.
2. Run `python tools/make-deploy.py`. It checks the products and makes a folder named `deploy` with only what visitors need.
3. On Netlify, choose to add a site by deploying manually, and drop the `deploy` folder there. You get an address that ends in `.netlify.app`.
4. Turn on the forms, see "Make the forms reach the shop" below.
5. The address `loopspetals.netlify.app` is written in the HTML files, `sitemap.xml` and `robots.txt`. If the shop gets its own domain, add it under Domain management and replace the address in every file.

### Make the forms reach the shop

A request reaches the shop only when **both** of these exist: `data-netlify="true"` on the form in the HTML, and an email notification in Netlify.

1. Manage, Forms, Settings: turn form detection on.
2. Deploy again. Netlify only looks for forms during a deploy, so also deploy after every change to a form's name or fields.
3. Forms should now list `bestallning` and `anger`. `bestallning` is Netlify's internal name for the request form: do not change it.
4. Manage, Forms, Notifications: add an email notification for `bestallning` to `loopsandpetalsshop@gmail.com`, and one for `anger`. Remove any notification to another address.
5. Send a test from the live site. It should show up under Forms, Submissions, and in the shop's inbox. If it is only under Submissions, the notification is wrong.

Netlify removes `data-netlify` from the published page when it has registered the form. That it is missing in the live page is a good sign, not a fault.

### Every change after that

1. Make the change, for example a new product or a new price (see above).
2. Run `python tools/make-deploy.py`.
3. Drop the `deploy` folder on the site's Deploys tab.
4. Open the site and look at what you changed.

According to the brief, the free plan has 300 credits a month and a production deploy costs 15, so about 20 deploys. Collect changes and deploy once.

Do not drop the whole project folder on Netlify, and do not connect the git repository with `.` as the publish directory: that also publishes this file and the notes in `PLACEHOLDERS.md`. `data/products.json` is public either way.

## Files

- `data/site.json`: the shop's details, the payment method and what opens the shop. It is the only place they are written, and it is not published
- `data/shop.json`: shipping, reply time and the lead time used when a piece has none. The only place these numbers are written, and it is not published. A shipping price that is `null` gives a sentence without a number
- `data/products.json`: the catalogue
- `MEJL-SVAR.md`: the first reply to a request
- `assets/js/shop.js`: builds the product list and the product page. The Swedish text is in the HTML files, not here
- `assets/js/order.js`: shows the chosen piece on the request page, sends the request, and shows the error lines in both forms
- `assets/js/forfragan-tack.js`: repeats the request on the confirmation page
- `assets/css/style.css`: all styling, with colours and sizes at the top
- `tools/make-deploy.py`: builds the `deploy` folder. Never edit anything in that folder, it is replaced every time
- `tools/preview.py`: builds and shows the site on this computer
- `PLACEHOLDERS.md`: everything that is still missing
