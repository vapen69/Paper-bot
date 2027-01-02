# Recherche de stratégie

Généré le 2026-12-27T10:43Z. Données : coinbase, 12 actifs, en EUR.
Période hors échantillon : du 2023-07-16 au 2026-12-27 (3.45 ans). Paramètres choisis sur 365 jours, puis testés sur les 91 jours suivants, jamais vus au moment du choix.
Coûts : 0.40 % de frais + 0.10 % de slippage par ordre.

## Verdict

Hors échantillon et frais déduits, rotation_momentum fait mieux que garder du BTC à risque égal : Sharpe 0.82 contre 0.56, rendement annuel +37.1 % contre +16.8 %, pire baisse 60 % contre 64 %. Mais l'avantage n'est PAS prouvé statistiquement (probabilité de 68 % que le Sharpe soit réellement supérieur, seuil de chance 1.44) : à confirmer en paper trading avant d'y croire.

**Stratégie retenue : rotation_momentum** avec les paramètres `{"lookback_j": 7, "k": 2, "rebal_j": 7}`.

Meilleur Calmar (0.61) parmi les 3 stratégie(s) dont le Sharpe hors échantillon (0.82) dépasse celui du BTC conservé (0.56), frais déduits.

## Classement hors échantillon (par Calmar, frais déduits)

| Stratégie | Rendement | Par an | Pire baisse | Sharpe | Sortino | Calmar | Turnover/an | Frais (EUR pour 100) | Temps investi | Proba Sharpe > BTC | Stabilité des paramètres |
|---|---|---|---|---|---|---|---|---|---|---|---|
| rotation_momentum | +197.3 % | +37.1 % | 60.3 % | 0.82 | 1.16 | 0.61 | 43.4 x | 230.60 | 51 % | 68 % | 57 % |
| tendance_long_short | +92.6 % | +20.9 % | 36.8 % | 0.65 | 0.92 | 0.57 | 24.3 x | 61.54 | 100 % | 49 % | 57 % |
| tendance_sma | +67.0 % | +16.0 % | 39.9 % | 0.59 | 0.82 | 0.40 | 13.6 x | 38.46 | 65 % | 48 % | 50 % |
| tendance_vol_cible | +50.3 % | +12.5 % | 41.8 % | 0.56 | 0.79 | 0.30 | 14.4 x | 42.66 | 55 % | 44 % | 29 % |
| donchian | +45.2 % | +11.4 % | 46.4 % | 0.53 | 0.73 | 0.25 | 9.6 x | 28.11 | 49 % | 43 % | 57 % |
| tendance_short_seul | +3.4 % | +1.0 % | 44.7 % | 0.17 | 0.25 | 0.02 | 13.8 x | 18.24 | 51 % | 31 % | 50 % |
| retour_moyenne | -41.6 % | -14.4 % | 60.8 % | -0.42 | -0.59 | -0.24 | 41.9 x | 69.30 | 24 % | 1 % | 93 % |
| rotation_horaire_live | -100.0 % | -98.0 % | 100.0 % | -6.72 | -9.12 | -0.98 | 811.6 x | 106.15 | 46 % | 0 % | 100 % |
| **BTC conservé** | +70.9 % | +16.8 % | 64.4 % | 0.56 | 0.80 | 0.26 | 0.3 x | 0.50 | 100 % | - | - |

Lecture : Sharpe et Sortino = rendement par unité de risque (plus haut = mieux). Calmar = rendement annuel divisé par la pire baisse. Proba Sharpe > BTC : autour de 50 % = aucune différence démontrée, au-dessus de 90 % = avantage crédible. Stabilité : part des trimestres où les mêmes paramètres ont été choisis.

## Apport du short

Même signal (moyenne mobile sur BTC + ETH), trois usages. Financement du short : 0.01 % par 8 h (hypothèse), aucun stop.

