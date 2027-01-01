"use strict";
/* ===== Vista de teoría ===== depende de: theory.js ===== */

let theoryKey = Object.keys(THEORY)[0];
let theorySubject = "all";
let theoryBlock = "all";
let theoryShowAnexos = false;   /* (12-10, rediseño) las exploraciones salen ocultas por defecto */

const THEORY_SUBJECTS = { fil: "الفلسفة 1", hf: "تاريخ الفلسفة", ipc: "التفكير النقدي", fil4: "الفلسفة 4 ESO", mat: "Matemáticas I", bio: "Biología", psi: "Psicología 2.º" };   // (05-12) psi: Psicología, solo web local   // (01-11) mat y bio: Refuerzos   // (25-10) fil4: solo web local
const THEORY_EPOCAS = { ant: "القديمة", med: "الوسيطة", mod: "الحديثة", ilu: "الأنوار", con: "المعاصرة" };

function renderTheoryFilter(){
  const box = document.getElementById("theoryfilter");
  const subjBtns = ["all", "fil", "hf", "ipc"].concat(["psi", "fil4", "mat", "bio"].filter(s => Object.values(THEORY).some(t => t && t.subject === s))).map(s =>   /* (25-10) fil4 (4.º ESO) solo existe en la web local; (01-11) mat y bio, en la maestra y en Refuerzos */
    '<button class="fbtn" data-subj="' + s + '" aria-pressed="' + (s === theorySubject) + '">' +
    (s === "all" ? "الكل" : THEORY_SUBJECTS[s]) + '</button>'
  ).join("");
  let blockBtns = "";
  if (theorySubject === "hf"){
    blockBtns = ["all", "ant", "med", "mod", "ilu", "con"].map(b =>
      '<button class="fbtn" data-era="' + b + '" aria-pressed="' + (b === theoryBlock) + '">' +
      (b === "all" ? "الكل" : THEORY_EPOCAS[b]) + '</button>'
    ).join("");
  }
  box.innerHTML = '<div class="fgroup"><span class="flabel">المادة</span>' + subjBtns + '</div>' +
    (blockBtns ? '<div class="fgroup"><span class="flabel">العصر</span>' + blockBtns + '</div>' : '');
  box.querySelectorAll("[data-subj]").forEach(b => b.addEventListener("click", () => {
    theorySubject = b.dataset.subj;
    if (theorySubject !== "hf") theoryBlock = "all";
    renderTheoryFilter();
    renderTheoryChips();
  }));
  box.querySelectorAll("[data-era]").forEach(b => b.addEventListener("click", () => {
    theoryBlock = b.dataset.era;
    renderTheoryFilter();
    renderTheoryChips();
  }));
}

function renderTheoryChips(){
  const box = document.getElementById("theorychips");
  const entries = Object.entries(THEORY).filter(([k, t]) => {
    if (theorySubject !== "all" && t.subject !== theorySubject) return false;
    if (theorySubject === "hf" && theoryBlock !== "all" && window.Epocas && window.Epocas.epocaDe("teoria", k, t) !== theoryBlock) return false;
    return true;
  });
  /* (12-10, rediseño) las exploraciones (anexos: con `temaN`) van aparte y ocultas por defecto;
     el alumno las muestra con el botón «Exploraciones (n)» */
  const temas = entries.filter(([k, t]) => typeof t.temaN !== "number" && theoryPrincipal(k) === k);
  const anexos = entries.filter(([k, t]) => typeof t.temaN === "number");
  const chip = ([k, t]) => '<button class="chip" data-th="' + k + '" aria-pressed="' + (k === theoryPrincipal(theoryKey)) + '">' + theoryTitulo(k) + '</button>';
  const anexoHtml = anexos.length
    ? '<div class="theory-anexos"><button type="button" class="fbtn" data-ttexp aria-expanded="' + (theoryShowAnexos ? "true" : "false") + '">' + "استكشافات" + ' (' + anexos.length + ')' + '</button>' +
      '<div class="theory-anexos-list"' + (theoryShowAnexos ? '' : ' hidden') + '>' + anexos.map(chip).join("") + '</div></div>'
    : "";
  box.innerHTML = temas.map(chip).join("") + anexoHtml;
  box.querySelectorAll("[data-th]").forEach(b => b.addEventListener("click", () => loadTheory(b.dataset.th)));
  const tg = box.querySelector("[data-ttexp]");
  if (tg) tg.addEventListener("click", () => { theoryShowAnexos = !theoryShowAnexos; renderTheoryChips(); });
}

/* Mapa curado: infografía de autor → nº de tema del currículo de HF.
   Da a esas infografías (con clave de persona, sin campo `tema`) un ancla al temario para
   que la tira «De este tema» las enlace con su teoría/lectura.
   EDITABLE: para cambiar el tema de un autor, edita aquí su nº (ver los títulos en theory.js).
   Los autores sin tema propio en el temario se anclan al más afín (criterio del profesorado):
   Aristóteles→8 (ética; alt. 7/9), Locke/Spinoza→14 (empirismo/racionalismo; alt. 16/17/15),
   Schopenhauer→23 (precursor de Nietzsche; alt. 21), Hegel→21 (idealismo→Marx; el más forzado),
   Arendt→27 (sociedad actual; alt. 25). */
const TEMA_ALIAS = {
  "hf-presocraticos": 4, "hf-socrates": 5, "hf-aristoteles": 8, "hf-agustin": 12,
  "hf-tomas": 12, "hf-descartes": 14, "hf-hume": 14, "hf-locke": 14, "hf-spinoza": 14,
  "hf-maquiavelo": 16, "hf-hobbes": 16, "hf-rousseau": 16, "hf-marx": 21, "hf-freud": 21,
  "hf-hegel": 21, "hf-nietzsche": 23, "hf-schopenhauer": 23, "hf-sartre": 25, "hf-arendt": 27
};

/* ===== Enlaces contextuales «De este tema» (compartido por Teoría, Lecturas e Infografías) =====
   Reúne los recursos del MISMO tema sin cambiar la navegación: reutiliza el mapa curado
   UNIDADES (HF) y la coincidencia directa de clave (Filosofía e infografías). `self` es la
   vista actual, que se excluye para no enlazar a sí misma. typeof-guards por el orden de carga. */
