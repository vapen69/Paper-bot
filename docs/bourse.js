/* Simulateur bourse de Paper Bot : portefeuilles fictifs d'ETF, d'actions, d'or et de crypto, façon Trade Republic.
   Les cours (clôtures, en euros, dividendes réinvestis) viennent de la branche data-bourse (workflow « Prix bourse »).
   Les portefeuilles sont gardés dans ce navigateur (localStorage) ; un lien de partage les copie sur un autre appareil.
   Aucun ordre réel, aucun compte : tout est simulé par docs/bourse-moteur.js. */
(() => {
"use strict";
const M = window.BourseMoteur;
const surPages = location.hostname.endsWith("github.io");
const OWNER = surPages ? location.hostname.split(".")[0] : "vapen69";
const REPO = surPages ? (location.pathname.split("/")[1] || "Paper-bot") : "Paper-bot";
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const URL_PRIX = (local && new URLSearchParams(location.search).get("prix")) || `https://raw.githubusercontent.com/${OWNER}/${REPO}/data-bourse/prix_bourse.json`;
const URL_API = `https://api.github.com/repos/${OWNER}/${REPO}/contents/prix_bourse.json?ref=data-bourse`;
const WF = `https://github.com/${OWNER}/${REPO}/actions/workflows/bourse.yml`;
const CLE = "pb-bourse-v1";
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- outils ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const n = v => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fr = (v, d = 2) => n(v).toLocaleString("fr-FR", {minimumFractionDigits: d, maximumFractionDigits: d});
const eur = (v, d = 2) => fr(v, d) + " €";
const signe = (v, d = 2) => (n(v) >= 0 ? "+" : "−") + fr(Math.abs(n(v)), d);
const pct = (v, d = 2) => signe(v, d) + " %";
const tri = v => `<i class="tri ${n(v) >= 0 ? "up" : "down"}"></i>`;
const gainHtml = (v, d = 2) => `<span class="${n(v) >= 0 ? "up" : "down"}">${tri(v)}${esc(fr(Math.abs(n(v)), d))} €</span>`;
const aujourdHui = () => M.jourIso(new Date());
const dateFr = iso => { if (!iso) return ""; const d = new Date(iso + "T12:00:00Z"); return d.toLocaleDateString("fr-FR", {day: "numeric", month: "short", year: "numeric"}); };
const dateCourte = iso => new Date(iso + "T12:00:00Z").toLocaleDateString("fr-FR", {day: "numeric", month: "short"});
const moisFr = iso => new Date(iso + "T12:00:00Z").toLocaleDateString("fr-FR", {month: "short", year: "numeric"});
const plusJours = (iso, j) => M.jourIso(new Date(Date.parse(iso + "T12:00:00Z") + j * 864e5));
const ilYaAns = a => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - a); return M.jourIso(d); };
const lireMontant = s => { const x = Number(String(s || "").replace(/\s| | /g, "").replace(",", ".")); return Number.isFinite(x) ? Math.round(x * 100) / 100 : NaN; };
const uid = () => Math.random().toString(36).slice(2, 10);
const ICO = {
  bas: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  loupe: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="m20 20-3.6-3.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  transfert: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9.5 12 4.5l5 5M7 14.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  plan: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M12.5 6.2A4.8 4.8 0 0 0 3.6 5M3.5 9.8a4.8 4.8 0 0 0 8.9 1.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M3.2 2.6v2.7h2.7M12.8 13.4v-2.7h-2.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  points: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>`,
};

/* ---------- état ---------- */
let P = null, erreurPrix = "";
let D = charge();
const UI = {per: "max", mode: "achat", compare: false, toutHisto: false, pvAns: 10, pvMensuel: null, pvPf: null};
function charge() {
  try { const d = JSON.parse(localStorage.getItem(CLE) || "null"); if (d && Array.isArray(d.portefeuilles)) return d; } catch (e) {}
  return {portefeuilles: [], actif: null};
}
function sauve() { try { localStorage.setItem(CLE, JSON.stringify(D)); } catch (e) { toast("Sauvegarde impossible dans ce navigateur (navigation privée ?)"); } }
const actif = () => D.portefeuilles.find(p => p.id === D.actif) || D.portefeuilles[0] || null;
const titre = sym => (P && P.titres[sym]) || null;
const simuler = pf => M.simule(pf, P, aujourdHui());

/* ---------- modèles de départ ---------- */
const MODELES = [
  {id: "tr", nom: "Comme mon Trade Republic", desc: "MSCI World, Nasdaq 100, S&P 500, or et Bitcoin, dans les mêmes proportions que ton vrai compte (SpaceX n'a pas de cours public).",
    lignes: {"IWDA.AS": 39, "CNDX.AS": 22, "CSPX.AS": 21, "SGBS.L": 10, "BTC-EUR": 8}},
  {id: "monde", nom: "Tout sur le monde", desc: "Un seul ETF MSCI World. La référence de l'investissement passif.", lignes: {"IWDA.AS": 100}},
  {id: "croissance", nom: "Croissance", desc: "Monde, plus une dose de tech américaine et un peu d'or pour amortir.", lignes: {"IWDA.AS": 60, "CNDX.AS": 30, "SGBS.L": 10}},
  {id: "prudent", nom: "Prudent", desc: "Moitié actions mondiales, un tiers d'obligations, le reste en or.", lignes: {"IWDA.AS": 50, "EUNA.DE": 35, "SGBS.L": 15}},
  {id: "vide", nom: "Vide", desc: "Juste des espèces : tu choisis toi-même quoi acheter.", lignes: {}},
];
/* si un titre n'existait pas encore à la date de départ, on prend le plus proche qui existait */
const REMPLACANTS = {"IWDA.AS": ["VWCE.DE", "CSPX.AS"], "VWCE.DE": ["IWDA.AS", "CSPX.AS"], "IS3N.DE": ["VWCE.DE"]};
const COULEURS = ["#e9f0ec", "#7cc4ff", "#c9b48a", "#8ea2ff", "#f2a33a", "#3ddc8a", "#9fb3ab"];
const coteA = (sym, iso) => { const d = M.debutTitre(P, sym); return d && d <= plusJours(iso, 7); };
function choisirTitre(sym, iso) {
  if (coteA(sym, iso)) return sym;
  return (REMPLACANTS[sym] || []).find(s => coteA(s, iso)) || null;
}

/* ---------- rendu principal ---------- */
const app = $("app");
app.innerHTML = `<div class="wrap">
  <div class="top"><nav class="switch" aria-label="Choix de la vue"><span class="glis" id="glis"></span><a href="accueil.html"><i></i>Accueil</a><a href="index.html"><i></i>Crypto</a><a href="poly.html"><i></i><span>Poly<span class="long">market</span></span></a><a href="bourse.html" class="on" aria-current="page"><i></i>Bourse</a><a href="rapide.html"><i></i>Rapide</a></nav></div>
  <div id="corps"><p class="charge">Chargement des cours…</p></div>
</div>
<div class="bbas" id="bbas" hidden><div><button class="pastille" id="bRech">Rechercher ${ICO.loupe}</button><button class="pastille" id="bTransf">Transférer ${ICO.transfert}</button></div></div>
<div class="toast" id="toast" role="status"></div>`;
function placeGlis() { const a = document.querySelector(".switch a.on"), g = $("glis"); if (a && g) { g.style.left = a.offsetLeft + "px"; g.style.width = a.offsetWidth + "px"; } }
placeGlis(); addEventListener("resize", placeGlis); document.fonts?.ready?.then(placeGlis);

function logo(sym, plan) {
  const t = titre(sym) || {};
  const cl = esc(t.type || "ETF") + (sym === "ETH-EUR" ? " eth" : "");
  const sig = esc(t.sigle || sym.slice(0, 4)).replace(/^(\S{3})(\S+)$/, (m, a, b) => t.type === "ETF" && m.length > 4 ? a + "<br>" + b : m);
  return `<span class="logo ${cl}">${sig}${plan ? `<span class="plan" title="Plan d'épargne actif">${ICO.plan}</span>` : ""}</span>`;
}
const planActif = pl => !pl.supprime && (!pl.fin || pl.fin > aujourdHui());

