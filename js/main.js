import { home } from "./views.js";

const view = document.querySelector("#view");
const notice = document.querySelector("#notice");
let active = "home";
let room;

function announce(text) { notice.textContent = text; }

function render(focus = false) {
  view.innerHTML = active === "home" ? home() : "";
  if (focus) view.querySelector("[data-title]")?.focus({ preventScroll: true });
}

function show(next) {
  active = next;
  announce("");
  render(true);
}

document.addEventListener("click", event => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "home") show("home");
});
render();
