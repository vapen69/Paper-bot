# Recherche Polymarket : somme des probabilités d'un événement

Généré le 2026-12-21T12:14Z · source : polymarket · 570 événements (4545 issues) du 2025-01-29 au 2026-12-06. Période jamais vue : à partir du 2026-04-25.

## Verdict

DÉMENTI PAR LES VRAIS CARNETS. panier (seuil 0.1) passe la règle fixée à l'avance sur la période jamais vue : 108 trades, +11.54 % par trade, t = 8.45. À confirmer en paper trading sur le vrai carnet avant tout usage. Mais sur 31 événements ouverts lus au carnet, presque aucun panier (1) n'est gagnant une fois payé le vrai prix demandé : l'écart vu dans l'historique vient des prix affichés, pas de prix qu'on peut obtenir. Stratégie NON validée.

## Règle de sélection (fixée avant les résultats)

Éligible si, sur le dernier tiers jamais vu et coûts déduits : au moins 50 trades sur 30 événements, rendement moyen positif avec t par événement >= 2,5, rendement sur capital immobilisé supérieur à la référence hasard, pire baisse (mises de 4 %) <= 25 %, et rendement moyen encore positif avec les frais taker au plus haut taux officiel (0,07) partout. Sinon : aucune stratégie validée, le bot en direct ne change pas.

## Période jamais vue, coûts déduits

| Stratégie | Seuil | Trades | Gagnants | Rendement par trade | t | Somme médiane au signal | Mises de 4 % | Pire baisse | Avec frais max (0,07) | Éligible |
|---|---|---|---|---|---|---|---|---|---|---|
| panier | 0.1 | 108 | 81 % | +11,54 % | 8.45 | 1.458 | +64,18 % | 0 % | +10,91 % | oui |
| jambe_favori | 0.05 | 114 | 73 % | +12,22 % | 1.66 | 1.45 | +64,95 % | 12 % | +11,44 % | non |
| hasard | 0.0 | 239 | 53 % | -4,24 % | -0.46 | 1.005 | -52,81 % | 80 % | -5,08 % | non |

## Détail

### panier

Si la somme des Oui dépasse 1 + seuil, acheter le Non de toutes les issues ; sous 1 - seuil, acheter le Oui de toutes les issues. Gardé jusqu'à la résolution.

- Essais sur l'apprentissage : [{"seuil": 0.03, "nb_trades": 246, "t_stat": 11.29}, {"seuil": 0.05, "nb_trades": 219, "t_stat": 11.57}, {"seuil": 0.1, "nb_trades": 205, "t_stat": 12.0}]
- Détail sur la période jamais vue : {"somme_trop_haute": 11.26, "somme_trop_basse": 21.53, "nb_somme_trop_haute": 105, "rend_median_pct": 4.19, "issues_mediane": 3.0}
- Refus : aucun, stratégie éligible

### jambe_favori

Même signal, mais une seule jambe : le Non (somme trop haute) ou le Oui (somme trop basse) de l'issue la plus chère. Gardé jusqu'à la résolution.

- Essais sur l'apprentissage : [{"seuil": 0.03, "nb_trades": 242, "t_stat": 1.78}, {"seuil": 0.05, "nb_trades": 215, "t_stat": 2.0}, {"seuil": 0.1, "nb_trades": 200, "t_stat": 1.94}]
- Détail sur la période jamais vue : {"somme_trop_haute": 11.95, "somme_trop_basse": 19.49, "nb_somme_trop_haute": 110, "rend_median_pct": 21.22, "issues_mediane": 3.0}
- Refus : avantage non prouvé (t = 1.66, il faut 2.65)

### hasard

Référence : une issue au hasard, un côté au hasard, un instant au hasard. Doit perdre les coûts.

- Essais sur l'apprentissage : [{"seuil": 0.0, "nb_trades": 225, "t_stat": 0.62}]
- Détail sur la période jamais vue : {"somme_trop_haute": -0.58, "somme_trop_basse": -5.22, "nb_somme_trop_haute": 162, "rend_median_pct": 3.45, "issues_mediane": 3.0}
- Refus : référence, jamais sélectionnable ; rendement moyen négatif ou nul (-4.24 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (80 %) ; ne survit pas aux frais taker au taux maximum

## Limites

- L'historique donne un prix par issue, pas le carnet : une somme qui s'écarte de 1 peut venir d'issues peu échangées dont le dernier prix est ancien. Le demi-écart d'au moins 1 centime par jambe en tient compte.
- Les événements sont choisis d'après leur volume final, connu après coup.
- Les performances passées ne garantissent rien.

## Vérification sur les vrais carnets d'ordres (événements ouverts)

2026-12-21T12:26Z : 141 événements ouverts lus, 31 avec un carnet complet. Écart médian affiché entre la somme des Oui et 1 : 0.0165. Événements dont la somme affichée s'écarte d'au moins 10 points : 3. Paniers gagnants si on achète vraiment 10 parts de chaque jambe au carnet, frais compris : **1**.

| Événement | Issues | Somme affichée | Gain panier Non | Gain panier Oui |
|---|---|---|---|---|
| What will OpenAI's IPO valuation be? | 8 | 0.8835 | -0.155 | +0.003 |
| "Avengers: Doomsday" total domestic gross by January 31? | 7 | 1.035 | -0.007 | -0.070 |
| How many gifts will Santa deliver in 2026? | 7 | 1.003 | -0.012 | -0.029 |
| Fed Decision in January? | 5 | 1.0115 | -0.015 | -0.037 |
| Rio Ave FC vs. Sport Lisboa e Benfica | 3 | 1.0025 | -0.017 | -0.024 |
| Al Riyadh Saudi Club vs. Al Hilal Saudi Club | 3 | 0.993 | -0.027 | -0.019 |
| P vs NP proven equal or unequal by end of 2027? | 3 | 1.0175 | -0.020 | -0.059 |
| Crystal Palace FC vs. Arsenal FC | 3 | 1.015 | -0.025 | -0.055 |
| Where will Putin and Zelenskyy meet next? | 29 | 1.0765 | -0.031 | -0.192 |
| FC Famalicão vs. FC Porto | 3 | 1.005 | -0.032 | -0.042 |
