import { CATEGORIES } from "./rules.js";

const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = value => String(value ?? "").replace(/[&<>"']/g, character => entities[character]);
export const categoryLabel = id => CATEGORIES.find(category => category.id === id)?.label ?? id;
const title = 'tabindex="-1" data-title';

export function home() {
  return `<section class="home">
    <div class="home-copy">
      <h1 ${title}>Tutifruti<span>.</span></h1>
      <p>Una letra, varias categorías y el reto de encontrar palabras antes de que se acabe el tiempo.</p>
      <div class="actions home-actions">
        <button class="button primary" data-action="create">Crear sala</button>
        <button class="button secondary" data-action="join">Unirse</button>
        <button class="text-button" data-action="practice">Practicar</button>
      </div>
      <p class="hint">De 2 a 8 jugadores en la misma red. También puedes jugar por tu cuenta.</p>
    </div>
    <figure class="home-art"><img src="/assets/mesa.webp" alt="" fetchpriority="high"></figure>
  </section>`;
}


export function entry(join = false, code = "", name = "") {
  return `<section class="panel entry">
    <h1 ${title}>${join ? "Unirse a una sala" : "Crear sala"}</h1>
    <p>${join ? "Usa el código que te compartió el anfitrión de una sala que aún esté esperando." : "Elige el nombre que verán los demás jugadores."}</p>
    <form id="entry-form" data-kind="${join ? "join" : "create"}">
      <label>Tu nombre<input name="name" maxlength="24" autocomplete="nickname" placeholder="Ej. Andrea" value="${esc(name)}" required></label>
      ${join ? `<label>Código de sala<input name="code" maxlength="6" minlength="6" autocomplete="off" spellcheck="false" autocapitalize="characters" value="${esc(code)}" required></label>` : ""}
      <p class="form-error" id="form-error" role="alert"></p>
      <div class="actions"><button type="submit" class="button primary">${join ? "Unirse" : "Crear sala"}</button><button type="button" class="text-button" data-action="home">Volver</button></div>
    </form>
  </section>`;
}


export function lobby(room, address) {
  return `<section class="panel">
    <h1 ${title}>Sala de espera</h1>
    ${room.rematch ? '<p class="hint">Revancha. Se conservan las reglas de la mesa.</p>' : ""}
    <div class="invite">
      <div><span>Código de sala</span><strong id="room-code">${esc(room.code)}</strong></div>
      <div><span>Enlace para invitar</span><a id="share-address" href="${esc(address)}">${esc(address)}</a></div>
      <button class="button secondary" data-action="copy">Copiar invitación</button>
    </div>
    <div class="lobby-grid"><section class="players"><h2>Mesa <small>${room.players.length}/8</small></h2>
      <ul>${room.players.map(player => `<li><span><strong>${esc(player.name)}</strong>${player.id === room.self ? " (tú)" : ""}${player.id === room.host ? " · Anfitrión" : ""}</span><span>${!player.online ? "Sin conexión" : player.ready ? "Listo" : "Preparando"}</span></li>`).join("")}</ul>
      <button class="button secondary" data-action="ready">${room.players.find(player => player.id === room.self)?.ready ? "Marcar como no listo" : "Estoy listo"}</button>
    </section>
    ${settings(room)}</div>
    <button class="text-button" data-action="home">Salir de la sala</button>
  </section>`;
}


export function categoryChecks(selected) {
  return `<fieldset class="checks"><legend>Categorías</legend><div>${CATEGORIES.map(item => `<label><input type="checkbox" name="categories" value="${item.id}" ${selected.includes(item.id) ? "checked" : ""}>${esc(item.label)}</label>`).join("")}</div></fieldset>`;
}

function settings(room) {
  const { categories, seconds, rounds } = room.settings;
  if (room.host !== room.self) return `<section class="settings"><h2>Reglas de la sala</h2><p>${seconds} s · ${rounds} ${rounds === 1 ? "ronda" : "rondas"}</p><p>${categories.map(id => esc(categoryLabel(id))).join(" · ")}</p></section>`;
  return `<form class="settings" id="settings-form">
    <h2>Ajustes de la mesa</h2>
    <div class="setting-numbers"><label>Segundos por ronda<input type="number" name="seconds" min="30" max="180" required value="${seconds}"></label><label>Rondas<input type="number" name="rounds" min="1" max="8" required value="${rounds}"></label></div>
    ${categoryChecks(categories)}
    <div class="actions"><button type="button" class="button primary" data-action="start" ${room.canStart ? "" : "disabled"}>Iniciar partida</button><button class="button secondary">Guardar ajustes</button></div>
    <p class="hint" id="settings-status">${room.canStart ? "Todos están listos." : "Se necesitan al menos dos personas listas."}</p>
  </form>`;
}


export function sheet({ round, own, canPlay, label }) {
  return `<section class="panel sheet">
    <div class="round-head">
      <div><h1 ${title}>${esc(label)} <span>${round.number}</span></h1><div class="letter"><span>Letra</span><strong>${esc(round.letter)}</strong></div></div>
      <div class="round-tools"><div class="timer"><span>Tiempo</span><strong id="timer">—</strong></div>${canPlay ? '<button class="button stop" data-action="stop">Stop</button>' : ""}</div>
    </div>
    <p id="save-status" class="hint" role="status"></p>
    ${canPlay ? `<form id="answers" class="answers" autocomplete="off">
      ${round.categories.map(id => `<div class="answer-field"><label for="answer-${esc(id)}">${esc(categoryLabel(id))}</label><input id="answer-${esc(id)}" name="${esc(id)}" maxlength="80" enterkeyhint="next" value="${esc(own[id])}" aria-describedby="word-${esc(id)}" placeholder="Escribe una palabra"><span id="word-${esc(id)}" class="word-status"></span></div>`).join("")}
    </form>` : '<p>Estás viendo esta ronda. Podrás participar en la siguiente.</p>'}
    <button class="text-button" data-action="home">Salir</button>
  </section>`;
}


export function review(room) {
  const host = room.host === room.self;
  return `<section class="panel review">
    <h1 ${title}>Respuestas de la ronda ${room.round.number}</h1>
    <p>Letra <strong>${esc(room.round.letter)}</strong> · ${room.stoppedBy ? "Cerrada con Stop" : "Cerrada por tiempo"}</p>
    <div class="review-grid">${room.round.categories.map(category => `<section class="review-group">
      <h2>${esc(categoryLabel(category))}</h2>
      <ul>${room.rows.filter(row => row.category === category).map(row => `<li>
        <div class="answer-line"><div><strong>${esc(row.word || "Sin respuesta")}</strong><span>${esc(room.players.find(player => player.id === row.playerId)?.name)}</span></div><b>${row.points} pts</b></div>
        <p class="hint">${esc(row.reason)}</p>
        ${reviewActions(row, host, room.self)}
      </li>`).join("")}</ul>
    </section>`).join("")}</div>
    <div class="actions">
      ${host ? '<button class="button primary" data-action="advance">Confirmar ronda</button>' : '<p class="hint">El anfitrión confirmará la ronda.</p>'}
      <button class="text-button" data-action="home">Salir</button>
    </div>
  </section>`;
}


function reviewActions(row, host, self) {
  const pending = row.challenge?.status === "pending";
  const label = { pending: "Pendiente", accepted: "Se mantiene", rejected: "Anulada" };
  if (row.challenge) return `<p class="dispute"><b>${label[row.challenge.status]}</b> · ${esc(row.challenge.reason)}</p>${host && pending ? `<div class="actions"><button class="button secondary" data-action="resolve" data-id="${esc(row.id)}" data-verdict="yes">Mantener</button><button class="text-button" data-action="resolve" data-id="${esc(row.id)}" data-verdict="no">Anular</button></div>` : ""}`;
  if (row.playerId === self || row.points === 0) return "";
  return `<details><summary>Impugnar</summary><form class="challenge-form" data-id="${esc(row.id)}"><label>Motivo<input name="reason" maxlength="120" required></label><button class="button secondary">Enviar impugnación</button></form></details>`;
}


export function finished(room) {
  return `<section class="panel standings">
    <h1 ${title}>Clasificación</h1>
    <ol>${room.standings.map(player => `<li><span class="rank">${player.rank}.</span><div><strong>${esc(player.name)}</strong><small>${room.history.map(round => "R" + round.number + " · " + (round.points[player.id] ?? 0) + " pts").join(" / ")}</small></div><b>${player.total} pts</b></li>`).join("")}</ol>
    <div class="actions">${room.host === room.self ? '<button class="button primary" data-action="rematch">Revancha</button>' : '<p class="hint">El anfitrión puede abrir la revancha.</p>'}<button class="text-button" data-action="home">Salir</button></div>
  </section>`;
}


export function practiceMenu(categories) {
  return `<section class="panel entry"><h1 ${title}>Práctica individual</h1>
    <p>Tienes dos minutos por letra. Cada palabra que pase la regla de letra y longitud vale 10 puntos.</p>
    <form id="practice-form">${categoryChecks(categories)}<p class="form-error" id="form-error" role="alert"></p>
      <div class="actions"><button class="button primary">Empezar práctica</button><button type="button" class="text-button" data-action="home">Volver</button></div>
    </form></section>`;
}
export function practiceResult(practice) {
  return `<section class="panel standings"><h1 ${title}>Resultado individual</h1><p>Letra <strong>${esc(practice.round.letter)}</strong> · <strong id="practice-total">${practice.score} puntos</strong></p>
    <ol>${practice.rows.map(row => `<li><span></span><div><strong>${esc(categoryLabel(row.category))}</strong><small>${esc(row.word || "Sin respuesta")} · ${esc(row.reason)}</small></div><b>${row.points} pts</b></li>`).join("")}</ol>
    <div class="actions"><button class="button primary" data-action="practice-again">Jugar otra letra</button><button class="text-button" data-action="practice">Cambiar categorías</button></div>
  </section>`;
}
