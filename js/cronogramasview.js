"use strict";
/* ===== Cronogramas ===== depende de: data cronogramas.js (CRONOGRAMAS) =====
   Renderiza cada cronograma del libro (LTFH, euskera) como línea de tiempo SVG:
   carriles con rango de años (vidas/periodos) sobre un eje temporal, o secuencia de épocas. */

let cronoBlock = null;      // EJE_ID / "all" / época (ant|med|mod|ilu|con)
let cronoId = null;
let cronoEjeEpoch = null;   // (12-10) época con la que se filtra el eje por años (null = todas)
/* Título descriptivo: usa el override de cronogramas_titulos.js si existe, si no el del dato. */
function cronoTitle(c){ return (typeof CRONO_TITULOS !== "undefined" && CRONO_TITULOS[c.id]) || c.title; }

/* (12-10) época de cada cronograma del libro por su código (periodo/autores). Los de apertura (A1-OS «Viaje
   histórico», A2-OS «métodos») abarcan todas las épocas y van a «Todos» (int); el resto, a su época. */
const CRONO_EPOCH = { "A1-OS": "int", "A2-OS": "int", "A-GRECIA": "ant", "B-MED": "med", "B-REN": "mod", "B-MOD": "mod", "B-ILU": "ilu", "C-XIX": "con", "C-XX": "con", "C5": "con", "C7": "con", "C8": "con", "C9": "con", "C10": "con" };
function cronoEpochOf(c){ const code = (c && c.code) || ""; for (const p of Object.keys(CRONO_EPOCH)) if (code.indexOf(p + "-") === 0 || code === p) return CRONO_EPOCH[p]; return "int"; }
/* (24-09) el eje cronológico del curso (eje_cronologico.js, solo HF) va primero y es la portada de la sección */
const EJE_ID = "eje";
function hasEje(){ return typeof EJE_CRONOLOGICO !== "undefined"; }
function cronoBlocksPresent(){ return (hasEje() ? [EJE_ID, "all"] : ["all"]).concat([...new Set(CRONOGRAMAS.map(c => cronoEpochOf(c)).filter(e => e !== "int"))]); }
function cronoList(block){ return block === "all" ? CRONOGRAMAS : CRONOGRAMAS.filter(c => cronoEpochOf(c) === block); }

const CRONO_EPOCH_NAMES = { ant: "القديمة", med: "الوسيطة", mod: "الحديثة", ilu: "الأنوار", con: "المعاصرة" };
function cronoBlockName(b){ return b === EJE_ID ? EJE_CRONOLOGICO.txt.filtro : (b === "all" ? "الكل" : CRONO_EPOCH_NAMES[b]); }

/* ---------- año → texto (a.C. = antes de Cristo) ----------
   (24-09) el formato va en una plantilla para que el diccionario de interfaz pueda
   reordenarlo en euskera («{n} a.C.» → «K.a. {n}»). */
const CRONO_AC = "{n} ق.م";
/* (29-09) cronogramas con «groups» (escuelas): color por escuela y botones para mostrar u ocultar
   cada una; con «periods», otra fila de botones por periodo (cronoHidden guarda «g:n» y «p:n»; se reinicia
   al cambiar de cronograma). Se ve un pensador si su escuela y su periodo están activos. «fl.» = floruit */
const CRONO_GRP_COLORS = ["#2e9e6b", "#7fb069", "#e0a526", "#b44fc4", "#3fa7c9", "#a8b82e", "#9a7b5f", "#2f6fd6", "#7b61d9", "#e377c2", "#d95f02", "#54a24b", "#c0392b"];
/* (30-09) un grupo puede traer su «color» (p. ej. var(--e-ant): épocas con los colores de Biografías) */
function cronoGrpColor(k, g){ return (g && g.color) || CRONO_GRP_COLORS[k % CRONO_GRP_COLORS.length]; }
let cronoHidden = new Set(), cronoHiddenFor = null;
const CRONO_FL = "fl. ";
const CRONO_FL_NOTE = "fl. = فترة النشاط (لا تُعرف تواريخ حياته)";
function cronoBC(n){ return CRONO_AC.replace("{n}", n); }
function cronoYear(y){ if (y == null) return ""; return y < 0 ? cronoBC(-y) : "" + y; }
function cronoRange(s, e){ if (s == null || e == null) return "";
  if (s < 0 && e < 0) return cronoBC((-s) + "–" + (-e));
  if (s < 0 && e >= 0) return cronoBC(-s) + "–" + e;
  return s + "–" + e; }
function niceStep(span){ const steps = [10, 20, 25, 50, 100, 200, 250, 500, 1000];
  for (const s of steps) if (span / s <= 9) return s; return 1000; }

/* ---------- filtros ---------- */
function renderCronoFilter(){
  const box = document.getElementById("cronofilter"); if (!box) return;
  const present = cronoBlocksPresent();
  if (!present.includes(cronoBlock)) cronoBlock = present[0];
  box.innerHTML = '<span class="flabel">العصر</span>' + present.map(b =>
    '<button class="cbtn' + (b === EJE_ID ? ' cbtn-eje' : '') + '" data-cblock="' + b + '" aria-pressed="' + (b === cronoBlock) + '">' +
    (b === EJE_ID ? '<span aria-hidden="true">★ </span>' : '') + escapeCrono(cronoBlockName(b)) + '</button>').join("");
  box.querySelectorAll("[data-cblock]").forEach(b => b.addEventListener("click", () => cronoSelect(b.dataset.cblock)));
}

function renderCronoChips(){
  const box = document.getElementById("cronochips"); if (!box) return;
  if (cronoBlock === EJE_ID){ box.innerHTML = ""; box.hidden = true; return; }
  box.hidden = false;
  const list = cronoList(cronoBlock);
  if (!list.some(c => c.id === cronoId)) cronoId = list.length ? list[0].id : null;
  box.innerHTML = list.map(c =>
    '<button class="chip" data-crono="' + c.id + '" aria-pressed="' + (c.id === cronoId) + '">' + cronoTitle(c) + '</button>').join("");
  box.querySelectorAll("[data-crono]").forEach(b => b.addEventListener("click", () => loadCrono(b.dataset.crono)));
}

/* ---------- dibujo ---------- */
/* (30-12) en árabe la página se lee de derecha a izquierda y los cronogramas también: el mismo dibujo en espejo (los nombres
   y lo más antiguo, a la derecha), como ya iban las fichas del eje. Se calcula siempre de izquierda a derecha y se da la vuelta
   al escribir cada x; los textos no se anclan de otro modo: con direction:rtl su «start» ya es el borde derecho. */
function cronoRtl(){ return document.documentElement.dir === "rtl"; }
/* ancho de un rótulo (rem: tamaño de la hoja de estilo; letra: "--sans" o "--mono") */
function cronoAncho(s, rem, letra){
  const raiz = getComputedStyle(document.documentElement);
  return ejeTextW(s, rem * (parseFloat(raiz.fontSize) || 16), false, raiz.getPropertyValue(letra));
}
/* nombre de una fila: en una línea si cabe en su columna; si no, en dos, con letra algo menor (nunca cortado con «…») */
function cronoNombre(s, cabe){
  if (cronoAncho(s, .8125, "--sans") <= cabe) return { ls: [s], w: cronoAncho(s, .8125, "--sans") };
  const ps = s.split(" "); let ls = [s], w = Infinity;
  for (let i = 1; i < ps.length; i++){
    const par = [ps.slice(0, i).join(" "), ps.slice(i).join(" ")], a = Math.max(...par.map(l => cronoAncho(l, .7188, "--sans")));
    if (a < w){ ls = par; w = a; }
  }
  return { ls, w: ls.length > 1 ? w : cronoAncho(s, .8125, "--sans") };
}
function drawCrono(){
  const box = document.getElementById("cronobox"); if (!box) return;
  if (cronoBlock === EJE_ID){ box.innerHTML = ejeCard(EJE_CRONOLOGICO, cronoEjeEpoch ? CRONO_EJE_YEARS[cronoEjeEpoch] : null); return; }
  const c = CRONOGRAMAS.find(x => x.id === cronoId);
  if (!c){ box.innerHTML = '<p class="lead">اختاروا جدولًا زمنيًا.</p>'; return; }
  const span = (c.type === "timeline" && c.start != null && c.end != null) ? (cronoYear(c.start) + " – " + cronoYear(c.end)) : "";
  box.innerHTML = '<div class="crono-card"><div class="crono-h"><h2 class="crono-title">' + cronoTitle(c) + '</h2>' +
    (span ? '<span class="crono-span">' + span + '</span>' : '') + '</div>' +
    (c.type === "timeline" ? cronoSvg(c) : cronoEpochs(c)) + cronoFichasHtml(c) + '</div>';
}
/* (11-10) al pie de cada cronograma, la ficha (o fichas) de época que le corresponden (epocas_fichas.js, en Biografías):
   por el código (A-GRECIA, B-MED…) o por el tema de HF de su unidad (A9, B2, C5…); el A1 recorre toda la historia. */
const CRONO_FICHAS = { "A1-OS": "*", "A-GRECIA": ["ant"], "B-MED": ["med"], "B-REN": ["ren"], "B-MOD": ["mod"], "B-ILU": ["ilu"], "C-XIX": ["con"], "C-XX": ["con2"],
  "C5": ["con", "con2"], "C8": ["con", "con2"], "C9": ["ilu", "con", "con2"] };