function rendu() {
  const corps = $("corps");
  $("bbas").hidden = !P || !actif();
  if (!P) { corps.innerHTML = erreurPrix ? `<div class="accueil-vide"><h2>Cours pas encore disponibles</h2><p>${esc(erreurPrix)}</p><p>Les cours sont publiés par le workflow GitHub « Prix bourse », chaque soir de semaine. <a href="${WF}" target="_blank" rel="noopener">Le lancer maintenant</a> (Run workflow), puis reviens ici dans 2 minutes.</p></div>` : `<p class="charge">Chargement des cours…</p>`; return; }
  const pf = actif();
  if (!pf) { corps.innerHTML = `<div class="accueil-vide"><h2>Ton simulateur de bourse</h2><p>Crée des portefeuilles avec de l'argent fictif, achète des ETF, des actions, de l'or ou du Bitcoin, et mets en place des plans d'épargne mensuels comme sur Trade Republic.</p><p>Tu peux aussi démarrer dans le passé, pour voir ce que serait devenu ton argent.</p><button class="valide" id="bCreer">Créer mon premier portefeuille</button></div>${mentions()}`;
    $("bCreer").onclick = ficheNouveau; return; }
  const r = simuler(pf); UI.r = r;
  const dep = depuis(UI.per, r), g = M.gainPeriode(r.serie, dep);
  const initiale = (pf.nom || "?").trim().charAt(0).toUpperCase();
  const posPlans = new Set((pf.plans || []).filter(planActif).map(p => p.sym));
  const ligne = p => { const t = titre(p.sym) || {}, val = UI.mode === "jour" ? p.jour : p.gain;
    return `<button class="ligne" data-sym="${esc(p.sym)}">${logo(p.sym, posPlans.has(p.sym))}<span><div class="nom">${esc(t.nom || p.sym)}</div><div class="sous">${esc(eur(p.valeur))}</div></span><span class="droite">${gainHtml(val)}</span></button>`; };
  const groupes = {
    inv: r.positions.filter(p => (titre(p.sym) || {}).type !== "Crypto").map(ligne).join(""),
    crypto: r.positions.filter(p => (titre(p.sym) || {}).type === "Crypto").map(ligne).join(""),
  };
  const plans = (pf.plans || []).filter(pl => !pl.supprime && (!pl.fin || pl.fin > aujourdHui() || pl.pause));
  const triTxt = r.tri == null ? "-" : pct(r.tri * 100, 1);
  const refT = titre(r.ref);
  const ecart = r.refValeur ? r.valeur - r.refValeur : null;
  corps.innerHTML = `
  <div class="btete"><div class="btitre"><button id="bChoix" aria-label="Changer de portefeuille"><span>${esc(pf.nom)}</span>${ICO.bas}</button><span class="fictif">argent fictif</span></div><button class="rond" id="bMenu" aria-label="Options du portefeuille">${esc(initiale)}</button></div>
  <section class="bvaleur entre">
    <div class="big num" id="bVal">${esc(fr(r.valeur))}<small>€</small></div>
    <div class="bgain">${gainHtml(g.gain)}<span class="${g.gain >= 0 ? "up" : "down"}">(${esc(pct(g.pct))})</span><span class="lab">${esc(libellePer(UI.per, r))}</span></div>
    <div class="bfig" id="bFig"><svg></svg><div class="bulle" hidden></div></div>
    <div class="periodes" id="bPer">${[["1s", "1S"], ["1m", "1M"], ["1a", "1A"], ["5a", "5A"], ["max", "Max"]].map(([k, l]) => `<button data-p="${k}" class="${UI.per === k ? "on" : ""}">${l}</button>`).join("")}</div>
    <label class="compare"><input type="checkbox" id="bComp" ${UI.compare ? "checked" : ""}>Comparer avec ${esc(refT ? refT.nom : "un ETF Monde")} (même argent, mêmes dates)</label>
  </section>
  <div class="bfaits entre">
    <div><span>Argent versé</span><b>${esc(eur(r.verse))}</b></div>
    <div><span>Gain total</span><b class="${r.gain >= 0 ? "up" : "down"}">${esc(signe(r.gain))} €</b></div>
    <div><span>Rendement par an</span><b class="${n(r.tri) >= 0 ? "up" : "down"}">${esc(triTxt)}</b></div>
    <div><span>Face à l'ETF Monde</span><b class="${ecart == null ? "" : ecart >= 0 ? "up" : "down"}">${ecart == null ? "-" : esc(signe(ecart)) + " €"}</b></div>
  </div>
  <section class="bsec entre" id="bPrev"></section>
  <section class="bsec entre"><h2>Investissements <button id="bMode">${UI.mode === "jour" ? "Aujourd'hui" : "Depuis l'achat"} ${ICO.bas}</button></h2>
    ${groupes.inv || (groupes.crypto ? "" : `<p class="vide-liste">Rien d'acheté pour l'instant. Touche <b>Rechercher</b> pour trouver un ETF ou une action.</p>`)}
    ${groupes.crypto ? `<p class="groupe">Cryptos</p>${groupes.crypto}` : ""}
    <div class="especes">Espèces <span class="num">${esc(eur(r.especes))}</span></div>
  </section>
  <section class="bsec entre"><h2>Plans d'épargne <span class="lab" style="color:var(--mute);font-size:14px;font-weight:600">${plans.length ? esc(eur(plans.filter(planActif).reduce((s, p) => s + n(p.montant), 0))) + " / mois" : ""}</span></h2>
    ${plans.length ? plans.map(pl => { const t = titre(pl.sym) || {}, actifP = planActif(pl);
      return `<button class="ligne" data-plan="${esc(pl.id)}">${logo(pl.sym, false)}<span><div class="nom">${esc(t.nom || pl.sym)}</div><div class="sous">${actifP ? `le ${esc(pl.jour)} du mois · prochain ${esc(dateCourte(prochaine(pl)))}` : "en pause"}</div></span><span class="droite">${esc(eur(pl.montant))}<small>${actifP ? "par mois" : "pause"}</small></span></button>`; }).join("")
      : `<p class="vide-liste">Aucun plan. Ouvre un titre et touche <b>Plan d'épargne</b> pour investir automatiquement chaque mois, sans frais.</p>`}
  </section>
  <section class="bsec entre"><h2>Historique <span style="color:var(--mute);font-size:14px;font-weight:600">${esc(r.journal.length)} opérations</span></h2>
    ${histo(r)}
  </section>
  ${r.refus.length ? `<p class="msg err">${esc(r.refus.length)} opération(s) n'ont pas pu se faire (${esc([...new Set(r.refus.map(x => x.motif))].join(", "))}). Touche-les dans l'historique pour les retirer.</p>` : ""}
  ${mentions()}`;
  dessine();
  rendPrevision(pf, r);
  $("bPer").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; UI.per = b.dataset.p; rendu(); };
  $("bComp").onchange = ev => { UI.compare = ev.target.checked; dessine(); };
  $("bMode").onclick = () => { UI.mode = UI.mode === "jour" ? "achat" : "jour"; rendu(); };
  $("bChoix").onclick = fichePortefeuilles;
  $("bMenu").onclick = ficheMenu;
  corps.querySelectorAll("[data-sym]").forEach(b => b.onclick = () => ficheTitre(b.dataset.sym));
  corps.querySelectorAll("[data-plan]").forEach(b => b.onclick = () => fichePlan(null, b.dataset.plan));
  corps.querySelectorAll("[data-op]").forEach(b => b.onclick = () => ficheOperation(Number(b.dataset.op)));
  const tout = $("bTout"); if (tout) tout.onclick = () => { UI.toutHisto = !UI.toutHisto; rendu(); };
}
function mentions() {
  const maj = P ? `Cours de clôture du ${dateFr(Object.values(P.titres).map(t => t.date).sort().pop())}, mis à jour chaque soir par GitHub. ` : "";
  return `<p class="mentions">${esc(maj)}Simulation en argent fictif : aucun ordre réel. Cours en euros (taux BCE), dividendes réinvestis, source Tiingo ; les ETF européens sont suivis via le fonds américain qui réplique le même indice. Frais simulés comme chez Trade Republic : 1 € par ordre, plans d'épargne gratuits. Les performances passées ne préjugent pas des performances futures.</p>`;
}
function prochaine(pl) {
  const auj = aujourdHui(); let [a, m] = auj.split("-").map(Number); m -= 1;
  for (let k = 0; k < 3; k++) { const d = M.jourIso(new Date(Date.UTC(a, m + k, Math.min(28, pl.jour || 1)))); if (d > auj && d >= pl.debut) return d; }
  return pl.debut;
}
function histo(r) {
  const pf = actif();
  const libs = {depot: "Dépôt", retrait: "Retrait", achat: "Achat", vente: "Vente", plan: "Plan d'épargne"};
  const items = [...r.journal.map(j => ({...j, ok: true})), ...r.refus.map(j => ({...j, ok: false, jour: j.date}))].sort((a, b) => (b.jour || b.date).localeCompare(a.jour || a.date));
  if (!items.length) return `<p class="vide-liste">Rien pour l'instant.</p>`;
  const vis = UI.toutHisto ? items : items.slice(0, 8);
  return vis.map(j => { const t = j.sym ? titre(j.sym) || {} : null;
    const ent = j.type === "depot" || j.type === "vente";
    const droite = j.ok ? `<span class="${ent ? "up" : ""}">${ent ? "+" : "−"}${esc(fr(j.montant))} €</span>` : `<span class="down">refusé</span>`;
    const sous = j.ok ? `${dateFr(j.jour)}${j.prix ? " · " + fr(j.parts, 3) + " à " + eur(j.prix) : ""}${j.frais ? " · frais " + eur(j.frais) : ""}` : `${dateFr(j.date)} · ${j.motif}`;
    const attr = j.src === "op" ? `data-op="${j.k}"` : j.plan ? `data-plan="${esc(j.plan)}"` : "";
    return `<button class="ligne" ${attr}>${t ? logo(j.sym, false) : `<span class="logo Action">€</span>`}<span><div class="nom">${esc(libs[j.type])}${t ? " · " + esc(t.nom) : ""}</div><div class="sous">${esc(sous)}</div></span><span class="droite">${droite}</span></button>`; }).join("")
    + (items.length > 8 ? `<button class="lien" id="bTout">${UI.toutHisto ? "Moins" : "Tout voir (" + items.length + ")"}</button>` : "");
}


