/* Product list (sortiment.html) and product page (produkt.html).
   order.js uses the functions under "Shared" too.
   Every Swedish sentence lives in the HTML, in <template> elements. This file only
   fills in values from the data files and removes the parts that do not apply. */

// The same slugs are used by the filter buttons in sortiment.html and by tools/check-products.py.
const CATEGORIES = ["vaskor", "mjuka-leksaker", "klader", "blommor", "nyckelringar", "hemmet", "monster"];
const STATUSES = ["in_stock", "made_to_order", "sold"]; // the order they are shown in
const PHOTO_PATH = "assets/img/products/";
const MAX_RELATED = 3;

/* ---------- Shared ---------- */

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

function cloneTemplate(id) {
  return document.getElementById(id).content.cloneNode(true);
}

function findSlot(root, name) {
  return root.querySelector(`[data-slot="${name}"]`);
}

// The only place a price is formatted: 1250 becomes "1 250 kr".
function formatPrice(amount) {
  return `${amount.toLocaleString("sv-SE")}\u00a0kr`;
}

function setText(element, text) {
  element.textContent = text;
}

function setPhoto(image, photo) {
  image.alt = photo.alt;
  image.src = PHOTO_PATH + photo.file;
}

function fillPrice(root, product) {
  setText(findSlot(root, "price-note"), product.price_note);
  setText(findSlot(root, "price"), formatPrice(product.price_sek));
}

// Keeps the elements whose data-when names a true condition and removes the others.
function keepWhen(root, conditions) {
  for (const element of root.querySelectorAll("[data-when]")) {
    if (!conditions[element.dataset.when]) element.remove();
  }
}

// How a piece is sold, for data-when.
function statusConditions(product) {
  const madeToOrder = product.status === "made_to_order";
  const weeks = product.lead_time_weeks; // null while it is unknown
  return {
    "in-stock": product.status === "in_stock",
    "weeks-unknown": madeToOrder && weeks === null,
    "several-weeks": madeToOrder && weeks > 1,
    "one-week": madeToOrder && weeks === 1,
    "sold": product.status === "sold",
  };
}

function buildCard(product) {
  const card = cloneTemplate("card-template");
  card.querySelector("a").href = `produkt.html?slug=${encodeURIComponent(product.slug)}`;
  setPhoto(card.querySelector("img"), product.photos[0]);
  setText(findSlot(card, "name"), product.name);
  fillPrice(card, product);
  keepWhen(card, {
    "for-sale": product.status !== "sold",
    "in-stock": product.status === "in_stock",
    "made-to-order": product.status === "made_to_order",
    "sold": product.status === "sold",
  });
  return card;
}

/* ---------- sortiment.html ---------- */

function chosenCategory() {
  const hash = location.hash.slice(1);
  return CATEGORIES.includes(hash) ? hash : "allt";
}

async function startCatalogue(grid) {
  const buttons = document.querySelectorAll("[data-category]");
  const emptyMessage = document.getElementById("empty-message");
  let products = null;

  function show() {
    const category = chosenCategory();
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.category === category));
    }
    if (!products) return;
    const visible = products.filter((product) => category === "allt" || product.category === category);
    grid.replaceChildren(...visible.map(buildCard));
    // The first row is on screen at once, so it should not wait for lazy loading.
    for (const image of [...grid.querySelectorAll("img")].slice(0, 3)) image.loading = "eager";
    emptyMessage.hidden = visible.length > 0;
  }

  for (const button of buttons) {
    button.addEventListener("click", () => { location.hash = button.dataset.category; });
  }
  window.addEventListener("hashchange", show);

  // The hash holds the category here, so the skip link must move focus without replacing it.
  document.querySelector(".skip-link").addEventListener("click", (event) => {
    event.preventDefault();
    document.getElementById("innehall").focus();
  });

  show();
  products = await loadJson("data/products.json");
  products.sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status));
  show();
}

/* ---------- produkt.html ---------- */

