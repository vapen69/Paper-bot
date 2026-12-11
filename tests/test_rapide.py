"""Bot Polymarket rapide : modèle de probabilité, frais officiels, exécutions sur carnet, règlement."""
import json
import time

import pytest

from rapide import config as C
from rapide import modele as M
from rapide import runner as R


def test_fenetres_et_slug():
    assert M.debut_fenetre(1796996161, 300) == 1796996100
    assert M.slug("btc", "5m", 1796996100) == "btc-updown-5m-1796996100"


def test_proba_symetrique_et_monotone():
    s = 0.0001
    assert M.proba_hausse(100, 100, 200, s) == pytest.approx(0.5, abs=1e-9)
    hausse = M.proba_hausse(100, 100.1, 200, s)
    assert hausse > 0.5
    assert M.proba_hausse(100, 100 * 100 / 100.1, 200, s) == pytest.approx(1 - hausse, abs=1e-9)
    # même écart, moins de temps restant : plus de certitude
    assert M.proba_hausse(100, 100.1, 30, s) > M.proba_hausse(100, 100.1, 280, s)
    # jamais au-delà des bornes de sécurité
    assert M.proba_hausse(100, 110, 5, s) == C.SECURITE_PROBA[1]
    assert M.proba_hausse(None, 100, 5, s) is None


def test_frais_officiels():
    # parts x taux x p x (1 - p) : 100 parts à 50 c avec un taux de 0,05 = 1,25 $
    assert 100 * M.frais_par_part(0.5, 0.05) == pytest.approx(1.25)
    assert M.frais_par_part(0.3, 0.01) == pytest.approx(M.frais_par_part(0.7, 0.01))
    assert M.frais_par_part(0.5, 0.0) == 0
    assert M.frais_par_part(0.5, None) == pytest.approx(C.FRAIS_TAUX_SI_INCONNU * 0.25)


def test_choix_achat_tient_compte_des_frais():
    carnets = [{"asks": [(0.60, 100)], "bids": [(0.59, 100)]}, {"asks": [(0.42, 100)], "bids": [(0.40, 100)]}]
    cote, avance = M.choisir_achat(0.70, carnets, 0.01)
    assert cote == 0 and avance == pytest.approx(0.70 - 0.60 - 0.01 * 0.6 * 0.4)
    # avance avant frais de 6 c, mais frais à 7 % : 0,07 x 0,6 x 0,4 = 1,7 c -> sous le seuil de 5 c
    assert M.choisir_achat(0.66, carnets, 0.07)[0] is None
    # prix extrêmes refusés
    assert M.choisir_achat(0.99, [{"asks": [(0.96, 100)], "bids": []}, None], 0.0)[0] is None


def test_execution_sur_carnet_reel():
    asks = [(0.50, 4), (0.51, 10), (0.60, 100)]
    ex = M.acheter(asks, 5.0, 0.51, 0.01)
    assert ex["parts"] == pytest.approx(4 + (5 - 4 * (0.5 + 0.0025)) / (0.51 + 0.01 * 0.51 * 0.49))
    assert ex["cout"] + ex["frais"] == pytest.approx(5.0)
    assert M.acheter(asks, 1.0, 0.51, 0.01) is None          # moins de 5 parts : refusé
    v = M.vendre([(0.55, 3), (0.50, 100)], 10, 0.05)
    assert v["parts"] == 10 and v["brut"] == pytest.approx(3 * 0.55 + 7 * 0.5)
    assert M.doit_revendre(0.50, 0.55, 0.01) and not M.doit_revendre(0.54, 0.55, 0.01)


def test_reference_et_volatilite():
    rel = [(t, 100 + (t % 3)) for t in range(0, 120, 2)]
    assert M.moyenne_entre(rel, 60, 120) == pytest.approx(sum(p for t, p in rel if 60 <= t <= 120) / 30)
    assert M.moyenne_entre(rel, 200, 260) is None
    assert M.reference_bougie([(1000, 1, 2, 0.5, 1.5)], 1060) == pytest.approx(1.25)
    assert M.volatilite([100] * 30) == C.VOL_PLANCHER
    assert M.issue_finale([1.0, 0.0]) == [1.0, 0.0] and M.issue_finale([0.9, 0.1]) is None


def test_parse_marche_gamma():
    brut = {"id": "42", "outcomes": '["Up", "Down"]', "clobTokenIds": '["1", "2"]',
            "feesEnabled": True, "feeSchedule": {"rate": 0.05, "exponent": 1},
            "eventStartTime": "2026-12-11T13:35:00Z", "endDate": "2026-12-11T13:40:00Z", "orderMinSize": 5}
    m = R.parse_marche_rapide(brut, "btc", "5m", 1796996100)
    assert m["frais_taux"] == 0.05 and m["jetons"] == ["1", "2"] and m["fin"] - m["debut"] == 300
    assert R.parse_marche_rapide({**brut, "outcomes": '["Yes", "No"]'}, "btc", "5m", 0) is None


