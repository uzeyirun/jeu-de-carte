# Jeux de cartes – Bataille, Belote, Tarot

Application web de jeux de cartes développée en **TypeScript** dans le cadre de la **SAÉ 3.01** du BUT Informatique (Université de Lorraine).
Trois jeux sont jouables dans le navigateur contre l'ordinateur : la **Bataille**, la **Belote** et le **Tarot**.

**▶ [Jouer en ligne](https://uzeyirun.github.io/jeu-de-carte/)**

[![Tests et mise en ligne](https://github.com/uzeyirun/jeu-de-carte/actions/workflows/deploy.yml/badge.svg)](https://github.com/uzeyirun/jeu-de-carte/actions/workflows/deploy.yml)

Projet réalisé en binôme (BUT Informatique, 2e année).

## Fonctionnalités

- **Bataille** (2 joueurs, 52 cartes) avec gestion des égalités en chaîne.
- **Belote** (4 joueurs, 32 cartes) : prise à l'atout, règles officielles (fournir, couper, monter à l'atout, partenaire maître), comptage des points.
- **Tarot** (4 joueurs, 78 cartes) : enchères (Garde / Passer), chien, écart, bouts et calcul du contrat.
- **Joueurs ordinateur** : décisions de prise et coups choisis parmi les cartes autorisées par les règles.
- **Sauvegarde et reprise** d'une partie (localStorage, format JSON).
- **Replay** d'une partie terminée, action par action.

## Conception

- Programmation orientée objet : classe abstraite `Jeu`, dont héritent `Bataille`, `Belote` et `Tarot`.
- Modèles `Carte` et `Joueur` sérialisables en JSON, création des paquets (32, 52, 54 et 78 cartes).
- Algorithmes de tri implémentés à la main (tri par insertion, tri à bulles).

## Tests

18 tests unitaires avec **Vitest** (environnement jsdom) :

- `src/__tests__/belote.test.ts` : calcul des points, comparaison des cartes, obligations de jeu (12 tests).
- `src/__tests__/models.test.ts` : création des paquets et algorithmes de tri (6 tests).

À chaque modification, GitHub Actions relance les tests, compile le projet et met à jour la version en ligne (`.github/workflows/deploy.yml`).

## Technologies

TypeScript · Vite · Vitest · HTML5 / CSS3

## Lancer le projet

```bash
npm install
npm run dev      # serveur de développement
npm test         # lance les 18 tests unitaires
npm run build    # vérification TypeScript + build de production
```

## Structure

```
src/
├── main.ts          # menu, saisie des noms, sauvegardes, replay
├── models.ts        # Carte, Joueur, paquets, tris, classe abstraite Jeu
├── cartes.ts        # rendu HTML des cartes
├── bataille.ts      # jeu de la Bataille
├── belote.ts        # jeu de la Belote
├── tarot.ts         # jeu du Tarot
├── style.css
└── __tests__/       # tests Vitest
```
