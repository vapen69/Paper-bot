# Recherche Polymarket : quelles stratégies résistent aux coûts ?

Généré le 2026-11-30T15:48Z · source : polymarket · 4450 marchés résolus (2930 événements) du 2025-01-03 au 2026-11-30.
Période jamais vue (test) : à partir du 2026-04-12. Pas médian de l'historique : 60.0 min.

## Verdict

Aucune des 4 stratégies testées ne passe la règle fixée à l'avance : aucun avantage prouvé une fois les coûts déduits. Le bot tourne donc en MODE OBSERVATION, sans aucune mise ; il surveille favori_echeance, qui perd de l'argent sur la période jamais vue (-7.67 % par trade, 87 % de gagnants pour un prix moyen payé de 0.940). Il ne faut pas en attendre de gain : la référence au hasard fait +3.65 % par trade.

Choix pour le bot : **favori_echeance** {"prix_min": 0.9, "prix_max": 0.97, "jours_max": 3} (NON validée, mode observation). Aucune stratégie ne remplit la règle de sélection sur la période jamais vue.

## Règle de sélection (fixée avant les résultats)

Éligible si, sur le dernier tiers jamais vu et coûts déduits : au moins 50 trades sur 30 événements, rendement moyen positif avec t par événement >= 2,5, rendement sur capital immobilisé supérieur à la référence hasard, pire baisse du portefeuille simulé <= 25 %, et rendement moyen encore positif avec les frais taker au plus haut taux officiel (0,07 x prix x (1 - prix) par part) partout. Parmi les éligibles : meilleur rendement annualisé du portefeuille simulé. Sinon : aucune stratégie validée, mode observation sans mise.

## Résultats sur la période jamais vue, coûts déduits

| Stratégie | Trades | Gagnants | Prix moyen payé | Gain par part | Rendement par trade | t | Jours bloqués | Capital immobilisé (par an) | Pire série | Portefeuille 100 $ | Pire baisse | Avec frais max (0,07) | Éligible |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| favori_echeance | 201 | 87 % | 0.940 | -6.88 c | -7,67 % | -3.22 | 3.3 | -808 % | 3 | -61,60 % (177 trades) | 64 % | -7,78 % | non |
| longshot_fade | 185 | 92 % | 0.967 | -4.21 c | -4,39 % | -2.39 | 8.2 | -193 % | 2 | -43,06 % (137 trades) | 44 % | -4,45 % | non |
| suivi_mouvement | 1012 | 56 % | 0.599 | -3.33 c | -0,66 % | -0.45 | 19.0 | -109 % | 8 | -14,72 % (153 trades) | 73 % | -1,48 % | non |
| contre_mouvement | 640 | 47 % | 0.424 | +4.57 c | +17,68 % | 2.25 | 19.0 | +205 % | 12 | +308,17 % (153 trades) | 62 % | +16,35 % | non |
| hasard | 1107 | 51 % | 0.524 | -1.26 c | +3,65 % | 1.14 | 21.4 | -41 % | 7 | +9,70 % (156 trades) | 45 % | +2,63 % | non |

## Détail par stratégie

### favori_echeance

Acheter le favori (issue cotée entre 80-90 % et 97 %) dans les derniers jours avant l'échéance et attendre la résolution.

- Paramètres retenus sur l'apprentissage : `{"prix_min": 0.9, "prix_max": 0.97, "jours_max": 3}` (9 combinaison(s) essayée(s))
- Apprentissage : 213 trades, -4,36 % par trade, t = -2.10
- Test avec écart de prix doublé et frais au taux max : -8,73 % par trade
- Refus : rendement moyen négatif ou nul (-7.67 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (64 %) ; ne survit pas aux frais taker au taux maximum

### longshot_fade

Marchés Oui/Non : acheter Non quand le Oui est un outsider (5 à 15 %), jusqu'à 60 jours avant l'échéance, et attendre la résolution.

- Paramètres retenus sur l'apprentissage : `{"seuil_oui": 0.05, "prix_max": 0.97, "jours_max": 14}` (6 combinaison(s) essayée(s))
- Apprentissage : 257 trades, -6,28 % par trade, t = -3.28
- Test avec écart de prix doublé et frais au taux max : -5,59 % par trade
- Refus : rendement moyen négatif ou nul (-4.39 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (44 %) ; ne survit pas aux frais taker au taux maximum

### suivi_mouvement

Suivre un gros mouvement de prix (8 à 15 points en quelques heures), sortie après 24 h ou à la résolution.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.08, "fenetre_h": 12, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 1388 trades, -5,30 % par trade, t = -2.32
- Test avec écart de prix doublé et frais au taux max : -3,60 % par trade
- Refus : rendement moyen négatif ou nul (-0.66 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (73 %) ; ne survit pas aux frais taker au taux maximum

### contre_mouvement

Parier contre un gros mouvement de prix (retour après excès), sortie après 24 h ou à la résolution.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.15, "fenetre_h": 3, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 907 trades, +15,56 % par trade, t = 2.38
- Test avec écart de prix doublé et frais au taux max : +12,73 % par trade
- Refus : avantage non prouvé (t = 2.25, il faut 2.5) ; pire baisse trop forte (62 %)

### hasard

Référence naïve : une issue au hasard, à un moment au hasard, gardée jusqu'à la résolution. Doit perdre à peu près les coûts.

- Paramètres retenus sur l'apprentissage : `{"proba": 0.005}` (1 combinaison(s) essayée(s))
- Apprentissage : 1107 trades, +6,03 % par trade, t = 0.90
- Test avec écart de prix doublé et frais au taux max : -0,29 % par trade
- Refus : référence, jamais sélectionnable ; avantage non prouvé (t = 1.14, il faut 2.5) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (45 %)

## Limites à garder en tête

- L'historique ne contient pas le carnet d'ordres : le prix payé est le prix de l'historique plus un demi-écart supposé (1 centime au minimum). Sur un marché peu liquide, l'écart réel peut être bien plus large.
- Frais taker : formule officielle taux x prix x (1 - prix) par part, avec le plus haut taux officiel de la catégorie (ou celui du marché s'il est plus haut), même pour les anciens marchés qui étaient sans frais. Le test de résistance applique 0,07, le plus haut taux officiel, à tous les marchés.
- Les marchés sont choisis d'après leur volume final, connu seulement après coup : léger biais favorable.
- L'échéance utilisée est celle affichée par Gamma aujourd'hui ; elle a pu être modifiée pendant la vie du marché.
- Près de l'échéance, un prix de 95 % peut refléter un résultat déjà connu mais pas encore réglé (risque de litige) : le rendement paraît facile mais le capital reste bloqué jusqu'au règlement.
- Le rendement « sur capital immobilisé » suppose que chaque dollar libéré est replacé aussitôt : le portefeuille simulé, lui, respecte les limites réelles du bot.
- 32 combinaisons de paramètres essayées, toutes sur la période d'apprentissage ; la période de test n'a servi qu'une fois par stratégie.
- Les performances passées, même sur une période jamais vue, ne garantissent rien pour la suite.
