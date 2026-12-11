"""Boucle du bot Polymarket rapide (argent fictif, aucun ordre réel). Voir rapide/config.py et rapide/modele.py.

Toutes les 2 s : prix au comptant (OKX), carnets CLOB des marchés Up or Down en cours, décisions d'achat et de
revente simulées sur les vrais carnets avec les frais officiels. Un « jumeau hasard » achète au même moment, avec
la même mise, un côté tiré au sort : c'est la référence honnête. L'état est publié sur la branche data-rapide
(state_rapide.json), jamais sur data-poly : le bot principal n'est pas touché.
"""
import json
import math
import os
import random
import shutil
import subprocess
import tempfile
import threading
import time
from collections import deque
from datetime import datetime, timezone
from pathlib import Path

import requests

from polybot.api import horodatage, liste, lire_frais, nombre, parse_carnet
from . import config as C
from . import modele as M

RACINE = Path(__file__).resolve().parent.parent
DATA = RACINE / "rapide_out"
ETAT = DATA / "state_rapide.json"
CONTROLE = RACINE / "control_rapide.json"
BRANCHE = "data-rapide"
DUREE_MAX_S = int(os.environ.get("DUREE_MAX_S", 5 * 3600 + 40 * 60))
PUBLIER = os.environ.get("PUBLIER", "1") == "1"
DEPOT = os.environ.get("GITHUB_REPOSITORY", "")
TOKEN = os.environ.get("GITHUB_TOKEN", "")

SESSION = requests.Session()
SESSION.headers["User-Agent"] = "paper-bot-rapide/1.0"
_verrou = threading.Lock()
_derniere = [0.0]


def maintenant():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def iso(ts):
    return datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def r6(x):
    return None if x is None else round(float(x), 6)


class ErreurReseau(RuntimeError):
    pass


def http(methode, url, params=None, corps=None, delai=8):
    with _verrou:
        attente = _derniere[0] + 1.0 / C.REQUETES_PAR_S - time.time()
        if attente > 0:
            time.sleep(attente)
        _derniere[0] = time.time()
    try:
        r = SESSION.request(methode, url, params=params, json=corps, timeout=delai)
    except Exception as e:
        raise ErreurReseau(type(e).__name__)
    if r.status_code >= 400:
        raise ErreurReseau(f"HTTP {r.status_code}")
    try:
        return r.json()
    except ValueError:
        raise ErreurReseau("JSON invalide")


def parse_marche_rapide(brut, actif, duree, debut):
    """Marché Gamma Up or Down -> dictionnaire du bot, ou None."""
    if not isinstance(brut, dict) or brut.get("id") is None:
        return None
    jetons = [str(x) for x in liste(brut.get("clobTokenIds"))]
    issues = [str(x).lower() for x in liste(brut.get("outcomes"))]
    if len(jetons) != 2 or issues != ["up", "down"]:
        return None
    taux, _ = lire_frais(brut)
    fin = horodatage(brut.get("endDate")) or debut + C.DUREES[duree]
    return {"id": str(brut["id"]), "slug": M.slug(actif, duree, debut), "actif": actif, "duree": duree,
            "debut": int(horodatage(brut.get("eventStartTime")) or debut), "fin": int(fin), "jetons": jetons,
            "frais_taux": taux, "question": str(brut.get("question") or "")[:140],
            "parts_min": nombre(brut.get("orderMinSize"), C.PARTS_MIN),
            "ref": None, "p_up": None, "p_avant_fin": None, "carnets": [None, None], "issue": None, "entrees": 0,
            "refroidi_jusqua": 0}