const CRONO_EPOCA_TIT = "بطاقات الحقب";
function cronoFichasHtml(c){
  if (typeof EPOCAS_FICHAS === "undefined" || typeof bioNombreFicha !== "function" || !document.getElementById("biografias")) return "";
  const code = c.code || "", pref = Object.keys(CRONO_FICHAS).find(p => code.indexOf(p + "-") === 0);
  let ks = pref ? CRONO_FICHAS[pref] : null;
  if (ks === "*") ks = Object.keys(EPOCAS_FICHAS);
  if (!ks){ const It = window.Itinerario, n = It && It.gloTema ? It.gloTema({ subject: "hf", unidad: code.split("-")[0] }) : null, e = typeof n === "number" ? It.epocaFicha("hf", n) : null; ks = e ? [e] : []; }
  ks = ks.filter(k => EPOCAS_FICHAS[k]);
  if (!ks.length) return "";
  return '<p class="crono-epocas"><b>' + CRONO_EPOCA_TIT + ':</b> ' + ks.map(k => '<button type="button" class="bio-rel-a" data-eje-epoca="' + k + '">' + escapeCrono(bioNombreFicha(k)) + '</button>').join(" · ") + '</p>';
}

function cronoSvg(c){
  let axes = (c.axes || []).filter(a => a.name);
  let start = c.start, end = c.end;
  // encuadrar por si la escala no cubre todos los carriles
  axes.forEach(a => { if (a.start != null) start = Math.min(start, a.start); if (a.end != null) end = Math.max(end, a.end); });
  if (start == null || end == null || end <= start){ return '<p class="lead">—</p>'; }
  // orden cronológico (por año de inicio, luego de fin): la línea se lee de arriba a abajo en el tiempo
  const key = v => (v == null ? 1e9 : v);
  axes = axes.slice().sort((a, b) => (c.porGrupo ? key(a.grp) - key(b.grp) : 0) || key(a.start) - key(b.start) || key(a.end) - key(b.end));   // (01-10) «porGrupo»: filas juntas por grupo (p. ej. por países)
  // (29-09) con escuelas (c.groups) y periodos (c.periods): solo lo activo
  const grps = c.groups || null, pers = c.periods || null;
  if (cronoHiddenFor !== c.id){ cronoHidden = new Set(); cronoHiddenFor = c.id; }
  const hasFl = axes.some(a => a.fl);
  const total = axes.length;
  axes = axes.filter(a => !(grps && cronoHidden.has("g:" + a.grp)) && !(pers && cronoHidden.has("p:" + a.per)));
  // (07-10) con algo oculto, la escala se ajusta a lo visible (redondeada al paso del eje); con todo visible, la de siempre
  if (axes.length && axes.length < total){
    let vs = Infinity, ve = -Infinity;
    axes.forEach(a => { if (a.start != null){ vs = Math.min(vs, a.start); ve = Math.max(ve, a.end != null ? a.end : a.start); } });
    if (isFinite(vs)){
      const st = niceStep(Math.max(ve - vs, 10));
      // redondeado al paso, pero sin salirse del intervalo completo (p. ej. no pasar de hoy)
      const s0 = start, e0 = end;
      start = Math.max(s0, Math.floor(vs / st) * st); end = Math.min(e0, Math.ceil(ve / st) * st);
      if (end <= start){ start = s0; end = e0; }
    }
  }
  const legend = (pers ? cronoLegend("p", CRONO_PERIODOS, pers, CRONO_TODOS, CRONO_NINGUNO) : "") +
    (grps ? cronoLegend("g", c.groupsLabel || (grps.some(g => g.color) ? CRONO_EPOCAS : CRONO_ESCUELAS), grps, CRONO_TODAS, CRONO_NINGUNA) : "");   // (01-10) «groupsLabel»: rótulo propio de la leyenda
  if (!axes.length) return legend + '<p class="lead crono-none">' + CRONO_NONE + '</p>';

  const nombres = axes.map(a => cronoNombre(a.name, 172));
  const W = 960, gutter = Math.max(186, Math.ceil(Math.max(...nombres.map(n => n.w)) + 14)), padR = 26, padTop = 40, rowH = 30, barH = 18;
  const H = padTop + axes.length * rowH + 16;
  const x0 = gutter, x1 = W - padR;
  const xOf = y => x0 + (y - start) / (end - start) * (x1 - x0);
  const rtl = cronoRtl(), mx = x => rtl ? W - x : x, mr = (x, w) => rtl ? W - x - w : x;   // en espejo: un punto y el borde izquierdo de una caja

  let svg = '<svg class="crono-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + cronoTitle(c).replace(/"/g, "") + '">';
  // bandas alternas por periodo + rejilla + años (orientación temporal)
  const step = niceStep(end - start);
  const first = Math.ceil(start / step) * step;
  let band = 0;
  for (let y = first; y <= end; y += step){
    const x = xOf(y), xPrev = Math.max(x0, xOf(y - step));
    if (band % 2 === 0 && x - xPrev > 0)
      svg += '<rect class="band" x="' + mr(xPrev, x - xPrev).toFixed(1) + '" y="' + (padTop - 8) + '" width="' + (x - xPrev).toFixed(1) + '" height="' + (H - padTop) + '"/>';
    band++;
    svg += '<line class="grid" x1="' + mx(x).toFixed(1) + '" y1="' + (padTop - 8) + '" x2="' + mx(x).toFixed(1) + '" y2="' + (H - 8) + '"/>';
    svg += '<text class="tick-lbl" x="' + mx(Math.min(x, W - 2 - cronoAncho(cronoYear(y), .6875, "--mono") / 2)).toFixed(1) + '" y="' + (padTop - 12) + '" text-anchor="middle">' + cronoYear(y) + '</text>';
  }
  // línea del año 0 si el rango la cruza
  if (start < 0 && end > 0){ const xz = mx(xOf(0)); svg += '<line class="zero" x1="' + xz.toFixed(1) + '" y1="' + (padTop - 8) + '" x2="' + xz.toFixed(1) + '" y2="' + (H - 8) + '"/>'; }

  const colors = ["var(--accent)", "var(--accent-2)", "var(--fil)", "var(--hf)", "var(--ipc)"];
  // (07-10) «colors» en una fila: un color propio o, con varios, un degradado (influencias: del maestro al discípulo)
  let defs = "";
  const colOf = (a, i) => {
    if (a.colors && a.colors.length > 1){
      const gid = "cg-" + String(c.id).replace(/\W/g, "") + "-" + i, n = a.colors.length - 1;
      defs += '<linearGradient id="' + gid + '"' + (rtl ? ' x1="1" x2="0"' : '') + '>' + a.colors.map((k, j) => '<stop offset="' + (j / n * 100).toFixed(0) + '%" stop-color="' + k + '"/>').join("") + '</linearGradient>';
      return "url(#" + gid + ")";
    }
    if (a.colors && a.colors.length) return a.colors[0];
    return grps && a.grp != null ? cronoGrpColor(a.grp, grps[a.grp]) : colors[i % colors.length];
  };
  const esClaro = a => (a.colors || []).some(k => /^#f[0-9a-f]f[0-9a-f]f[0-9a-f]$|^#fff$/i.test(k));   // (07-10) barra con blanco (o casi)
  axes.forEach((a, i) => {
    const y = padTop + i * rowH;
    svg += '<rect class="lane-bg" x="0" y="' + (y + (rowH - barH) / 2 - 2) + '" width="' + W + '" height="' + (barH + 4) + '" rx="4" opacity="' + (i % 2 ? ".5" : ".22") + '"/>';
    const nm = nombres[i], xn = mx(8);
    svg += nm.ls.length === 1 ? '<text class="lane-lbl" x="' + xn + '" y="' + (y + rowH / 2 + 4) + '">' + escapeCrono(nm.ls[0]) + '</text>'
      : '<text class="lane-lbl lane-lbl2" x="' + xn + '" y="' + (y + rowH / 2 - 2) + '">' + nm.ls.map((l, k) => '<tspan x="' + xn + '"' + (k ? ' dy="12"' : '') + '>' + escapeCrono(l) + '</tspan>').join("") + '</text>';
    /* (30-12) años de la fila: detrás de la barra o del punto; si no caben, delante; si tampoco (barra de lado a lado), dentro */
    const anios = (lbl, xa, xb, aire) => {
      const w = cronoAncho(lbl, .6563, "--mono"), yr = y + rowH / 2 + 4;
      const [cl, x, anc] = xb + aire + w <= W - 2 ? ["bar-yr", xb + aire, "start"] : xa - aire - w >= 8 + nm.w + 6 ? ["bar-yr", xa - aire, "end"] : ["bar-lbl", xb - 8, "end"];
      return '<text class="' + cl + '" x="' + mx(x).toFixed(1) + '" y="' + yr + '" text-anchor="' + anc + '">' + lbl + '</text>';
    };
    if (a.start != null && a.end != null && a.end >= a.start){
      const bx = xOf(a.start), bw = Math.max(4, xOf(a.end) - xOf(a.start));
      const claro = esClaro(a);   // borde fino para que se vea sobre el fondo claro
      svg += '<rect class="cbar' + (claro ? ' cbar-claro' : '') + '" x="' + mr(bx, bw).toFixed(1) + '" y="' + (y + (rowH - barH) / 2) + '" width="' + bw.toFixed(1) + '" height="' + barH + '" rx="6" fill="' + colOf(a, i) + '">' +
        (a.note ? '<title>' + escapeCrono(a.note) + '</title>' : '') + '</rect>';
      svg += anios(cronoYear(a.start) + '–' + (a.vive ? '' : cronoYear(a.end)), bx, bx + bw, 6);   // (01-10) «vive»: rótulo abierto
    } else if (a.start != null){
      svg += '<circle cx="' + mx(xOf(a.start)).toFixed(1) + '" cy="' + (y + rowH / 2) + '" r="5" fill="' + colOf(a, i) + '">' +
        (a.note ? '<title>' + escapeCrono(a.note) + '</title>' : '') + '</circle>';
      svg += anios((a.fl ? CRONO_FL : "") + cronoYear(a.start), xOf(a.start), xOf(a.start), 9);
    }
  });
  if (defs) svg = svg.replace(/^(<svg[^>]*>)/, "$1<defs>" + defs + "</defs>");
  svg += '</svg>' + cronoMovil(axes.map((a, i) => {
    const barra = a.start != null && a.end != null && a.end >= a.start;
    return { nombre: a.name, ini: a.start, fin: barra ? a.end : null, claro: esClaro(a), nota: a.note,
      fechas: a.start == null ? "" : barra ? cronoYear(a.start) + "–" + (a.vive ? "" : cronoYear(a.end)) : (a.fl ? CRONO_FL : "") + cronoYear(a.start),
      color: a.colors && a.colors.length > 1 ? "linear-gradient(to " + (rtl ? "left" : "right") + "," + a.colors.join(",") + ")" : colOf(a, i) };
  }), start, end);
  if (hasFl && axes.some(a => a.fl)) svg += '<p class="crono-leg-note">' + CRONO_FL_NOTE + '</p>';
  if (c.nota) svg += '<p class="crono-leg-note">' + escapeCrono(c.nota) + '</p>';   // (07-10) nota propia del cronograma (p. ej. qué significan los colores)
  return legend + svg;
}
/* (31-12) por debajo de 900 px no se ve el dibujo ancho, sino esta versión, que cabe entera sin deslizar: cada fila lleva arriba
   el nombre y sus fechas y, debajo, su barra sobre el eje completo. Así se ven a la vez todas las barras y quién coincide con
   quién. Todo va en porcentajes del ancho (cronogramas.css); en árabe, de derecha a izquierda por sí solo.
   filas: { nombre, fechas, ini, fin (sin él, un punto), color, claro, nota } */
const CRONO_MOVIL_ANCHO = 220, CRONO_MOVIL_LETRA = 14;   // lo más estrecho que puede quedar el eje (móvil de 320 px) y la letra mayor de sus años
/* marcas del eje: el paso más corto con el que los años no se montan ni en el móvil más estrecho; los de los bordes, hacia dentro */
function cronoMovilMarcas(start, end, anio){
  const mono = getComputedStyle(document.documentElement).getPropertyValue("--mono"), pasos = [10, 20, 25, 50, 100, 200, 250, 500, 1000];
  let ms = [], antes = [];
  for (const paso of pasos){
    antes = ms; ms = [];
    for (let y = Math.ceil(start / paso) * paso; y <= end; y += paso){
      const f = (y - start) / (end - start), t = anio(y), w = ejeTextW(t, CRONO_MOVIL_LETRA, false, mono), x = f * CRONO_MOVIL_ANCHO;
      const lado = x < w / 2 ? 0 : x > CRONO_MOVIL_ANCHO - w / 2 ? 1 : .5;
      ms.push({ t, f, lado, a: x - lado * w, b: x + (1 - lado) * w });
    }
    if (ms.every((m, i) => !i || m.a - ms[i - 1].b >= 8)) break;
  }
  return ms.length < 2 && antes.length > 1 ? [antes[0], antes[antes.length - 1]] : ms;   // si solo cabría un año, el primero y el último del paso anterior
}
function cronoMovil(filas, start, end, anio = cronoYear){
  const pc = v => (v * 100).toFixed(2) + "%", fr = y => (y - start) / (end - start), ms = cronoMovilMarcas(start, end, anio), sg = cronoRtl() ? 1 : -1;
  const eje = '<div class="cm-eje" aria-hidden="true">' + ms.map(m => '<span style="inset-inline-start:' + pc(m.f) + ';transform:translateX(' + sg * m.lado * 100 + '%)">' + escapeCrono(m.t) + '</span>').join("") + '</div>';
  return '<div class="crono-movil">' + eje + '<div class="cm-filas">' +
    ms.map(m => '<i class="cm-guia" style="inset-inline-start:' + pc(m.f) + '"></i>').join("") +
    (start < 0 && end > 0 ? '<i class="cm-guia cm-cero" style="inset-inline-start:' + pc(fr(0)) + '"></i>' : '') +
    filas.map(r => '<div class="cm-fila"><p class="cm-txt"><span class="cm-nom">' + escapeCrono(r.nombre) + '</span> <span class="cm-an">' + escapeCrono(r.fechas) + '</span></p><div class="cm-pista">' +
      (r.ini == null ? '' : '<i class="cm-barra' + (r.fin == null ? ' cm-punto' : '') + (r.claro ? ' cm-claro' : '') + '" style="--x:' + pc(fr(r.ini)) + ';--w:' + pc(r.fin == null ? 0 : fr(r.fin) - fr(r.ini)) + ';background:' + r.color + '"' +
        (r.nota ? ' title="' + escapeCrono(r.nota).replace(/"/g, "&quot;") + '"' : '') + '></i>') + '</div></div>').join("") +
    '</div>' + (filas.length > 12 ? eje : '') + '</div>';   // con muchas filas, los años se repiten al pie
}
/* botones de escuela (color + nombre) y de periodo: pulsado = visible; «Todas/Todos» y «Ninguna/Ninguno» para empezar de cero */
const CRONO_ESCUELAS = "المدارس", CRONO_EPOCAS = "العصور", CRONO_TODAS = "الكل", CRONO_NINGUNA = "لا شيء",
  CRONO_PERIODOS = "العصور", CRONO_TODOS = "الكل", CRONO_NINGUNO = "لا شيء",
  CRONO_NONE = "لا شيء للعرض: فعّلوا مدرسة أو عصرًا.";
function cronoLegend(t, label, items, todas, ninguna){
  return '<div class="crono-legend" role="group" aria-label="' + label + '"><span class="flabel">' + label + '</span>' +
    items.map((g, k) => '<button type="button" class="crono-leg" data-cfil="' + t + ':' + k + '" aria-pressed="' + !cronoHidden.has(t + ":" + k) + '">' +
      (t === "g" ? '<i style="background:' + cronoGrpColor(k, g) + '"></i>' : '') + '<span>' + escapeCrono(g.name) + '</span></button>').join("") +
    '<button type="button" class="crono-leg crono-leg-all" data-cfil="' + t + ':all">' + todas + '</button>' +
    '<button type="button" class="crono-leg crono-leg-all" data-cfil="' + t + ':none">' + ninguna + '</button></div>';
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("#cronobox [data-cfil]"); if (!b) return;
  const k = b.dataset.cfil, [t, v] = k.split(":"), c = CRONOGRAMAS.find(x => x.id === cronoId);
  const items = (c && (t === "g" ? c.groups : c.periods)) || [];
  if (v === "all") items.forEach((g, i) => cronoHidden.delete(t + ":" + i));
  else if (v === "none") items.forEach((g, i) => cronoHidden.add(t + ":" + i));
  else cronoHidden.has(k) ? cronoHidden.delete(k) : cronoHidden.add(k);
  drawCrono();
  const again = document.querySelector('#cronobox [data-cfil="' + k + '"]'); if (again) again.focus();
});

function cronoEpochs(c){
  return '<div class="crono-epochs">' + (c.stages || []).map(s =>
    '<div class="epoch"><div class="ep-label">' + escapeCrono(s.label) + '</div><div class="ep-text">' + escapeCrono(s.text) + '</div></div>').join("") + '</div>';
}

/* ---------- Eje cronológico del curso (24-09) ----------
   Datos: eje_cronologico.js (generado por tools/build_eje_cronologico.py, el mismo de la lámina
   en Word). Periodos como barras en flecha sobre un eje lineal de años y, debajo, una
   ficha por periodo (siglos y representantes). Sin acontecimientos (regla del profesor, 31-12). El ancho de los rótulos se mide con la fuente de la página, así que
   vale también para la versión en euskera. */
const EJE = { W: 1100, AX0: -700, AX1: 2100, X0: 40, X1: 1060, LBL: 14, LEAD: 16, BAR_Y: 46, BAR_H: 20, TIP: 10, GAP: 3,
  AXIS_Y: 92, YEAR_Y: 115, H: 128 };
/* (30-12) en árabe, en espejo (véase cronoRtl) */
function ejeM(x){ return cronoRtl() ? EJE.W - x : x; }
function ejeX(y){ return EJE.X0 + (y - EJE.AX0) * (EJE.X1 - EJE.X0) / (EJE.AX1 - EJE.AX0); }
/* colores del periodo: barra, texto en claro (ink) y texto en oscuro (dk, o la barra) */
function ejeVars(p){ return "--pbar:" + p.bar + ";--pl:" + p.ink + ";--pd:" + (p.dk || p.bar); }

let ejeCtx = null;
function ejeTextW(s, px, bold, letra){
  if (ejeCtx === null){ try { ejeCtx = document.createElement("canvas").getContext("2d") || false; } catch (e){ ejeCtx = false; } }
  if (!ejeCtx) return String(s).length * px * (bold ? .62 : .56);
  ejeCtx.font = (bold ? "700 " : "400 ") + px + "px " + (letra || getComputedStyle(document.body).fontFamily || "sans-serif");
  return ejeCtx.measureText(String(s)).width * 1.04;
}
/* Rótulo de periodo en dos líneas: corta por el último espacio («Filosofía del / Renacimiento»). */
function ejeLines(name){ const i = name.lastIndexOf(" "); return i > 0 ? [name.slice(0, i), name.slice(i + 1)] : [name]; }

function ejeBar(i, p, n){
  const first = i === 0, last = i === n - 1, t = EJE.TIP, top = EJE.BAR_Y, bot = top + EJE.BAR_H, mid = top + EJE.BAR_H / 2;
  const xa = first ? ejeX(p.start) : ejeX(p.start) - t / 2 + EJE.GAP;
  const xb = last ? ejeX(p.end) : ejeX(p.end) - t / 2;
  const pts = [[xa, top], [xb, top], [xb + (last ? t + 6 : t), mid], [xb, bot], [xa, bot]];
  if (!first) pts.push([xa + t, mid]);
  return pts.map(q => ejeM(q[0]).toFixed(1) + "," + q[1].toFixed(1)).join(" ");
}
/* Centra cada rótulo sobre su barra y separa los que se pisan (los tres últimos periodos son cortos). */
function ejeLabelX(periods){
  const boxes = periods.map(p => {
    const w = Math.max.apply(null, ejeLines(p.name).map(l => ejeTextW(l, EJE.LBL, true)));
    const c = (ejeX(p.start) + ejeX(p.end)) / 2; return [c - w / 2, c + w / 2];
  });
  for (let k = 0; k < 200; k++){
    let moved = false;
    for (let i = 0; i < boxes.length - 1; i++){
      const a = boxes[i], b = boxes[i + 1], o = a[1] + 10 - b[0];
      if (o > .5){ a[0] -= o / 2; a[1] -= o / 2; b[0] += o / 2; b[1] += o / 2; moved = true; }
    }
    const last = boxes[boxes.length - 1], r = last[1] - (EJE.W - 6);
    if (r > 0){ last[0] -= r; last[1] -= r; moved = true; }
    if (boxes[0][0] < 6){ const d = 6 - boxes[0][0]; boxes[0][0] += d; boxes[0][1] += d; moved = true; }
    if (!moved) break;
  }
  return boxes.map(b => (b[0] + b[1]) / 2);
}
function ejeSvg(E){
  const P = E.periods, esc = escapeCrono, f = v => v.toFixed(1);
  const label = escapeCrono(E.title + ": " + P.map(p => p.name).join(", ")).replace(/"/g, "");
  let s = '<svg class="eje-svg" viewBox="0 0 ' + EJE.W + ' ' + EJE.H + '" role="img" aria-label="' + label + '">';
  const lx = ejeLabelX(P);
  P.forEach((p, i) => {
    const ls = ejeLines(p.name);
    s += '<g class="eje-c" style="' + ejeVars(p) + '"><polygon points="' + ejeBar(i, p, P.length) + '" fill="' + p.bar + '"/>' +
      '<text class="lbl" x="' + f(ejeM(lx[i])) + '" y="' + (EJE.BAR_Y - 10 - (ls.length - 1) * EJE.LEAD) + '" text-anchor="middle">' +
      ls.map((l, k) => '<tspan x="' + f(ejeM(lx[i])) + '"' + (k ? ' dy="' + EJE.LEAD + '"' : '') + '>' + esc(l) + '</tspan>').join("") + '</text></g>';
  });
  const ay = EJE.AXIS_Y;   // eje con flechas y marcas cada 100 años
  s += '<line class="axis" x1="14" y1="' + ay + '" x2="' + (EJE.W - 14) + '" y2="' + ay + '"/>' +
    '<polyline class="axis" points="26,' + (ay - 7) + ' 14,' + ay + ' 26,' + (ay + 7) + '"/>' +
    '<polyline class="axis" points="' + (EJE.W - 26) + ',' + (ay - 7) + ' ' + (EJE.W - 14) + ',' + ay + ' ' + (EJE.W - 26) + ',' + (ay + 7) + '"/>';
  for (let y = EJE.AX0 + 100; y < EJE.AX1; y += 100){
    const x = ejeX(y);
    const big = y % 500 === 0, d = big ? 7 : 4;
    s += '<line class="tick' + (big ? ' big' : '') + '" x1="' + f(ejeM(x)) + '" y1="' + (ay - d) + '" x2="' + f(ejeM(x)) + '" y2="' + (ay + d) + '"/>';
  }
  (E.ticks || []).forEach(t => { s += '<text class="yr" x="' + f(ejeM(ejeX(t.year))) + '" y="' + EJE.YEAR_Y + '" text-anchor="middle">' + esc(t.label) + '</text>'; });
  return s + '</svg>';
}

function ejeAutor(a){
  return '<span class="eje-nom">' + escapeCrono(a.nombre) + '</span>' +
    (a.fechas ? ' <span class="eje-dt">(' + escapeCrono(a.fechas.replace(/ – /g, "–")) + ')</span>' : '') +
    (a.nota ? '<span class="eje-nt">: ' + escapeCrono(a.nota) + '</span>' : '');
}
/* Representantes con los mismos niveles que la lámina: epígrafe y viñetas; las entradas sueltas
   de una columna con epígrafes van al nivel de los epígrafes (Arendt, Rawls…). */
function ejeReps(p){
  const grouped = p.reps.some(r => r.epigrafe);
  return p.reps.map(r => {
    const head = r.epigrafe ? '<p class="eje-grp">' + escapeCrono(r.epigrafe) + '</p>' : '';
    if (!r.epigrafe && grouped) return r.autores.map(a => '<p class="eje-grp eje-top">' + ejeAutor(a) + '</p>').join("");
    return head + '<ul class="eje-list">' + r.autores.map(a => '<li>' + ejeAutor(a) + '</li>').join("") + '</ul>';
  }).join("");
}
function ejeGrid(E){
  const T = E.txt;
  return '<div class="eje-grid">' + E.periods.map((p, i) => {
    return '<div class="eje-col eje-c" style="' + ejeVars(p) + '">' +
      '<h3 class="eje-per">' + (ejeFicha(i) ? '<button type="button" class="eje-per-btn" data-eje-epoca="' + ejeFicha(i) + '" title="' + escapeCrono(EJE_VER_EPOCA) + '">' + escapeCrono(p.name) + ' <span aria-hidden="true">›</span></button>' : escapeCrono(p.name)) + '</h3>' +
      '<p class="eje-k">' + escapeCrono(T.siglos) + '</p><p class="eje-siglos">' + escapeCrono(p.siglos) + '</p>' +
      '<p class="eje-k">' + escapeCrono(T.reps) + '</p>' + ejeReps(p) + '</div>';
  }).join("") + '</div>';
}
/* (10-10, Fase 3) cada periodo del eje del curso abre su ficha de época en Biografías (epocas_fichas.js), si existe.
   Los cinco periodos del eje del departamento, en orden; la Moderna (1600-1800) abre la del siglo XVII, que enlaza
   con la de la Ilustración, y la Contemporánea, la del siglo XIX, que enlaza con la de los siglos XX y XXI. */
const EJE_FICHAS = ["ant", "med", "ren", "mod", "con"], EJE_VER_EPOCA = "عرض بطاقة الحقبة";
function ejeFicha(i){
  const k = EJE_FICHAS[i];
  return k && typeof EPOCAS_FICHAS !== "undefined" && EPOCAS_FICHAS[k] && typeof loadBiografia === "function" && document.getElementById("biografias") ? k : null;
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-eje-epoca]"); if (!b) return;
  (window.show || show)("biografias"); loadBiografia("epoca-" + b.dataset.ejeEpoca);
});
/* (12-10) límites en años de cada época (de epocas_fichas.js): Antigua -600..476 · Medieval 476..1492 ·
   Moderna 1492..1680 (Renacimiento + s. XVII) · Ilustración 1680..1800 · Contemporánea 1800..hoy (2100 como tope). */
const CRONO_EJE_YEARS = { ant: [-600, 476], med: [476, 1492], mod: [1492, 1680], ilu: [1680, 1800], con: [1800, 2100] };
function ejeFiltered(E, range){
  if (!range) return E;
  const [a, b] = range;
  const keep = E.periods.map(p => p.end >= a && p.start <= b);
  return { ...E, periods: E.periods.filter((_, i) => keep[i]) };
}
function ejeCard(E, range){
  const F = ejeFiltered(E, range);
  const a0 = EJE.AX0, a1 = EJE.AX1;
  if (range){ EJE.AX0 = range[0]; EJE.AX1 = range[1]; }
  const html = '<div class="crono-card eje-card"><div class="crono-h"><h2 class="crono-title">' + escapeCrono(F.title) + '</h2>' +
    '<span class="crono-span eje-sub">' + escapeCrono(F.sub) + '</span></div>' +
    '<div class="eje-scroll" tabindex="0" role="region" aria-label="' + escapeCrono(F.title) + '">' + ejeSvg(F) + '</div>' +   // (02-11, la 116) con foco, para desplazarla con el teclado
    cronoMovil(F.periods.map(p => ({ nombre: p.name, fechas: p.siglos, ini: p.start, fin: p.end, color: p.bar })), EJE.AX0, EJE.AX1,
      y => y ? cronoYear(y) : ((E.ticks || []).find(t => t.year === 0) || { label: "0" }).label) +   // el eje rotula «1», no «0»
    (F.txt.desliza ? '<p class="eje-hint" aria-hidden="true">' + escapeCrono(cronoRtl() ? F.txt.desliza.replace(/→/g, "←") : F.txt.desliza) +   /* en espejo se desliza hacia la izquierda */
       '</p>' : '') + ejeGrid(F) + '</div>';
  EJE.AX0 = a0; EJE.AX1 = a1;
  return html;
}

/* (12-10) selección por época («Todos» o una de las cinco) o por el eje del curso */
function cronoSelect(ep){
  cronoBlock = ep;
  cronoEjeEpoch = (ep === EJE_ID || ep === "all") ? null : ep;
  if (ep === EJE_ID){ cronoId = null; }
  else { const l = cronoList(ep); cronoId = l.length ? l[0].id : null; }
  renderCronoFilter(); renderCronoChips(); drawCrono();
}
/* Enlace profundo: #cronogramas/eje o #cronogramas/<id de cronograma> (Classroom, QR). */
function loadCrono(k){
  if (typeof CRONOGRAMAS === "undefined") return;
  if (k === EJE_ID && hasEje()) cronoBlock = EJE_ID, cronoId = null, cronoEjeEpoch = null;
  else { const c = CRONOGRAMAS.find(x => x.id === k); if (!c) return; const e = cronoEpochOf(c); cronoBlock = e === "int" ? "all" : e; cronoId = k; cronoEjeEpoch = null; }   // (31-12) «int» (todas las épocas) no es un filtro: sin esto, salía el eje
  renderCronoFilter(); renderCronoChips(); drawCrono();
}

function escapeCrono(s){ return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

/* ---------- init ---------- */
/* ===== Nombres de pensadores → su ficha en «Biografías» (25-09; reglas de nombres, 31-12) =====
   Tras dibujar un cronograma (líneas de tiempo SVG, fichas por épocas o eje del curso) o los «Esquemas de autor» se buscan en su
   texto los nombres de los pensadores con ficha y se convierten en enlaces (#biografias/<id>).
   Qué formas valen (CRONO_ILU, lo escribe tools/build_biografias.js con tools/biografias_autores.txt; no se toca a mano):
   · a: las formas de esa lista, más el nombre de la ficha tal como está en esta web («Platon», «Tomas Akinokoa»…);
   · c: qué parte del nombre basta sola en las demás lenguas: p1 = la primera palabra (Tales), u1 = la última (Kant), u2 = las dos últimas;
   · o: otras personas que se llaman igual: «Ramiro de Maeztu» no es María de Maeztu.
   Una forma que valga para dos pensadores se descarta. Y se mira el nombre ENTERO que la rodea, aunque esté partido en dos líneas:
   si lleva otro nombre o apellido que no es de ese pensador, es otra persona y no se enlaza («Harriet Taylor Mill» no es John Stuart
   Mill; «Juan Damasceno» no es Juan Ginés de Sepúlveda); si es suyo, se subraya entero («Duns Escoto», «Johann G. Fichte»).
   Lo comprueba tools/check_biografias_temas.js. */
const CRONO_ILU = {"homero":{"a":["Homero"]},"hesiodo":{"a":["Hesíodo"]},"tales":{"a":["طاليس الملطي","Tales"],"c":"p1"},"anaximandro":{"a":["Anaximandro"]},"anaximenes":{"a":["Anaxímenes"]},"pitagoras":{"a":["فيثاغورس الساموسي","Pitágoras"],"c":"p1"},"filolao":{"a":["فيلولاوس القروطوني","Filolao"],"c":"p1"},"arquitas":{"a":["أرخيطس الطارنتي","Arquitas"],"c":"p1"},"jenofanes":{"a":["كسينوفانس القولوفوني","Jenófanes"],"c":"p1"},"heraclito":{"a":["هيراقليطس الإفسوسي","هيراقليطس"],"c":"p1"},"parmenides":{"a":["بارمنيدس الإيلي","بارمنيدس"],"c":"p1"},"zenon_elea":{"a":["زينون الإيلي"]},"meliso":{"a":["ميليسوس الساموسي","Meliso"],"c":"p1"},"anaxagoras":{"a":["أناكساغوراس الكلازومني","Anaxágoras"],"c":"p1"},"empedocles":{"a":["أنبادوقليس الأكراغاسي","Empédocles"],"c":"p1"},"leucipo":{"a":["Leucipo"]},"solon":{"a":["Solón"]},"protagoras":{"a":["بروتاغوراس الأبديري","بروتاغوراس"],"c":"p1"},"gorgias":{"a":["غورجياس اللَّيونتيني","Gorgias"],"c":"p1"},"trasimaco":{"a":["ثراسيماخوس القلقدوني","Trasímaco"],"c":"p1"},"policleto":{"a":["Policleto"]},"socrates":{"a":["سقراط"],"o":["Sócrates Escolástico"]},"aspasia":{"a":["أسباسيا الميليتية","Aspasia"],"c":"p1"},"democrito":{"a":["ديموقريطس الأبديري","Demócrito"],"c":"p1"},"hipias":{"a":["هيبياس من إيليس","Hipias"],"c":"p1"},"antistenes":{"a":["Antístenes"]},"aristipo":{"a":["أريستيبوس القيرواني","Aristipo"],"c":"p1"},"platon":{"a":["أفلاطون"]},"espeusipo":{"a":["Espeusipo"]},"diogenes":{"a":["ديوجين السينوبي","Diógenes"],"c":"p1","o":["ديوجين اللايرتي","Diógenes e Isidoro","Diógenes de Fenicia"]},"crates":{"a":["كراتس الطيبي","Crates"],"c":"p1"},"aristoteles":{"a":["أرسطو"]},"teofrasto":{"a":["ثيوفراسطس الإريسوسي","Teofrasto"],"c":"p1"},"straton":{"a":["ستراتون اللامبساكي","Estratón"],"c":"p1"},"pirron":{"a":["بيرون الإيلي","Pirrón"],"c":"p1"},"timon":{"a":["تيمون الفليوسي","Timón"],"c":"p1"},"arcesilao":{"a":["أرسيسيلاوس البيتاني","Arcesilao"],"c":"p1"},"carneades":{"a":["كارنيادس القوريني","Carnéades"],"c":"p1"},"epicuro":{"a":["أبيقور"]},"zenon":{"a":["زينون الكيتيومي"]},"cleantes":{"a":["كليانثس الأسوسي","Cleantes"],"c":"p1"},"crisipo":{"a":["خريسيبوس السولي","Crisipo"],"c":"p1"},"seneca":{"a":["سينيكا"]},"tertuliano":{"a":["ترتليان"]},"plotino":{"a":["Plotino"]},"hipatia":{"a":["هيباتيا الإسكندرية","Hipatia"],"c":"p1"},"agustin":{"a":["أوغسطين","القديس أوغسطين","S. Agustín","Agustín"],"c":"p1"},"escoto_erigena":{"a":["يوحنا سكوت إريجينا","Escoto Erígena","Erígena"],"c":"u1 u2"},"anselmo":{"a":["أنسلم الكانتربري","Anselmo"],"c":"p1"},"avicena":{"a":["ابن سينا"]},"abelardo":{"a":["بيير أبيلار","Abelardo"],"c":"u1"},"eloisa":{"a":["Eloísa"]},"alberto_magno":{"a":["ألبرتوس الكبير"]},"roger_bacon":{"a":["روجر بيكون"]},"hildegarda":{"a":["هيلدغارد فون بينغن","Hildegarda"],"c":"p1"},"averroes":{"a":["ابن رشد"]},"avempace":{"a":["Avempace"]},"maimonides":{"a":["Maimónides"]},"tomas":{"a":["توما الأكويني","القديس توما","santo Tomás","S. Tomás","Tomás"],"c":"p1"},"dante":{"a":["دانتي أليغييري","Dante"],"c":"p1"},"llull":{"a":["رامون يول","Llull","Raimundo Lulio"],"c":"u1"},"duns_escoto":{"a":["يوحنا دونس سكوت","دونس سكوت"],"c":"u2"},"ockham":{"a":["غيوم الأوكامي","أوكام"],"c":"u1"},"nicolas_cusa":{"a":["نيقولاوس الكوزي","Cusano"]},"maquiavelo":{"a":["نيكولو ماكيافيلي","ماكيافيلي"],"c":"u1"},"erasmo":{"a":["إيراسموس الروتردامي","إيراسموس"],"c":"p1"},"pico":{"a":["جيوفاني بيكو ديلا ميراندولا","بيكو ديلا ميراندولا"]},"tomas_moro":{"a":["توماس مور"]},"giordano_bruno":{"a":["جوردانو برونو"]},"francis_bacon":{"a":["فرنسيس بيكون","Bacon"],"c":"u1","o":["روجر بيكون"]},"copernico":{"a":["نيكولاس كوبرنيكوس","Copérnico"],"c":"u1"},"lutero":{"a":["مارتن لوثر","Lutero"],"c":"u1"},"calvino":{"a":["جان كالفن","Calvino"],"c":"u1"},"galileo":{"a":["غاليليو غاليلي","Galileo"],"c":"p1"},"kepler":{"a":["يوهانس كبلر","Kepler"],"c":"u1"},"harvey":{"a":["ويليام هارفي","Harvey"],"c":"u1","o":["David Harvey"]},"hobbes":{"a":["توماس هوبز","هوبز"],"c":"u1"},"descartes":{"a":["رونيه ديكارت","ديكارت"],"c":"u1"},"isabel":{"a":["إليزابيث البوهيمية"]},"spinoza":{"a":["باروخ اسبينوزا","اسبينوزا"],"c":"u1"},"locke":{"a":["جون لوك","جون لوك"],"c":"u1"},"malebranche":{"a":["نيكولا مالبرانش","Malebranche"],"c":"u1"},"newton":{"a":["إسحاق نيوتن","Newton"],"c":"u1"},"leibniz":{"a":["غوتفريد فيلهلم لايبنتز","لايبنتز"],"c":"u1"},"berkeley":{"a":["جورج بركلي","Berkeley"],"c":"u1"},"montesquieu":{"a":["Montesquieu"]},"helvetius":{"a":["كلود أدريان هلفيتيوس","Helvétius","Helvecio"],"c":"u1"},"holbach":{"a":["البارون دولباخ","Holbach","d'Holbach","D'Holbach"],"c":"u1"},"hamilton":{"a":["ألكسندر هاملتون"]},"voltaire":{"a":["Voltaire"]},"hume":{"a":["ديفيد هيوم","هيوم"],"c":"u1"},"lamettrie":{"a":["جوليان أوفري دو لا ميتري","لا ميتري"],"c":"u2"},"rousseau":{"a":["جان جاك روسو","Rousseau"],"c":"u1"},"diderot":{"a":["دينيس ديدرو","Diderot"],"c":"u1"},"dalembert":{"a":["جان لورون دالامبير","D'Alembert","d'Alembert"],"c":"u1"},"baumgarten":{"a":["ألكسندر بومغارتن","Baumgarten"],"c":"u1"},"smith":{"a":["آدم سميث","Smith"],"c":"u1"},"kant":{"a":["إيمانويل كانط","كانط"],"c":"u1"},"lamarck":{"a":["جان باتيست لامارك","Lamarck"],"c":"u1"},"bentham":{"a":["بنتام","Bentham"],"c":"u1"},"gouges":{"a":["أولمب دو غوج","De Gouges"]},"wollstonecraft":{"a":["ماري وولستونكرافت","Wollstonecraft"],"c":"u1"},"hegel":{"a":["جورج فيلهلم فريدريش هيغل","هيغل"],"c":"u1"},"comte":{"a":["أوغيست كونت","Comte"],"c":"u1"},"feuerbach":{"a":["لودفيغ فويرباخ","Feuerbach"],"c":"u1"},"mill":{"a":["جون ستيوارت ميل","ستيوارت ميل","Mill"],"c":"u1 u2"},"darwin":{"a":["تشارلز داروين","داروين"],"c":"u1"},"euler":{"a":["ليونهارد أويلر","Euler"],"c":"u1"},"de_morgan":{"a":["أوغسطس دي مورغان","دي مورغان"],"c":"u2"},"boole":{"a":["جورج بول","Boole"],"c":"u1"},"venn":{"a":["جون فن","Venn"],"c":"u1"},"marx":{"a":["كارل ماركس","ماركس"],"c":"u1"},"mendel":{"a":["غريغور مندل","Mendel"],"c":"u1"},"wallace":{"a":["ألفريد راسل والاس","Wallace"],"c":"u1"},"kropotkin":{"a":["بيوتر كروبوتكين","Kropotkin"],"c":"u1"},"tylor":{"a":["إدوارد ب. تايلور","Tylor"],"c":"u1"},"nietzsche":{"a":["فريدريش نيتشه","Nietzsche"],"c":"u1"},"james":{"a":["ويليام جيمس"]},"freud":{"a":["سيغموند فرويد","Freud"],"c":"u1"},"frege":{"a":["غوتلوب فريجه","Frege"],"c":"u1"},"unamuno":{"a":["ميغيل دي أونامونو","Unamuno"],"c":"u1"},"whitehead":{"a":["ألفريد نورث وايتهد","Whitehead"],"c":"u1"},"weber":{"a":["ماكس فيبر","Weber"],"c":"u1","o":["Ernst Weber","Loewenstein y Weber"]},"curie":{"a":["ماري كوري","Curie"],"c":"u1","o":["laboratorio Curie"]},"russell":{"a":["برتراند راسل","Russell"],"c":"u1","o":["Stuart Russell"]},"moore":{"a":["جورج إدوارد مور","Moore"],"c":"u1"},"scheler":{"a":["ماكس شيلر","Scheler"],"c":"u1"},"schlick":{"a":["موريتس شليك","Schlick"],"c":"u1"},"einstein":{"a":["ألبرت أينشتاين","Einstein"],"c":"u1"},"ortega":{"a":["خوسيه أورتيغا إي غاسيت","Ortega"]},"sapir":{"a":["إدوارد سابير","Sapir"],"c":"u1"},"duchamp":{"a":["مارسيل دوشان","Duchamp"],"c":"u1"},"wittgenstein":{"a":["لودفيغ فيتغنشتاين","Wittgenstein"],"c":"u1"},"heidegger":{"a":["مارتن هايدغر","هايدغر"],"c":"u1"},"carnap":{"a":["رودولف كارناب","Carnap"],"c":"u1"},"horkheimer":{"a":["ماكس هوركهايمر","Horkheimer"],"c":"u1"},"benjamin":{"a":["والتر بنيامين"]},"whorf":{"a":["بنيامين لي وورف","Whorf"],"c":"u1"},"gadamer":{"a":["هانز-جورج غادامير","Gadamer"],"c":"u1"},"ryle":{"a":["جيلبرت رايل","Ryle"],"c":"u1"},"popper":{"a":["كارل بوبر","Popper"],"c":"u1"},"adorno":{"a":["تيودور و. أدورنو","Adorno"],"c":"u1"},"zambrano":{"a":["ماريا زامبرانو","Zambrano"],"c":"u1"},"sartre":{"a":["جان بول سارتر","Sartre"],"c":"u1"},"arendt":{"a":["حنا أرندت","Arendt"],"c":"u1"},"beauvoir":{"a":["سيمون دي بوفوار","Beauvoir"],"c":"u1"},"turing":{"a":["آلان تورينغ","Turing"],"c":"u1"},"camus":{"a":["ألبير كامو","Camus"],"c":"u1"},"shannon":{"a":["كلود شانون","Shannon"],"c":"u1"},"franklin":{"a":["روزاليند فرانكلين"]},"ricoeur":{"a":["بول ريكور","Ricoeur"],"c":"u1"},"rawls":{"a":["جون رولز","Rawls"],"c":"u1"},"kuhn":{"a":["توماس كون","Kuhn"],"c":"u1"},"lyotard":{"a":["جان-فرانسوا ليوتار","Lyotard"],"c":"u1"},"bauman":{"a":["زيغمونت باومان","Bauman"],"c":"u1"},"danto":{"a":["آرثر دانتو","Danto"],"c":"u1"},"foucault":{"a":["ميشيل فوكو","Foucault"],"c":"u1"},"dickie":{"a":["جورج ديكي","Dickie"],"c":"u1"},"habermas":{"a":["يورغن هابرماس","Habermas"],"c":"u1"},"wilson":{"a":["إدوارد أو. ويلسون","Wilson"],"c":"u1"},"txillardegi":{"a":["Txillardegi"]},"baudrillard":{"a":["جان بودريار","Baudrillard"],"c":"u1"},"debord":{"a":["غي ديبور","Debord"],"c":"u1"},"derrida":{"a":["جاك دريدا","Derrida"],"c":"u1"},"vattimo":{"a":["جياني فاتيمو","Vattimo"],"c":"u1"},"azurmendi":{"a":["جوخي أسورمندي","Azurmendi"],"c":"u1"},"ingham":{"a":["جيوفري إنغهام","Ingham"],"c":"u1"},"nussbaum":{"a":["مارثا نوسباوم","Nussbaum"],"c":"u1"},"butler":{"a":["جوديث بتلر","Butler"],"c":"u1","o":["Joseph Butler"]},"han":{"a":["بيونغ-شول هان"]},"herrero":{"a":["يايو هيريرو"]},"chalmers":{"a":["ديفيد تشالمرز","Chalmers"],"c":"u1","o":["Alan Chalmers"]},"klein":{"a":["ناعومي كلاين","Klein"],"c":"u1"},"preciado":{"a":["بول ب. بريسيادو","Preciado"],"c":"u1"},"bostrom":{"a":["نيك بوستروم","Bostrom"],"c":"u1"},"campanella":{"a":["توماسو كامبانيلا","Campanella"],"c":"u1"},"morelly":{"a":["إتيان غابرييل موريلي","Morelly"],"c":"u1"},"mably":{"a":["غابرييل بونو دو مابلي","Mably"],"c":"u1"},"babeuf":{"a":["فرانسوا-نويل بابوف","Babeuf"],"c":"u1"},"buonarroti":{"a":["فيليبو بوناروتي","Buonarroti"],"c":"u1"},"hebert":{"a":["جاك-رونيه إيبير","Hébert"],"c":"u1"},"roux":{"a":["جاك رو","Roux"],"c":"u1"},"leclerc":{"a":["تيوفيل لوكلير","Leclerc"],"c":"u1"},"godwin":{"a":["ويليام غودوين","Godwin"],"c":"u1"},"jefferson":{"a":["توماس جيفرسون","Jefferson"],"c":"u1"},"malthus":{"a":["توماس روبرت مالتوس","Malthus"],"c":"u1"},"laborde":{"a":["ألكسندر دو لابورد","Laborde"],"c":"u1"},"saint-simon":{"a":["هنري دو سان سيمون","Saint-Simon"],"c":"u1"},"fourier":{"a":["شارل فورييه","Fourier"],"c":"u1"},"owen":{"a":["روبرت أوين","Owen"],"c":"u1"},"thompson":{"a":["ويليام طومسون","Thompson"],"c":"u1","o":["Dennis Thompson","E. P. Thompson","Varela, Thompson y Rosch"]},"considerant":{"a":["فيكتور كونسيديران","Considerant"],"c":"u1"},"cabet":{"a":["إتيين كابيه","Cabet"],"c":"u1"},"lamennais":{"a":["فيليسيتي دو لامينيه","Lamennais"],"c":"u1"},"dezamy":{"a":["تيودور ديزامي","Dézamy"],"c":"u1"},"gay":{"a":["جول غاي"]},"proudhon":{"a":["بيير-جوزيف برودون","Proudhon"],"c":"u1"},"lessing":{"a":["غوتهولد إفرايم لسينغ","Lessing"],"c":"u1"},"mendelssohn":{"a":["موسى مندلسون","Mendelssohn"],"c":"u1"},"jacobi":{"a":["فريدريش هاينريش ياكوبي","Jacobi"],"c":"u1"},"hamann":{"a":["يوهان غيورغ هامان","Hamann"],"c":"u1"},"herder":{"a":["يوهان غوتفريد هردر","Herder"],"c":"u1"},"goethe":{"a":["يوهان فولفغانغ فون غوته","Goethe"],"c":"u1"},"schiller":{"a":["فريدريش شيلر","Schiller"],"c":"u1"},"fichte":{"a":["يوهان غوتليب فيشته","Fichte"],"c":"u1"},"schelling":{"a":["فريدريش فيلهلم يوزف شيلينغ","Schelling"],"c":"u1"},"holderlin":{"a":["فريدريش هولدرلين","Hölderlin"],"c":"u1"},"novalis":{"a":["Novalis"]},"schlegel":{"a":["فريدريش شليغل"]},"schleiermacher":{"a":["فريدريش شلايرماخر","Schleiermacher"],"c":"u1"},"heine":{"a":["هاينريش هاينه","Heine"],"c":"u1"},"balzac":{"a":["أونوريه دي بلزاك","Balzac"],"c":"u1"},"dickens":{"a":["تشارلز ديكنز","Dickens"],"c":"u1"},"buchner":{"a":["جورج بوخنر","Büchner"],"c":"u1"},"confucio":{"a":["Confucio"]},"mencio":{"a":["Mencio"]},"epicteto":{"a":["Epicteto"]},"marco_aurelio":{"a":["ماركوس أوريليوس"]},"montaigne":{"a":["ميشيل دي مونتين","Montaigne"],"c":"u1"},"pascal":{"a":["بليز باسكال","Pascal"],"c":"u1"},"schopenhauer":{"a":["آرثر شوبنهاور","Schopenhauer"],"c":"u1"},"kierkegaard":{"a":["سورين كيركغارد","Kierkegaard"],"c":"u1"},"buda":{"a":["سيدهارتا غوتاما، بوذا","Buda","Siddhartha Gautama"],"c":"u1"},"lao_zi":{"a":["لاو تسي","Laozi","Lao Tse"]},"leonardo":{"a":["ليوناردو دا فينشي"]},"du_chatelet":{"a":["إميلي دو شاتلييه","Du Châtelet"]},"bergson":{"a":["هنري برغسون","Bergson"],"c":"u1"},"husserl":{"a":["إدموند هوسرل","Husserl"],"c":"u1"},"jaspers":{"a":["كارل ياسبرس","Jaspers"],"c":"u1"},"marcuse":{"a":["هربرت ماركوز","Marcuse"],"c":"u1"},"gramsci":{"a":["أنطونيو غرامشي","Gramsci"],"c":"u1"},"luxemburgo":{"a":["روزا لوكسمبورغ","Luxemburgo","Luxemburg"],"c":"u1"},"kollontai":{"a":["ألكسندرا كولونتاي","Kollontai","Kollontái"],"c":"u1"},"weil":{"a":["سيمون فايل","Weil"],"c":"u1"},"dewey":{"a":["جون ديوي","Dewey"],"c":"u1"},"rorty":{"a":["ريتشارد رورتي","Rorty"],"c":"u1"},"deleuze":{"a":["جيل دولوز","Deleuze"],"c":"u1"},"feyerabend":{"a":["بول فييرابند","Feyerabend"],"c":"u1"},"bayle":{"a":["بيير بايل","Bayle"],"c":"u1"},"quintiliano":{"a":["Quintiliano","Marco Fabio Quintiliano"]},"isidoro":{"a":["إيسيدور الإشبيلي","Isidoro","San Isidoro"],"c":"p1","o":["Diógenes e Isidoro","Isidoro de Gaza"]},"vives":{"a":["خوان لويس بيبيس","Vives"],"c":"u1"},"vitoria":{"a":["فرانسيسكو دي فيتوريا"]},"las_casas":{"a":["بارتولومي دي لاس كاساس","Las Casas"]},"sepulveda":{"a":["خوان خينيس دي سيبولبيدا","Sepúlveda"],"c":"u1"},"servet":{"a":["ميغيل سيرفيت","Servet"],"c":"u1"},"suarez":{"a":["فرانسيسكو سواريز","Suárez"],"c":"u1"},"gracian":{"a":["بالتاسار غراسيان","Gracián"],"c":"u1"},"feijoo":{"a":["بينيتو خيرونيمو فيخوو","Feijoo"],"c":"u1"},"jovellanos":{"a":["غاسبار ملتشور دي خوبيلانوس","Jovellanos"],"c":"u1"},"balmes":{"a":["خايمي بالميس","Balmes","Jaume Balmes"],"c":"u1"},"gaos":{"a":["خوسيه غاوس","Gaos"],"c":"u1"},"hiparquia":{"a":["هيبارخيا المارونية","Hiparquía"],"c":"p1"},"porete":{"a":["مارغريتا بوريتي","Porete"],"c":"u1"},"pizan":{"a":["كريستين دي بيزان","Pizan"],"c":"u1"},"maeztu":{"a":["ماريا دي مايثتو","Maeztu"],"c":"u1","o":["Ramiro de Maeztu"]},"salome":{"a":["لو أندرياس-سالومي","Salomé"]},"heller":{"a":["أغنيس هيلر","Heller"],"c":"u1"},"ciceron":{"a":["ماركوس توليوس شيشرون","Cicerón","Tulio"],"c":"u1"},"boecio":{"a":["Boecio","Severino Boecio"]},"al_kindi":{"a":["Al-Kindi","al-Kindi","Alkindi"]},"al_ghazali":{"a":["Al-Ghazali","al-Ghazali","Algazel","Algacel"]},"buenaventura":{"a":["Buenaventura","san Buenaventura","San Buenaventura","Juan de Fidanza"]},"paley":{"a":["ويليام بيلي","Paley"],"c":"u1"},"copleston":{"a":["فريدريك كوبلستون","Copleston","F. C. Copleston"],"c":"u1"},"condorcet":{"a":["نيكولا دي كوندورسيه","Condorcet"],"c":"u1"},"zetkin":{"a":["كلارا زتكين","Zetkin"],"c":"u1"}};
const cronoIluNorma = t => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
/* palabras que van con mayúscula por abrir la frase y no son un nombre: «Para Kant», «De Marx a Freud» (es, eu, fr, en, nl) */
const CRONO_ILU_NEXOS = new Set(("a al ante antes como con contra cuando de del desde después e el en entre era es esto frente hacia hasta la las lo los mientras ni no o para pero por porque primer que qué quién según segundo si sin sobre solo también tras un una y ya " +
  "baina bigarren edo eta ez ere lehen nola zergatik " + "après au aux avant avec ce ces chez comme contre dans des du en est et il le les mais ou où par pour pourquoi premier puis quand sans second selon si sous sur un une vers " +
  "after against and as at before but by first for from how if in is like of on or second the then to why with " + "bij door eerste het hoe maar met na naar om op over tegen tweede uit van voor waarom " +
  "عند من في مع إلى على عن بين ضد حسب بحسب لدى أما كما ثم أكاديمية حديقة مدرسة").split(" ").map(cronoIluNorma));
const CRONO_ILU_TITULOS = new Set("san santo santa s saint sainte sankt sint st sir القديس".split(" ").map(cronoIluNorma));   // «San Anselmo» sigue siendo Anselmo
/* ficha: { id, name } → sus formas: [texto, ¿basta sola?] */
function cronoIluFormas(name, dato){
  const w = (name || "").split(/\s+/), n = w.length, out = (dato.a || []).map(a => [a, true]);
  out.push([name, true]);
  if (n > 1) [1, 2].forEach(k => { if (k < n){
    out.push([w.slice(0, k).join(" "), (dato.c || "").includes("p" + k)]);
    out.push([w.slice(-k).join(" "), (dato.c || "").includes("u" + k)]);
  } });
  return out.filter(([a, sola]) => a && a.trim().length >= 4 && (sola || !/^\p{Ll}|\s\p{Ll}\S*$/u.test(a)));   // no «de Ockham» ni «Hiparquia de»
}
/* índice para una lista de fichas; separado de la página para poder comprobarlo sin navegador */
function cronoIluCrear(fichas, datos, lengua){
  const cand = new Map(), quien = {};
  Object.keys(fichas).forEach(id => {
    const d = datos[id] || {}, name = fichas[id].name || "", piezas = new Set();
    [name].concat(d.a || []).forEach(x => x.split(/[\s-]+/).forEach(p => { p = cronoIluNorma(p); if (p) piezas.add(p); const q = p.replace(/^[dl]['’]/, ""); if (q) piezas.add(q); }));
    quien[id] = { piezas, otros: d.o || [] };
    cronoIluFormas(name, d).forEach(([a, sola]) => { if (!cand.has(a)) cand.set(a, new Map()); const m = cand.get(a); m.set(id, m.get(id) || sola); });
  });
  const formas = new Map(), conocidos = [];
  cand.forEach((m, a) => {
    const solas = [...m].filter(x => x[1]), l = solas.length ? solas : [...m];
    if (l.length === 1){ formas.set(a, { id: l[0][0], sola: l[0][1] }); if (l[0][1]) conocidos.push(cronoIluNorma(a)); }
  });
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), claves = [...formas.keys()].sort((a, b) => b.length - a.length);   /* la más larga primero */
  return { formas, quien, conocidos, eu: lengua === "eu", re: claves.length ? new RegExp("(?<![\\p{L}\\p{N}])(" + claves.map(esc).join("|") + ")(?![\\p{L}\\p{N}])", "gu") : null };
}
/* tramos de un texto que nombran a un pensador con ficha: [{ i, f, id }]. rotulo: el texto entero es el nombre de una fila */
function cronoIluTramos(ix, txt, rotulo){
  const out = []; if (!ix || !ix.re) return out;
  const mayus = t => /^\p{Lu}/u.test(t), siglas = t => /^[\p{Lu}\d]{2,}$/u.test(t), arabe = t => /^\p{Script=Arabic}/u.test(t);
  const inicial = t => /^(?:[\p{Lu}\p{Lo}]\.-?)+$/u.test(t);
  /* ¿es esa palabra parte del nombre de este pensador? 2 = una palabra suya; 1 = una inicial suya; 0 = no */
  const suya = (t, q) => {
    if (inicial(t) && arabe(t)) return 1;   // en árabe la inicial depende de cómo se translitere: no decide
    if (inicial(t)) return t.split(/[.-]+/).filter(Boolean).every(l => [...q.piezas].some(p => p[0] === cronoIluNorma(l))) ? 1 : 0;
    const ps = t.split("-").map(cronoIluNorma).filter(Boolean);
    const una = p => q.piezas.has(p) || q.piezas.has(p.replace(/^[dl]['’]/, "")) || (arabe(p) && q.piezas.has(p.slice(1))) ||
      (ix.eu && [...q.piezas].some(x => x.length > 4 && p.startsWith(x.slice(0, -1))));   // euskera: «Akinokoarengana»
    return ps.length && ps.every(una) ? 2 : 0;
  };
  const conocido = t => { const n = cronoIluNorma(t); return ix.conocidos.some(c => n === c || (ix.eu && n.startsWith(c))); };   // «Humek Kant…»: otro pensador, no un nombre de pila
  const ajena = t => {   // ¿un nombre o apellido de otra persona?
    if (t === "قبل") return true;   // «ما قبل سقراط»: los presocráticos, no Sócrates
    if (arabe(t)) return !!rotulo && !CRONO_ILU_NEXOS.has(cronoIluNorma(t));   // el árabe no tiene mayúsculas: solo se sabe en el nombre de una fila
    if (!mayus(t) && !/^d['’]\p{Lu}/u.test(t)) return false;
    return !siglas(t) && !/^K\.\s?[ao]\.?$/.test(t) && !CRONO_ILU_NEXOS.has(cronoIluNorma(t)) && !CRONO_ILU_TITULOS.has(cronoIluNorma(t)) && !conocido(t);
  };
  let hasta = 0, m; ix.re.lastIndex = 0;
  while ((m = ix.re.exec(txt))){
    const forma = ix.formas.get(m[1]), q = ix.quien[forma.id];
    let i = m.index, f = i + m[1].length, entero = forma.sola, otra = false;
    if (q.otros.some(o => { for (let k = txt.indexOf(o); k >= 0; k = txt.indexOf(o, k + 1)) if (k <= i && f <= k + o.length) return true; return false; })){ ix.re.lastIndex = i + 1; continue; }
    /* hacia atrás */
    for (;;){
      const p = /(?:^|[\s(«"“'‘¿¡])([^\s(«"“¿¡]+)[ \u00a0]$/u.exec(txt.slice(hasta, i)); if (!p) break;
      const t = p[1], ini = hasta + p.index + p[0].indexOf(t);
      if (/[,;:!?)»”…]$/.test(t) || (/\.$/.test(t) && !inicial(t))) break;
      const s = suya(t, q);
      if (s && (mayus(t) || arabe(t))){ i = ini; if (s === 2) entero = true; continue; }
      if (s){   // «de», «von» en medio de su nombre
        const pp = /(?:^|[\s(«"“¿¡])([^\s(«"“¿¡]+)[ \u00a0]$/u.exec(txt.slice(hasta, ini));
        if (pp && mayus(pp[1]) && suya(pp[1], q)){ i = hasta + pp.index + pp[0].indexOf(pp[1]); entero = true; continue; }
        break;
      }
      otra = ajena(t); break;
    }
    /* hacia delante */
    while (!otra){
      const p = /^[ \u00a0]([^\s,;:.!?)»”…(]+(?:\.(?:\p{L}\.)*)?)/u.exec(txt.slice(f)); if (!p) break;
      let t = p[1].replace(/['’]s$/, ""); if (/\.$/.test(t) && !inicial(t)) t = t.slice(0, -1);
      const s = suya(t, q);
      if (s && (mayus(t) || arabe(t) || /^d['’]/.test(t))){ f += 1 + t.length; if (s === 2) entero = true; continue; }
      const pp = new RegExp("^[ \\u00a0]" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[ \\u00a0]([^\\s,;:.!?)»”…(]+)", "u").exec(txt.slice(f));
      if (s && pp && (mayus(pp[1]) || arabe(pp[1])) && suya(pp[1], q)){ f += pp[0].length; entero = true; continue; }   // «Ortega y Gasset»
      if (/^(?:de|del|von|van)$/.test(t)){ otra = !!pp && mayus(pp[1]); break; }   // «Zenón de Elea» no es Zenón de Citio
      otra = ajena(t); break;
    }
    if (otra || !entero){ ix.re.lastIndex = m.index + 1; continue; }
    out.push({ i, f, id: forma.id }); hasta = f; ix.re.lastIndex = f;
  }
  return out;
}
let _cronoIluIx = null;
function cronoIlu(root){   /* root: otra caja que enlazar (29-09: «Esquemas de autor») */
  const box = root || document.getElementById("cronobox") || document.querySelector("#cronogramas .crono-card, #cronogramas");
  if (!box || typeof BIOGRAFIAS === "undefined") return;
  _cronoIluIx = _cronoIluIx || cronoIluCrear(BIOGRAFIAS, CRONO_ILU, document.documentElement.lang);
  const SVGNS = "http://www.w3.org/2000/svg";
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, { acceptNode: t =>
    t.nodeValue.trim() && !(t.parentNode && t.parentNode.closest && t.parentNode.closest("a, button, h1, h2, h3, .crono-bio, style, script, title")) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  /* un rótulo del dibujo puede ir en varias líneas (un <tspan> cada una): se lee entero */
  const grupos = new Map(); while (walker.nextNode()){ const t = walker.currentNode, g = t.parentNode.closest("text") || t; if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(t); }
  grupos.forEach(nodes => {
    const txt = nodes.map(t => t.nodeValue).join(" "), tramos = cronoIluTramos(_cronoIluIx, txt, !!nodes[0].parentNode.closest(".lane-lbl, .cm-nom"));
    if (!tramos.length) return;
    let base = 0; const vistos = new Set();
    nodes.forEach(t => {
      const v = t.nodeValue, inSvg = t.parentNode.namespaceURI === SVGNS, frag = document.createDocumentFragment(); let last = 0;
      tramos.forEach(r => {
        const i = Math.max(0, r.i - base), f = Math.min(v.length, r.f - base); if (f <= i) return;
        if (i > last) frag.appendChild(document.createTextNode(v.slice(last, i)));
        const el = inSvg ? document.createElementNS(SVGNS, "tspan") : document.createElement("a");
        el.setAttribute("class", "crono-bio"); el.setAttribute("data-biografia", r.id);
        if (!inSvg){ el.setAttribute("href", "#biografias/" + r.id); }
        el.setAttribute("role", "link"); el.setAttribute("tabindex", vistos.has(r) ? "-1" : "0"); vistos.add(r);   // partido en dos líneas: un solo alto con el tabulador
        el.textContent = v.slice(i, f); frag.appendChild(el); last = f;
      });
      base += v.length + 1;
      if (!last) return;
      if (last < v.length) frag.appendChild(document.createTextNode(v.slice(last)));
      t.parentNode.replaceChild(frag, t);
    });
  });
  box.querySelectorAll(".crono-bio:not([data-wired])").forEach(el => {
    el.setAttribute("data-wired", "1");
    const go = e => { e.preventDefault(); if (typeof show === "function") show("biografias"); if (typeof loadBiografia === "function") loadBiografia(el.getAttribute("data-biografia")); };
    el.addEventListener("click", go);
    el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") go(e); });
  });
}
(function(){
  const css = document.createElement("style");
  css.textContent = "#resumenes a.crono-bio{cursor:pointer;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:2px;color:inherit}#resumenes a.crono-bio:hover{text-decoration-style:solid}" +
    "#cronogramas .crono-bio{cursor:pointer;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:2px;color:inherit}" +
    "#cronogramas a.crono-bio:hover,#cronogramas tspan.crono-bio:hover{text-decoration-style:solid}" +
    "#cronogramas tspan.crono-bio{text-decoration:underline;fill:currentColor}";
  document.head.appendChild(css);
  /* se engancha a drawCrono, que es quien pinta cada cronograma */
  if (typeof drawCrono === "function"){ const _d = drawCrono; drawCrono = function(){ const r = _d.apply(this, arguments); try { cronoIlu(); } catch (e) {} return r; }; }
})();

function initCrono(){ if (typeof CRONOGRAMAS === "undefined") return; renderCronoFilter(); renderCronoChips(); drawCrono(); }
document.addEventListener("DOMContentLoaded", initCrono);
/* los dibujos miden sus etiquetas con la fuente de la página: se vuelve a dibujar cuando esta termina de cargar */
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
  if (document.querySelector("#cronogramas .eje-card, #cronogramas .crono-svg")) drawCrono();
});
(function(){ const nav = document.getElementById("tabs"); if (nav) nav.addEventListener("click", e => {
  const b = e.target.closest("button"); if (b && b.dataset.view === "cronogramas") initCrono();
}); })();
