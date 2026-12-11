"""Réglages du bot Polymarket rapide (argent fictif, pour le plaisir, stratégie NON validée).

Il joue les marchés « Up or Down » crypto de 5 et 15 minutes : la cryptomonnaie finit-elle la fenêtre plus haut
qu'au début ? Il compare le prix du marché à une probabilité calculée à partir du prix réel de la crypto, achète
quand le marché paraît trop bas, revend avant la fin si le marché paie plus que sa valeur estimée, sinon attend
le résultat officiel. Séparé de polybot/ (le bot principal) et de arene/ : budget, état et branche à lui.
"""

CAPITAL_DEPART = 100.0                 # USDC fictifs
VERSION = 1                            # changer ce numéro remet le bot à zéro (l'ancienne manche est résumée)

GAMMA = "https://gamma-api.polymarket.com"
CLOB = "https://clob.polymarket.com"
OKX = "https://www.okx.com/api/v5/market"   # prix au comptant (Binance refuse les serveurs américains de GitHub)

# Marchés suivis : slug Gamma = f"{actif}-updown-{duree}-{debut de fenêtre en secondes}"
ACTIFS = {                             # actif Polymarket -> paire OKX
    "btc": "BTC-USDT", "eth": "ETH-USDT", "sol": "SOL-USDT", "xrp": "XRP-USDT",
    "doge": "DOGE-USDT", "bnb": "BNB-USDT", "hype": "HYPE-USDT",
}
NOMS = {"btc": "Bitcoin", "eth": "Ethereum", "sol": "Solana", "xrp": "XRP", "doge": "Dogecoin", "bnb": "BNB",
        "hype": "Hyperliquid"}
DUREES = {"5m": 300, "15m": 900}

# Rythme de la boucle
TICK_S = 2.0                           # prix au comptant + carnets des marchés actifs
DECOUVERTE_S = 20                      # recherche des marchés des fenêtres en cours et suivantes
VOLATILITE_S = 300                     # volatilité récente (bougies 1 minute OKX)
RESOLUTION_S = 20                      # résultats officiels des fenêtres terminées
PUBLI_MIN_S = 15                       # publication au plus toutes les 15 s quand quelque chose a bougé
PUBLI_MAX_S = 60                       # et au moins chaque minute (battement de cœur)
CONTROLE_S = 30                        # commandes depuis le téléphone (control_rapide.json)
REQUETES_PAR_S = 8.0                   # limite volontaire, toutes API confondues

# Modèle de probabilité (Polymarket règle sur la moyenne Chainlink de 60 s au début et à la fin de la fenêtre)
TWAP_S = 60                            # durée des moyennes de règlement
VOL_FENETRE_MIN = 60                   # minutes de bougies pour la volatilité
VOL_PLANCHER = 0.00002                 # volatilité minimale par racine de seconde (évite les certitudes absurdes)
ERREUR_SOURCE = 0.0004                 # écart typique entre notre prix (OKX) et le flux Chainlink, en log
SECURITE_PROBA = (0.02, 0.98)          # le modèle ne se dit jamais sûr à plus de 98 %

# Règles d'entrée et de sortie
AVANCE_MIN = 0.05                      # achat si probabilité estimée - prix - frais >= 5 centimes par part
AVANCE_SORTIE = 0.02                   # revente si le marché paie au moins 2 c de plus que la valeur estimée
PRIX_MIN, PRIX_MAX = 0.06, 0.94        # pas d'achat sur les extrêmes
SECONDES_MIN_APRES_DEBUT = 45          # il faut une référence de départ fiable
SECONDES_MIN_AVANT_FIN = 20            # trop près de la fin, la latence décide
ENTREES_MAX_PAR_FENETRE = 2            # un marché peut être rejoué une fois après une revente
REFROIDISSEMENT_S = 45                 # pause après une revente sur le même marché
LATENCE_S = 0.4                        # on relit le carnet après la décision et on exécute sur le carnet relu
GLISSEMENT_MAX = 0.01                  # au plus 1 centime au-dessus du prix vu à la décision

# Taille des mises et garde-fous
PART_PAR_TRADE = 0.04                  # 4 % de la valeur par achat
ORDRE_MIN = 1.0                        # dollars
PARTS_MIN = 5                          # minimum Polymarket sur ces marchés
POSITIONS_MAX = 8
RESERVE_CASH = 0.10
COUPE_CIRCUIT = 0.50                   # à -50 % du départ, plus d'achat (les positions finissent leur fenêtre)

# Frais taker officiels : parts x taux x p x (1 - p). Taux lu dans Gamma (feeSchedule.rate) pour chaque marché.
# Relevé du 11/12/2026 : BTC 5 et 15 min 0,05 ; ETH, SOL, XRP, DOGE, BNB, HYPE 0,01. Si Gamma ne le dit pas :
FRAIS_TAUX_SI_INCONNU = 0.07           # plus haut taux crypto officiel (prudent)

# Taille de l'état publié
MAX_TRADES = 400
MAX_JOURNAL = 120
MAX_COURBE = 1500
MAX_FENETRES_REGLEES = 300
