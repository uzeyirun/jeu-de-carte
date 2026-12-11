import { Jeu, Carte, Joueur, Couleur, creerPaquet32 } from "./models"; import { creerCarteHtml, miniDosCartes, couleurSymbole } from "./cartes";
/**
 * Classe Belote — Jeu de Belote classique (4 joueurs, 32 cartes).
 * Hérite de la classe abstraite Jeu.
 *
 * Règles complètes :
 *   - 4 joueurs en 2 équipes (0+2 vs 1+3)
 *   - Distribution : 3+2 puis retourne, puis 3 (2 pour le preneur)
 *   - Prise en 2 tours
 *   - Obligations : fournir, couper, monter
 *   - Points : valeurs normales et atout différentes
 *   - 10 de der : +10 au dernier pli
 *   - Capot : 252 pts, Dedans : 0/162
 *   - Victoire à 501 points
 *
 * @module jeux/Belote
 */







/** Ordre de force des cartes HORS atout */
const ORDRE_NORMAL = ["7","8","9","Valet","Dame","Roi","10","As"];
/** Ordre de force des cartes A L'ATOUT */
const ORDRE_ATOUT = ["7","8","Dame","Roi","10","As","9","Valet"];
/** Points par carte hors atout */
const POINTS_NORMAL: Record<string,number> = {"7":0,"8":0,"9":0,"Valet":2,"Dame":3,"Roi":4,"10":10,"As":11};
/** Points par carte à l'atout */
const POINTS_ATOUT: Record<string,number> = {"7":0,"8":0,"9":14,"Valet":20,"Dame":3,"Roi":4,"10":10,"As":11};

export class Belote extends Jeu {
  /** Couleur d'atout de la manche en cours */
  private atout: Couleur | null = null;
  /** Index du donneur actuel (tourne à chaque manche) */
  private donneur = 0;
  /** Score cumulé par équipe [éq1, éq2] */
  private score: [number, number] = [0, 0];
  /** Carte retournée pendant la phase de prise */
  private retourne: Carte | null = null;
  /** Cartes restantes après la première distribution */
  private talon: Carte[] = [];
  /** Noms des joueurs (pour réinitialisation) */
  private noms: string[];

  constructor(el: HTMLElement, noms: string[], retourMenu: () => void) {
    super(el, noms, retourMenu);
    this.noms = noms;
  }

  creerPaquet(): Carte[] { return creerPaquet32(); }
  obtenirType(): string { return "belote"; }

  obtenirEtat(): object {
    return { atout: this.atout, donneur: this.donneur, score: this.score };
  }
  restaurerEtat(etat: any): void {
    this.atout = etat.atout;
    this.donneur = etat.donneur;
    this.score = etat.score;
  }

  // ══════════════════════════════════════════════════════════════
  //  Méthodes de calcul des règles
  // ══════════════════════════════════════════════════════════════

  /**
   * Calcule la force d'une carte selon qu'elle est atout ou non.
   * @param c Carte à évaluer
   * @returns Index dans l'ordre de force (plus grand = plus fort)
   */
  private force(c: Carte): number {
    return c.couleur === this.atout
      ? ORDRE_ATOUT.indexOf(c.nom)
      : ORDRE_NORMAL.indexOf(c.nom);
  }

  /**
   * Compare deux cartes pour déterminer la gagnante.
   * L'atout bat toute autre couleur.
   * @param a        Première carte
   * @param b        Deuxième carte
   * @param demandee Couleur demandée (première carte du pli)
   * @returns 1 si a gagne, -1 si b gagne
   */
  comparerCartes(a: Carte, b: Carte, demandee: Couleur): number {
    const aAtout = a.couleur === this.atout, bAtout = b.couleur === this.atout;
    // Atout bat non-atout
    if (aAtout && !bAtout) return 1;
    if (!aAtout && bAtout) return -1;
    // Deux atouts : comparaison par force atout
    if (aAtout && bAtout) return this.force(a) > this.force(b) ? 1 : -1;
    // Même couleur demandée : comparaison par force normale
    const aDem = a.couleur === demandee, bDem = b.couleur === demandee;
    if (aDem && !bDem) return 1;
    if (!aDem && bDem) return -1;
    if (aDem && bDem) return this.force(a) > this.force(b) ? 1 : -1;
    return 1;
  }