function relatedFor(key, self){
  const out = [];
  const has = (o, k) => typeof o !== "undefined" && o && o[k];
  const add = (go, arg, label) => { if (arg && go !== self && !out.some(r => r.go === go)) out.push({ go, arg, label }); };
  if (typeof UNIDADES !== "undefined"){
    for (const n of Object.keys(UNIDADES)){
      const u = UNIDADES[n];
      if (u && (u.teoria === key || u.lectura === key)){
        if (document.getElementById("unidad")) add("unidad", n, "عرض الموضوع كاملًا ←");
        if (u.teoria && has(THEORY, u.teoria)) add("teoria", u.teoria, "الدروس");
        if (u.quiz && has(QUIZZES, u.quiz)) add("cuestionarios", u.quiz, "اختبار");
        if (u.lectura && has(LECTURAS, u.lectura)) add("lecturas", u.lectura, "قراءة النص");
        break;
      }
    }
  }
  /* typeof-guards obligatorios: estos objetos globales (const) se cargan DESPUÉS de este
     archivo, y nombrar el identificador antes de existir lanza ReferenceError (no basta con
     has(): el argumento se evalúa antes de la llamada). El && cortocircuita sin tocarlo. */
  if (typeof THEORY !== "undefined" && THEORY[key]) add("teoria", key, "الدروس");
  if (typeof QUIZZES !== "undefined" && QUIZZES[key]) add("cuestionarios", key, "اختبار");
  if (typeof LECTURAS !== "undefined" && LECTURAS[key]) add("lecturas", key, "قراءة النص");
  if (typeof INFOGRAFIAS !== "undefined" && INFOGRAFIAS[key]) add("infografias", key, "إنفوغرافيك");
  /* Fallback por tema (mismo nº de tema y misma materia): conecta las lecturas e infografías
     "de paquete" con su teoría/cuestionario aunque no compartan clave. */
  const src = (typeof THEORY !== "undefined" && THEORY[key]) ||
              (typeof LECTURAS !== "undefined" && LECTURAS[key]) ||
              (typeof QUIZZES !== "undefined" && QUIZZES[key]) ||
              (typeof INFOGRAFIAS !== "undefined" && INFOGRAFIAS[key]) || null;
  if (src){
    const temaN = o => { if (!o) return null; if (typeof o.tema === "number") return o.tema; if (typeof o.temaN === "number") return o.temaN;
      const m = String(o.tema || "").match(/(?:Tema|Thème|Topic|Thema|الموضوع)\s+(\d+)|(\d+)\.\s*gaia/); return m ? +(m[1] || m[2]) : null; };
    let tn = temaN(src);
    if (tn == null && typeof TEMA_ALIAS !== "undefined" && TEMA_ALIAS[key] != null) tn = TEMA_ALIAS[key];
    const subj = src.subject;
    if (tn != null){
      const firstBy = coll => { if (typeof coll === "undefined" || !coll) return null;
        return Object.keys(coll).find(kk => kk !== key && coll[kk].subject === subj && temaN(coll[kk]) === tn) || null; };
      add("teoria", firstBy(typeof THEORY !== "undefined" ? THEORY : null), "الدروس");
      add("cuestionarios", firstBy(typeof QUIZZES !== "undefined" ? QUIZZES : null), "اختبار");
      add("lecturas", firstBy(typeof LECTURAS !== "undefined" ? LECTURAS : null), "قراءة النص");
      add("infografias", firstBy(typeof INFOGRAFIAS !== "undefined" ? INFOGRAFIAS : null), "إنفوغرافيك");
    }
  }
  /* Dilemas éticos de Bachillerato (25-09): cada dilema declara la unidad de teoría de su debate
     (debate.unidad); se enlazan todos los de esta unidad (no se deduplica por vista: puede haber varios). */
  if (typeof DILEMAS !== "undefined" && Array.isArray(DILEMAS) && self !== "dilemas"){
    for (const d of DILEMAS) if (d && d.debate && d.debate.unidad === key) out.push({ go: "dilemas", arg: d.id, label: "المعضلة: " + d.titulo });
  }
  /* (11-10) ficha de la época del tema (HF), en Biografías */
  if (src && window.Itinerario && window.Itinerario.epocaFicha && document.getElementById("biografias") && typeof bioNombreFicha === "function"){
    const tn = (TEMA_ALIAS[key] != null ? TEMA_ALIAS[key] : (typeof src.temaN === "number" ? src.temaN : (String(src.tema || "").match(/(?:Tema|Thème|Topic|Thema|الموضوع)\s+(\d+)|(\d+)\.\s*gaia/) || []).slice(1).find(Boolean)));
    const ep = tn != null ? window.Itinerario.epocaFicha(src.subject, +tn) : null;
    if (ep) out.push({ go: "biografias", arg: "epoca-" + ep, label: TV_EPOCA_DE.replace("{e}", bioNombreFicha(ep)) });
  }
  return out;
}

function relatedStripHtml(key, self){
  const rel = relatedFor(key, self);
  if (!rel.length) return "";
  return '<div class="toolrow related-row" style="margin:.1rem 0 1.1rem"><span class="flabel" style="align-self:center">من هذا الموضوع:</span>' +
    rel.map(r => '<button class="btn" data-go="' + r.go + '" data-arg="' + r.arg + '">' + r.label + '</button>').join(" ") + '</div>';
}

const TV_EPOCA_DE = "الحقبة: {e}";
function goRelated(go, arg){
  if (typeof show === "function") show(go);
  if (go === "biografias" && typeof loadBiografia === "function"){ loadBiografia(arg); return; }
  if (go === "cuestionarios" && typeof loadQuiz === "function") loadQuiz(arg);
  else if (go === "lecturas" && typeof loadLectura === "function") loadLectura(arg);
  else if (go === "infografias" && typeof loadInfografia === "function") loadInfografia(arg);
  else if (go === "teoria" && typeof loadTheory === "function") loadTheory(arg);
  else if (go === "dilemas" && typeof openDil === "function"){
    if (typeof dil !== "undefined" && typeof dilById === "function"){ const d = dilById(arg); if (d) dil.group = d.grupo; }   // «Siguiente» recorre su grupo
    openDil(arg);
  }
  else if (go === "unidad" && typeof unidadKey !== "undefined"){
    unidadKey = +arg;
    if (typeof renderUnidadChips === "function") renderUnidadChips();
    if (typeof renderUnidadBody === "function") renderUnidadBody();
  }
}

