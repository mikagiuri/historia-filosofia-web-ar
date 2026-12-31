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
const CRONO_EPOCH = { "A1-OS": "int", "A2-OS": "int", "A-GRECIA": "ant", "A9": "ant", "B-MED": "med", "B-REN": "mod", "B-MOD": "mod", "B-ILU": "ilu", "B2": "med", "B7": "ilu", "C-XIX": "con", "C-XX": "con", "C5": "con", "C7": "con", "C8": "con", "C9": "con", "C10": "con" };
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
  "B2": ["med"], "B7": ["ilu"], "C5": ["con", "con2"], "C8": ["con", "con2"], "C9": ["ilu", "con", "con2"] };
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
   en Word). Periodos como barras en flecha sobre un eje lineal de años, acontecimientos en
   etiquetas verdes bajo el eje y, debajo, una ficha por periodo (siglos, acontecimiento y
   representantes). El ancho de las etiquetas se mide con la fuente de la página, así que
   vale también para la versión en euskera. */
const EJE = { W: 1100, AX0: -700, AX1: 2100, X0: 40, X1: 1060, LBL: 14, LEAD: 16, BAR_Y: 46, BAR_H: 20, TIP: 10, GAP: 3,
  AXIS_Y: 92, YEAR_Y: 115, PILL_Y0: 128, PILL_H: 34, PILL_DY: 40, PN: 13, PD: 12 };
