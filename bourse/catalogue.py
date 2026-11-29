"""Ce qu'on peut acheter dans le simulateur. Symboles Yahoo Finance.
Les ETF « Acc » capitalisent : le cours inclut déjà les dividendes. Pour les autres,
on utilise le cours ajusté (dividendes réinvestis), converti en euros.
Pour ajouter un titre : une ligne ici, puis relancer le workflow « Prix bourse »."""

# (symbole, nom affiché, type, sigle du logo, note)
TITRES = [
    # ETF que Corentin a sur Trade Republic
    ("IWDA.AS", "Core MSCI World USD (Acc)", "ETF", "MSCI", "iShares, environ 1 400 entreprises de 23 pays développés"),
    ("CNDX.AS", "NASDAQ100 USD (Acc)", "ETF", "NAS", "iShares, les 100 plus grosses valeurs tech du Nasdaq"),
    ("CSPX.AS", "Core S&P 500 USD (Acc)", "ETF", "SP", "iShares, les 500 plus grosses entreprises américaines"),
    ("SGBS.L", "Physical Swiss Gold", "Or", "OR", "WisdomTree, or physique stocké en Suisse"),
    # autres ETF courants
    ("VWCE.DE", "FTSE All-World (Acc)", "ETF", "ALL", "Vanguard, monde entier y compris émergents"),
    ("CW8.PA", "MSCI World (PEA)", "ETF", "PEA", "Amundi, éligible PEA"),
    ("ESE.PA", "S&P 500 (PEA)", "ETF", "PEA", "BNP Paribas, éligible PEA"),
    ("PUST.PA", "Nasdaq-100 (PEA)", "ETF", "PEA", "Amundi, éligible PEA"),
    ("IS3N.DE", "Core MSCI EM IMI (Acc)", "ETF", "EM", "iShares, marchés émergents"),
    ("MEUD.PA", "Stoxx Europe 600", "ETF", "EU", "Amundi, 600 entreprises européennes"),
    ("C40.PA", "CAC 40", "ETF", "CAC", "Amundi, les 40 plus grosses valeurs françaises"),
    ("IUSN.DE", "MSCI World Small Cap (Acc)", "ETF", "SMC", "iShares, petites entreprises des pays développés"),
    ("VVSM.DE", "Semiconductor (Acc)", "ETF", "SEMI", "VanEck, fabricants de puces"),
    ("EUNA.DE", "Core Global Aggregate Bond (EUR Hedged)", "Obligations", "OBL", "iShares, obligations du monde entier"),
    ("4GLD.DE", "Xetra-Gold", "Or", "OR", "Or physique, coté en euros depuis 2007"),
    # longs historiques (fonds américains) pour simuler loin dans le passé
    ("SPY", "S&P 500 (historique long)", "ETF", "SPY", "SPDR, coté depuis 1993, utile pour remonter loin"),
    ("QQQ", "Nasdaq-100 (historique long)", "ETF", "QQQ", "Invesco, coté depuis 1999"),
    # actions
    ("AAPL", "Apple", "Action", "AAPL", ""),
    ("MSFT", "Microsoft", "Action", "MSFT", ""),
    ("NVDA", "Nvidia", "Action", "NVDA", ""),
    ("AMZN", "Amazon", "Action", "AMZN", ""),
    ("GOOGL", "Alphabet (Google)", "Action", "GOOG", ""),
    ("META", "Meta", "Action", "META", ""),
    ("TSLA", "Tesla", "Action", "TSLA", ""),
    ("NFLX", "Netflix", "Action", "NFLX", ""),
    ("PLTR", "Palantir", "Action", "PLTR", ""),
    ("BRK-B", "Berkshire Hathaway", "Action", "BRK", ""),
    ("MC.PA", "LVMH", "Action", "LVMH", ""),
    ("RMS.PA", "Hermès", "Action", "RMS", ""),
    ("OR.PA", "L'Oréal", "Action", "OR", ""),
    ("TTE.PA", "TotalEnergies", "Action", "TTE", ""),
    ("AI.PA", "Air Liquide", "Action", "AI", ""),
    ("AIR.PA", "Airbus", "Action", "AIR", ""),
    ("SU.PA", "Schneider Electric", "Action", "SU", ""),
    ("SAN.PA", "Sanofi", "Action", "SAN", ""),
    ("BNP.PA", "BNP Paribas", "Action", "BNP", ""),
    ("ASML.AS", "ASML", "Action", "ASML", ""),
    ("SAP.DE", "SAP", "Action", "SAP", ""),
    ("NOVO-B.CO", "Novo Nordisk", "Action", "NOVO", ""),
    # crypto
    ("BTC-EUR", "Bitcoin", "Crypto", "₿", ""),
    ("ETH-EUR", "Ethereum", "Crypto", "Ξ", ""),
]

# référence « tout sur un ETF Monde » : le premier qui a un cours à la date voulue
REFERENCES = ["IWDA.AS", "CW8.PA", "SPY"]
