import { describe, it, expect, beforeEach } from "vitest";
import { Belote } from "../belote";
import { Carte, Couleur, Valeur } from "../models";

describe("Belote - Règles et Obligations", () => {
  let container: HTMLDivElement;
  let jeu: Belote;

  beforeEach(() => {
    container = document.createElement("div");
    jeu = new Belote(container, ["Joueur 1", "Joueur 2", "Joueur 3", "Joueur 4"], () => {});
  });

  describe("Calcul des points (calculerPoints)", () => {
    it("devrait calculer correctement les points hors atout", () => {
      // Définir l'atout à Pique
      (jeu as any).atout = Couleur.Pique;

      const cartes = [
        new Carte(Valeur.As, "As", Couleur.Coeur),       // 11 pts
        new Carte(Valeur.Dix, "10", Couleur.Carreau),     // 10 pts
        new Carte(Valeur.Roi, "Roi", Couleur.Trefle),     // 4 pts
        new Carte(Valeur.Dame, "Dame", Couleur.Coeur),    // 3 pts
        new Carte(Valeur.Valet, "Valet", Couleur.Carreau),// 2 pts
        new Carte(Valeur.Neuf, "9", Couleur.Trefle),      // 0 pts
      ];

      const points = (jeu as any).calculerPoints(cartes);
      expect(points).toBe(11 + 10 + 4 + 3 + 2 + 0); // 30
    });

    it("devrait calculer correctement les points avec atout", () => {
      // Définir l'atout à Cœur
      (jeu as any).atout = Couleur.Coeur;

      const cartes = [
        new Carte(Valeur.Valet, "Valet", Couleur.Coeur),  // Valet atout = 20 pts
        new Carte(Valeur.Neuf, "9", Couleur.Coeur),       // 9 atout = 14 pts
        new Carte(Valeur.As, "As", Couleur.Coeur),        // As atout = 11 pts
        new Carte(Valeur.Dix, "10", Couleur.Coeur),       // 10 atout = 10 pts
        new Carte(Valeur.Roi, "Roi", Couleur.Coeur),      // Roi atout = 4 pts
        new Carte(Valeur.Dame, "Dame", Couleur.Coeur),    // Dame atout = 3 pts
        new Carte(Valeur.Sept, "7", Couleur.Coeur),       // 7 atout = 0 pts
      ];

      const points = (jeu as any).calculerPoints(cartes);
      expect(points).toBe(20 + 14 + 11 + 10 + 4 + 3 + 0); // 62
    });
  });

  describe("Comparaison des cartes (comparerCartes)", () => {
    it("devrait privilégier l'atout sur toute autre couleur", () => {
      (jeu as any).atout = Couleur.Coeur;

      const atoutSept = new Carte(Valeur.Sept, "7", Couleur.Coeur);
      const nonAtoutAs = new Carte(Valeur.As, "As", Couleur.Pique);

      // Le 7 d'atout bat l'As de pique, même si la couleur demandée est Pique
      expect(jeu.comparerCartes(atoutSept, nonAtoutAs, Couleur.Pique)).toBe(1);
      expect(jeu.comparerCartes(nonAtoutAs, atoutSept, Couleur.Pique)).toBe(-1);
    });

    it("devrait comparer deux atouts selon l'ordre spécifique", () => {
      (jeu as any).atout = Couleur.Coeur;

      const valetAtout = new Carte(Valeur.Valet, "Valet", Couleur.Coeur); // Plus fort (20 pts)
      const neufAtout = new Carte(Valeur.Neuf, "9", Couleur.Coeur);      // Deuxième plus fort (14 pts)
      const asAtout = new Carte(Valeur.As, "As", Couleur.Coeur);          // Troisième plus fort (11 pts)

      expect(jeu.comparerCartes(valetAtout, neufAtout, Couleur.Coeur)).toBe(1);
      expect(jeu.comparerCartes(neufAtout, asAtout, Couleur.Coeur)).toBe(1);
      expect(jeu.comparerCartes(asAtout, valetAtout, Couleur.Coeur)).toBe(-1);
    });

    it("devrait comparer deux cartes normales selon la couleur demandée", () => {
      (jeu as any).atout = Couleur.Coeur;

      const asPique = new Carte(Valeur.As, "As", Couleur.Pique); // Couleur demandée
      const dixPique = new Carte(Valeur.Dix, "10", Couleur.Pique); // Couleur demandée
      const roiCarreau = new Carte(Valeur.Roi, "Roi", Couleur.Carreau); // Autre couleur

      // As > 10
      expect(jeu.comparerCartes(asPique, dixPique, Couleur.Pique)).toBe(1);
      // As (couleur demandée) bat Roi de Carreau
      expect(jeu.comparerCartes(asPique, roiCarreau, Couleur.Pique)).toBe(1);
      // Dix de pique bat Roi de Carreau
      expect(jeu.comparerCartes(dixPique, roiCarreau, Couleur.Pique)).toBe(1);
    });
  });

  describe("Obligations de jeu (cartesJouables)", () => {
    it("devrait permettre de tout jouer si on est le premier (pas de couleur demandée)", () => {
      (jeu as any).atout = Couleur.Coeur;
      const main = [
        new Carte(Valeur.Sept, "7", Couleur.Pique),
        new Carte(Valeur.As, "As", Couleur.Coeur),
        new Carte(Valeur.Dix, "10", Couleur.Carreau)
      ];

      const jouables = jeu.cartesJouables(main, null, null, false);
      expect(jouables).toEqual([0, 1, 2]);
    });

    it("devrait obliger à fournir la couleur demandée si possible", () => {
      (jeu as any).atout = Couleur.Coeur;
      const main = [
        new Carte(Valeur.Sept, "7", Couleur.Pique), // Pique
        new Carte(Valeur.As, "As", Couleur.Coeur), // Atout (Coeur)
        new Carte(Valeur.Dix, "10", Couleur.Pique) // Pique
      ];

      // Couleur demandée : Pique
      const jouables = jeu.cartesJouables(main, Couleur.Pique, new Carte(Valeur.Roi, "Roi", Couleur.Pique), false);
      // On doit impérativement jouer du Pique (indices 0 et 2)
      expect(jouables).toEqual([0, 2]);
    });

    it("devrait obliger à monter à l'atout si l'atout est demandé", () => {
      (jeu as any).atout = Couleur.Coeur;
      const main = [
        new Carte(Valeur.As, "As", Couleur.Coeur),     // Atout fort
        new Carte(Valeur.Sept, "7", Couleur.Coeur),   // Atout faible
        new Carte(Valeur.Dix, "10", Couleur.Pique)    // Hors atout
      ];

      // Atout demandé, la carte maître est le Roi de Coeur
      const carteMaitre = new Carte(Valeur.Roi, "Roi", Couleur.Coeur);
      const jouables = jeu.cartesJouables(main, Couleur.Coeur, carteMaitre, false);

      // L'As de Coeur est plus fort que le Roi de Coeur à l'atout. Le 7 de Coeur est moins fort.
      // On doit monter si on peut, donc seul l'As est jouable (indice 0)
      expect(jouables).toEqual([0]);
    });

    it("devrait autoriser tous les atouts si on ne peut pas monter", () => {
      (jeu as any).atout = Couleur.Coeur;
      const main = [
        new Carte(Valeur.Sept, "7", Couleur.Coeur),   // Atout faible
        new Carte(Valeur.Huit, "8", Couleur.Coeur),   // Atout faible
        new Carte(Valeur.Dix, "10", Couleur.Pique)    // Hors atout
      ];

      // Atout demandé, la carte maître est l'As de Coeur (très fort)
      const carteMaitre = new Carte(Valeur.As, "As", Couleur.Coeur);
      const jouables = jeu.cartesJouables(main, Couleur.Coeur, carteMaitre, false);

      // On ne peut pas monter, donc on peut fournir n'importe quel atout (indices 0 et 1)
      expect(jouables).toEqual([0, 1]);
    });

    it("devrait obliger à couper (jouer atout) si on n'a pas la couleur demandée", () => {
      (jeu as any).atout = Couleur.Coeur;
      const main = [
        new Carte(Valeur.Sept, "7", Couleur.Coeur), // Atout
        new Carte(Valeur.Dix, "10", Couleur.Pique)  // Autre
      ];

      // Couleur demandée : Carreau. Carte maître : As de Carreau.
      // On n'a pas de Carreau, mais on a un atout (Coeur). On doit couper.
      const jouables = jeu.cartesJouables(main, Couleur.Carreau, new Carte(Valeur.As, "As", Couleur.Carreau), false);
      expect(jouables).toEqual([0]);
    });

    it("devrait dispenser de couper si le partenaire est maître", () => {
      (jeu as any).atout = Couleur.Coeur;
      const main = [
        new Carte(Valeur.Sept, "7", Couleur.Coeur), // Atout
        new Carte(Valeur.Dix, "10", Couleur.Pique)  // Autre
      ];

      // Couleur demandée : Carreau. Le partenaire est maître.
      // On n'a pas de Carreau. Puisque le partenaire est maître, on peut jouer n'importe quoi (défausse ou coupe).
      const jouables = jeu.cartesJouables(main, Couleur.Carreau, new Carte(Valeur.As, "As", Couleur.Carreau), true);
      expect(jouables).toEqual([0, 1]);
    });

    it("devrait obliger à sur-couper si quelqu'un a déjà coupé", () => {
      (jeu as any).atout = Couleur.Coeur;
      const main = [
        new Carte(Valeur.Valet, "Valet", Couleur.Coeur), // Atout très fort (indice 0)
        new Carte(Valeur.Sept, "7", Couleur.Coeur),     // Atout faible (indice 1)
        new Carte(Valeur.Dix, "10", Couleur.Pique)      // Hors atout (indice 2)
      ];

      // Couleur demandée : Carreau. Carte maître : Dame de Coeur (coupe précédente).
      // On n'a pas de Carreau. On doit couper, et comme la carte maître est un atout (Dame),
      // on doit sur-couper si on peut. Le Valet d'atout est plus fort, mais le 7 est moins fort.
      // Donc on doit obligatoirement jouer le Valet (indice 0).
      const jouables = jeu.cartesJouables(main, Couleur.Carreau, new Carte(Valeur.Dame, "Dame", Couleur.Coeur), false);
      expect(jouables).toEqual([0]);
    });
  });
});