/* ---------- prévision : 1 à 30 ans, selon ce que contient le portefeuille et les plans d'épargne ---------- */
const HORIZONS = [1, 5, 10, 20, 30];
const INFLATION = 0.02;
let pvCache = {};
function poidsDe(lignes) {
  const tot = lignes.reduce((a, [, v]) => a + v, 0), o = {};
  if (tot > 0) lignes.forEach(([s, v]) => { o[s] = (o[s] || 0) + v / tot; });
  return o;
}
function calculePrevision(pf, r) {
  if (UI.pvPf !== pf.id) { UI.pvPf = pf.id; UI.pvMensuel = null; }
  const plans = (pf.plans || []).filter(planActif);
  const mensuelPlans = plans.reduce((a, p) => a + n(p.montant), 0);
  const mensuel = UI.pvMensuel ?? mensuelPlans;
  const pExist = poidsDe(r.positions.map(p => [p.sym, p.valeur]));
  let pVers = plans.length ? poidsDe(plans.map(p => [p.sym, n(p.montant)])) : pExist;
  if (!Object.keys(pVers).length) pVers = {[(P.references || [])[0] || "IWDA.AS"]: 1};
  const valeurTitres = r.positions.reduce((a, p) => a + p.valeur, 0);
  const cle = JSON.stringify([pf.id, Math.round(valeurTitres), Math.round(r.especes), mensuel, pExist, pVers, P.maj]);
  if (pvCache.cle !== cle) {
    const sE = M.statsMelange(P, pExist), sV = M.statsMelange(P, pVers);
    pvCache = {cle, mensuel, mensuelPlans, sE, sV, valeurTitres, plans: plans.length,
      pts: M.prevision({existant: {valeur: valeurTitres, ...sE}, versements: {mensuel, ...sV}, especes: r.especes, ans: 30, chemins: 1000})};
  }
  return pvCache;
}
function rendPrevision(pf, r) {
  const el = $("bPrev"); if (!el) return;
  const pv = calculePrevision(pf, r), N = UI.pvAns, pt = pv.pts[N];
  const aujourdhui = r.valeur, verseFutur = pv.mensuel * 12 * N;
  const gain = pt.median - aujourdhui - verseFutur, reel = pt.median / Math.pow(1 + INFLATION, N);
  const st = pv.valeurTitres > 0 ? pv.sE : pv.sV;
  el.innerHTML = `<h2>Prévision <span style="color:var(--mute);font-size:14px;font-weight:600">si tu gardes ce cap</span></h2>
    <div class="periodes" id="pvAns">${HORIZONS.map(a => `<button data-a="${a}" class="${a === N ? "on" : ""}">${a} an${a > 1 ? "s" : ""}</button>`).join("")}</div>
    <div class="pvval"><span>Dans ${N} an${N > 1 ? "s" : ""} (${new Date().getFullYear() + N}), valeur probable</span>
      <b class="num">≈ ${esc(fr(pt.median, 0))} €</b>
      <em>entre <b>${esc(fr(pt.bas, 0))} €</b> et <b>${esc(fr(pt.haut, 0))} €</b> dans 8 cas sur 10</em></div>
    <div class="bfig" id="pvFig" style="height:190px"><svg></svg><div class="bulle" hidden></div></div>
    <div class="legend pvleg"><span><i style="background:var(--up)"></i>Valeur probable</span><span><i style="background:rgba(61,220,138,.25)"></i>8 cas sur 10</span><span><i class="tiret"></i>Argent mis</span></div>
    <div class="recap">
      <div><span>Valeur aujourd'hui</span><b>${esc(eur(aujourdhui, 0))}</b></div>
      <div><span>Versements à venir</span><b>${esc(eur(pv.mensuel, 0))} / mois · ${esc(eur(verseFutur, 0))}</b></div>
      <div><span>Gains estimés</span><b class="${gain >= 0 ? "up" : "down"}">${esc(signe(gain, 0))} €</b></div>
      <div><span>En euros d'aujourd'hui (inflation 2 %)</span><b>≈ ${esc(eur(reel, 0))}</b></div>
    </div>
    <label class="champ"><span>Et si je versais chaque mois… ${pv.plans ? `(tes plans : ${esc(eur(pv.mensuelPlans, 0))})` : ""}</span><input id="pvM" inputmode="decimal" value="${esc(fr(pv.mensuel, 0).replace(/\s/g, ""))}"></label>
    <p class="note" style="line-height:1.5">Hypothèses : ${esc(fr(st.mu * 100, 1))} % par an en moyenne et des hauts et bas de ${esc(fr(st.sigma * 100, 0))} % par an, tirés de l'historique de tes titres mais ramenés vers des valeurs de long terme (actions 7 à 8 %, or 4 %, obligations 3 %, crypto 10 %). 1 000 scénarios simulés. C'est une estimation, pas une promesse : les marchés peuvent faire bien mieux ou bien pire.</p>`;
  el.querySelector("#pvAns").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; UI.pvAns = Number(b.dataset.a); rendPrevision(pf, r); };
  const inp = el.querySelector("#pvM");
  inp.onchange = () => { const m = lireMontant(inp.value); UI.pvMensuel = m >= 0 ? m : null; rendPrevision(pf, r); };
  dessineEventail($("pvFig"), pv.pts.slice(0, N + 1), aujourdhui, pv.mensuel);
}
/* éventail : la zone des 8 cas sur 10, la valeur probable, et l'argent mis */
function dessineEventail(fig, pts, depart, mensuel) {
  const svg = fig.querySelector("svg"), bulle = fig.querySelector(".bulle");
  const W = svg.clientWidth || fig.clientWidth, H = svg.clientHeight || fig.clientHeight; if (!W) return;
  const mis = a => depart + mensuel * 12 * a;
  const hi = Math.max(...pts.map(p => p.haut)), lo = Math.min(0, ...pts.map(p => p.bas));
  const x = i => 4 + i / Math.max(1, pts.length - 1) * (W - 8), y = v => 8 + (1 - (v - lo) / ((hi - lo) || 1)) * (H - 32);
  const ligne = f => pts.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(f(p, i)).toFixed(1)).join("");
  const bande = ligne(p => p.haut) + pts.slice().reverse().map((p, k) => "L" + x(pts.length - 1 - k).toFixed(1) + "," + y(p.bas).toFixed(1)).join("") + "Z";
  const an0 = new Date().getFullYear();
  svg.innerHTML = `<path d="${bande}" fill="#3ddc8a" fill-opacity=".16"/>
    <path d="${ligne((p, i) => mis(i))}" fill="none" stroke="#7d958c" stroke-width="1.4" stroke-dasharray="4 4"/>
    <path class="${calme ? "" : "trace-b"}" d="${ligne(p => p.median)}" fill="none" stroke="#3ddc8a" stroke-width="2.4" stroke-linejoin="round"/>
    <text x="4" y="${H - 6}" fill="#7d958c" font-size="11">aujourd'hui</text><text x="${W - 4}" y="${H - 6}" fill="#7d958c" font-size="11" text-anchor="end">${an0 + pts.length - 1}</text>
    <g class="cur" visibility="hidden"><line y1="0" y2="${H - 24}" stroke="#e7f0ea" stroke-opacity=".35"/><circle r="4.5" fill="#3ddc8a" stroke="#050b0a" stroke-width="2"/></g>`;
  svg.querySelectorAll(".trace-b").forEach(p => { try { p.style.setProperty("--len", Math.ceil(p.getTotalLength()) + ""); } catch (e) {} });
  fig._o = {pts, x, y, W, mis, an0};
  if (fig._ecoute) return; fig._ecoute = true;
  const bouge = ev => { const o = fig._o; if (!o) return; const rc = svg.getBoundingClientRect();
    const i = Math.max(0, Math.min(o.pts.length - 1, Math.round((ev.clientX - rc.left - 4) / (o.W - 8) * (o.pts.length - 1)))), p = o.pts[i], cx = o.x(i);
    const g = svg.querySelector(".cur"); if (!g) return; g.setAttribute("visibility", "visible");
    g.querySelector("line").setAttribute("x1", cx); g.querySelector("line").setAttribute("x2", cx);
    g.querySelector("circle").setAttribute("cx", cx); g.querySelector("circle").setAttribute("cy", o.y(p.median));
    bulle.hidden = false; bulle.style.left = Math.max(90, Math.min(o.W - 90, cx)) + "px";
    bulle.innerHTML = `<div class="r">${o.an0 + i}${i ? ` (dans ${i} an${i > 1 ? "s" : ""})` : ""}</div><div>Probable <b class="num">${esc(eur(p.median, 0))}</b></div><div class="r">de ${esc(eur(p.bas, 0))} à ${esc(eur(p.haut, 0))}</div><div class="r">argent mis ${esc(eur(o.mis(i), 0))}</div>`; };
  const sort = () => { bulle.hidden = true; svg.querySelector(".cur")?.setAttribute("visibility", "hidden"); };
  fig.addEventListener("pointermove", bouge); fig.addEventListener("pointerdown", bouge); fig.addEventListener("pointerleave", sort); fig.addEventListener("pointercancel", sort);
}

