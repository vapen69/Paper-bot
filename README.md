# Paper Bot · crypto (argent fictif)

Bot de paper trading crypto qui tourne en continu sur les serveurs GitHub, avec un capital fictif de 100 €.
Aucun argent réel n'est engagé.

- **Tableaux de bord** : https://vapen69.github.io/Paper-bot/ (crypto) et https://vapen69.github.io/Paper-bot/poly.html (Polymarket, 100 USDC fictifs)
- **Commandes** (pause, reprise, tout vendre, remise à 100 €) : onglet Actions > « Commande » > Run workflow
- **Données** : prix publics Kraken (paires EUR), frais 0,40 % + slippage 0,10 % par ordre simulés
- **Stratégie en direct** : tendance long/short sur BTC et ETH (50 % chacun) : achat au-dessus de la moyenne 50 jours, vente à découvert en dessous, décision une fois par jour. Choisie par la recherche hors échantillon (règle fixée à l'avance).
- **Recherche** : workflow « Recherche » (plusieurs années de données, validation hors échantillon)

Fonctionnement : le workflow « Bot » tourne par sessions de 5 h 45 et se relance tout seul chaque heure.
L'état (portefeuille, trades, courbe) est publié toutes les 2 minutes sur la branche `data`.

## Arène Polymarket (repérage, argent fictif)

Le workflow « Arène Polymarket » (`arene/`) fait tourner 14 stratégies en parallèle, chacune avec 100 USDC fictifs et
la même simulation que le bot (carnet d'ordres réel, frais, tenue jusqu'à la résolution), dont une référence « hasard »
et une copie expérimentale du classement Polymarket (en veille si le classement n'est pas lisible depuis GitHub).
L'état est publié sur la branche `data-arena` et affiché dans la carte « Arène » de poly.html.
L'arène repère des pistes : aucune stratégie ne passe dans le bot en direct sans réussir la règle de recherche fixée à
l'avance. Le bot en direct (`polybot/`) et son état ne sont pas touchés.

## Bot Polymarket rapide (pour le plaisir, argent fictif)

Le workflow « Bot Polymarket rapide » (`rapide/`) joue les marchés crypto « Up or Down » de 5 et 15 minutes (BTC, ETH,
SOL, XRP, DOGE, BNB, HYPE) avec 100 USDC fictifs à lui. Toutes les 2 s il compare le prix du marché à une probabilité
calculée avec le prix réel de la crypto (OKX), achète si l'écart dépasse 5 centimes frais déduits, revend avant la fin
si le marché paie plus que sa valeur estimée, sinon attend le résultat officiel. Exécutions simulées sur les vrais
carnets CLOB relus après une latence de 0,4 s, frais taker officiels (taux lu sur chaque marché). Un jumeau « hasard »
fait les mêmes mises sur un côté tiré au sort. Stratégie NON validée : c'est un spectacle, pas une méthode.
État sur la branche `data-rapide`, page `docs/rapide.html` (onglet « Rapide »), commandes par le workflow
« Commande bot rapide » (control_rapide.json). Le bot principal (`polybot/`) et l'arène ne sont pas touchés.

## Simulateur bourse (argent fictif)

Page https://vapen69.github.io/Paper-bot/bourse.html (onglet « Bourse ») : portefeuilles fictifs d'ETF, d'actions,
d'or et de crypto, façon Trade Republic (achats et ventes à 1 € de frais, plans d'épargne gratuits, départ possible
dans le passé). Les portefeuilles sont gardés dans le navigateur ; « Copier le lien » les recopie sur un autre appareil.
Cours : workflow « Prix bourse » (`bourse/`), source Tiingo (secret `TIINGO_API_KEY`, compte gratuit) et taux BCE,
publiés sur la branche `data-bourse` chaque soir.