function wireRelated(container){
  (container || document).querySelectorAll(".related-row [data-go]").forEach(b => b.addEventListener("click", () => goRelated(b.dataset.go, b.dataset.arg)));
}

/* ===== Teoría por apartados (30-09, Filosofía 1.º) =====
   Los temas de estas materias se ven de apartado en apartado (cada <h2> abre uno; lo previo al
   primer <h2> va con el primero). Solo cambia la vista: theory.js sigue igual. «Ver el tema entero»
   lo muestra seguido, como antes. */
const THEORY_POR_APARTADOS = ["fil"];
/* HF (01-10): solo los temas largos (los ampliados con el contenido del euskera) van por apartados, y sus bloques
   muy largos se parten por los <h3> en páginas de lectura tranquila: «Agustín de Hipona (2/3)». */
const THEORY_LARGO = { hf: 9000 }, THEORY_TROZO = 4500;
const theoryTextLen = html => { const d = document.createElement("div"); d.innerHTML = html; return d.textContent.replace(/\s+/g, " ").length; };
/* (31-12-2026) «entero: true» en la entrada: pieza corta que se ve de una vez. En una actividad hay que tener delante el texto o la imagen mientras se contesta */
function theoryPorApartados(t){ if (t.entero) return false; return THEORY_POR_APARTADOS.includes(t.subject) || (THEORY_LARGO[t.subject] && theoryTextLen(t.html) > THEORY_LARGO[t.subject]); }
let theoryPart = 0, theoryWhole = false;
/* al imprimir sale siempre el tema entero, sin la barra de apartados */
document.head.insertAdjacentHTML("beforeend",
  '<style>.th-parte,.toc .toc-parte{font:600 .74rem var(--sans);color:var(--muted);line-height:1.4}.th-parte{margin:0 0 .9rem}.toc .toc-parte{padding:4px 12px}.toc .toc-parte:not(:first-child){margin-top:10px}@media(min-width:880px){.toc.toc-larga{max-height:calc(100vh - 100px);overflow-y:auto}}.th-sec{margin-left:.4em;font-size:.6em;font-weight:400;color:var(--muted);text-decoration:none;vertical-align:middle}.th-sec:hover,.th-sec:focus{text-decoration:underline}.th-partnav{flex-wrap:nowrap;gap:.5rem}.theory thead td.th-esquina{background:var(--surface-2)}@media(max-width:760px){.theory thead td.th-esquina{background:color-mix(in srgb,var(--surface-2) 50%,transparent)}}.th-partnav .btn:disabled{visibility:hidden}.th-partnav .th-partpos{text-align:center;flex:1}' +
  '@media print{.th-part[hidden]{display:block!important}.th-partnav,[data-thwhole]{display:none!important}}</style>');

function theoryShowPart(body, i, scroll){
  const parts = [...body.querySelectorAll(".th-part")];
  if (!parts.length) return;
  theoryPart = Math.max(0, Math.min(i, parts.length - 1));
  parts.forEach((p, j) => { p.hidden = !theoryWhole && j !== theoryPart; });
  body.querySelectorAll(".th-partnav").forEach(nav => { nav.hidden = theoryWhole; });
  body.querySelectorAll("[data-thprev]").forEach(b => { b.disabled = theoryPart === 0; });
  body.querySelectorAll("[data-thnext]").forEach(b => { b.disabled = theoryPart === parts.length - 1; });
  body.querySelectorAll(".th-partpos").forEach(s => { s.textContent = "الفقرة " + (theoryPart + 1) + " من " + parts.length; });
  body.querySelectorAll("[data-thwhole]").forEach(b => { b.textContent = theoryWhole ? "عرض حسب الفقرات" : "عرض الموضوع كاملًا"; b.setAttribute("aria-pressed", theoryWhole); });
  document.querySelectorAll("#toc [data-thpart]").forEach(a => a.classList.toggle("on", !theoryWhole && +a.dataset.thpart === theoryPart));
  const tl = document.querySelector("#toc.toc-larga"), on = tl && tl.querySelector('[data-thpart="' + theoryPart + '"]');   // índice con desplazamiento propio: el apartado abierto, a la vista
  if (on && tl.scrollHeight > tl.clientHeight) tl.scrollTop += on.getBoundingClientRect().top - tl.getBoundingClientRect().top - tl.clientHeight / 3;
  const hk = parts[theoryPart].querySelector("h2[data-k]"); if (hk) theoryKey = hk.dataset.k;   // tema de varias partes: la entrada del apartado a la vista
  if (scroll) body.scrollIntoView({ block: "start" });
}
/* (13-11, 3b-0074 T1) «← Anterior», «Siguiente →» y el índice cambian de apartado sin recargar: ahora cada apartado deja
   también su dirección (#teoria/<tema>%2F<n>, la misma que el «§» y la portada) y su entrada en el historial, para que
   «atrás» vuelva al apartado anterior y no a la portada, y la dirección se pueda copiar. pushState no dispara hashchange
   (no se repinta nada); al volver con «atrás» sí, y el enrutado abre ese apartado. Las páginas de un apartado troceado
   (HF, «(2/3)») no tienen número propio: no apuntan nada. */
function theoryApuntaApartado(body){
  if (theoryWhole || typeof activeViewId === "function" && activeViewId() !== "teoria") return;
  const part = body.querySelectorAll(".th-part")[theoryPart], h = part && part.querySelector("h2[data-ap], h2[data-sec]");
  if (!h) return;
  const dir = "#teoria/" + (h.dataset.k || theoryKey) + "/" + (h.dataset.ap || h.dataset.sec);   // (22-12-2026) con la barra tal cual, no «%2F»: la misma dirección del «§n» y del índice
  if (location.hash === dir) return;
  try { history.pushState(null, "", dir); } catch (e){}
}