  /**
   * Calcule les points des cartes d'un pli.
   * @param cartes Cartes du pli
   * @returns Total des points
   */
  private calculerPoints(cartes: Carte[]): number {
    let total = 0;
    for (const c of cartes) {
      total += c.couleur === this.atout ? (POINTS_ATOUT[c.nom] ?? 0) : (POINTS_NORMAL[c.nom] ?? 0);
    }
    return total;
  }

  /**
   * Détermine les indices des cartes jouables dans la main d'un joueur.
   * Applique les obligations de la Belote :
   *   1. Fournir la couleur demandée si possible
   *   2. Si atout demandé : monter si possible
   *   3. Si pas de couleur : couper (sauf si partenaire est maître)
   *   4. Si coupe obligatoire : monter au-dessus de l'atout maître si possible
   *
   * @param main         Cartes en main du joueur
   * @param demandee     Couleur demandée (null si premier à jouer)
   * @param carteMaitre  Carte actuellement gagnante du pli
   * @param partMaitre   Vrai si le partenaire détient la carte maître
   * @returns Tableau des indices des cartes jouables
   */
  cartesJouables(
    main: Carte[], demandee: Couleur | null,
    carteMaitre: Carte | null, partMaitre: boolean
  ): number[] {
    const tous = main.map((_, i) => i);
    // Premier à jouer : toutes les cartes sont jouables
    if (!demandee) return tous;

    // Indices des cartes de la couleur demandée
    const indicesCouleur = main.map((c, i) => c.couleur === demandee ? i : -1).filter(i => i !== -1);
    // Indices des cartes d'atout
    const indicesAtout = main.map((c, i) => c.couleur === this.atout ? i : -1).filter(i => i !== -1);

    // On possède la couleur demandée → on doit fournir
    if (indicesCouleur.length > 0) {
      // Si c'est l'atout qui est demandé et qu'il y a un maître, on doit monter si possible
      if (demandee === this.atout && carteMaitre) {
        const plusFortes = indicesCouleur.filter(i => this.force(main[i]) > this.force(carteMaitre));
        return plusFortes.length > 0 ? plusFortes : indicesCouleur;
      }
      return indicesCouleur;
    }

    // Pas de couleur, mais le partenaire est maître → on peut jouer n'importe quoi
    if (partMaitre) return tous;

    // Pas de couleur, partenaire pas maître → on doit couper (jouer atout)
    if (indicesAtout.length > 0) {
      // Si quelqu'un a déjà coupé : on doit sur-couper si possible
      if (carteMaitre?.couleur === this.atout) {
        const plusFortes = indicesAtout.filter(i => this.force(main[i]) > this.force(carteMaitre));
        return plusFortes.length > 0 ? plusFortes : tous; // Si on ne peut pas sur-couper : libre
      }
      return indicesAtout;
    }

    // Pas de couleur, pas d'atout → jouer n'importe quoi (défausse)
    return tous;
  }

  /** Retourne l'index de l'équipe du joueur (0 ou 1) */
  private equipe(i: number): number { return i % 2; }

  /** Retourne l'index du partenaire du joueur */
  private partenaire(i: number): number { return (i + 2) % 4; }

  // ══════════════════════════════════════════════════════════════
  //  Distribution d'une manche
  // ══════════════════════════════════════════════════════════════

  /** Prépare une nouvelle manche : vide les mains, mélange et distribue 5 cartes */
  private preparerManche(): void {
    for (const j of this.joueurs) j.viderMain();
    this.atout = null;
    const paquet = this.melanger(this.creerPaquet());

    // Distribution en 2 temps : d'abord 3 cartes, puis 2 cartes (pattern [3, 2])
    const premier = (this.donneur + 1) % 4;
    this.distribuer(paquet, this.joueurs, [3, 2], premier);

    // La retourne : carte visible du dessus du talon
    this.retourne = paquet.pop() ?? null;
    this.talon = [...paquet]; // Copie du talon restant

    this.enregistrerAction({
      joueur: this.donneur, type: "distribuer",
      message: `Distribution : 3+2 cartes. Retourne : ${this.retourne}`
    });

    // Trier la main du joueur humain pour l'affichage
    this.trierMain(this.joueurs[0]);
  }