/* ---------- périodes et courbe ---------- */
function depuis(per, r) {
  const fin = r.serie.length ? r.serie[r.serie.length - 1].t : aujourdHui();
  const j = {"1s": 7, "1m": 31, "1a": 366, "5a": 1827}[per];
  return j ? plusJours(fin, -j) : "";
}
function libellePer(per, r) {
  if (per === "max") return r.debut ? "depuis le " + dateFr(r.debut) : "";
  return {"1s": "sur 1 semaine", "1m": "sur 1 mois", "1a": "sur 1 an", "5a": "sur 5 ans"}[per];
}
function dessine() {
  const r = UI.r, fig = $("bFig"); if (!fig || !r) return;
  const g = M.gainPeriode(r.serie, depuis(UI.per, r));
  const series = [{k: "v", c: g.gain >= 0 ? "var(--up)" : "var(--down)", hex: g.gain >= 0 ? "#3ddc8a" : "#ff6b5e", nom: "Valeur", l: 2.4},
    {k: "verse", c: "#7d958c", hex: "#7d958c", nom: "Argent versé", l: 1.4, tiret: true}];
  if (UI.compare) series.push({k: "ref", c: "#c9b48a", hex: "#c9b48a", nom: "ETF Monde", l: 1.6});
  courbe(fig, g.pts, series, x => eur(x), UI.per + UI.compare + g.pts.length);
}
/* courbe sans axes à la Trade Republic : un trait, son aire, un doigt qui la parcourt */
function courbe(fig, pts, series, fmt, cle) {
  const svg = fig.querySelector("svg"), bulle = fig.querySelector(".bulle");
  fig.querySelector(".vide")?.remove();
  const W = svg.clientWidth || fig.clientWidth, H = svg.clientHeight || fig.clientHeight;
  if (pts.length < 2 || !W) { svg.innerHTML = ""; fig._o = null; fig.insertAdjacentHTML("beforeend", `<div class="vide">${pts.length ? "La courbe se dessine au fil des jours de cotation." : "Aucune opération pour l'instant."}</div>`); return; }
  const vals = pts.flatMap(p => series.map(s => p[s.k])).filter(Number.isFinite);
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * .08 || 1;
  const x = i => 4 + i / (pts.length - 1) * (W - 8), y = v => 10 + (1 - (v - lo + pad) / (hi - lo + 2 * pad)) * (H - 34);
  const chemin = k => pts.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(p[k]).toFixed(1)).join("");
  const premier = fig._cle !== cle; fig._cle = cle;
  const s0 = series[0];
  let out = `<defs><linearGradient id="bAire" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s0.hex}" stop-opacity=".22"/><stop offset="1" stop-color="${s0.hex}" stop-opacity="0"/></linearGradient></defs>`;
  out += `<path d="${chemin("v")}L${x(pts.length - 1).toFixed(1)},${H - 24}L${x(0)},${H - 24}Z" fill="url(#bAire)"/>`;
  series.slice().reverse().forEach(s => { out += `<path class="${s === s0 && premier && !calme ? "trace-b" : ""}" d="${chemin(s.k)}" fill="none" stroke="${s.c}" stroke-width="${s.l}" stroke-linejoin="round" ${s.tiret ? 'stroke-dasharray="4 4"' : ""}/>`; });
  out += `<text x="4" y="${H - 6}" fill="#7d958c" font-size="11">${esc(dateFr(pts[0].t))}</text><text x="${W - 4}" y="${H - 6}" fill="#7d958c" font-size="11" text-anchor="end">${esc(dateFr(pts[pts.length - 1].t))}</text>`;
  out += `<g class="cur" visibility="hidden"><line y1="0" y2="${H - 24}" stroke="#e7f0ea" stroke-opacity=".35"/>${series.map(s => `<circle r="4.5" fill="${s.hex}" stroke="#050b0a" stroke-width="2"/>`).join("")}</g>`;
  svg.innerHTML = out;
  svg.querySelectorAll(".trace-b").forEach(p => { try { p.style.setProperty("--len", Math.ceil(p.getTotalLength()) + ""); } catch (e) {} });
  fig._o = {pts, series, x, y, W, fmt};
  if (fig._ecoute) return; fig._ecoute = true;
  const bouge = ev => { const o = fig._o; if (!o) return; const rc = svg.getBoundingClientRect();
    const i = Math.max(0, Math.min(o.pts.length - 1, Math.round((ev.clientX - rc.left - 4) / (o.W - 8) * (o.pts.length - 1)))), p = o.pts[i], cx = o.x(i);
    const g = svg.querySelector(".cur"); if (!g) return; g.setAttribute("visibility", "visible");
    g.querySelector("line").setAttribute("x1", cx); g.querySelector("line").setAttribute("x2", cx);
    g.querySelectorAll("circle").forEach((c, k) => { c.setAttribute("cx", cx); c.setAttribute("cy", o.y(p[o.series[k].k])); });
    bulle.hidden = false; bulle.style.left = Math.max(80, Math.min(o.W - 80, cx)) + "px";
    bulle.innerHTML = `<div class="r">${esc(dateFr(p.t))}</div>` + o.series.map(s => `<div><span style="color:${s.hex}">●</span> ${esc(s.nom)} <b class="num">${esc(o.fmt(p[s.k]))}</b></div>`).join(""); };
  const sort = () => { bulle.hidden = true; svg.querySelector(".cur")?.setAttribute("visibility", "hidden"); };
  fig.addEventListener("pointermove", bouge); fig.addEventListener("pointerdown", bouge); fig.addEventListener("pointerleave", sort); fig.addEventListener("pointercancel", sort);
}
new ResizeObserver(() => { if ($("bFig")) dessine(); if ($("pvFig") && actif() && UI.r) rendPrevision(actif(), UI.r); const t = $("tFig"); if (t && t._redessine) t._redessine(); }).observe(document.body);

/* ---------- fiches (montent du bas) ---------- */
let ficheEl = null;
function fiche(html, monte) {
  fermeFiche(true);
  const voile = document.createElement("div"); voile.className = "voile";
  const f = document.createElement("div"); f.className = "fiche"; f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true");
  f.innerHTML = `<div class="in"><div class="poignee"></div><button class="ferme" aria-label="Fermer">×</button>${html}</div>`;
  document.body.append(voile, f); ficheEl = {voile, f};
  requestAnimationFrame(() => { voile.classList.add("ouvert"); f.classList.add("ouvert"); });
  voile.onclick = () => fermeFiche(); f.querySelector(".ferme").onclick = () => fermeFiche();
  document.documentElement.style.overflow = "hidden";
  if (monte) monte(f);
  return f;
}
function fermeFiche(net) {
  if (!ficheEl) return; const {voile, f} = ficheEl; ficheEl = null;
  document.documentElement.style.overflow = "";
  if (net) { voile.remove(); f.remove(); return; }
  voile.classList.remove("ouvert"); f.classList.remove("ouvert");
  setTimeout(() => { voile.remove(); f.remove(); }, 420);
}
addEventListener("keydown", ev => { if (ev.key === "Escape") fermeFiche(); });
function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("on"), 2600); }