function theorySplitParts(body, html, trocear){
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  const groups = [[]];
  [...tmp.childNodes].forEach(n => {
    if (n.nodeType === 1 && (n.tagName === "H2" || n.classList.contains("th-parte")) && groups[groups.length - 1].some(x => x.nodeType === 1 && x.tagName === "H2")) groups.push([]);
    groups[groups.length - 1].push(n);
  });
  if (trocear){   /* un bloque muy largo se reparte en varias páginas, cortando solo delante de un <h3> */
    const len = ns => ns.reduce((a, n) => a + (n.textContent || "").replace(/\s+/g, " ").length, 0);
    for (let gi = groups.length - 1; gi >= 0; gi--){
      const g = groups[gi], h2 = g.find(x => x.nodeType === 1 && x.tagName === "H2");
      if (!h2 || len(g) <= THEORY_TROZO * 1.5) continue;
      const trozos = [[]];
      g.forEach(n => {
        const cur = trozos[trozos.length - 1];
        if (n.nodeType === 1 && n.tagName === "H3" && len(cur) >= THEORY_TROZO) trozos.push([]);
        trozos[trozos.length - 1].push(n);
      });
      if (trozos.length < 2) continue;
      const tit = h2.textContent;
      h2.textContent = tit + " (1/" + trozos.length + ")";
      trozos.forEach((tz, ti) => { if (ti){ const h = document.createElement("h2"); h.textContent = tit + " (" + (ti + 1) + "/" + trozos.length + ")"; if (h2.dataset.ap) h.dataset.ap = h2.dataset.ap + "-p" + (ti + 1); tz.unshift(h); } /* (22-12-2026) la página 2 de un apartado largo: su nombre + «-p2» */ });
      /* (31-12-2026) en el índice, cada página dice de qué trata: «Descartes · Las ideas y el innatismo», con su primer <h3>
         (sin el paréntesis final) en la lengua de la web. Sin <h3> propio se queda «(1/2)». El título de la página no cambia. */
      trozos.forEach(tz => {
        const h = tz.find(n => n.nodeType === 1 && n.tagName === "H2"), h3 = tz.find(n => n.nodeType === 1 && n.tagName === "H3");
        const sub = h3 ? h3.textContent.replace(/\s*[(（][^()（）]*[)）]\s*$/, "").trim() : "";
        if (h && sub) h.dataset.indice = tit.trim() + " · " + sub;
      });
      groups.splice(gi, 1, ...trozos);
    }
  }
  const navHtml = '<div class="toolrow th-partnav" style="justify-content:space-between;align-items:center;margin:1.2rem 0">' +
    '<button class="btn" data-thprev>→ السابق</button><span class="flabel th-partpos"></span>' +
    '<button class="btn" data-thnext>التالي ←</button></div>';
  const top = '<div class="toolrow" style="justify-content:flex-end;margin:.2rem 0 .6rem"><button class="fbtn" data-thwhole></button></div>';
  body.insertAdjacentHTML("beforeend", top);
  groups.forEach(g => {
    const sec = document.createElement("section");
    sec.className = "th-part";
    g.forEach(n => sec.appendChild(n));
    body.appendChild(sec);
  });
  body.insertAdjacentHTML("beforeend", navHtml);
  body.querySelectorAll("[data-thprev]").forEach(b => b.addEventListener("click", () => { theoryShowPart(body, theoryPart - 1, true); theoryApuntaApartado(body); }));
  body.querySelectorAll("[data-thnext]").forEach(b => b.addEventListener("click", () => { theoryShowPart(body, theoryPart + 1, true); theoryApuntaApartado(body); }));
  body.querySelectorAll("[data-thwhole]").forEach(b => b.addEventListener("click", () => { theoryWhole = !theoryWhole; theoryShowPart(body, theoryPart, true); }));
}

/* (10-10) Diagramas de Venn dentro de la teoría (exploración «Clases, conjuntos y diagramas de Venn»).
   En theory.js cada figura es una línea traducible: <figure class="tv-venn" data-venn="…"><figcaption>…</figcaption></figure>.
   data-venn: «c=A,B» (nombres de los círculos, 2 o 3) y, separadas por «;», las regiones de cada marca:
   sel = resultado de una operación (color), vac = vacía (gris), x = hay al menos uno (✕). Una región es una
   cadena de 0 y 1 en el orden de los círculos («10» = dentro de A y fuera de B; «00» = fuera de todos);
   «110|111» pone el ✕ sobre la línea entre las dos regiones (no se sabe en cuál está). */
const TVV = {
  2: { vb: "0 0 300 190", c: [[118, 98], [182, 98]], r: 64, etq: [[56, 34, "end"], [244, 34, "start"]],
    cen: { "10": [84, 98], "01": [216, 98], "11": [150, 98], "00": [30, 170] } },
  3: { vb: "0 0 320 300", c: [[120, 118], [200, 118], [160, 188]], r: 74, etq: [[34, 44, "start"], [286, 44, "end"], [160, 290, "middle"]],
    cen: { "100": [86, 92], "010": [234, 92], "110": [160, 78], "001": [160, 236], "101": [112, 166], "011": [208, 166], "111": [160, 136], "000": [26, 280] } }
};
let tvvN = 0;
function tvVennSvg(spec){
  const o = {}; spec.split(";").forEach(p => { const i = p.indexOf("="); if (i > 0) o[p.slice(0, i).trim()] = p.slice(i + 1).trim(); });
  const nom = (o.c || "A,B").split(","), n = nom.length === 3 ? 3 : 2, G = TVV[n], id = "tvv" + (++tvvN);
  const [, , W, H] = G.vb.split(" ").map(Number), lista = k => (o[k] ? o[k].split(",").map(s => s.trim()).filter(Boolean) : []);
  const circ = (j, extra) => '<circle cx="' + G.c[j][0] + '" cy="' + G.c[j][1] + '" r="' + G.r + '"' + (extra || "") + "/>";
  let defs = "<defs>" + G.c.map((_, j) => '<clipPath id="' + id + "c" + j + '">' + circ(j) + "</clipPath>").join("");
  const region = (r, cls) => {   /* rectángulo del universo recortado por los círculos de dentro y enmascarado por los de fuera */
    const fuera = [...r].map((b, j) => b === "0" ? j : -1).filter(j => j >= 0), mid = id + "m" + r;
    if (!defs.includes('id="' + mid + '"')) defs += '<mask id="' + mid + '"><rect width="' + W + '" height="' + H + '" fill="#fff"/>' + fuera.map(j => circ(j, ' fill="#000"')).join("") + "</mask>";
    let g = '<rect x="6" y="6" width="' + (W - 12) + '" height="' + (H - 12) + '" class="' + cls + '" mask="url(#' + mid + ')"/>';
    [...r].forEach((b, j) => { if (b === "1") g = '<g clip-path="url(#' + id + "c" + j + ')">' + g + "</g>"; });
    return g;
  };
  const zonas = lista("sel").map(r => region(r, "tvv-sel")).join("") + lista("vac").map(r => region(r, "tvv-vac")).join("") +
    lista("h1").map(r => region(r, "tvv-h1")).join("") + lista("h2").map(r => region(r, "tvv-h2")).join("");   /* (12-10) rayados del Rincón de lógica */
  const xs = lista("x").map(x => { const ps = x.split("|").map(r => G.cen[r]).filter(Boolean); if (!ps.length) return "";
    const px = ps.reduce((a, p) => a + p[0], 0) / ps.length, py = ps.reduce((a, p) => a + p[1], 0) / ps.length;
    return '<text x="' + px + '" y="' + (py + 7) + '" text-anchor="middle" class="tvv-x">✕</text>'; }).join("");
  const marco = '<rect x="6" y="6" width="' + (W - 12) + '" height="' + (H - 12) + '" rx="4" class="tvv-u"/><text x="14" y="26" class="tvv-t tvv-tu">U</text>';
  const etq = nom.slice(0, n).map((t, j) => '<text x="' + G.etq[j][0] + '" y="' + G.etq[j][1] + '" text-anchor="' + G.etq[j][2] + '" class="tvv-t">' + t.replace(/[&<>]/g, "") + "</text>").join("");
  return '<svg viewBox="' + G.vb + '" role="img" aria-hidden="true">' + defs + "</defs>" + marco + zonas + G.c.map((_, j) => circ(j, ' class="tvv-c"')).join("") + etq + xs + "</svg>";
}
/* Diagramas de Euler: <figure class="tv-venn" data-euler="c=S@cx,cy,r|P@cx,cy,r[,lx,ly];x=cx,cy|…;q=cx,cy;p=nombre@cx,cy[,lx,ly]">.
   Cada círculo es una clase en la posición que expresa la relación (dentro, fuera, cruzados); ✕ = hay al menos uno,
   ? = puede haber o no, p = un individuo (punto con su nombre). La caja es 0 0 300 200, o la de «vb=…». */
