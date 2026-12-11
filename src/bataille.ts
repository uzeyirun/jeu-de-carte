import { Jeu, Carte, Joueur, creerPaquet52 } from "./models";
import { creerCarteHtml, creerDosCarteHtml, miniDosCartes } from "./cartes";
/**
 * Classe Bataille — Jeu de la Bataille (2 joueurs, 52 cartes).
 * Hérite de la classe abstraite Jeu.
 *
 * Règles :
 *   - Chaque joueur reçoit 26 cartes.
 *   - À chaque tour, les deux retournent leur carte du dessus.
 *   - La carte de valeur la plus forte gagne les deux cartes.
 *   - En cas d'égalité : "Bataille !" — on pose 1 carte cachée + 1 visible.
 *   - Le gagnant est celui qui récupère les 52 cartes.
 *
 * @module jeux/Bataille
 */

export class Bataille extends Jeu {
  /** Indique si la partie est en cours */
  private enCours = false;
  /** Dernier message affiché au joueur */
  private dernierMessage = "";

  constructor(el: HTMLElement, noms: string[], retourMenu: () => void) {
    super(el, noms, retourMenu);
  }

  /** Crée le paquet de 52 cartes pour la Bataille */
  creerPaquet(): Carte[] { return creerPaquet52(); }

  /** Identifiant du jeu */
  obtenirType(): string { return "bataille"; }

  /** Sérialise l'état spécifique de la Bataille */
  obtenirEtat(): object { return { enCours: this.enCours }; }

  /** Restaure l'état spécifique de la Bataille */
  restaurerEtat(etat: any): void { this.enCours = etat.enCours ?? true; }

  /**
   * Compare deux cartes par leur valeur numérique.
   * @returns 1 si a > b, -1 si a < b, 0 si égalité
   */
  private comparerCartes(a: Carte, b: Carte): number {
    if (a.valeur > b.valeur) return 1;
    if (a.valeur < b.valeur) return -1;
    return 0;
  }

  /** Donne les cartes du pli au gagnant (mélangées avant ajout) */
  private donnerPli(gagnant: Joueur, pli: Carte[]): void {
    this.melanger(pli);
    for (const c of pli) gagnant.recevoirCarte(c);
  }

  /** Lance une nouvelle partie de Bataille */
  async demarrer(): Promise<void> {
    for (const j of this.joueurs) j.viderMain();
    this.reinitialiserHistorique();

    const paquet = this.melanger(this.creerPaquet());
    // Distribution : 1 carte à chacun, 26 fois (pattern)
    const pattern = Array(26).fill(1);
    this.distribuer(paquet, this.joueurs, pattern);

    this.enregistrerAction({ joueur: -1, type: "distribuer", message: "Distribution de 26 cartes à chaque joueur." });

    this.enCours = true;
    this.dernierMessage = "Cliquez sur « Jouer un tour » pour retourner une carte.";
    this.afficherPlateau([]);
  }

  /** Reprend une partie sauvegardée */
  async reprendre(): Promise<void> {
    this.enCours = true;
    this.dernierMessage = "Partie reprise. À vous de jouer !";
    this.afficherPlateau([]);
  }

  /** Affiche le plateau de jeu */
  private afficherPlateau(cartesJouees: Carte[]): void {
    const [j1, j2] = this.joueurs;
    const pliHtml = cartesJouees.map(c =>
      `<div class="trick-card">${creerCarteHtml(c, { petit: true }).outerHTML}</div>`
    ).join("");

    this.el.innerHTML = `
      <div class="game-screen">
        <div class="top-bar">
          <button class="btn-game btn-back-menu" id="bb">← Menu</button>
          <div class="top-bar-title">⚔️ Bataille</div>
          <div class="top-bar-score">
            ${j1.nom}: <strong>${j1.main.length}</strong> &nbsp;·&nbsp;
            ${j2.nom}: <strong>${j2.main.length}</strong>
          </div>
          <button class="btn-game btn-ghost" id="btn-save" title="Sauvegarder">💾</button>
        </div>
        <div class="table-container">
          <div class="table-ring">

            <!-- Adversaire (Nord) -->
            <div class="seat seat-north">
              <div class="seat-name">${j2.nom}</div>
              <div class="seat-cards-back">${miniDosCartes(j2.main.length)}</div>
              <div class="seat-cards-count">${j2.main.length} carte${j2.main.length > 1 ? "s" : ""}</div>
            </div>

            <!-- Vide Ouest -->
            <div style="grid-row:2;grid-column:1"></div>

            <!-- Centre : pli + message + bouton -->
            <div class="seat-center">
              <div class="trick-area" id="pli">${pliHtml}</div>
              <div class="trick-msg" id="msg">${this.dernierMessage}</div>
              <button class="btn-game btn-action" id="bj" ${!this.enCours ? "disabled" : ""}>⚔️ Jouer un tour</button>
            </div>

            <!-- Vide Est -->
            <div style="grid-row:2;grid-column:3"></div>

            <!-- Joueur (Sud) -->
            <div class="seat seat-south">
              <div class="seat-cards-count">${j1.main.length} carte${j1.main.length > 1 ? "s" : ""}</div>
              <div class="seat-cards-back">${miniDosCartes(j1.main.length)}</div>
              <div class="seat-name">${j1.nom}</div>
            </div>

          </div>
        </div>
      </div>`;

    document.getElementById("bb")!.onclick = this.retourMenu;
    document.getElementById("bj")!.onclick = () => this.jouerTour();
    document.getElementById("btn-save")!.onclick = () => {
      this.sauvegarderLocal();
      const msg = document.getElementById("msg")!;
      msg.textContent = "💾 Partie sauvegardée !";
      setTimeout(() => { msg.textContent = this.dernierMessage; }, 1500);
    };
  }