/* ajoute une opération et vérifie qu'elle passe vraiment dans la simulation */
function ajouteOp(pf, op) {
  pf.ops = pf.ops || []; pf.ops.push(op);
  const r = simuler(pf), k = pf.ops.length - 1, rate = r.refus.find(x => x.src === "op" && x.k === k);
  if (rate) { pf.ops.pop(); return rate.motif; }
  sauve(); return null;
}

/* recherche dans le catalogue */
const FILTRES = [["tout", "Tout"], ["ETF", "ETF"], ["Action", "Actions"], ["Or", "Or et obligations"], ["Crypto", "Crypto"]];
function perfSur(sym, jours) {
  const t = titre(sym); if (!t) return null;
  const fin = P.dates.length - 1, i = M.indice(P, plusJours(P.dates[fin], -jours));
  const a = M.prixA(P, sym, i); return a ? (t.dernier / a - 1) * 100 : null;
}
function ficheRecherche() {
  let filtre = "tout", q = "";
  const f = fiche(`<h3>Rechercher</h3><p class="sous">ETF, actions, or et crypto. Cours en euros.</p>
    <div class="recherche"><input id="rQ" type="search" placeholder="MSCI World, Apple, or…" autocomplete="off" enterkeyhint="search"></div>
    <div class="puces" id="rF">${FILTRES.map(([k, l]) => `<button data-f="${k}" class="${k === filtre ? "on" : ""}">${l}</button>`).join("")}</div><div id="rL"></div>`);
  const liste = () => {
    const mots = q.toLowerCase().split(/\s+/).filter(Boolean);
    const items = Object.entries(P.titres).filter(([s, t]) => (filtre === "tout" || t.type === filtre || (filtre === "Or" && t.type === "Obligations"))
      && mots.every(m => (t.nom + " " + s + " " + (t.note || "")).toLowerCase().includes(m)));
    f.querySelector("#rL").innerHTML = items.map(([s, t]) => { const p = perfSur(s, 365);
      return `<button class="ligne" data-s="${esc(s)}">${logo(s)}<span><div class="nom">${esc(t.nom)}</div><div class="sous">${esc(t.type)} · ${esc(s)}</div></span><span class="droite">${esc(eur(t.dernier))}<small class="${p == null ? "" : p >= 0 ? "up" : "down"}">${p == null ? "" : esc(pct(p, 1)) + " sur 1 an"}</small></span></button>`; }).join("")
      || `<p class="vide-liste">Rien trouvé. Pour ajouter un titre au catalogue, demande-le à Claude.</p>`;
  };
  f.querySelector("#rQ").oninput = ev => { q = ev.target.value; liste(); };
  f.querySelector("#rF").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; filtre = b.dataset.f; f.querySelectorAll("#rF button").forEach(x => x.classList.toggle("on", x === b)); liste(); };
  f.querySelector("#rL").onclick = ev => { const b = ev.target.closest("[data-s]"); if (b) ficheTitre(b.dataset.s); };
  liste();
}

/* fiche d'un titre : cours, courbe, ta position, acheter / vendre / plan */
function ficheTitre(sym) {
  const t = titre(sym); if (!t) return;
  const pf = actif(), r = UI.r || simuler(pf), pos = r.positions.find(p => p.sym === sym);
  let per = "1a";
  const jour = t.veille ? (t.dernier / t.veille - 1) * 100 : 0;
  const f = fiche(`<h3>${logo(sym)}<span>${esc(t.nom)}</span></h3><p class="sous">${esc(t.type)} · ${esc(sym)}${t.note ? " · " + esc(t.note) : ""}</p>
    <div class="bvaleur"><div class="big num" style="font-size:clamp(34px,10vw,46px)">${esc(fr(t.dernier))}<small>€</small></div>
    <div class="bgain" id="tGain"></div></div>
    <div class="bfig" id="tFig" style="height:180px"><svg></svg><div class="bulle" hidden></div></div>
    <div class="periodes" id="tPer">${[["1m", "1M"], ["1a", "1A"], ["5a", "5A"], ["max", "Max"]].map(([k, l]) => `<button data-p="${k}" class="${k === per ? "on" : ""}">${l}</button>`).join("")}</div>
    <div class="stats"><div><span>Aujourd'hui</span><b class="${jour >= 0 ? "up" : "down"}">${esc(pct(jour))}</b></div><div><span>Sur 1 an</span><b>${perfSur(sym, 365) == null ? "-" : esc(pct(perfSur(sym, 365), 1))}</b></div><div><span>Coté depuis</span><b>${esc(moisFr(t.premier_jour || P.dates[t.debut]))}</b></div></div>
    ${pos ? `<div class="recap"><div><span>Ta position</span><b>${esc(eur(pos.valeur))}</b></div><div><span>Parts</span><b>${esc(fr(pos.parts, 4))}</b></div><div><span>Prix de revient moyen</span><b>${esc(eur(pos.pru))}</b></div><div><span>Depuis l'achat</span><b>${gainHtml(pos.gain)} <span class="${pos.gain >= 0 ? "up" : "down"}">(${esc(pct(pos.gain / pos.cout * 100))})</span></b></div></div>` : ""}
    ${t.alerte ? `<p class="msg info">${esc(t.alerte)}</p>` : ""}
    <div class="deux"><button class="valide" id="tAch">Acheter</button>${pos ? `<button class="valide sec" id="tVen">Vendre</button>` : `<button class="valide sec" id="tPlan">Plan d'épargne</button>`}</div>
    ${pos ? `<button class="valide sec" id="tPlan" style="margin-top:10px">Plan d'épargne</button>` : ""}`);
  const fig = f.querySelector("#tFig");
  const trace = () => {
    const fin = P.dates.length - 1, j = {"1m": 31, "1a": 366, "5a": 1827}[per];
    const i0 = Math.max(t.debut, j ? M.indice(P, plusJours(P.dates[fin], -j)) : t.debut);
    const pts = []; for (let i = i0; i <= fin; i++) pts.push({t: P.dates[i], v: M.prixA(P, sym, i)});
    const d = pts.length ? (pts[pts.length - 1].v / pts[0].v - 1) * 100 : 0;
    f.querySelector("#tGain").innerHTML = `<span class="${d >= 0 ? "up" : "down"}">${tri(d)}${esc(pct(d))}</span><span class="lab">${per === "max" ? "depuis " + esc(moisFr(pts[0]?.t || "")) : {"1m": "sur 1 mois", "1a": "sur 1 an", "5a": "sur 5 ans"}[per]}</span>`;
    courbe(fig, pts, [{k: "v", c: d >= 0 ? "var(--up)" : "var(--down)", hex: d >= 0 ? "#3ddc8a" : "#ff6b5e", nom: "Cours", l: 2.2}], x => eur(x), sym + per);
  };
  fig._redessine = trace;
  requestAnimationFrame(trace);
  f.querySelector("#tPer").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; per = b.dataset.p; f.querySelectorAll("#tPer button").forEach(x => x.classList.toggle("on", x === b)); trace(); };
  f.querySelector("#tAch").onclick = () => ficheOrdre(sym, "achat");
  f.querySelector("#tVen")?.addEventListener("click", () => ficheOrdre(sym, "vente"));
  f.querySelector("#tPlan").onclick = () => fichePlan(sym);
}

/* bloc « quand ? » : aujourd'hui, ou une date passée pour simuler après coup */
const QUAND = (min) => `<div class="puces" id="oQuand"><button data-q="auj" class="on">Aujourd'hui</button><button data-q="passe">Dans le passé</button></div>
  <label class="champ" id="oDateC" hidden><span>Date (le cours de clôture de ce jour-là ou du suivant)</span><input type="date" id="oDate" min="${esc(min)}" max="${esc(aujourdHui())}" value="${esc(ilYaAns(1))}"></label>`;
function brancheQuand(f, change) {
  let passe = false;
  f.querySelector("#oQuand").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; passe = b.dataset.q === "passe";
    f.querySelectorAll("#oQuand button").forEach(x => x.classList.toggle("on", x === b)); f.querySelector("#oDateC").hidden = !passe; change(); };
  f.querySelector("#oDate").oninput = change;
  return () => passe ? (f.querySelector("#oDate").value || aujourdHui()) : aujourdHui();
}

function ficheOrdre(sym, sens) {
  const pf = actif(), t = titre(sym), fraisO = Number.isFinite(pf.frais) ? pf.frais : 1;
  const f = fiche(`<h3>${logo(sym)}<span>${sens === "achat" ? "Acheter" : "Vendre"}</span></h3><p class="sous">${esc(t.nom)} · ordre au montant</p>
    <div class="montant"><input id="oM" inputmode="decimal" placeholder="0" autocomplete="off"><b>€</b></div>
    <div class="puces" id="oP">${(sens === "achat" ? [50, 100, 250, 500] : []).map(v => `<button data-v="${v}">${v} €</button>`).join("")}<button data-v="tout">${sens === "achat" ? "Toutes les espèces" : "Tout vendre"}</button></div>
    ${QUAND(P.dates[t.debut])}
    <div class="recap" id="oR"></div><div id="oMsg"></div>
    <button class="valide" id="oOk" disabled>${sens === "achat" ? "Acheter" : "Vendre"}</button>`);
  const inp = f.querySelector("#oM"); let tout = false;
  const quand = brancheQuand(f, () => maj());
  function etat() {
    const d = quand(), test = {...pf, ops: [...(pf.ops || [])], plans: pf.plans || []};
    const r0 = M.simule({...test, ops: test.ops.filter(o => o.date <= d)}, P, d);
    const i = M.indice(P, d), px = M.prixA(P, sym, i), pos = r0.positions.find(p => p.sym === sym);
    return {d, px, especes: r0.especes, pos, jour: P.dates[i]};
  }
  function maj() {
    const e = etat(), m = lireMontant(inp.value);
    const lignes = [["Cours " + (e.d === aujourdHui() ? "actuel" : "du " + dateFr(e.jour)), e.px ? eur(e.px) : "pas encore coté"],
      ["Parts (environ)", e.px && m > 0 ? fr(m / e.px, 4) : "-"], ["Frais", eur(fraisO)],
      sens === "achat" ? ["Total débité", m > 0 ? eur(m + fraisO) : "-"] : ["Tu reçois", m > 0 ? eur(Math.max(0, m - fraisO)) : "-"],
      sens === "achat" ? ["Espèces disponibles", eur(e.especes)] : ["Ta position à cette date", e.pos ? eur(e.pos.parts * (e.px || 0)) : "aucune"]];
    f.querySelector("#oR").innerHTML = lignes.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join("");
    let msg = "";
    if (!e.px) msg = `Ce titre n'était pas encore coté à cette date (cours depuis le ${dateFr(P.dates[t.debut])}).`;
    else if (sens === "achat" && m > 0 && m + fraisO > e.especes + 1e-9) msg = `Il manque ${eur(m + fraisO - e.especes)} d'espèces à cette date.`;
    else if (sens === "vente" && !e.pos) msg = "Tu n'avais pas ce titre à cette date.";
    f.querySelector("#oMsg").innerHTML = msg ? `<p class="msg err">${esc(msg)}</p>${sens === "achat" && e.px && m > 0 ? `<button class="valide sec" id="oVerse">Verser ${esc(eur(Math.ceil((m + fraisO - e.especes) * 100) / 100))} puis acheter</button>` : ""}` : "";
    f.querySelector("#oOk").disabled = !!msg || !(m > 0);
    f.querySelector("#oOk").textContent = m > 0 ? `${sens === "achat" ? "Acheter" : "Vendre"} pour ${eur(m)}` : (sens === "achat" ? "Acheter" : "Vendre");
    const v = f.querySelector("#oVerse"); if (v) v.onclick = () => { const manque = Math.ceil((m + fraisO - e.especes) * 100) / 100;
      pf.ops = pf.ops || []; pf.ops.push({type: "depot", date: e.d, montant: manque}); valide(); };
  }
  inp.oninput = () => { tout = false; maj(); };
  f.querySelector("#oP").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; const e = etat();
    if (b.dataset.v === "tout") { tout = sens === "vente"; inp.value = fr(sens === "achat" ? Math.max(0, e.especes - fraisO) : (e.pos ? e.pos.parts * e.px : 0)).replace(/\s/g, ""); }
    else inp.value = b.dataset.v; maj(); };
  function valide() {
    const m = lireMontant(inp.value), d = quand();
    const err = ajouteOp(pf, sens === "achat" ? {type: "achat", date: d, sym, montant: m} : {type: "vente", date: d, sym, montant: m, tout: tout || undefined});
    if (err) { f.querySelector("#oMsg").innerHTML = `<p class="msg err">Ordre refusé : ${esc(err)}.</p>`; sauve(); return; }
    fermeFiche(); rendu(); toast(`${sens === "achat" ? "Achat" : "Vente"} de ${eur(m)} de ${t.nom} ${d === aujourdHui() ? "exécuté" : "simulé au " + dateFr(d)}`);
  }
  f.querySelector("#oOk").onclick = valide;
  maj(); setTimeout(() => inp.focus(), 380);
}

