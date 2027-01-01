"use strict";
/* ===== Tarjetas (flashcards) ===== depende de: store.js, data.js ===== */

let deckKey = Object.keys(DECKS)[0];
let order = [];
let pos = 0;
let flipped = false;
let deckSubject = "all";
let deckBlock = "all";
let deckTipo = "all";   // (29-09) «conceptos» | «frases» (barajas con tipo:"frases")
let deckTema = "all";   // (12-10) 1.º: desplegable por tema (ámbito)
const known = store.get("aula-known", {});   // (v205) restaurada: la borró c88748f5 y «Ya la sé»/progreso dejaron de funcionar
/* (31-12-2026) la marca va con el identificador fijo de la tarjeta (4.º dato, tools/tarjetas_id.js) y no con su posición: si se insertaba una
   tarjeta, la marca pasaba a otra. Lo guardado por posición («baraja:3») se convierte una vez; lo de otras webs, que comparten este almacén, no se toca */
const claveTarjeta = (k, i) => { const c = DECKS[k].cards[i]; return k + (c[3] || ":" + i); };   // sin identificador (un data.js viejo en la caché), la clave de siempre: así no se pierde la marca
(function(){
  let cambia = false;
  Object.keys(known).forEach(v => {
    const m = /^(.+):(\d+)$/.exec(v); if (!m || !DECKS[m[1]] || !(DECKS[m[1]].cards[m[2]] || [])[3]) return;   // la carta aún no trae identificador: no se toca
    if (known[v]) known[claveTarjeta(m[1], +m[2])] = true;
    delete known[v]; cambia = true;
  });
  if (cambia) store.set("aula-known", known);
})();

const cardEl = document.getElementById("card");

const DECK_SUBJECTS = { fil: "الفلسفة 1", hf: "تاريخ الفلسفة", ipc: "التفكير النقدي", mat: "Matemáticas I", bio: "Biología", psi: "Psicología 2.º" };   // (05-12) psi: solo web local   // (01-11) mat y bio: Refuerzos
const DECK_EPOCAS = { ant: "القديمة", med: "الوسيطة", mod: "الحديثة", ilu: "الأنوار", con: "المعاصرة" };
/* (12-10) criterio del profesor: en 1.º Tarjetas se elige PRIMERO el tema en un desplegable (no una fila de
   veinte barajas); cada tema del curso es su ámbito. En HF y en la web local no hay desplegable (27 temas: demasiados).
   EDITABLE: una baraja nueva de 1.º se apunta aquí con su ámbito. */
const DECK_AMBS = { int: "مدخل", ant: "الأنثروبولوجيا", con: "المعرفة", met: "ميتافيزيقا", log: "المنطق", eti: "الأخلاق", pol: "السياسة", est: "علم الجمال" };
const DECK_AMB_ORDEN = ["int", "ant", "con", "met", "log", "eti", "pol", "est"];
const DECK_AMB = { "fil-que-es": "int", "fil-ramas": "int", "fil-caracteristicas": "int", "fil-metodo": "int", "fil-saberes": "int", "fil-presocraticos": "int",
  "fil-ser-humano": "ant", "fil-mente": "ant", "fil-concepciones": "ant", "fil-identidad": "ant",
  "fil-conocer": "con", "fil-verdad": "con", "fil-ciencia": "con", "fil-posverdad": "con",
  "fil-metafisica": "met", "fil-logica": "log", "fil-etica": "eti", "fil-helenismo": "eti", "fil-politica": "pol", "fil-arte": "est", "fil-argumentacion": "log", "fil-etica-teorias": "eti", "fil-poder": "pol", "fil-arte-sociedad": "est" };
function deckEsFil(){ return typeof SUBJECTS !== "undefined" && !!SUBJECTS.fil && !SUBJECTS.hf; }

