import json
e = json.load(open("rapide_out/state_rapide.json"))
print("valeur", e["valeur"], "hasard", e["hasard"]["valeur"], "stats", e["stats"])
for m in e["marches"]: print("M", json.dumps({k: m[k] for k in ("slug","ref","spot","sigma","p_up","up","down","avance","frais_taux")}))
for t in e["trades"]: print("T", json.dumps(t))
for j in e["journal"]: print("J", j)
print("taille", len(json.dumps(e)))
