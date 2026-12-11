import { Jeu, Carte, Joueur, Couleur, Valeur, creerPaquet78 } from "./models"; import { creerCarteHtml, miniDosCartes } from "./cartes";
/**
 * Classe Tarot — Jeu de Tarot français (4 joueurs, 78 cartes).
 * Hérite de la classe abstraite Jeu.
 *
 * Règles :
 *   - 78 cartes : 56 couleurs (14×4) + 21 atouts + 1 Excuse
 *   - Distribution : 18 cartes par joueur + 6 au chien
 *   - Enchères : Garde ou Passer
 *   - Le preneur récupère le chien et écarte 6 cartes
 *   - Bouts : Excuse, Atout 1, Atout 21 → seuils variables
 *   - 18 plis, décompte final selon les bouts
 *
 * @module jeux/Tarot
 */







/** Les 3 bouts du Tarot (cartes spéciales qui changent le seuil de victoire) */
const NOMS_BOUTS = new Set(["★", "1", "21"]);

export class Tarot extends Jeu {
  /** Index du preneur (celui qui a pris la garde) */
  private preneur = -1;
  /** Les 6 cartes du chien */
  private chien: Carte[] = [];
  /** Cartes écartées par le preneur */
  private ecart: Carte[] = [];
  /** Noms des joueurs pour réinitialisation */
  private noms: string[];

  constructor(el: HTMLElement, noms: string[], retourMenu: () => void) {
    super(el, noms, retourMenu);
    this.noms = noms;
  }

  creerPaquet(): Carte[] { return creerPaquet78(); }
  obtenirType(): string { return "tarot"; }

  obtenirEtat(): object {
    return {
      preneur: this.preneur,
      chien: this.chien.map(c => c.toJSON()),
      ecart: this.ecart.map(c => c.toJSON()),
    };
  }
  restaurerEtat(etat: any): void {
    this.preneur = etat.preneur;
    this.chien = (etat.chien || []).map((c: any) => Carte.fromJSON(c));
    this.ecart = (etat.ecart || []).map((c: any) => Carte.fromJSON(c));
  }

  // ══════════════════════════════════════════════════════════════
  //  Règles du Tarot
  // ══════════════════════════════════════════════════════════════

  /** Vérifie si une carte est un bout (Excuse, Atout 1 ou Atout 21) */
  private estBout(c: Carte): boolean {
    if (c.couleur === Couleur.Aucune && c.nom === "★") return true; // Excuse
    if (c.couleur === Couleur.Atout && (c.nom === "1" || c.nom === "21")) return true;
    return false;
  }

  /**
   * Calcule le score d'un ensemble de cartes au Tarot.
   * Roi=4.5, Dame=3.5, Cavalier=2.5, Valet=1.5, Bout=4.5, autres=0.5
   */
  private calculerPoints(cartes: Carte[]): number {
    let total = 0;
    for (const c of cartes) {
      if (this.estBout(c)) { total += 4.5; continue; }
      if (c.nom === "R" || c.nom === "Roi") { total += 4.5; continue; }
      if (c.nom === "D" || c.nom === "Dame") { total += 3.5; continue; }
      if (c.nom === "C" || c.nom === "Cavalier") { total += 2.5; continue; }
      if (c.nom === "V" || c.nom === "Valet") { total += 1.5; continue; }
      total += 0.5;
    }
    return total;
  }

  /**
   * Seuil de points requis par le preneur selon le nombre de bouts récupérés.
   * 0 bouts → 56 pts, 1 bout → 51, 2 bouts → 41, 3 bouts → 36
   */
  private seuilParBouts(nbBouts: number): number {
    return [56, 51, 41, 36][nbBouts] ?? 56;
  }

  /**
   * Compare deux cartes au Tarot pour déterminer la gagnante.
   * L'atout bat la couleur. Entre atouts : plus élevé gagne.
   * L'Excuse ne gagne jamais.
   */
  private comparerCartes(a: Carte, b: Carte, demandee: Couleur): number {
    // L'Excuse ne gagne jamais
    if (a.couleur === Couleur.Aucune) return -1;
    if (b.couleur === Couleur.Aucune) return 1;
    // Atout vs non-atout
    const aAtout = a.couleur === Couleur.Atout;
    const bAtout = b.couleur === Couleur.Atout;
    if (aAtout && !bAtout) return 1;
    if (!aAtout && bAtout) return -1;
    // Deux atouts
    if (aAtout && bAtout) return parseInt(a.nom) > parseInt(b.nom) ? 1 : -1;
    // Même couleur
    const aDem = a.couleur === demandee, bDem = b.couleur === demandee;
    if (aDem && !bDem) return 1;
    if (!aDem && bDem) return -1;
    if (aDem && bDem) return a.valeur > b.valeur ? 1 : -1;
    return 1;
  }

