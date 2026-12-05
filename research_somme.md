# Recherche Polymarket : somme des probabilités d'un événement

Généré le 2026-11-30T15:52Z · source : polymarket · 600 événements (4696 issues) du 2025-01-29 au 2026-11-29. Période jamais vue : à partir du 2026-04-20.

## Verdict

DÉMENTI PAR LES VRAIS CARNETS. panier (seuil 0.1) passe la règle fixée à l'avance sur la période jamais vue : 126 trades, +10.30 % par trade, t = 9.41. À confirmer en paper trading sur le vrai carnet avant tout usage. Mais sur 32 événements ouverts lus au carnet, aucun panier n'est gagnant une fois payé le vrai prix demandé : l'écart vu dans l'historique vient des prix affichés, pas de prix qu'on peut obtenir. Stratégie NON validée.

## Règle de sélection (fixée avant les résultats)

Éligible si, sur le dernier tiers jamais vu et coûts déduits : au moins 50 trades sur 30 événements, rendement moyen positif avec t par événement >= 2,5, rendement sur capital immobilisé supérieur à la référence hasard, pire baisse (mises de 4 %) <= 25 %, et rendement moyen encore positif avec les frais taker au plus haut taux officiel (0,07) partout. Sinon : aucune stratégie validée, le bot en direct ne change pas.

## Période jamais vue, coûts déduits

| Stratégie | Seuil | Trades | Gagnants | Rendement par trade | t | Somme médiane au signal | Mises de 4 % | Pire baisse | Avec frais max (0,07) | Éligible |
|---|---|---|---|---|---|---|---|---|---|---|
| panier | 0.1 | 126 | 80 % | +10,30 % | 9.41 | 1.45 | +67,59 % | 0 % | +9,68 % | oui |
| jambe_favori | 0.05 | 137 | 72 % | +11,97 % | 1.57 | 1.445 | +77,01 % | 25 % | +11,17 % | non |
| hasard | 0.0 | 259 | 53 % | +6,42 % | 0.45 | 1.005 | -8,96 % | 82 % | +5,39 % | non |

## Détail

### panier

Si la somme des Oui dépasse 1 + seuil, acheter le Non de toutes les issues ; sous 1 - seuil, acheter le Oui de toutes les issues. Gardé jusqu'à la résolution.

- Essais sur l'apprentissage : [{"seuil": 0.03, "nb_trades": 256, "t_stat": 12.11}, {"seuil": 0.05, "nb_trades": 229, "t_stat": 12.56}, {"seuil": 0.1, "nb_trades": 214, "t_stat": 13.1}]
- Détail sur la période jamais vue : {"somme_trop_haute": 10.02, "somme_trop_basse": 21.53, "nb_somme_trop_haute": 123, "rend_median_pct": 4.07, "issues_mediane": 3.0}
- Refus : aucun, stratégie éligible

### jambe_favori

Même signal, mais une seule jambe : le Non (somme trop haute) ou le Oui (somme trop basse) de l'issue la plus chère. Gardé jusqu'à la résolution.

- Essais sur l'apprentissage : [{"seuil": 0.03, "nb_trades": 252, "t_stat": 1.35}, {"seuil": 0.05, "nb_trades": 225, "t_stat": 1.69}, {"seuil": 0.1, "nb_trades": 209, "t_stat": 1.6}]
- Détail sur la période jamais vue : {"somme_trop_haute": 7.75, "somme_trop_basse": 123.49, "nb_somme_trop_haute": 132, "rend_median_pct": 21.57, "issues_mediane": 3.0}
- Refus : avantage non prouvé (t = 1.57, il faut 2.5)

### hasard

Référence : une issue au hasard, un côté au hasard, un instant au hasard. Doit perdre les coûts.

- Essais sur l'apprentissage : [{"seuil": 0.0, "nb_trades": 246, "t_stat": 0.44}]
- Détail sur la période jamais vue : {"somme_trop_haute": 15.02, "somme_trop_basse": -9.98, "nb_somme_trop_haute": 175, "rend_median_pct": 3.45, "issues_mediane": 3.0}
- Refus : référence, jamais sélectionnable ; avantage non prouvé (t = 0.45, il faut 2.5) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (82 %)

## Limites

- L'historique donne un prix par issue, pas le carnet : une somme qui s'écarte de 1 peut venir d'issues peu échangées dont le dernier prix est ancien. Le demi-écart d'au moins 1 centime par jambe en tient compte.
- Les événements sont choisis d'après leur volume final, connu après coup.
- Les performances passées ne garantissent rien.

## Vérification sur les vrais carnets d'ordres (événements ouverts)

2026-11-30T16:04Z : 134 événements ouverts lus, 32 avec un carnet complet. Écart médian affiché entre la somme des Oui et 1 : 0.005. Événements dont la somme affichée s'écarte d'au moins 10 points : 1. Paniers gagnants si on achète vraiment 10 parts de chaque jambe au carnet, frais compris : **0**.

| Événement | Issues | Somme affichée | Gain panier Non | Gain panier Oui |
|---|---|---|---|---|
| FC Dunav Ruse vs. PFC CSKA Sofia | 3 | 1.004 | -0.003 | -0.008 |
| Fed Decision in December? | 5 | 1.0005 | -0.005 | -0.007 |
| Harrogate Town AFC vs. Yeovil Town FC | 3 | 1.0105 | -0.006 | -0.028 |
| Where will the next US-Iran senior diplomatic meeting take place...? | 19 | 1.032 | -0.022 | -0.094 |
| Sport Lisboa e Benfica vs. FC Famalicão | 3 | 0.995 | -0.034 | -0.024 |
| How many Millennium solutions will AI labs announce in 2026? | 6 | 0.9785 | -0.062 | -0.025 |
| FC Barcelona vs. RC Celta de Vigo | 3 | 1.001 | -0.027 | -0.030 |
| Fed Decision in March? | 5 | 1.016 | -0.033 | -0.067 |
| Real Sociedad de Fútbol vs. Real Madrid CF | 3 | 0.995 | -0.044 | -0.035 |
| Fed Decision in January? | 5 | 1.006 | -0.035 | -0.046 |
