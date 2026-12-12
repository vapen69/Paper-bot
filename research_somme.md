# Recherche Polymarket : somme des probabilités d'un événement

Généré le 2026-12-08T11:30Z · source : polymarket · 597 événements (4814 issues) du 2025-01-29 au 2026-12-06. Période jamais vue : à partir du 2026-04-25.

## Verdict

panier (seuil 0.1) passe la règle fixée à l'avance sur la période jamais vue : 140 trades, +12.28 % par trade, t = 10.58. À confirmer en paper trading sur le vrai carnet avant tout usage.

## Règle de sélection (fixée avant les résultats)

Éligible si, sur le dernier tiers jamais vu et coûts déduits : au moins 50 trades sur 30 événements, rendement moyen positif avec t par événement >= 2,5, rendement sur capital immobilisé supérieur à la référence hasard, pire baisse (mises de 4 %) <= 25 %, et rendement moyen encore positif avec les frais taker au plus haut taux officiel (0,07) partout. Sinon : aucune stratégie validée, le bot en direct ne change pas.

## Période jamais vue, coûts déduits

| Stratégie | Seuil | Trades | Gagnants | Rendement par trade | t | Somme médiane au signal | Mises de 4 % | Pire baisse | Avec frais max (0,07) | Éligible |
|---|---|---|---|---|---|---|---|---|---|---|
| panier | 0.1 | 140 | 84 % | +12,28 % | 10.58 | 1.455 | +98,17 % | 0 % | +11,62 % | oui |
| jambe_favori | 0.05 | 146 | 69 % | +11,40 % | 1.50 | 1.445 | +76,75 % | 32 % | +10,57 % | non |
| hasard | 0.0 | 251 | 53 % | -3,95 % | -0.44 | 1.005 | -52,95 % | 78 % | -4,80 % | non |

## Détail

### panier

Si la somme des Oui dépasse 1 + seuil, acheter le Non de toutes les issues ; sous 1 - seuil, acheter le Oui de toutes les issues. Gardé jusqu'à la résolution.

- Essais sur l'apprentissage : [{"seuil": 0.03, "nb_trades": 253, "t_stat": 11.51}, {"seuil": 0.05, "nb_trades": 223, "t_stat": 12.0}, {"seuil": 0.1, "nb_trades": 209, "t_stat": 12.46}]
- Détail sur la période jamais vue : {"somme_trop_haute": 11.97, "somme_trop_basse": 33.61, "nb_somme_trop_haute": 138, "rend_median_pct": 8.94, "issues_mediane": 3.0}
- Refus : aucun, stratégie éligible

### jambe_favori

Même signal, mais une seule jambe : le Non (somme trop haute) ou le Oui (somme trop basse) de l'issue la plus chère. Gardé jusqu'à la résolution.

- Essais sur l'apprentissage : [{"seuil": 0.03, "nb_trades": 249, "t_stat": 1.58}, {"seuil": 0.05, "nb_trades": 219, "t_stat": 2.03}, {"seuil": 0.1, "nb_trades": 204, "t_stat": 1.92}]
- Détail sur la période jamais vue : {"somme_trop_haute": 7.45, "somme_trop_basse": 151.57, "nb_somme_trop_haute": 142, "rend_median_pct": 19.82, "issues_mediane": 3.0}
- Refus : avantage non prouvé (t = 1.50, il faut 2.65) ; pire baisse trop forte (32 %)

### hasard

Référence : une issue au hasard, un côté au hasard, un instant au hasard. Doit perdre les coûts.

- Essais sur l'apprentissage : [{"seuil": 0.0, "nb_trades": 243, "t_stat": 0.04}]
- Détail sur la période jamais vue : {"somme_trop_haute": -5.39, "somme_trop_basse": -2.67, "nb_somme_trop_haute": 174, "rend_median_pct": 3.45, "issues_mediane": 3.0}
- Refus : référence, jamais sélectionnable ; rendement moyen négatif ou nul (-3.95 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (78 %) ; ne survit pas aux frais taker au taux maximum

## Limites

- L'historique donne un prix par issue, pas le carnet : une somme qui s'écarte de 1 peut venir d'issues peu échangées dont le dernier prix est ancien. Le demi-écart d'au moins 1 centime par jambe en tient compte.
- Les événements sont choisis d'après leur volume final, connu après coup.
- Les performances passées ne garantissent rien.

## Vérification sur les vrais carnets d'ordres (événements ouverts)

2026-12-08T11:43Z : 134 événements ouverts lus, 31 avec un carnet complet. Écart médian affiché entre la somme des Oui et 1 : 0.0105. Événements dont la somme affichée s'écarte d'au moins 10 points : 1. Paniers gagnants si on achète vraiment 10 parts de chaque jambe au carnet, frais compris : **1**.

| Événement | Issues | Somme affichée | Gain panier Non | Gain panier Oui |
|---|---|---|---|---|
| Next Millennium Prize Problem an AI lab announces solved? | 6 | 0.842 | -0.279 | +0.024 |
| Mardin 1969 Spor vs. Sariyer SK | 3 | 1.0055 | -0.011 | -0.022 |
| FK Livyi Bereh vs. FK Dynamo Kyiv | 3 | 1.0205 | -0.013 | -0.054 |
| Málaga CF vs. FC Barcelona | 3 | 1.005 | -0.023 | -0.033 |
| Villarreal CF vs. Sabah FK | 3 | 0.995 | -0.034 | -0.024 |
| FC Bayern München vs. SK Slavia Praha | 3 | 0.995 | -0.035 | -0.025 |
| AS Roma vs. Sporting CP | 3 | 0.985 | -0.056 | -0.026 |
| Fed Decision in April? | 5 | 1.0135 | -0.027 | -0.064 |
| Gukesh vs. Sindarov: Game 12 | 3 | 0.985 | -0.057 | -0.028 |
| P vs NP proven equal or unequal by end of 2027? | 3 | 0.9895 | -0.050 | -0.029 |
