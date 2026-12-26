"""Build the site into the folder "deploy", ready to drop on Netlify.

Run from anywhere: python tools/make-deploy.py
It runs check-products.py first and stops if something must be fixed.
README.md, PLACEHOLDERS.md, the tools and the git history are left out, so they are not published.

The HTML pages use the shop's details from data/site.json, and shipping, reply time and lead time from
data/shop.json. Nothing else may hold a copy of them:
  {{email}}                                a value, see VALUES below
  <!-- if address --> ... <!-- end -->     a part that is only there when the condition is true, see CONDITIONS
"""
import json
import re
import shutil
import subprocess
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TARGET = ROOT / "deploy"
FOLDERS = ["assets"]
FILES = ["sitemap.xml", "robots.txt", "data/products.json"]  # data/site.json and data/shop.json are only used here
ORDER_PAGES = {"forfragan-tack.html"}  # published only while the shop takes orders


def payment_sentence(site):
    method, text = site["payment"]["method"], site["paymentText"]
    if method not in ("paypal", "stripe"):
        raise SystemExit(f'STOPPED: payment.method must be "paypal" or "stripe", got {method!r}')
    return text[method]


def shop_figures(shop):
    """Shipping, reply time and lead time. A shipping price that is null gives the sentence without a number."""
    text, small, large = shop["text"], shop["shipping_se_1kg"], shop["shipping_se_2kg"]
    days = {1: "en arbetsdag", 2: "två arbetsdagar", 3: "tre arbetsdagar", 4: "fyra arbetsdagar", 5: "fem arbetsdagar"}
    if shop["reply_days"] not in days:
        raise SystemExit("STOPPED: reply_days in data/shop.json must be 1 to 5")
    return {
        "shipping": escape(text["shippingUnknown"] if small is None else text["shipping"].format(amount=small)),
        "shippingHeavy": escape("" if None in (small, large) else text["shippingHeavy"].format(amount=large)),
        "replyTime": days[shop["reply_days"]],
        "leadTime": escape(shop["lead_time_default"]),
    }


def orders_open(site):
    return bool(site["address"].strip() and site["email"].strip())


def details(site):
    values = {name: escape(site[name]) for name in
              ("businessName", "trader", "legalForm", "email", "address", "city", "instagramHandle", "instagramUrl")}
    values |= {
        "businessNameJson": json.dumps(site["businessName"], ensure_ascii=False),
        "orgNumber": escape(str(site["orgNumber"] or "")),
        "payment": escape(payment_sentence(site)),
        "paypalDetail": escape(site["paymentText"]["paypalDetail"]),
        "paypalFee": escape(site["paymentText"]["paypalFee"]),
    }
    conditions = {
        "orders-open": orders_open(site),
        "orders-closed": not orders_open(site),
        "address": bool(site["address"].strip()),
        "org-number": bool(site["orgNumber"]),
        "vat": site["vatRegistered"],
        "no-vat": not site["vatRegistered"],
        "f-skatt": site["fSkatt"],
        "paypal": site["payment"]["method"] == "paypal",
    }
    return values, conditions


def render(html, values, conditions):
    html = re.sub(r"[ \t]*<!-- if ([a-z-]+) -->\n?(.*?)[ \t]*<!-- end -->\n?",
                  lambda match: match[2] if conditions[match[1]] else "", html, flags=re.S)
    return re.sub(r"\{\{(\w+)\}\}", lambda match: values[match[1]], html)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    if subprocess.run([sys.executable, str(ROOT / "tools" / "check-products.py")]).returncode:
        print("\nSTOPPED: fix the problems above first. No new deploy folder was made.")
        return 1
    site = json.loads((ROOT / "data" / "site.json").read_text(encoding="utf-8"))
    values, conditions = details(site)
    values |= shop_figures(json.loads((ROOT / "data" / "shop.json").read_text(encoding="utf-8")))
    pages = {path.name: render(path.read_text(encoding="utf-8"), values, conditions)
             for path in ROOT.glob("*.html")
             if conditions["orders-open"] or path.name not in ORDER_PAGES}

    # Empty the folder instead of deleting it: Windows refuses to delete one that is open somewhere.
    # It only ever holds copies made by this script.
    TARGET.mkdir(exist_ok=True)
    for old in TARGET.iterdir():
        shutil.rmtree(old) if old.is_dir() else old.unlink()
    for folder in FOLDERS:
        shutil.copytree(ROOT / folder, TARGET / folder)
    for name in FILES:
        (TARGET / name).parent.mkdir(exist_ok=True)
        shutil.copy2(ROOT / name, TARGET / name)
    for name, html in pages.items():
        (TARGET / name).write_text(html, encoding="utf-8", newline="\n")

    print(f"\nDONE: drop this folder on Netlify: {TARGET}")
    if conditions["orders-open"]:
        print("The shop is OPEN: the order form is included.")
    else:
        print('The shop is CLOSED: there is no order form. It opens when "address" and "email" are set in data/site.json.')
    return 0


if __name__ == "__main__":
    sys.exit(main())
