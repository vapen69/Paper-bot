# Recherche de stratégie

Généré le 2026-12-06T12:37Z. Données : coinbase, 12 actifs, en EUR.
Période hors échantillon : du 2023-06-25 au 2026-12-06 (3.45 ans). Paramètres choisis sur 365 jours, puis testés sur les 91 jours suivants, jamais vus au moment du choix.
Coûts : 0.40 % de frais + 0.10 % de slippage par ordre.

## Verdict

Hors échantillon et frais déduits, tendance_long_short fait mieux que garder du BTC à risque égal : Sharpe 0.88 contre 0.48, rendement annuel +33.6 % contre +12.0 %, pire baisse 33 % contre 64 %. Mais l'avantage n'est PAS prouvé statistiquement (probabilité de 73 % que le Sharpe soit réellement supérieur, seuil de chance 1.44) : à confirmer en paper trading avant d'y croire.

**Stratégie retenue : tendance_long_short** avec les paramètres `{"sma_j": 50}`.

Meilleur Calmar (1.00) parmi les 4 stratégie(s) dont le Sharpe hors échantillon (0.88) dépasse celui du BTC conservé (0.48), frais déduits.

## Classement hors échantillon (par Calmar, frais déduits)

| Stratégie | Rendement | Par an | Pire baisse | Sharpe | Sortino | Calmar | Turnover/an | Frais (EUR pour 100) | Temps investi | Proba Sharpe > BTC | Stabilité des paramètres |
|---|---|---|---|---|---|---|---|---|---|---|---|
| tendance_long_short | +171.8 % | +33.6 % | 33.4 % | 0.88 | 1.24 | 1.00 | 23.8 x | 61.82 | 100 % | 73 % | 50 % |
| tendance_sma | +110.2 % | +24.0 % | 34.1 % | 0.78 | 1.08 | 0.70 | 10.7 x | 33.78 | 64 % | 75 % | 57 % |
| tendance_vol_cible | +69.1 % | +16.4 % | 25.7 % | 0.73 | 1.03 | 0.64 | 12.6 x | 36.12 | 52 % | 75 % | 36 % |
| rotation_momentum | +98.5 % | +22.0 % | 58.5 % | 0.63 | 0.89 | 0.38 | 46.5 x | 152.15 | 53 % | 62 % | 43 % |
| donchian | +22.8 % | +6.1 % | 47.3 % | 0.35 | 0.48 | 0.13 | 10.9 x | 26.40 | 49 % | 39 % | 43 % |
| tendance_short_seul | +16.5 % | +4.5 % | 41.0 % | 0.30 | 0.43 | 0.11 | 12.3 x | 17.23 | 49 % | 41 % | 50 % |
| retour_moyenne | -46.7 % | -16.7 % | 60.8 % | -0.53 | -0.74 | -0.27 | 41.9 x | 71.36 | 24 % | 2 % | 93 % |
| rotation_horaire_live | -100.0 % | -98.0 % | 100.0 % | -6.64 | -9.05 | -0.98 | 815.9 x | 100.29 | 46 % | 0 % | 100 % |
| **BTC conservé** | +47.8 % | +12.0 % | 64.4 % | 0.48 | 0.67 | 0.19 | 0.3 x | 0.50 | 100 % | - | - |

Lecture : Sharpe et Sortino = rendement par unité de risque (plus haut = mieux). Calmar = rendement annuel divisé par la pire baisse. Proba Sharpe > BTC : autour de 50 % = aucune différence démontrée, au-dessus de 90 % = avantage crédible. Stabilité : part des trimestres où les mêmes paramètres ont été choisis.

## Apport du short

Même signal (moyenne mobile sur BTC + ETH), trois usages. Financement du short : 0.01 % par 8 h (hypothèse), aucun stop.

| Stratégie | Par an | Pire baisse | Sharpe | Calmar | Temps en short | Financement (EUR pour 100) | Pire hausse subie en short (1 h) | (24 h) |
|---|---|---|---|---|---|---|---|---|
| tendance_sma | +24.0 % | 34.1 % | 0.78 | 0.70 | 0 % | 0.00 | - | - |
| tendance_long_short | +33.6 % | 33.4 % | 0.88 | 1.00 | 49 % | 20.62 | +9.7 % | +16.6 % |
| tendance_short_seul | +4.5 % | 41.0 % | 0.30 | 0.11 | 49 % | 11.46 | +9.7 % | +16.6 % |

Sur cette période, le short a aidé : la version long/short a un meilleur Sharpe que le long seul (0.88 contre 0.78) et le short seul est gagnant (+4.5 % par an).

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
