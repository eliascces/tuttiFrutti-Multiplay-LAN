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


export function entry(join = false, code = "") {
  return `<section class="panel entry">
    <h1 ${title}>${join ? "Unirse a una sala" : "Crear sala"}</h1>
    <p>${join ? "Usa el código que te compartió el anfitrión." : "Elige el nombre que verán los demás jugadores."}</p>
    <form id="entry-form" data-kind="${join ? "join" : "create"}">
      <label>Tu nombre<input name="name" maxlength="24" autocomplete="nickname" placeholder="Ej. Andrea" required></label>
      ${join ? `<label>Código de sala<input name="code" maxlength="6" minlength="6" autocomplete="off" spellcheck="false" autocapitalize="characters" value="${esc(code)}" required></label>` : ""}
      <p class="form-error" id="form-error" role="alert"></p>
      <div class="actions"><button type="submit" class="button primary">${join ? "Unirse" : "Crear sala"}</button><button type="button" class="text-button" data-action="home">Volver</button></div>
    </form>
  </section>`;
}


export function lobby(room, address) {
  return `<section class="panel">
    <h1 ${title}>Sala de espera</h1>
    <div class="invite">
      <div><span>Código de sala</span><strong id="room-code">${esc(room.code)}</strong></div>
      <div><span>Dirección para invitar</span><a id="share-address" href="${esc(address)}">${esc(address)}</a></div>
      <button class="button secondary" data-action="copy">Copiar invitación</button>
    </div>
    <section class="players"><h2>Mesa <small>${room.players.length}/8</small></h2>
      <ul>${room.players.map(player => `<li><span><strong>${esc(player.name)}</strong>${player.id === room.self ? " (tú)" : ""}${player.id === room.host ? " · Anfitrión" : ""}</span><span>${!player.online ? "Sin conexión" : player.ready ? "Listo" : "Preparando"}</span></li>`).join("")}</ul>
      <button class="button secondary" data-action="ready">${room.players.find(player => player.id === room.self)?.ready ? "Marcar como no listo" : "Estoy listo"}</button>
    </section>
    <button class="text-button" data-action="home">Salir de la sala</button>
  </section>`;
}
