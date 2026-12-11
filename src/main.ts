import { ActionReplay } from "./models"; import { Bataille } from "./bataille"; import { Belote } from "./belote"; import { Tarot } from "./tarot";
/**
 * Point d'entrée principal de l'application.
 * Gère le menu d'accueil, la saisie des noms, le routage vers les jeux,
 * le chargement de parties sauvegardées et le système de replay.
 * @module main
 */
import "./style.css";





const app = document.getElementById("app")!;

// ══════════════════════════════════════════════════════════════
//  Menu d'accueil
// ══════════════════════════════════════════════════════════════

/** Génère le HTML des cartes flottantes animées en arrière-plan */
function cartesFlottantesHtml(): string {
  const symboles = ["♠","♥","♦","♣","♠","♥","♦","♣","♠","♥","♦","♣"];
  return symboles.map((s, i) =>
    `<div class="fc fc${i + 1} ${s === '♥' || s === '♦' ? 'fc-red' : ''}">${s}</div>`
  ).join("");
}

/** Vérifie si une sauvegarde existe pour un type de jeu */
function existeSauvegarde(type: string): boolean {
  return localStorage.getItem(`jdc_save_${type}`) !== null;
}

/** Affiche le menu principal avec les 3 jeux et les sauvegardes */
function afficherMenu(): void {
  const sauvegardes = ["bataille", "belote", "tarot"].filter(existeSauvegarde);
  const sauvegardesHtml = sauvegardes.length > 0 ? `
    <div class="save-section">
      <h3 class="save-title">📂 Parties sauvegardées</h3>
      <div class="save-list">
        ${sauvegardes.map(s => `<button class="btn-game btn-ghost save-btn" data-load="${s}">
          Reprendre ${s.charAt(0).toUpperCase() + s.slice(1)}
        </button>`).join("")}
      </div>
    </div>` : "";

  app.innerHTML = `
    <div class="menu-scene">
      <div class="menu-felt"></div>
      <div class="floating-cards">${cartesFlottantesHtml()}</div>
      <div class="menu-center">
        <div class="menu-logo">
          <div class="logo-cards">
            <div class="logo-card lc1">A<span>♠</span></div>
            <div class="logo-card lc2">K<span>♥</span></div>
            <div class="logo-card lc3">Q<span>♦</span></div>
          </div>
          <h1 class="menu-title">Jeux de Cartes</h1>
          <p class="menu-sub">SAé 3.01 — BUT Informatique</p>
        </div>
        <div class="menu-games">
          <button class="mg-card" id="go-bataille">
            <div class="mg-icon">⚔️</div>
            <div class="mg-name">Bataille</div>
            <div class="mg-info">2 joueurs · 52 cartes</div>
            <div class="mg-desc">Retournez et gagnez tout le paquet !</div>
            <div class="mg-glow"></div>
          </button>
          <button class="mg-card" id="go-belote">
            <div class="mg-icon">🂡</div>
            <div class="mg-name">Belote</div>
            <div class="mg-info">4 joueurs · 32 cartes</div>
            <div class="mg-desc">Atout, plis et stratégie à la française.</div>
            <div class="mg-glow"></div>
          </button>
          <button class="mg-card" id="go-tarot">
            <div class="mg-icon">🎴</div>
            <div class="mg-name">Tarot</div>
            <div class="mg-info">4 joueurs · 78 cartes</div>
            <div class="mg-desc">Enchères, chien et bouts à maîtriser.</div>
            <div class="mg-glow"></div>
          </button>
        </div>
        ${sauvegardesHtml}
      </div>
    </div>`;

  document.getElementById("go-bataille")!.onclick = () => afficherConfiguration("bataille");
  document.getElementById("go-belote")!.onclick = () => afficherConfiguration("belote");
  document.getElementById("go-tarot")!.onclick = () => afficherConfiguration("tarot");

  document.querySelectorAll("[data-load]").forEach(btn => {
    btn.addEventListener("click", () => chargerPartie((btn as HTMLElement).dataset.load!));
  });
}

// ══════════════════════════════════════════════════════════════
//  Écran de configuration (saisie des noms)
// ══════════════════════════════════════════════════════════════

/** Affiche l'écran de saisie des noms des joueurs */
function afficherConfiguration(jeu: "bataille" | "belote" | "tarot"): void {
  const nbJoueurs = jeu === "bataille" ? 2 : 4;
  const icones = ["🟡","🔵","🔴","🟢"];
  const defauts = ["Joueur 1","Joueur 2","Joueur 3","Joueur 4"];
  const titre = jeu === "bataille" ? "⚔️ Bataille" : jeu === "belote" ? "🂡 Belote" : "🎴 Tarot";

  const champsHtml = Array.from({length: nbJoueurs}, (_, i) => `
    <div class="setup-player">
      <span class="sp-icon">${icones[i]}</span>
      <input type="text" class="sp-input" id="pname${i}" placeholder="${defauts[i]}" value="${defauts[i]}" maxlength="16"/>
      ${nbJoueurs === 4 ? `<span class="sp-team">Éq. ${(i % 2) + 1}</span>` : ""}
    </div>`).join("");

  const equipesHtml = nbJoueurs === 4 ? `
    <div class="setup-teams">
      <div class="st-team st-team1"><span>Équipe 1</span> Joueurs 1 & 3</div>
      <div class="st-vs">VS</div>
      <div class="st-team st-team2"><span>Équipe 2</span> Joueurs 2 & 4</div>
    </div>` : "";

  app.innerHTML = `
    <div class="menu-scene">
      <div class="menu-felt"></div>
      <div class="floating-cards">${cartesFlottantesHtml()}</div>
      <div class="menu-center">
        <div class="setup-panel">
          <h2 class="setup-title">${titre}</h2>
          <p class="setup-sub">Entrez les noms des ${nbJoueurs} joueurs</p>
          ${equipesHtml}
          <div class="setup-players">${champsHtml}</div>
          <div class="setup-actions">
            <button class="btn-game btn-back-menu" id="btn-back">← Retour</button>
            <button class="btn-game btn-play" id="btn-go">🎮 Jouer</button>
          </div>
        </div>
      </div>
    </div>`;

  document.getElementById("btn-back")!.onclick = afficherMenu;
  document.getElementById("btn-go")!.onclick = () => {
    const noms: string[] = [];
    for (let i = 0; i < nbJoueurs; i++) {
      const v = (document.getElementById(`pname${i}`) as HTMLInputElement).value.trim();
      noms.push(v || defauts[i]);
    }
    lancerJeu(jeu, noms);
  };
  (document.getElementById("pname0") as HTMLInputElement).select();
}

