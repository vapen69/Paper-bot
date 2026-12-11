"""Calculs purs du bot rapide (aucun accès réseau) : fenêtres, probabilité estimée, frais, décisions.

Règle d'un marché « Up or Down » : « Up » si la moyenne Chainlink de 60 s à la fin de la fenêtre est supérieure
ou égale à celle du début. On estime cette probabilité avec le prix réel de la crypto (OKX) :
- référence = moyenne de nos relevés sur les 60 s qui précèdent le début de la fenêtre ;
- écart actuel x = ln(prix / référence) ;
- incertitude restante = volatilité récente sur le temps qui reste (la moyenne de fin réduit cette incertitude),
  plus une erreur de source (OKX n'est pas Chainlink) ;
- probabilité de hausse = Phi(x / incertitude), bornée à [2 %, 98 %].
C'est un modèle simple, pas une stratégie validée : le tableau le dit.
"""
import math

from . import config as C


def phi(z):
    return 0.5 * (1.0 + math.erf(z / math.sqrt(2.0)))


def debut_fenetre(t, duree_s):
    return int(t // duree_s * duree_s)


def slug(actif, duree, debut):
    return f"{actif}-updown-{duree}-{int(debut)}"


def moyenne_entre(releves, a, b, min_points=5, couverture_min=0.5):
    """Moyenne des prix relevés dans [a, b], si assez de points couvrant assez de la plage. Sinon None.
    releves : liste de (t, prix) triée."""
    pts = [p for t, p in releves if a <= t <= b]
    if len(pts) < min_points:
        return None
    ts = [t for t, _ in releves if a <= t <= b]
    if (ts[-1] - ts[0]) < couverture_min * (b - a):
        return None
    return sum(pts) / len(pts)


def reference_bougie(bougies, debut):
    """Repli quand le bot n'était pas là avant la fenêtre : bougie 1 minute OKX qui finit au début de la fenêtre,
    moyenne (ouverture + haut + bas + clôture) / 4. bougies : [(t_ouverture, o, h, l, c)]."""
    for t, o, h, l, c in bougies:
        if int(t) == int(debut) - C.TWAP_S:
            return (o + h + l + c) / 4.0
    return None


def volatilite(clotures):
    """Volatilité par racine de seconde à partir de clôtures 1 minute, avec un plancher."""
    r = [math.log(b / a) for a, b in zip(clotures, clotures[1:]) if a > 0 and b > 0]
    if len(r) < 10:
        return None
    m = sum(r) / len(r)
    var = sum((x - m) ** 2 for x in r) / (len(r) - 1)
    return max(math.sqrt(var / 60.0), C.VOL_PLANCHER)


def proba_hausse(ref, prix, reste_s, sigma, moyenne_fin_obs=None):
    """Probabilité que la moyenne de fin soit >= la référence.
    reste_s : secondes jusqu'à la fin de la fenêtre. moyenne_fin_obs : moyenne déjà observée de la dernière minute
    (quand reste_s < 60), sinon None."""
    if not ref or not prix or ref <= 0 or prix <= 0 or sigma is None:
        return None
    x = math.log(prix / ref)
    w = C.TWAP_S
    reste_s = max(0.0, reste_s)
    if reste_s >= w:
        # moyenne des 60 dernières secondes : variance = sigma^2 x (reste - 60 + 60/3)
        moyenne, var = x, sigma ** 2 * (reste_s - w + w / 3.0)
    else:
        deja = w - reste_s                                  # secondes de la moyenne de fin déjà écoulées
        x_obs = math.log(moyenne_fin_obs / ref) if moyenne_fin_obs else x
        moyenne = (deja * x_obs + reste_s * x) / w
        var = sigma ** 2 * reste_s ** 3 / (3.0 * w ** 2)
    var += C.ERREUR_SOURCE ** 2
    p = phi(moyenne / math.sqrt(var))
    lo, hi = C.SECURITE_PROBA
    return min(hi, max(lo, p))


def frais_par_part(prix, taux):
    """Frais taker officiels pour une part : taux x p x (1 - p)."""
    if taux is None:
        taux = C.FRAIS_TAUX_SI_INCONNU
    if not 0 < prix < 1 or taux <= 0:
        return 0.0
    return taux * prix * (1.0 - prix)


def avance_achat(proba, ask, taux):
    """Gain espéré par part si on achète au prix ask (en dollars) : proba - ask - frais."""
    return proba - ask - frais_par_part(ask, taux)


def choisir_achat(p_up, carnets, taux):
    """Côté à acheter (0 = Up, 1 = Down) et son avance, ou (None, meilleure avance) si rien ne passe.
    carnets : [carnet Up, carnet Down] au format {"bids": [(p, q)], "asks": [(p, q)]}."""
    meilleur = (None, -1.0)
    for cote, proba in ((0, p_up), (1, 1.0 - p_up)):
        c = carnets[cote] or {}
        if not c.get("asks"):
            continue
        ask = c["asks"][0][0]
        if not C.PRIX_MIN <= ask <= C.PRIX_MAX:
            continue
        a = avance_achat(proba, ask, taux)
        if a > meilleur[1]:
            meilleur = (cote, a)
    if meilleur[0] is not None and meilleur[1] >= C.AVANCE_MIN:
        return meilleur
    return None, meilleur[1]


def doit_revendre(proba_cote, bid, taux):
    """Vrai si le marché paie nettement plus que la valeur estimée de la part (frais de vente compris)."""
    if bid is None or not 0 < bid < 1 or proba_cote is None:
        return False
    return bid - frais_par_part(bid, taux) >= proba_cote + C.AVANCE_SORTIE


def acheter(asks, budget, prix_limite, taux):
    """Achat simulé en remontant les vendeurs du carnet réel, frais compris dans le budget.
    Retourne {"parts", "cout", "frais", "prix_moyen"} ou None."""
    reste, parts, cout, frais = budget, 0.0, 0.0, 0.0
    for prix, taille in asks:
        if prix > prix_limite + 1e-9 or reste <= 1e-9:
            break
        unitaire = prix + frais_par_part(prix, taux)
        q = min(taille, reste / unitaire)
        parts += q
        cout += q * prix
        frais += q * frais_par_part(prix, taux)
        reste -= q * unitaire
    if parts < C.PARTS_MIN:
        return None
    return {"parts": parts, "cout": cout, "frais": frais, "prix_moyen": cout / parts}


def vendre(bids, parts, taux):
    """Vente simulée en descendant les acheteurs du carnet réel. Retourne {"parts", "brut", "frais", "prix_moyen"}
    (éventuellement partielle) ou None."""
    reste, brut, frais = parts, 0.0, 0.0
    for prix, taille in bids:
        if reste <= 1e-9:
            break
        q = min(taille, reste)
        brut += q * prix
        frais += q * frais_par_part(prix, taux)
        reste -= q
    vendues = parts - reste
    if vendues <= 1e-9:
        return None
    return {"parts": vendues, "brut": brut, "frais": frais, "prix_moyen": brut / vendues}


def issue_finale(prix):
    """[1, 0] si Up a gagné, [0, 1] si Down, None si pas encore réglé. prix : outcomePrices Gamma (floats)."""
    if not prix or len(prix) != 2 or prix[0] is None or prix[1] is None:
        return None
    for a, b in ((1.0, 0.0), (0.0, 1.0)):
        if abs(prix[0] - a) <= 0.01 and abs(prix[1] - b) <= 0.01:
            return [a, b]
    return None


def t_stat(valeurs):
    v = [x for x in valeurs if isinstance(x, (int, float)) and math.isfinite(x)]
    if len(v) < 5:
        return None
    m = sum(v) / len(v)
    s = math.sqrt(sum((x - m) ** 2 for x in v) / (len(v) - 1))
    return None if s <= 0 else m / (s / math.sqrt(len(v)))
