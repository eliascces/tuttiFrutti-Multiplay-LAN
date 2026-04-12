import { secondsLeft, validateWord } from "./rules.js";
import { createConnection, serverClock } from "./connection.js";
import { entry, finished, home, lobby, review, sheet } from "./views.js";

const view = document.querySelector("#view");
const notice = document.querySelector("#notice");
const inviteCode = new URLSearchParams(location.search).get("sala")?.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6) ?? "";
let active = inviteCode ? "join" : "home";
let room;
let network = { addresses: [] };
fetch("/api/info").then(response => response.json()).then(info => {
  network = info;
  if (active === "lobby") render();
}).catch(() => {});
function invitation() {
  const url = new URL(location.origin);
  if (["127.0.0.1", "localhost"].includes(url.hostname) && network.addresses.length) url.hostname = network.addresses[0];
  url.searchParams.set("sala", room.code);
  return url.href;
}
let connectionStatus = "idle";
let draftVersion = 0;
const clock = serverClock();
const connection = createConnection({ onPacket: receive, onStatus: state => { connectionStatus = state; } });

function receive(packet) {
  if (packet.type === "state") {
    const previousId = room?.round?.id;
    room = packet;
    clock.sync(packet.now);
    const next = packet.stage;
    if (active !== next || previousId !== packet.round?.id) show(next);
    else if (next !== "playing") render();
  }
  if (packet.type === "saved" && active === "playing" && packet.roundId === room.round.id && packet.requestId === draftVersion) {
    const feedback = document.querySelector("#save-status");
    feedback.textContent = "Respuestas guardadas";
  }
  if (packet.type === "error") {
    const error = document.querySelector("#form-error");
    if (error) error.textContent = packet.message;
    else if (active === "playing") document.querySelector("#save-status").textContent = packet.message;
    else announce(packet.message);
  }
}

function announce(text) { notice.textContent = text; }

function render(focus = false) {
  view.innerHTML = active === "home" ? home() : ["create", "join"].includes(active) ? entry(active === "join", inviteCode) : active === "lobby" ? lobby(room, invitation()) : active === "playing" ? sheet({ ...room, label: "Ronda" }) : active === "review" ? review(room) : active === "finished" ? finished(room) : "";
  updateClock();
  if (focus) view.querySelector("[data-title]")?.focus({ preventScroll: true });
}

function setWordFeedback(input, letter) {
  const verdict = validateWord(input.value, letter);
  input.setAttribute("aria-invalid", String(Boolean(input.value.trim()) && !verdict.valid));
  document.getElementById(input.getAttribute("aria-describedby")).textContent = input.value.trim() ? verdict.reason : "";
}

document.addEventListener("input", event => {
  const input = event.target;
  if (input.form?.id !== "answers" || active !== "playing") return;
  setWordFeedback(input, room.round.letter);
  const feedback = document.querySelector("#save-status");
  const sent = connection.send({ type: "draft", requestId: ++draftVersion, roundId: room.round.id, answers: answersSnapshot() });
  feedback.textContent = sent ? "Guardando…" : "Sin conexión. Respuestas pendientes.";
});

function answersSnapshot() {
  const form = document.querySelector("#answers");
  return form ? Object.fromEntries(new FormData(form)) : {};
}

function closeRound() {
  if (!room || active !== "playing") return;
  if (!connection.send({ type: "stop", roundId: room.round.id, answers: answersSnapshot() })) announce("No hay conexión con la sala.");
}

function updateClock() {
  const timer = document.querySelector("#timer");
  if (!timer || !room?.round) return;
  const remaining = secondsLeft(room.round.deadline, clock.now());
  const text = Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0");
  if (timer.textContent !== text) timer.textContent = text;
  timer.closest(".timer").classList.toggle("urgent", remaining <= 15);
}
setInterval(updateClock, 200);

function show(next) {
  active = next;
  announce("");
  render(true);
}

async function copyInvitation() {
  try {
    await navigator.clipboard.writeText(invitation());
    announce("Invitación copiada");
  } catch {
    const anchor = document.querySelector("#share-address");
    if (!anchor) return;
    const selection = window.getSelection();
    const range = new Range();
    range.selectNodeContents(anchor);
    selection.removeAllRanges();
    selection.addRange(range);
    announce("Dirección seleccionada. Cópiala para compartirla.");
  }
}

document.addEventListener("click", event => {
  const control = event.target.closest("[data-action]");
  const action = control?.dataset.action;
  if (action === "home") { connection.leave(); room = null; show("home"); }
  if (action === "create" || action === "join") show(action);
  if (action === "stop") closeRound();
  if (action === "rematch") connection.send({ type: "rematch" });
  if (action === "resolve") connection.send({ type: "resolve", roundId: room.round.id, rowId: control.dataset.id, accept: control.dataset.verdict === "yes" });
  if (action === "advance") connection.send({ type: "advance", roundId: room.round.id });
  if (action === "start") connection.send({ type: "start" });
  if (action === "ready") {
    const ready = !room.players.find(player => player.id === room.self)?.ready;
    if (!connection.send({ type: "ready", ready })) announce("No hay conexión con la sala.");
  }
  if (action === "copy") void copyInvitation();
});
document.addEventListener("submit", event => {
  if (event.target.matches(".challenge-form")) {
    event.preventDefault();
    const values = new FormData(event.target);
    connection.send({ type: "challenge", roundId: room.round.id, rowId: event.target.dataset.id, reason: values.get("reason") });
    return;
  }
  if (event.target.id === "settings-form") {
    event.preventDefault();
    const data = new FormData(event.target);
    if (!connection.send({ type: "configure", categories: data.getAll("categories"), seconds: Number(data.get("seconds")), rounds: Number(data.get("rounds")) })) announce("No hay conexión con la sala.");
    return;
  }
  if (event.target.id !== "entry-form") return;
  event.preventDefault();
  event.target.querySelector("#form-error").textContent = "";
  const data = new FormData(event.target);
  connection.enter({ type: event.target.dataset.kind, name: data.get("name"), code: data.get("code") });
});
render();
