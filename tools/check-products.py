"""Check data/products.json, the product photos, the cards on the home page and
the list on sortiment.html that is shown when JavaScript is off.

Run from anywhere: python tools/check-products.py
Exit code 0 means everything passed, 1 means something must be fixed.
Values that are still unknown are listed as notes and do not fail the check. Only a price is required.
"""
import json
import re
import sys
from html import escape, unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PHOTO_DIR = ROOT / "assets" / "img" / "products"
CATEGORIES = {"vaskor", "mjuka-leksaker", "klader", "blommor",
              "nyckelringar", "hemmet", "monster"}
STATUSES = ["in_stock", "made_to_order", "sold"]  # the order they are shown in

# Field name -> accepted type. "number" may be null while the value is unknown.
FIELDS = {
    "slug": str, "name": str, "category": str, "price_sek": "number",
    "price_note": str, "status": str, "lead_time_weeks": "number",
    "colours": list, "sizes": list, "materials": str, "dimensions": str,
    "description": str, "care": str, "photos": list, "instagram_url": str,
    "featured": bool, "made_to_spec": bool, "is_toy": bool,
}


def check_product(product, label, errors, notes):
    for field, kind in FIELDS.items():
        if field not in product:
            errors.append(f"{label}: field '{field}' is missing")
            continue
        value = product[field]
        if kind == "number":
            if value is None and field == "price_sek":
                errors.append(f"{label}: price_sek is required")
            elif value is None:
                notes.append(f"{label}: {field} is not decided yet")
            elif type(value) is not int or value < 0:
                errors.append(f"{label}: {field} must be a whole number, got {value!r}")
        elif not isinstance(value, kind):
            errors.append(f"{label}: {field} must be {kind.__name__}, got {value!r}")
        elif field in ("materials", "care") and not value:
            notes.append(f"{label}: {field} is empty, so the page does not show it")
    for field in product:
        if field not in FIELDS:
            errors.append(f"{label}: unknown field '{field}' (misspelled?)")

    slug = product.get("slug")
    if isinstance(slug, str) and not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug):
        errors.append(f"{label}: slug may only use a-z, 0-9 and single hyphens")
    if isinstance(product.get("name"), str) and not product["name"].strip():
        errors.append(f"{label}: name is empty")
    if product.get("category") not in CATEGORIES:
        errors.append(f"{label}: category must be one of {', '.join(sorted(CATEGORIES))}")
    if product.get("status") not in STATUSES:
        errors.append(f"{label}: status must be one of {', '.join(STATUSES)}")
    for field in ("colours", "sizes"):
        values = product.get(field)
        if isinstance(values, list) and not all(isinstance(v, str) and v for v in values):
            errors.append(f"{label}: {field} may only contain text")

    if product.get("is_toy") is True:
        errors.append(f"{label}: a toy needs safety wording, and produkt.html has no place for it yet")

    photos = product.get("photos")
    if isinstance(photos, list):
        check_photos(photos, label, errors)


def check_photos(photos, label, errors):
    if not 1 <= len(photos) <= 5:
        errors.append(f"{label}: needs one to five photos, has {len(photos)}")
    # Compare against real names: Windows ignores upper/lower case, Netlify does not.
    on_disk = {path.name for path in PHOTO_DIR.iterdir()} if PHOTO_DIR.is_dir() else set()
    for photo in photos:
        if not isinstance(photo, dict) or not photo.get("file") or not photo.get("alt"):
            errors.append(f"{label}: every photo needs both 'file' and 'alt'")
            continue
        if photo["file"] not in on_disk:
            errors.append(f"{label}: photo not found: assets/img/products/{photo['file']}")


def price_text(product):
    """The price as it is written by hand in the HTML pages."""
    amount = product.get("price_sek")
    if type(amount) is not int:
        return "no price"
    price = f"{amount:,} kr".replace(",", " ")
    note = product.get("price_note")
    return f"{note} {price}" if note else price


