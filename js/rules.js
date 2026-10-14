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
export function letterDeck(random = Math.random) {
  let remaining = [];
  return () => {
    if (!remaining.length) remaining = [...LETTERS];
    return remaining.splice(Math.floor(random() * remaining.length), 1)[0];
  };
}


export function cleanText(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/gu, " ") : "";
}

export function wordKey(value) {
  return cleanText(value).normalize("NFC").toLocaleUpperCase("es")
    .split("Ñ").map(part => part.normalize("NFD").replace(/\p{M}/gu, "")).join("Ñ");
}


export function validateWord(value, letter) {
  const key = wordKey(value);
  if (!key) return { valid: false, reason: "Campo vacío" };
  if (!key.startsWith(letter)) return { valid: false, reason: "Debe empezar con " + letter };
  if ([...key].length < 2) return { valid: false, reason: "Escribe al menos dos caracteres" };
  return { valid: true, reason: "Coincide con la letra" };
}


export const practicePoints = (value, letter) => validateWord(value, letter).valid ? 10 : 0;


export const secondsLeft = (deadline, now = Date.now()) => Math.max(0, Math.ceil((deadline - now) / 1000));


export function scoreRows(rows, letter) {
  const frequency = new Map();
  const keyOf = row => row.category + "/" + wordKey(row.word);
  for (const row of rows) {
    if (row.rejected || !validateWord(row.word, letter).valid) continue;
    const key = keyOf(row);
    frequency.set(key, (frequency.get(key) ?? 0) + 1);
  }
  return rows.map(row => {
    const verdict = row.rejected ? { valid: false, reason: "Anulada en la revisión" } : validateWord(row.word, letter);
    const repeated = (frequency.get(keyOf(row)) ?? 0) > 1;
    return { ...row, points: !verdict.valid ? 0 : repeated ? 5 : 10,
      reason: !verdict.valid ? verdict.reason : repeated ? "Respuesta repetida" : "Respuesta única" };
  });
}


export function rankPlayers(players) {
  const sorted = [...players].sort((a, b) => b.total - a.total);
  let rank = 0;
  return sorted.map((player, index) => {
    if (player.total !== sorted[index - 1]?.total) rank = index + 1;
    return { ...player, rank };
  });
}