function tvEulerSvg(spec){
  const o = {}; spec.split(";").forEach(p => { const i = p.indexOf("="); if (i > 0) o[p.slice(0, i).trim()] = p.slice(i + 1).trim(); });
  const num = s => s.split(",").map(Number), esc = t => t.replace(/[&<>"]/g, "");
  const circ = (o.c || "").split("|").filter(Boolean).map((c, j) => {
    const [nom, pos] = c.split("@"), [cx, cy, r, lx, ly] = num(pos);
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="tvv-c tve-' + (j % 3) + '"/><text x="' + (lx != null ? lx : cx) + '" y="' + (ly != null ? ly : cy - r + 26) + '" text-anchor="middle" class="tvv-t">' + esc(nom) + "</text>";
  }).join("");
  const marca = (k, ch, cls) => (o[k] || "").split("|").filter(Boolean).map(p => { const [x, y] = num(p); return '<text x="' + x + '" y="' + (y + 9) + '" text-anchor="middle" class="' + cls + '">' + ch + "</text>"; }).join("");
  const puntos = (o.p || "").split("|").filter(Boolean).map(p => { const [nom, pos] = p.split("@"), [x, y, lx, ly] = num(pos);
    return '<circle cx="' + x + '" cy="' + y + '" r="5" class="tve-p"/><text x="' + (lx != null ? lx : x) + '" y="' + (ly != null ? ly : y + 24) + '" text-anchor="middle" class="tvv-t tve-pt">' + esc(nom) + "</text>"; }).join("");
  return '<svg viewBox="' + (o.vb || "0 0 300 200") + '" role="img" aria-hidden="true">' + circ + puntos + marca("x", "✕", "tvv-x") + marca("q", "?", "tvv-x tve-q") + "</svg>";
}
/* (11-10) Diagramas lineales de Leibniz (h. 1686): <figure class="tv-venn" data-lineas="S:50-230:50-160|P:160-330:230-330">.
   Cada clase es un segmento «etiqueta:desde-hasta[:tramos de puntos a-b,c-d]» en una caja de 380 de ancho; el tramo
   de puntos es la parte que puede existir o no. Mismo dibujo que el Taller de Leibniz (leibnizview.js, lzLin). */
function tvLineasSvg(spec){
  const L = spec.split("|").filter(Boolean).map(r => { const [t, ab, pts] = r.split(":"), [a, b] = ab.split("-").map(Number);
    return { t, a, b, p: (pts || "").split(",").filter(Boolean).map(x => x.split("-").map(Number)) }; });
  const h = 40;
  let s = '<svg viewBox="0 0 380 ' + (L.length * h + 16) + '" role="img" aria-hidden="true">';
  L.forEach((r, i) => {
    const y = 26 + i * h, cortes = [r.a];
    r.p.forEach(p => cortes.push(p[0], p[1])); cortes.push(r.b);
    s += '<text x="18" y="' + (y + 8) + '" class="tvv-t">' + r.t.replace(/[&<>]/g, "") + "</text>";
    for (let k = 0; k < cortes.length; k += 2) if (cortes[k + 1] > cortes[k]) s += '<line x1="' + cortes[k] + '" y1="' + y + '" x2="' + cortes[k + 1] + '" y2="' + y + '" class="tvl-seg"/>';
    r.p.forEach(p => { s += '<line x1="' + p[0] + '" y1="' + y + '" x2="' + p[1] + '" y2="' + y + '" class="tvl-seg tvl-puntos"/>'; });
    s += '<line x1="' + r.a + '" y1="' + (y - 9) + '" x2="' + r.a + '" y2="' + (y + 9) + '" class="tvl-tope"/><line x1="' + r.b + '" y1="' + (y - 9) + '" x2="' + r.b + '" y2="' + (y + 9) + '" class="tvl-tope"/>';
  });
  return s + "</svg>";
}
function tvVennFiguras(root){
  root.querySelectorAll("figure.tv-venn[data-lineas]").forEach(f => { if (!f.querySelector("svg")) f.insertAdjacentHTML("afterbegin", tvLineasSvg(f.dataset.lineas)); });
  root.querySelectorAll("figure.tv-venn[data-venn]").forEach(f => { if (!f.querySelector("svg")) f.insertAdjacentHTML("afterbegin", tvVennSvg(f.dataset.venn)); });
  root.querySelectorAll("figure.tv-venn[data-euler]").forEach(f => { if (!f.querySelector("svg")) f.insertAdjacentHTML("afterbegin", tvEulerSvg(f.dataset.euler)); });
}
document.head.insertAdjacentHTML("beforeend",
  '<style>.tv-venns{display:grid;grid-template-columns:repeat(auto-fill,minmax(10.5rem,1fr));gap:.8rem;margin:1rem 0}.tv-venn{margin:0;text-align:center}.tv-venn svg{width:100%;max-width:17rem;display:block;margin:0 auto}' +
  '.tv-venn figcaption{font-size:.86rem;color:var(--muted);margin-top:.25rem;line-height:1.35}.tvv-u{fill:none;stroke:var(--line);stroke-width:1.5}.tvv-c{fill:none;stroke:var(--ink);stroke-width:2}' +
  '.tvv-sel{fill:var(--fil,var(--accent));fill-opacity:.45}.tvv-vac{fill:var(--muted);fill-opacity:.5}.tvv-t{font:700 24px var(--sans);fill:var(--ink)}.tvv-tu{font-size:16px;fill:var(--muted)}.tvv-x{font:700 30px var(--sans);fill:var(--bad,#b3261e)}' +
  '.tve-0{fill:var(--fil,var(--accent));fill-opacity:.16}.tve-1{fill:var(--ink);fill-opacity:.06}.tve-2{fill:var(--ok,#2f7a4d);fill-opacity:.12}.tve-q{fill:var(--muted)}.tve-p{fill:var(--ink)}.tve-pt{font-size:18px;font-weight:600}.tv-f{white-space:nowrap}.tvl-seg{stroke:var(--fil,var(--accent));stroke-width:7;stroke-linecap:butt}.tvl-puntos{stroke-dasharray:3 6;stroke-width:5}.tvl-tope{stroke:var(--ink);stroke-width:2}</style>');

/* (07-10) apartados con número estable: «#teoria/<clave>/<n>» (o «<clave>§<n>») abre el tema en su n-ésimo <h2>
   original, aunque el tema se lea por páginas; cada apartado lleva un «§» con su enlace. */
/* (22-12-2026) el apartado se nombra por su nombre fijo (#teoria/<tema>/<nombre>, campo «slug» del tema: tools/apartados.js,
   docs/42_apartados.json), el mismo en todas las lenguas. Las direcciones antiguas con número (#teoria/<tema>/3) siguen
   valiendo: «secn» dice a qué nombre llevan si el orden cambió; si no, es el apartado n.º n. sec = número, ap = nombre.
   (27-12-2026) «movidos»: apartados que se mudaron a otra entrada; su dirección vieja, con nombre o con número, abre la nueva. */
function theorySecArg(k){
  const m = /^(.*?)(?:\/|§)([\w-]+)$/.exec(k || ""), t = m && THEORY[m[1]];
  if (!t) return { k: k, sec: null, ap: null };
  const mv = t.movidos && t.movidos[m[2].replace(/-p\d+$/, "")]; if (mv) return theorySecArg(mv);
  if (/^\d+$/.test(m[2])){ const ap = t.secn && t.secn[m[2]]; return ap ? { k: m[1], sec: null, ap: ap } : { k: m[1], sec: +m[2], ap: null }; }
  return { k: m[1], sec: null, ap: m[2] };
}
function theorySecH(body, sa){
  const q = theoryUnido(sa.k) ? 'h2[data-k="' + sa.k + '"]' : "h2";
  if (!sa.ap) return sa.sec ? body.querySelector(q + '[data-sec="' + sa.sec + '"]') : null;
  /* «-pN» es la página N de un apartado largo; si el reparto en páginas cambió, vale el principio del apartado */
  return body.querySelector(q + '[data-ap="' + sa.ap + '"]') || body.querySelector(q + '[data-ap="' + sa.ap.replace(/-p\d+$/, "") + '"]');
}
/* (22-12-2026) el índice del tema lleva a la dirección estable del apartado (#teoria/<tema>/<n>, la misma del «§n» y de
   docs/41) y no a un ancla interna (#th-3), que no decía nada y, copiada, no volvía al mismo sitio. El salto no recarga
   el tema: desplaza y deja la dirección en la barra, con su paso en el historial. */
function theoryDirApartado(k, h, i){ return h && (h.dataset.ap || h.dataset.sec) ? "#teoria/" + (h.dataset.k || k) + "/" + (h.dataset.ap || h.dataset.sec) : "#th-" + i; }
function theoryIrApartado(k, h, i){
  if (!h) return;
  h.scrollIntoView({ block: "start", behavior: typeof A11y !== "undefined" && A11y.motion ? A11y.motion() : "auto" });
  const dir = theoryDirApartado(k, h, i);
  if (location.hash !== dir){ try { history.pushState(null, "", dir); } catch (e){} }
}
function theoryMarcaSecs(html, slug){ const d = document.createElement("div"); d.innerHTML = html; [...d.children].filter(n => n.tagName === "H2").forEach((h, i) => { h.dataset.sec = i + 1; });
  /* los nombres van en el orden de los <h2> del html; si una lengua no tiene los mismos apartados que el castellano, no se
     ponen (se enlazaría un apartado con el nombre de otro) y ese tema sigue con los números */
  const hs = d.querySelectorAll("h2"); if (Array.isArray(slug) && slug.length === hs.length) hs.forEach((h, i) => { h.dataset.ap = slug[i]; });
  return d.innerHTML; }
/* una parte de un tema unido: su rótulo, y sus apartados numerados a continuación de los de las partes anteriores (data-n) */
function theoryMarcaParte(p){
  const d = document.createElement("div"), antes = theoryAntes(p); d.innerHTML = theoryMarcaSecs(THEORY[p].html, THEORY[p].slug);
  d.querySelectorAll("h2").forEach((h, i) => {
    h.dataset.k = p; h.dataset.n = antes + i + 1;
    if (antes && h.firstChild && h.firstChild.nodeType === 3) h.firstChild.nodeValue = theoryRenumera(h.firstChild.nodeValue, antes);
  });
  return '<div class="th-parte">' + THEORY[p].title + '</div>' + d.innerHTML;
}
const TV_SIN_RED = "هذا الموضوع غير محفوظ على هذا الجهاز. اتصل بالإنترنت لفتحه.";   // (31-12-2026) antes salía el tema sin teoría y sin decir nada
/* al volver la red, o al volver a la página (la petición puede fallar sin que el móvil pase por «sin conexión»), se intenta otra vez */
const theoryReintenta = () => { if (theoryPendiente != null && document.getElementById("theorysinred")) loadTheory(theoryPendiente); };
window.addEventListener("online", theoryReintenta);
document.addEventListener("visibilitychange", () => { if (!document.hidden) theoryReintenta(); });
let theoryPendiente = null, theoryHecha = false;   // (02-11, P-040) tema pedido mientras llega el texto; ya hay un tema pintado
/* (30-12-2026) tablas que en el móvil se leen como fichas (cada fila, una tarjeta; cada celda, con su cabecera encima), igual que las de
   «Clases» y las de Terminología. El aspecto está en styles.css (.tabla-ficha); en pantalla ancha no cambia nada.
   Por tema, desde cuántas columnas (por defecto, cinco); 99 = nunca: en esos dos el texto manda leer la tabla por filas y columnas. */
const TABLAS_FICHA = { "fil-t2-ciencias": 4, "hf-verdad-no-contradice": 99, "hf-corazon-piedra": 99 };
function theoryTablasFicha(k, body){
  body.querySelectorAll("table").forEach(t => {
    /* (31-12-2026) las de cinco columnas o más, en todos los temas: deslizándolas, cada fila no se podía leer entera.
       En los temas de TABLAS_FICHA, desde las columnas que diga; en un tema unido, cada tabla según la parte en la que está. */
    const parte = t.closest(".th-part"), hk = parte && parte.querySelector("h2[data-k]");
    const min = TABLAS_FICHA[hk ? hk.dataset.k : k] || 5;
    const hs = [...t.querySelectorAll("thead th")].map(h => h.textContent.trim());
    if (hs.length < min || t.querySelector("[rowspan],[colspan]") || [...t.querySelectorAll("tbody tr")].some(tr => tr.children.length !== hs.length)) return;
    /* tablas de verdad y de números (V, F, 0, 1…): caben enteras y se leen por columnas; como fichas se quedaban sin el nombre de la primera */
    if ([...t.querySelectorAll("tbody tr")].every(tr => [...tr.children].slice(1).every(c => c.textContent.trim().length <= 3))) return;
    t.classList.add("tabla-ficha");
    /* si la primera celda de cada fila es solo un número o un siglo («I», «VII», «1492»), la ficha enseña también su rótulo («Siglo») */
    if (hs[0].length > 1 && [...t.querySelectorAll("tbody tr")].every(tr => /^(?:[\d٠-٩]|[IVXLCDM]+(?!\p{L}))/u.test(tr.children[0].textContent.trim()) && tr.children[0].textContent.trim().length <= 9)) t.classList.add("con-rotulo");
    t.querySelectorAll("tbody tr").forEach(tr => [...tr.children].forEach((c, i) => c.setAttribute("data-h", hs[i] || "")));
  });
}

function loadTheory(k){
  const _arg = k;
  const _sa = theorySecArg(k); k = _sa.k; const _sec = _sa.sec || _sa.ap;
  const claves = theoryClaves(k), unido = claves.length > 1, antes = unido ? theoryAntes(k) : 0;
  if (k !== theoryKey) theoryPart = antes;
  theoryKey = k;
  /* los filtros siguen al tema abierto (enlace profundo, buscador…): antes, con el tema 19 abierto,
     seguía marcado «Bloque A» (el que preselecciona navctx.js) */
  const tk = THEORY[k];
  if (tk){
    let cambia = false;
    if (theorySubject !== "all" && tk.subject && theorySubject !== tk.subject){ theorySubject = tk.subject; theoryBlock = "all"; cambia = true; }
    if (theorySubject === "hf" && theoryBlock !== "all" && window.Epocas){
      const bk = window.Epocas.epocaDe("teoria", k, tk);
      if (THEORY_EPOCAS[bk]){ if (bk !== theoryBlock){ theoryBlock = bk; cambia = true; } }
      else { theoryBlock = "all"; cambia = true; }   // introductorios (int) y sin época concreta: «Todos»
    }
    if (cambia && document.getElementById("theoryfilter")) renderTheoryFilter();
  }
  renderTheoryChips();
  const t = THEORY[k], body = document.getElementById("theorybody");
  const relHtml = (typeof relatedStripHtml === "function") ? relatedStripHtml(k, "teoria") : "";
  const porApartados = theoryPorApartados(t), trocear = !THEORY_POR_APARTADOS.includes(t.subject);
  const head = '<div class="theory-head"><span class="kick" style="color:var(--' + t.subject + ')">' + temaVisible(t.tema) + '</span><h1>' + theoryTitulo(k) + '</h1>' + '</div>' + relHtml;
  /* (02-11, P-040) en las webs del alumnado el html de los temas llega bajo demanda (js/carga_diferida.js): mientras
     tanto se pintan ya los filtros y el título del tema, en su sitio, y al llegar el texto se abre el último tema pedido */
  if (typeof textosListos === "function" && !claves.every(p => textosListos("theory", p))){
    body.innerHTML = head;
    theoryPendiente = _arg;
    Promise.all(claves.map(p => cargarTextos("theory", p))).then(() => {
      const p = theoryPendiente; if (p == null) return;
      /* (13-11, 3b-0072) si lo que llega es el texto de otro tema (p. ej. el tema por defecto, pedido al abrir «Teoría»
         desde la portada justo antes que el apartado tocado), el pendiente se deja para la carga de su propio tema: antes se
         borraba aquí y, al llegar después el texto del tema pedido, ya no había nada que abrir (solo salía la cabecera) */
      if (!theoryClaves(theorySecArg(p).k).every(x => textosListos("theory", x))){   // sin red: título y aviso (no se reintenta en bucle); al volver la conexión, se abre solo
        if (theorySecArg(p).k === k && !document.getElementById("theorysinred")){
          body.querySelector(".theory-head").insertAdjacentHTML("afterend", '<p class="empty" id="theorysinred" role="status">' + TV_SIN_RED + '</p>');
          document.getElementById("toc").innerHTML = "";   // el índice que quedaba era el del tema anterior
        }
        return;
      }
      theoryPendiente = null;
      loadTheory(p);
    });
    return;
  }
  theoryHecha = true; theoryPendiente = null;   // ya hay un tema pintado: lo pedido antes no cuenta (si llegaba o fallaba después, pisaba al que se está leyendo)
  const htmlSecs = unido ? claves.map(theoryMarcaParte).join("") : theoryMarcaSecs(t.html, t.slug);
  if (porApartados){ body.innerHTML = head; theorySplitParts(body, htmlSecs, trocear); }
  else body.innerHTML = head + htmlSecs;
  if (typeof wireRelated === "function") wireRelated(body);
  theoryTablasFicha(k, body);
  if (window.Maqueta) window.Maqueta.aplicar(body);   // (25-10) maquetación: el material de cada párrafo (js/maqueta.js)
  const hs = [...body.querySelectorAll("h2")];
  hs.forEach((h, i) => { h.id = "th-" + i; });
  body.querySelectorAll(".figimg").forEach(img => img.addEventListener("click", () => openLightbox(img.src, img.alt)));
  tvVennFiguras(body);
  /* (09-10) estantería de libros (anexo de la biblioteca de Marx): el lomo abre su ficha y la muestra */
  body.querySelectorAll(".lomo[data-libro]").forEach(b => b.addEventListener("click", () => {
    const d = body.querySelector("#libro-" + b.dataset.libro); if (!d) return;
    d.open = true; d.scrollIntoView({ block: "center", behavior: A11y.motion() });
    d.classList.add("ficha-flash"); setTimeout(() => d.classList.remove("ficha-flash"), 1400);
  }));
  const toc = document.getElementById("toc"); toc.classList.toggle("toc-larga", unido);
  if (porApartados){
    /* índice = selector de apartado (en «tema entero», salta al ancla como antes) */
    toc.innerHTML = '<div class="toc-title">فقرات الموضوع</div><ol>' +
      hs.map((h, i) => (unido && (!i || hs[i - 1].dataset.k !== h.dataset.k) ? '<li class="toc-parte">' + THEORY[h.dataset.k].title + '</li>' : '') +
        '<li><a href="' + theoryDirApartado(k, h, i) + '" data-th="th-' + i + '" data-thpart="' + i + '">' + (h.dataset.indice || h.textContent) + '</a></li>').join("") + '</ol>';
    toc.querySelectorAll("[data-thpart]").forEach(a => a.addEventListener("click", ev => {
      ev.preventDefault();
      if (theoryWhole){ theoryIrApartado(k, hs[+a.dataset.thpart], +a.dataset.thpart); return; }
      theoryShowPart(body, +a.dataset.thpart, true);
      theoryApuntaApartado(body);
    }));
    theoryShowPart(body, theoryPart, false);
    if (_sec){ const h = theorySecH(body, _sa), parts = [...body.querySelectorAll(".th-part")], pi = h ? parts.indexOf(h.closest(".th-part")) : -1;
      if (pi >= 0){ theoryShowPart(body, pi, false); h.scrollIntoView({ block: "start" }); } }
    else if (antes && theoryWhole && hs[theoryPart]) hs[theoryPart].scrollIntoView({ block: "start" });   // tema entero abierto por su segunda parte
  } else {
    toc.innerHTML = '<div class="toc-title">في هذا الموضوع</div><ol>' +
      hs.map((h, i) => '<li><a href="' + theoryDirApartado(k, h, i) + '" data-th="th-' + i + '">' + h.textContent + '</a></li>').join("") + '</ol>';
    toc.querySelectorAll("a[data-th]").forEach((a, i) => a.addEventListener("click", ev => { ev.preventDefault(); theoryIrApartado(k, hs[i], i); }));
    if (_sec){ const h = theorySecH(body, _sa); if (h) h.scrollIntoView({ block: "start" }); }
  }
  if (window.Previos) window.Previos.enToc(toc, claves[0]);   // (01-11, sesión 110) «Antes de empezar: ¿qué recuerdas…?», primera línea del índice
  body.querySelectorAll("h2[data-sec]").forEach(h => h.insertAdjacentHTML("beforeend", ' <a class="th-sec" href="' + theoryDirApartado(k, h, 0) + '" title="رابط إلى هذه الفقرة" aria-label="§' + (h.dataset.n || h.dataset.sec) + ' · ' + "رابط إلى هذه الفقرة" + '">§' + (h.dataset.n || h.dataset.sec) + '</a>'));   // (02-11, la 116) sin opacity:.55 (2,2:1) y con el nombre accesible empezando por el «N» visible   // tras el índice: el «§» no entra en sus títulos
  // (02-11, la 116) la esquina vacía de las tablas de doble entrada es una celda, no un encabezado sin texto (axe empty-table-header)
  body.querySelectorAll("table").forEach(t => { t.tabIndex = 0; });   // (02-11, la 116) en el móvil las tablas anchas se desplazan: con foco, también con el teclado
  body.querySelectorAll("thead th:empty").forEach(th => { const td = document.createElement("td"); td.className = "th-esquina"; th.replaceWith(td); });
  if (window.langFragGrc) window.langFragGrc(body);   // DUA D0.6: el griego del tema se marca con lang="grc" para el lector de pantalla
  if (window.DiccEnLinea) window.DiccEnLinea.marcar(body, t.subject, () => window.Itinerario.temaOf("teoria", k, t));   // DUA D1.3 (P3): el Diccionario dentro del texto
  if (window.Itinerario && window.Itinerario.marcarOtraWeb) window.Itinerario.marcarOtraWeb(body);   // (02-11, P-118) «… (en la web de 2.º)»
  if (typeof lugaresEn === "function") lugaresEn(body);   // (15-11) el mapa «Los lugares de…» que lleve el tema (lugaresview.js), al final: así el Diccionario no marca nada dentro de él
}

renderTheoryFilter();
/* (02-11, P-040) si el html de los temas aún no está, no se pide al arrancar: el primer tema se pinta al abrir «Teoría» */
if (typeof textosListos !== "function" || textosListos("theory")) loadTheory(theoryKey);
else document.addEventListener("DOMContentLoaded", () => {
  const prev = window.show;
  window.show = function(id){
    const out = prev.apply(this, arguments);
    const body = document.getElementById("theorybody");
    /* (02-11, P-117) si la dirección ya pide un tema que existe (#teoria/hf-aa, también desde …/teoria/hf-aa/), no se
       pinta antes el tema por defecto: se veía un segundo otro tema y su clave pasaba a la barra. El enrutado lo abre justo después */
    const pide = /^#teoria\/([^\/§?]+)/.exec(location.hash || ""), clave = pide && decodeURIComponent(pide[1]);
    if (id === "teoria" && !theoryHecha && theoryPendiente == null && !(clave && THEORY[clave])) loadTheory(theoryKey);
    return out;
  };
});