function fichePlan(sym, idPlan) {
  const pf = actif(), pl = idPlan ? (pf.plans || []).find(p => p.id === idPlan) : null;
  if (pl) sym = pl.sym;
  const t = titre(sym) || {nom: sym}, actifP = pl && planActif(pl);
  if (pl) {
    const execs = (UI.r?.journal || []).filter(j => j.plan === pl.id);
    fiche(`<h3>${logo(sym, actifP)}<span>Plan d'épargne</span></h3><p class="sous">${esc(t.nom)}</p>
      <div class="recap"><div><span>Montant</span><b>${esc(eur(pl.montant))} par mois</b></div><div><span>Jour</span><b>le ${esc(pl.jour)} du mois</b></div>
      <div><span>Depuis le</span><b>${esc(dateFr(pl.debut))}</b></div><div><span>État</span><b>${actifP ? "actif · prochain " + esc(dateFr(prochaine(pl))) : "en pause depuis le " + esc(dateFr(pl.fin))}</b></div>
      <div><span>Exécutions</span><b>${esc(execs.length)} · ${esc(eur(execs.reduce((s, j) => s + j.montant, 0)))} investis</b></div></div>
      <div class="deux"><button class="valide sec" id="pPause">${actifP ? "Mettre en pause" : "Reprendre"}</button><button class="valide danger" id="pSup">Supprimer</button></div>`, f => {
      f.querySelector("#pPause").onclick = () => { if (actifP) pl.fin = aujourdHui(); else pf.plans.push({...pl, id: uid(), debut: plusJours(aujourdHui(), 1), fin: null}) && (pl.supprime = true);
        sauve(); fermeFiche(); rendu(); toast(actifP ? "Plan mis en pause" : "Plan repris"); };
      let arme = false;
      f.querySelector("#pSup").onclick = ev => { if (!arme) { arme = true; ev.target.textContent = "Toucher encore pour confirmer"; return; }
        if (!pl.fin || pl.fin > aujourdHui()) pl.fin = aujourdHui(); pl.supprime = true; sauve(); fermeFiche(); rendu(); toast("Plan supprimé (les achats déjà faits restent)"); };
    });
    return;
  }
  const f = fiche(`<h3>${logo(sym, true)}<span>Plan d'épargne</span></h3><p class="sous">${esc(t.nom)} · achat automatique chaque mois, sans frais</p>
    <div class="montant"><input id="oM" inputmode="decimal" placeholder="50" autocomplete="off"><b>€</b></div>
    <div class="puces" id="oP">${[25, 50, 100, 200].map(v => `<button data-v="${v}">${v} € / mois</button>`).join("")}</div>
    <label class="champ"><span>Jour d'exécution</span><select id="pJ"><option value="1">le 1er du mois</option><option value="2">le 2 du mois (comme Trade Republic)</option><option value="15">le 15 du mois</option><option value="16">le 16 du mois</option></select></label>
    <div class="puces" id="oQuand"><button data-q="auj" class="on">À partir de maintenant</button><button data-q="passe">Depuis une date passée</button></div>
    <label class="champ" id="oDateC" hidden><span>Premier mois du plan</span><input type="date" id="oDate" min="${esc(P.dates[(titre(sym) || {}).debut || 0])}" max="${esc(aujourdHui())}" value="${esc(ilYaAns(5))}"></label>
    <p class="msg info">L'argent du plan vient de l'extérieur (ton compte courant) : il s'ajoute à « Argent versé ». Les mois passés sont rejoués avec les vrais cours.</p>
    <button class="valide" id="oOk" disabled>Créer le plan</button>`);
  const inp = f.querySelector("#oM");
  const quand = brancheQuand(f, () => maj());
  const maj = () => { const m = lireMontant(inp.value); f.querySelector("#oOk").disabled = !(m >= 1); f.querySelector("#oOk").textContent = m >= 1 ? `Créer le plan de ${eur(m)} par mois` : "Créer le plan"; };
  inp.oninput = maj;
  f.querySelector("#oP").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; inp.value = b.dataset.v; maj(); };
  f.querySelector("#oOk").onclick = () => {
    const d = quand(), debut = d === aujourdHui() ? plusJours(d, 1) : d;
    pf.plans = pf.plans || []; pf.plans.push({id: uid(), sym, montant: lireMontant(inp.value), jour: Number(f.querySelector("#pJ").value), debut, fin: null});
    sauve(); fermeFiche(); rendu(); toast("Plan d'épargne créé");
  };
  setTimeout(() => inp.focus(), 380);
}