class Rapide:
    def __init__(self):
        DATA.mkdir(exist_ok=True)
        try:
            e = json.loads(ETAT.read_text()) if ETAT.exists() else {}
        except Exception:
            e = {}
        self.manches = list(e.get("manches_precedentes") or [])
        if e and e.get("version") != C.VERSION:
            self.archiver(e)
            e = {"journal": e.get("journal", [])}
        self.charger(e)
        self.releves = {a: deque(maxlen=900) for a in C.ACTIFS}          # 30 min à un relevé toutes les 2 s
        self.sigma, self.bougies, self.marches, self.absents = {}, {}, {}, {}
        self.books_lot = True                                            # POST /books disponible ?
        self.erreurs_vues = {}
        self.dirty = True
        self.alea = random.Random()

    # ---------- état ----------
    def charger(self, e):
        self.demarre_le = e.get("demarre_le") or maintenant()
        self.cash = float(e.get("cash", C.CAPITAL_DEPART))
        self.positions = dict(e.get("positions") or {})
        h = e.get("hasard") or {}
        self.h_cash = float(h.get("cash", C.CAPITAL_DEPART))
        self.h_positions = dict(h.get("positions") or {})
        self.h_stats = dict(h.get("stats") or {"paris": 0, "gagnes": 0, "frais": 0.0})
        self.trades = list(e.get("trades") or [])
        self.journal = list(e.get("journal") or [])
        self.courbe = list(e.get("courbe") or [])
        self.reglees = list(e.get("fenetres_reglees") or [])
        self.statut = e.get("statut") or "actif"
        self.dernier_controle = e.get("dernier_controle_id")
        s = e.get("stats") or {}
        self.stats = {"achats": int(s.get("achats", 0)), "reventes": int(s.get("reventes", 0)),
                      "gagnes": int(s.get("gagnes", 0)), "perdus": int(s.get("perdus", 0)),
                      "frais": float(s.get("frais", 0.0)), "volume": float(s.get("volume", 0.0)),
                      "pnl_realise": float(s.get("pnl_realise", 0.0)),
                      "modele_justes": int(s.get("modele_justes", 0)), "modele_total": int(s.get("modele_total", 0)),
                      "rendements": list(s.get("rendements") or [])[-500:]}
        self.plus_haut = float(e.get("plus_haut", self.valeur()))

    def archiver(self, e):
        self.manches.append({"version": e.get("version"), "du": e.get("demarre_le"), "au": e.get("maj"),
                             "valeur": e.get("valeur"), "stats": {k: v for k, v in (e.get("stats") or {}).items()
                                                                  if k != "rendements"},
                             "hasard": (e.get("hasard") or {}).get("valeur")})
        self.manches = self.manches[-10:]

    def valeur(self):
        return self.cash + sum(p["parts"] * p["dernier_prix"] for p in self.positions.values())

    def h_valeur(self):
        return self.h_cash + sum(p["parts"] * p["dernier_prix"] for p in self.h_positions.values())

    def log(self, msg):
        ligne = {"t": maintenant(), "msg": msg}
        print(ligne["t"], msg, flush=True)
        self.journal.append(ligne)
        self.journal = self.journal[-C.MAX_JOURNAL:]
        self.dirty = True

    def erreur(self, cle, msg):
        if time.time() - self.erreurs_vues.get(cle, 0) > 600:
            self.erreurs_vues[cle] = time.time()
            self.log(msg)

    def point_courbe(self):
        self.courbe.append({"t": maintenant(), "v": round(self.valeur(), 4), "h": round(self.h_valeur(), 4)})
        if len(self.courbe) > C.MAX_COURBE:                 # on garde tout l'historique, de moins en moins dense
            moitie = len(self.courbe) // 2
            self.courbe = self.courbe[:moitie:2] + self.courbe[moitie:]

    def noter(self, trade):
        self.trades.append(trade)
        self.trades = self.trades[-C.MAX_TRADES:]
        self.point_courbe()
        self.dirty = True

    # ---------- données de marché ----------
    def lire_spots(self):
        brut = http("GET", C.OKX + "/tickers", {"instType": "SPOT"})
        par_paire = {}
        for x in (brut.get("data") if isinstance(brut, dict) else None) or []:
            if isinstance(x, dict) and x.get("instId"):
                par_paire[x["instId"]] = x
        t = time.time()
        for actif, paire in C.ACTIFS.items():
            x = par_paire.get(paire)
            if not x:
                continue
            bid, ask, last = nombre(x.get("bidPx")), nombre(x.get("askPx")), nombre(x.get("last"))
            p = (bid + ask) / 2 if bid and ask else last
            if p and p > 0:
                self.releves[actif].append((t, p))

    def spot(self, actif):
        r = self.releves[actif]
        return r[-1][1] if r and time.time() - r[-1][0] < 20 else None

    def lire_bougies(self, actif):
        brut = http("GET", C.OKX + "/candles", {"instId": C.ACTIFS[actif], "bar": "1m", "limit": C.VOL_FENETRE_MIN + 1})
        out = []
        for x in (brut.get("data") if isinstance(brut, dict) else None) or []:
            if isinstance(x, list) and len(x) >= 5:
                v = [nombre(y) for y in x[:5]]
                if None not in v:
                    out.append((v[0] / 1000.0, v[1], v[2], v[3], v[4]))
        out.sort()
        self.bougies[actif] = (time.time(), out)
        s = M.volatilite([b[4] for b in out])
        if s:
            self.sigma[actif] = s

    def volatilites(self):
        for actif in C.ACTIFS:
            try:
                self.lire_bougies(actif)
            except ErreurReseau as e:
                self.erreur("vol-" + actif, f"Volatilité {C.NOMS[actif]} indisponible ({e}).")

    def lire_carnets(self, jetons):
        """{jeton: carnet} pour une liste de jetons : POST /books (un seul appel), sinon GET /book un par un."""
        out = {}
        if not jetons:
            return out
        if self.books_lot:
            try:
                brut = http("POST", C.CLOB + "/books", corps=[{"token_id": j} for j in jetons])
                for b in brut if isinstance(brut, list) else []:
                    if isinstance(b, dict) and b.get("asset_id"):
                        out[str(b["asset_id"])] = parse_carnet(b)
                if out:
                    return out
            except ErreurReseau as e:
                self.erreur("books", f"Lecture groupée des carnets refusée ({e}) : lecture un par un.")
            self.books_lot = False
        for j in jetons:
            try:
                out[j] = parse_carnet(http("GET", C.CLOB + "/book", {"token_id": j}))
            except ErreurReseau:
                pass
        return out

    def decouvrir(self):
        now = time.time()
        for duree, pas in C.DUREES.items():
            for debut in (M.debut_fenetre(now, pas), M.debut_fenetre(now, pas) + pas):
                for actif in C.ACTIFS:
                    s = M.slug(actif, duree, debut)
                    if s in self.marches or self.absents.get(s, 0) > now:
                        continue
                    try:
                        lot = http("GET", C.GAMMA + "/markets", {"slug": s})
                    except ErreurReseau as e:
                        self.erreur("gamma", f"Recherche des marchés en échec ({e}).")
                        return
                    m = parse_marche_rapide(lot[0] if isinstance(lot, list) and lot else None, actif, duree, debut)
                    if m:
                        self.marches[s] = m
                    else:
                        self.absents[s] = now + 60
        # fenêtres des positions reprises d'une session précédente
        for pos in list(self.positions.values()) + list(self.h_positions.values()):
            s = pos["slug"]
            if s in self.marches or not pos.get("id"):
                continue
            try:
                actif, _, duree, debut = s.split("-")
                brut = http("GET", C.GAMMA + "/markets/" + str(pos["id"]))
                brut = brut[0] if isinstance(brut, list) and brut else brut
                m = parse_marche_rapide(brut, actif, duree, int(debut))
            except (ErreurReseau, ValueError, KeyError):
                continue
            if m:
                self.marches[s] = m
        # oubli des vieilles fenêtres réglées et sans position
        for s, m in list(self.marches.items()):
            if m["fin"] < now - 3600 and m["issue"] is not None and not self.a_position(m):
                del self.marches[s]
        self.absents = {s: t for s, t in self.absents.items() if t > now}

    def a_position(self, m):
        return any(p["slug"] == m["slug"] for p in self.positions.values()) or \
            any(p["slug"] == m["slug"] for p in self.h_positions.values())

    def reference(self, m):
        if m["ref"]:
            return m["ref"]
        if time.time() < m["debut"] + 2:
            return None
        ref = M.moyenne_entre(list(self.releves[m["actif"]]), m["debut"] - C.TWAP_S, m["debut"])
        source = "relevés"
        if ref is None:
            b = self.bougies.get(m["actif"])
            if not b or not any(int(x[0]) == m["debut"] - C.TWAP_S for x in b[1]):
                try:
                    self.lire_bougies(m["actif"])
                except ErreurReseau:
                    return None
                b = self.bougies.get(m["actif"])
            ref = M.reference_bougie(b[1], m["debut"]) if b else None
            source = "bougie"
        if ref:
            m["ref"], m["ref_source"] = ref, source
        return ref

    # ---------- boucle rapide ----------
    def tick(self):
        now = time.time()
        self.lire_spots()
        actifs = [m for m in self.marches.values()
                  if m["debut"] <= now < m["fin"] and m["issue"] is None]
        jetons = [j for m in actifs for j in m["jetons"]]
        carnets = self.lire_carnets(jetons)
        for m in actifs:
            m["carnets"] = [carnets.get(m["jetons"][0]), carnets.get(m["jetons"][1])]
            self.evaluer(m, now)
        self.valoriser()
        v = self.valeur()
        self.plus_haut = max(self.plus_haut, v)
        if self.statut == "actif" and v <= C.CAPITAL_DEPART * (1 - C.COUPE_CIRCUIT):
            self.statut = "coupe-circuit"
            self.log(f"Coupe-circuit : la valeur est tombée à {v:.2f} $ (-{C.COUPE_CIRCUIT * 100:.0f} %). "
                     "Plus aucun achat ; commande « reinitialiser » pour repartir de 100 $.")

    def evaluer(self, m, now):
        ref = self.reference(m)
        prix, sigma = self.spot(m["actif"]), self.sigma.get(m["actif"])
        reste = m["fin"] - now
        fin_obs = None
        if reste < C.TWAP_S:
            fin_obs = M.moyenne_entre(list(self.releves[m["actif"]]), m["fin"] - C.TWAP_S, now, min_points=2,
                                      couverture_min=0.0)
        p = M.proba_hausse(ref, prix, reste, sigma, fin_obs)
        m["p_up"], m["spot"] = p, prix
        if p is None:
            return
        if reste >= 30:
            m["p_avant_fin"] = p
        taux = m["frais_taux"]
        # reventes
        for pid, pos in list(self.positions.items()):
            if pos["slug"] != m["slug"]:
                continue
            c = m["carnets"][pos["cote"]]
            if not c or not c["bids"]:
                continue
            proba_cote = p if pos["cote"] == 0 else 1 - p
            if self.statut != "liquidation" and not M.doit_revendre(proba_cote, c["bids"][0][0], taux):
                continue
            self.revendre(pid, pos, m, proba_cote)
        # achat
        if self.statut != "actif" or now < m["debut"] + C.SECONDES_MIN_APRES_DEBUT or reste < C.SECONDES_MIN_AVANT_FIN:
            return
        if m["entrees"] >= C.ENTREES_MAX_PAR_FENETRE or m["refroidi_jusqua"] > now:
            return
        if any(pos["slug"] == m["slug"] for pos in self.positions.values()) or len(self.positions) >= C.POSITIONS_MAX:
            return
        cote, avance = M.choisir_achat(p, m["carnets"], taux)
        m["meilleure_avance"] = avance
        if cote is not None:
            self.acheter(m, cote, p if cote == 0 else 1 - p, avance)

    def acheter(self, m, cote, proba, avance):
        v = self.valeur()
        budget = min(C.PART_PAR_TRADE * v, self.cash - C.RESERVE_CASH * v)
        if budget < C.ORDRE_MIN:
            return
        ask_vu = m["carnets"][cote]["asks"][0][0]
        time.sleep(C.LATENCE_S)                             # latence : on exécute sur un carnet relu après la décision
        frais = self.lire_carnets([m["jetons"][cote]]).get(m["jetons"][cote])
        if not frais or not frais["asks"]:
            return
        ex = M.acheter(frais["asks"], budget, ask_vu + C.GLISSEMENT_MAX, m["frais_taux"])
        if not ex or ex["parts"] < (m["parts_min"] or C.PARTS_MIN):
            m["refroidi_jusqua"] = time.time() + 10
            return
        total = ex["cout"] + ex["frais"]
        self.cash -= total
        pid = f"{m['slug']}-{cote}-{int(time.time() * 1000)}"
        self.positions[pid] = {"slug": m["slug"], "id": m["id"], "actif": m["actif"], "duree": m["duree"],
                               "cote": cote, "jeton": m["jetons"][cote], "parts": ex["parts"], "cout": ex["cout"],
                               "frais": ex["frais"], "prix_entree": ex["prix_moyen"], "dernier_prix": ex["prix_moyen"],
                               "fin": m["fin"], "ouverte_le": maintenant(), "proba_entree": proba}
        m["entrees"] += 1
        self.stats["achats"] += 1
        self.stats["frais"] += ex["frais"]
        self.stats["volume"] += ex["cout"]
        self.noter({"t": maintenant(), "type": "achat", "actif": m["actif"], "duree": m["duree"],
                    "cote": "Up" if cote == 0 else "Down", "parts": r6(ex["parts"]), "prix": r6(ex["prix_moyen"]),
                    "montant": r6(total), "frais": r6(ex["frais"]), "proba": r6(proba), "avance": r6(avance),
                    "slug": m["slug"]})
        self.parier_hasard(m, total / max(v, 1e-9))

    def revendre(self, pid, pos, m, proba_cote):
        bid_vu = m["carnets"][pos["cote"]]["bids"][0][0]
        time.sleep(C.LATENCE_S)                             # même latence qu'à l'achat : carnet relu avant d'exécuter
        frais = self.lire_carnets([pos["jeton"]]).get(pos["jeton"])
        bids = [(p, q) for p, q in (frais or {}).get("bids", []) if p >= bid_vu - C.GLISSEMENT_MAX - 1e-9]
        ex = M.vendre(bids, pos["parts"], m["frais_taux"])
        if not ex:
            return
        part = ex["parts"] / pos["parts"]
        cout = (pos["cout"] + pos["frais"]) * part
        net = ex["brut"] - ex["frais"]
        pnl = net - cout
        self.cash += net
        self.stats["reventes"] += 1
        self.stats["frais"] += ex["frais"]
        self.stats["volume"] += ex["brut"]
        self.stats["pnl_realise"] += pnl
        self.stats["gagnes" if pnl > 0 else "perdus"] += 1
        self.stats["rendements"] = (self.stats["rendements"] + [pnl / cout if cout else 0.0])[-500:]
        if part >= 0.999:
            del self.positions[pid]
        else:
            for k in ("parts", "cout", "frais"):
                pos[k] *= (1 - part)
        m["refroidi_jusqua"] = time.time() + C.REFROIDISSEMENT_S
        self.noter({"t": maintenant(), "type": "revente", "actif": m["actif"], "duree": m["duree"],
                    "cote": "Up" if pos["cote"] == 0 else "Down", "parts": r6(ex["parts"]),
                    "prix": r6(ex["prix_moyen"]), "montant": r6(net), "frais": r6(ex["frais"]), "pnl": r6(pnl),
                    "proba": r6(proba_cote), "slug": m["slug"]})

    def parier_hasard(self, m, fraction):
        """Le jumeau hasard mise la même fraction de sa valeur, au même moment, sur un côté tiré au sort."""
        cote = self.alea.randrange(2)
        c = m["carnets"][cote]
        if not c or not c["asks"] or not 0 < c["asks"][0][0] < 1:
            return
        hv = self.h_valeur()
        budget = min(fraction * hv, self.h_cash)
        ex = M.acheter(c["asks"], budget, c["asks"][0][0] + C.GLISSEMENT_MAX, m["frais_taux"])
        if not ex:
            return
        self.h_cash -= ex["cout"] + ex["frais"]
        self.h_stats["paris"] += 1
        self.h_stats["frais"] = self.h_stats.get("frais", 0.0) + ex["frais"]
        self.h_positions[f"{m['slug']}-{cote}-{int(time.time() * 1000)}"] = {
            "slug": m["slug"], "id": m["id"], "cote": cote, "parts": ex["parts"], "cout": ex["cout"], "frais": ex["frais"],
            "dernier_prix": ex["prix_moyen"], "fin": m["fin"]}

    def valoriser(self):
        """Prix des positions : milieu du carnet réel tant que la fenêtre tourne, sinon dernier prix connu."""
        for pos in list(self.positions.values()) + list(self.h_positions.values()):
            m = self.marches.get(pos["slug"])
            if not m or m["issue"] is not None:
                continue
            c = m["carnets"][pos["cote"]] if time.time() < m["fin"] else None
            if c and c["bids"] and c["asks"] and c["asks"][0][0] - c["bids"][0][0] <= 0.10:
                pos["dernier_prix"] = (c["bids"][0][0] + c["asks"][0][0]) / 2
            elif time.time() >= m["fin"] and m.get("p_up") is not None:
                pos["dernier_prix"] = m["p_up"] if pos["cote"] == 0 else 1 - m["p_up"]

    # ---------- résultats officiels ----------
    def resolutions(self):
        now = time.time()
        for m in list(self.marches.values()):
            if m["issue"] is not None or now < m["fin"] + 15:
                continue
            try:
                brut = http("GET", C.GAMMA + "/markets/" + m["id"])
            except ErreurReseau:
                continue
            if isinstance(brut, list):
                brut = brut[0] if brut else {}
            prix = [nombre(x) for x in liste((brut or {}).get("outcomePrices"))]
            issue = M.issue_finale(prix) if (brut or {}).get("closed") or prix[:1] in ([1.0], [0.0]) else None
            if issue is None:
                if now > m["fin"] + 24 * 3600:
                    self.log(f"{m['slug']} toujours sans résultat après 24 h : positions réglées au dernier prix.")
                    self.regler(m, None)
                continue
            self.regler(m, issue)

    def regler(self, m, issue):
        m["issue"] = "Up" if issue and issue[0] == 1.0 else ("Down" if issue else "?")
        if issue and m.get("p_avant_fin") is not None:
            self.stats["modele_total"] += 1
            self.stats["modele_justes"] += int((m["p_avant_fin"] >= 0.5) == (issue[0] == 1.0))
        gain_fenetre = 0.0
        for pid, pos in list(self.positions.items()):
            if pos["slug"] != m["slug"]:
                continue
            paie = pos["parts"] * (issue[pos["cote"]] if issue else pos["dernier_prix"])
            cout = pos["cout"] + pos["frais"]
            pnl = paie - cout
            gain_fenetre += pnl
            self.cash += paie
            self.stats["pnl_realise"] += pnl
            self.stats["gagnes" if pnl > 0 else "perdus"] += 1
            self.stats["rendements"] = (self.stats["rendements"] + [pnl / cout if cout else 0.0])[-500:]
            del self.positions[pid]
            self.noter({"t": maintenant(), "type": "gagne" if pnl > 0 else "perdu", "actif": m["actif"],
                        "duree": m["duree"], "cote": "Up" if pos["cote"] == 0 else "Down", "parts": r6(pos["parts"]),
                        "prix": 1.0 if pnl > 0 else 0.0, "montant": r6(paie), "frais": 0.0, "pnl": r6(pnl),
                        "issue": m["issue"], "slug": m["slug"]})
        for pid, pos in list(self.h_positions.items()):
            if pos["slug"] != m["slug"]:
                continue
            paie = pos["parts"] * (issue[pos["cote"]] if issue else pos["dernier_prix"])
            self.h_cash += paie
            self.h_stats["gagnes"] += int(paie > pos["cout"] + pos["frais"])
            del self.h_positions[pid]
        self.reglees.append({"slug": m["slug"], "actif": m["actif"], "duree": m["duree"], "fin": iso(m["fin"]),
                             "issue": m["issue"], "p_up": r6(m.get("p_avant_fin")), "pnl": r6(gain_fenetre),
                             "joue": m["entrees"] > 0})
        self.reglees = self.reglees[-C.MAX_FENETRES_REGLEES:]
        self.dirty = True

    # ---------- commandes depuis le téléphone ----------
    def lire_controle(self):
        if not PUBLIER:
            txt = CONTROLE.read_text() if CONTROLE.exists() else "{}"
        else:
            try:
                subprocess.run(["git", "fetch", "-q", "origin", "main"], cwd=RACINE, check=True, timeout=30)
                txt = subprocess.run(["git", "show", "origin/main:control_rapide.json"], cwd=RACINE,
                                     capture_output=True, text=True, timeout=30).stdout or "{}"
            except Exception as e:
                self.erreur("controle", f"Lecture des commandes impossible ({type(e).__name__}).")
                return
        try:
            c = json.loads(txt)
        except json.JSONDecodeError:
            return
        if not isinstance(c, dict) or not c.get("id") or c["id"] == self.dernier_controle:
            return
        self.dernier_controle = c["id"]
        cmd = c.get("commande")
        if cmd == "pause":
            self.statut = "pause"
            self.log("Commande pause : plus d'achat, les positions vont au bout de leur fenêtre.")
        elif cmd == "reprendre":
            self.statut = "actif"
            self.log("Commande reprendre : le bot rejoue.")
        elif cmd == "tout_vendre":
            self.statut = "liquidation"
            self.log("Commande tout vendre : revente de toutes les positions au prochain passage, puis pause.")
        elif cmd == "reinitialiser":
            self.archiver(self.etat())
            garde = self.dernier_controle
            self.charger({"journal": self.journal})
            self.dernier_controle = garde
            self.marches = {s: m for s, m in self.marches.items() if m["fin"] > time.time()}
            for m in self.marches.values():
                m["entrees"] = 0
            self.log("Commande reinitialiser : nouveau départ à 100 $ fictifs.")
        self.dirty = True

    # ---------- publication ----------
    def vue_marche(self, m):
        def cote(c):
            if not c:
                return None
            return {"bid": c["bids"][0][0] if c["bids"] else None, "ask": c["asks"][0][0] if c["asks"] else None}
        return {"slug": m["slug"], "actif": m["actif"], "nom": C.NOMS[m["actif"]], "duree": m["duree"],
                "debut": iso(m["debut"]), "fin": iso(m["fin"]), "ref": r6(m["ref"]), "spot": r6(m.get("spot")),
                "sigma": r6(self.sigma.get(m["actif"])), "p_up": r6(m["p_up"]), "frais_taux": m["frais_taux"],
                "up": cote(m["carnets"][0]), "down": cote(m["carnets"][1]), "jetons": m["jetons"],
                "avance": r6(m.get("meilleure_avance")), "entrees": m["entrees"],
                "url": "https://polymarket.com/event/" + m["slug"]}

    def etat(self):
        now = time.time()
        v = self.valeur()
        en_cours = sorted((m for m in self.marches.values() if m["debut"] <= now < m["fin"]),
                          key=lambda m: (m["fin"], m["actif"]))
        st = dict(self.stats)
        rend = st.pop("rendements")
        st["t"] = r6(M.t_stat(rend))
        st["pnl_hors_frais"] = r6(st["pnl_realise"] + st["frais"])
        return {
            "version": C.VERSION, "maj": maintenant(), "demarre_le": self.demarre_le, "statut": self.statut,
            "etiquette": "Pour le plaisir : stratégie NON validée, argent fictif.",
            "capital_depart": C.CAPITAL_DEPART, "valeur": round(v, 4), "cash": round(self.cash, 4),
            "plus_haut": round(self.plus_haut, 4),
            "positions": self.positions, "stats": st,
            "hasard": {"valeur": round(self.h_valeur(), 4), "cash": round(self.h_cash, 4),
                       "positions": self.h_positions, "stats": self.h_stats},
            "marches": [self.vue_marche(m) for m in en_cours],
            "spots": {a: r6(self.spot(a)) for a in C.ACTIFS},
            "trades": self.trades, "journal": self.journal, "courbe": self.courbe,
            "fenetres_reglees": self.reglees, "manches_precedentes": self.manches,
            "dernier_controle_id": self.dernier_controle,
            "regles": {"avance_min": C.AVANCE_MIN, "avance_sortie": C.AVANCE_SORTIE, "mise": C.PART_PAR_TRADE,
                       "positions_max": C.POSITIONS_MAX, "latence_s": C.LATENCE_S},
        }

    def sauver(self):
        tmp = ETAT.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.etat(), ensure_ascii=False, separators=(",", ":")))
        tmp.replace(ETAT)

    def publier(self):
        self.sauver()
        self.dirty = False
        if not PUBLIER:
            return
        tmp = Path(tempfile.mkdtemp(prefix="pub_rapide_"))
        try:
            shutil.copy(ETAT, tmp / ETAT.name)
            cmds = [["git", "init", "-q"], ["git", "checkout", "-q", "-b", BRANCHE],
                    ["git", "config", "user.name", "paper-bot"],
                    ["git", "config", "user.email", "paper-bot@users.noreply.github.com"],
                    ["git", "add", "-A"], ["git", "commit", "-q", "-m", f"état rapide {maintenant()}"],
                    ["git", "push", "-q", "-f", f"https://x-access-token:{TOKEN}@github.com/{DEPOT}.git", BRANCHE]]
            for cmd in cmds:
                subprocess.run(cmd, cwd=tmp, check=True, timeout=60, capture_output=True)
        except Exception as e:
            print("publication échouée :", type(e).__name__, flush=True)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)

    # ---------- boucle ----------
    def etape(self, nom, fn):
        try:
            fn()
        except Exception as e:
            self.erreur("etape-" + nom, f"Étape « {nom} » en erreur (la boucle continue) : {type(e).__name__} : {e}")

    def run(self):
        debut = time.time()
        self.log(f"Démarrage de session : {self.valeur():.2f} $ fictifs, {len(self.positions)} position(s) ouverte(s).")
        if self.statut == "liquidation":
            self.statut = "pause"
        derniers = {}
        taches = [("découverte", C.DECOUVERTE_S, self.decouvrir), ("volatilité", C.VOLATILITE_S, self.volatilites),
                  ("résultats", C.RESOLUTION_S, self.resolutions), ("commandes", C.CONTROLE_S, self.lire_controle)]
        while time.time() - debut < DUREE_MAX_S:
            t0 = time.time()
            for nom, periode, fn in taches:
                if t0 - derniers.get(nom, 0) >= periode:
                    derniers[nom] = t0
                    self.etape(nom, fn)
            self.etape("prix", self.tick)
            if self.statut == "liquidation" and not self.positions:
                self.statut = "pause"
                self.log("Tout est vendu : le bot reste en pause (commande « reprendre » pour rejouer).")
            if t0 - derniers.get("courbe", 0) >= 60:
                derniers["courbe"] = t0
                self.point_courbe()
            depuis = t0 - derniers.get("publication", 0)
            if (self.dirty and depuis >= C.PUBLI_MIN_S) or depuis >= C.PUBLI_MAX_S:
                derniers["publication"] = t0
                self.etape("publication", self.publier)
            time.sleep(max(0.0, C.TICK_S - (time.time() - t0)))
        self.log("Fin de session (la suivante prend le relais).")
        self.point_courbe()
        self.publier()


if __name__ == "__main__":
    Rapide().run()
