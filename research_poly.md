# Recherche Polymarket : quelles stratégies résistent aux coûts ?

Généré le 2026-12-08T11:28Z · source : polymarket · 4458 marchés résolus (2955 événements) du 2025-01-03 au 2026-12-08.
Période jamais vue (test) : à partir du 2026-04-17. Pas médian de l'historique : 60.0 min.

## Verdict

Aucune des 6 stratégies testées ne passe la règle fixée à l'avance : aucun avantage prouvé une fois les coûts déduits. Le bot tourne donc en MODE OBSERVATION, sans aucune mise ; il surveille favori_echeance, qui perd de l'argent sur la période jamais vue (-7.09 % par trade, 87 % de gagnants pour un prix moyen payé de 0.939). Il ne faut pas en attendre de gain : la référence au hasard fait +3.48 % par trade.

Choix pour le bot : **favori_echeance** {"prix_min": 0.9, "prix_max": 0.97, "jours_max": 3} (NON validée, mode observation). Aucune stratégie ne remplit la règle de sélection sur la période jamais vue.

## Règle de sélection (fixée avant les résultats)

Éligible si, sur le dernier tiers jamais vu et coûts déduits : au moins 50 trades sur 30 événements, rendement moyen positif avec t par événement >= 2,65 (6 stratégies testées), rendement sur capital immobilisé supérieur à la référence hasard, pire baisse du portefeuille simulé <= 25 %, et rendement moyen encore positif avec les frais taker au plus haut taux officiel (0,07 x prix x (1 - prix) par part) partout (pour un ordre limite, sans frais : rendement encore positif si l'exécution exige que le prix passe 2 centimes sous la limite). Parmi les éligibles : meilleur rendement annualisé du portefeuille simulé. Sinon : aucune stratégie validée, mode observation sans mise.

## Résultats sur la période jamais vue, coûts déduits

| Stratégie | Trades | Gagnants | Prix moyen payé | Gain par part | Rendement par trade | t | Jours bloqués | Capital immobilisé (par an) | Pire série | Portefeuille 100 $ | Pire baisse | Test de résistance (1) | Éligible |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| favori_echeance | 215 | 87 % | 0.939 | -6.41 c | -7,09 % | -2.84 | 3.2 | -769 % | 3 | -63,53 % (179 trades) | 66 % | -7,20 % | non |
| longshot_fade | 193 | 92 % | 0.967 | -4.48 c | -4,67 % | -2.59 | 7.9 | -213 % | 2 | -39,71 % (140 trades) | 42 % | -4,73 % | non |
| suivi_mouvement | 684 | 57 % | 0.618 | -4.57 c | -4,56 % | -1.12 | 17.3 | -156 % | 10 | -39,63 % (168 trades) | 64 % | -5,29 % | non |
| contre_mouvement | 652 | 44 % | 0.421 | +2.14 c | +11,27 % | 1.51 | 17.6 | +104 % | 14 | +171,22 % (205 trades) | 68 % | +10,00 % | non |
| contre_mouvement_hors_sport | 247 | 52 % | 0.441 | +7.71 c | +30,45 % | 2.87 | 27.3 | +238 % | 13 | +140,27 % (100 trades) | 70 % | +29,01 % | non |
| contre_mouvement_maker | 225 | 45 % | 0.443 | +1.08 c | +9,54 % | 1.27 | 28.3 | +33 % | 12 | +257,59 % (102 trades) | 65 % | +7,44 % | non |
| hasard | 1098 | 51 % | 0.514 | -0.72 c | +3,48 % | 0.99 | 20.0 | -26 % | 7 | +192,53 % (147 trades) | 75 % | +2,45 % | non |

(1) Frais taker au taux maximum (0,07) partout ; pour l'ordre limite (maker, sans frais) : exécution seulement si le prix passe 2 centimes sous la limite.

## Détail par stratégie

### favori_echeance

Acheter le favori (issue cotée entre 80-90 % et 97 %) dans les derniers jours avant l'échéance et attendre la résolution.

- Paramètres retenus sur l'apprentissage : `{"prix_min": 0.9, "prix_max": 0.97, "jours_max": 3}` (9 combinaison(s) essayée(s))
- Apprentissage : 211 trades, -6,22 % par trade, t = -2.52
- Test avec écart de prix doublé et frais au taux max : -8,03 % par trade
- Refus : rendement moyen négatif ou nul (-7.09 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (66 %) ; ne survit pas aux frais taker au taux maximum

### longshot_fade

Marchés Oui/Non : acheter Non quand le Oui est un outsider (5 à 15 %), jusqu'à 60 jours avant l'échéance, et attendre la résolution.

- Paramètres retenus sur l'apprentissage : `{"seuil_oui": 0.05, "prix_max": 0.97, "jours_max": 14}` (6 combinaison(s) essayée(s))
- Apprentissage : 254 trades, -6,84 % par trade, t = -3.58
- Test avec écart de prix doublé et frais au taux max : -5,96 % par trade
- Refus : rendement moyen négatif ou nul (-4.67 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (42 %) ; ne survit pas aux frais taker au taux maximum

### suivi_mouvement

Suivre un gros mouvement de prix (8 à 15 points en quelques heures), sortie après 24 h ou à la résolution.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.15, "fenetre_h": 12, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 956 trades, -6,34 % par trade, t = -2.30
- Test avec écart de prix doublé et frais au taux max : -7,11 % par trade
- Refus : rendement moyen négatif ou nul (-4.56 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (64 %) ; ne survit pas aux frais taker au taux maximum

### contre_mouvement

Parier contre un gros mouvement de prix (retour après excès), sortie après 24 h ou à la résolution.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.15, "fenetre_h": 3, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 882 trades, +20,80 % par trade, t = 2.91
- Test avec écart de prix doublé et frais au taux max : +6,53 % par trade
- Refus : avantage non prouvé (t = 1.51, il faut 2.65) ; pire baisse trop forte (68 %)

### contre_mouvement_hors_sport

Contre mouvement en excluant le sport (en plein match, un gros mouvement est souvent une vraie information). Achat immédiat, frais taker.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.15, "fenetre_h": 3, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 383 trades, +26,33 % par trade, t = 2.06
- Test avec écart de prix doublé et frais au taux max : +24,86 % par trade
- Refus : pire baisse trop forte (70 %)

### contre_mouvement_maker

Contre mouvement acheté par ordre limite 1 centime sous le prix (aucun frais), exécuté seulement si le prix passe ensuite 1 centime sous la limite dans les 6 h, gardé jusqu'à la résolution. Avec ou sans le sport.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.08, "fenetre_h": 3, "filtre": "hors_sport"}` (8 combinaison(s) essayée(s))
- Apprentissage : 393 trades, +10,35 % par trade, t = 1.82
- Test avec écart de prix doublé et frais au taux max : +7,44 % par trade
- Refus : avantage non prouvé (t = 1.27, il faut 2.65) ; pire baisse trop forte (65 %)

### hasard

Référence naïve : une issue au hasard, à un moment au hasard, gardée jusqu'à la résolution. Doit perdre à peu près les coûts.

- Paramètres retenus sur l'apprentissage : `{"proba": 0.005}` (1 combinaison(s) essayée(s))
- Apprentissage : 1089 trades, -0,23 % par trade, t = -0.57
- Test avec écart de prix doublé et frais au taux max : -0,46 % par trade
- Refus : référence, jamais sélectionnable ; avantage non prouvé (t = 0.99, il faut 2.65) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (75 %)

## Limites à garder en tête

- L'historique ne contient pas le carnet d'ordres : le prix payé est le prix de l'historique plus un demi-écart supposé (1 centime au minimum). Sur un marché peu liquide, l'écart réel peut être bien plus large.
- Frais taker : formule officielle taux x prix x (1 - prix) par part, avec le plus haut taux officiel de la catégorie (ou celui du marché s'il est plus haut), même pour les anciens marchés qui étaient sans frais. Le test de résistance applique 0,07, le plus haut taux officiel, à tous les marchés.
- Les marchés sont choisis d'après leur volume final, connu seulement après coup : léger biais favorable.
- L'échéance utilisée est celle affichée par Gamma aujourd'hui ; elle a pu être modifiée pendant la vie du marché.
- Près de l'échéance, un prix de 95 % peut refléter un résultat déjà connu mais pas encore réglé (risque de litige) : le rendement paraît facile mais le capital reste bloqué jusqu'au règlement.
- Le rendement « sur capital immobilisé » suppose que chaque dollar libéré est replacé aussitôt : le portefeuille simulé, lui, respecte les limites réelles du bot.
- 48 combinaisons de paramètres essayées, toutes sur la période d'apprentissage ; la période de test n'a servi qu'une fois par stratégie.
- Les performances passées, même sur une période jamais vue, ne garantissent rien pour la suite.
