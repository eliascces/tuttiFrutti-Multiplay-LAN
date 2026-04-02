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
