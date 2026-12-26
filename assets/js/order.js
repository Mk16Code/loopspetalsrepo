/* The request form (bestallning.html) and the withdrawal form (angerratt.html): error lines and sending.
   The request form also shows the piece the visitor comes from. That part uses loadJson, findSlot, setText,
   formatPrice, fillPrice and statusConditions from shop.js, which bestallning.html loads first.
   Without JavaScript both forms still work, with the browser's own error messages. */

const orderForm = document.querySelector(".order-form");
const orderFields = [...orderForm.querySelectorAll("input[id], textarea[id]")];
const isRequest = orderForm.id === "order-form";
const submitButton = orderForm.querySelector('button[type="submit"]');
const submitText = submitButton.textContent;

/* ---------- The chosen piece ---------- */

function showLowestPrice(products) {
  const prices = products.filter((product) => product.status !== "sold").map((product) => product.price_sek);
  if (prices.length === 0) return;
  const line = document.getElementById("lowest-price");
  setText(findSlot(line, "lowest-price"), formatPrice(Math.min(...prices)));
  line.hidden = false;
}

function showProduct(product, colour, size) {
  const summary = document.getElementById("order-summary");
  setText(findSlot(summary, "name"), product.name);
  fillPrice(summary, product);
  setText(findSlot(summary, "weeks"), product.lead_time_weeks);
  setText(findSlot(summary, "colour"), colour);
  setText(findSlot(summary, "size"), size);
  const conditions = { ...statusConditions(product), "colour": colour !== "", "size": size !== "" };
  for (const element of summary.querySelectorAll("[data-when]")) element.hidden = !conditions[element.dataset.when];
}

async function startRequest() {
  const parameters = new URLSearchParams(location.search);
  const slug = parameters.get("produkt") ?? "";
  const colour = parameters.get("farg") ?? "";
  const size = parameters.get("storlek") ?? "";
  const { produkt, farg, storlek } = orderForm.elements;
  produkt.value = slug; // replaced by the name below, but a quick visitor can already send
  farg.value = slug && colour;
  storlek.value = slug && size;

  let products = [];
  try {
    products = await loadJson("data/products.json");
  } finally {
    const product = products.find((candidate) => candidate.slug === slug);
    if (product && product.status !== "sold") {
      produkt.value = product.name;
      showProduct(product, colour, size);
    } else {
      produkt.value = farg.value = storlek.value = "";
      setRequestMode("open");
      showLowestPrice(products);
      document.getElementById("order-sold").hidden = !product;
    }
  }
}

/* ---------- Error lines ---------- */

// Shows or hides the field's error line and links it to the field for screen readers.
function updateError(field) {
  const error = document.getElementById(`${field.id}-fel`);
  if (!error) return;
  const failed = !field.validity.valid;
  const hint = document.getElementById(`${field.id}-tips`);
  const describedBy = [hint?.id, failed && error.id].filter(Boolean).join(" ");

  error.hidden = !failed;
  if (failed) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
  if (describedBy) field.setAttribute("aria-describedby", describedBy);
  else field.removeAttribute("aria-describedby");
}

/* ---------- Sending ---------- */

// Letters and digits that are easy to read aloud: no 0/O or 1/I.
function newRequestNumber() {
  const characters = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const random = crypto.getRandomValues(new Uint8Array(6));
  return "LP-" + [...random].map((value) => characters[value % characters.length]).join("");
}

// Kept in this browser tab only, for forfragan-tack.html. Saved after the request has been accepted,
// so that page never shows a request that was not sent.
function rememberRequest() {
  const fields = orderForm.elements;
  try {
    sessionStorage.setItem("request", JSON.stringify({
      number: fields.ordernummer.value,
      produkt: fields.produkt.value,
      farg: fields.farg.value,
      storlek: fields.storlek.value,
      onskemal: fields.onskemal.value,
      epost: fields.epost.value,
    }));
  } catch (error) {
    console.error(error); // storage is blocked: the page then shows only its general text
  }
}

function setSending(sending) {
  submitButton.disabled = sending;
  submitButton.textContent = sending ? submitButton.dataset.sending : submitText;
}

// Sends the request without leaving the page. location.replace then takes the form out of the history,
// so neither a refresh nor the back button can send it again.
async function sendRequest() {
  const error = document.getElementById("send-error");
  error.hidden = true;
  setSending(true);
  orderForm.elements.ordernummer.value = newRequestNumber();
  try {
    const response = await fetch("/", { method: "POST", body: new URLSearchParams(new FormData(orderForm)) });
    if (!response.ok) throw new Error(`The form was not accepted: ${response.status}`);
    rememberRequest();
    location.replace("/forfragan-tack");
  } catch (problem) {
    console.error(problem);
    error.hidden = false;
    setSending(false);
  }
}

/* ---------- Start ---------- */

orderForm.noValidate = true; // our Swedish error lines replace the browser's bubbles

for (const field of orderFields) {
  // Check when the visitor leaves a filled-in field, then let the error go as soon as it is fixed.
  field.addEventListener("change", () => updateError(field));
  field.addEventListener("input", () => {
    if (field.getAttribute("aria-invalid") === "true") updateError(field);
  });
}

orderForm.addEventListener("submit", (event) => {
  if (isRequest) orderForm.elements.onskemal.value = orderForm.elements.onskemal.value.trim();
  orderFields.forEach(updateError);
  const firstFailed = orderFields.find((field) => !field.validity.valid);
  if (firstFailed) {
    event.preventDefault();
    firstFailed.focus();
    return;
  }
  if (!isRequest) { // the withdrawal form is sent the ordinary way
    setSending(true);
    return;
  }
  event.preventDefault();
  sendRequest();
});

// Only the button sends a request. Enter in the email field moves on to the text box.
if (isRequest) {
  orderForm.elements.epost.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    orderForm.elements.onskemal.focus();
  });
}

// Coming back with the browser's back button must not leave the button stuck.
window.addEventListener("pageshow", () => setSending(false));

if (isRequest) startRequest().catch(console.error);
