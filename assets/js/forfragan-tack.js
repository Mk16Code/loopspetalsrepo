/* forfragan-tack.html: repeats the request that order.js left in sessionStorage.
   Uses cloneTemplate, findSlot and setText from shop.js. */

function readRequest() {
  try {
    return JSON.parse(sessionStorage.getItem("request"));
  } catch {
    return null;
  }
}

const request = readRequest();
if (request) {
  const view = cloneTemplate("request-template");
  const asked = [request.produkt, request.farg, request.storlek, request.onskemal].filter(Boolean);
  setText(findSlot(view, "number"), request.number);
  setText(findSlot(view, "asked"), asked.join(", "));
  setText(findSlot(view, "email"), request.epost);
  document.getElementById("request-view").append(view);
}