function ficheTransfert() {
  const pf = actif(); let sens = "depot";
  const f = fiche(`<h3>Transférer</h3><p class="sous">Ajoute ou retire de l'argent fictif sur « ${esc(pf.nom)} ».</p>
    <div class="puces" id="tS"><button data-s="depot" class="on">Verser</button><button data-s="retrait">Retirer</button></div>
    <div class="montant"><input id="oM" inputmode="decimal" placeholder="0" autocomplete="off"><b>€</b></div>
    <div class="puces" id="oP">${[100, 250, 500, 1000].map(v => `<button data-v="${v}">${v} €</button>`).join("")}</div>
    ${QUAND(P.dates[0])}<div id="oMsg"></div>
    <div class="recap"><div><span>Espèces actuelles</span><b>${esc(eur(UI.r?.especes || 0))}</b></div></div>
    <button class="valide" id="oOk" disabled>Verser</button>`);
  const inp = f.querySelector("#oM");
  const quand = brancheQuand(f, () => maj());
  const maj = () => { const m = lireMontant(inp.value); f.querySelector("#oOk").disabled = !(m > 0); f.querySelector("#oOk").textContent = (sens === "depot" ? "Verser" : "Retirer") + (m > 0 ? " " + eur(m) : ""); };
  f.querySelector("#tS").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; sens = b.dataset.s; f.querySelectorAll("#tS button").forEach(x => x.classList.toggle("on", x === b)); maj(); };
  inp.oninput = maj;
  f.querySelector("#oP").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; inp.value = b.dataset.v; maj(); };
  f.querySelector("#oOk").onclick = () => { const m = lireMontant(inp.value), d = quand();
    const err = ajouteOp(pf, {type: sens, date: d, montant: m});
    if (err) { f.querySelector("#oMsg").innerHTML = `<p class="msg err">Refusé : ${esc(err)}.</p>`; return; }
    fermeFiche(); rendu(); toast(`${sens === "depot" ? "Versement" : "Retrait"} de ${eur(m)} ${d === aujourdHui() ? "fait" : "simulé au " + dateFr(d)}`); };
  setTimeout(() => inp.focus(), 380);
}

function ficheOperation(k) {
  const pf = actif(), o = (pf.ops || [])[k]; if (!o) return;
  const t = o.sym ? titre(o.sym) : null, libs = {depot: "Dépôt", retrait: "Retrait", achat: "Achat", vente: "Vente"};
  const refus = UI.r?.refus.find(x => x.src === "op" && x.k === k);
  fiche(`<h3>${esc(libs[o.type])}${t ? " · " + esc(t.nom) : ""}</h3><p class="sous">${esc(dateFr(o.date))} · ${o.tout ? "tout" : esc(eur(o.montant))}</p>
    ${refus ? `<p class="msg err">Cette opération n'a pas pu se faire : ${esc(refus.motif)}.</p>` : `<p class="msg info">Annuler l'opération la retire de la simulation, comme si elle n'avait jamais eu lieu. Pratique pour corriger une erreur.</p>`}
    <button class="valide danger" id="xAnn">Annuler cette opération</button>`, f => {
    f.querySelector("#xAnn").onclick = () => { pf.ops.splice(k, 1); sauve(); fermeFiche(); rendu(); toast("Opération retirée"); };
  });
}

/* nouveau portefeuille : nom, modèle, départ (aujourd'hui ou dans le passé), montant, versement mensuel */
function ficheNouveau() {
  let modele = D.portefeuilles.length ? "monde" : "tr", quand = "auj";
  const DEPARTS = [["auj", "Aujourd'hui"], ["1", "Il y a 1 an"], ["5", "Il y a 5 ans"], ["10", "Il y a 10 ans"], ["date", "Autre date"]];
  const f = fiche(`<h3>Nouveau portefeuille</h3><p class="sous">Argent fictif. Tu pourras acheter et vendre ensuite comme tu veux.</p>
    <label class="champ"><span>Nom</span><input id="nNom" maxlength="40" value="${esc(D.portefeuilles.length ? "Portefeuille " + (D.portefeuilles.length + 1) : "Mon portefeuille")}"></label>
    <div class="modeles" id="nMod">${MODELES.map(m => `<button class="modele ${m.id === modele ? "on" : ""}" data-m="${m.id}"><b>${esc(m.nom)}</b><span>${esc(m.desc)}</span>${Object.keys(m.lignes).length ? `<span class="barre">${Object.entries(m.lignes).map(([s, w], i) => `<i style="flex:${w};background:${COULEURS[i % COULEURS.length]}" title="${esc((titre(s) || {}).nom || s)} ${w} %"></i>`).join("")}</span>` : ""}</button>`).join("")}</div>
    <label class="champ"><span>Montant de départ</span><input id="nMt" inputmode="decimal" value="1000"></label>
    <label class="champ"><span>Versement chaque mois (plan d'épargne, réparti comme le modèle)</span><input id="nMois" inputmode="decimal" value="${modele === "tr" ? "100" : "0"}"></label>
    <span class="champ" style="margin-bottom:0"><span>Départ</span></span>
    <div class="puces" id="nQ">${DEPARTS.map(([k, l]) => `<button data-q="${k}" class="${k === quand ? "on" : ""}">${l}</button>`).join("")}</div>
    <label class="champ" id="nDC" hidden><span>Date de départ</span><input type="date" id="nD" min="${esc(P.dates[0])}" max="${esc(aujourdHui())}" value="${esc(ilYaAns(3))}"></label>
    <div id="nMsg"></div>
    <button class="valide" id="nOk">Créer</button>`);
  f.querySelector("#nMod").onclick = ev => { const b = ev.target.closest("[data-m]"); if (!b) return; modele = b.dataset.m; f.querySelectorAll(".modele").forEach(x => x.classList.toggle("on", x === b)); apercu(); };
  f.querySelector("#nQ").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; quand = b.dataset.q; f.querySelectorAll("#nQ button").forEach(x => x.classList.toggle("on", x === b)); f.querySelector("#nDC").hidden = quand !== "date"; apercu(); };
  const dateDep = () => quand === "auj" ? aujourdHui() : quand === "date" ? (f.querySelector("#nD").value || aujourdHui()) : ilYaAns(Number(quand));
  const construit = () => {
    const m = MODELES.find(x => x.id === modele), d = dateDep(), mt = lireMontant(f.querySelector("#nMt").value), mois = lireMontant(f.querySelector("#nMois").value) || 0;
    const pf = {id: uid(), nom: f.querySelector("#nNom").value.trim() || "Portefeuille", cree: new Date().toISOString(), frais: 1, ops: [], plans: []};
    const notes = [], lignes = [];
    for (const [s, w] of Object.entries(m.lignes)) { const c = choisirTitre(s, d);
      if (!c) { notes.push(`${(titre(s) || {}).nom || s} n'existait pas encore : sa part reste en espèces`); continue; }
      if (c !== s) notes.push(`${(titre(s) || {}).nom || s} remplacé par ${titre(c).nom}, coté plus tôt`);
      lignes.push([c, w]); }
    if (mt > 0) pf.ops.push({type: "depot", date: d, montant: mt});
    const dispo = Math.max(0, mt - lignes.length * pf.frais);
    lignes.forEach(([s, w]) => { const a = Math.floor(dispo * w / 100 * 100) / 100; if (a >= 1) pf.ops.push({type: "achat", date: d, sym: s, montant: a}); });
    if (mois > 0) lignes.forEach(([s, w]) => { const a = Math.round(mois * w) / 100; if (a >= 1) pf.plans.push({id: uid(), sym: s, montant: a, jour: 1, debut: plusJours(d, 1), fin: null}); });
    if (mois > 0 && !lignes.length) notes.push("pas de plan d'épargne sans titre : choisis un modèle ou crée les plans ensuite");
    return {pf, notes, mt};
  };
  function apercu() {
    const {pf, notes, mt} = construit();
    let txt = notes.length ? notes.join(". ") + "." : "";
    if (dateDep() < aujourdHui() && mt > 0) { const r = M.simule(pf, P, aujourdHui());
      txt = `Aujourd'hui, ce portefeuille vaudrait ${eur(r.valeur)} pour ${eur(r.verse)} versés (${signe(r.gain)} €). ` + txt; }
    f.querySelector("#nMsg").innerHTML = txt ? `<p class="msg info">${esc(txt)}</p>` : "";
  }
  ["#nMt", "#nMois", "#nD"].forEach(s => f.querySelector(s).addEventListener("input", apercu));
  f.querySelector("#nOk").onclick = () => {
    const {pf, mt} = construit();
    if (!(mt >= 0)) { f.querySelector("#nMsg").innerHTML = `<p class="msg err">Montant de départ invalide.</p>`; return; }
    const r = M.simule(pf, P, aujourdHui()); pf.ops = pf.ops.filter((o, k) => !r.refus.some(x => x.src === "op" && x.k === k));
    D.portefeuilles.push(pf); D.actif = pf.id; sauve(); UI.per = "max"; fermeFiche(); rendu(); scrollTo(0, 0); toast(`« ${pf.nom} » créé`);
  };
  apercu();
}

