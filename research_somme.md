# Recherche Polymarket : somme des probabilités d'un événement

Généré le 2026-12-14T21:17Z · source : polymarket · 570 événements (4623 issues) du 2025-01-29 au 2026-12-06. Période jamais vue : à partir du 2026-04-25.

## Verdict

DÉMENTI PAR LES VRAIS CARNETS. panier (seuil 0.1) passe la règle fixée à l'avance sur la période jamais vue : 123 trades, +12.45 % par trade, t = 9.65. À confirmer en paper trading sur le vrai carnet avant tout usage. Mais sur 28 événements ouverts lus au carnet, presque aucun panier (0) n'est gagnant une fois payé le vrai prix demandé : l'écart vu dans l'historique vient des prix affichés, pas de prix qu'on peut obtenir. Stratégie NON validée.

## Règle de sélection (fixée avant les résultats)

Éligible si, sur le dernier tiers jamais vu et coûts déduits : au moins 50 trades sur 30 événements, rendement moyen positif avec t par événement >= 2,5, rendement sur capital immobilisé supérieur à la référence hasard, pire baisse (mises de 4 %) <= 25 %, et rendement moyen encore positif avec les frais taker au plus haut taux officiel (0,07) partout. Sinon : aucune stratégie validée, le bot en direct ne change pas.

## Période jamais vue, coûts déduits

| Stratégie | Seuil | Trades | Gagnants | Rendement par trade | t | Somme médiane au signal | Mises de 4 % | Pire baisse | Avec frais max (0,07) | Éligible |
|---|---|---|---|---|---|---|---|---|---|---|
| panier | 0.1 | 123 | 81 % | +12,45 % | 9.65 | 1.455 | +83,84 % | 0 % | +11,79 % | oui |
| jambe_favori | 0.1 | 119 | 71 % | +11,42 % | 1.58 | 1.455 | +62,22 % | 30 % | +10,63 % | non |
| hasard | 0.0 | 235 | 52 % | -4,64 % | -0.49 | 1.005 | -54,09 % | 79 % | -5,48 % | non |

## Détail

### panier

Si la somme des Oui dépasse 1 + seuil, acheter le Non de toutes les issues ; sous 1 - seuil, acheter le Oui de toutes les issues. Gardé jusqu'à la résolution.

- Essais sur l'apprentissage : [{"seuil": 0.03, "nb_trades": 251, "t_stat": 11.56}, {"seuil": 0.05, "nb_trades": 224, "t_stat": 11.87}, {"seuil": 0.1, "nb_trades": 210, "t_stat": 12.31}]
- Détail sur la période jamais vue : {"somme_trop_haute": 12.22, "somme_trop_basse": 21.53, "nb_somme_trop_haute": 120, "rend_median_pct": 8.36, "issues_mediane": 3.0}
- Refus : aucun, stratégie éligible

### jambe_favori

Même signal, mais une seule jambe : le Non (somme trop haute) ou le Oui (somme trop basse) de l'issue la plus chère. Gardé jusqu'à la résolution.

- Essais sur l'apprentissage : [{"seuil": 0.03, "nb_trades": 247, "t_stat": 1.72}, {"seuil": 0.05, "nb_trades": 220, "t_stat": 1.93}, {"seuil": 0.1, "nb_trades": 205, "t_stat": 1.96}]
- Détail sur la période jamais vue : {"somme_trop_haute": 11.56, "somme_trop_basse": 6.14, "nb_somme_trop_haute": 116, "rend_median_pct": 21.57, "issues_mediane": 3.0}
- Refus : avantage non prouvé (t = 1.58, il faut 2.65) ; pire baisse trop forte (30 %)

### hasard

Référence : une issue au hasard, un côté au hasard, un instant au hasard. Doit perdre les coûts.

- Essais sur l'apprentissage : [{"seuil": 0.0, "nb_trades": 230, "t_stat": -0.07}]
- Détail sur la période jamais vue : {"somme_trop_haute": -1.81, "somme_trop_basse": -5.22, "nb_somme_trop_haute": 164, "rend_median_pct": 3.45, "issues_mediane": 3.0}
- Refus : référence, jamais sélectionnable ; rendement moyen négatif ou nul (-4.64 % par trade) ; ne bat pas la référence hasard sur le capital immobilisé ; pire baisse trop forte (79 %) ; ne survit pas aux frais taker au taux maximum

## Limites

- L'historique donne un prix par issue, pas le carnet : une somme qui s'écarte de 1 peut venir d'issues peu échangées dont le dernier prix est ancien. Le demi-écart d'au moins 1 centime par jambe en tient compte.
- Les événements sont choisis d'après leur volume final, connu après coup.
- Les performances passées ne garantissent rien.

## Vérification sur les vrais carnets d'ordres (événements ouverts)

2026-12-14T21:29Z : 132 événements ouverts lus, 28 avec un carnet complet. Écart médian affiché entre la somme des Oui et 1 : 0.009. Événements dont la somme affichée s'écarte d'au moins 10 points : 1. Paniers gagnants si on achète vraiment 10 parts de chaque jambe au carnet, frais compris : **0**.

| Événement | Issues | Somme affichée | Gain panier Non | Gain panier Oui |
|---|---|---|---|---|
| P vs NP proven equal or unequal by end of 2027? | 3 | 0.9335 | -0.123 | -0.006 |
| Bitcoin vs. Gold vs. S&P 500 in 2026 | 3 | 1.002 | -0.006 | -0.014 |
| Real Zaragoza vs. FC Barcelona | 3 | 1.005 | -0.012 | -0.024 |
| How many gifts will Santa deliver in 2026? | 7 | 1.006 | -0.014 | -0.028 |
| What will OpenAI's IPO valuation be? | 8 | 0.9185 | -0.154 | -0.015 |
| Juventus FC vs. AC Monza | 3 | 1.0005 | -0.022 | -0.019 |
| FC Barcelona vs. Real Sociedad de Fútbol | 3 | 1.005 | -0.021 | -0.032 |
| Fed Decision in April? | 5 | 0.976 | -0.069 | -0.022 |
| Sport Lisboa e Benfica vs. SC Braga | 3 | 0.9995 | -0.024 | -0.025 |
| CD Eldense vs. FC Andorra | 3 | 0.99 | -0.024 | -0.029 |
