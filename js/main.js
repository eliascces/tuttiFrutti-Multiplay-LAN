import { createConnection } from "./connection.js";
import { entry, home } from "./views.js";

const view = document.querySelector("#view");
const notice = document.querySelector("#notice");
let active = "home";
let room;
let connectionStatus = "idle";
const connection = createConnection({ onPacket: receive, onStatus: state => { connectionStatus = state; } });

function receive(packet) {
  if (packet.type === "state") { room = packet; show("lobby"); }
  if (packet.type === "error") announce(packet.message);
}

function announce(text) { notice.textContent = text; }

function render(focus = false) {
  view.innerHTML = active === "home" ? home() : active === "create" ? entry() : "";
  if (focus) view.querySelector("[data-title]")?.focus({ preventScroll: true });
}

function show(next) {
  active = next;
  announce("");
  render(true);
}

document.addEventListener("click", event => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "home") { connection.leave(); room = null; show("home"); }
  if (action === "create") show("create");
});
document.addEventListener("submit", event => {
  if (event.target.id !== "entry-form") return;
  event.preventDefault();
  const data = new FormData(event.target);
  connection.enter({ type: event.target.dataset.kind, name: data.get("name"), code: data.get("code") });
});
render();
