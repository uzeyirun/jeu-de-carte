/**
 * Fichier modèles — Types fondamentaux, Carte, Joueur, tris et classe Jeu.
 */

// ── Types ──
export const Couleur = {
  Coeur: "Cœur", Carreau: "Carreau", Trefle: "Trèfle", Pique: "Pique", Atout: "Atout", Aucune: "Aucune",
} as const;
export type Couleur = typeof Couleur[keyof typeof Couleur];

export const SUIT_SYMBOLS: Record<string, string> = {
  [Couleur.Coeur]: "♥", [Couleur.Carreau]: "♦", [Couleur.Trefle]: "♣", [Couleur.Pique]: "♠", [Couleur.Atout]: "★", [Couleur.Aucune]: "☆",
};

export function isRed(c: Couleur): boolean { return c === Couleur.Coeur || c === Couleur.Carreau; }

export const Valeur = {
  Joker: -1, Excuse: 0, Deux: 2, Trois: 3, Quatre: 4, Cinq: 5, Six: 6, Sept: 7, Huit: 8, Neuf: 9, Dix: 10,
  Valet: 11, Cavalier: 12, Dame: 13, Roi: 14, As: 15, Atout: 100,
} as const;
export type Valeur = typeof Valeur[keyof typeof Valeur];

// ── Carte ──
export class Carte {
  public readonly valeur: Valeur; public readonly nom: string; public readonly couleur: Couleur;
  constructor(valeur: Valeur, nom: string, couleur: Couleur) { this.valeur = valeur; this.nom = nom; this.couleur = couleur; }
  toString(): string {
    if (this.couleur === Couleur.Aucune) return `[${this.nom}]`;
    if (this.couleur === Couleur.Atout) return `[Atout ${this.nom}]`;
    return `${this.nom} de ${this.couleur}`;
  }
  get symbol(): string { return SUIT_SYMBOLS[this.couleur] ?? ""; }
  get red(): boolean { return isRed(this.couleur); }
  toJSON(): { valeur: number; nom: string; couleur: string } { return { valeur: this.valeur, nom: this.nom, couleur: this.couleur }; }
  static fromJSON(data: { valeur: number; nom: string; couleur: string }): Carte { return new Carte(data.valeur as Valeur, data.nom, data.couleur as Couleur); }
}

// ── Joueur ──
export class Joueur {
  main: Carte[] = []; score = 0; public readonly nom: string;
  constructor(nom: string) { this.nom = nom; }
  recevoirCarte(c: Carte): void { this.main.push(c); }
  viderMain(): void { this.main = []; }
  aDesCartes(): boolean { return this.main.length > 0; }
  jouerCarte(index = 0): Carte | null {
    if (index >= 0 && index < this.main.length) return this.main.splice(index, 1)[0];
    return null;
  }
  toJSON(): { nom: string; score: number; main: ReturnType<Carte["toJSON"]>[] } { return { nom: this.nom, score: this.score, main: this.main.map((c: Carte) => c.toJSON()) }; }
  static fromJSON(data: { nom: string; score: number; main: any[] }): Joueur {
    const j = new Joueur(data.nom); j.score = data.score; j.main = data.main.map((c: any) => Carte.fromJSON(c)); return j;
  }
}

// ── Algorithmes de Tri ──
export function triParInsertion(cartes: Carte[], comparateur: (a: Carte, b: Carte) => number): Carte[] {
  for (let i = 1; i < cartes.length; i++) {
    const courant = cartes[i]; let j = i - 1;
    while (j >= 0 && comparateur(cartes[j], courant) > 0) { cartes[j + 1] = cartes[j]; j--; }
    cartes[j + 1] = courant;
  }
  return cartes;
}

export function triABulles(cartes: Carte[], comparateur: (a: Carte, b: Carte) => number): Carte[] {
  let echangeFait = true;
  while (echangeFait) {
    echangeFait = false;
    for (let i = 0; i < cartes.length - 1; i++) {
      if (comparateur(cartes[i], cartes[i + 1]) > 0) { const temp = cartes[i]; cartes[i] = cartes[i + 1]; cartes[i + 1] = temp; echangeFait = true; }
    }
  }
  return cartes;
}

const ORDRE_COULEURS: Record<string, number> = { [Couleur.Pique]: 0, [Couleur.Coeur]: 1, [Couleur.Carreau]: 2, [Couleur.Trefle]: 3, [Couleur.Atout]: 4, [Couleur.Aucune]: 5 };
export function comparateurCouleurPuisValeur(a: Carte, b: Carte): number {
  const dC = (ORDRE_COULEURS[a.couleur] ?? 99) - (ORDRE_COULEURS[b.couleur] ?? 99);
  if (dC !== 0) return dC; return a.valeur - b.valeur;
}
export function comparateurValeur(a: Carte, b: Carte): number { return a.valeur - b.valeur; }