const DECK_TIPOS = { conceptos: "المفاهيم", frases: "أقوال" };
const deckEsFrases = d => d.tipo === "frases";
const deckOk = d => deckTipo === "all" || (deckTipo === "frases") === deckEsFrases(d);
/* primera baraja que cumple materia, bloque y tipo (la usa también navctx.js) */
function deckFirstKey(sub, block){
  return Object.keys(DECKS).find(k => { const d = DECKS[k];
    return (sub === "all" || d.subject === sub) && (!block || block === "all" || (window.Epocas && window.Epocas.epocaDe("tarjetas", k, d) === block)) && deckOk(d); });
}
function setDeckTipo(t){
  deckTipo = DECK_TIPOS[t] ? t : "all";
  if (deckTipo !== "all") deckBlock = "all";          // al cambiar de tipo se ven todos sus bloques
  if (DECKS[deckKey] && !deckOk(DECKS[deckKey])){ const k = deckFirstKey(deckSubject, deckBlock); if (k) loadDeck(k); }
  if (document.getElementById("deckfilter")){ renderDeckFilter(); renderDeckChips(); }
}
function renderDeckFilter(){
  const box = document.getElementById("deckfilter");
  const hayFrases = Object.values(DECKS).some(deckEsFrases);
  const tipoBtns = hayFrases ? ["all", "conceptos", "frases"].map(t =>
    '<button class="fbtn" data-tipo="' + t + '" aria-pressed="' + (t === deckTipo) + '">' +
    (t === "all" ? "الكل" : DECK_TIPOS[t]) + '</button>').join("") : "";
  const subjBtns = ["all", "fil", "hf", "ipc"].concat(["psi", "mat", "bio"].filter(s => Object.values(DECKS).some(x => x && x.subject === s))).map(s =>   // (01-11) mat y bio: solo si hay (maestra y Refuerzos)
    '<button class="fbtn" data-subj="' + s + '" aria-pressed="' + (s === deckSubject) + '">' +
    (s === "all" ? "الكل" : DECK_SUBJECTS[s]) + '</button>'
  ).join("");
  let blockBtns = "";
  if (deckSubject === "hf"){
    blockBtns = ["all", "ant", "med", "mod", "ilu", "con"].map(b =>
      '<button class="fbtn" data-era="' + b + '" aria-pressed="' + (b === deckBlock) + '">' +
      (b === "all" ? "الكل" : DECK_EPOCAS[b]) + '</button>'
    ).join("");
  }
  let temaSel = "";   // (12-10) 1.º: el tema (ámbito) primero, en un desplegable
  if (deckEsFil()){
    const temas = DECK_AMB_ORDEN.filter(r => Object.keys(DECKS).some(k => DECKS[k].subject === "fil" && DECK_AMB[k] === r));
    if (deckTema !== "all" && !temas.includes(deckTema)) deckTema = "all";
    temaSel = '<div class="fgroup"><span class="flabel">الموضوع</span><select id="decktema" aria-label="تصفية حسب الموضوع">' +
      '<option value="all">الكل</option>' + temas.map(r => '<option value="' + r + '"' + (r === deckTema ? " selected" : "") + '>' + DECK_AMBS[r] + '</option>').join("") + '</select></div>';
  }
  box.innerHTML = temaSel +
    (tipoBtns ? '<div class="fgroup"><span class="flabel">النوع</span>' + tipoBtns + '</div>' : '') +
    '<div class="fgroup"><span class="flabel">المادة</span>' + subjBtns + '</div>' +
    (blockBtns ? '<div class="fgroup"><span class="flabel">العصر</span>' + blockBtns + '</div>' : '');
  const sel = document.getElementById("decktema");
  if (sel) sel.addEventListener("change", () => {
    deckTema = sel.value;
    renderDeckChips();
    /* si la baraja abierta no es del tema elegido, abrir la primera de ese tema (si solo hay una, directo) */
    const ks = Object.keys(DECKS).filter(k => DECKS[k].subject === "fil" && deckOk(DECKS[k]) && DECK_AMB[k] === deckTema);
    if (deckTema !== "all" && ks.length && !ks.includes(deckKey)) loadDeck(ks[0]);
  });
  box.querySelectorAll("[data-subj]").forEach(b => b.addEventListener("click", () => {
    deckSubject = b.dataset.subj;
    if (deckSubject !== "hf") deckBlock = "all";
    renderDeckFilter();
    renderDeckChips();
  }));
  box.querySelectorAll("[data-tipo]").forEach(b => b.addEventListener("click", () => setDeckTipo(b.dataset.tipo)));
  box.querySelectorAll("[data-era]").forEach(b => b.addEventListener("click", () => {
    deckBlock = b.dataset.era;
    renderDeckFilter();
    renderDeckChips();
  }));
}