  /**
   * Complète la distribution après la prise.
   * Le preneur reçoit 2 cartes (+ la retourne déjà ajoutée), les autres 3.
   */
  private completerDistribution(preneur: number): void {
    const premier = (this.donneur + 1) % 4;
    for (let k = 0; k < 4; k++) {
      const idx = (premier + k) % 4;
      const nb = idx === preneur ? 2 : 3;
      for (let c = 0; c < nb; c++) {
        const carte = this.talon.pop();
        if (carte) this.joueurs[idx].recevoirCarte(carte);
      }
    }
    // Re-trier la main du joueur humain
    this.trierMain(this.joueurs[0]);
  }

  /**
   * Logique de décision de l'IA pour la prise.
   * L'IA prend si elle a au moins 3 cartes de la couleur d'atout,
   * ou 2 cartes dont le Valet d'atout.
   */
  private iaDecidePrendre(idx: number, couleur: Couleur): boolean {
    const nb = this.joueurs[idx].main.filter(c => c.couleur === couleur).length;
    const aValet = this.joueurs[idx].main.some(c => c.nom === "Valet" && c.couleur === couleur);
    return nb >= 3 || (nb >= 2 && aValet);
  }

  // ══════════════════════════════════════════════════════════════
  //  Déroulement de la partie
  // ══════════════════════════════════════════════════════════════

  /** Lance une nouvelle partie de Belote */
  async demarrer(): Promise<void> {
    this.score = [0, 0];
    this.donneur = 0;
    this.joueurs = this.noms.map(n => new Joueur(n));
    this.reinitialiserHistorique();
    await this.boucleManches();
  }

  /** Reprend une partie sauvegardée */
  async reprendre(): Promise<void> {
    await this.boucleManches();
  }

  /** Boucle principale : joue des manches jusqu'à 501 points */
  private async boucleManches(): Promise<void> {
    while (this.score[0] < 501 && this.score[1] < 501) {
      const reussi = await this.jouerManche();
      this.donneur = (this.donneur + 1) % 4;
      if (!reussi) continue;
      // Sauvegarde automatique entre les manches
      this.sauvegarderLocal();
    }
    this.supprimerSauvegarde();
    this.afficherVictoire();
  }

  /**
   * Joue une manche complète de Belote (8 plis).
   * @returns false si personne n'a pris
   */
  private async jouerManche(): Promise<boolean> {
    this.preparerManche();
    if (!this.retourne) return false;

    // Phase de prise (2 tours)
    const preneur = await this.phaseDePrise();
    if (preneur === -1) return false; // Personne n'a pris

    // Le preneur reçoit la retourne + distribution complémentaire
    this.joueurs[preneur].recevoirCarte(this.retourne);
    this.completerDistribution(preneur);

    // Jeu des 8 plis
    let premier = (this.donneur + 1) % 4;
    const pts: [number, number] = [0, 0];
    const plisGagnes: [number, number] = [0, 0];

    for (let numPli = 1; numPli <= 8; numPli++) {
      const resultat = await this.jouerPli(premier, numPli);
      let points = resultat.points;
      // 10 de der : +10 au dernier pli
      if (numPli === 8) points += 10;
      pts[this.equipe(resultat.gagnant)] += points;
      plisGagnes[this.equipe(resultat.gagnant)]++;
      premier = resultat.gagnant;
    }

    // Décompte final de la manche
    const eqPreneur = this.equipe(preneur);
    const eqDefense = 1 - eqPreneur;
    let sPreneur = pts[eqPreneur], sDefense = pts[eqDefense];

    if (sPreneur >= 82) {
      // Preneur réussit son contrat
      if (plisGagnes[eqPreneur] === 8) {
        // Capot ! Tous les plis gagnés
        sPreneur = 252; sDefense = 0;
      }
    } else {
      // Preneur est "dedans" (contrat non rempli)
      sPreneur = 0; sDefense = 162;
      if (plisGagnes[eqDefense] === 8) sDefense = 252;
    }

    this.score[eqPreneur] += sPreneur;
    this.score[eqDefense] += sDefense;

    this.enregistrerAction({
      joueur: preneur, type: "info",
      message: `Fin de manche. Éq.1: +${eqPreneur === 0 ? sPreneur : sDefense}, Éq.2: +${eqPreneur === 1 ? sPreneur : sDefense}. Total: ${this.score[0]}-${this.score[1]}`
    });

    return true;
  }

  