function buildGallery(view, photos) {
  const strip = findSlot(view, "photos");
  const thumbnails = findSlot(view, "thumbnails");

  photos.forEach((photo, index) => {
    const slide = cloneTemplate("photo-template");
    const image = slide.querySelector("img");
    if (index > 0) image.loading = "lazy";
    setPhoto(image, photo);
    strip.append(slide);
  });

  if (photos.length < 2) {
    thumbnails.remove();
    return;
  }

  strip.tabIndex = 0; // lets the arrow keys scroll the strip
  const buttons = photos.map((photo, index) => {
    const item = cloneTemplate("thumbnail-template");
    const button = item.querySelector("button");
    setPhoto(item.querySelector("img"), photo);
    button.addEventListener("click", () => { strip.scrollLeft = index * strip.clientWidth; });
    thumbnails.append(item);
    return button;
  });
  function markCurrent() {
    const current = Math.round(strip.scrollLeft / (strip.clientWidth || 1));
    buttons.forEach((button, index) => button.setAttribute("aria-current", String(index === current)));
  }
  strip.addEventListener("scroll", markCurrent, { passive: true });
  markCurrent();
}

// One group of choice buttons. A choice follows along in the link to the order form.
function buildChoices(view, slotName, values, parameter, orderLink) {
  const list = findSlot(view, slotName);
  for (const value of values) {
    const item = cloneTemplate("choice-template");
    const button = item.querySelector("button");
    setText(button, value);
    button.addEventListener("click", () => {
      const selected = button.getAttribute("aria-pressed") !== "true";
      for (const other of list.querySelectorAll("button")) other.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", String(selected));
      const url = new URL(orderLink.href);
      if (selected) url.searchParams.set(parameter, value);
      else url.searchParams.delete(parameter);
      orderLink.href = url.href;
    });
    list.append(item);
  }
}

function buildProduct(product, products) {
  const view = cloneTemplate("product-template");
  const forSale = product.status !== "sold";
  const related = products
    .filter((other) => other.category === product.category && other.slug !== product.slug && other.status !== "sold")
    .slice(0, MAX_RELATED);

  setText(findSlot(view, "name"), product.name);
  fillPrice(view, product);
  for (const name of ["description", "materials", "dimensions", "care"]) {
    setText(findSlot(view, name), product[name]);
  }
  setText(findSlot(view, "weeks"), product.lead_time_weeks);
  findSlot(view, "instagram").href = product.instagram_url;
  buildGallery(view, product.photos);

  const orderLink = view.querySelector("[data-order-link]");
  if (orderLink) { // the build leaves the button and the choices out while the shop is closed
    orderLink.href = `bestallning.html?produkt=${encodeURIComponent(product.slug)}`;
    buildChoices(view, "colours", product.colours, "farg", orderLink);
    buildChoices(view, "sizes", product.sizes, "storlek", orderLink);
  }

  keepWhen(view, {
    "for-sale": forSale,
    ...statusConditions(product),
    "colours": forSale && product.colours.length > 0,
    "sizes": forSale && product.sizes.length > 1,
    "description": product.description !== "",
    "materials": product.materials !== "",
    "dimensions": product.dimensions !== "",
    "care": product.care !== "",
    "withdrawal": forSale && !product.made_to_spec,
    "made-to-spec": forSale && product.made_to_spec,
    "instagram": product.instagram_url !== "",
    "related": related.length > 0,
  });
  // Added last: the cards have their own data-when parts, already settled per card.
  findSlot(view, "related")?.append(...related.map(buildCard));
  return view;
}

async function startProductPage(container) {
  const slug = new URLSearchParams(location.search).get("slug");
  const products = await loadJson("data/products.json");
  const product = products.find((candidate) => candidate.slug === slug);
  container.replaceChildren(product ? buildProduct(product, products) : cloneTemplate("missing-template"));

  // The title in the HTML is "Produkt | shop name". Replace the first half with the heading.
  const shopPart = document.title.slice(document.title.indexOf(" | "));
  document.title = container.querySelector("h1").textContent + shopPart;
}

/* ---------- Start ---------- */

function showLoadError(container) {
  return (error) => {
    console.error(error);
    container.replaceChildren(cloneTemplate("error-template"));
  };
}

const productGrid = document.getElementById("product-grid");
const productView = document.getElementById("product-view");
if (productGrid) startCatalogue(productGrid).catch(showLoadError(productGrid));
if (productView) startProductPage(productView).catch(showLoadError(productView));
