import { describe, it, expect } from "vitest";
import {
  creerPaquet32,
  creerPaquet52,
  creerPaquet54,
  creerPaquet78,
  triParInsertion,
  triABulles,
  comparateurValeur,
  Carte,
  Couleur,
  Valeur
} from "../models";

describe("Modèles de cartes et algorithmes", () => {
  describe("Création des paquets", () => {
    it("creerPaquet32 devrait générer 32 cartes", () => {
      const paquet = creerPaquet32();
      expect(paquet.length).toBe(32);
      // Vérifier la présence de l'As de Cœur
      const asCoeur = paquet.find(c => c.nom === "As" && c.couleur === Couleur.Coeur);
      expect(asCoeur).toBeDefined();
    });

    it("creerPaquet52 devrait générer 52 cartes", () => {
      const paquet = creerPaquet52();
      expect(paquet.length).toBe(52);
    });

    it("creerPaquet54 devrait générer 54 cartes dont 2 Jokers", () => {
      const paquet = creerPaquet54();
      expect(paquet.length).toBe(54);
      const jokers = paquet.filter(c => c.valeur === Valeur.Joker);
      expect(jokers.length).toBe(2);
      expect(jokers.map(j => j.nom)).toContain("Joker Rouge");
      expect(jokers.map(j => j.nom)).toContain("Joker Noir");
    });

    it("creerPaquet78 devrait générer 78 cartes (Tarot)", () => {
      const paquet = creerPaquet78();
      expect(paquet.length).toBe(78);
      // Vérifier la présence de l'Excuse
      const excuse = paquet.find(c => c.valeur === Valeur.Excuse);
      expect(excuse).toBeDefined();
      // Vérifier la présence du 21 d'atout
      const atout21 = paquet.find(c => c.nom === "21" && c.couleur === Couleur.Atout);
      expect(atout21).toBeDefined();
    });
  });

  describe("Algorithmes de tri manuel (sans Array.prototype.sort)", () => {
    const genererCartesDesordonnees = () => [
      new Carte(Valeur.Dix, "10", Couleur.Coeur),
      new Carte(Valeur.Deux, "2", Couleur.Coeur),
      new Carte(Valeur.As, "As", Couleur.Coeur),
      new Carte(Valeur.Roi, "Roi", Couleur.Coeur),
      new Carte(Valeur.Valet, "Valet", Couleur.Coeur),
    ];

    it("triParInsertion devrait trier correctement les cartes par valeur ascendante", () => {
      const cartes = genererCartesDesordonnees();
      const triees = triParInsertion(cartes, comparateurValeur);
      expect(triees.map(c => c.valeur)).toEqual([
        Valeur.Deux,
        Valeur.Dix,
        Valeur.Valet,
        Valeur.Roi,
        Valeur.As
      ]);
    });

    it("triABulles devrait trier correctement les cartes par valeur ascendante", () => {
      const cartes = genererCartesDesordonnees();
      const triees = triABulles(cartes, comparateurValeur);
      expect(triees.map(c => c.valeur)).toEqual([
        Valeur.Deux,
        Valeur.Dix,
        Valeur.Valet,
        Valeur.Roi,
        Valeur.As
      ]);
    });
  });
});
