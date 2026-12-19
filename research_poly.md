# Recherche Polymarket : quelles stratégies résistent aux coûts ?

Généré le 2026-12-14T21:13Z · source : polymarket · 4280 marchés résolus (2800 événements) du 2025-01-03 au 2026-12-08.
Période jamais vue (test) : à partir du 2026-04-17. Pas médian de l'historique : 60.0 min.

## Verdict

Aucune des 6 stratégies testées ne passe la règle fixée à l'avance : aucun avantage prouvé une fois les coûts déduits. Le bot tourne donc en MODE OBSERVATION, sans aucune mise ; il surveille favori_echeance, qui perd de l'argent sur la période jamais vue (-7.00 % par trade, 87 % de gagnants pour un prix moyen payé de 0.937). Il ne faut pas en attendre de gain : la référence au hasard fait +5.38 % par trade.

Choix pour le bot : **favori_echeance** {"prix_min": 0.9, "prix_max": 0.97, "jours_max": 3} (NON validée, mode observation). Aucune stratégie ne remplit la règle de sélection sur la période jamais vue.

## Règle de sélection (fixée avant les résultats)

Éligible si, sur le dernier tiers jamais vu et coûts déduits : au moins 50 trades sur 30 événements, rendement moyen positif avec t par événement >= 2,65 (6 stratégies testées), rendement sur capital immobilisé supérieur à la référence hasard, pire baisse du portefeuille simulé <= 25 %, et rendement moyen encore positif avec les frais taker au plus haut taux officiel (0,07 x prix x (1 - prix) par part) partout (pour un ordre limite, sans frais : rendement encore positif si l'exécution exige que le prix passe 2 centimes sous la limite). Parmi les éligibles : meilleur rendement annualisé du portefeuille simulé. Sinon : aucune stratégie validée, mode observation sans mise.

## Résultats sur la période jamais vue, coûts déduits

| Stratégie | Trades | Gagnants | Prix moyen payé | Gain par part | Rendement par trade | t | Jours bloqués | Capital immobilisé (par an) | Pire série | Portefeuille 100 $ | Pire baisse | Test de résistance (1) | Éligible |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| favori_echeance | 198 | 87 % | 0.937 | -6.34 c | -7,00 % | -2.44 | 3.3 | -753 % | 3 | -58,14 % (173 trades) | 61 % | -7,11 % | non |
| longshot_fade | 179 | 92 % | 0.967 | -4.54 c | -4,74 % | -2.42 | 8.3 | -206 % | 2 | -40,09 % (132 trades) | 43 % | -4,79 % | non |
| suivi_mouvement | 954 | 56 % | 0.603 | -4.53 c | -3,99 % | -1.65 | 17.3 | -163 % | 11 | -65,38 % (165 trades) | 66 % | -4,75 % | non |
| contre_mouvement | 620 | 45 % | 0.419 | +3.35 c | +12,94 % | 1.72 | 18.3 | +157 % | 15 | +347,68 % (203 trades) | 55 % | +11,66 % | non |
| contre_mouvement_hors_sport | 266 | 48 % | 0.473 | +1.23 c | +12,98 % | 1.69 | 30.5 | +31 % | 7 | +139,89 % (96 trades) | 52 % | +11,79 % | non |
| contre_mouvement_maker | 212 | 47 % | 0.432 | +3.48 c | +17,09 % | 1.33 | 29.1 | +105 % | 12 | +20,07 % (91 trades) | 71 % | +15,47 % | non |
| hasard | 1068 | 51 % | 0.517 | -0.70 c | +5,38 % | 0.96 | 21.3 | -24 % | 8 | +532,34 % (149 trades) | 32 % | +4,32 % | non |

(1) Frais taker au taux maximum (0,07) partout ; pour l'ordre limite (maker, sans frais) : exécution seulement si le prix passe 2 centimes sous la limite.

## Détail par stratégie

### favori_echeance

Acheter le favori (issue cotée entre 80-90 % et 97 %) dans les derniers jours avant l'échéance et attendre la résolution.

- Paramètres retenus sur l'apprentissage : `{"prix_min": 0.9, "prix_max": 0.97, "jours_max": 3}` (9 combinaison(s) essayée(s))
- Apprentissage : 211 trades, -6,28 % par trade, t = -2.52
- Test avec écart de prix doublé et frais au taux max : -7,89 % par trade
- Refus : rendement moyen négatif ou nul (-7.00 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (61 %) ; ne survit pas aux frais taker au taux maximum

### longshot_fade

Marchés Oui/Non : acheter Non quand le Oui est un outsider (5 à 15 %), jusqu'à 60 jours avant l'échéance, et attendre la résolution.

- Paramètres retenus sur l'apprentissage : `{"seuil_oui": 0.05, "prix_max": 0.97, "jours_max": 14}` (6 combinaison(s) essayée(s))
- Apprentissage : 261 trades, -6,14 % par trade, t = -3.39
- Test avec écart de prix doublé et frais au taux max : -5,92 % par trade
- Refus : rendement moyen négatif ou nul (-4.74 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (43 %) ; ne survit pas aux frais taker au taux maximum

### suivi_mouvement

Suivre un gros mouvement de prix (8 à 15 points en quelques heures), sortie après 24 h ou à la résolution.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.08, "fenetre_h": 12, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 1312 trades, -4,47 % par trade, t = -1.78
- Test avec écart de prix doublé et frais au taux max : -6,74 % par trade
- Refus : rendement moyen négatif ou nul (-3.99 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (66 %) ; ne survit pas aux frais taker au taux maximum

### contre_mouvement

Parier contre un gros mouvement de prix (retour après excès), sortie après 24 h ou à la résolution.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.15, "fenetre_h": 3, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 852 trades, +17,65 % par trade, t = 2.43
- Test avec écart de prix doublé et frais au taux max : +8,26 % par trade
- Refus : avantage non prouvé (t = 1.72, il faut 2.65) ; pire baisse trop forte (55 %)

### contre_mouvement_hors_sport

Contre mouvement en excluant le sport (en plein match, un gros mouvement est souvent une vraie information). Achat immédiat, frais taker.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.08, "fenetre_h": 3, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 502 trades, +18,23 % par trade, t = 2.03
- Test avec écart de prix doublé et frais au taux max : +8,34 % par trade
- Refus : avantage non prouvé (t = 1.69, il faut 2.65) ; pire baisse trop forte (52 %)

### contre_mouvement_maker

Contre mouvement acheté par ordre limite 1 centime sous le prix (aucun frais), exécuté seulement si le prix passe ensuite 1 centime sous la limite dans les 6 h, gardé jusqu'à la résolution. Avec ou sans le sport.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.08, "fenetre_h": 3, "filtre": "hors_sport"}` (8 combinaison(s) essayée(s))
- Apprentissage : 391 trades, +9,81 % par trade, t = 1.73
- Test avec écart de prix doublé et frais au taux max : +15,47 % par trade
- Refus : avantage non prouvé (t = 1.33, il faut 2.65) ; pire baisse trop forte (71 %)

### hasard

Référence naïve : une issue au hasard, à un moment au hasard, gardée jusqu'à la résolution. Doit perdre à peu près les coûts.

- Paramètres retenus sur l'apprentissage : `{"proba": 0.005}` (1 combinaison(s) essayée(s))
- Apprentissage : 1050 trades, +1,81 % par trade, t = -0.08
- Test avec écart de prix doublé et frais au taux max : +1,21 % par trade
- Refus : référence, jamais sélectionnable ; avantage non prouvé (t = 0.96, il faut 2.65) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (32 %)

## Limites à garder en tête

- L'historique ne contient pas le carnet d'ordres : le prix payé est le prix de l'historique plus un demi-écart supposé (1 centime au minimum). Sur un marché peu liquide, l'écart réel peut être bien plus large.
- Frais taker : formule officielle taux x prix x (1 - prix) par part, avec le plus haut taux officiel de la catégorie (ou celui du marché s'il est plus haut), même pour les anciens marchés qui étaient sans frais. Le test de résistance applique 0,07, le plus haut taux officiel, à tous les marchés.
- Les marchés sont choisis d'après leur volume final, connu seulement après coup : léger biais favorable.
- L'échéance utilisée est celle affichée par Gamma aujourd'hui ; elle a pu être modifiée pendant la vie du marché.
- Près de l'échéance, un prix de 95 % peut refléter un résultat déjà connu mais pas encore réglé (risque de litige) : le rendement paraît facile mais le capital reste bloqué jusqu'au règlement.
- Le rendement « sur capital immobilisé » suppose que chaque dollar libéré est replacé aussitôt : le portefeuille simulé, lui, respecte les limites réelles du bot.
- 48 combinaisons de paramètres essayées, toutes sur la période d'apprentissage ; la période de test n'a servi qu'une fois par stratégie.
- Les performances passées, même sur une période jamais vue, ne garantissent rien pour la suite.
