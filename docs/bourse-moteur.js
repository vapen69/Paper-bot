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


/* ---------- prévision ----------
   Hypothèses prudentes : le rendement moyen de chaque titre vient de son historique, mais ramené vers
   une valeur de long terme par type (un titre qui a fait +60 %/an ne le refera pas forcément) ;
   la volatilité, elle, vient de l'historique réel du mélange (corrélations comprises).
   Puis 1 000 trajectoires mensuelles tirées au hasard (graine fixe : même résultat à chaque affichage). */
const LONG_TERME = {ETF: 0.07, Action: 0.08, Or: 0.04, Obligations: 0.03, Crypto: 0.10};
const ECART_MAX = 0.02;

function mensuels(P, sym) {
  const t = P.titres[sym]; if (!t) return [];
  const out = []; let dernier = "";
  for (let k = 0; k < t.v.length; k++) {
    const d = P.dates[t.debut + k], mois = d.slice(0, 7);
    if (mois !== dernier) { out.push({mois, v: t.v[k]}); dernier = mois; }
  }
  return out;
}
function rendementTitre(P, sym) {
  const t = P.titres[sym], m = mensuels(P, sym);
  const prior = LONG_TERME[t?.type] ?? 0.06;
  if (m.length < 25) return prior;
  const ans = (m.length - 1) / 12, cagr = Math.pow(m[m.length - 1].v / m[0].v, 1 / ans) - 1;
  const poidsHist = Math.min(1, ans / 20);          // plus l'historique est long, plus on lui fait confiance
  const brut = poidsHist * cagr + (1 - poidsHist) * prior;
  return Math.max(prior - ECART_MAX, Math.min(prior + ECART_MAX, brut));
}
/* poids : {sym: part} (somme 1) -> {mu, sigma} annuels */
function statsMelange(P, poids) {
  const syms = Object.keys(poids).filter(s => poids[s] > 0 && P.titres[s]);
  if (!syms.length) return {mu: 0, sigma: 0};
  const mu = syms.reduce((a, s) => a + poids[s] * rendementTitre(P, s), 0);
  const series = syms.map(s => { const m = mensuels(P, s), o = {}; for (let k = 1; k < m.length; k++) o[m[k].mois] = m[k].v / m[k - 1].v - 1; return o; });
  const mois = Object.keys(series[0]).filter(mo => series.every(o => o[mo] !== undefined)).slice(-240);
  let sigma;
  if (mois.length >= 36) {
    const r = mois.map(mo => syms.reduce((a, s, i) => a + poids[s] * series[i][mo], 0));
    const moy = r.reduce((a, x) => a + x, 0) / r.length;
    sigma = Math.sqrt(r.reduce((a, x) => a + (x - moy) ** 2, 0) / (r.length - 1) * 12);
  } else {
    // historique commun trop court : volatilités individuelles, corrélation supposée de 0,7
    const vols = syms.map((s, i) => { const v = Object.values(series[i]); const m = v.reduce((a, x) => a + x, 0) / v.length;
      return Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, v.length - 1) * 12); });
    let var2 = 0; syms.forEach((a, i) => syms.forEach((b, j) => { var2 += poids[a] * poids[b] * vols[i] * vols[j] * (i === j ? 1 : 0.7); }));
    sigma = Math.sqrt(var2);
  }
  return {mu, sigma};
}
function graine(n) { return () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const quantile = (tri, q) => { const i = (tri.length - 1) * q, a = Math.floor(i), b = Math.ceil(i); return tri[a] + (tri[b] - tri[a]) * (i - a); };
/* existant : {valeur, mu, sigma} ; versements : {mensuel, mu, sigma} ; especes restent à 0 %.
   Renvoie un point par an : {an, bas (10 %), median, haut (90 %), verse (argent ajouté depuis aujourd'hui)} */
function prevision(o) {
  const ans = o.ans || 30, n = o.chemins || 1000, alea = graine(o.graine || 7);
  const pas = st => ({m: Math.log(1 + st.mu) / 12, s: st.sigma / Math.sqrt(12)});
  const a = pas(o.existant), b = pas(o.versements);
  const par = Array.from({length: ans + 1}, () => []);
  for (let c = 0; c < n; c++) {
    let x = o.existant.valeur, y = 0;
    par[0].push(x + o.especes);
    for (let mo = 1; mo <= ans * 12; mo++) {
      const u = Math.max(1e-12, alea()), v = alea(), z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      x *= Math.exp(a.m + a.s * z); y = (y + o.versements.mensuel) * Math.exp(b.m + b.s * z);
      if (mo % 12 === 0) par[mo / 12].push(x + y + o.especes);
    }
  }
  return par.map((vals, an) => { vals.sort((p, q) => p - q);
    return {an, bas: quantile(vals, 0.1), median: quantile(vals, 0.5), haut: quantile(vals, 0.9), verse: o.versements.mensuel * 12 * an}; });
}

const moteur = {rendementTitre, statsMelange, prevision, LONG_TERME, indice, prixA, debutTitre, echeancesPlan, tri, simule, gainPeriode, jourIso};
if (typeof module === "object" && module.exports) module.exports = moteur; else racine.BourseMoteur = moteur;
})(typeof window !== "undefined" ? window : globalThis);
