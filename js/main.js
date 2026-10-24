import { DEFAULT_CATEGORIES, DEFAULT_SECONDS, letterDeck, practicePoints, secondsLeft, validateWord } from "./rules.js";
import { createConnection, serverClock } from "./connection.js";
import { entry, finished, home, lobby, practiceMenu, practiceResult, review, sheet } from "./views.js";

const view = document.querySelector("#view");
const notice = document.querySelector("#notice");
let inviteCode = new URLSearchParams(location.search).get("sala")?.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6) ?? "";
let active = inviteCode ? "join" : "home";
let room;
const practice = { categories: [...DEFAULT_CATEGORIES], draw: letterDeck(), number: 0 };
function beginPractice() {
  practice.round = { number: ++practice.number, categories: practice.categories, letter: practice.draw(), deadline: Date.now() + DEFAULT_SECONDS * 1000 };
  show("solo");
}
function finishPractice() {
  const answers = answersSnapshot();
  practice.rows = practice.categories.map(category => {
    const word = answers[category];
    const check = validateWord(word, practice.round.letter);
    return { category, word, reason: check.reason, points: practicePoints(word, practice.round.letter) };
  });
  practice.score = practice.rows.reduce((total, row) => total + row.points, 0);
  show("solo-result");
}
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
let draftVersion = 0;
let draftTimer;
let draftPending = false;
let seenReconnection = false;
let settingsDirty = false;
const clock = serverClock();
const connection = createConnection({ onPacket: receive, onStatus: setConnectionStatus });
let remembered = connection.remembered();
const statusLabels = { connecting: "Conectando con la sala…", reconnecting: "Recuperando la conexión…", offline: "Se perdió la conexión con la sala.", online: "Conectado a la sala" };

function setConnectionStatus(state) {
  if (state === "reconnecting") seenReconnection = true;
  const banner = document.querySelector("#connection");
  banner.hidden = state === "idle";
  banner.dataset.state = state;
  banner.textContent = statusLabels[state] ?? "";
  if (state === "offline") {
    const retry = document.createElement("button");
    retry.className = "text-button";
    retry.dataset.action = "retry";
    retry.textContent = "Reintentar conexión";
    banner.append(" ", retry);
  }
}

function receive(packet) {
  if (packet.type === "session") remembered = connection.remembered();
  if (packet.type === "state") {
    const previousId = room?.round?.id;
    const previousHost = room?.host;
    if (JSON.stringify(room?.settings) !== JSON.stringify(packet.settings)) settingsDirty = false;
    room = packet;
    clock.sync(packet.now);
    const next = packet.stage;
    if (active !== next || previousId !== packet.round?.id) show(next);
    else if (next !== "playing") render();
    else if (seenReconnection && draftPending) sendDraft();
    seenReconnection = false;
    if (previousHost && previousHost !== room.host) {
      const host = room.players.find(player => player.id === room.host);
      if (host) announce(host.id === room.self ? "Ahora eres anfitrión de la sala." : host.name + " es el nuevo anfitrión.");
    }
  }
  if (packet.type === "saved" && active === "playing" && packet.roundId === room.round.id && packet.requestId === draftVersion) {
    draftPending = false;
    const feedback = document.querySelector("#save-status");
    feedback.textContent = "Respuestas guardadas";
  }
  if (packet.type === "error") {
    if (packet.requestId === "resume") {
      inviteCode = remembered?.code ?? inviteCode;
      room = null;
      show("join");
    }
    const error = document.querySelector("#form-error");
    if (error) error.textContent = packet.message;
    else if (active === "playing") document.querySelector("#save-status").textContent = packet.message;
    else announce(packet.message);
  }
}

function announce(text) { notice.textContent = text; }

function render(focus = false) {
  const settings = view.querySelector("#settings-form");
  const form = !focus && settingsDirty && active === "lobby" && settings ? settings : null;
  const values = form && new FormData(form);
  const currentField = form?.contains(document.activeElement) ? document.activeElement : null;
  const openChecks = !focus && active === "review"
    ? [...view.querySelectorAll("details[open] .challenge-form")].map(form => [form.dataset.id, form.elements.reason.value])
    : [];
  view.innerHTML = active === "home" ? home() : ["create", "join"].includes(active) ? entry(active === "join", inviteCode, remembered?.name) : active === "lobby" ? lobby(room, invitation()) : active === "playing" ? sheet({ ...room, label: "Ronda" }) : active === "review" ? review(room) : active === "finished" ? finished(room) : active === "practice" ? practiceMenu(practice.categories) : active === "solo" ? sheet({ round: practice.round, own: {}, canPlay: true, label: "Práctica" }) : active === "solo-result" ? practiceResult(practice) : "";
  if (values && view.querySelector("#settings-form")) {
    const refreshed = view.querySelector("#settings-form");
    refreshed.elements.seconds.value = values.get("seconds");
    refreshed.elements.rounds.value = values.get("rounds");
    for (const input of refreshed.querySelectorAll('input[name="categories"]')) input.checked = values.getAll("categories").includes(input.value);
    if (currentField) {
      const replacement = [...refreshed.querySelectorAll("input")].find(input => input.name === currentField.name && (input.type !== "checkbox" || input.value === currentField.value));
      replacement?.focus({ preventScroll: true });
    }
    refreshSettingsAction();
  }
  for (const [id, reason] of openChecks) {
    const restored = view.querySelector('.challenge-form[data-id="' + CSS.escape(id) + '"]');
    if (!restored) continue;
    restored.closest("details").open = true;
    restored.elements.reason.value = reason;
  }
  updateClock();
  if (focus) {
    const destination = view.querySelector(".entry input") ?? view.querySelector("[data-title]");
    destination?.focus({ preventScroll: true });
  }
}