function fichePortefeuilles() {
  const items = D.portefeuilles.map(pf => { const r = simuler(pf); return {pf, r}; });
  const total = items.reduce((s, x) => s + x.r.valeur, 0), verse = items.reduce((s, x) => s + x.r.verse, 0);
  const f = fiche(`<h3>Mes portefeuilles</h3><p class="sous">${esc(items.length)} portefeuille(s) · ${esc(eur(total))} au total · ${gainHtml(total - verse)} depuis le départ</p>
    ${items.map(({pf, r}) => `<button class="ligne" data-id="${esc(pf.id)}"><span class="logo Action" style="${pf.id === D.actif ? "background:var(--ink);color:var(--bg)" : ""}">${esc((pf.nom || "?").charAt(0).toUpperCase())}</span><span><div class="nom">${esc(pf.nom)}</div><div class="sous">${esc(eur(r.valeur))} · depuis le ${esc(dateFr(r.debut) || "-")}</div></span><span class="droite">${gainHtml(r.gain)}<small>${r.verse > 0 ? esc(pct(r.gain / r.verse * 100, 1)) : ""}</small></span></button>`).join("")}
    <button class="valide" id="pNouv">Nouveau portefeuille</button>`);
  f.querySelectorAll("[data-id]").forEach(b => b.onclick = () => { D.actif = b.dataset.id; sauve(); UI.per = "max"; fermeFiche(); rendu(); scrollTo(0, 0); });
  f.querySelector("#pNouv").onclick = ficheNouveau;
}

/* options : renommer, dupliquer, partager, frais, supprimer */
const encode = obj => { const b = new TextEncoder().encode(JSON.stringify(obj)); let s = ""; b.forEach(x => s += String.fromCharCode(x)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const decode = s => { const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/")); return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)))); };
const lienPartage = pfs => location.origin + location.pathname + "#importer=" + encode({v: 1, portefeuilles: pfs});
async function copie(txt, ok) {
  try { await navigator.clipboard.writeText(txt); toast(ok); }
  catch (e) { fiche(`<h3>Lien de partage</h3><p class="sous">Copie ce lien à la main, puis ouvre-le sur l'autre appareil.</p><label class="champ"><textarea readonly rows="5" style="width:100%;border-radius:14px;background:var(--bg);color:var(--ink);border:1px solid var(--line2);padding:10px;font:13px var(--mono)">${esc(txt)}</textarea></label>`, f => f.querySelector("textarea").select()); }
}
function ficheMenu() {
  const pf = actif();
  const f = fiche(`<h3>${esc(pf.nom)}</h3><p class="sous">Créé le ${esc(dateFr((pf.cree || "").slice(0, 10)))}. Gardé dans ce navigateur.</p>
    <label class="champ"><span>Nom</span><input id="mNom" maxlength="40" value="${esc(pf.nom)}"></label>
    <label class="champ"><span>Frais par ordre manuel (Trade Republic : 1 €)</span><input id="mFrais" inputmode="decimal" value="${esc(fr(Number.isFinite(pf.frais) ? pf.frais : 1))}"></label>
    <button class="valide" id="mOk">Enregistrer</button>
    <div class="deux"><button class="valide sec" id="mDup">Dupliquer</button><button class="valide sec" id="mPart">Copier le lien</button></div>
    <button class="valide sec" id="mTous">Copier le lien de tous mes portefeuilles</button>
    <p class="msg info">Le lien recopie tes portefeuilles sur un autre appareil : ouvre-le sur ton téléphone (ou ton PC) et ils s'ajoutent.</p>
    <button class="valide danger" id="mSup">Supprimer ce portefeuille</button>`);
  f.querySelector("#mOk").onclick = () => { pf.nom = f.querySelector("#mNom").value.trim() || pf.nom; const fr0 = lireMontant(f.querySelector("#mFrais").value); if (fr0 >= 0 && fr0 <= 50) pf.frais = fr0; sauve(); fermeFiche(); rendu(); toast("Enregistré"); };
  f.querySelector("#mDup").onclick = () => { const c = JSON.parse(JSON.stringify(pf)); c.id = uid(); c.nom = pf.nom + " (copie)"; c.cree = new Date().toISOString(); D.portefeuilles.push(c); D.actif = c.id; sauve(); fermeFiche(); rendu(); toast("Copie créée"); };
  f.querySelector("#mPart").onclick = () => copie(lienPartage([pf]), "Lien copié");
  f.querySelector("#mTous").onclick = () => copie(lienPartage(D.portefeuilles), "Lien de tous les portefeuilles copié");
  let arme = false;
  f.querySelector("#mSup").onclick = ev => { if (!arme) { arme = true; ev.target.textContent = "Toucher encore pour supprimer définitivement"; return; }
    D.portefeuilles = D.portefeuilles.filter(x => x.id !== pf.id); D.actif = D.portefeuilles[0]?.id || null; sauve(); fermeFiche(); rendu(); toast("Portefeuille supprimé"); };
}
function importeDepuisLien() {
  const m = location.hash.match(/^#importer=([\w-]+)/); if (!m) return;
  history.replaceState(null, "", location.pathname + location.search);
  try {
    const d = decode(m[1]), pfs = (d.portefeuilles || []).filter(p => p && Array.isArray(p.ops));
    let k = 0;
    for (const p of pfs) { const existe = D.portefeuilles.find(x => x.id === p.id);
      if (existe && JSON.stringify(existe) === JSON.stringify(p)) continue;
      const c = {...p, id: existe ? uid() : p.id || uid(), nom: existe ? p.nom + " (importé)" : p.nom}; D.portefeuilles.push(c); D.actif = c.id; k++; }
    sauve(); setTimeout(() => toast(k ? `${k} portefeuille(s) ajouté(s)` : "Ces portefeuilles sont déjà là"), 300);
  } catch (e) { setTimeout(() => toast("Lien de partage illisible"), 300); }
}

$("bRech").onclick = ficheRecherche;
$("bTransf").onclick = ficheTransfert;

/* ---------- cours ---------- */
async function chargePrix() {
  let js = null;
  try { const r = await fetch(URL_PRIX + (URL_PRIX.includes("?") ? "&" : "?") + "t=" + Math.floor(Date.now() / 300000), {cache: "no-store"}); if (r.ok) js = await r.json(); else erreurPrix = `Fichier des cours introuvable (HTTP ${r.status}).`; } catch (e) { erreurPrix = "Pas de réseau ?"; }
  if (!js && !local) { try { const r = await fetch(URL_API, {headers: {Accept: "application/vnd.github.raw+json"}}); if (r.ok) js = await r.json(); } catch (e) {} }
  if (js && Array.isArray(js.dates) && js.titres) {
    const neuf = !P || P.maj !== js.maj; P = js; erreurPrix = "";
    if (neuf) rendu();
  } else if (!P) rendu();
}
importeDepuisLien();
rendu();
chargePrix();
setInterval(chargePrix, 15 * 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) chargePrix(); });
if ("serviceWorker" in navigator && (location.protocol === "https:" || local)) navigator.serviceWorker.register("sw.js").catch(() => {});
window.PB_BOURSE = {get P() { return P; }, D, simuler};
})();