def plain_text(html):
    return " ".join(unescape(re.sub(r"<[^>]+>", "", html)).split())


def check_fallback_list(products, errors):
    """sortiment.html repeats every name and price for visitors without JavaScript."""
    html = (ROOT / "sortiment.html").read_text(encoding="utf-8")
    block = re.search(r'<ul class="fallback-list">(.*?)</ul>', html, re.S)
    if not block:
        errors.append('sortiment.html: the list with class "fallback-list" is missing')
        return
    actual = [plain_text(item) for item in re.findall(r"<li>(.*?)</li>", block.group(1), re.S)]
    expected = [f"{p.get('name')}: {'Såld' if p.get('status') == 'sold' else price_text(p)}"
                for p in sorted(products, key=lambda p: STATUSES.index(p["status"]) if p.get("status") in STATUSES else 9)]
    if actual != expected:
        lines = "\n".join(
            "          <li>" + escape(line, quote=False) + "</li>"
            for line in expected)
        errors.append("sortiment.html: the list for visitors without JavaScript is out of date.\n"
                      f'    Replace everything inside <ul class="fallback-list"> with:\n{lines}')


def check_home_page(products, errors):
    """The home page repeats the featured pieces, so make sure they still agree."""
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    cards = {}
    for slug, body in re.findall(r'<li class="product-card" data-slug="([^"]+)">(.*?)</li>', html, re.S):
        def text(css_class):
            found = re.search(rf'class="{css_class}">(.*?)</(?:h3|p)>', body, re.S)
            return plain_text(found.group(1)) if found else ""
        cards[slug] = (text("product-name"), text("product-price"), text("product-label"))

    featured = {p["slug"]: p for p in products if p.get("featured") is True and "slug" in p}
    if len(featured) != 3:
        errors.append(f"home page: exactly 3 products should be featured, found {len(featured)}")
    for slug in featured.keys() - cards.keys():
        errors.append(f"home page: '{slug}' is featured but has no card in index.html")
    for slug in cards.keys() - featured.keys():
        errors.append(f"home page: '{slug}' has a card in index.html but is not featured")
    for slug in featured.keys() & cards.keys():
        product = featured[slug]
        name, price, label = cards[slug]
        if name != product.get("name"):
            errors.append(f"home page: name of '{slug}' is '{name}', data says '{product.get('name')}'")
        if product.get("status") == "sold":
            errors.append(f"home page: '{slug}' is sold, feature another piece instead")
        expected_label = {"in_stock": "I lager", "made_to_order": "Beställningsvara"}.get(product.get("status"))
        if expected_label and label != expected_label:
            errors.append(f"home page: label of '{slug}' is '{label}', should be '{expected_label}'")
        expected = price_text(product)
        if price != expected:
            errors.append(f"home page: price of '{slug}' is '{price}', data says '{expected}'")


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")  # å, ä, ö in a Windows terminal
    errors, notes = [], []
    try:
        products = json.loads((ROOT / "data" / "products.json").read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as problem:
        print(f"FAILED: cannot read data/products.json: {problem}")
        return 1
    if not isinstance(products, list) or not all(isinstance(p, dict) for p in products):
        print("FAILED: data/products.json must be a list of products")
        return 1

    seen = set()
    for number, product in enumerate(products, start=1):
        slug = product.get("slug")
        label = f"product {number} ({slug or 'no slug'})"
        check_product(product, label, errors, notes)
        if isinstance(slug, str):
            if slug in seen:
                errors.append(f"{label}: slug is used more than once")
            seen.add(slug)
    check_home_page(products, errors)
    check_fallback_list(products, errors)

    if notes:
        print("Still to fill in:")
        for note in notes:
            print(f"  - {note}")
    if errors:
        print(f"\nFAILED with {len(errors)} problem(s):")
        for error in errors:
            print(f"  - {error}")
        return 1
    print(f"\nPASSED: {len(products)} products checked.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
