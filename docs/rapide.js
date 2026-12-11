/* Bot Polymarket rapide : la page « Rapide » du tableau de bord (lecture seule, argent fictif).
   Données du bot : branche data-rapide (state_rapide.json), relue toutes les 8 s.
   En direct dans le navigateur : prix des cryptos (WebSocket Kraken) et carnets Polymarket (CLOB) quand ils
   répondent ; la probabilité estimée est recalculée ici avec la même formule que le bot (rapide/modele.py).
   Direction : app/DIRECTION.md. Accent bleu glacier = le bot ; sable = le hasard ; vert / rouge = gain / perte. */
(() => {
"use strict";
const surPages = location.hostname.endsWith("github.io");
const OWNER = surPages ? location.hostname.split(".")[0] : "vapen69";
const REPO = surPages ? (location.pathname.split("/")[1] || "Paper-bot") : "Paper-bot";
const RAW = `https://raw.githubusercontent.com/${OWNER}/${REPO}/data-rapide/state_rapide.json`;
const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents/state_rapide.json?ref=data-rapide`;
const WF = f => `https://github.com/${OWNER}/${REPO}/actions/workflows/${f}`;
const CLOB = "https://clob.polymarket.com";
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SOURCE = window.PB_RAPIDE_SOURCE || null;          // pour les essais hors ligne : fonction qui renvoie un état

/* ---------- outils ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const n = v => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fr = (v, d = 2) => n(v).toLocaleString("fr-FR", {minimumFractionDigits: d, maximumFractionDigits: d});
const usd = (v, d = 2) => fr(v, d) + " $";
const sgn = (v, d = 2) => (n(v) >= 0 ? "+" : "−") + fr(Math.abs(n(v)), d);
const cents = p => fr(n(p) * 100, 0) + " c";
const pc = (p, d = 0) => fr(n(p) * 100, d) + " %";
const hms = t => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleTimeString("fr-FR", {hour: "2-digit", minute: "2-digit", second: "2-digit"}); };
const ts = iso => Date.parse(iso) || 0;
const prixFmt = p => p >= 1000 ? fr(p, 0) : p >= 10 ? fr(p, 2) : p >= 1 ? fr(p, 3) : fr(p, 4);
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; };
const SIGLE = {btc: "BTC", eth: "ETH", sol: "SOL", xrp: "XRP", doge: "DOGE", bnb: "BNB", hype: "HYPE"};
const KRAKEN = {btc: "BTC/USD", eth: "ETH/USD", sol: "SOL/USD", xrp: "XRP/USD", doge: "DOGE/USD", bnb: "BNB/USD", hype: "HYPE/USD"};
const LIB = {achat: "Achat", revente: "Revente", gagne: "Gagné", perdu: "Perdu"};

/* ---------- même modèle que rapide/modele.py ---------- */
function erf(x) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
const phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
function probaHausse(ref, prix, reste, sigma) {
  if (!(ref > 0) || !(prix > 0) || !(sigma > 0)) return null;
  const x = Math.log(prix / ref), w = 60; reste = Math.max(0, reste);
  const v = (reste >= w ? sigma * sigma * (reste - w + w / 3) : sigma * sigma * reste ** 3 / (3 * w * w)) + 0.0004 ** 2;
  return Math.min(0.98, Math.max(0.02, phi(x / Math.sqrt(v))));
}

/* ---------- état ---------- */
let filtre = "5m", S = null, vuTrades = new Set(), premier = true, fileTrades = [], lienCarnet = true, echecsCarnet = 0;
const spots = {}, carnets = {}, cartes = new Map();

async function lireEtat() {
  if (SOURCE) return SOURCE();
  for (const u of [RAW + "?t=" + Date.now(), API]) {
    try { const r = await fetch(u, {cache: "no-store", headers: u === API ? {Accept: "application/vnd.github.raw+json"} : {}}); if (r.ok) return await r.json(); } catch (e) {}
  }
  return null;
}

/* ---------- squelette ---------- */
const app = $("app");
app.innerHTML = `<div class="wrap">
  <div class="top"><nav class="switch" aria-label="Choix de la vue"><span class="glis" id="glis"></span><a href="accueil.html"><i></i>Accueil</a><a href="index.html"><i></i>Crypto</a><a href="poly.html"><i></i><span>Poly<span class="long">market</span></span></a><a href="bourse.html"><i></i>Bourse</a><a href="rapide.html" class="on" aria-current="page"><i></i>Rapide</a></nav></div>
  <header><h1>Bot rapide <em>Polymarket · 5 et 15 min</em></h1><span class="pill" id="statut">…</span></header>
  <p class="etiquette"><b>Pour le plaisir.</b> Stratégie non validée, argent fictif, aucun ordre réel. Simulation honnête : vrais carnets, frais officiels.</p>
  <section class="hero">
    <div class="lab"><span>Valeur du bot</span><span class="live"><span class="dot" id="dot"></span><span id="fraicheur">…</span></span></div>
    <div><div class="big num" id="valeur">–</div><div class="delta" id="delta"></div></div>
    <div class="duel" id="duel"></div>
  </section>
  <div class="courbe"><canvas id="cv" aria-label="Courbe de la valeur du bot et du hasard"></canvas><div class="legende"><span class="lb">Bot</span><span class="lh">Le hasard (même mises, côté tiré au sort)</span></div></div>
  <div class="kpis" id="kpis"></div>
  <section class="card"><h2>Sur le grill <span id="grillInfo"></span></h2><div class="filtre" role="tablist"><button data-f="5m" class="on" role="tab">5 min</button><button data-f="15m" role="tab">15 min</button></div><p class="lire"><span><i class="lm"></i>prix du marché pour Up</span><span><i class="lb"></i>estimation du bot</span><span><i class="lt"></i>l'écart qu'il chasse</span></p><div class="grill" id="grill"><p class="vide">Le bot cherche les marchés en cours…</p></div></section>
  <section class="card"><h2>Fil des trades <span id="filInfo">en différé d'environ 30 s</span></h2><ol class="fil" id="fil"><li class="vide">Aucun trade pour l'instant.</li></ol></section>
  <section class="card"><h2>Fenêtres terminées <span id="fenInfo"></span></h2><div class="fen" id="fen"></div><p class="note" id="fenNote"></p></section>
  <section class="card explic"><h2>Comment il joue</h2>
    <p>Polymarket ouvre toutes les 5 et 15 minutes un pari « la crypto finira-t-elle plus haut qu'au début ? » pour Bitcoin, Ethereum, Solana, XRP, Dogecoin, BNB et Hyperliquid. Le bot compare le prix réel de la crypto au prix de départ et calcule une probabilité. Si le marché vend la bonne réponse au moins 5 centimes moins cher que cette probabilité (frais déduits), il achète 4 % de sa valeur. Si le marché lui rachète plus cher que ce qu'il estime, il revend avant la fin. Sinon il attend le résultat officiel.</p>
    <p>Chaque achat est simulé sur le vrai carnet d'ordres, relu après une latence, avec les frais taker officiels (parts x taux x p x (1 - p), taux lu sur chaque marché : 5 % pour Bitcoin, 1 % pour les autres). Le hasard fait les mêmes mises au même moment sur un côté tiré au sort.</p>
    <p class="cmd">Commandes : onglet Actions du dépôt, <a href="${WF("commande_rapide.yml")}" target="_blank" rel="noopener">Commande bot rapide</a>, Run workflow, puis pause, reprendre, tout_vendre ou reinitialiser.</p>
  </section>
</div>`;
function placeGlis() { const a = document.querySelector(".switch a.on"), g = $("glis"); if (a && g) { g.style.left = a.offsetLeft + "px"; g.style.width = a.offsetWidth + "px"; } }
document.querySelectorAll(".filtre button").forEach(b => b.onclick = () => { filtre = b.dataset.f; document.querySelectorAll(".filtre button").forEach(x => x.classList.toggle("on", x === b)); rendreGrill(); });
placeGlis(); addEventListener("resize", () => { placeGlis(); dessinerCourbe(true); }); document.fonts?.ready?.then(placeGlis);

/* Nombre qui défile vers sa nouvelle valeur ; ce qui vient de bouger prend la couleur du sens puis revient au neutre. */
function compteur(el, cible, fmt, halo) {
  if (!el) return;
  const depart = el._v; el._v = cible;
  if (depart == null || calme || Math.abs(cible - depart) < 1e-9) { el.innerHTML = fmt(cible); return; }
  if (halo && Math.abs(cible - depart) >= 0.01) { el.classList.remove("monte", "baisse"); void el.offsetWidth; el.classList.add(cible > depart ? "monte" : "baisse"); clearTimeout(el._h); el._h = setTimeout(() => el.classList.remove("monte", "baisse"), 500); }
  const t0 = performance.now(), dur = 700; cancelAnimationFrame(el._raf);
  const pas = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.innerHTML = fmt(depart + (cible - depart) * e); if (k < 1) el._raf = requestAnimationFrame(pas); };
  el._raf = requestAnimationFrame(pas);
}

/* ---------- valeur, duel, indicateurs ---------- */
function valeurLive() {
  if (!S) return 0;
  let v = n(S.cash);
  for (const p of Object.values(S.positions || {})) v += n(p.parts) * prixPosition(p);
  return v;
}
function prixPosition(p) {
  const c = carnets[p.jeton];
  if (c && c.bid != null && c.ask != null && c.ask - c.bid <= 0.10 && Date.now() < n(p.fin) * 1000) return (c.bid + c.ask) / 2;
  return n(p.dernier_prix);
}

function rendreChiffres() {
  if (!S) return;
  const v = valeurLive(), dep = n(S.capital_depart) || 100, h = n(S.hasard?.valeur) || dep;
  compteur($("valeur"), v, x => fr(x, 2) + "<small> $</small>", true);
  const d = v - dep;
  $("delta").innerHTML = `<span class="${d >= 0 ? "up" : "down"}">${sgn(d)} $ (${sgn(d / dep * 100, 1)} %)</span> <span class="mute">depuis le départ</span>`;
  document.documentElement.style.setProperty("--glow", d >= 0 ? "61,220,138" : "255,107,94");
  const ecart = v - h;
  $("duel").innerHTML = `<div class="vs"><span class="mute">Le hasard</span><b class="num ref">${usd(h)}</b></div><div class="vs"><span class="mute">Bot moins hasard</span><b class="num ${ecart >= 0 ? "up" : "down"}">${sgn(ecart)} $</b></div>`;
  const st = S.stats || {}, regles = n(st.gagnes) + n(st.perdus);
  const k = [
    ["Trades", fr(n(st.achats) + n(st.reventes) + regles, 0), `${fr(st.achats, 0)} achats · ${fr(st.reventes, 0)} reventes`],
    ["Gagnés", regles ? pc(n(st.gagnes) / regles) : "–", `${fr(st.gagnes, 0)} gagnés · ${fr(st.perdus, 0)} perdus`],
    ["Frais payés", usd(st.frais), `volume ${usd(st.volume, 0)}`, "frais"],
    ["Gain hors frais", sgn(st.pnl_hors_frais) + " $", `après frais ${sgn(st.pnl_realise)} $`, n(st.pnl_hors_frais) >= 0 ? "up" : "down"],
    ["Modèle juste", n(st.modele_total) ? pc(n(st.modele_justes) / n(st.modele_total)) : "–", `${fr(st.modele_total, 0)} fenêtres jugées`],
  ];
  const kp = $("kpis");
  if (!kp.children.length) kp.innerHTML = k.map((x, i) => `<div class="kpi" style="--d:${(i * 60 + hash(x[0]) * 40) | 0}ms"><span>${x[0]}</span><b class="num"></b><small></small></div>`).join("");
  k.forEach((x, i) => { const el = kp.children[i]; const b = el.querySelector("b"); if (b.textContent !== x[1]) { b.textContent = x[1]; if (!premier && !calme) { el.classList.remove("bouge"); void el.offsetWidth; el.classList.add("bouge"); } }
    b.className = "num " + (x[3] || ""); el.querySelector("small").textContent = x[2]; });
}

function rendreStatut() {
  const age = (Date.now() - ts(S?.maj)) / 1000, enDirect = S && age < 150;
  const pill = $("statut"), st = S?.statut || "…";
  const lib = {actif: "En jeu", pause: "En pause", "coupe-circuit": "Coupe-circuit", liquidation: "Vend tout"}[st] || st;
  pill.className = "pill " + (enDirect ? (st === "actif" ? "actif" : st) : "pause");
  pill.textContent = S ? (enDirect ? lib : "Bot arrêté ?") : "En attente";
  $("dot").className = "dot" + (enDirect ? " on" : "");
  $("fraicheur").textContent = !S ? "en attente de la première publication" : age < 60 ? `mis à jour il y a ${Math.max(1, Math.round(age))} s` : `mis à jour il y a ${Math.round(age / 60)} min`;
}

/* ---------- courbe ---------- */
const CV = $("cv"), ctx = CV.getContext("2d");
let ech = null;   // échelle verticale animée
function points() {
  const c = (S?.courbe || []).map(p => [ts(p.t), n(p.v), n(p.h)]).filter(p => p[0]);
  if (S) c.push([Date.now(), valeurLive(), n(S.hasard?.valeur)]);
  return c;
}
function dessinerCourbe(force) {
  const r = CV.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  if (CV.width !== Math.round(r.width * dpr) || CV.height !== Math.round(r.height * dpr)) { CV.width = Math.round(r.width * dpr); CV.height = Math.round(r.height * dpr); }
  const W = CV.width, H = CV.height; ctx.clearRect(0, 0, W, H);
  const pts = points(); if (pts.length < 2) return;
  const t0 = pts[0][0], t1 = pts[pts.length - 1][0];
  let lo = Infinity, hi = -Infinity; for (const p of pts) { lo = Math.min(lo, p[1], p[2]); hi = Math.max(hi, p[1], p[2]); }
  const dep = n(S.capital_depart) || 100; lo = Math.min(lo, dep); hi = Math.max(hi, dep);
  const marge = Math.max(0.5, (hi - lo) * 0.15); lo -= marge; hi += marge;
  if (!ech || force || calme) ech = {lo, hi}; else { ech.lo += (lo - ech.lo) * 0.08; ech.hi += (hi - ech.hi) * 0.08; }
  const pad = 6 * dpr, X = t => pad + (W - 2 * pad - 10 * dpr) * (t1 > t0 ? (t - t0) / (t1 - t0) : 1), Y = v => H - pad - (H - 2 * pad) * (v - ech.lo) / (ech.hi - ech.lo || 1);
  // ligne du départ
  ctx.strokeStyle = "rgba(125,149,140,.35)"; ctx.setLineDash([2 * dpr, 4 * dpr]); ctx.lineWidth = dpr; ctx.beginPath(); ctx.moveTo(0, Y(dep)); ctx.lineTo(W, Y(dep)); ctx.stroke();
  // hasard
  ctx.strokeStyle = "rgba(201,180,138,.75)"; ctx.setLineDash([5 * dpr, 4 * dpr]); ctx.lineWidth = 1.4 * dpr; ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(X(p[0]), Y(p[2])) : ctx.moveTo(X(p[0]), Y(p[2]))); ctx.stroke(); ctx.setLineDash([]);
  // bot : aire douce puis ligne
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(124,196,255,.22)"); g.addColorStop(1, "rgba(124,196,255,0)");
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1]))); ctx.lineTo(X(t1), H); ctx.lineTo(X(t0), H); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = "#7cc4ff"; ctx.lineWidth = 2 * dpr; ctx.lineJoin = "round"; ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1]))); ctx.stroke();
  // point en direct : il pulse seulement si le bot publie vraiment
  const last = pts[pts.length - 1], x = X(last[0]), y = Y(last[1]);
  const vivant = (Date.now() - ts(S.maj)) < 150000, k = vivant && !calme ? (Date.now() % 1600) / 1600 : 1;
  if (vivant) { ctx.fillStyle = `rgba(124,196,255,${0.35 * (1 - k)})`; ctx.beginPath(); ctx.arc(x, y, (4 + 10 * k) * dpr, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#7cc4ff"; ctx.beginPath(); ctx.arc(x, y, 3.5 * dpr, 0, 7); ctx.fill();
}

/* ---------- marchés en cours ---------- */
function proba(m) {
  const reste = (ts(m.fin) - Date.now()) / 1000, sp = spots[m.actif]?.p;
  const vif = sp && Date.now() - spots[m.actif].t < 15000;
  const p = vif ? probaHausse(n(m.ref), sp, reste, n(m.sigma)) : null;
  return {p: p ?? m.p_up, spot: vif ? sp : m.spot, vif: !!(vif && p != null), reste};
}
function cotes(m) {
  const u = carnets[m.jetons?.[0]], d = carnets[m.jetons?.[1]];
  return {up: u && Date.now() - u.t < 20000 ? u : m.up, down: d && Date.now() - d.t < 20000 ? d : m.down, vif: !!(u && Date.now() - u.t < 20000)};
}
function rendreGrill() {
  const g = $("grill"), tous = (S?.marches || []).filter(m => ts(m.fin) > Date.now() - 1000), liste = tous.filter(m => m.duree === filtre);
  const vus = new Set();
  if (!liste.length) { g.innerHTML = `<p class="vide">${tous.length ? `Pas de marché ${filtre === "5m" ? "5 min" : "15 min"} publié en ce moment : regarde l'autre onglet.` : "Aucun marché en cours pour l'instant."}</p>`; cartes.clear(); return; }
  g.querySelector(".vide")?.remove();
  liste.forEach((m, i) => {
    vus.add(m.slug);
    let c = cartes.get(m.slug);
    if (!c) {
      c = document.createElement("article"); c.className = "mk entre"; c.style.setProperty("--d", ((i * 45 + hash(m.slug) * 60) | 0) + "ms");
      c.innerHTML = `<div class="mh"><span class="sig ${esc(m.actif)}">${esc(SIGLE[m.actif] || m.actif)}</span><div class="mn"><b>${esc(m.nom)}</b><small>${m.duree === "5m" ? "5 min" : "15 min"} · frais ${fr(n(m.frais_taux) * 100, 0)} %</small></div>
        <div class="chrono"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5" class="fond"/><circle cx="18" cy="18" r="15.5" class="arc" pathLength="100"/></svg><span class="num"></span></div></div>
        <div class="px"><span>Départ <b class="num ref0"></b></span><span>Maintenant <b class="num now"></b></span><span class="num ecart"></span></div>
        <div class="jauge"><div class="marche"></div><div class="trou"></div><div class="bot"><i></i><span class="num"></span></div><span class="g0">Down</span><span class="g1">Up</span></div>
        <div class="mb"><span class="cote"></span><span class="pos"></span></div>`;
      g.appendChild(c); cartes.set(m.slug, c);
      if (!calme) requestAnimationFrame(() => requestAnimationFrame(() => c.classList.remove("entre"))); else c.classList.remove("entre");
    }
    c._m = m; c.style.order = String(i);
  });
  for (const [s, c] of cartes) if (!vus.has(s)) { cartes.delete(s); c.classList.add("sort"); setTimeout(() => c.remove(), calme ? 0 : 420); }
  $("grillInfo").textContent = `${tous.length} marchés · ${Object.keys(S.positions || {}).length} position(s)`;
  document.querySelectorAll(".filtre button").forEach(b => { const k = Object.values(S.positions || {}).filter(p => p.duree === b.dataset.f).length; b.dataset.n = k ? String(k) : ""; });
}
function animerGrill() {
  for (const c of cartes.values()) {
    const m = c._m; if (!m) continue;
    const pr = proba(m), co = cotes(m), duree = m.duree === "5m" ? 300 : 900;
    const frac = Math.max(0, Math.min(1, pr.reste / duree));
    c.querySelector(".arc").style.strokeDashoffset = String(100 - frac * 100);
    c.querySelector(".chrono").classList.toggle("fin", pr.reste < 30);
    c.querySelector(".chrono span").textContent = mmss(pr.reste);
    c.querySelector(".ref0").textContent = m.ref ? prixFmt(n(m.ref)) : "…";
    c.querySelector(".now").textContent = pr.spot ? prixFmt(n(pr.spot)) : "…";
    const e = m.ref && pr.spot ? (n(pr.spot) / n(m.ref) - 1) * 100 : null, ec = c.querySelector(".ecart");
    ec.textContent = e == null ? "" : (e >= 0 ? "▲ " : "▼ ") + fr(Math.abs(e), 3) + " %"; ec.className = "num ecart " + (e == null ? "" : e >= 0 ? "up" : "down");
    // jauge : bande du marché (prix acheteur à vendeur du Up) et repère du bot
    const b = co.up?.bid, a = co.up?.ask, mk = c.querySelector(".marche"), bot = c.querySelector(".bot"), trou = c.querySelector(".trou");
    if (b != null && a != null) { mk.style.left = n(b) * 100 + "%"; mk.style.width = Math.max(0.8, (n(a) - n(b)) * 100) + "%"; mk.hidden = false; } else mk.hidden = true;
    if (pr.p != null) {
      c._p = c._p == null || calme ? pr.p : c._p + (pr.p - c._p) * 0.18;     // le repère glisse, il ne saute pas
      bot.style.left = c._p * 100 + "%"; bot.hidden = false; bot.querySelector("span").textContent = "bot " + pc(c._p);
      bot.classList.toggle("droite", c._p > 0.8); bot.classList.toggle("gauche", c._p < 0.2);
      // l'écart que le bot cherche : entre son estimation et le prix du marché
      const mid = b != null && a != null ? (n(a) + n(b)) / 2 : null;
      if (mid != null) { const lo = Math.min(mid, c._p), hi = Math.max(mid, c._p); trou.style.left = lo * 100 + "%"; trou.style.width = (hi - lo) * 100 + "%"; trou.classList.toggle("fort", hi - lo >= 0.05); trou.hidden = false; } else trou.hidden = true;
    } else bot.hidden = true;
    c.querySelector(".cote").innerHTML = co.up?.ask != null ? `Up <b class="num">${cents(co.up.ask)}</b> · Down <b class="num">${cents(co.down?.ask)}</b>${co.vif ? ' <i class="vif" title="carnet lu en direct"></i>' : ""}` : "carnet…";
    const pos = Object.values(S.positions || {}).filter(p => p.slug === m.slug);
    const ps = c.querySelector(".pos");
    if (pos.length) {
      const p = pos[0], val = n(p.parts) * prixPosition(p), pnl = val - n(p.cout) - n(p.frais);
      ps.innerHTML = `<span class="tag">${p.cote ? "Down" : "Up"} ${fr(p.parts, 1)} parts</span> <b class="num ${pnl >= 0 ? "up" : "down"}">${sgn(pnl)} $</b>`;
      c.classList.add("tenu");
    } else { ps.innerHTML = m.entrees ? `<span class="mute">déjà joué</span>` : ""; c.classList.remove("tenu"); }
  }
}

/* ---------- fil des trades ---------- */
function ligneTrade(t) {
  const li = document.createElement("li");
  li.className = "tr " + t.type;
  const marche = `${esc(SIGLE[t.actif] || t.actif)} ${t.duree === "5m" ? "5 min" : "15 min"}`;
  let detail;
  if (t.type === "achat") detail = `${fr(t.parts, 1)} parts ${esc(t.cote)} à ${cents(t.prix)} · estimé ${pc(t.proba)} · frais ${usd(t.frais, 3)}`;
  else if (t.type === "revente") detail = `${fr(t.parts, 1)} parts ${esc(t.cote)} revendues ${cents(t.prix)} · frais ${usd(t.frais, 3)}`;
  else detail = `${esc(t.cote)} · résultat ${esc(t.issue || "")} · ${fr(t.parts, 1)} parts`;
  const somme = t.type === "achat" ? `<b class="num">−${fr(t.montant, 2)} $</b>` : `<b class="num ${n(t.pnl) >= 0 ? "up" : "down"}">${sgn(t.pnl)} $</b>`;
  li.innerHTML = `<span class="ty">${LIB[t.type] || esc(t.type)}</span><div class="td"><b>${marche}</b><small>${detail}</small></div><div class="tm">${somme}<small class="num">${hms(t.t)}</small></div>`;
  return li;
}
function recevoirTrades() {
  const tr = S?.trades || [], fil = $("fil");
  if (premier) {
    fil.innerHTML = "";
    tr.slice(innerWidth < 600 ? -12 : -25).reverse().forEach(t => fil.appendChild(ligneTrade(t)));
    tr.forEach(t => vuTrades.add(t.t + t.slug + t.type + t.parts));
    if (!tr.length) fil.innerHTML = `<li class="vide">Aucun trade pour l'instant : le bot attend un écart d'au moins 5 centimes.</li>`;
    return;
  }
  for (const t of tr) { const k = t.t + t.slug + t.type + t.parts; if (!vuTrades.has(k)) { vuTrades.add(k); fileTrades.push(t); } }
}
let prochainTrade = 0;
function deverserTrades(now) {
  if (!fileTrades.length || now < prochainTrade) return;
  const t = fileTrades.shift(), fil = $("fil");
  fil.querySelector(".vide")?.remove();
  const li = ligneTrade(t); if (!calme) li.classList.add("arrive");
  fil.prepend(li);
  if (!calme) requestAnimationFrame(() => requestAnimationFrame(() => li.classList.remove("arrive")));
  while (fil.children.length > (innerWidth < 600 ? 12 : 25)) fil.lastElementChild.remove();
  // les trades arrivés ensemble se rejouent un par un, pour qu'on les voie passer
  prochainTrade = now + Math.max(350, Math.min(1400, 9000 / (fileTrades.length + 1)));
  const v = $("valeur"); if (t.type !== "achat") { v.classList.remove("monte", "baisse"); void v.offsetWidth; v.classList.add(n(t.pnl) >= 0 ? "monte" : "baisse"); setTimeout(() => v.classList.remove("monte", "baisse"), 500); }
}

/* ---------- fenêtres terminées ---------- */
function rendreFenetres() {
  const f = (S?.fenetres_reglees || []).slice(-60), el = $("fen");
  el.innerHTML = f.map(x => { const cl = x.joue ? (n(x.pnl) > 0 ? "g" : "p") : "nj"; const juste = x.p_up != null && x.issue && ((n(x.p_up) >= 0.5) === (x.issue === "Up"));
    return `<i class="${cl}${juste ? " juste" : ""}" title="${esc(SIGLE[x.actif] || x.actif)} ${x.duree === "5m" ? "5 min" : "15 min"} · ${esc(x.issue)}${x.joue ? " · " + sgn(x.pnl) + " $" : ""}">${x.issue === "Up" ? "▲" : x.issue === "Down" ? "▼" : "?"}</i>`; }).join("");
  const jouees = f.filter(x => x.joue).length;
  $("fenInfo").textContent = f.length ? `${f.length} dernières · ${jouees} jouées` : "";
  $("fenNote").textContent = f.length ? "Plein vert : jouée et gagnée. Plein rouge : jouée et perdue. Contour : pas jouée. Flèche bleue : le modèle avait vu juste 30 s avant la fin." : "Les premières fenêtres apparaîtront après leur résultat officiel.";
}

/* ---------- direct : prix (Kraken) et carnets (Polymarket) ---------- */
function brancherKraken() {
  let ws;
  try { ws = new WebSocket("wss://ws.kraken.com/v2"); } catch (e) { return; }
  ws.onopen = () => Object.values(KRAKEN).forEach(s => ws.send(JSON.stringify({method: "subscribe", params: {channel: "ticker", symbol: [s]}})));
  ws.onmessage = ev => { try { const d = JSON.parse(ev.data); if (d.channel !== "ticker") return;
    for (const x of d.data || []) { const a = Object.keys(KRAKEN).find(k => KRAKEN[k] === x.symbol); if (a && x.bid && x.ask) spots[a] = {p: (x.bid + x.ask) / 2, t: Date.now()}; } } catch (e) {} };
  ws.onclose = () => setTimeout(brancherKraken, 5000);
}
async function lireCarnets() {
  if (!lienCarnet || !S?.marches?.length || document.hidden) return;
  const jetons = S.marches.flatMap(m => m.jetons || []);
  try {
    const r = await fetch(CLOB + "/books", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(jetons.map(j => ({token_id: j})))});
    if (!r.ok) throw new Error(r.status);
    const lot = await r.json(), t = Date.now();
    for (const b of lot || []) {
      const bids = (b.bids || []).map(x => +x.price).filter(Number.isFinite), asks = (b.asks || []).map(x => +x.price).filter(Number.isFinite);
      carnets[b.asset_id] = {bid: bids.length ? Math.max(...bids) : null, ask: asks.length ? Math.min(...asks) : null, t};
    }
    echecsCarnet = 0;
  } catch (e) { if (++echecsCarnet >= 3) lienCarnet = false; }       // Polymarket injoignable d'ici : on garde les prix publiés par le bot
}

/* ---------- boucles ---------- */
async function rafraichir() {
  const e = await lireEtat();
  if (e && e.maj && (!S || e.maj !== S.maj)) {
    S = e; recevoirTrades(); rendreGrill(); rendreFenetres();
    if (premier) { premier = false; dessinerCourbe(true); }
  }
  rendreStatut(); rendreChiffres();
  if (!S) $("grill").innerHTML = `<p class="vide">Le bot n'a encore rien publié. Il démarre avec le workflow <a href="${WF("rapide.yml")}" target="_blank" rel="noopener">Bot Polymarket rapide</a> ; reviens dans une minute.</p>`;
}
let dernierLent = 0;
function boucle(now) {
  if (S) {
    animerGrill(); deverserTrades(now); dessinerCourbe(false);
    if (now - dernierLent > 1000) { dernierLent = now; rendreChiffres(); rendreStatut(); }
  }
  requestAnimationFrame(boucle);
}
rafraichir(); setInterval(rafraichir, 8000);
setInterval(lireCarnets, 4000);
if (!SOURCE) brancherKraken();
requestAnimationFrame(boucle);
})();
