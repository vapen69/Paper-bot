"""Récupère l'historique des cours (Tiingo, clé gratuite TIINGO_API_KEY), le convertit en euros (taux BCE) et l'écrit dans
bourse_out/prix_bourse.json, lu par le simulateur (docs/bourse.html).

Grille de dates commune à tous les titres :
- une valeur par semaine (vendredi) depuis 2000, pour simuler loin dans le passé ;
- une valeur par jour ouvré sur les 400 derniers jours, pour les courbes récentes.
Usage : python -m bourse.prix [--precedent ancien_prix_bourse.json]"""
from __future__ import annotations

import argparse
import csv
import io
import json
import os
import math
import sys
import time
from bisect import bisect_right
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import requests

from .catalogue import REFERENCES, TITRES

SORTIE = Path("bourse_out")
DEBUT_GRILLE = date(2000, 1, 7)  # un vendredi
JOURS_QUOTIDIENS = 400


TIINGO = "https://api.tiingo.com"
BCE = "https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A"


def _jour(texte: str) -> date:
    return date.fromisoformat(texte[:10])


def tiingo_action(ticker: str, cle: str, session=None) -> dict:
    """Clôtures quotidiennes d'un titre coté aux États-Unis : (ajustée des dividendes, brute), en dollars."""
    s = session or requests
    r = s.get(f"{TIINGO}/tiingo/daily/{ticker}/prices", params={"startDate": "1999-01-01"},
              headers={"Authorization": f"Token {cle}", "Content-Type": "application/json"}, timeout=30)
    if r.status_code != 200:
        raise RuntimeError(f"Tiingo HTTP {r.status_code} {r.text[:100]!r}")
    return lire_tiingo_action(r.json())


def lire_tiingo_action(js) -> dict:
    serie = {}
    for x in js if isinstance(js, list) else []:
        a, c = x.get("adjClose"), x.get("close")
        if a and c and a > 0 and c > 0:
            serie[_jour(x["date"])] = (float(a), float(c))
    if not serie:
        raise RuntimeError("aucun cours")
    return {"devise": "USD", "serie": serie}


def tiingo_crypto(paire: str, cle: str, session=None) -> dict:
    s = session or requests
    r = s.get(f"{TIINGO}/tiingo/crypto/prices", params={"tickers": paire, "startDate": "2014-01-01", "resampleFreq": "1day"},
              headers={"Authorization": f"Token {cle}", "Content-Type": "application/json"}, timeout=60)
    if r.status_code != 200:
        raise RuntimeError(f"Tiingo crypto HTTP {r.status_code} {r.text[:100]!r}")
    return lire_tiingo_crypto(r.json())


def lire_tiingo_crypto(js) -> dict:
    serie = {}
    for bloc in js if isinstance(js, list) else []:
        for x in bloc.get("priceData") or []:
            c = x.get("close")
            if c and c > 0:
                serie[_jour(x["date"])] = (float(c), float(c))
    if not serie:
        raise RuntimeError("aucun cours")
    return {"devise": "USD", "serie": serie}


def change_bce(session=None) -> dict:
    """Taux de référence officiel de la BCE : dollars pour 1 euro, depuis 1999 (sans clé)."""
    s = session or requests
    r = s.get(BCE, params={"format": "csvdata", "startPeriod": "1999-01-01"}, timeout=60)
    if r.status_code != 200:
        raise RuntimeError(f"BCE HTTP {r.status_code}")
    return lire_bce(r.text)


def lire_bce(texte: str) -> dict:
    lignes = list(csv.DictReader(io.StringIO(texte)))
    out = {}
    for l in lignes:
        try:
            v = float(l.get("OBS_VALUE") or "")
            if v > 0:
                out[date.fromisoformat(l["TIME_PERIOD"])] = v
        except (ValueError, KeyError):
            continue
    if not out:
        raise RuntimeError("BCE : aucun taux")
    return out


def change_tiingo(cle: str, session=None) -> dict:
    s = session or requests
    r = s.get(f"{TIINGO}/tiingo/fx/eurusd/prices", params={"startDate": "1999-01-01", "resampleFreq": "1day"},
              headers={"Authorization": f"Token {cle}"}, timeout=60)
    if r.status_code != 200:
        raise RuntimeError(f"Tiingo fx HTTP {r.status_code}")
    return {_jour(x["date"]): float(x["close"]) for x in r.json() if x.get("close")}


def grille(aujourd_hui: date) -> list[date]:
    bascule = aujourd_hui - timedelta(days=JOURS_QUOTIDIENS)
    dates, d = [], DEBUT_GRILLE
    while d < bascule:
        dates.append(d)
        d += timedelta(days=7)
    d = bascule
    while d <= aujourd_hui:
        if d.weekday() < 5 or d == aujourd_hui:
            dates.append(d)
        d += timedelta(days=1)
    return dates


class Courbe:
    """Valeur au plus tard à une date (dernier cours connu), None avant la cotation."""

    def __init__(self, serie: dict):
        self.jours = sorted(serie)
        self.vals = [serie[j] for j in self.jours]

    def a(self, d: date, ecart_max: int | None = None):
        i = bisect_right(self.jours, d) - 1
        if i < 0:
            return None
        if ecart_max is not None and (d - self.jours[i]).days > ecart_max:
            return None
        return self.vals[i]


