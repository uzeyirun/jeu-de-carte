import { Carte, Couleur, SUIT_SYMBOLS, isRed } from "./models";
/**
 * Module de rendu visuel des cartes en HTML — v2 design immersif.
 * @module ui/cartes
 */

/** Crée l'élément DOM d'une carte face visible. */
export function creerCarteHtml(carte: Carte, opts?: {
  jouable?: boolean; petit?: boolean; auClic?: () => void;
}): HTMLElement {
  const el = document.createElement("div");
  el.className = "card" + (opts?.petit ? " card-sm" : "");
  if (opts?.jouable) el.classList.add("playable");
  el.classList.add(isRed(carte.couleur) ? "red" : "blk");
  const sym = SUIT_SYMBOLS[carte.couleur] ?? "";
  el.innerHTML = `
    <div class="card-corner tl"><span class="cv">${carte.nom}</span><span class="cs">${sym}</span></div>
    <div class="cc">${sym}</div>
    <div class="card-corner br"><span class="cv">${carte.nom}</span><span class="cs">${sym}</span></div>`;
  if (opts?.auClic) { el.addEventListener("click", opts.auClic); }
  return el;
}

/** HTML d'un dos de carte. */
export function creerDosCarteHtml(petit = false): string {
  return `<div class="card card-back${petit ? " card-sm" : ""}"><div class="card-back-inner">♠♥♦♣</div></div>`;
}

/**
 * Génère des miniatures de dos (effet éventail) pour un siège.
 * Retourne jusqu'à 5 éléments .mini-back.
 */
export function miniDosCartes(n: number): string {
  const nb = Math.min(n, 5);
  if (nb === 0) return '<span style="font-size:.7rem;opacity:.3">—</span>';
  return Array(nb).fill('<div class="mini-back"></div>').join("");
}

/** Symbole + nom d'une couleur : "♥ Cœur". */
export function couleurSymbole(c: Couleur): string {
  return `${SUIT_SYMBOLS[c] ?? ""} ${c}`;
}