EJE.H = EJE.PILL_Y0 + EJE.PILL_DY + EJE.PILL_H + 6;
/* (30-12) en árabe, en espejo (véase cronoRtl): un punto y el borde izquierdo de una caja */
function ejeM(x){ return cronoRtl() ? EJE.W - x : x; }
function ejeR(x, w){ return cronoRtl() ? EJE.W - x - w : x; }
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
function ejePill(e){
  const x = ejeX(e.year), w = Math.max(ejeTextW(e.name, EJE.PN, true), ejeTextW(e.date, EJE.PD, false)) + 22;
  let left = e.lado > 0 ? x - 12 : e.lado < 0 ? x + 12 - w : x - w / 2;
  left = Math.max(6, Math.min(left, EJE.W - 6 - w));
  return { x: x, left: left, w: w, top: EJE.PILL_Y0 + (e.fila || 0) * EJE.PILL_DY };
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
  const pills = E.events.map(ejePill);
  // líneas de los acontecimientos: de la barra al eje y de debajo de los años a la etiqueta
  pills.forEach(q => {
    s += '<line class="lead" x1="' + f(ejeM(q.x)) + '" y1="' + (EJE.BAR_Y + EJE.BAR_H + 2) + '" x2="' + f(ejeM(q.x)) + '" y2="' + EJE.AXIS_Y + '"/>' +
      '<line class="lead" x1="' + f(ejeM(q.x)) + '" y1="' + (EJE.YEAR_Y + 6) + '" x2="' + f(ejeM(q.x)) + '" y2="' + q.top + '"/>';
  });
  // eje con flechas y marcas cada 100 años (sin las que caen pegadas a un rombo)
  const ay = EJE.AXIS_Y;
  s += '<line class="axis" x1="14" y1="' + ay + '" x2="' + (EJE.W - 14) + '" y2="' + ay + '"/>' +
    '<polyline class="axis" points="26,' + (ay - 7) + ' 14,' + ay + ' 26,' + (ay + 7) + '"/>' +
    '<polyline class="axis" points="' + (EJE.W - 26) + ',' + (ay - 7) + ' ' + (EJE.W - 14) + ',' + ay + ' ' + (EJE.W - 26) + ',' + (ay + 7) + '"/>';
  for (let y = EJE.AX0 + 100; y < EJE.AX1; y += 100){
    const x = ejeX(y);
    if (pills.some(q => Math.abs(q.x - x) < 10)) continue;
    const big = y % 500 === 0, d = big ? 7 : 4;
    s += '<line class="tick' + (big ? ' big' : '') + '" x1="' + f(ejeM(x)) + '" y1="' + (ay - d) + '" x2="' + f(ejeM(x)) + '" y2="' + (ay + d) + '"/>';
  }
  pills.forEach(q => { s += '<rect class="dia" x="' + f(ejeM(q.x) - 5) + '" y="' + (ay - 5) + '" width="10" height="10" transform="rotate(45 ' + f(ejeM(q.x)) + ' ' + ay + ')"/>'; });
  (E.ticks || []).forEach(t => { s += '<text class="yr" x="' + f(ejeM(ejeX(t.year))) + '" y="' + EJE.YEAR_Y + '" text-anchor="middle">' + esc(t.label) + '</text>'; });
  // etiquetas de los acontecimientos
  E.events.forEach((e, i) => {
    const q = pills[i];
    s += '<rect class="pill" x="' + f(ejeR(q.left, q.w)) + '" y="' + q.top + '" width="' + f(q.w) + '" height="' + EJE.PILL_H + '" rx="5"/>' +
      '<text class="pill-n" x="' + f(ejeM(q.left + 11)) + '" y="' + (q.top + 15) + '">' + esc(e.name) + '</text>' +
      '<text class="pill-d" x="' + f(ejeM(q.left + 11)) + '" y="' + (q.top + 29) + '">' + esc(e.date) + '</text>';
  });
  // leyenda en la segunda fila, al principio
  const ly = EJE.PILL_Y0 + EJE.PILL_DY + 10;
  s += '<rect class="pill" x="' + ejeR(EJE.X0, 18) + '" y="' + ly + '" width="18" height="12" rx="3"/>' +
    '<text class="leg" x="' + ejeM(EJE.X0 + 26) + '" y="' + (ly + 11) + '">' + esc(E.txt.leyenda) + '</text>';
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
    const ev = E.events[i] || {};
    return '<div class="eje-col eje-c" style="' + ejeVars(p) + '">' +
      '<h3 class="eje-per">' + (ejeFicha(i) ? '<button type="button" class="eje-per-btn" data-eje-epoca="' + ejeFicha(i) + '" title="' + escapeCrono(EJE_VER_EPOCA) + '">' + escapeCrono(p.name) + ' <span aria-hidden="true">›</span></button>' : escapeCrono(p.name)) + '</h3>' +
      '<p class="eje-k">' + escapeCrono(T.siglos) + '</p><p class="eje-siglos">' + escapeCrono(p.siglos) + '</p>' +
      '<p class="eje-k">' + escapeCrono(T.evento) + '</p><p class="eje-evt"><span class="eje-pill">' + escapeCrono(ev.name) +
      '</span> <span class="eje-dt">' + escapeCrono(ev.date) + '</span></p>' +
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
  return { ...E, periods: E.periods.filter((_, i) => keep[i]), events: E.events.filter((_, i) => keep[i]) };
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
/* ===== Nombres de pensadores → su ficha en «Biografías» (25-09) =====
   Tras dibujar un cronograma (líneas de tiempo SVG, fichas por épocas o eje del curso) se buscan en su
   texto los nombres de los pensadores con ficha y se convierten en enlaces (#biografias/<id>).
   Alias: los de tools/biografias_autores.txt (CRONO_ILU_ALIAS, generado; regenerar si cambia esa lista)
   + el nombre de la ficha tal como está en esta web (en euskera, «Platon», «Tomas Akinokoa»…) y su forma
   corta. Un alias que valga para dos pensadores se descarta (mejor sin enlace que con uno equivocado). */
const CRONO_ILU_ALIAS = {"homero":["Homero"],"hesiodo":["Hesíodo"],"tales":["طاليس الملطي","Tales"],"anaximandro":["Anaximandro"],"anaximenes":["Anaxímenes"],"pitagoras":["فيثاغورس الساموسي","Pitágoras"],"jenofanes":["كسينوفانس القولوفوني","Jenófanes"],"heraclito":["هيراقليطس الإفسوسي","هيراقليطس"],"parmenides":["بارمنيدس الإيلي","بارمنيدس"],"anaxagoras":["أناكساغوراس الكلازومني","Anaxágoras"],"empedocles":["أنبادوقليس الأكراغاسي","Empédocles"],"solon":["Solón"],"protagoras":["بروتاغوراس الأبديري","بروتاغوراس"],"gorgias":["غورجياس اللَّيونتيني","Gorgias"],"policleto":["Policleto"],"socrates":["سقراط"],"aspasia":["أسباسيا الميليتية","Aspasia"],"democrito":["ديموقريطس الأبديري","Demócrito"],"hipias":["هيبياس من إيليس","Hipias"],"antistenes":["Antístenes"],"aristipo":["أريستيبوس القيرواني","Aristipo"],"platon":["أفلاطون"],"diogenes":["ديوجين السينوبي","Diógenes"],"aristoteles":["أرسطو"],"pirron":["بيرون الإيلي","Pirrón"],"epicuro":["أبيقور"],"zenon":["زينون الكيتيومي"],"filolao":["فيلولاوس القروطوني","Filolao"],"arquitas":["أرخيطس الطارنتي","Arquitas"],"zenon_elea":["زينون الإيلي"],"meliso":["ميليسوس الساموسي","Meliso"],"leucipo":["Leucipo"],"trasimaco":["ثراسيماخوس القلقدوني","Trasímaco"],"espeusipo":["Espeusipo"],"arcesilao":["أرسيسيلاوس البيتاني","Arcesilao"],"carneades":["كارنيادس القوريني","Carnéades"],"teofrasto":["ثيوفراسطس الإريسوسي","Teofrasto"],"straton":["ستراتون اللامبساكي","Estratón"],"crates":["كراتس الطيبي","Crates"],"timon":["تيمون الفليوسي"],"cleantes":["كليانثس الأسوسي","Cleantes"],"crisipo":["خريسيبوس السولي","Crisipo"],"seneca":["سينيكا"],"tertuliano":["ترتليان"],"plotino":["Plotino"],"hipatia":["هيباتيا الإسكندرية","Hipatia"],"agustin":["أوغسطين","القديس أوغسطين","S. Agustín","Agustín"],"anselmo":["أنسلم الكانتربري","Anselmo"],"abelardo":["بيير أبيلار","Abelardo"],"hildegarda":["هيلدغارد فون بينغن","Hildegarda"],"averroes":["ابن رشد"],"tomas":["توما الأكويني","القديس توما","S. Tomás"],"ockham":["غيوم الأوكامي","أوكام"],"maquiavelo":["نيكولو ماكيافيلي","ماكيافيلي"],"copernico":["نيكولاس كوبرنيكوس","Copérnico"],"lutero":["مارتن لوثر","Lutero"],"calvino":["جان كالفن","Calvino"],"galileo":["غاليليو غاليلي","Galileo"],"kepler":["يوهانس كبلر","Kepler"],"harvey":["ويليام هارفي","Harvey"],"hobbes":["توماس هوبز","هوبز"],"descartes":["رونيه ديكارت","ديكارت"],"isabel":["إليزابيث البوهيمية"],"spinoza":["باروخ اسبينوزا","اسبينوزا"],"locke":["جون لوك","جون لوك"],"malebranche":["نيكولا مالبرانش","Malebranche"],"newton":["إسحاق نيوتن","Newton"],"leibniz":["غوتفريد فيلهلم لايبنتز","لايبنتز"],"berkeley":["جورج بركلي","Berkeley"],"montesquieu":["Montesquieu"],"voltaire":["Voltaire"],"hume":["ديفيد هيوم","هيوم"],"lamettrie":["جوليان أوفري دو لا ميتري","لا ميتري"],"rousseau":["جان جاك روسو","Rousseau"],"diderot":["دينيس ديدرو","Diderot"],"dalembert":["جان لورون دالامبير","D'Alembert","d'Alembert"],"baumgarten":["ألكسندر بومغارتن","Baumgarten"],"smith":["آدم سميث"],"kant":["إيمانويل كانط","كانط"],"lamarck":["جان باتيست لامارك","Lamarck"],"bentham":["بنتام","Bentham"],"gouges":["أولمب دو غوج","De Gouges"],"wollstonecraft":["ماري وولستونكرافت","Wollstonecraft"],"hegel":["جورج فيلهلم فريدريش هيغل","هيغل"],"comte":["أوغيست كونت","Comte"],"feuerbach":["لودفيغ فويرباخ","Feuerbach"],"mill":["جون ستيوارت ميل","ستيوارت ميل"],"darwin":["تشارلز داروين","داروين"],"boole":["جورج بول","Boole"],"marx":["كارل ماركس","ماركس"],"mendel":["غريغور مندل","Mendel"],"wallace":["ألفريد راسل والاس","Wallace"],"kropotkin":["بيوتر كروبوتكين","Kropotkin"],"tylor":["إدوارد ب. تايلور","Tylor"],"nietzsche":["فريدريش نيتشه","Nietzsche"],"james":["ويليام جيمس"],"freud":["سيغموند فرويد","Freud"],"frege":["غوتلوب فريجه","Frege"],"unamuno":["ميغيل دي أونامونو","Unamuno"],"whitehead":["ألفريد نورث وايتهد","Whitehead"],"weber":["ماكس فيبر","Weber"],"curie":["ماري كوري","Curie"],"russell":["برتراند راسل","Russell"],"moore":["جورج إدوارد مور","Moore"],"scheler":["ماكس شيلر","Scheler"],"schlick":["موريتس شليك","Schlick"],"einstein":["ألبرت أينشتاين","Einstein"],"ortega":["خوسيه أورتيغا إي غاسيت","Ortega"],"sapir":["إدوارد سابير","Sapir"],"duchamp":["مارسيل دوشان","Duchamp"],"wittgenstein":["لودفيغ فيتغنشتاين","Wittgenstein"],"heidegger":["مارتن هايدغر","هايدغر"],"carnap":["رودولف كارناب","Carnap"],"horkheimer":["ماكس هوركهايمر","Horkheimer"],"benjamin":["والتر بنيامين"],"whorf":["بنيامين لي وورف","Whorf"],"gadamer":["هانز-جورج غادامير","Gadamer"],"ryle":["جيلبرت رايل","Ryle"],"popper":["كارل بوبر","Popper"],"adorno":["تيودور و. أدورنو","Adorno"],"zambrano":["ماريا زامبرانو","Zambrano"],"sartre":["جان بول سارتر","Sartre"],"arendt":["حنا أرندت","Arendt"],"beauvoir":["سيمون دي بوفوار","Beauvoir"],"turing":["آلان تورينغ","Turing"],"camus":["ألبير كامو","Camus"],"shannon":["كلود شانون","Shannon"],"franklin":["روزاليند فرانكلين"],"ricoeur":["بول ريكور","Ricoeur"],"rawls":["جون رولز","Rawls"],"kuhn":["توماس كون","Kuhn"],"lyotard":["جان-فرانسوا ليوتار","Lyotard"],"bauman":["زيغمونت باومان","Bauman"],"danto":["آرثر دانتو","Danto"],"foucault":["ميشيل فوكو","Foucault"],"dickie":["جورج ديكي","Dickie"],"habermas":["يورغن هابرماس","Habermas"],"wilson":["إدوارد أو. ويلسون"],"txillardegi":["Txillardegi"],"baudrillard":["جان بودريار","Baudrillard"],"debord":["غي ديبور","Debord"],"derrida":["جاك دريدا","Derrida"],"vattimo":["جياني فاتيمو","Vattimo"],"azurmendi":["جوخي أسورمندي","Azurmendi"],"ingham":["جيوفري إنغهام","Ingham"],"nussbaum":["مارثا نوسباوم","Nussbaum"],"butler":["جوديث بتلر","Butler"],"han":["بيونغ-شول هان"],"herrero":["يايو هيريرو"],"chalmers":["ديفيد تشالمرز","Chalmers"],"klein":["ناعومي كلاين"],"preciado":["بول ب. بريسيادو","Preciado"],"bostrom":["نيك بوستروم","Bostrom"]};
let _cronoIluRe = null, _cronoIluMap = null;
function cronoIluIndex(){
  if (_cronoIluMap || typeof BIOGRAFIAS === "undefined") return _cronoIluMap;
  const cand = {};                                   /* alias → conjunto de ids */
  const add = (a, id) => { a = (a || "").trim(); if (a.length < 4) return; (cand[a] = cand[a] || new Set()).add(id); };
  Object.keys(BIOGRAFIAS).forEach(id => {
    (CRONO_ILU_ALIAS[id] || []).forEach(a => add(a, id));
    const n = BIOGRAFIAS[id].name || ""; add(n, id);
    const w = n.split(/\s+/);
    if (w.length > 1){
      if (/\s(de|del|d'|von|van)\s/i.test(n) || /[kg]oa$/i.test(n)) add(w[0], id);   /* «Tales de Mileto», «Tales Miletokoa», «Xenofanes Kolofongoa» → Tales, Xenofanes */
      else add(w[w.length - 1], id);                                                 /* «Immanuel Kant» → Kant */
    }
  });
  _cronoIluMap = new Map();
  Object.keys(cand).forEach(a => { if (cand[a].size === 1) _cronoIluMap.set(a, [...cand[a]][0]); });
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const keys = [..._cronoIluMap.keys()].sort((a, b) => b.length - a.length);   /* el más largo primero */
  /* (29-09) un nombre seguido de «de» + mayúscula que no es su alias completo es otro pensador
     («Zenón de Elea» no es Zenón de Citio): sin enlace */
  _cronoIluRe = keys.length ? new RegExp("(?<![\\p{L}\\p{N}])(" + keys.map(esc).join("|") + ")(?![\\p{L}\\p{N}])(?! de \\p{Lu})", "gu") : null;
  return _cronoIluMap;
}
function cronoIlu(root){   /* root: otra caja que enlazar (29-09: «Esquemas de autor») */
  const box = root || document.getElementById("cronobox") || document.querySelector("#cronogramas .crono-card, #cronogramas");
  if (!box || !cronoIluIndex() || !_cronoIluRe) return;
  const SVGNS = "http://www.w3.org/2000/svg";
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, { acceptNode: t =>
    t.nodeValue.trim() && !(t.parentNode && t.parentNode.closest && t.parentNode.closest("a, button, h1, h2, h3, .crono-bio, style, script")) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(t => {
    const txt = t.nodeValue; _cronoIluRe.lastIndex = 0;
    if (!_cronoIluRe.test(txt)) return;
    _cronoIluRe.lastIndex = 0;
    const inSvg = t.parentNode.namespaceURI === SVGNS;
    const frag = document.createDocumentFragment(); let last = 0, m;
    while ((m = _cronoIluRe.exec(txt))){
      if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
      const id = _cronoIluMap.get(m[1]);
      const el = inSvg ? document.createElementNS(SVGNS, "tspan") : document.createElement("a");
      el.setAttribute("class", "crono-bio"); el.setAttribute("data-biografia", id);
      if (!inSvg){ el.setAttribute("href", "#biografias/" + id); }
      el.setAttribute("role", "link"); el.setAttribute("tabindex", "0");
      el.textContent = m[1]; frag.appendChild(el); last = m.index + m[1].length;
    }
    if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
    t.parentNode.replaceChild(frag, t);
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