/* (02-11, P-001) etiqueta corta de materia dentro de una etiqueta de lista; la usan también los cuestionarios */
function chipMateria(s){ return SUBJECTS[s] ? `<span class="chip-materia" style="color:var(--${s})">${SUBJECTS[s].name}</span> ` : ""; }
function renderDeckChips(){
  const box = document.getElementById("deckchips");
  const entries = Object.entries(DECKS).filter(([k, d]) => {
    if (deckSubject !== "all" && d.subject !== deckSubject) return false;
    if (deckSubject === "hf" && deckBlock !== "all" && window.Epocas && window.Epocas.epocaDe("tarjetas", k, d) !== deckBlock) return false;
    if (deckEsFil() && deckTema !== "all" && DECK_AMB[k] !== deckTema) return false;   // (12-10) 1.º: por tema
    if (!deckOk(d)) return false;
    return true;
  });
  /* (02-11, P-001) los nombres ya no llevan la materia: si la lista mezcla materias (la maestra con «Todas»), la etiqueta la dice aparte */
  const mezcla = new Set(entries.map(([, d]) => d.subject)).size > 1;
  box.innerHTML = entries
    .map(([k, d]) => `<button class="chip" data-deck="${k}" aria-pressed="${k === deckKey}">${mezcla ? chipMateria(d.subject) : ""}${d.name}</button>`).join("");
  box.querySelectorAll("[data-deck]").forEach(b => b.addEventListener("click", () => loadDeck(b.dataset.deck)));
}

function loadDeck(k){
  deckKey = k;
  if (deckBlock !== "all" && window.Epocas && window.Epocas.epocaDe("tarjetas", k, DECKS[k]) !== deckBlock){ deckBlock = "all"; if (document.getElementById("deckfilter")) renderDeckFilter(); }
  order = DECKS[k].cards.map((_, i) => i);
  pos = 0; flipped = false;
  renderDeckChips();
  drawCard();
}

function drawCard(){
  const deck = DECKS[deckKey], idx = order[pos], c = deck.cards[idx];
  document.getElementById("deckname").textContent = deck.name;
  document.getElementById("fccount").textContent = (pos + 1) + " / " + deck.cards.length;
  // si el anverso lleva el asterisco de las notas de #fuentes («Ekintza*»), se busca también sin él
  const em = document.getElementById("fcemoji"), img = typeof TARJETAS_IMG !== "undefined" &&
    (TARJETAS_IMG[deckKey + "|" + c[1]] || TARJETAS_IMG[deckKey + "|" + c[1].replace(/\*/g, "")]);
  em.classList.toggle("has-img", !!img);
  if (img) em.innerHTML = '<img src="media/tarjetas/' + img + '.webp" alt="" decoding="async">';
  else em.textContent = c[0];
  document.getElementById("fcfront").textContent = c[1];
  document.getElementById("fcback").textContent = c[2];
  flipped = false; cardEl.classList.remove("flipped");
  const kk = claveTarjeta(deckKey, idx), on = !!known[kk];
  const kb = document.getElementById("fcknown");
  kb.classList.toggle("on", on); kb.textContent = on ? "✓ أعرفها" : "أعرفها";
  const learned = order.filter(i => known[claveTarjeta(deckKey, i)]).length;
  document.getElementById("fcprog").style.width = (learned / deck.cards.length * 100) + "%";
}

function flip(){ flipped = !flipped; cardEl.classList.toggle("flipped", flipped); }
function move(d){ const n = DECKS[deckKey].cards.length; pos = (pos + d + n) % n; drawCard(); }

cardEl.addEventListener("click", flip);
document.getElementById("fcnext").addEventListener("click", () => move(1));
document.getElementById("fcprev").addEventListener("click", () => move(-1));
document.getElementById("fcshuf").addEventListener("click", () => {
  for (let i = order.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  pos = 0; drawCard();
});
document.getElementById("fcknown").addEventListener("click", () => {
  const kk = claveTarjeta(deckKey, order[pos]);
  known[kk] = !known[kk]; if (!known[kk]) delete known[kk];
  store.set("aula-known", known); drawCard();
  /* (18-10, P-062) registro de uso por grupo: cuántas tarjetas de esta baraja tiene marcadas como sabidas */
  if (window.Uso) Uso.ev("tarjetas", { clave: deckKey, marcadas: order.filter(i => known[claveTarjeta(deckKey, i)]).length, total: order.length });
});
document.addEventListener("keydown", e => {
  if (!document.getElementById("tarjetas").classList.contains("active")) return;
  if (e.code === "Space"){ e.preventDefault(); flip(); }
  else if (e.key === "ArrowRight") move(1);
  else if (e.key === "ArrowLeft") move(-1);
});

renderDeckFilter();
loadDeck(deckKey);
