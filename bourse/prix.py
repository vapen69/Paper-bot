"""Récupère l'historique des cours (Yahoo Finance), le convertit en euros et l'écrit dans
bourse_out/prix_bourse.json, lu par le simulateur (docs/bourse.html).

Grille de dates commune à tous les titres :
- une valeur par semaine (vendredi) depuis 2000, pour simuler loin dans le passé ;
- une valeur par jour ouvré sur les 400 derniers jours, pour les courbes récentes.
Usage : python -m bourse.prix [--precedent ancien_prix_bourse.json]"""
from __future__ import annotations

import argparse
import json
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
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"}


HOTES = ["query2.finance.yahoo.com", "query1.finance.yahoo.com"]
DIAG: list[str] = []


def yahoo(symbole: str, session: requests.Session | None = None) -> dict:
    """Historique quotidien : {date: (cours ajusté, cours brut)}, devise.
    Échoue vite (une tentative par hôte, 15 s max) : un titre raté garde son ancien historique."""
    s = session or requests
    params = {"period1": 0, "period2": int(time.time()) + 86400, "interval": "1d", "events": "div,splits", "includeAdjustedClose": "true"}
    erreurs = []
    for hote in HOTES:
        try:
            r = s.get(f"https://{hote}/v8/finance/chart/{symbole}", params=params, headers=UA, timeout=15)
            if r.status_code == 200:
                return lire_yahoo(r.json())
            erreurs.append(f"{hote} HTTP {r.status_code} {r.text[:80]!r}")
        except Exception as e:  # réseau, JSON
            erreurs.append(f"{hote} {str(e)[:100]}")
        time.sleep(1)
    if len(DIAG) < 6:
        DIAG.extend(erreurs)
    try:
        return stooq(symbole, s)
    except Exception as e:
        erreurs.append(f"stooq {str(e)[:80]}")
    raise RuntimeError(" | ".join(erreurs))


def symbole_stooq(symbole: str) -> tuple[str, str] | None:
    """Source de secours pour les titres américains et le change (cours non ajustés des dividendes)."""
    if symbole.endswith("=X"):
        return symbole[:-2].lower(), symbole[3:6]
    if "." not in symbole and "-EUR" not in symbole:
        return symbole.lower() + ".us", "USD"
    return None


def stooq(symbole: str, session=None) -> dict:
    m = symbole_stooq(symbole)
    if not m:
        raise RuntimeError("pas de secours")
    s = session or requests
    r = s.get("https://stooq.com/q/d/l/", params={"s": m[0], "i": "d"}, headers=UA, timeout=15)
    if r.status_code != 200 or not r.text.startswith("Date"):
        raise RuntimeError(f"HTTP {r.status_code} {r.text[:120]!r}")
    serie = {}
    for ligne in r.text.splitlines()[1:]:
        c = ligne.split(",")
        try:
            v = float(c[4])
            if v > 0:
                serie[date.fromisoformat(c[0])] = (v, v)
        except (ValueError, IndexError):
            continue
    if not serie:
        raise RuntimeError("aucun cours")
    return {"devise": m[1], "serie": serie}


def lire_yahoo(js: dict) -> dict:
    res = (js.get("chart") or {}).get("result") or []
    if not res:
        raise RuntimeError("réponse vide")
    r = res[0]
    meta = r.get("meta") or {}
    ts = r.get("timestamp") or []
    q = ((r.get("indicators") or {}).get("quote") or [{}])[0]
    adj = ((r.get("indicators") or {}).get("adjclose") or [{}])[0].get("adjclose") or q.get("close") or []
    brut = q.get("close") or adj
    decalage = int(meta.get("gmtoffset") or 0)
    serie = {}
    for t, a, c in zip(ts, adj, brut):
        if a is None or c is None or not (a > 0) or not (c > 0):
            continue
        d = datetime.fromtimestamp(t + decalage, tz=timezone.utc).date()
        serie[d] = (float(a), float(c))
    if not serie:
        raise RuntimeError("aucun cours")
    return {"devise": meta.get("currency") or "EUR", "serie": serie}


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
    for sym, nom, typ, sigle, note in TITRES:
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
        "source": "Yahoo Finance, cours de clôture ajustés (dividendes réinvestis), convertis en euros",
        "dates": [d.isoformat() for d in dates],
        "titres": titres,
        "references": [r for r in REFERENCES if r in titres],
        "echecs": echecs,
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--precedent", type=Path)
    a = ap.parse_args(argv)
    precedent = None
    if a.precedent and a.precedent.exists():
        try:
            precedent = json.loads(a.precedent.read_text(encoding="utf-8"))
        except Exception:
            precedent = None
    session = requests.Session()
    historiques = {}
    for sym, *_ in TITRES:
        try:
            historiques[sym] = yahoo(sym, session)
            print(f"{sym:10s} {historiques[sym]['devise']:4s} {len(historiques[sym]['serie'])} jours", flush=True)
        except Exception as e:
            historiques[sym] = e
            print(f"{sym:10s} ÉCHEC {e}", flush=True)
        time.sleep(0.4)
    devises = {h["devise"] for h in historiques.values() if isinstance(h, dict)}
    devises = {"GBP" if d in ("GBp", "GBX") else d for d in devises} - {"EUR"}
    change = {}
    for dev in sorted(devises):
        try:
            fx = yahoo(f"EUR{dev}=X", session)
            change[dev] = {d: c for d, (a, c) in fx["serie"].items()}
        except Exception as e:
            print(f"change EUR{dev} ÉCHEC {e}", flush=True)
    out = construire(historiques, change, datetime.now(timezone.utc).date(), precedent)
    SORTIE.mkdir(exist_ok=True)
    (SORTIE / "prix_bourse.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    ok = len(out["titres"])
    print(f"{ok} titres publiés, {len(out['dates'])} dates, échecs : {out['echecs']}")
    if DIAG:
        print("diagnostic :", *DIAG, sep="\n  ")
    return 0 if ok >= len(TITRES) // 2 else 1


if __name__ == "__main__":
    sys.exit(main())
