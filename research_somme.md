# Recherche Polymarket : somme des probabilités d'un événement

Généré le 2026-12-28T13:30Z · source : polymarket · 569 événements (4434 issues) du 2025-01-29 au 2026-12-06. Période jamais vue : à partir du 2026-04-25.

## Verdict

DÉMENTI PAR LES VRAIS CARNETS. panier (seuil 0.1) passe la règle fixée à l'avance sur la période jamais vue : 111 trades, +11.99 % par trade, t = 9.06. À confirmer en paper trading sur le vrai carnet avant tout usage. Mais sur 31 événements ouverts lus au carnet, presque aucun panier (0) n'est gagnant une fois payé le vrai prix demandé : l'écart vu dans l'historique vient des prix affichés, pas de prix qu'on peut obtenir. Stratégie NON validée.

## Règle de sélection (fixée avant les résultats)

Éligible si, sur le dernier tiers jamais vu et coûts déduits : au moins 50 trades sur 30 événements, rendement moyen positif avec t par événement >= 2,5, rendement sur capital immobilisé supérieur à la référence hasard, pire baisse (mises de 4 %) <= 25 %, et rendement moyen encore positif avec les frais taker au plus haut taux officiel (0,07) partout. Sinon : aucune stratégie validée, le bot en direct ne change pas.

## Période jamais vue, coûts déduits

| Stratégie | Seuil | Trades | Gagnants | Rendement par trade | t | Somme médiane au signal | Mises de 4 % | Pire baisse | Avec frais max (0,07) | Éligible |
|---|---|---|---|---|---|---|---|---|---|---|
| panier | 0.1 | 111 | 83 % | +11,99 % | 9.06 | 1.455 | +69,79 % | 0 % | +11,34 % | oui |
| jambe_favori | 0.1 | 109 | 71 % | +8,82 % | 1.18 | 1.455 | +39,27 % | 24 % | +8,07 % | non |
| hasard | 0.0 | 251 | 52 % | +3,15 % | 0.21 | 1.005 | -34,58 % | 84 % | +2,15 % | non |

## Détail

### panier

Si la somme des Oui dépasse 1 + seuil, acheter le Non de toutes les issues ; sous 1 - seuil, acheter le Oui de toutes les issues. Gardé jusqu'à la résolution.

- Essais sur l'apprentissage : [{"seuil": 0.03, "nb_trades": 232, "t_stat": 10.9}, {"seuil": 0.05, "nb_trades": 206, "t_stat": 11.16}, {"seuil": 0.1, "nb_trades": 192, "t_stat": 11.61}]
- Détail sur la période jamais vue : {"somme_trop_haute": 11.73, "somme_trop_basse": 21.53, "nb_somme_trop_haute": 108, "rend_median_pct": 4.51, "issues_mediane": 3.0}
- Refus : aucun, stratégie éligible

### jambe_favori

Même signal, mais une seule jambe : le Non (somme trop haute) ou le Oui (somme trop basse) de l'issue la plus chère. Gardé jusqu'à la résolution.

- Essais sur l'apprentissage : [{"seuil": 0.03, "nb_trades": 228, "t_stat": 1.2}, {"seuil": 0.05, "nb_trades": 202, "t_stat": 1.35}, {"seuil": 0.1, "nb_trades": 187, "t_stat": 1.37}]
- Détail sur la période jamais vue : {"somme_trop_haute": 8.9, "somme_trop_basse": 6.14, "nb_somme_trop_haute": 106, "rend_median_pct": 21.57, "issues_mediane": 3.0}
- Refus : avantage non prouvé (t = 1.18, il faut 2.65)

### hasard

Référence : une issue au hasard, un côté au hasard, un instant au hasard. Doit perdre les coûts.

- Essais sur l'apprentissage : [{"seuil": 0.0, "nb_trades": 213, "t_stat": 0.65}]
- Détail sur la période jamais vue : {"somme_trop_haute": 11.11, "somme_trop_basse": -10.46, "nb_somme_trop_haute": 168, "rend_median_pct": 2.29, "issues_mediane": 3.0}
- Refus : référence, jamais sélectionnable ; avantage non prouvé (t = 0.21, il faut 2.65) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (84 %)

## Limites

- L'historique donne un prix par issue, pas le carnet : une somme qui s'écarte de 1 peut venir d'issues peu échangées dont le dernier prix est ancien. Le demi-écart d'au moins 1 centime par jambe en tient compte.
- Les événements sont choisis d'après leur volume final, connu après coup.
- Les performances passées ne garantissent rien.

## Vérification sur les vrais carnets d'ordres (événements ouverts)

2026-12-28T13:43Z : 146 événements ouverts lus, 31 avec un carnet complet. Écart médian affiché entre la somme des Oui et 1 : 0.0125. Événements dont la somme affichée s'écarte d'au moins 10 points : 0. Paniers gagnants si on achète vraiment 10 parts de chaque jambe au carnet, frais compris : **0**.

| Événement | Issues | Somme affichée | Gain panier Non | Gain panier Oui |
|---|---|---|---|---|
| Borneo Samarinda vs. Madura United | 3 | 1.0115 | -0.007 | -0.018 |
| OpenAI IPO Closing Market Cap | 7 | 0.944 | -0.124 | -0.011 |
| USD x Iranian rials End of December? | 6 | 0.9795 | -0.049 | -0.012 |
| Fed Decision in January? | 5 | 1.0065 | -0.015 | -0.029 |
| FC Porto vs. CD Nacional | 3 | 1.0015 | -0.018 | -0.023 |
| RCD Espanyol de Barcelona vs. FC Barcelona | 3 | 1.005 | -0.024 | -0.035 |
| Fed Decision in March? | 5 | 1.006 | -0.031 | -0.043 |
| Fed Decision in April? | 5 | 1.014 | -0.032 | -0.061 |
| Bank of Japan Decision in January? | 5 | 1.01 | -0.032 | -0.054 |
| Manchester United FC vs. Sunderland AFC | 3 | 1.005 | -0.037 | -0.048 |