def arrondi(x: float, chiffres: int = 6) -> float:
    if not x or not math.isfinite(x):
        return 0.0
    return round(x, max(0, chiffres - 1 - int(math.floor(math.log10(abs(x))))))


def en_euros(brute: dict, devise: str, change: dict[str, Courbe]) -> dict:
    """{date: (ajusté €, brut €)} ; le change est « combien d'unités de devise pour 1 € »."""
    facteur = 1.0
    if devise in ("GBp", "GBX"):
        devise, facteur = "GBP", 0.01
    if devise == "EUR":
        return {d: (a * facteur, c * facteur) for d, (a, c) in brute.items()}
    fx = change.get(devise)
    if fx is None:
        raise RuntimeError(f"pas de change pour {devise}")
    out = {}
    for d, (a, c) in brute.items():
        taux = fx.a(d, ecart_max=10)
        if taux:
            out[d] = (a * facteur / taux, c * facteur / taux)
    if not out:
        raise RuntimeError(f"aucun cours convertible depuis {devise}")
    return out


def construire(historiques: dict, change_brut: dict, aujourd_hui: date, precedent: dict | None = None) -> dict:
    """historiques : {symbole: {"devise", "serie"}} ; change_brut : {devise: {date: taux}}."""
    change = {k: Courbe(v) for k, v in change_brut.items() if v}
    en_eur, echecs = {}, {}
    for sym, h in historiques.items():
        if isinstance(h, Exception) or h is None:
            echecs[sym] = str(h)
            continue
        try:
            en_eur[sym] = en_euros(h["serie"], h["devise"], change)
        except Exception as e:
            echecs[sym] = str(e)
    derniere = max((max(s) for s in en_eur.values()), default=aujourd_hui)
    dates = grille(min(aujourd_hui, derniere) if en_eur else aujourd_hui)
    titres = {}
    for sym, nom, typ, sigle, note, _source in TITRES:
        s = en_eur.get(sym)
        if not s:
            ancien = (precedent or {}).get("titres", {}).get(sym)
            if ancien and precedent.get("dates") and ancien.get("debut") is not None:
                # on garde l'ancien historique, recalé sur la nouvelle grille
                vieilles = [date.fromisoformat(x) for x in precedent["dates"]]
                serie = {vieilles[ancien["debut"] + i]: (v, v) for i, v in enumerate(ancien["v"]) if v}
                s = serie
                titres_note = "cours non mis à jour : " + echecs.get(sym, "?")
            else:
                continue
        else:
            titres_note = ""
        c = Courbe(s)
        vals = []
        for d in dates:
            v = c.a(d, ecart_max=None)
            vals.append(arrondi(v[0]) if v else None)
        debut = next((i for i, v in enumerate(vals) if v), None)
        if debut is None:
            continue
        jours = c.jours
        dernier, veille = c.vals[-1], (c.vals[-2] if len(c.vals) > 1 else c.vals[-1])
        titres[sym] = {
            "nom": nom, "type": typ, "sigle": sigle, "note": note,
            "debut": debut, "v": vals[debut:],
            "premier_jour": jours[0].isoformat(),
            "dernier": arrondi(dernier[0]), "veille": arrondi(veille[0]), "date": jours[-1].isoformat(),
            "cours": arrondi(dernier[1]),
            "alerte": titres_note,
        }
    return {
        "maj": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "source": "Tiingo (clôtures ajustées, dividendes réinvestis), converties en euros au taux de la BCE",
        "dates": [d.isoformat() for d in dates],
        "titres": titres,
        "references": [r for r in REFERENCES if r in titres],
        "echecs": echecs,
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--precedent", type=Path)
    a = ap.parse_args(argv)
    cle = os.environ.get("TIINGO_API_KEY", "").strip()
    if not cle:
        print("Clé manquante : ajoute le secret TIINGO_API_KEY (compte gratuit sur tiingo.com).")
        return 1
    precedent = None
    if a.precedent and a.precedent.exists():
        try:
            precedent = json.loads(a.precedent.read_text(encoding="utf-8"))
        except Exception:
            precedent = None
    session = requests.Session()
    historiques = {}
    for sym, _nom, _typ, _sig, _note, source in TITRES:
        genre, ticker = source.split(":", 1)
        try:
            historiques[sym] = (tiingo_crypto if genre == "crypto" else tiingo_action)(ticker, cle, session)
            print(f"{sym:9s} {ticker:7s} {len(historiques[sym]['serie'])} jours", flush=True)
        except Exception as e:
            historiques[sym] = e
            print(f"{sym:9s} {ticker:7s} ÉCHEC {str(e)[:160]}", flush=True)
        time.sleep(0.3)
    change = {}
    try:
        change["USD"] = change_bce(session)
        print(f"change BCE : {len(change['USD'])} jours")
    except Exception as e:
        print(f"change BCE ÉCHEC {e}, essai Tiingo")
        try:
            change["USD"] = change_tiingo(cle, session)
        except Exception as e2:
            print(f"change Tiingo ÉCHEC {e2}")
    out = construire(historiques, change, datetime.now(timezone.utc).date(), precedent)
    SORTIE.mkdir(exist_ok=True)
    (SORTIE / "prix_bourse.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    ok = len(out["titres"])
    print(f"{ok} titres publiés, {len(out['dates'])} dates, échecs : {out['echecs']}")
    return 0 if ok >= len(TITRES) // 2 else 1


if __name__ == "__main__":
    sys.exit(main())