  // ══════════════════════════════════════════════════════════════
  //  Phase de prise (2 tours)
  // ══════════════════════════════════════════════════════════════

  /** Gère la phase de prise complète : tour 1 (retourne) puis tour 2 (autre couleur) */
  private async phaseDePrise(): Promise<number> {
    if (!this.retourne) return -1;

    // ── Tour 1 : prendre à la couleur de la retourne ? ──
    for (let k = 0; k < 4; k++) {
      const idx = (this.donneur + 1 + k) % 4;
      if (idx === 0) {
        // Joueur humain
        const prend = await this.dialoguePrise1();
        if (prend) {
          this.atout = this.retourne.couleur;
          this.enregistrerAction({ joueur: 0, type: "prendre", carte: this.retourne.toJSON(), message: `${this.joueurs[0].nom} prend à ${couleurSymbole(this.atout)}` });
          return 0;
        }
        this.enregistrerAction({ joueur: 0, type: "passer", message: `${this.joueurs[0].nom} passe au tour 1` });
      } else {
        await this.attendre(400);
        if (this.iaDecidePrendre(idx, this.retourne.couleur)) {
          this.atout = this.retourne.couleur;
          this.enregistrerAction({ joueur: idx, type: "prendre", carte: this.retourne.toJSON(), message: `${this.joueurs[idx].nom} prend à ${couleurSymbole(this.atout)}` });
          return idx;
        }
        this.enregistrerAction({ joueur: idx, type: "passer", message: `${this.joueurs[idx].nom} passe au tour 1` });
      }
    }

    // ── Tour 2 : choisir une autre couleur d'atout ──
    const autresCouleurs = [Couleur.Coeur, Couleur.Carreau, Couleur.Trefle, Couleur.Pique]
      .filter(c => c !== this.retourne!.couleur);

    for (let k = 0; k < 4; k++) {
      const idx = (this.donneur + 1 + k) % 4;
      if (idx === 0) {
        const choix = await this.dialoguePrise2(autresCouleurs);
        if (choix) {
          this.atout = choix;
          this.enregistrerAction({ joueur: 0, type: "prendre", message: `${this.joueurs[0].nom} prend à ${couleurSymbole(this.atout)}` });
          return 0;
        }
        this.enregistrerAction({ joueur: 0, type: "passer", message: `${this.joueurs[0].nom} passe au tour 2` });
      } else {
        await this.attendre(400);
        for (const c of autresCouleurs) {
          if (this.iaDecidePrendre(idx, c)) {
            this.atout = c;
            this.enregistrerAction({ joueur: idx, type: "prendre", message: `${this.joueurs[idx].nom} prend à ${couleurSymbole(this.atout)}` });
            return idx;
          }
        }
        this.enregistrerAction({ joueur: idx, type: "passer", message: `${this.joueurs[idx].nom} passe au tour 2` });
      }
    }

    return -1; // Personne n'a pris
  }

  // ══════════════════════════════════════════════════════════════
  //  Déroulement d'un pli
  // ══════════════════════════════════════════════════════════════