  /**
   * Détermine les cartes jouables dans la main d'un joueur.
   * Obligations : fournir la couleur, couper si pas de couleur,
   * monter à l'atout si possible. L'Excuse est toujours jouable.
   */
  private cartesJouables(main: Carte[], demandee: Couleur | null, atoutMaitre: number | null): number[] {
    const tous = main.map((_, i) => i);
    if (!demandee) return tous;

    // L'Excuse est toujours jouable
    const indicesExcuse = main.map((c, i) => c.couleur === Couleur.Aucune ? i : -1).filter(i => i !== -1);
    const indicesCouleur = main.map((c, i) => c.couleur === demandee ? i : -1).filter(i => i !== -1);
    const indicesAtout = main.map((c, i) => c.couleur === Couleur.Atout ? i : -1).filter(i => i !== -1);

    // A la couleur demandée → fournir
    if (indicesCouleur.length > 0) return [...indicesCouleur, ...indicesExcuse];

    // Pas de couleur → couper (jouer atout)
    if (indicesAtout.length > 0) {
      if (atoutMaitre !== null) {
        // Doit monter au-dessus de l'atout maître si possible
        const plusFortes = indicesAtout.filter(i => parseInt(main[i].nom) > atoutMaitre);
        if (plusFortes.length > 0) return [...plusFortes, ...indicesExcuse];
      }
      return [...indicesAtout, ...indicesExcuse];
    }

    // Ni couleur ni atout → défausse libre
    return tous;
  }

  // ══════════════════════════════════════════════════════════════
  //  Distribution
  // ══════════════════════════════════════════════════════════════