// ══════════════════════════════════════════════════════════════
//  Lancement et chargement
// ══════════════════════════════════════════════════════════════

/** Lance une nouvelle partie */
function lancerJeu(jeu: string, noms: string[]): void {
  if (jeu === "bataille") new Bataille(app, noms, afficherMenu).demarrer();
  else if (jeu === "belote") new Belote(app, noms, afficherMenu).demarrer();
  else new Tarot(app, noms, afficherMenu).demarrer();
}

/** Charge et reprend une partie sauvegardée */
function chargerPartie(type: string): void {
  const json = localStorage.getItem(`jdc_save_${type}`);
  if (!json) return;
  try {
    const data = JSON.parse(json);
    const noms: string[] = data.noms || data.joueurs.map((j: any) => j.nom);
    let instance;
    if (type === "bataille") instance = new Bataille(app, noms, afficherMenu);
    else if (type === "belote") instance = new Belote(app, noms, afficherMenu);
    else instance = new Tarot(app, noms, afficherMenu);
    instance.charger(json);
    instance.reprendre();
  } catch {
    localStorage.removeItem(`jdc_save_${type}`);
    afficherMenu();
  }
}

// ══════════════════════════════════════════════════════════════
//  Replay — Rejoue l'historique action par action
// ══════════════════════════════════════════════════════════════

/** Affiche le replay d'une partie terminée, coup par coup */
async function afficherReplay(historique: ActionReplay[], noms: string[]): Promise<void> {
  let idx = 0;

  function afficherEtape(): void {
    if (idx >= historique.length) {
      app.innerHTML = `
        <div class="victory-overlay">
          <div class="victory-box">
            <div class="victory-icon">🔄</div>
            <h2 class="victory-title">Fin du replay</h2>
            <p class="victory-detail">${historique.length} actions rejouées</p>
            <div class="victory-btns">
              <button class="btn-game btn-action" id="rp-menu">Menu</button>
            </div>
          </div>
        </div>`;
      document.getElementById("rp-menu")!.onclick = afficherMenu;
      return;
    }

    const action = historique[idx];
    const nomJoueur = action.joueur >= 0 ? (noms[action.joueur] || `Joueur ${action.joueur}`) : "Système";
    const logHtml = historique.slice(0, idx + 1).slice(-15).map((a, i, arr) => {
      const n = a.joueur >= 0 ? (noms[a.joueur] || `J${a.joueur}`) : "Sys";
      const estCourant = i === arr.length - 1;
      return `<div class="replay-line${estCourant ? ' replay-current' : ''}">${n}: ${a.message}</div>`;
    }).join("");

    app.innerHTML = `
      <div class="game-screen">
        <div class="top-bar">
          <button class="btn-game btn-back-menu" id="rp-stop">✕ Arrêter</button>
          <div class="top-bar-title">🔄 Replay — Action ${idx + 1}/${historique.length}</div>
        </div>
        <div class="table-container">
          <div class="replay-panel">
            <div class="replay-action">
              <span class="replay-joueur">${nomJoueur}</span>
              <span class="replay-type">[${action.type}]</span>
              <span class="replay-msg">${action.message}</span>
            </div>
            <div class="replay-log">${logHtml}</div>
          </div>
        </div>
        <div class="hand-bar">
          <div class="replay-controls">
            <button class="btn-game btn-ghost" id="rp-prev" ${idx === 0 ? 'disabled' : ''}>← Précédent</button>
            <span class="replay-counter">${idx + 1} / ${historique.length}</span>
            <button class="btn-game btn-action" id="rp-next">Suivant →</button>
            <button class="btn-game btn-ghost" id="rp-auto">▶ Auto</button>
          </div>
        </div>
      </div>`;

    document.getElementById("rp-stop")!.onclick = afficherMenu;
    document.getElementById("rp-prev")!.onclick = () => { if (idx > 0) { idx--; afficherEtape(); } };
    document.getElementById("rp-next")!.onclick = () => { idx++; afficherEtape(); };
    document.getElementById("rp-auto")!.onclick = lectureAuto;
  }

  async function lectureAuto(): Promise<void> {
    while (idx < historique.length) {
      afficherEtape();
      await new Promise(r => setTimeout(r, 500));
      idx++;
    }
    afficherEtape();
  }

  afficherEtape();
}

(window as any).__showReplay = afficherReplay;
(window as any).__showMenu = afficherMenu;

// ══════════════════════════════════════════════════════════════
//  Démarrage
// ══════════════════════════════════════════════════════════════
afficherMenu();