  /**
   * Joue un pli complet (4 cartes, une par joueur).
   * Le joueur humain (index 0) choisit en cliquant, les IA jouent au hasard parmi les cartes valides.
   * @param premier Index du joueur qui commence le pli
   * @param numPli  Numéro du pli (1 à 8)
   * @returns {gagnant, points} du pli
   */
  private async jouerPli(premier: number, numPli: number): Promise<{gagnant: number; points: number}> {
    const cartesJouees: Carte[] = [];
    let demandee: Couleur | null = null;
    let carteMaitre: Carte | null = null;
    let idxMaitre = premier;

    for (let k = 0; k < 4; k++) {
      const idx = (premier + k) % 4;
      // Vérifie si le partenaire est maître
      const partenaireEstMaitre = carteMaitre !== null && this.partenaire(idx) === idxMaitre;
      // Calcule les cartes jouables
      const jouables = this.cartesJouables(this.joueurs[idx].main, demandee, carteMaitre, partenaireEstMaitre);

      let indiceCarte: number;
      if (idx === 0) {
        // Joueur humain : affiche la table et attend un clic
        this.afficherTable(numPli, cartesJouees, premier, jouables, idx);
        indiceCarte = await this.attendreClicCarte(jouables);
      } else {
        // IA : joue une carte aléatoire parmi les jouables
        await this.attendre(500);
        indiceCarte = jouables[Math.floor(Math.random() * jouables.length)];
      }

      // Le joueur joue la carte sélectionnée
      const carte = this.joueurs[idx].jouerCarte(indiceCarte)!;
      cartesJouees.push(carte);

      this.enregistrerAction({
        joueur: idx, type: "jouer", carte: carte.toJSON(),
        message: `${this.joueurs[idx].nom} joue ${carte}`
      });

      // Mise à jour de la couleur demandée et du maître
      if (!demandee) {
        demandee = carte.couleur;
        carteMaitre = carte;
        idxMaitre = idx;
      } else if (carteMaitre && this.comparerCartes(carte, carteMaitre, demandee) === 1) {
        carteMaitre = carte;
        idxMaitre = idx;
      }

      // Affiche la carte jouée
      this.afficherTable(numPli, cartesJouees, premier, [], idx);
      await this.attendre(250);
    }

    // Affiche le résultat du pli
    const pointsPli = this.calculerPoints(cartesJouees);
    this.afficherResultatPli(idxMaitre, pointsPli);
    this.enregistrerAction({ joueur: idxMaitre, type: "info", message: `Pli ${numPli}: ${this.joueurs[idxMaitre].nom} +${pointsPli} pts` });
    await this.attendre(1000);

    return { gagnant: idxMaitre, points: pointsPli };
  }

  // ══════════════════════════════════════════════════════════════
  //  Rendu de l'interface
  // ══════════════════════════════════════════════════════════════

  /** Retourne le nom CSS de la position d'un siège (south, east, north, west) */
  private positionSiege(idx: number): string {
    return ["south", "east", "north", "west"][idx];
  }

