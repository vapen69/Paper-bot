"""Ce qu'on peut acheter dans le simulateur.

Yahoo Finance et Stooq refusent les requêtes venant des serveurs GitHub : les cours viennent de Tiingo
(clé gratuite, secret TIINGO_API_KEY), qui couvre les titres cotés aux États-Unis.
Les ETF européens de Corentin (Trade Republic) sont donc suivis par un fonds américain qui réplique
le même indice ; l'écart vient surtout des frais de gestion et de la fiscalité des dividendes (quelques
dixièmes de point par an). Cours ajustés (dividendes réinvestis), convertis en euros au taux de la BCE.

Chaque ligne : (identifiant, nom affiché, type, sigle du logo, note, source)
source = "action:TICKER" (Tiingo, cotation américaine) ou "crypto:paire" (Tiingo crypto, en dollars).
Pour ajouter un titre : une ligne ici, puis relancer le workflow « Prix bourse »."""

TITRES = [
    # ETF que Corentin a sur Trade Republic
    ("IWDA.AS", "Core MSCI World USD (Acc)", "ETF", "MSCI", "iShares, 1 400 entreprises de 23 pays développés. Cours suivi via URTH (même indice MSCI World)", "action:URTH"),
    ("CNDX.AS", "NASDAQ100 USD (Acc)", "ETF", "NAS", "Les 100 plus grosses valeurs non financières du Nasdaq. Cours suivi via QQQ (même indice)", "action:QQQ"),
    ("CSPX.AS", "Core S&P 500 USD (Acc)", "ETF", "SP", "Les 500 plus grosses entreprises américaines. Cours suivi via IVV (même indice)", "action:IVV"),
    ("SGBS.L", "Physical Swiss Gold", "Or", "OR", "Or physique. Cours suivi via GLD (or physique)", "action:GLD"),
    # autres ETF courants
    ("VWCE.DE", "FTSE All-World (Acc)", "ETF", "ALL", "Monde entier, émergents compris. Cours suivi via VT (même indice)", "action:VT"),
    ("IS3N.DE", "MSCI Emerging Markets", "ETF", "EM", "Marchés émergents. Cours suivi via EEM (même indice)", "action:EEM"),
    ("MEUD.PA", "Europe (actions)", "ETF", "EU", "Grandes entreprises européennes. Cours suivi via VGK (FTSE Developed Europe)", "action:VGK"),
    ("C40.PA", "France (actions)", "ETF", "FR", "Grandes entreprises françaises. Cours suivi via EWQ (MSCI France)", "action:EWQ"),
    ("VVSM.DE", "Semi-conducteurs", "ETF", "SEMI", "Fabricants de puces. Cours suivi via SMH (même gestionnaire, VanEck)", "action:SMH"),
    ("WSML.L", "MSCI World Small Cap", "ETF", "SMC", "Petites entreprises. Cours suivi via VSS (hors États-Unis) faute d'équivalent exact", "action:VSS"),
    ("EUNA.DE", "Obligations (agrégat)", "Obligations", "OBL", "Obligations d'État et d'entreprises. Cours suivi via AGG (obligations américaines)", "action:AGG"),
    # actions américaines
    ("AAPL", "Apple", "Action", "AAPL", "", "action:AAPL"),
    ("MSFT", "Microsoft", "Action", "MSFT", "", "action:MSFT"),
    ("NVDA", "Nvidia", "Action", "NVDA", "", "action:NVDA"),
    ("AMZN", "Amazon", "Action", "AMZN", "", "action:AMZN"),
    ("GOOGL", "Alphabet (Google)", "Action", "GOOG", "", "action:GOOGL"),
    ("META", "Meta", "Action", "META", "", "action:META"),
    ("TSLA", "Tesla", "Action", "TSLA", "", "action:TSLA"),
    ("NFLX", "Netflix", "Action", "NFLX", "", "action:NFLX"),
    ("PLTR", "Palantir", "Action", "PLTR", "", "action:PLTR"),
    ("BRK-B", "Berkshire Hathaway", "Action", "BRK", "", "action:BRK-B"),
    # actions européennes, via leur cotation américaine (ADR)
    ("ASML", "ASML", "Action", "ASML", "Cotation américaine", "action:ASML"),
    ("SAP", "SAP", "Action", "SAP", "Cotation américaine", "action:SAP"),
    ("TTE", "TotalEnergies", "Action", "TTE", "Cotation américaine", "action:TTE"),
    ("SNY", "Sanofi", "Action", "SAN", "Cotation américaine (ADR, 0,5 action par titre)", "action:SNY"),
    ("NVO", "Novo Nordisk", "Action", "NOVO", "Cotation américaine (ADR)", "action:NVO"),
    ("LVMUY", "LVMH", "Action", "LVMH", "Cotation américaine (ADR, 0,2 action par titre)", "action:LVMUY"),
    ("HESAY", "Hermès", "Action", "RMS", "Cotation américaine (ADR, 0,1 action par titre)", "action:HESAY"),
    ("LRLCY", "L'Oréal", "Action", "OR", "Cotation américaine (ADR, 0,2 action par titre)", "action:LRLCY"),
    ("EADSY", "Airbus", "Action", "AIR", "Cotation américaine (ADR, 0,25 action par titre)", "action:EADSY"),
    # crypto
    ("BTC-EUR", "Bitcoin", "Crypto", "₿", "", "crypto:btcusd"),
    ("ETH-EUR", "Ethereum", "Crypto", "Ξ", "", "crypto:ethusd"),
]

# référence « tout sur un ETF Monde » : le premier qui a un cours à la date voulue
REFERENCES = ["IWDA.AS", "VWCE.DE", "CSPX.AS"]