def bot_vide(tmp_path, monkeypatch):
    monkeypatch.setattr(R, "DATA", tmp_path)
    monkeypatch.setattr(R, "ETAT", tmp_path / "state_rapide.json")
    monkeypatch.setattr(R, "PUBLIER", False)
    monkeypatch.setattr(C, "LATENCE_S", 0)
    return R.Rapide()


def test_achat_puis_reglement(tmp_path, monkeypatch):
    b = bot_vide(tmp_path, monkeypatch)
    now = time.time()
    m = R.parse_marche_rapide({"id": "7", "outcomes": '["Up","Down"]', "clobTokenIds": '["u","d"]',
                               "feesEnabled": True, "feeSchedule": {"rate": 0.01}}, "eth", "5m", int(now) - 100)
    m["fin"] = int(now) + 200
    m["carnets"] = [{"asks": [(0.50, 500)], "bids": [(0.49, 500)]}, {"asks": [(0.51, 500)], "bids": [(0.50, 500)]}]
    b.marches[m["slug"]] = m
    monkeypatch.setattr(b, "lire_carnets", lambda j: {"u": m["carnets"][0], "d": m["carnets"][1]})
    b.acheter(m, 0, 0.62, 0.11)
    assert len(b.positions) == 1 and b.stats["achats"] == 1 and len(b.h_positions) == 1
    pos = next(iter(b.positions.values()))
    assert pos["cout"] + pos["frais"] == pytest.approx(4.0)       # 4 % de 100 $
    assert b.valeur() < 100                                        # les frais sont payés
    b.regler(m, [1.0, 0.0])
    assert not b.positions and b.stats["gagnes"] == 1
    assert b.cash == pytest.approx(100 - 4 + pos["parts"])
    assert b.trades[-1]["type"] == "gagne" and b.reglees[-1]["issue"] == "Up"
    e = b.etat()
    json.dumps(e)
    assert e["etiquette"].startswith("Pour le plaisir") and e["stats"]["pnl_hors_frais"] > e["stats"]["pnl_realise"]


def test_reinitialisation_et_version(tmp_path, monkeypatch):
    b = bot_vide(tmp_path, monkeypatch)
    b.cash = 50.0
    b.sauver()
    monkeypatch.setattr(C, "VERSION", C.VERSION + 1)
    b2 = R.Rapide()
    assert b2.cash == C.CAPITAL_DEPART and b2.manches and b2.manches[-1]["valeur"] == 50.0


def test_revente_sur_carnet_relu(tmp_path, monkeypatch):
    b = bot_vide(tmp_path, monkeypatch)
    now = time.time()
    m = R.parse_marche_rapide({"id": "8", "outcomes": '["Up","Down"]', "clobTokenIds": '["u","d"]',
                               "feesEnabled": True, "feeSchedule": {"rate": 0.01}}, "sol", "5m", int(now) - 100)
    m["fin"] = int(now) + 200
    m["carnets"] = [{"asks": [(0.40, 500)], "bids": [(0.39, 500)]}, {"asks": [(0.62, 500)], "bids": [(0.60, 500)]}]
    b.marches[m["slug"]] = m
    livre = {"u": m["carnets"][0], "d": m["carnets"][1]}
    monkeypatch.setattr(b, "lire_carnets", lambda j: livre)
    b.acheter(m, 0, 0.50, 0.09)
    pid, pos = next(iter(b.positions.items()))
    # le marché monte à 70 c alors que le bot estime 55 % : il revend, sur le carnet relu (69 c après latence)
    m["carnets"][0] = {"asks": [(0.71, 500)], "bids": [(0.70, 500)]}
    livre["u"] = {"asks": [(0.70, 500)], "bids": [(0.69, 500)]}
    b.revendre(pid, pos, m, 0.55)
    assert not b.positions and b.stats["reventes"] == 1
    assert b.trades[-1]["prix"] == pytest.approx(0.69) and b.trades[-1]["pnl"] > 0
    # un carnet relu qui s'effondre de plus d'un centime : pas d'exécution
    b.acheter(m, 0, 0.80, 0.09)
    pid, pos = next(iter(b.positions.items()))
    livre["u"] = {"asks": [(0.50, 500)], "bids": [(0.40, 500)]}
    b.revendre(pid, pos, m, 0.55)
    assert pid in b.positions