  /** Affiche le plateau de jeu complet : sièges, pli central, main du joueur */
  private afficherTable(numPli: number, cartesJouees: Carte[], _premier: number, jouables: number[], joueurActif: number): void {
    const scoreHtml = `${this.joueurs[0].nom}+${this.joueurs[2].nom}: <strong>${this.score[0]}</strong> | ${this.joueurs[1].nom}+${this.joueurs[3].nom}: <strong>${this.score[1]}</strong>`;
    const atoutHtml = this.atout ? ` — Atout: ${couleurSymbole(this.atout)}` : "";

    // Génère le HTML d'un siège (nom du joueur, dos de cartes, nombre de cartes)
    const siegeHtml = (idx: number) => {
      const pos = this.positionSiege(idx);
      const actif = idx === joueurActif;
      const n = this.joueurs[idx].main.length;
      return `<div class="seat seat-${pos}">
        <div class="seat-name${actif ? ' active' : ''}">${this.joueurs[idx].nom}</div>
        <div class="seat-cards-back">${miniDosCartes(n)}</div>
        <div class="seat-cards-count">${n} cartes</div>
      </div>`;
    };

    // Cartes du pli central
    const pliHtml = cartesJouees.map(c => `<div class="trick-card">${creerCarteHtml(c, {petit: true}).outerHTML}</div>`).join("");

    // Main du joueur humain (index 0)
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
          <div class="top-bar-title">🂡 Belote — Pli ${numPli}/8${atoutHtml}</div>
          <div class="top-bar-score">${scoreHtml}</div>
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
          <div class="hand-bar-label">Votre main — ${this.joueurs[0].nom} ${jouables.length ? "(cliquez sur une carte dorée)" : ""}</div>
          <div class="hand-row" id="hand">${mainHtml}</div>
        </div>
      </div>`;
    document.getElementById("bb")!.onclick = this.retourMenu;
    document.getElementById("btn-save")!.onclick = () => {
      this.sauvegarderLocal();
      this.sauvegarderLocal(); // feedback visuel géré par la barre
    };
  }

  /** Affiche un message de résultat sous le pli central */
  private afficherResultatPli(gagnant: number, pts: number): void {
    const ta = this.el.querySelector(".trick-area");
    if (ta) ta.insertAdjacentHTML("afterend", `<div class="trick-msg">${this.joueurs[gagnant].nom} +${pts} pts</div>`);
  }

  // ══════════════════════════════════════════════════════════════
  //  Dialogues de la phase de prise
  // ══════════════════════════════════════════════════════════════

  /** Dialogue tour 1 : prendre à la couleur de la retourne ? */
  private dialoguePrise1(): Promise<boolean> {
    return new Promise(resolve => {
      const mainHtml = this.joueurs[0].main.map(c => creerCarteHtml(c, {petit: true}).outerHTML).join("");
      this.el.innerHTML = `
        <div class="game-screen">
          <div class="top-bar">
            <button class="btn-game btn-back-menu" id="bb">← Menu</button>
            <div class="top-bar-title">🂡 Belote — Prise (tour 1)</div>
            <div class="top-bar-score">${this.joueurs[0].nom}+${this.joueurs[2].nom}: <strong>${this.score[0]}</strong> | ${this.joueurs[1].nom}+${this.joueurs[3].nom}: <strong>${this.score[1]}</strong></div>
          </div>
          <div class="table-container">
            <div class="dialog-overlay">
              <div class="dialog-box">
                <div class="dialog-title">Carte retournée</div>
                <div class="dialog-card-display">${creerCarteHtml(this.retourne!).outerHTML}</div>
                <div class="dialog-text">Prenez-vous à <strong>${couleurSymbole(this.retourne!.couleur)}</strong> ?</div>
                <div class="dialog-actions">
                  <button class="btn-game btn-action" id="dp">✓ Prendre</button>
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

  /** Dialogue tour 2 : choisir une autre couleur d'atout */
  private dialoguePrise2(couleurs: Couleur[]): Promise<Couleur | null> {
    return new Promise(resolve => {
      const mainHtml = this.joueurs[0].main.map(c => creerCarteHtml(c, {petit: true}).outerHTML).join("");
      const btns = couleurs.map((c, i) =>
        `<button class="btn-game btn-ghost${c === Couleur.Coeur || c === Couleur.Carreau ? ' red' : ''}" data-ci="${i}">${couleurSymbole(c)}</button>`
      ).join("");
      this.el.innerHTML = `
        <div class="game-screen">
          <div class="top-bar">
            <button class="btn-game btn-back-menu" id="bb">← Menu</button>
            <div class="top-bar-title">🂡 Belote — Prise (tour 2)</div>
            <div class="top-bar-score">${this.joueurs[0].nom}+${this.joueurs[2].nom}: <strong>${this.score[0]}</strong> | ${this.joueurs[1].nom}+${this.joueurs[3].nom}: <strong>${this.score[1]}</strong></div>
          </div>
          <div class="table-container">
            <div class="dialog-overlay">
              <div class="dialog-box">
                <div class="dialog-title">Choisissez un atout</div>
                <div class="dialog-card-display">${creerCarteHtml(this.retourne!, {petit: true}).outerHTML}</div>
                <div class="dialog-text">Personne n'a pris. Choisissez une autre couleur :</div>
                <div class="dialog-actions">${btns}<button class="btn-game btn-ghost" id="dd">✗ Passer</button></div>
              </div>
            </div>
          </div>
          <div class="hand-bar">
            <div class="hand-bar-label">Votre main :</div>
            <div class="hand-row">${mainHtml}</div>
          </div>
        </div>`;
      document.getElementById("bb")!.onclick = this.retourMenu;
      document.getElementById("dd")!.onclick = () => resolve(null);
      this.el.querySelectorAll("[data-ci]").forEach(b => b.addEventListener("click", () => {
        resolve(couleurs[parseInt((b as HTMLElement).dataset.ci!)]);
      }));
    });
  }

  /** Attend que le joueur clique sur une carte jouable avec confirmation */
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

        const nomCarte = `le ${carte.nom} de ${carte.couleur}`;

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
  //  Écran de victoire
  // ══════════════════════════════════════════════════════════════

  private afficherVictoire(): void {
    const eq = this.score[0] >= 501 ? 1 : 2;
    const noms = eq === 1 ? `${this.joueurs[0].nom} & ${this.joueurs[2].nom}` : `${this.joueurs[1].nom} & ${this.joueurs[3].nom}`;
    this.el.innerHTML = `
      <div class="victory-overlay">
        <div class="victory-box">
          <div class="victory-icon">🏆</div>
          <h2 class="victory-title">Équipe ${eq} gagne !</h2>
          <p class="victory-detail">${noms}</p>
          <p class="victory-sub">Éq.1: ${this.score[0]} — Éq.2: ${this.score[1]}</p>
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

