# Recherche Polymarket : quelles stratégies résistent aux coûts ?

Généré le 2026-12-21T12:03Z · source : polymarket · 4229 marchés résolus (2773 événements) du 2025-01-03 au 2026-12-08.
Période jamais vue (test) : à partir du 2026-04-17. Pas médian de l'historique : 60.0 min.

## Verdict

Aucune des 6 stratégies testées ne passe la règle fixée à l'avance : aucun avantage prouvé une fois les coûts déduits. Le bot tourne donc en MODE OBSERVATION, sans aucune mise ; il surveille favori_echeance, qui perd de l'argent sur la période jamais vue (-6.78 % par trade, 88 % de gagnants pour un prix moyen payé de 0.936). Il ne faut pas en attendre de gain : la référence au hasard fait +4.25 % par trade.

Choix pour le bot : **favori_echeance** {"prix_min": 0.9, "prix_max": 0.97, "jours_max": 3} (NON validée, mode observation). Aucune stratégie ne remplit la règle de sélection sur la période jamais vue.

## Règle de sélection (fixée avant les résultats)

Éligible si, sur le dernier tiers jamais vu et coûts déduits : au moins 50 trades sur 30 événements, rendement moyen positif avec t par événement >= 2,65 (6 stratégies testées), rendement sur capital immobilisé supérieur à la référence hasard, pire baisse du portefeuille simulé <= 25 %, et rendement moyen encore positif avec les frais taker au plus haut taux officiel (0,07 x prix x (1 - prix) par part) partout (pour un ordre limite, sans frais : rendement encore positif si l'exécution exige que le prix passe 2 centimes sous la limite). Parmi les éligibles : meilleur rendement annualisé du portefeuille simulé. Sinon : aucune stratégie validée, mode observation sans mise.

## Résultats sur la période jamais vue, coûts déduits

| Stratégie | Trades | Gagnants | Prix moyen payé | Gain par part | Rendement par trade | t | Jours bloqués | Capital immobilisé (par an) | Pire série | Portefeuille 100 $ | Pire baisse | Test de résistance (1) | Éligible |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| favori_echeance | 192 | 88 % | 0.936 | -6.10 c | -6,78 % | -2.19 | 3.3 | -715 % | 3 | -51,37 % (176 trades) | 55 % | -6,89 % | non |
| longshot_fade | 171 | 91 % | 0.967 | -5.49 c | -5,69 % | -2.61 | 8.2 | -251 % | 2 | -39,95 % (131 trades) | 43 % | -5,75 % | non |
| suivi_mouvement | 971 | 55 % | 0.605 | -4.97 c | -4,31 % | -1.51 | 16.3 | -188 % | 11 | -55,73 % (154 trades) | 69 % | -5,07 % | non |
| contre_mouvement | 626 | 45 % | 0.413 | +3.91 c | +14,67 % | 1.88 | 16.9 | +201 % | 15 | +363,89 % (186 trades) | 52 % | +13,36 % | non |
| contre_mouvement_hors_sport | 272 | 48 % | 0.470 | +0.82 c | +11,57 % | 1.42 | 30.6 | +20 % | 7 | +163,38 % (98 trades) | 60 % | +10,39 % | non |
| contre_mouvement_maker | 221 | 46 % | 0.435 | +2.65 c | +13,93 % | 0.81 | 29.0 | +79 % | 13 | +39,88 % (94 trades) | 72 % | +14,39 % | non |
| hasard | 1077 | 51 % | 0.521 | -1.06 c | +4,25 % | 0.84 | 20.9 | -36 % | 7 | +157,95 % (136 trades) | 56 % | +3,22 % | non |

(1) Frais taker au taux maximum (0,07) partout ; pour l'ordre limite (maker, sans frais) : exécution seulement si le prix passe 2 centimes sous la limite.

## Détail par stratégie

### favori_echeance

Acheter le favori (issue cotée entre 80-90 % et 97 %) dans les derniers jours avant l'échéance et attendre la résolution.

- Paramètres retenus sur l'apprentissage : `{"prix_min": 0.9, "prix_max": 0.97, "jours_max": 3}` (9 combinaison(s) essayée(s))
- Apprentissage : 203 trades, -6,45 % par trade, t = -2.64
- Test avec écart de prix doublé et frais au taux max : -7,59 % par trade
- Refus : rendement moyen négatif ou nul (-6.78 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (55 %) ; ne survit pas aux frais taker au taux maximum

### longshot_fade

Marchés Oui/Non : acheter Non quand le Oui est un outsider (5 à 15 %), jusqu'à 60 jours avant l'échéance, et attendre la résolution.

- Paramètres retenus sur l'apprentissage : `{"seuil_oui": 0.05, "prix_max": 0.97, "jours_max": 14}` (6 combinaison(s) essayée(s))
- Apprentissage : 255 trades, -6,33 % par trade, t = -3.28
- Test avec écart de prix doublé et frais au taux max : -6,90 % par trade
- Refus : rendement moyen négatif ou nul (-5.69 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (43 %) ; ne survit pas aux frais taker au taux maximum

### suivi_mouvement

Suivre un gros mouvement de prix (8 à 15 points en quelques heures), sortie après 24 h ou à la résolution.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.08, "fenetre_h": 12, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 1275 trades, -3,12 % par trade, t = -1.35
- Test avec écart de prix doublé et frais au taux max : -7,05 % par trade
- Refus : rendement moyen négatif ou nul (-4.31 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (69 %) ; ne survit pas aux frais taker au taux maximum

### contre_mouvement

Parier contre un gros mouvement de prix (retour après excès), sortie après 24 h ou à la résolution.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.15, "fenetre_h": 3, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 813 trades, +17,64 % par trade, t = 2.43
- Test avec écart de prix doublé et frais au taux max : +9,88 % par trade
- Refus : avantage non prouvé (t = 1.88, il faut 2.65) ; pire baisse trop forte (52 %)

### contre_mouvement_hors_sport

Contre mouvement en excluant le sport (en plein match, un gros mouvement est souvent une vraie information). Achat immédiat, frais taker.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.08, "fenetre_h": 3, "sortie_h": null}` (8 combinaison(s) essayée(s))
- Apprentissage : 500 trades, +17,03 % par trade, t = 1.65
- Test avec écart de prix doublé et frais au taux max : +6,99 % par trade
- Refus : avantage non prouvé (t = 1.42, il faut 2.65) ; pire baisse trop forte (60 %)

### contre_mouvement_maker

Contre mouvement acheté par ordre limite 1 centime sous le prix (aucun frais), exécuté seulement si le prix passe ensuite 1 centime sous la limite dans les 6 h, gardé jusqu'à la résolution. Avec ou sans le sport.

- Paramètres retenus sur l'apprentissage : `{"ecart": 0.08, "fenetre_h": 3, "filtre": "hors_sport"}` (8 combinaison(s) essayée(s))
- Apprentissage : 390 trades, +7,63 % par trade, t = 1.68
- Test avec écart de prix doublé et frais au taux max : +14,39 % par trade
- Refus : avantage non prouvé (t = 0.81, il faut 2.65) ; pire baisse trop forte (72 %)

### hasard

Référence naïve : une issue au hasard, à un moment au hasard, gardée jusqu'à la résolution. Doit perdre à peu près les coûts.

- Paramètres retenus sur l'apprentissage : `{"proba": 0.005}` (1 combinaison(s) essayée(s))
- Apprentissage : 1036 trades, +4,84 % par trade, t = 0.27
- Test avec écart de prix doublé et frais au taux max : +0,19 % par trade
- Refus : référence, jamais sélectionnable ; avantage non prouvé (t = 0.84, il faut 2.65) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (56 %)

## Limites à garder en tête

- L'historique ne contient pas le carnet d'ordres : le prix payé est le prix de l'historique plus un demi-écart supposé (1 centime au minimum). Sur un marché peu liquide, l'écart réel peut être bien plus large.
- Frais taker : formule officielle taux x prix x (1 - prix) par part, avec le plus haut taux officiel de la catégorie (ou celui du marché s'il est plus haut), même pour les anciens marchés qui étaient sans frais. Le test de résistance applique 0,07, le plus haut taux officiel, à tous les marchés.
- Les marchés sont choisis d'après leur volume final, connu seulement après coup : léger biais favorable.
- L'échéance utilisée est celle affichée par Gamma aujourd'hui ; elle a pu être modifiée pendant la vie du marché.
- Près de l'échéance, un prix de 95 % peut refléter un résultat déjà connu mais pas encore réglé (risque de litige) : le rendement paraît facile mais le capital reste bloqué jusqu'au règlement.
- Le rendement « sur capital immobilisé » suppose que chaque dollar libéré est replacé aussitôt : le portefeuille simulé, lui, respecte les limites réelles du bot.
- 48 combinaisons de paramètres essayées, toutes sur la période d'apprentissage ; la période de test n'a servi qu'une fois par stratégie.
- Les performances passées, même sur une période jamais vue, ne garantissent rien pour la suite.