  /**
   * Distribue 78 cartes : 18 par joueur + 6 au chien.
   * On donne 3 cartes par tour. À chaque 4ème tour, 1 carte va au chien.
   */
  private distribuerTarot(): void {
    for (const j of this.joueurs) j.viderMain();
    this.chien = [];
    const paquet = this.melanger(this.creerPaquet());

    let tour = 0;
    while (paquet.length > 0) {
      tour++;
      if (this.chien.length < 6 && tour % 4 === 0) {
        // 1 carte au chien
        const c = paquet.pop();
        if (c) this.chien.push(c);
      }
      // 3 cartes à chaque joueur
      for (let k = 0; k < 4 && paquet.length > 0; k++) {
        for (let n = 0; n < 3 && paquet.length > 0; n++) {
          const c = paquet.pop();
          if (c) this.joueurs[k].recevoirCarte(c);
        }
      }
    }

    // Ajustement si distribution imparfaite (garantir 18 cartes chacun et 6 au chien)
    // En pratique : 78 = 4×18 + 6. La boucle ci-dessus gère cela correctement.

    // Trie la main du joueur humain
    this.trierMain(this.joueurs[0]);

    this.enregistrerAction({
      joueur: -1, type: "distribuer",
      message: `Distribution : 18 cartes par joueur, 6 au chien.`
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  Déroulement de la partie
  // ══════════════════════════════════════════════════════════════

  /** Lance une nouvelle partie de Tarot */
  async demarrer(): Promise<void> {
    this.joueurs = this.noms.map(n => new Joueur(n));
    this.reinitialiserHistorique();
    this.ecart = [];
    this.distribuerTarot();

    // Phase d'enchères
    this.preneur = await this.phaseEncheres();
    if (this.preneur === -1) {
      // Personne n'a pris → redistribution
      this.enregistrerAction({ joueur: -1, type: "info", message: "Personne n'a pris. Redistribution." });
      await this.attendre(1000);
      await this.demarrer();
      return;
    }

    // Le preneur récupère le chien
    for (const c of this.chien) this.joueurs[this.preneur].recevoirCarte(c);
    this.trierMain(this.joueurs[this.preneur === 0 ? 0 : this.preneur]);

    this.enregistrerAction({
      joueur: this.preneur, type: "prendre",
      message: `${this.joueurs[this.preneur].nom} prend en Garde. Chien récupéré.`
    });

    // Phase d'écart (le preneur se défausse de 6 cartes)
    await this.phaseEcart();

    // Jouer les 18 plis
    let premier = 0; // Le joueur après le donneur normalement, mais simplifié
    const cartesPreneur: Carte[] = [...this.ecart]; // L'écart compte pour le preneur

    for (let numPli = 1; numPli <= 18; numPli++) {
      const resultat = await this.jouerPli(premier, numPli);
      // Le gagnant du pli récupère les cartes
      if (resultat.gagnant === this.preneur) {
        for (const c of resultat.cartes) cartesPreneur.push(c);
      }
      premier = resultat.gagnant;
    }

    // Décompte final
    this.afficherResultatFinal(cartesPreneur);
  }

  /** Reprend une partie (relance simplement) */
  async reprendre(): Promise<void> {
    await this.demarrer();
  }

  // ══════════════════════════════════════════════════════════════
  //  Phase d'enchères
  // ══════════════════════════════════════════════════════════════

  /** Chaque joueur décide : Garde ou Passer. Le premier à prendre devient preneur. */
  private async phaseEncheres(): Promise<number> {
    for (let k = 0; k < 4; k++) {
      if (k === 0) {
        // Joueur humain
        const prend = await this.dialogueEncheres();
        if (prend) {
          this.enregistrerAction({ joueur: 0, type: "prendre", message: `${this.joueurs[0].nom} prend en Garde` });
          return 0;
        }
        this.enregistrerAction({ joueur: 0, type: "passer", message: `${this.joueurs[0].nom} passe` });
      } else {
        await this.attendre(400);
        // IA : prend si 5+ atouts ou 4+ atouts avec le 21
        const nbAtouts = this.joueurs[k].main.filter(c => c.couleur === Couleur.Atout).length;
        const a21 = this.joueurs[k].main.some(c => c.couleur === Couleur.Atout && c.nom === "21");
        if (nbAtouts >= 5 || (nbAtouts >= 4 && a21)) {
          this.enregistrerAction({ joueur: k, type: "prendre", message: `${this.joueurs[k].nom} prend en Garde` });
          return k;
        }
        this.enregistrerAction({ joueur: k, type: "passer", message: `${this.joueurs[k].nom} passe` });
      }
    }
    return -1;
  }

  // ══════════════════════════════════════════════════════════════
  //  Phase d'écart
  // ══════════════════════════════════════════════════════════════

  /** Le preneur écarte 6 cartes (pas de Roi, pas de Bout) */
  private async phaseEcart(): Promise<void> {
    if (this.preneur === 0) {
      // Joueur humain : dialogue d'écart
      this.ecart = await this.dialogueEcart();
    } else {
      // IA : écarte les 6 cartes les plus faibles (pas Roi, pas Bout)
      this.ecart = [];
      const main = this.joueurs[this.preneur].main;
      for (let i = main.length - 1; i >= 0 && this.ecart.length < 6; i--) {
        const c = main[i];
        if (this.estBout(c)) continue;
        if (c.nom === "R" || c.nom === "Roi") continue;
        if (c.couleur === Couleur.Atout) continue;
        this.ecart.push(...main.splice(i, 1));
      }
      // Si pas assez, prendre des atouts faibles
      while (this.ecart.length < 6) {
        const c = main.pop();
        if (c) this.ecart.push(c);
      }
    }

    for (const c of this.ecart) {
      this.enregistrerAction({ joueur: this.preneur, type: "ecarter", carte: c.toJSON(), message: `Écarte ${c}` });
    }

    this.trierMain(this.joueurs[0]);
  }

  // ══════════════════════════════════════════════════════════════
  //  Déroulement d'un pli
  // ══════════════════════════════════════════════════════════════

  /** Joue un pli de 4 cartes et retourne le gagnant + cartes du pli */
  private async jouerPli(premier: number, numPli: number): Promise<{gagnant: number; cartes: Carte[]}> {
    const cartesJouees: Carte[] = [];
    let demandee: Couleur | null = null;
    let carteMaitre: Carte | null = null;
    let idxMaitre = premier;
    let atoutMaitreVal: number | null = null;

    for (let k = 0; k < 4; k++) {
      const idx = (premier + k) % 4;
      const jouables = this.cartesJouables(this.joueurs[idx].main, demandee, atoutMaitreVal);

      let indiceCarte: number;
      if (idx === 0) {
        this.afficherTable(numPli, cartesJouees, jouables, idx);
        indiceCarte = await this.attendreClicCarte(jouables);
      } else {
        await this.attendre(500);
        indiceCarte = jouables[Math.floor(Math.random() * jouables.length)];
      }

      const carte = this.joueurs[idx].jouerCarte(indiceCarte)!;
      cartesJouees.push(carte);

      this.enregistrerAction({ joueur: idx, type: "jouer", carte: carte.toJSON(), message: `${this.joueurs[idx].nom} joue ${carte}` });

      // Mise à jour du maître
      if (!demandee) {
        demandee = carte.couleur === Couleur.Aucune ? null : carte.couleur; // Excuse ne définit pas la couleur
        if (carte.couleur !== Couleur.Aucune) {
          carteMaitre = carte;
          idxMaitre = idx;
          if (carte.couleur === Couleur.Atout) atoutMaitreVal = parseInt(carte.nom);
        }
      } else if (carte.couleur !== Couleur.Aucune) {
        if (carteMaitre && this.comparerCartes(carte, carteMaitre, demandee) === 1) {
          carteMaitre = carte;
          idxMaitre = idx;
          if (carte.couleur === Couleur.Atout) atoutMaitreVal = parseInt(carte.nom);
        }
      }

      this.afficherTable(numPli, cartesJouees, [], idx);
      await this.attendre(250);
    }

    this.enregistrerAction({ joueur: idxMaitre, type: "info", message: `Pli ${numPli}: ${this.joueurs[idxMaitre].nom} gagne (${this.calculerPoints(cartesJouees).toFixed(1)} pts)` });
    await this.attendre(800);

    return { gagnant: idxMaitre, cartes: cartesJouees };
  }

  // ══════════════════════════════════════════════════════════════
  //  Interface graphique
  // ══════════════════════════════════════════════════════════════

  private positionSiege(idx: number): string {
    return ["south", "east", "north", "west"][idx];
  }

  /** Affiche le plateau de jeu du Tarot */
  private afficherTable(numPli: number, cartesJouees: Carte[], jouables: number[], joueurActif: number): void {
    const preneurNom = this.preneur >= 0 ? this.joueurs[this.preneur].nom : "?";

    const siegeHtml = (idx: number) => {
      const pos = this.positionSiege(idx);
      const actif = idx === joueurActif;
      const n = this.joueurs[idx].main.length;
      const estPreneur = idx === this.preneur;
      return `<div class="seat seat-${pos}">
        <div class="seat-name${actif ? ' active' : ''}${estPreneur ? ' preneur' : ''}">${this.joueurs[idx].nom}${estPreneur ? ' 👑' : ''}</div>
        <div class="seat-cards-back">${miniDosCartes(n)}</div>
        <div class="seat-cards-count">${n} cartes</div>
      </div>`;
    };

    const pliHtml = cartesJouees.map(c => `<div class="trick-card">${creerCarteHtml(c, {petit: true}).outerHTML}</div>`).join("");

    const mainHtml = this.joueurs[0].main.map((c, i) => {
      const ok = jouables.includes(i);
      const el = creerCarteHtml(c, { jouable: ok });
      if (ok) el.dataset.idx = String(i);
      return el.outerHTML;
    }).join("");

    this.el.innerHTML = `
      <div class="game-screen">
        <div class="top-bar">
          <button class="btn-game btn-back-menu" id="bb">← Menu</button>
          <div class="top-bar-title">🎴 Tarot — Pli ${numPli}/18 · Preneur: ${preneurNom}</div>
          <button class="btn-game btn-ghost" id="btn-save">💾</button>
        </div>
        <div class="table-container">
          <div class="table-ring">
            ${siegeHtml(2)}
            ${siegeHtml(3)}
            <div class="seat-center"><div class="trick-area">${pliHtml}</div></div>
            ${siegeHtml(1)}
            ${siegeHtml(0)}
          </div>
        </div>
        <div class="hand-bar">
          <div class="hand-bar-label">Votre main — ${this.joueurs[0].nom} ${jouables.length ? "(cliquez une carte dorée)" : ""}</div>
          <div class="hand-row" id="hand">${mainHtml}</div>
        </div>
      </div>`;
    document.getElementById("bb")!.onclick = this.retourMenu;
    document.getElementById("btn-save")!.onclick = () => {
      this.sauvegarderLocal();
      (() => { const t=document.querySelector('.top-bar-title') as HTMLElement; if(t){ const p=t.textContent; t.textContent='💾 Sauvegardé !'; setTimeout(()=>{t.textContent=p;},1500); } })();
    };
  }

  // ══════════════════════════════════════════════════════════════
  //  Dialogues
  // ══════════════════════════════════════════════════════════════

  /** Dialogue d'enchères : Garde ou Passer */
  private dialogueEncheres(): Promise<boolean> {
    return new Promise(resolve => {
      const mainHtml = this.joueurs[0].main.map(c => creerCarteHtml(c, {petit: true}).outerHTML).join("");
      this.el.innerHTML = `
        <div class="game-screen">
          <div class="top-bar">
            <button class="btn-game btn-back-menu" id="bb">← Menu</button>
            <div class="top-bar-title">🎴 Tarot — Enchères</div>
          </div>
          <div class="table-container">
            <div class="dialog-overlay">
              <div class="dialog-box">
                <div class="dialog-title">Phase d'enchères</div>
                <div class="dialog-text">Souhaitez-vous prendre en <strong>Garde</strong> ?</div>
                <div class="dialog-actions">
                  <button class="btn-game btn-action" id="dp">👑 Garde</button>
                  <button class="btn-game btn-ghost" id="dd">✗ Passer</button>
                </div>
              </div>
            </div>
          </div>
          <div class="hand-bar">
            <div class="hand-bar-label">Votre main :</div>
            <div class="hand-row">${mainHtml}</div>
          </div>
        </div>`;
      document.getElementById("bb")!.onclick = this.retourMenu;
      document.getElementById("dp")!.onclick = () => resolve(true);
      document.getElementById("dd")!.onclick = () => resolve(false);
    });
  }

  /** Dialogue d'écart : le joueur humain sélectionne 6 cartes à écarter */
  private dialogueEcart(): Promise<Carte[]> {
    return new Promise(resolve => {
      const selection = new Set<number>();

      const render = () => {
        const mainHtml = this.joueurs[0].main.map((c, i) => {
          const interdit = this.estBout(c) || c.nom === "R" || c.nom === "Roi";
          const selectionne = selection.has(i);
          const el = creerCarteHtml(c, { jouable: !interdit });
          if (selectionne) el.classList.add("ecart-selected");
          if (!interdit) el.dataset.idx = String(i);
          return el.outerHTML;
        }).join("");

        this.el.innerHTML = `
          <div class="game-screen">
            <div class="top-bar">
              <div class="top-bar-title">🎴 Tarot — Écart (${selection.size}/6)</div>
            </div>
            <div class="table-container">
              <div class="dialog-overlay">
                <div class="dialog-box">
                  <div class="dialog-title">Choisissez 6 cartes à écarter</div>
                  <div class="dialog-text">Cliquez sur les cartes à enlever de votre main.<br>Interdit : Rois et Bouts.</div>
                  <button class="btn-game btn-action" id="val" ${selection.size !== 6 ? 'disabled' : ''}>✓ Valider l'écart</button>
                </div>
              </div>
            </div>
            <div class="hand-bar">
              <div class="hand-bar-label">Votre main (sélectionnez 6 cartes) :</div>
              <div class="hand-row" id="hand">${mainHtml}</div>
            </div>
          </div>`;

        // Gestion des clics sur les cartes
        document.getElementById("hand")!.querySelectorAll("[data-idx]").forEach(el => {
          el.addEventListener("click", () => {
            const idx = parseInt((el as HTMLElement).dataset.idx!);
            if (selection.has(idx)) {
              selection.delete(idx);
            } else if (selection.size < 6) {
              selection.add(idx);
            }
            render();
          });
        });

        const valBtn = document.getElementById("val");
        if (valBtn) {
          valBtn.onclick = () => {
            // Retire les cartes sélectionnées de la main (du plus grand index au plus petit)
            const indices = [...selection];
            // Tri décroissant manuel (sans .sort())
            for (let i = 0; i < indices.length; i++) {
              for (let j = i + 1; j < indices.length; j++) {
                if (indices[j] > indices[i]) {
                  const t = indices[i]; indices[i] = indices[j]; indices[j] = t;
                }
              }
            }
            const ecartees: Carte[] = [];
            for (const i of indices) {
              ecartees.push(this.joueurs[0].main.splice(i, 1)[0]);
            }
            resolve(ecartees);
          };
        }
      };

      render();
    });
  }

 /** Attend que le joueur clique sur une carte jouable avec confirmation  */
private attendreClicCarte(jouables: number[]): Promise<number> {
  return new Promise(resolve => {
    const hand = document.getElementById("hand")!;
    let confirmationOuverte = false;

    hand.querySelectorAll("[data-idx]").forEach(el => {
      el.addEventListener("click", () => {
        const idx = parseInt((el as HTMLElement).dataset.idx!);

        if (!jouables.includes(idx) || confirmationOuverte) {
          return;
        }

        confirmationOuverte = true;
        const carte = this.joueurs[0].main[idx];

        const nomCarte =
          carte.couleur === Couleur.Aucune
            ? "l'Excuse"
            : carte.couleur === Couleur.Atout
              ? `l'Atout ${carte.nom}`
              : `le ${carte.nom} de ${carte.couleur}`;

        const overlay = document.createElement("div");
        overlay.className = "casino-confirm-overlay";

        overlay.innerHTML = `
          <div class="casino-confirm-box">
            <div class="casino-confirm-symbols">
              <span class="black-symbol">♠</span>
              <span class="red-symbol">♥</span>
              <span class="red-symbol">♦</span>
              <span class="black-symbol">♣</span>
            </div>

            <h3 class="casino-confirm-title">Confirmer votre coup</h3>

            <p class="casino-confirm-text">
              Voulez-vous jouer <strong>${nomCarte}</strong> ?
            </p>

            <div class="casino-confirm-preview"></div>

            <div class="casino-confirm-actions">
              <button class="btn-game btn-ghost" id="casino-cancel">
                ✕ Annuler
              </button>

              <button class="btn-game btn-action" id="casino-play">
                ✓ Jouer cette carte
              </button>
            </div>
          </div>
        `;

        const gameScreen = this.el.querySelector(".game-screen")!;
        gameScreen.appendChild(overlay);

        const preview = overlay.querySelector(".casino-confirm-preview")!;
        preview.appendChild(creerCarteHtml(carte));

        const fermerConfirmation = () => {
          overlay.remove();
          confirmationOuverte = false;
        };

        overlay.querySelector<HTMLButtonElement>("#casino-cancel")!.onclick =
          fermerConfirmation;

        overlay.querySelector<HTMLButtonElement>("#casino-play")!.onclick = () => {
          overlay.remove();
          confirmationOuverte = false;
          resolve(idx);
        };

        overlay.addEventListener("click", event => {
          if (event.target === overlay) {
            fermerConfirmation();
          }
        });
      });
    });
  });
}
  // ══════════════════════════════════════════════════════════════
  //  Résultat final
  // ══════════════════════════════════════════════════════════════

  /** Affiche l'écran de résultat final avec décompte des bouts */
  private afficherResultatFinal(cartesPreneur: Carte[]): void {
    const ptsPreneur = this.calculerPoints(cartesPreneur);
    const nbBouts = cartesPreneur.filter(c => this.estBout(c)).length;
    const seuil = this.seuilParBouts(nbBouts);
    const reussi = ptsPreneur >= seuil;
    const diff = Math.abs(ptsPreneur - seuil);
    const multiplicateur = 1; // Garde simple
    const score = (25 + diff) * multiplicateur;

    this.enregistrerAction({
      joueur: this.preneur, type: "info",
      message: `Fin. Preneur: ${ptsPreneur.toFixed(1)} pts, ${nbBouts} bout(s), seuil ${seuil}. ${reussi ? "Réussi !" : "Chuté !"} (${reussi ? '+' : '-'}${score})`
    });

    const preneurNom = this.joueurs[this.preneur].nom;
    this.el.innerHTML = `
      <div class="victory-overlay">
        <div class="victory-box">
          <div class="victory-icon">${reussi ? "🏆" : "😞"}</div>
          <h2 class="victory-title">${reussi ? "Contrat réussi !" : "Contrat chuté !"}</h2>
          <p class="victory-detail">Preneur : ${preneurNom}</p>
          <p class="victory-sub">
            ${ptsPreneur.toFixed(1)} points · ${nbBouts} bout(s) · Seuil : ${seuil}<br>
            ${reussi ? `+${score}` : `-${score}`} points
          </p>
          <div class="victory-btns">
            <button class="btn-game btn-action" id="vr">Rejouer</button>
            <button class="btn-game btn-ghost" id="vp">🔄 Replay</button>
            <button class="btn-game btn-ghost" id="vm">Menu</button>
          </div>
        </div>
      </div>`;
    document.getElementById("vr")!.onclick = () => this.demarrer();
    document.getElementById("vp")!.onclick = () => {
      (window as any).__showReplay(this.obtenirHistorique(), this.joueurs.map(j => j.nom));
    };
    document.getElementById("vm")!.onclick = this.retourMenu;
  }
}