| Stratégie | Par an | Pire baisse | Sharpe | Calmar | Temps en short | Financement (EUR pour 100) | Pire hausse subie en short (1 h) | (24 h) |
|---|---|---|---|---|---|---|---|---|
| tendance_sma | +16.0 % | 39.9 % | 0.59 | 0.40 | 0 % | 0.00 | - | - |
| tendance_long_short | +20.9 % | 36.8 % | 0.65 | 0.57 | 51 % | 19.80 | +9.7 % | +18.5 % |
| tendance_short_seul | +1.0 % | 44.7 % | 0.17 | 0.02 | 51 % | 10.63 | +9.7 % | +18.5 % |

Sur cette période, le short a aidé : la version long/short a un meilleur Sharpe que le long seul (0.65 contre 0.59) et le short seul est gagnant (+1.0 % par an).

## Paramètres à utiliser en direct (choisis sur les 12 derniers mois)

- **tendance_sma** : `{"sma_j": 50}` (3 combinaison(s) testée(s)). Suivi de tendance BTC + ETH : détenu si le prix est au-dessus de sa moyenne mobile journalière, sinon cash.
- **tendance_long_short** : `{"sma_j": 50}` (3 combinaison(s) testée(s)). Tendance BTC + ETH dans les deux sens : long au-dessus de la moyenne mobile, vente à découvert en dessous.
- **tendance_short_seul** : `{"sma_j": 50}` (3 combinaison(s) testée(s)). Vente à découvert seule sur BTC + ETH : short sous la moyenne mobile, cash au-dessus.
- **donchian** : `{"entree_j": 80}` (3 combinaison(s) testée(s)). Cassure de canal BTC + ETH : achat sur un plus haut de N jours, vente sur un plus bas de N/2 jours.
- **rotation_momentum** : `{"lookback_j": 7, "k": 2, "rebal_j": 7}` (12 combinaison(s) testée(s)). Rotation momentum lente : les K actifs les plus forts sur N jours, avec filtre de marché BTC (moyenne 100 jours).
- **tendance_vol_cible** : `{"sma_j": 50, "vol_cible": 0.3}` (6 combinaison(s) testée(s)). Tendance BTC avec exposition réglée sur une volatilité cible (moins investi quand le marché s'agite).
- **retour_moyenne** : `{"fenetre_h": 168, "z_entree": 2.5}` (4 combinaison(s) testée(s)). Référence retour à la moyenne sur BTC : achat des fortes baisses horaires, vente au retour à la moyenne.
- **rotation_horaire_live** : `{"lookback_h": 24}` (1 combinaison(s) testée(s)). Règle actuelle du bot en direct (momentum 24 h, top 2, filtre BTC 200 h), sans stop suiveur.

## Règle de sélection (fixée avant de voir les résultats)

Éligible si Sharpe hors échantillon net de frais > Sharpe du BTC conservé, rendement annuel > 0 et Sharpe <= 3. Parmi les éligibles : meilleur Calmar. Sinon : plus faible baisse maximale parmi les stratégies gagnantes investies au moins 10 % du temps, à défaut tendance_sma.

## Limites à garder en tête

- Biais de survie : l'univers est composé d'actifs encore liquides aujourd'hui, ce qui avantage les rotations.
- Les performances passées, même hors échantillon, ne garantissent rien pour la suite.
- 35 combinaisons de paramètres essayées au total : en gardant la meilleure par pure chance, on s'attendrait déjà à un Sharpe d'environ 1.44.
- Ordre minimum de 5 EUR ignoré ; exécution supposée à l'ouverture de l'heure suivante avec 0,10 % de slippage.
- Ventes à découvert : financement supposé constant à 0.01 % par 8 h (hypothèse, il varie en réalité), aucun stop, pas de liquidation simulée. Le bot actuel (achat simple au comptant) ne sait pas vendre à découvert : il faudrait des contrats perpétuels.
- Paires USD converties en EUR avec le taux implicite BTC-USD / BTC-EUR.
