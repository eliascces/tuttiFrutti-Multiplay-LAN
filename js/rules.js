export const CATEGORIES = [
    { id: 'name', label: 'Nombre', example: 'Ana' },
    { id: 'surname', label: 'Apellido', example: 'Alvarez' },
    { id: 'place', label: 'Ciudad/País', example: 'Alemania' },
    { id: 'animal', label: 'Animal', example: 'Águila' },
    { id: 'fruit', label: 'Fruta/Verdura', example: 'Aguacate' },
    { id: 'color', label: 'Color', example: 'Azul' },
    { id: 'object', label: 'Objeto', example: 'Armario' },
    { id: 'profession', label: 'Profesión', example: 'Arquitecto' },
    { id: 'movie', label: 'Película/Serie', example: 'Avatar' },
    { id: 'brand', label: 'Marca', example: 'Adidas' }
];


export const DEFAULT_SECONDS = 120;
export const DEFAULT_CATEGORIES = CATEGORIES.slice(0, 6).map(category => category.id);


export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVYZ";
export function pickLetter(random = Math.random) {
  return LETTERS[Math.floor(random() * LETTERS.length)];
}
