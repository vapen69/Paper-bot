# Recherche Polymarket : quelles stratégies résistent aux coûts ?

Généré le 2026-12-28T13:27Z · source : polymarket · 4246 marchés résolus (2748 événements) du 2025-01-03 au 2026-12-08.
Période jamais vue (test) : à partir du 2026-04-17. Pas médian de l'historique : 60.0 min.

## Verdict

Aucune des 6 stratégies testées ne passe la règle fixée à l'avance : aucun avantage prouvé une fois les coûts déduits. Le bot tourne donc en MODE OBSERVATION, sans aucune mise ; il surveille favori_echeance, qui perd de l'argent sur la période jamais vue (-7.95 % par trade, 87 % de gagnants pour un prix moyen payé de 0.939). Il ne faut pas en attendre de gain : la référence au hasard fait +3.54 % par trade.

Choix pour le bot : **favori_echeance** {"prix_min": 0.9, "prix_max": 0.97, "jours_max": 3} (NON validée, mode observation). Aucune stratégie ne remplit la règle de sélection sur la période jamais vue.

## Règle de sélection (fixée avant les résultats)

Éligible si, sur le dernier tiers jamais vu et coûts déduits : au moins 50 trades sur 30 événements, rendement moyen positif avec t par événement >= 2,65 (6 stratégies testées), rendement sur capital immobilisé supérieur à la référence hasard, pire baisse du portefeuille simulé <= 25 %, et rendement moyen encore positif avec les frais taker au plus haut taux officiel (0,07 x prix x (1 - prix) par part) partout (pour un ordre limite, sans frais : rendement encore positif si l'exécution exige que le prix passe 2 centimes sous la limite). Parmi les éligibles : meilleur rendement annualisé du portefeuille simulé. Sinon : aucune stratégie validée, mode observation sans mise.

## Résultats sur la période jamais vue, coûts déduits

| Stratégie | Trades | Gagnants | Prix moyen payé | Gain par part | Rendement par trade | t | Jours bloqués | Capital immobilisé (par an) | Pire série | Portefeuille 100 $ | Pire baisse | Test de résistance (1) | Éligible |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| favori_echeance | 203 | 87 % | 0.939 | -7.18 c | -7,95 % | -2.93 | 3.3 | -847 % | 3 | -58,15 % (177 trades) | 60 % | -8,05 % | non |
| longshot_fade | 187 | 92 % | 0.967 | -4.68 c | -4,89 % | -2.46 | 8.1 | -218 % | 2 | -38,93 % (139 trades) | 42 % | -4,95 % | non |
| suivi_mouvement | 995 | 55 % | 0.599 | -4.49 c | -3,21 % | -1.27 | 16.8 | -167 % | 8 | -44,84 % (160 trades) | 64 % | -4,00 % | non |
| contre_mouvement | 637 | 47 % | 0.421 | +5.02 c | +19,14 % | 2.64 | 17.7 | +244 % | 12 | +211,43 % (200 trades) | 68 % | +17,78 % | non |
| contre_mouvement_hors_sport | 278 | 47 % | 0.465 | +0.65 c | +9,46 % | 1.40 | 30.1 | +17 % | 10 | +63,92 % (91 trades) | 51 % | +8,30 % | non |
| contre_mouvement_maker | 225 | 44 % | 0.426 | +0.91 c | +8,13 % | 0.62 | 28.7 | +28 % | 16 | -35,66 % (89 trades) | 79 % | +8,84 % | non |
| hasard | 1112 | 51 % | 0.526 | -1.27 c | +3,54 % | 1.06 | 20.3 | -44 % | 7 | +0,54 % (152 trades) | 66 % | +2,53 % | non |

(1) Frais taker au taux maximum (0,07) partout ; pour l'ordre limite (maker, sans frais) : exécution seulement si le prix passe 2 centimes sous la limite.

## Détail par stratégie

### favori_echeance

Acheter le favori (issue cotée entre 80-90 % et 97 %) dans les derniers jours avant l'échéance et attendre la résolution.

- Paramètres retenus sur l'apprentissage : `{"prix_min": 0.9, "prix_max": 0.97, "jours_max": 3}` (9 combinaison(s) essayée(s))
- Apprentissage : 198 trades, -6,87 % par trade, t = -2.72
- Test avec écart de prix doublé et frais au taux max : -8,96 % par trade
- Refus : rendement moyen négatif ou nul (-7.95 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (60 %) ; ne survit pas aux frais taker au taux maximum

### longshot_fade

Marchés Oui/Non : acheter Non quand le Oui est un outsider (5 à 15 %), jusqu'à 60 jours avant l'échéance, et attendre la résolution.

- Paramètres retenus sur l'apprentissage : `{"seuil_oui": 0.05, "prix_max": 0.97, "jours_max": 14}` (6 combinaison(s) essayée(s))
- Apprentissage : 235 trades, -8,08 % par trade, t = -3.76
- Test avec écart de prix doublé et frais au taux max : -6,16 % par trade
- Refus : rendement moyen négatif ou nul (-4.89 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (42 %) ; ne survit pas aux frais taker au taux maximum

### suivi_mouvement

Suivre un gros mouvement de prix (8 à 15 points en quelques heures), sortie après 24 h ou à la résolution.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.08, "fenetre_h": 12, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 1224 trades, -3,05 % par trade, t = -1.00
- Test avec écart de prix doublé et frais au taux max : -6,05 % par trade
- Refus : rendement moyen négatif ou nul (-3.21 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (64 %) ; ne survit pas aux frais taker au taux maximum

### contre_mouvement

Parier contre un gros mouvement de prix (retour après excès), sortie après 24 h ou à la résolution.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.15, "fenetre_h": 3, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 774 trades, +17,87 % par trade, t = 2.52
- Test avec écart de prix doublé et frais au taux max : +14,13 % par trade
- Refus : avantage non prouvé (t = 2.64, il faut 2.65) ; pire baisse trop forte (68 %)

### contre_mouvement_hors_sport

Contre mouvement en excluant le sport (en plein match, un gros mouvement est souvent une vraie information). Achat immédiat, frais taker.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.08, "fenetre_h": 3, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 481 trades, +22,47 % par trade, t = 2.40
- Test avec écart de prix doublé et frais au taux max : +4,97 % par trade
- Refus : avantage non prouvé (t = 1.40, il faut 2.65) ; pire baisse trop forte (51 %)

### contre_mouvement_maker

Contre mouvement acheté par ordre limite 1 centime sous le prix (aucun frais), exécuté seulement si le prix passe ensuite 1 centime sous la limite dans les 6 h, gardé jusqu'à la résolution. Avec ou sans le sport.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.08, "fenetre_h": 3, "filtre": "hors_sport"}` (8 combinaison(s) essayée(s))
- Apprentissage : 385 trades, +8,18 % par trade, t = 1.54
- Test avec écart de prix doublé et frais au taux max : +8,84 % par trade
- Refus : avantage non prouvé (t = 0.62, il faut 2.65) ; pire baisse trop forte (79 %)

### hasard

Référence naïve : une issue au hasard, à un moment au hasard, gardée jusqu'à la résolution. Doit perdre à peu près les coûts.

- Paramètres retenus sur l'apprentissage : `{"proba": 0.005}` (1 combinaison(s) essayée(s))
- Apprentissage : 1011 trades, +6,66 % par trade, t = 0.92
- Test avec écart de prix doublé et frais au taux max : -0,40 % par trade
- Refus : référence, jamais sélectionnable ; avantage non prouvé (t = 1.06, il faut 2.65) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (66 %)

## Limites à garder en tête

- L'historique ne contient pas le carnet d'ordres : le prix payé est le prix de l'historique plus un demi-écart supposé (1 centime au minimum). Sur un marché peu liquide, l'écart réel peut être bien plus large.
- Frais taker : formule officielle taux x prix x (1 - prix) par part, avec le plus haut taux officiel de la catégorie (ou celui du marché s'il est plus haut), même pour les anciens marchés qui étaient sans frais. Le test de résistance applique 0,07, le plus haut taux officiel, à tous les marchés.
- Les marchés sont choisis d'après leur volume final, connu seulement après coup : léger biais favorable.
- L'échéance utilisée est celle affichée par Gamma aujourd'hui ; elle a pu être modifiée pendant la vie du marché.
- Près de l'échéance, un prix de 95 % peut refléter un résultat déjà connu mais pas encore réglé (risque de litige) : le rendement paraît facile mais le capital reste bloqué jusqu'au règlement.
- Le rendement « sur capital immobilisé » suppose que chaque dollar libéré est replacé aussitôt : le portefeuille simulé, lui, respecte les limites réelles du bot.
- 48 combinaisons de paramètres essayées, toutes sur la période d'apprentissage ; la période de test n'a servi qu'une fois par stratégie.
- Les performances passées, même sur une période jamais vue, ne garantissent rien pour la suite.
