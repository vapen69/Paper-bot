/* Moteur du simulateur bourse : rejoue un portefeuille fictif sur l'historique des cours.
   Fonctions pures (aucun accès réseau ni stockage), utilisées par docs/bourse.js et par les tests (node).

   Données de cours P (branche data-bourse, prix_bourse.json) :
     P.dates = ["2000-01-07", ...]   grille commune (hebdomadaire puis quotidienne)
     P.titres[sym] = {debut, v: [...], dernier, veille, date, nom, type, sigle}   cours en euros, dividendes réinvestis
   Portefeuille pf :
     {nom, frais: 1, ops: [{type: "depot"|"retrait"|"achat"|"vente", date, montant, sym, tout}],
      plans: [{id, sym, montant, jour, debut, fin, pause}]}
   Règles (comme Trade Republic) : 1 € par ordre manuel, plans d'épargne gratuits,
   un ordre s'exécute au premier cours connu à sa date ou après. */
(function (racine) {
"use strict";

const jourIso = d => d.toISOString().slice(0, 10);

/* premier indice de la grille dont la date est >= iso (le dernier si iso est après la fin) */
function indice(P, iso) {
  const ds = P.dates; let lo = 0, hi = ds.length - 1;
  if (iso > ds[hi]) return hi;
  while (lo < hi) { const m = (lo + hi) >> 1; if (ds[m] < iso) lo = m + 1; else hi = m; }
  return lo;
}
function prixA(P, sym, i) {
  const t = P.titres[sym]; if (!t) return null;
  const k = i - t.debut; if (k < 0) return null;
  const v = t.v[Math.min(k, t.v.length - 1)];
  return v > 0 ? v : null;
}
/* date du premier cours d'un titre */
const debutTitre = (P, sym) => P.titres[sym] ? P.dates[P.titres[sym].debut] : null;

/* chaque mois, du début du plan jusqu'à aujourd'hui (ou sa fin) */
function echeancesPlan(pl, aujourdHui) {
  const out = [], fin = [pl.fin, aujourdHui].filter(Boolean).sort()[0];
  if (!pl.debut || !(pl.montant > 0)) return out;
  let [a, m] = pl.debut.split("-").map(Number); m -= 1;
  const jour = Math.min(28, Math.max(1, pl.jour || 1));
  for (let k = 0; k < 1200; k++) {
    const d = jourIso(new Date(Date.UTC(a, m + k, jour)));
    if (d > fin) break;
    if (d >= pl.debut) out.push(d);
  }
  return out;
}

/* rendement annuel avec versements (taux interne de rentabilité) */
function tri(flux, valeurFinale, dateFin) {
  if (!flux.length) return null;
  const t0 = Date.parse(flux[0].date), ans = d => (Date.parse(d) - t0) / 31557600000;
  const duree = ans(dateFin);
  if (duree < 0.25) return null;
  const f = r => flux.reduce((s, x) => s - x.montant / Math.pow(1 + r, ans(x.date)), 0) + valeurFinale / Math.pow(1 + r, duree);
  let lo = -0.99, hi = 10;
  if (f(lo) * f(hi) > 0) return null;
  for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

function simule(pf, P, aujourdHui) {
  aujourdHui = aujourdHui || jourIso(new Date());
  const frais = Number.isFinite(pf.frais) ? pf.frais : 1;
  const evts = [];
  (pf.ops || []).forEach((o, k) => { if (o.date <= aujourdHui) evts.push({...o, k, src: "op"}); });
  (pf.plans || []).forEach(pl => echeancesPlan(pl, aujourdHui).forEach(d => evts.push({type: "plan", sym: pl.sym, montant: pl.montant, date: d, plan: pl.id, src: "plan"})));
  const ordre = {depot: 0, plan: 1, vente: 2, achat: 3, retrait: 4};
  evts.forEach(e => { e.i = indice(P, e.date); });
  evts.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (ordre[a.type] - ordre[b.type]) || ((a.k ?? 0) - (b.k ?? 0)));

  const ref = (P.references || []).find(r => evts.length && debutTitre(P, r) && debutTitre(P, r) <= evts[0].date) || (P.references || [])[0];
  const pos = {}, journal = [], refus = [], flux = [], serie = [];
  let especes = 0, verse = 0, fraisTot = 0, refParts = 0;
  const posDe = s => pos[s] || (pos[s] = {parts: 0, cout: 0, achats: 0});
  const refAchat = (m, i) => { const px = prixA(P, ref, i); if (px) refParts += m / px; };

  const fin = P.dates.length - 1;
  let iSerie = evts.length ? evts[0].i : fin, e = 0;
  const valeurA = i => especes + Object.entries(pos).reduce((s, [sym, p]) => s + (p.parts ? p.parts * (prixA(P, sym, i) || 0) : 0), 0);
  for (let i = iSerie; i <= fin && evts.length; i++) {
    while (e < evts.length && evts[e].i === i) {
      const ev = evts[e++], px = ev.sym ? prixA(P, ev.sym, i) : null;
      const rate = motif => refus.push({...ev, motif});
      if (ev.type === "depot") { especes += ev.montant; verse += ev.montant; flux.push({date: ev.date, montant: ev.montant}); refAchat(ev.montant, i); journal.push({...ev, jour: P.dates[i]}); }
      else if (ev.type === "retrait") {
        if (ev.montant > especes + 1e-9) { rate("espèces insuffisantes"); continue; }
        especes -= ev.montant; verse -= ev.montant; flux.push({date: ev.date, montant: -ev.montant});
        const rpx = prixA(P, ref, i); if (rpx) refParts = Math.max(0, refParts - ev.montant / rpx);
        journal.push({...ev, jour: P.dates[i]});
      }
      else if (ev.type === "plan" || ev.type === "achat") {
        if (!px) { rate("pas encore coté à cette date"); continue; }
        const f = ev.type === "plan" ? 0 : frais;
        if (ev.type === "achat" && ev.montant + f > especes + 1e-9) { rate("espèces insuffisantes"); continue; }
        if (ev.type === "plan") { verse += ev.montant; flux.push({date: ev.date, montant: ev.montant}); refAchat(ev.montant, i); }
        else { especes -= ev.montant + f; fraisTot += f; }
        const p = posDe(ev.sym), parts = ev.montant / px;
        p.parts += parts; p.cout += ev.montant; p.achats += ev.montant;
        journal.push({...ev, jour: P.dates[i], prix: px, parts, frais: f});
      }
      else if (ev.type === "vente") {
        const p = pos[ev.sym];
        if (!px || !p || p.parts <= 1e-12) { rate("rien à vendre"); continue; }
        const val = p.parts * px, montant = ev.tout ? val : Math.min(ev.montant, val);
        if (montant <= frais) { rate("montant trop petit"); continue; }
        const part = montant / val, parts = p.parts * part;
        p.cout -= p.cout * part; p.parts -= parts; if (p.parts < 1e-12) { p.parts = 0; p.cout = 0; }
        especes += montant - frais; fraisTot += frais;
        journal.push({...ev, montant, jour: P.dates[i], prix: px, parts, frais});
      }
    }
    serie.push({i, t: P.dates[i], v: valeurA(i), verse, ref: refParts * (prixA(P, ref, i) || 0)});
  }
  const valeur = serie.length ? serie[serie.length - 1].v : 0;
  const positions = Object.entries(pos).filter(([, p]) => p.parts > 1e-12).map(([sym, p]) => {
    const t = P.titres[sym] || {}, px = t.dernier || prixA(P, sym, fin) || 0, val = p.parts * px;
    return {sym, parts: p.parts, cout: p.cout, valeur: val, gain: val - p.cout, jour: p.parts * ((t.dernier || 0) - (t.veille || t.dernier || 0)), pru: p.cout / p.parts};
  }).sort((a, b) => b.valeur - a.valeur);
  const refValeur = serie.length ? serie[serie.length - 1].ref : 0;
  const dateFin = P.dates[fin] > aujourdHui ? aujourdHui : P.dates[fin];
  return {serie, positions, especes, verse, valeur, gain: valeur - verse, frais: fraisTot, journal, refus, ref,
    refValeur, jour: positions.reduce((s, p) => s + p.jour, 0),
    tri: tri(flux, valeur, dateFin), triRef: tri(flux, refValeur, dateFin),
    debut: evts.length ? evts[0].date : null};
}

/* gain sur une fenêtre de la courbe, hors argent versé ou retiré pendant la fenêtre */
function gainPeriode(serie, depuisIso) {
  if (serie.length < 1) return {gain: 0, pct: 0, pts: serie};
  let k = serie.findIndex(p => p.t >= depuisIso); if (k < 0) k = serie.length - 1;
  const pts = serie.slice(Math.max(0, k - (k > 0 && serie[k].t > depuisIso ? 1 : 0)));
  const a = pts[0], b = pts[pts.length - 1];
  const debutAbs = !depuisIso || depuisIso <= serie[0].t;
  const base = debutAbs ? b.verse : a.v + Math.max(0, b.verse - a.verse);
  const gain = debutAbs ? b.v - b.verse : (b.v - a.v) - (b.verse - a.verse);
  return {gain, pct: base > 0 ? gain / base * 100 : 0, pts};
}

const moteur = {indice, prixA, debutTitre, echeancesPlan, tri, simule, gainPeriode, jourIso};
if (typeof module === "object" && module.exports) module.exports = moteur; else racine.BourseMoteur = moteur;
})(typeof window !== "undefined" ? window : globalThis);
