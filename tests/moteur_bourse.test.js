/* Tests du moteur du simulateur bourse (lancés par tests/test_bourse.py avec node). */
"use strict";
const assert = require("assert");
const M = require("../docs/bourse-moteur.js");

// grille : 10 dates, deux titres ; A double entre l'indice 2 et 6
const dates = ["2020-01-03", "2020-01-10", "2020-01-17", "2020-01-24", "2020-01-31", "2020-02-07", "2020-02-14", "2020-02-21", "2020-02-28", "2020-03-06"];
const P = {dates, references: ["REF"], titres: {
  A: {debut: 2, v: [10, 10, 12, 15, 20, 20, 20, 20], dernier: 20, veille: 19},
  REF: {debut: 0, v: [100, 100, 100, 100, 100, 100, 100, 100, 100, 200], dernier: 200, veille: 200},
}};
const proche = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

assert.strictEqual(M.indice(P, "2020-01-01"), 0);
assert.strictEqual(M.indice(P, "2020-01-11"), 2);
assert.strictEqual(M.indice(P, "2021-01-01"), 9);
assert.strictEqual(M.prixA(P, "A", 1), null);
assert.strictEqual(M.prixA(P, "A", 9), 20);

// dépôt, achat (1 € de frais), vente de la moitié, achat refusé faute d'espèces
let pf = {frais: 1, ops: [
  {type: "depot", date: "2020-01-15", montant: 101},
  {type: "achat", date: "2020-01-15", sym: "A", montant: 100},
  {type: "vente", date: "2020-02-10", sym: "A", montant: 100},
  {type: "achat", date: "2020-02-11", sym: "A", montant: 500},
], plans: []};
let r = M.simule(pf, P, "2020-03-10");
assert.strictEqual(r.refus.length, 1);
assert.strictEqual(r.refus[0].motif, "espèces insuffisantes");
proche(r.positions[0].parts, 5);          // 10 parts achetées à 10, 5 vendues à 20
proche(r.positions[0].cout, 50);
proche(r.especes, 99);                    // 0 + 100 - 1
proche(r.valeur, 99 + 5 * 20);
proche(r.verse, 101);
proche(r.frais, 2);
proche(r.serie[0].v, 101 - 1);            // juste après l'achat
proche(r.refValeur, 101 / 100 * 200);     // même argent sur la référence

// achat avant la cotation : refusé
r = M.simule({ops: [{type: "depot", date: "2020-01-01", montant: 50}, {type: "achat", date: "2020-01-02", sym: "A", montant: 10}]}, P, "2020-03-10");
assert.strictEqual(r.refus[0].motif, "pas encore coté à cette date");

// plan d'épargne : gratuit, argent venu de l'extérieur, une fois par mois, s'arrête aujourd'hui
const pl = {id: "p", sym: "A", montant: 30, jour: 1, debut: "2020-01-20"};
assert.deepStrictEqual(M.echeancesPlan(pl, "2020-03-10"), ["2020-02-01", "2020-03-01"]);
assert.deepStrictEqual(M.echeancesPlan({...pl, fin: "2020-02-15"}, "2020-03-10"), ["2020-02-01"]);
r = M.simule({frais: 1, ops: [], plans: [pl]}, P, "2020-03-10");
proche(r.verse, 60); proche(r.frais, 0);
proche(r.positions[0].parts, 30 / 15 + 30 / 20);   // 7 février à 15, 6 mars à 20
proche(r.valeur, 3.5 * 20);

// les opérations futures ne comptent pas
r = M.simule({ops: [{type: "depot", date: "2030-01-01", montant: 50}]}, P, "2020-03-10");
assert.strictEqual(r.serie.length, 0); assert.strictEqual(r.valeur, 0);

// rendement annuel : 100 placés, 121 deux ans plus tard -> 10 %/an
proche(M.tri([{date: "2020-01-01", montant: 100}], 121, "2022-01-01"), 0.1, 2e-3);
assert.strictEqual(M.tri([{date: "2020-01-01", montant: 100}], 121, "2020-02-01"), null);

// gain sur une période : on retire l'argent versé pendant la période
const s = [{t: "a", v: 100, verse: 100}, {t: "b", v: 150, verse: 140}, {t: "c", v: 160, verse: 140}];
proche(M.gainPeriode(s, "").gain, 20);
proche(M.gainPeriode(s, "b").gain, 10);
console.log("moteur bourse : ok");

// prévision : sans volatilité, on retrouve les intérêts composés
{
  const pv = M.prevision({existant: {valeur: 1000, mu: 0.07, sigma: 0}, versements: {mensuel: 0, mu: 0.07, sigma: 0}, especes: 0, ans: 10, chemins: 20});
  proche(pv[10].median, 1000 * Math.pow(1.07, 10), 1e-6);
  proche(pv[10].bas, pv[10].haut, 1e-6);
  const pv2 = M.prevision({existant: {valeur: 0, mu: 0, sigma: 0}, versements: {mensuel: 100, mu: 0, sigma: 0}, especes: 50, ans: 2, chemins: 5});
  proche(pv2[2].median, 2450, 1e-6); proche(pv2[2].verse, 2400);
  // avec de la volatilité : fourchette ordonnée, médiane proche du rendement supposé, résultat stable (graine fixe)
  const pv3 = M.prevision({existant: {valeur: 1000, mu: 0.07, sigma: 0.16}, versements: {mensuel: 0, mu: 0.07, sigma: 0.16}, especes: 0, ans: 20});
  assert.ok(pv3[20].bas < pv3[20].median && pv3[20].median < pv3[20].haut);
  assert.ok(Math.abs(Math.log(pv3[20].median / 1000) / 20 - Math.log(1.07)) < 0.01);
  const pv4 = M.prevision({existant: {valeur: 1000, mu: 0.07, sigma: 0.16}, versements: {mensuel: 0, mu: 0.07, sigma: 0.16}, especes: 0, ans: 20});
  proche(pv3[20].median, pv4[20].median);
}
// rendement d'un titre : ramené vers le long terme de son type
{
  const dates = [], v = [];
  for (let k = 0; k < 400; k++) { dates.push(M.jourIso(new Date(Date.UTC(2000, 0, 7 + 7 * k)))); v.push(10 * Math.pow(1.6, k / 52)); }
  const Q = {dates, titres: {X: {debut: 0, v, type: "Action"}, Y: {debut: 0, v: v.map(() => 5), type: "ETF"}}};
  proche(M.rendementTitre(Q, "X"), 0.08 + 0.02, 1e-9);   // +60 %/an plafonné à 8 % + 2 points
  const ry = M.rendementTitre(Q, "Y");                    // plat sur 7,7 ans : tiré vers le bas, jamais sous 7 % - 2 points
  assert.ok(ry >= 0.05 - 1e-12 && ry < 0.07);
  const st = M.statsMelange(Q, {X: 0.5, Y: 0.5});
  proche(st.mu, 0.5 * 0.10 + 0.5 * ry, 1e-9); assert.ok(st.sigma >= 0);
}
console.log("prévision : ok");