  /**
   * Joue un tour complet de Bataille.
   * Gère les égalités multiples (batailles successives).
   */
  private async jouerTour(): Promise<void> {
    if (!this.enCours) return;
    const btn = document.getElementById("bj") as HTMLButtonElement;
    if (btn) btn.disabled = true;

    const [j1, j2] = this.joueurs;
    const pli: Carte[] = [];
    let termine = false;

    while (!termine) {
      const c1 = j1.jouerCarte();
      const c2 = j2.jouerCarte();

      if (!c1 || !c2) {
        if (c1) pli.push(c1);
        if (c2) pli.push(c2);
        const g = c1 ? j1 : c2 ? j2 : null;
        if (g) this.donnerPli(g, pli);
        termine = true;
        break;
      }
      pli.push(c1, c2);

      const pliZone = document.getElementById("pli");
      const msgZone = document.getElementById("msg");
      if (pliZone) pliZone.innerHTML = `
        <div class="trick-card">${creerCarteHtml(c1, { petit: true }).outerHTML}</div>
        <div class="trick-card">${creerCarteHtml(c2, { petit: true }).outerHTML}</div>`;

      this.enregistrerAction({ joueur: 0, type: "jouer", carte: c1.toJSON(), message: `${j1.nom} joue ${c1} vs ${j2.nom} joue ${c2}` });
      await this.attendre(700);

      const resultat = this.comparerCartes(c1, c2);

      if (resultat === 1) {
        this.donnerPli(j1, pli);
        this.dernierMessage = `${j1.nom} remporte ${pli.length} cartes !`;
        if (msgZone) msgZone.innerHTML = `<span style="color:var(--win);font-weight:700">${this.dernierMessage}</span>`;
        this.enregistrerAction({ joueur: 0, type: "info", message: this.dernierMessage });
        termine = true;
      } else if (resultat === -1) {
        this.donnerPli(j2, pli);
        this.dernierMessage = `${j2.nom} remporte ${pli.length} cartes !`;
        if (msgZone) msgZone.innerHTML = `<span style="color:var(--win);font-weight:700">${this.dernierMessage}</span>`;
        this.enregistrerAction({ joueur: 1, type: "info", message: this.dernierMessage });
        termine = true;
      } else {
        if (msgZone) msgZone.innerHTML = `<span style="color:var(--gold);font-size:1.3rem;font-weight:800;letter-spacing:.05em">⚔️ BATAILLE !</span>`;
        this.enregistrerAction({ joueur: -1, type: "info", message: "⚔️ BATAILLE !" });
        await this.attendre(600);

        const h1 = j1.jouerCarte();
        const h2 = j2.jouerCarte();
        if (!h1 || !h2) {
          if (h1) pli.push(h1);
          if (h2) pli.push(h2);
          const g = h1 ? j1 : h2 ? j2 : null;
          if (g) this.donnerPli(g, pli);
          termine = true;
          break;
        }
        pli.push(h1, h2);
        if (pliZone) pliZone.innerHTML = creerDosCarteHtml(true) + creerDosCarteHtml(true);
        await this.attendre(500);
      }
    }

    await this.attendre(400);

    if (!j1.aDesCartes() || !j2.aDesCartes()) {
      this.enCours = false;
      this.supprimerSauvegarde();
      this.afficherVictoire(j1.aDesCartes() ? j1 : j2);
    } else {
      this.afficherPlateau([]);
    }
  }

  /** Affiche l'écran de victoire */
  private afficherVictoire(gagnant: Joueur): void {
    this.el.innerHTML = `
      <div class="victory-overlay">
        <div class="victory-box">
          <div class="victory-icon">🏆</div>
          <h2 class="victory-title">${gagnant.nom} gagne !</h2>
          <p class="victory-detail">${this.joueurs[0].nom}: ${this.joueurs[0].main.length} · ${this.joueurs[1].nom}: ${this.joueurs[1].main.length}</p>
          <p class="victory-sub">Toutes les 52 cartes récupérées !</p>
          <div class="victory-btns">
            <button class="btn-game btn-action" id="vr">Rejouer</button>
            <button class="btn-game btn-ghost" id="vp">🔄 Replay</button>
            <button class="btn-game btn-ghost" id="vm">Menu</button>
          </div>
        </div>
      </div>`;
    document.getElementById("vr")!.onclick = () => {
      this.joueurs = this.joueurs.map(j => new Joueur(j.nom));
      this.demarrer();
    };
    document.getElementById("vp")!.onclick = () => {
      (window as any).__showReplay(this.obtenirHistorique(), this.joueurs.map(j => j.nom));
    };
    document.getElementById("vm")!.onclick = this.retourMenu;
  }
}
