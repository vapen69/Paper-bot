# Recherche de stratégie

Généré le 2026-12-13T18:27Z. Données : coinbase, 12 actifs, en EUR.
Période hors échantillon : du 2023-07-02 au 2026-12-13 (3.45 ans). Paramètres choisis sur 365 jours, puis testés sur les 91 jours suivants, jamais vus au moment du choix.
Coûts : 0.40 % de frais + 0.10 % de slippage par ordre.

## Verdict

Hors échantillon et frais déduits, tendance_vol_cible fait mieux que garder du BTC à risque égal : Sharpe 0.65 contre 0.52, rendement annuel +14.1 % contre +14.2 %, pire baisse 26 % contre 64 %. Mais l'avantage n'est PAS prouvé statistiquement (probabilité de 62 % que le Sharpe soit réellement supérieur, seuil de chance 1.44) : à confirmer en paper trading avant d'y croire.

**Stratégie retenue : tendance_vol_cible** avec les paramètres `{"sma_j": 50, "vol_cible": 0.3}`.

Meilleur Calmar (0.55) parmi les 4 stratégie(s) dont le Sharpe hors échantillon (0.65) dépasse celui du BTC conservé (0.52), frais déduits.

## Classement hors échantillon (par Calmar, frais déduits)

| Stratégie | Rendement | Par an | Pire baisse | Sharpe | Sortino | Calmar | Turnover/an | Frais (EUR pour 100) | Temps investi | Proba Sharpe > BTC | Stabilité des paramètres |
|---|---|---|---|---|---|---|---|---|---|---|---|
| tendance_vol_cible | +57.9 % | +14.1 % | 25.7 % | 0.65 | 0.92 | 0.55 | 12.6 x | 34.07 | 52 % | 62 % | 36 % |
| tendance_long_short | +87.0 % | +19.9 % | 41.3 % | 0.63 | 0.89 | 0.48 | 25.6 x | 60.70 | 100 % | 59 % | 50 % |
| rotation_momentum | +92.3 % | +20.9 % | 51.8 % | 0.62 | 0.87 | 0.40 | 42.6 x | 118.53 | 52 % | 55 % | 50 % |
| tendance_sma | +69.6 % | +16.5 % | 41.9 % | 0.61 | 0.84 | 0.39 | 11.6 x | 34.69 | 63 % | 58 % | 57 % |
| donchian | +17.3 % | +4.7 % | 49.0 % | 0.30 | 0.42 | 0.10 | 10.7 x | 25.88 | 48 % | 33 % | 43 % |
| tendance_short_seul | +12.7 % | +3.5 % | 41.0 % | 0.26 | 0.38 | 0.09 | 12.6 x | 17.65 | 50 % | 40 % | 50 % |
| retour_moyenne | -41.9 % | -14.5 % | 60.8 % | -0.43 | -0.60 | -0.24 | 42.8 x | 72.77 | 24 % | 3 % | 93 % |
| rotation_horaire_live | -100.0 % | -98.0 % | 100.0 % | -6.65 | -9.06 | -0.98 | 808.4 x | 100.23 | 46 % | 0 % | 100 % |
| **BTC conservé** | +58.1 % | +14.2 % | 64.4 % | 0.52 | 0.73 | 0.22 | 0.3 x | 0.50 | 100 % | - | - |

Lecture : Sharpe et Sortino = rendement par unité de risque (plus haut = mieux). Calmar = rendement annuel divisé par la pire baisse. Proba Sharpe > BTC : autour de 50 % = aucune différence démontrée, au-dessus de 90 % = avantage crédible. Stabilité : part des trimestres où les mêmes paramètres ont été choisis.

## Apport du short

Même signal (moyenne mobile sur BTC + ETH), trois usages. Financement du short : 0.01 % par 8 h (hypothèse), aucun stop.

| Stratégie | Par an | Pire baisse | Sharpe | Calmar | Temps en short | Financement (EUR pour 100) | Pire hausse subie en short (1 h) | (24 h) |
|---|---|---|---|---|---|---|---|---|
| tendance_sma | +16.5 % | 41.9 % | 0.61 | 0.39 | 0 % | 0.00 | - | - |
| tendance_long_short | +19.9 % | 41.3 % | 0.63 | 0.48 | 50 % | 18.95 | +9.7 % | +16.6 % |
| tendance_short_seul | +3.5 % | 41.0 % | 0.26 | 0.09 | 50 % | 11.57 | +9.7 % | +16.6 % |

Sur cette période, le short a aidé : la version long/short a un meilleur Sharpe que le long seul (0.63 contre 0.61) et le short seul est gagnant (+3.5 % par an).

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
