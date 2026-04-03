import { createConnection } from "./connection.js";
import { entry, home } from "./views.js";

const view = document.querySelector("#view");
const notice = document.querySelector("#notice");
const inviteCode = new URLSearchParams(location.search).get("sala")?.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6) ?? "";
let active = inviteCode ? "join" : "home";
let room;
let connectionStatus = "idle";
const connection = createConnection({ onPacket: receive, onStatus: state => { connectionStatus = state; } });

function receive(packet) {
  if (packet.type === "state") { room = packet; show("lobby"); }
  if (packet.type === "error") {
    const error = document.querySelector("#form-error");
    if (error) error.textContent = packet.message;
    else announce(packet.message);
  }
}

function announce(text) { notice.textContent = text; }

function render(focus = false) {
  view.innerHTML = active === "home" ? home() : ["create", "join"].includes(active) ? entry(active === "join", inviteCode) : "";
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
  if (action === "create" || action === "join") show(action);
});
document.addEventListener("submit", event => {
  if (event.target.id !== "entry-form") return;
  event.preventDefault();
  event.target.querySelector("#form-error").textContent = "";
  const data = new FormData(event.target);
  connection.enter({ type: event.target.dataset.kind, name: data.get("name"), code: data.get("code") });
});
render();