// ── Paquets ──
export function creerPaquet32(): Carte[] {
  const couleurs = [Couleur.Coeur, Couleur.Carreau, Couleur.Trefle, Couleur.Pique];
  const valeurs: [Valeur, string][] = [[Valeur.Sept, "7"], [Valeur.Huit, "8"], [Valeur.Neuf, "9"], [Valeur.Dix, "10"], [Valeur.Valet, "Valet"], [Valeur.Dame, "Dame"], [Valeur.Roi, "Roi"], [Valeur.As, "As"]];
  const p: Carte[] = []; for (const c of couleurs) for (const [v, n] of valeurs) p.push(new Carte(v, n, c)); return p;
}
export function creerPaquet52(): Carte[] {
  const couleurs = [Couleur.Coeur, Couleur.Carreau, Couleur.Trefle, Couleur.Pique];
  const valeurs: [Valeur, string][] = [[Valeur.Deux, "2"], [Valeur.Trois, "3"], [Valeur.Quatre, "4"], [Valeur.Cinq, "5"], [Valeur.Six, "6"], [Valeur.Sept, "7"], [Valeur.Huit, "8"], [Valeur.Neuf, "9"], [Valeur.Dix, "10"], [Valeur.Valet, "V"], [Valeur.Dame, "D"], [Valeur.Roi, "R"], [Valeur.As, "A"]];
  const p: Carte[] = []; for (const c of couleurs) for (const [v, n] of valeurs) p.push(new Carte(v, n, c)); return p;
}
/** Crée un paquet de 54 cartes (52 cartes standard + 2 Jokers) */
export function creerPaquet54(): Carte[] {
  const p = creerPaquet52();
  p.push(new Carte(Valeur.Joker, "Joker Rouge", Couleur.Aucune));
  p.push(new Carte(Valeur.Joker, "Joker Noir", Couleur.Aucune));
  return p;
}
export function creerPaquet78(): Carte[] {
  const couleurs = [Couleur.Coeur, Couleur.Carreau, Couleur.Trefle, Couleur.Pique];
  const valeurs: [Valeur, string][] = [[Valeur.Deux, "1"], [Valeur.Deux, "2"], [Valeur.Trois, "3"], [Valeur.Quatre, "4"], [Valeur.Cinq, "5"], [Valeur.Six, "6"], [Valeur.Sept, "7"], [Valeur.Huit, "8"], [Valeur.Neuf, "9"], [Valeur.Dix, "10"], [Valeur.Valet, "V"], [Valeur.Cavalier, "C"], [Valeur.Dame, "D"], [Valeur.Roi, "R"]];
  const p: Carte[] = []; for (const c of couleurs) for (const [v, n] of valeurs) p.push(new Carte(v, n, c));
  for (let n = 1; n <= 21; n++) p.push(new Carte(Valeur.Atout, String(n), Couleur.Atout));
  p.push(new Carte(Valeur.Excuse, "★", Couleur.Aucune)); return p;
}

// ── Classe Mère abstraite (Héritage) ──
export interface ActionReplay { joueur: number; type: "jouer" | "prendre" | "passer" | "ecarter" | "distribuer" | "info"; carte?: { nom: string; couleur: string }; message: string; }

export abstract class Jeu {
  protected joueurs: Joueur[]; protected el: HTMLElement; protected retourMenu: () => void; protected historique: ActionReplay[] = [];
  constructor(el: HTMLElement, noms: string[], retourMenu: () => void) { this.el = el; this.retourMenu = retourMenu; this.joueurs = noms.map(n => new Joueur(n)); }
  abstract creerPaquet(): Carte[]; abstract demarrer(): Promise<void>; abstract reprendre(): Promise<void>; abstract obtenirType(): string; abstract obtenirEtat(): object; abstract restaurerEtat(etat: object): void;
  protected melanger<T>(arr: T[]): T[] { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const temp = arr[i]; arr[i] = arr[j]; arr[j] = temp; } return arr; }
  protected distribuer(paquet: Carte[], joueurs: Joueur[], pattern: number[], premier = 0): void {
    for (const nb of pattern) { for (let k = 0; k < joueurs.length; k++) { const idx = (premier + k) % joueurs.length; for (let c = 0; c < nb && paquet.length > 0; c++) { const carte = paquet.pop(); if (carte) joueurs[idx].recevoirCarte(carte); } } }
  }
  protected trierMain(joueur: Joueur): void { triParInsertion(joueur.main, comparateurCouleurPuisValeur); }
  protected enregistrerAction(action: ActionReplay): void { this.historique.push(action); }
  obtenirHistorique(): ActionReplay[] { return [...this.historique]; }
  protected reinitialiserHistorique(): void { this.historique = []; }
  sauvegarder(): string { return JSON.stringify({ type: this.obtenirType(), date: Date.now(), noms: this.joueurs.map(j => j.nom), joueurs: this.joueurs.map(j => j.toJSON()), historique: this.historique, etat: this.obtenirEtat() }); }
  sauvegarderLocal(): void { localStorage.setItem(`jdc_save_${this.obtenirType()}`, this.sauvegarder()); }
  charger(json: string): void { const data = JSON.parse(json); this.joueurs = data.joueurs.map((j: any) => Joueur.fromJSON(j)); this.historique = data.historique || []; this.restaurerEtat(data.etat); }
  supprimerSauvegarde(): void { localStorage.removeItem(`jdc_save_${this.obtenirType()}`); }
  protected attendre(ms: number): Promise<void> { return new Promise(r => setTimeout(r, ms)); }
}