function setWordFeedback(input, letter) {
  const verdict = validateWord(input.value, letter);
  input.setAttribute("aria-invalid", String(Boolean(input.value.trim()) && !verdict.valid));
  document.getElementById(input.getAttribute("aria-describedby")).textContent = input.value.trim() ? verdict.reason : "";
}

function refreshSettingsAction() {
  const start = view.querySelector('[data-action="start"]');
  if (!start) return;
  start.disabled = settingsDirty || !room.canStart;
  view.querySelector("#settings-status").textContent = settingsDirty ? "Guarda los ajustes para iniciar." : room.canStart ? "Todos están listos." : "Se necesitan al menos dos personas listas.";
}

document.addEventListener("input", event => {
  const input = event.target;
  if (input.form?.id === "settings-form") {
    const settings = new FormData(input.form);
    const current = room.settings;
    settingsDirty = Number(settings.get("seconds")) !== current.seconds ||
      Number(settings.get("rounds")) !== current.rounds ||
      settings.getAll("categories").join(",") !== current.categories.join(",");
    refreshSettingsAction();
    return;
  }
  if (input.form?.id !== "answers") return;
  const isSolo = active === "solo";
  setWordFeedback(input, isSolo ? practice.round.letter : room.round.letter);
  if (isSolo) return;
  draftPending = true;
  draftVersion += 1;
  clearTimeout(draftTimer);
  draftTimer = setTimeout(sendDraft, 140);
});

function sendDraft() {
  if (active !== "playing" || !draftPending) return;
  const sent = connection.send({ type: "draft", requestId: draftVersion, roundId: room.round.id, answers: answersSnapshot() });
  document.querySelector("#save-status").textContent = sent ? "Guardando…" : "Sin conexión. Respuestas pendientes.";
}

function answersSnapshot() {
  const form = document.querySelector("#answers");
  return form ? Object.fromEntries(new FormData(form)) : {};
}

function closeRound() {
  if (active === "solo") { finishPractice(); return; }
  if (!room || active !== "playing") return;
  if (!connection.send({ type: "stop", roundId: room.round.id, answers: answersSnapshot() })) announce("No hay conexión con la sala.");
}

function updateClock() {
  const timer = document.querySelector("#timer");
  if (!timer) return;
  const isSolo = active === "solo";
  const round = isSolo ? practice.round : room?.round;
  if (!round) return;
  const remaining = secondsLeft(round.deadline, isSolo ? Date.now() : clock.now());
  if (isSolo && remaining === 0) { finishPractice(); return; }
  const text = Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0");
  if (timer.textContent !== text) timer.textContent = text;
  const timerGroup = timer.closest(".timer");
  timerGroup.classList.toggle("urgent", remaining <= 15);
  const timerLabel = remaining <= 15 ? "Últimos segundos" : "Tiempo";
  if (timerGroup.firstElementChild.textContent !== timerLabel) timerGroup.firstElementChild.textContent = timerLabel;
}
setInterval(updateClock, 200);
window.visualViewport?.addEventListener("resize", () => {
  document.documentElement.classList.toggle("keyboard-open", window.visualViewport.height < window.innerHeight - 120);
});

function show(next) {
  settingsDirty = false;
  clearTimeout(draftTimer);
  draftPending = false;
  window.scrollTo({ top: 0, behavior: "instant" });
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
  if (action === "home") { connection.leave(); room = remembered = null; show("home"); }
  if (action === "create" || action === "join") show(action);
  if (action === "stop") closeRound();
  if (action === "practice") { practice.number = 0; show("practice"); }
  if (action === "practice-again") beginPractice();
  if (action === "rematch") connection.send({ type: "rematch" });
  if (action === "resolve") connection.send({ type: "resolve", roundId: room.round.id, rowId: control.dataset.id, accept: control.dataset.verdict === "yes" });
  if (action === "advance") connection.send({ type: "advance", roundId: room.round.id });
  if (action === "start") connection.send({ type: "start" });
  if (action === "ready") {
    const ready = !room.players.find(player => player.id === room.self)?.ready;
    if (!connection.send({ type: "ready", ready })) announce("No hay conexión con la sala.");
  }
  if (action === "copy") void copyInvitation();
  if (action === "retry") connection.retry();
});
document.addEventListener("keydown", event => {
  if (event.key !== "Enter" || event.isComposing || event.target.form?.id !== "answers") return;
  event.preventDefault();
  const fields = [...event.target.form.querySelectorAll("input")];
  (fields[fields.indexOf(event.target) + 1] ?? view.querySelector(".stop"))?.focus();
});
document.addEventListener("submit", event => {
  if (event.target.id === "answers") { event.preventDefault(); return; }
  if (event.target.id === "practice-form") {
    event.preventDefault();
    const chosen = new FormData(event.target).getAll("categories");
    if (!chosen.length) { event.target.querySelector("#form-error").textContent = "Elige al menos una categoría."; return; }
    practice.categories = chosen;
    beginPractice();
    return;
  }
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
    else if (settingsDirty) view.querySelector("#settings-status").textContent = "Guardando los ajustes…";
    return;
  }
  if (event.target.id !== "entry-form") return;
  event.preventDefault();
  event.target.querySelector("#form-error").textContent = "";
  const data = new FormData(event.target);
  connection.enter({ type: event.target.dataset.kind, name: data.get("name"), code: data.get("code") });
});
render();
connection.restore();
