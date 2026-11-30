"""Simulateur bourse : historique des cours (bourse/prix.py) et moteur du navigateur (docs/bourse.js)."""
import json
import shutil
import subprocess
from datetime import date, timedelta
from pathlib import Path

import pytest

from bourse import prix
from bourse.catalogue import REFERENCES, TITRES

RACINE = Path(__file__).resolve().parent.parent


def serie(debut: date, fin: date, depart: float, pas: float, week_end=False):
    out, d, v = {}, debut, depart
    while d <= fin:
        if week_end or d.weekday() < 5:
            out[d] = (v, v * 0.9)
            v *= 1 + pas
        d += timedelta(days=1)
    return out


def test_catalogue_coherent():
    syms = [t[0] for t in TITRES]
    assert len(syms) == len(set(syms))
    assert all(r in syms for r in REFERENCES)
    assert all(t[2] in ("ETF", "Action", "Or", "Obligations", "Crypto") for t in TITRES)
    assert all(t[5].split(":")[0] in ("action", "crypto") for t in TITRES)


def test_lecteurs_tiingo_et_bce():
    r = prix.lire_tiingo_action([{"date": "2024-01-02T00:00:00.000Z", "close": 10.0, "adjClose": 9.0},
                                 {"date": "2024-01-03T00:00:00.000Z", "close": None, "adjClose": None}])
    assert r == {"devise": "USD", "serie": {date(2024, 1, 2): (9.0, 10.0)}}
    c = prix.lire_tiingo_crypto([{"ticker": "btcusd", "priceData": [{"date": "2024-01-06T00:00:00+00:00", "close": 44000.5}]}])
    assert c["serie"][date(2024, 1, 6)] == (44000.5, 44000.5)
    bce = "KEY,FREQ,TIME_PERIOD,OBS_VALUE\nEXR.D,D,2024-01-02,1.0956\nEXR.D,D,2024-01-03,NaN\n"
    assert prix.lire_bce(bce) == {date(2024, 1, 2): 1.0956}
    with pytest.raises(RuntimeError):
        prix.lire_tiingo_action([])


def test_grille_hebdo_puis_quotidienne():
    auj = date(2026, 11, 27)
    g = prix.grille(auj)
    assert g[0] == prix.DEBUT_GRILLE and g[-1] == auj
    assert all(b > a for a, b in zip(g, g[1:]))
    bascule = auj - timedelta(days=prix.JOURS_QUOTIDIENS)
    assert all((b - a).days == 7 for a, b in zip(g, g[1:]) if b < bascule)
    assert all(d.weekday() < 5 for d in g if d >= bascule)


def test_construire_conversion_et_reprise():
    auj = date(2026, 11, 27)
    hist = {sym: None for sym, *_ in TITRES}
    hist["IWDA.AS"] = {"devise": "EUR", "serie": serie(date(2010, 1, 4), auj, 20, 0.0003)}
    hist["CSPX.AS"] = {"devise": "USD", "serie": serie(date(1995, 1, 3), auj, 50, 0.0003)}
    hist["SGBS.L"] = {"devise": "GBp", "serie": serie(date(2012, 1, 3), auj, 1500, 0.0001)}
    hist["BTC-EUR"] = {"devise": "EUR", "serie": serie(date(2014, 9, 17), auj, 300, 0.001, week_end=True)}
    change = {"USD": {d: 1.25 for d in serie(date(2003, 12, 1), auj, 1, 0)}, "GBP": {d: 0.8 for d in serie(date(2003, 12, 1), auj, 1, 0)}}
    out = prix.construire(hist, change, auj)
    t = out["titres"]
    assert set(t) == {"IWDA.AS", "CSPX.AS", "SGBS.L", "BTC-EUR"}
    assert out["references"][0] == "IWDA.AS"
    n = len(out["dates"])
    for s in t.values():
        assert s["debut"] + len(s["v"]) == n and all(v > 0 for v in s["v"])
    # USD -> EUR : 1,25 $ pour 1 €, pas de cours avant le premier taux de change (décembre 2003)
    assert date.fromisoformat(out["dates"][t["CSPX.AS"]["debut"]]) >= date(2003, 12, 1)
    assert t["CSPX.AS"]["dernier"] == pytest.approx(hist["CSPX.AS"]["serie"][auj][0] / 1.25, rel=1e-5)
    # pence -> livres -> euros
    assert t["SGBS.L"]["dernier"] == pytest.approx(hist["SGBS.L"]["serie"][auj][0] / 100 / 0.8, rel=1e-5)
    assert len(out["echecs"]) == len(TITRES) - 4
    # un titre qui échoue la fois suivante garde son ancien historique
    hist2 = dict(hist, **{"CSPX.AS": RuntimeError("HTTP 429")})
    out2 = prix.construire(hist2, change, auj, precedent=out)
    assert "CSPX.AS" in out2["titres"] and out2["titres"]["CSPX.AS"]["alerte"]
    assert out2["titres"]["CSPX.AS"]["v"][-1] == pytest.approx(t["CSPX.AS"]["v"][-1])


@pytest.mark.skipif(shutil.which("node") is None, reason="node absent")
def test_moteur_navigateur():
    r = subprocess.run(["node", str(RACINE / "tests" / "moteur_bourse.test.js")], capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stdout + r.stderr
