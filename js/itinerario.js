"use strict";
/* ===== Viaje del alumno (29-09-2026): ficha de la materia, enlaces de cada tema, itinerario PAU y migas =====
   Nace del estudio del viaje del usuario (docs/estudio_viaje_usuario_web.md y cuaderno: viaje_del_alumno.html) y de
   las decisiones del profesor del 29-09: nada que desplace ni duplique el contenido; en las webs del alumnado no hay
   Inicio, se entra en la ficha de la materia; y esa ficha se ordena: lista limpia de temas → la web en números →
   itinerario PAU (HF). Este módulo añade, SIN tocar la navegación ni los datos:
   1. En la ficha de la materia: la lista de temas con sus títulos (en 2.º ESO castellano, las unidades de «Clases»),
      y en HF el itinerario PAU completo, tras «Explora la materia». Retira la fila de botones curados (tools) en las
      webs de una materia.
   2. Al final de cada tema de Teoría, «Para seguir con este tema»: TODAS las tarjetas, cuestionarios, infografías,
      mapas, esquemas, lecturas, comentarios y dilemas del tema, los conceptos del diccionario, y el paso al tema
      anterior/siguiente. En Tarjetas, Cuestionarios y Clases, la tira de una línea «De este tema».
   3. En cada sección de PAU, una línea con los pasos de la prueba y «estás aquí».
   4. Migas de contexto: «Inicio › Grupo › Sección» (Inicio = la ficha de la materia cuando no hay portada).
   Los temas se deducen de las claves y de mapas curados (como QUIZ_TEMA en quiz.js). Envuelve los loaders globales
   (window.loadX). Las colecciones son const/let de otros <script> (no cuelgan de window): se leen con
   G() (eval indirecto en el ámbito global) y guardas por si un build no trae alguna. Textos en cadenas enteras para que
   web_i18n/ui/<lang>.json los traduzca. Estilos: styles.css («Viaje del alumno»). */
(function(){
  var TXT = {
    ariaItin: "مسار الموضوع", ariaPau: "مسار PAU", ariaCrumbs: "أين أنتم", deEsteTema: "من هذا الموضوع:",
    p1: "اقرؤوا الدرس", p1clases: "تابعوا الحصص", p2: "راجعوا بالبطاقات", p3: "اختبروا أنفسكم", p4: "مراجعة بصرية",
    aqui: "أنتم هنا", siguiente: "الخطوة التالية",
    temas: "المواضيع", exploraciones: "استكشافات", unidades: "الوحدات", tema: "الموضوع {n}", unidad: "الوحدة {n}",
    seguir: "لمواصلة هذا الموضوع", tarjetas: "بطاقات", cuestionarios: "اختبارات", infografias: "إنفوغرافيك", mapas: "خرائط المفاهيم",
    esquemas: "خطاطات", lecturas: "قراءات", comentarios: "شروح النصوص", dilemas: "معضلات أخلاقية", pistas: "تلميحات متدرجة", conceptos: "المفاهيم",
    nTarjetas: "{n} بطاقات", nPreguntas: "{n} أسئلة", anterior: "الموضوع السابق", siguienteTema: "الموضوع التالي", anexos: "استكشافات", epoca: "الحقبة", epocaDe: "الحقبة: {e}", volverTema: "العودة إلى الموضوع",
    blEstudiar: "للمراجعة", blPau: "استعدّ للـ PAU", blPensar: "فكّر واكتب", blAmpliar: "تعمّق", pauBadge: "قراءة PAU",
    cronogramas: "الجداول الزمنية", disertaciones: "الإنشاء الفلسفي", comparativas: "مقارنات", polemicas: "سجالات", comunidades: "الجماعات",
    puenteFil: "ستعودون إليه في السنة الثانية من البكالوريا", puenteHf: "سبق أن رأيتموه في السنة الأولى من البكالوريا", hfSig: "HF",
    otraWebHf: "(في موقع السنة الثانية)", otraWebFil: "(في موقع السنة الأولى)",   // (02-11, P-118) enlaces que salen a la otra web
    antes: "قبل أن تبدأ: {n} مصطلحات",   // (02-11, P-107)
    perseguidos: "المضطهَدون", duelo: "مبارزة الحجج", juegos: "ألعاب", logica: "ركن المنطق", masFondo: "للتعمّق في هذا الموضوع",
    videosEu: "فيديوهات بالباسكية (Ikusgela)", videoEu: "فيديو بالباسكية من Ikusgela", transcripcion: "النص المكتوب", transcripcionT: "نص الفيديو: الترجمة المكتوبة من Ikusgela", infografia: "إنفوغرافيك", mapa: "خريطة", esquema: "خطاطة", lectura: "قراءة", dilema: "معضلة", comentario: "شرح",
    pau: "مسار PAU", pauLead: "استعدوا لـ PAU بالترتيب: أولًا كيف هو الامتحان، ثم كل تمرين، وفي النهاية التدرب حسب المواضيع.",
    pau1: "كيف هو الامتحان", pau2: "التمرين 1 · شرح النص", pau3: "التمرين 2 · المقالة الفلسفية",
    pau4: "التمرين 3 · العرض", pau5: "كيف يُصحَّح", pau6: "تدرّبوا حسب المواضيع", inicio: "الرئيسية",
    s1: "الدروس", s1clases: "Clases", s2: "بطاقات", s3: "اختبار", s4: "مراجعة",
    spau1: "الامتحان", spau2: "تمرين 1 · شرح", spau3: "تمرين 2 · مقالة", spau4: "تمرين 3 · عرض", spau5: "التصحيح", spau6: "حسب المواضيع"
  };
  function t(key, vars){ return String(TXT[key] || "").replace(/\{(\w+)\}/g, function(m, k){ return vars && k in vars ? String(vars[k]) : m; }); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function strip(s){ return String(s == null ? "" : s).replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(); }
  /* lectura de globales léxicos (const/let de otros scripts) por su nombre */
  function G(name){ try { return (0, eval)("typeof " + name + " !== 'undefined' ? " + name + " : undefined"); } catch (e){ return undefined; } }
  function coll(name){ var v = G(name); return v && typeof v === "object" ? v : null; }
  /* (02-11) los datos de Prepara PAU, sin escribir su nombre entre comillas: el diccionario de interfaz del euskera
     traduce la cadena «PAU» («USaP») también en el código, y el itinerario PAU se quedaba sin sus enlaces en eu */
  function pauDatos(){ return typeof PAU !== "undefined" && PAU && typeof PAU === "object" ? PAU : null; }
  function fn(name){ var f = window[name]; return typeof f === "function" ? f : null; }
  function view(id){ return !!document.getElementById(id); }
  var SUBJ_COLOR = { fil: "var(--fil)", hf: "var(--hf)", ipc: "var(--ipc)", mat: "var(--mat)", bio: "var(--bio)", psi: "var(--psi)" };   // (05-12) psi: Psicología, solo web local   // (01-11) mat y bio: Refuerzos
  function singleSubject(){ var S = coll("SUBJECTS"), ks = S ? Object.keys(S) : []; return ks.length === 1 ? ks[0] : null; }

  /* ---------- tema de cada recurso ----------
     Filosofía y HF: número de tema. Pensamiento crítico: clave de tema (las de QUIZ_TEMAS.ipc). */
  function temaNum(o){
    if (!o) return null;
    if (typeof o.orden === "number") return o.orden;   /* (05-12) Psicología: orden interno de la materia, sin número a la vista (orden del 04-12) */
    if (typeof o.tema === "number") return o.tema;
    var m = String(o.tema || "").match(/(?:Tema|Thème|Topic|Thema|الموضوع)\s+(\d+)|(\d+)\.\s*gaia/); return m ? +(m[1] || m[2]) : null;
  }
  var IPC_KEY = /^(?:map-)?ipc-([a-z]+)/;
  var IPC_ALIAS = { conceptos: "pensar", publicidad: "medios", prejuicios: "sesgos", moda: "huella", consumo: "huella", fastfashion: "huella", critico: "pensar", bulos: "falacias", hecho: "pensar", tecnologia: "medios", genero: "grupo", emociones: "pensar" };
  var IPC_TEMAS = ["pensar", "argumentar", "falacias", "sesgos", "dialogo", "medios", "grupo", "huella"];
  function ipcTema(key){
    var m = IPC_KEY.exec(key), k = m ? (IPC_ALIAS[m[1]] || m[1]) : null;
    if (!k){ var Q = coll("QUIZ_TEMA"); k = Q && Q[key]; }
    return IPC_TEMAS.indexOf(k) >= 0 ? k : null;
  }
  var DECK_TEMA = {
    aporias: 4, mito: 3, presocraticos: 4, sofistas: 5, kant: 19, kantPreguntas: 19, racionalismoEmpirismo: 14, historicidad: 1, metodos: 2,
    platon: 6, antropologia: 7, aristoteles: 7, etica: 8, politica: 9, helenismo: 10, medieval: 11, feRazon: 12, modernidad: 13, metafisica: 15, contrato: 16,
    utilitarismo: 17, ilustracion: 18, eticaDeber: 20, sospecha: 21, capitalismo: 22, posmodernidad: 23, analitica: 24, existencialismo: 25, beauvoir: 26, siglo21: 27,
    "fil-que-es": 1, "fil-ramas": 1, "fil-caracteristicas": 1, "fil-metodo": 1, "fil-saberes": 1, "fil-presocraticos": 1,
    "fil-ser-humano": 2, "fil-mente": 2, "fil-concepciones": 2, "fil-identidad": 2, "fil-conocer": 3, "fil-verdad": 3, "fil-metafisica": 3.5, "fil-ciencia": 3, "fil-posverdad": 3,
    "fil-logica": 4, "fil-etica": 5, "fil-helenismo": 5, "fil-politica": 6, "fil-arte": 7, "fil-argumentacion": 4, "fil-etica-teorias": 5, "fil-poder": 6, "fil-arte-sociedad": 7
  };
  var MAP_TEMA = {
    "map-descartes": 14, "map-kant": 19, "map-critica-razon-pura": 19, "map-ilustracion-modernidad": 18, "map-san-agustin": 12, "map-platon": 6,
    "map-aristoteles": 7, "map-helenismo": 10, "map-nietzsche": 21, "map-hegel": 21, "map-ideologia": 22, "map-presocraticos": 4, "map-sofistas-socrates": 5,
    "map-medieval": 11, "map-etica-clasica": 8, "map-politica-clasica": 9, "map-renacimiento": 13, "map-sustancias-modernas": 15, "map-contrato-social": 16,
    "map-utilitarismo-liberalismo": 17, "map-maestros-sospecha": 21, "map-critica-capitalismo": 22, "map-postmodernidad": 23, "map-filosofia-lenguaje": 24,
    "map-existencialismo": 25, "map-feminismo-beauvoir": 26,
    "map-filosofia-ciencia": 3, "map-ser-humano": 2, "map-conocimiento": 3, "map-racionalismo-empirismo": 3, "map-fil-que-es": 1, "map-fil-mito-logos": 1, "map-fil-cuerpo-mente": 2,
    "map-fil-logica": 4, "map-fil-etica": 5, "map-fil-politica": 6, "map-fil-estetica": 7, "map-fil-metafisica": 3.5
  };
  var IG_TEMA = { "hf-platon": 6, "hf-kant": 19, "hf-helenismo": 10, "hf-beauvoir": 26, "hf-posmodernidad": 23,
    "fil-t1": 1, "fil-ramas": 1, "fil-mito-logos": 1, "fil-t2": 2, "fil-natur-cultura": 2, "fil-cuerpo-mente": 2, "fil-t3": 3, "fil-conocer": 3, "fil-posverdad": 3,
    "fil-t4": 4, "fil-t5": 5, "fil-t6": 6, "fil-t7": 7, "fil-metafisica": 3.5 };
  var ESQ_REL = { AP: 6, AA: 7, B1: 12, BD: 14, BH: 14, CK: 19, CC: 21, CM: 21, CF: 21, C5A: 22, C5B: 27, CdB: 26, C8: 25, C8K: 25, C6: 23, C7: 24, C9: 26 };
  /* (07-10) temas sin número del bloque A (AP: Platón entero, AA: Aristóteles entero): van entre los temas 5 y 6
     y comparten los recursos de los temas 6 y 7. */
  var SIGLA_TEMA = { AP: 6, AA: 7, M: 3.5 }, SIGLA_ORDEN = { AP: 5.1, AA: 5.2, M: 3.5 };  /* M: metafísica de Filosofía 1.º, entre T3 y T4 */
  function esAnexo(o){ return !!o && typeof o.temaN === "number"; }
  var THEORY_EXTRA = { "fil-presocraticos": 1, "fil-comunidades-perseguidos": 1, "hf-comunidades-perseguidos": 1, "fil-helenismo": 5, "fil-discriminacion": 6, "hf-descartes-makro": 14, "hf-platon-superficie": 6, "hf-descartes-simulacion": 14, "hf-platon-agustin": 11, "hf-platon-prejuicio": 6, "hf-montaigne-ensayos": 13, "hf-renacimiento-magia": 13, "fil-spinoza-sistema": 1, "fil-grandes-preguntas": 1, "fil-marxismos": 6, "hf-marxismos": 21, "hf-spinoza-sistema": 15, "hf-kant-juicios": 19, "hf-kant-poetas": 19, "hf-marx-biblioteca": 21, "hf-spinoza-universal": 15, "hf-corazon-piedra": 21, "hf-aristoteles-arabe": 12, "hf-verdad-no-contradice": 12, "hf-islam-ideas": 12, "hf-toledo-traductores": 12, "hf-judios-andalus": 12, "hf-beefs": 2, "hf-euskal-herria": 1, "hf-confucio": 1, "hf-schmitt": 16, "fil-montaigne-ensayos": 1 };
  /* (18-10) un anexo que no está en la lista va a su tema por su temaN (antes salía suelto al principio de la ficha) */
  function extraDe(key, o){ return THEORY_EXTRA[key] || (esAnexo(o) ? o.temaN : 0); }
  /* unidades del curso de 2.º ESO («Clases») → tema */
  var CLASES_TEMA = { 1: "pensar", 2: "falacias", 3: "argumentar", 4: "falacias", 5: "falacias", 6: "medios", 7: "dialogo", 8: "sesgos", 9: "medios", 10: "pensar",
    11: "dialogo", 12: "grupo", 13: "huella", 14: "argumentar", 19: "huella", 20: "medios" };
  /* diccionario de HF: la unidad del libro (código) → tema, vía QUIZ_TEMA («ltfh-<código>»); los que no tienen test en el libro, a mano */
  var GLO_UNIDAD = { A5: 5, A4: 4, "A1-A2": 1, A3: 3, DM: 14 };
  var GLO_IPC = [["pensar", "pensar"], ["argument", "argumentar"], ["falacia", "falacias"], ["sesgo", "sesgos"], ["diálogo", "dialogo"], ["dialogo", "dialogo"], ["medio", "medios"], ["publicidad", "medios"], ["grupo", "grupo"], ["huella", "huella"]];
  function gloTema(g){
    if (g.subject === "ipc" && g.k) return g.k;   /* (24-10) clave de tema que no se traduce (tools/build_diccionario_ipc.js) */
    if (g.subject === "ipc"){ var tt = String(g.tema || "").toLowerCase(); for (var i = 0; i < GLO_IPC.length; i++) if (tt.indexOf(GLO_IPC[i][0]) >= 0) return GLO_IPC[i][1]; return null; }
    /* (02-11, P-116) temaN: el tema de la web cuando no es el de la unidad del libro (una unidad del libro reparte sus términos en dos temas) */
    if (typeof g.temaN === "number") return g.temaN;
    if (g.subject === "hf"){ var Q = coll("QUIZ_TEMA"), c = Q && Q["ltfh-" + g.unidad], m = c && String(c).match(/^T(\d+)$/); return m ? +m[1] : (GLO_UNIDAD[g.unidad] || null); }
    /* (02-11, P-116) «Filosofía · M» (Metafísica de 1.º) = 3.5, como en temaOf; en todas las lenguas la sigla sigue siendo M */
    if (g.subject === "fil" && /·\s*M(?:\s|$|\()/.test(String(g.tema || ""))) return 3.5;
    return temaNum(g);
  }

  function temaOf(go_, key, o){
    if (o && o.subject === "ipc") return ipcTema(key);
    switch (go_){
      case "teoria": return extraDe(key, o) || (o && o.sigla ? SIGLA_TEMA[o.sigla] || null : temaNum(o));
      case "tarjetas": return DECK_TEMA[key] || (o && typeof o.orden === "number" ? o.orden : null);   // (05-12) + Psicología
      case "cuestionarios": { if (o && typeof o.orden === "number") return o.orden;   /* (05-12) Psicología */ var Q = coll("QUIZ_TEMA"), m = Q && Q[key] && String(Q[key]).match(/^T(\d+)$/); return m ? +m[1] : (Q && Q[key] === "M" ? 3.5 : null); }
      case "mapas": return MAP_TEMA[key] || null;
      case "infografias": { var A = coll("TEMA_ALIAS"); return IG_TEMA[key] || (A && A[key]) || null; }
      case "esquemas": {
        var m1 = /^ds-([ABC])(\d+)$/.exec(key); if (m1) return m1[1] === "A" ? +m1[2] : m1[1] === "B" ? 10 + +m1[2] : 17 + +m1[2];
        if (/^FIL-M-/.test(key)) return 3.5;   /* (08-10) tema M de 1.º */
        var m2 = /^FIL-(T(\d)|PRE|HEL|TA)-/.exec(key); if (m2) return m2[2] ? +m2[2] : m2[1] === "PRE" ? 1 : m2[1] === "HEL" ? 5 : 4;
        var m3 = /^([A-Za-z0-9]+)-REL-/.exec(key); return (m3 && ESQ_REL[m3[1]]) || null;
      }
      /* (20-10, F9a) lecturas del tema M de 1.º: «Filosofía · M (…)», como en lecRama de lecturasview.js */
      case "lecturas": case "comentario": return o && /·\s*M(?:\s|$|\()/.test(String(o.tema || "")) ? 3.5 : temaNum(o);
    }
    return null;
  }
  var COLL = { teoria: "THEORY", tarjetas: "DECKS", cuestionarios: "QUIZZES", mapas: "MAPS", infografias: "INFOGRAFIAS", esquemas: "ESQUEMAS", lecturas: "LECTURAS", comentario: "COMENTARIO" };
  /* claves de una colección de esa materia y tema, en el orden de definición */
  function keysOf(go_, subject, tema){
    var c = coll(COLL[go_]); if (!c || !view(go_)) return [];
    var out = Object.keys(c).filter(function(k){ var o = c[k]; return o && o.subject === subject && temaOf(go_, k, o) === tema; });
    if (go_ === "cuestionarios" && fn("quizTipo")) out.sort(function(a, b){ return quizTipo(a) - quizTipo(b); });   // banco, breve, libro
    if (go_ === "tarjetas") out = out.filter(function(k){ return c[k].tipo !== "frases"; });
    return out;
  }
  function labelOf(go_, key){
    var c = coll(COLL[go_]), o = c && c[key]; if (!o) return key;
    var s = strip(o.name || o.label || o.title || key);
    /* nombres de baraja/cuestionario con prefijo de materia: «Filosofía 1.º · X» → «X» (el tema ya lo dice el bloque) */
    return s.replace(/^(Filosofía 1\.º|Filosofia 1\.º?|Pensamiento crítico|Pentsamendu kritikoa)\s*·\s*/, "").replace(/\((Filosofía 1\.º|Filosofia 1\.º?)\s*·\s*/, "(");
  }
  /* tamaño del recurso (tarjetas o preguntas) para el bloque del final del tema */
  function sizeOf(go_, key){
    var c = coll(COLL[go_]), o = c && c[key]; if (!o) return "";
    if (go_ === "tarjetas" && o.cards) return t("nTarjetas", { n: o.cards.length });
    if (go_ === "cuestionarios" && o.items) return t("nPreguntas", { n: o.items.length });
    return "";
  }

  /* ---------- itinerario de un tema ---------- */
  function sid(n){ return "S" + String(n).padStart(2, "0"); }
  function unidadesDe(tema){
    var C = G("CURSO"); if (!coll("CLASES_IDX") || !Array.isArray(C) || !view("clases")) return [];
    return C.filter(function(u){ return CLASES_TEMA[u.unidad] === tema && u.sesiones && u.sesiones.length; })
      .map(function(u){ return { go: "clases", arg: sid(u.sesiones[0].n), label: t("unidad", { n: u.unidad }) + " · " + strip(String(u.titulo).replace(/\*\*/g, "")) }; });
  }
  function items(go_, subject, tema){ return keysOf(go_, subject, tema).map(function(k){ return { go: go_, arg: k, label: labelOf(go_, k), size: sizeOf(go_, k) }; }); }
  function dilemasDe(teoriaKeys){
    var D = G("DILEMAS"), out = []; if (!Array.isArray(D) || !view("dilemas") || !teoriaKeys.length) return out;
    D.forEach(function(d){ if (d && d.debate && teoriaKeys.indexOf(d.debate.unidad) >= 0) out.push({ go: "dilemas", arg: d.id, label: strip(d.titulo) }); });
    return out;
  }
  /* (01-10) itinerarios de «Pistas» (pistas_uhs.js): cada uno declara su unidad de teoría (unidad) */
  function pistasDe(teoriaKeys){
    var P = G("PISTAS"), out = []; if (!Array.isArray(P) || !view("pistas") || !teoriaKeys.length) return out;
    P.forEach(function(p){ if (p && teoriaKeys.indexOf(p.unidad) >= 0) out.push({ go: "pistas", arg: p.id, label: strip(p.titulo) }); });
    return out;
  }
  function conceptosDe(subject, tema){
    var Gl = G("DICCIONARIO"); if (!Array.isArray(Gl) || !view("diccionario")) return [];
    return Gl.filter(function(g){ return g && g.subject === subject && g.t && gloTema(g) === tema; }).map(function(g){ return { t: strip(g.t), def: strip(g.def) }; });
  }
  /* (11-10) fichas de época (epocas_fichas.js, vista Biografías): la de un tema de HF (con / con2 por temasHF) y, en
     Filosofía 1.º, las de las teorías con contenido histórico (EPOCA_FIL). Se enlazan al pie de la teoría, en la tira
     «De este tema» de Tarjetas, Cuestionarios, Lecturas e Infografías, en el Diccionario y en Cronogramas. */
  var EPOCA_FIL = { "fil-presocraticos": ["ant"], "fil-spinoza-sistema": ["mod"], "fil-montaigne-ensayos": ["ren"], "fil-marxismos": ["con", "con2"], "fil-t6": ["con", "con2"], "fil-grandes-preguntas": "*" };
  function epocaFicha(subject, tema){
    var EF = G("EPOCAS_FICHAS"); if (!EF || subject !== "hf" || typeof tema !== "number") return null;
    var porTema = Object.keys(EF).filter(function(k){ return (EF[k].temasHF || []).indexOf(tema) >= 0; })[0];
    var epo = porTema || (window.Epocas && window.Epocas.epocaDeTema ? window.Epocas.epocaDeTema(tema) : null);
    return epo && EF[epo] ? epo : null;
  }
  function epocasDeTeoria(key, subject, tema){
    var EF = G("EPOCAS_FICHAS"); if (!EF || !view("biografias")) return [];
    var m = EPOCA_FIL[key]; if (m) return (m === "*" ? Object.keys(EF) : m).filter(function(k){ return EF[k]; });
    var e = epocaFicha(subject, tema); return e ? [e] : [];
  }
  function nombreEpoca(k){ return typeof bioNombreFicha === "function" ? bioNombreFicha(k) : k; }
  function epocaItem(k){ return { go: "biografias", arg: "epoca-" + k, label: t("epocaDe", { e: nombreEpoca(k) }) }; }
  /* pasos (para la tira de una línea de Tarjetas, Cuestionarios y Clases) */
  function itinerario(subject, tema){
    var pre = function(arr, key){ return arr.map(function(r){ r.label = t(key) + " · " + r.label; return r; }); };
    var teoria = items("teoria", subject, tema), clases = subject === "ipc" ? unidadesDe(tema) : [];
    var repaso = [].concat(pre(items("infografias", subject, tema), "infografia"), pre(items("mapas", subject, tema), "mapa"), pre(items("esquemas", subject, tema), "esquema"),
      pre(items("lecturas", subject, tema), "lectura"), pre(items("comentario", subject, tema), "comentario"), pre(dilemasDe(teoria.map(function(x){ return x.arg; })), "dilema"));
    var pasos = [];
    if (teoria.length) pasos.push({ id: "teoria", label: t("p1"), short: t("s1"), items: teoria.concat(clases) });
    else if (clases.length) pasos.push({ id: "clases", label: t("p1clases"), short: t("s1clases"), items: clases });
    var tarj = items("tarjetas", subject, tema), cues = items("cuestionarios", subject, tema);
    if (tarj.length) pasos.push({ id: "tarjetas", label: t("p2"), short: t("s2"), items: tarj });
    if (cues.length) pasos.push({ id: "cuestionarios", label: t("p3"), short: t("s3"), items: cues });
    if (repaso.length) pasos.push({ id: "repaso", label: t("p4"), short: t("s4"), items: repaso });
    return pasos;
  }
  function hereIndex(pasos, here){
    var hereIdx = -1;
    pasos.forEach(function(p, i){ if (hereIdx < 0 && p.items.some(function(x){ return x.go === here.go && (here.arg == null || String(x.arg) === String(here.arg)); })) hereIdx = i; });
    if (hereIdx < 0 && here.go) pasos.forEach(function(p, i){ if (hereIdx < 0 && p.id === here.go) hereIdx = i; });
    return hereIdx;
  }
  function btn(x, cls){ if (x.href) return '<a class="' + (cls || "itin-lnk") + '" href="' + esc(x.href) + '">' + esc(x.label) + '</a>';   /* (22-10) enlace profundo (#vista/arg) */
    return '<button class="' + (cls || "itin-lnk") + '" type="button" data-igo="' + esc(x.go) + '" data-iarg="' + esc(x.arg) + '">' + esc(x.label) + (x.size ? ' <i>' + esc(x.size) + '</i>' : '') + '</button>'; }
  /* Tira de UNA línea «De este tema» (Tarjetas, Cuestionarios, Clases): un enlace por paso o por tipo de repaso. */
  function stripHtml(pasos, here, extra){
    var hereIdx = hereIndex(pasos, here), out = [];
    pasos.forEach(function(p, i){
      if (i === hereIdx) return;
      if (p.id === "repaso"){
        var seen = {};
        p.items.forEach(function(x){ var tipo = x.label.split(" · ")[0]; if (seen[tipo]) return; seen[tipo] = 1; out.push({ go: x.go, arg: x.arg, label: tipo }); });
      } else out.push({ go: p.items[0].go, arg: p.items[0].arg, label: (p.short || p.label) + (p.items.length > 1 ? " (" + p.items.length + ")" : "") });
    });
    if (extra) out = out.concat(extra);
    if (!out.length) return "";
    return '<div class="toolrow related-row itin-strip"><span class="flabel" style="align-self:center">' + esc(t("deEsteTema")) + '</span>' +
      out.map(function(x){ return '<button class="btn" type="button" data-igo="' + esc(x.go) + '" data-iarg="' + esc(x.arg) + '">' + esc(x.label) + '</button>'; }).join(" ") + '</div>';
  }
  /* Barra de una línea con los pasos (vistas de PAU). */
  function barHtml(pasos, here, kick, aria, color){
    var hereIdx = hereIndex(pasos, here);
    return '<nav class="itin itin-bar" style="--c:' + color + '" aria-label="' + esc(aria) + '"><span class="itin-kick">' + esc(kick) + '</span><ol class="itin-pills">' +
      pasos.map(function(p, i){
        var f = p.items[0], isHere = i === hereIdx;
        return '<li><button class="itin-pill' + (isHere ? ' here' : '') + '" type="button" data-igo="' + esc(f.go) + '" data-iarg="' + esc(f.arg) + '"' + (isHere ? ' aria-current="step"' : '') +
          ' title="' + esc(p.label) + '"><span class="itin-n" aria-hidden="true">' + (i + 1) + '</span>' + esc(p.short || p.label) + (p.items.length > 1 ? ' <i>' + p.items.length + '</i>' : '') + '</button></li>';
      }).join("") + '</ol></nav>';
  }
  /* Bloque completo de pasos (itinerario PAU en la ficha de la materia). Sin botón de arranque: el profesor no lo quiere. */
  function stepsHtml(pasos, here){
    var hereIdx = hereIndex(pasos, here);
    return '<ol class="itin-steps">' + pasos.map(function(p, i){
      var isHere = i === hereIdx;
      return '<li class="itin-step' + (isHere ? ' here' : '') + '"><span class="itin-n" aria-hidden="true">' + (i + 1) + '</span><div class="itin-body">' +
        '<span class="itin-l">' + esc(p.label) + (isHere ? ' <i class="itin-here">' + esc(t("aqui")) + '</i>' : '') + '</span>' +
        '<div class="itin-links">' + p.items.map(function(x){ return btn(x); }).join("") + '</div></div></li>';
    }).join("") + '</ol>';
  }

  /* ---------- temas de la materia, en orden ---------- */
  function temasDe(subject, conAnexos){
    var T = coll("THEORY"); if (!T || !view("teoria")) return [];
    /* (07-10) los anexos no forman parte de la secuencia «Tema anterior / siguiente»: se abren desde su tema
       y desde la lista de temas de la ficha (conAnexos) */
    var ks = Object.keys(T).filter(function(k){ return T[k].subject === subject && (conAnexos || !esAnexo(T[k])); });
    var orden = function(k){ return T[k].sigla ? SIGLA_ORDEN[T[k].sigla] || 0 : temaOf("teoria", k, T[k]) || 0; };
    if (subject !== "ipc") ks.sort(function(a, b){ return (orden(a) - orden(b)) || ((extraDe(a, T[a]) ? 1 : 0) - (extraDe(b, T[b]) ? 1 : 0)); });
    return ks;
  }

  /* ---------- navegación ---------- */
  var LOADERS = Object.assign({ disertaciones: "loadDisert", comentario: "loadComentario" }, window.VIEW_LOADERS || {});
  function go(view_, arg){
    if (!view(view_)) return;
    if (view_ === "dilemas" && fn("goRelated")) return goRelated("dilemas", arg);
    if (fn("show")) show(view_);
    if (view_ === "diccionario"){   // concepto del final del tema → Diccionario con el término buscado
      var inp = document.querySelector("#diccionario .dicsearch, #diccionario input[type=search], #diccionario input[type=text]");
      if (inp && arg){ inp.value = arg; try { inp.dispatchEvent(new Event("input", { bubbles: true })); } catch (e){} }
      return;
    }
    var f = LOADERS[view_];
    if (arg != null && arg !== "" && f && fn(f)) window[f](arg);
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-igo]"); if (!b) return;
    e.preventDefault(); go(b.dataset.igo, b.dataset.iarg);
  });

  /* ---------- final de cada tema de Teoría ---------- */
  /* (12-10, rediseño Lote 3 · H0) temas de HF con lectura PAU: T6 (República VII), T14 (Discurso II-IV),
     T18 (¿Qué es la Ilustración?), T23 (Ecce Homo) y T26 (El segundo sexo). Saca la insignia «Lectura PAU». */
  var PAU_TEMAS = { 6: 1, 14: 1, 18: 1, 21: 1, 26: 1 };   /* (20-10) el profesor: la lectura PAU de Ecce Homo cuelga del tema 21, no del 23 */
  /* (18-10, P-025 · plan del agente 47, Lote A) piezas que ya existían y faltaban en la caja: cronograma (HF), modelo de
     disertación, comparativas (temas con lectura PAU), Rincón de lógica (1.º T4) y, en «Ampliar», polémicas, comunidades,
     perseguidos, debates del Duelo y juegos. Decisiones del profesor del 18-10 (docs/36): el modelo «máquina» va en el T2
     de 1.º y Rayuela en todos los temas de 1.º. Los rótulos son los del menú y los de los datos: no hay texto nuevo que traducir. */
  /* cronogramas sin unidad del libro en el código: a mano; los demás (A9, B2, B7, C5…) por su unidad, como cronoFichasHtml */
  var CRONO_TEMA = { "A1-OS": [1], "A2-OS": [2], "A-GRECIA-KRO-01": [4], "A-GRECIA-KRO-02": [5, 6], "A-GRECIA-KRO-03": [10],
    "B-MED": [11, 12], "B-REN": [13], "B-MOD": [14, 15], "B-ILU": [18], "C-XIX": [21], "B2": [12], "C5": [22] };
  function cronosDe(subject, tema){
    var C = G("CRONOGRAMAS"); if (subject !== "hf" || !Array.isArray(C) || !view("cronogramas")) return [];
    return C.filter(function(c){
      var code = String(c.code || c.id || ""), pref = Object.keys(CRONO_TEMA).filter(function(p){ return code === p || code.indexOf(p + "-") === 0; })
        .sort(function(a, b){ return b.length - a.length; })[0], ts;
      if (pref) ts = CRONO_TEMA[pref];
      else { var n = gloTema({ subject: subject, unidad: code.split("-")[0] }); ts = typeof n === "number" ? [n] : []; }   /* aquí subject es siempre "hf" (sin literal: check_builds lo tomaría por un dato de otra materia) */
      return ts.indexOf(tema) >= 0;
    }).map(function(c){ return { go: "cronogramas", arg: c.id, label: strip(c.title) }; });
  }
  var DISERT_TEMA = { "modelo-platon": [6, 9], "modelo-kant": [20], "modelo-nietzsche": [21], "modelo-medieval": [12], "modelo-descartes": [14], "modelo-beauvoir": [26],
    "fil-modelo-filosofia": [1], "fil-modelo-naturaleza": [2], "fil-modelo-maquina": [2], "fil-modelo-vidabuena": [5], "fil-modelo-justicia": [6], "fil-modelo-sentidos": [3], "fil-modelo-arte": [7], "fil-modelo-materia": [3.5] };
  function disertDe(subject, tema){
    var D = coll("DISERTACIONES"); if (!D || !view("disertaciones")) return [];
    return Object.keys(DISERT_TEMA).filter(function(k){ return D[k] && D[k].subject === subject && DISERT_TEMA[k].indexOf(tema) >= 0; })
      .map(function(k){ return { go: "disertaciones", arg: k, label: strip(D[k].title) }; });
  }
  function comparativasDe(subject, tema){
    var Pa = pauDatos(); if (subject !== "hf" || !PAU_TEMAS[tema] || !Pa || !Pa["comparativas-temas"] || !view("prepara_PAU")) return [];
    return [{ go: "prepara_PAU", arg: "comparativas-temas", label: strip(Pa["comparativas-temas"].title) }];
  }
  /* rótulo de una sección tal como lo pone el menú (ya traducido); si no está en el menú, el de TXT */
  function navLabel(v, k){ var b = document.querySelector('#tabs [data-view="' + v + '"]'); return b ? strip(b.textContent) : t(k || v); }
  /* (22-10, curar_webs lote 2) en HF el Rincón de lógica no está en el menú (opción A del profesor, docs/36): solo lo enlazan
     los temas que lo necesitan, y a la mesa o pestaña concreta (enlace profundo): los juicios de Kant (T19) y los silogismos (AA). */
  /* (22-10, T9 de docs/nube/logica_huecos_traspaso; enlaces y niveles de la jefa de lógica) siete temas: cada enlace
     [ruta, rótulo, niveles del itinerario (docs/39 §3)], y tras él «Itinerario: nivel N» (#logica/itinerario/N); sin nivel = rama lateral.
     Rótulos ya traducidos: LOG_TXT (por ui), LAB.t, LABMP.t, PARADOJAS y PARADOJAS_TXT (por tm); no hay cadenas nuevas.
     El nivel de cada paradoja es el de su ficha (paradojas.js). En hf-kant, desde la v264, las antinomias (quinto mundo de la mesa Spinoza; no hay ruta a un mundo, se enlaza la mesa). */
  var LOGICA_HF = {
    "hf-metodos": [["inferencia", "tabInferencia", [4]], ["falacias", "tabFalacias", [7]], ["induccion", "mesaInduccion", []]],
    "hf-aa": [["silogismos", "tabSilog", [1, 2]], ["cuadrado", "tabCuadrado", [6]]],
    "hf-cinco-vias": [["mundos", "mp:mundoVias", [11]], ["paradojas/primermotor", "par:primermotor", [11]], ["deduccion", "mesaDeduccion", [4]]],
    "hf-descartes-makro": [["arbol", "mesaArbol", [7]], ["demos", "mesaDemos", [9]]],
    "hf-kant": [["kant", "mesaKant", [9]], ["mundos", "mp:mundoAnt", [11]]],
    "hf-kant-juicios": [["kant", "mesaKant", [9]], ["cuantificadores", "tabCuantificadores", [6]]],
    "hf-analitica": [["tablas", "tabTablas", [3]], ["cuantificadores", "tabCuantificadores", [6]], ["paradojas/barbero", "par:barbero", [5]]]
  };
  function logRot(k){
    var m = /^(mp|par):(.+)$/.exec(k);
    if (m && m[1] === "mp") return (typeof LABMP !== "undefined" && LABMP.t && LABMP.t[m[2]]) || m[2];
    if (m) { var p = typeof PARADOJAS !== "undefined" ? PARADOJAS.filter(function(x){ return x.id === m[2]; })[0] : null; return p ? strip(p.titulo) : m[2]; }
    return (typeof LOG_TXT !== "undefined" && LOG_TXT[k]) || (typeof LAB !== "undefined" && LAB.t && LAB.t[k]) || k;
  }
  function logicaDe(subject, tema, key){
    if (!view("logica")) return [];
    if (subject === "fil") return tema === 4 ? [{ go: "logica", arg: "portada", label: navLabel("logica", "logica") }] : [];
    var c = LOGICA_HF[key]; if (!c) return [];
    var fmt = typeof PARADOJAS_TXT !== "undefined" ? PARADOJAS_TXT.lineaNivel : typeof LOG_ITIN !== "undefined" ? LOG_ITIN.nivel : "{n}";
    return c.reduce(function(a, p){
      return a.concat([{ href: "#logica/" + p[0], label: logRot(p[1]) }], p[2].map(function(n){ return { href: "#logica/itinerario/" + n, label: fmt.replace("{n}", n), nivel: true }; }));
    }, []);
  }
  /* polémicas, comunidades y perseguidos declaran sus temas (claves de THEORY) en «temas» */
  function porTemas(name, go_, teoriaKeys, label){
    var A = G(name); if (!Array.isArray(A) || !view(go_) || !teoriaKeys.length) return [];
    return A.filter(function(x){ return x && (x.temas || []).some(function(k){ return teoriaKeys.indexOf(k) >= 0; }); })
      .map(function(x){ return { go: go_, arg: x.id, label: label(x) }; });
  }
  /* debates del Duelo: los «pol-<id>» heredan los temas de su polémica; solo los del nivel de esta web */
  function dueloDe(subject, polIds){
    var D = G("DUELO_TEMAS"); if (!Array.isArray(D) || !view("duelo") || !polIds.length) return [];
    return D.filter(function(d){ return d && /^pol-/.test(d.id) && polIds.indexOf(d.id.slice(4)) >= 0 && (d.nivel || []).indexOf(subject) >= 0; })
      .map(function(d){ return { go: "duelo", arg: subject + "/" + d.id, label: strip(d.claim) }; });
  }
  var JUEGOS_TEMA = { hf: { 4: ["universo"], 5: ["palabra"], 6: ["republica", "universo"], 7: ["universo"], 8: ["eudaimonia"], 9: ["republica", "palabra"], 10: ["universo"], 13: ["universo", "palabra"], 15: ["leibniz", "afectos"] }, fil: { 1: ["palabra"], 2: ["universo"], 3: ["universo"], 3.5: ["universo"], 4: ["leibniz", "palabra"], 7: ["palabra"] } };   // (19-10) + universo, palabra; (20-10) + afectos
  function juegosDe(subject, tema){
    var js = ((JUEGOS_TEMA[subject] || {})[tema] || []).slice();
    if (subject === "fil") js.push("rayuela");   /* decisión del profesor (18-10): Rayuela en todos los temas de 1.º */
    return js.filter(function(v){ return view(v); }).map(function(v){ return { go: v, arg: "", label: navLabel(v, "juegos") }; });
  }
  /* (19-10) puentes 1.º <-> 2.º (informe fil1->hf2 §5.2; borrador de DSH, visto bueno de la 50). Muestra aprobada por el profesor; extendido a todos los temas del mapa (borrador 3 de DSH).
     En la web completa el enlace abre el tema; en las webs del alumnado, la otra web publicada en la misma lengua. */
  /* (25-10) remapeo de los puentes sobre la teoría nueva de 1.º (los 94 de la opción A, aprobada por el profesor): borrador de Ollama revisable; textos en ui/<lang>.json. Ver 1_vivo/encargos/puentes_remapeo_2026-10-25 */
  var PUENTES = {
    "fil-t1": [
      {"k":"hf-historicidad","n":1,"tit":"تاريخانية الفلسفة وكونيتها","txt":"رأيتم في السنة الأولى أنّ الفلسفة شكل من أشكال المعرفة يطرح أسئلة حول قضايا عامة."},
      {"k":"hf-mito","n":3,"tit":"نشأة الفلسفة: من الأسطورة إلى اللوغوس","txt":"رأيتم في السنة الأولى أنّ الفلسفة وُلدت انتقالاً من الأسطورة إلى اللوغوس."},
      {"k":"hf-preso","n":4,"tit":"مشكلة الواقع عند ما قبل السقراطيين","txt":"رأيتم في السنة الأولى أنّ الفلاسفة الأوائل بحثوا عن تفسيرات عقلانية للطبيعة."},
      {"k":"hf-platon","n":6,"tit":"أفلاطون: نظرية المُثُل والجمهورية","txt":"رأيتم في السنة الأولى أنّ هناك أنواعاً مختلفة من المعرفة وأنّ ليست جميعها متساوية القيمة."},
      {"k":"hf-metodos","n":2,"tit":"مناهج الفلسفة","txt":"رأيتم في السنة الأولى أنّ المعرفة الفلسفية عقلانية ونقدية ومُدعَّمة بالحجج."},
      {"k":"hf-ilustracion","n":18,"tit":"مشروع التنوير: قوة العقل وحدوده","txt":"رأيتم في السنة الأولى أنّ الفلسفة ترفض الدوغمائية وتفحص المعتقدات."},
      {"k":"hf-kant","n":19,"tit":"فلسفة كانط النقدية ومشكلة الميتافيزيقا","txt":"رأيتم في السنة الأولى أنّ الفلسفة تنقسم إلى فروع وفقاً لأسئلتها."},
      {"k":"hf-metafisica","n":15,"tit":"النقاش الميتافيزيقي الحديث: الثنائية والمادية","txt":"رأيتم في السنة الأولى أنّ الميتافيزيقا تدرس الواقع والوجود."},
      {"k":"hf-etica-deber","n":20,"tit":"أخلاق السعادة وأخلاق الواجب: كانط في مواجهة مذهب المنفعة","txt":"رأيتم في السنة الأولى أنّ الأخلاق فرع عملي من فروع الفلسفة."},
      {"k":"hf-analitica","n":24,"tit":"الفلسفة التحليلية: فيتغنشتاين والمنعطف اللغوي","txt":"رأيتم في السنة الأولى أنّ الفلسفة تتحاور مع العلم وتهتم بأسسه."},
      {"k":"hf-modernidad","n":13,"tit":"ولادة الحداثة: عصر النهضة والبروتستانتية والثورة العلمية","txt":"رأيتم في السنة الأولى أنّ العلم يدرس مجالات قابلة للتحقق وأنّ الفلسفة تسأل عن الأسس."},
      {"k":"hf-siglo21","n":27,"tit":"المجتمع الراهن: تحديات القرن 21","txt":"رأيتم في السنة الأولى أنّ الفلسفة تؤدي وظائف نقدية وتوجيهية وتحليلية."}
    ],
    "hf-historicidad": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى ما هي الفلسفة؛ وهنا تميّزون تاريخانيتها وكونيتها."},
      {"k":"fil-t2","n":2,"tit":"الإنسان: النظرة الفلسفية","txt":"رأيتم في السنة الأولى السؤال عن الإنسان؛ وهنا تعالجونه كسؤال كوني يظهر من جديد في كل سياق."},
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"رأيتم في السنة الأولى أنّ التساؤل عمّا يوجد أمر لا مفرّ منه؛ وهنا ترون كيف يظهر هذا السؤال من جديد تاريخياً."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"رأيتم في السنة الأولى السؤال عن الحياة الطيبة؛ وهنا ترون لماذا يظهر من جديد في سياقات مختلفة."}
    ],
    "hf-mito": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى الانتقال من الأسطورة إلى اللوغوس؛ وهنا تدرسون شروطه التاريخية وتوتراته."},
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"رأيتم في السنة الأولى التقارب بين العلم والفلسفة؛ وهنا تتتبعونه في الانتقال من الأسطورة إلى اللوغوس."}
    ],
    "hf-preso": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى الأصل العقلاني للفلسفة؛ وهنا تجسّدون هذا البحث في مشكلة الطبيعة (physis) والمبدأ الأول (arkhé)."},
      {"k":"fil-t2","ir":"fil-t2-ampliacion/el-problema-de-la-identidad-personal","n":2,"tit":"للتوسّع: الجسد والذهن، والثقافة، والهوية، والمعنى","txt":"رأيتم في السنة الأولى لغز الهوية؛ وهنا تربطونه بمشكلة التغيّر عند الفلاسفة قبل سقراط."},
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"رأيتم في السنة الأولى التعارض بين الظاهر والواقع؛ وهنا تضعونه في مشكلة الوجود عند الفلاسفة قبل سقراط."},
      {"k":"fil-t7","n":7,"tit":"ما هو الفن؟ (الجماليات)","txt":"رأيتم في السنة الأولى الجمال كعدد؛ وهنا تعودون إلى الفيثاغوريين كفلاسفة للطبيعة (physis)."}
    ],
    "hf-platon": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى أنواع المعرفة؛ وهنا تميّزون بين الظنّ والعلم عند أفلاطون."},
      {"k":"fil-t2","n":2,"tit":"الإنسان: النظرة الفلسفية","txt":"رأيتم في السنة الأولى الفصل بين الجسد والنفس؛ وهنا يؤسسه أفلاطون في نظريته عن المُثُل."},
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"رأيتم في السنة الأولى التوتر بين الحواس والعقل؛ وهنا تشرحونه انطلاقاً من نظرية المُثُل الأفلاطونية."},
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"رأيتم في السنة الأولى الشك في الحواس؛ وهنا يحوّله أفلاطون إلى نظرية المُثُل."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"رأيتم في السنة الأولى الموضوعية الأخلاقية؛ وهنا يمنحها أفلاطون أساسها الميتافيزيقي."},
      {"k":"fil-t6","n":6,"tit":"الحياة في المجتمع (الفلسفة السياسية)","txt":"رأيتم في السنة الأولى الجمهورية كمدينة عادلة؛ وهنا ستتعرّفون على أساسها: عالم المُثُل."},
      {"k":"fil-t7","n":7,"tit":"ما هو الفن؟ (الجماليات)","txt":"رأيتم في السنة الأولى أنّ الجمال يمكن فهمه كشيء موضوعي؛ وهنا يرفعه أفلاطون إلى مرتبة المثل."}
    ],
    "hf-metodos": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى سمات المعرفة الفلسفية؛ وهنا تحوّلونها إلى مناهج: الحجة والتأويل والبحث."},
      {"k":"fil-t4","n":4,"tit":"المنطق والحجاج","txt":"رأيتم في السنة الأولى أنّ أرسطو أسّس المنطق؛ وهنا تضعون هذا المنهج ضمن مجموع الفلسفة."}
    ],
    "hf-ilustracion": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى الموقف النقدي؛ وهنا يحوّله عصر الأنوار إلى مشروع عمومي للعقل."},
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"رأيتم في السنة الأولى فكرة عدم الانخداع؛ وهنا تطوّرونها كشعار أنواري هو sapere aude."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"رأيتم في السنة الأولى الاستقلالية الأخلاقية؛ وهنا تضعونها في إطار المشروع الأنواري."},
      {"k":"fil-t6","n":6,"tit":"الحياة في المجتمع (الفلسفة السياسية)","txt":"رأيتم في السنة الأولى الموجات النسوية؛ وهنا تطالب الموجة الأولى بنصيبها من العقل الأنواري."}
    ],
    "hf-kant": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى فروع الفلسفة؛ وهنا ينظّمها كانط في أسئلته الأربعة ويفحص الميتافيزيقا."},
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"رأيتم في السنة الأولى سؤال «ماذا يمكننا أن نعرف؟»؛ وهنا تدرسونه كمشروع نقدي عند كانط."},
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"رأيتم في السنة الأولى ما هي الميتافيزيقا؛ وهنا يفحص كانط لماذا لا يمكن أن تكون معرفة علمية."},
      {"k":"fil-t7","n":7,"tit":"ما هو الفن؟ (الجماليات)","txt":"رأيتم في السنة الأولى كانط الجمالي؛ وهنا تضعونه في إطار نقده للعقل."}
    ],
    "hf-metafisica": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى ما هي الميتافيزيقا؛ وهنا تدخلون في النقاش الحديث بين الثنائية والمادية."},
      {"k":"fil-t2","ir":"fil-t2-ampliacion/el-cuerpo-y-la-mente-somos-cuerpo-alma-o-las-dos-cosas","n":2,"tit":"للتوسّع: الجسد والذهن، والثقافة، والهوية، والمعنى","txt":"رأيتم في السنة الأولى التعارض بين الثنائية والواحدية؛ وهنا تضعونه في الميتافيزيقا الحديثة."},
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"رأيتم في السنة الأولى أنواع الواقع؛ وهنا ترون النقاش الحديث بين الثنائية والمادية."}
    ],
    "hf-etica-deber": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى أنّ الأخلاق فرع من الفلسفة؛ وهنا تميّزون بين أخلاقيات السعادة وأخلاقيات الواجب."},
      {"k":"fil-t2","n":2,"tit":"الإنسان: النظرة الفلسفية","txt":"رأيتم في السنة الأولى فكرة الشخص؛ وهنا يؤسسها كانط كغاية في ذاتها وكرامة."},
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"رأيتم في السنة الأولى مشكلة الحرية؛ وهنا يطالب بها كانط من أجل أخلاقيات الواجب."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"رأيتم في السنة الأولى الاستقلالية الكانطية؛ وهنا تدمجونها في أخلاقيات الواجب."}
    ],
    "hf-analitica": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى العلاقة بين الفلسفة والعلم؛ وهنا تدرسون فلسفة العلم والمنعطف اللغوي."},
      {"k":"fil-t2","ir":"fil-t2-ampliacion/conciencia-lenguaje-y-persona","n":2,"tit":"للتوسّع: الجسد والذهن، والثقافة، والهوية، والمعنى","txt":"رأيتم في السنة الأولى أنّ اللغة تحدّد الشخص؛ وهنا تدرسون كيف تنظّم اللغة العالم."},
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"رأيتم في السنة الأولى صدق الأحكام؛ وهنا تحلّلونه انطلاقاً من اللغة والمنطق."},
      {"k":"fil-t4","n":4,"tit":"المنطق والحجاج","txt":"رأيتم في السنة الأولى منطق فريجه وراسل؛ وهنا تفهمون لماذا أراد راسل تنظيم العالم بالكلمات."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"رأيتم في السنة الأولى المذهب الانفعالي عند آير؛ وهنا تضعونه في الفلسفة التحليلية."},
      {"k":"fil-t7","n":7,"tit":"ما هو الفن؟ (الجماليات)","txt":"رأيتم في السنة الأولى مشكلة تعريف الفن؛ وهنا تعيدون التفكير فيها مع فيتغنشتاين والشبه العائلي."}
    ],
    "hf-modernidad": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى الحوار بين الفلسفة والعلم؛ وهنا تفرض الثورة العلمية إعادة تأسيس المعرفة الحديثة."},
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"رأيتم في السنة الأولى المعرفة العلمية؛ وهنا تضعونها في الثورة العلمية الحديثة."}
    ],
    "hf-siglo21": [
      {"k":"fil-t1","n":1,"tit":"ما الفلسفة؟","txt":"رأيتم في السنة الأولى فيمَ تفيد الفلسفة؛ وهنا تطبّقون تلك الوظائف على تحديات القرن 21."},
      {"k":"fil-t2","ir":"fil-t2-ciencias/la-socializacion-aprender-a-ser-humano","n":2,"tit":"الإنسان حسب العلوم: التحوّل إلى الإنسان والأنسنة","txt":"رأيتم في السنة الأولى أنّ الثقافة تبني الهوية والمعايير؛ وهنا تحلّلون معايير الجندر والجسد كإنشاءات اجتماعية."},
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"رأيتم في السنة الأولى مشكلة ما بعد الحقيقة؛ وهنا تدرجونها في تحديات القرن 21."},
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"رأيتم في السنة الأولى مشكلة العقل الاصطناعي؛ وهنا تربطونها بتحديات العالم الافتراضي والرعاية."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"رأيتم في السنة الأولى أخلاقيات الرعاية؛ وهنا تطبّقونها على تحديات القرن 21."},
      {"k":"fil-t6","n":6,"tit":"الحياة في المجتمع (الفلسفة السياسية)","txt":"رأيتم في السنة الأولى التحديات العالمية؛ وهنا تتحوّل إلى خريطة مشكلات القرن 21."},
      {"k":"fil-t7","n":7,"tit":"ما هو الفن؟ (الجماليات)","txt":"رأيتم في السنة الأولى مركزية الصورة؛ وهنا تحلّلونها كتحدٍّ من تحديات القرن 21."}
    ],
    "fil-t2": [
      {"k":"hf-antropologia","n":7,"tit":"الأنثروبولوجيا الكلاسيكية: سقراط وأفلاطون وأرسطو","txt":"رأيتم في السنة الأولى أنّ الإنسان لغز بالنسبة إلى نفسه."},
      {"k":"hf-existencialismo","n":25,"tit":"الوجودية: هايدغر وسارتر والفلسفة الإسبانية","txt":"رأيتم في السنة الأولى أنّ الإنسان وحده يتساءل عمّا هو."},
      {"k":"hf-historicidad","n":1,"tit":"تاريخانية الفلسفة وكونيتها","txt":"فتحتم في السنة الأولى سؤالاً ليس علمياً فقط."},
      {"k":"hf-sofistas","n":5,"tit":"التنوير اليوناني: السوفسطائيون وسقراط وأسبازيا","txt":"ميّزتم في السنة الأولى بين السمات الطبيعية والسمات الثقافية."},
      {"k":"hf-politica","n":9,"tit":"السياسة الكلاسيكية: أفلاطون وأرسطو","txt":"رأيتم في السنة الأولى أنّ أرسطو يعرّف الإنسان بأنه كائن سياسي (zôon politikón)."},
      {"k":"hf-siglo21","n":27,"tit":"المجتمع الراهن: تحديات القرن 21","txt":"رأيتم في السنة الأولى أنّ الهوية تتشكّل داخل ثقافة."},
      {"k":"hf-metafisica","n":15,"tit":"النقاش الميتافيزيقي الحديث: الثنائية والمادية","txt":"رأيتم في السنة الأولى مشكلة العقل والجسد والموقفين الثنائي والواحدي."},
      {"k":"hf-platon","n":6,"tit":"أفلاطون: نظرية المُثُل والجمهورية","txt":"رأيتم في السنة الأولى أنّ الثنائية تفصل بين الجسد والنفس."},
      {"k":"hf-racionalismo","n":14,"tit":"العقلانية والتجريبية: ديكارت وهيوم","txt":"رأيتم في السنة الأولى الوعي بالذات والاستبطان."},
      {"k":"hf-analitica","n":24,"tit":"الفلسفة التحليلية: فيتغنشتاين والمنعطف اللغوي","txt":"رأيتم في السنة الأولى أنّ اللغة سمة إنسانية عميقة."},
      {"k":"hf-etica-deber","n":20,"tit":"أخلاق السعادة وأخلاق الواجب: كانط في مواجهة مذهب المنفعة","txt":"رأيتم في السنة الأولى مفهوم الشخص ككائن واعٍ وذو لغة."},
      {"k":"hf-preso","n":4,"tit":"مشكلة الواقع عند ما قبل السقراطيين","txt":"رأيتم في السنة الأولى مشكلة الهوية الشخصية مع سفينة ثيسيوس."},
      {"k":"hf-etica","n":8,"tit":"الأخلاق الكلاسيكية: المذهب العقلي والفضائل والسعادة (eudaimonía)","txt":"ميّزتم في السنة الأولى المعنى كغاية للحياة."},
      {"k":"hf-helenismo","n":10,"tit":"العصر الهلنستي: الكلبية والرواقية والأبيقورية والريبية","txt":"رأيتم في السنة الأولى أنّ هناك إجابات متعددة عن معنى الحياة."}
    ],
    "hf-antropologia": [
      {"k":"fil-t2","n":2,"tit":"الإنسان: النظرة الفلسفية","txt":"رأيتم في السنة الأولى أنّ الإنسان يتساءل عن وجوده؛ وهنا يحوّل سقراط هذا التساؤل إلى منهج فلسفي."},
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"رأيتم في السنة الأولى الجوهر الأرسطي؛ وهنا تستخدمونه لفهم النفس كصورة للجسد."}
    ],
    "hf-existencialismo": [
      {"k":"fil-t2","ir":"fil-t2-ampliacion/el-ser-humano-un-enigma-para-si-mismo","n":2,"tit":"للتوسّع: الجسد والذهن، والثقافة، والهوية، والمعنى","txt":"رأيتم في السنة الأولى أنّ الإنسان ذات وموضوع لسؤاله؛ وهنا تنطلق الوجودية من تلك الإحالة الذاتية."},
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"رأيتم في السنة الأولى أورتيغا والمنظورية؛ وهنا تدمجونه في الفلسفة الإسبانية للعقل الحيوي."},
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"رأيتم في السنة الأولى السؤال عن الزمن والتغيّر؛ وهنا ينقله هايدغر إلى الوجود الإنساني."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"رأيتم في السنة الأولى أنّ بدون الحرية لا توجد أخلاق؛ وهنا يحوّل سارتر الحرية إلى الشرط الجذري للوجود."}
    ],
    "hf-sofistas": [
      {"k":"fil-t2","ir":"fil-t2-ampliacion/naturaleza-o-cultura-un-animal-biologico-y-cultural","n":2,"tit":"للتوسّع: الجسد والذهن، والثقافة، والهوية، والمعنى","txt":"رأيتم في السنة الأولى التوتر بين الطبيعة والثقافة؛ وهنا يصوغه السفسطائيون كثنائية الطبيعة/القانون (physis/nomos)."},
      {"k":"fil-t4","n":4,"tit":"المنطق والحجاج","txt":"رأيتم في السنة الأولى المغالطات؛ وهنا ترون لماذا واجه سقراط السفسطائيين بسبب استعمالهم المتلاعب للكلمة."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"رأيتم في السنة الأولى النسبية الأخلاقية؛ وهنا تضعونها في المدينة (polis) وعند بروتاغوراس."}
    ],
    "hf-politica": [
      {"k":"fil-t2","n":2,"tit":"الإنسان: النظرة الفلسفية","txt":"رأيتم في السنة الأولى تعريف الكائن السياسي؛ وهنا تطورونه داخل السياسة الكلاسيكية."},
      {"k":"fil-t4","n":4,"tit":"المنطق والحجاج","txt":"رأيتم في السنة الأولى كيف نعرّف؛ وهنا تستخدمون تلك الأداة لفهم لماذا يسمّي أرسطو الإنسان «كائناً سياسياً»."},
      {"k":"fil-t6","n":6,"tit":"الحياة في المجتمع (الفلسفة السياسية)","txt":"رأيتم في السنة الأولى الإنسان ككائن اجتماعي وسياسي؛ وهنا يؤسسه أفلاطون وأرسطو بنصوصهما."},
      {"k":"fil-t7","n":7,"tit":"ما هو الفن؟ (الجماليات)","txt":"رأيتم في السنة الأولى أنّ الفن ينقل قيم المدينة (polis)؛ وهنا ترون كيف ينظّمه أفلاطون في مدينته الفاضلة."}
    ],
    "hf-racionalismo": [
      {"k":"fil-t2","n":2,"tit":"الإنسان: النظرة الفلسفية","txt":"رأيتم في السنة الأولى النظرة الداخلية؛ وهنا يحوّلها ديكارت إلى اليقين الأول."},
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"رأيتم في السنة الأولى مشكلة مصادر المعرفة؛ وهنا تجسّدونها في ديكارت وهيوم."},
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"رأيتم في السنة الأولى ثنائية العقل والجسد؛ وهنا تدرسونها داخل العقلانية الديكارتية."},
      {"k":"fil-t4","n":4,"tit":"المنطق والحجاج","txt":"رأيتم في السنة الأولى الفرق بين الاستنباط والاستقراء؛ وهنا تميّزون به العقلانية والتجريبية."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"رأيتم في السنة الأولى الأخلاق الانفعالية عند هيوم؛ وهنا تربطونها بتجريبيته."},
      {"k":"fil-t7","n":7,"tit":"ما هو الفن؟ (الجماليات)","txt":"رأيتم في السنة الأولى هيوم الجمالي؛ وهنا تدرسونه كشخصية مركزية في التجريبية."}
    ],
    "hf-etica": [
      {"k":"fil-t2","ir":"fil-t2-ampliacion/el-sentido-de-la-existencia","n":2,"tit":"للتوسّع: الجسد والذهن، والثقافة، والهوية، والمعنى","txt":"رأيتم في السنة الأولى السؤال عن غاية الحياة؛ وهنا يجيب عنه أرسطو بالسعادة (eudaimonía)."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"رأيتم في السنة الأولى الفرق بين الأخلاق والإيتيقا؛ وهنا تضعونه عند المؤلفين الكلاسيكيين."},
      {"k":"fil-t7","n":7,"tit":"ما هو الفن؟ (الجماليات)","txt":"سبق أن رأيتَ في السنة الأولى الدور التكويني للانفعالات في الفن؛ وهنا تربطه بأخلاق أرسطو."}
    ],
    "hf-helenismo": [
      {"k":"fil-t2","ir":"fil-t2-ampliacion/el-sentido-de-la-existencia","n":2,"tit":"للتوسّع: الجسد والذهن، والثقافة، والهوية، والمعنى","txt":"سبق أن رأيتَ في السنة الأولى الأجوبة عن سؤال المعنى؛ وهنا تقارن علاجات المدارس الهلنستية."},
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"سبق أن رأيتَ في السنة الأولى الريبية كموقف؛ وهنا تدرسها كمدرسة هلنستية."},
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"سبق أن رأيتَ في السنة الأولى النقاش حول الحرية؛ وهنا تراه في المدارس الهلنستية."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"سبق أن رأيتَ في السنة الأولى الأخلاق الساعية إلى السعادة (eudaimonista)؛ وهنا ترى تحولاتها الهلنستية."}
    ],
    "fil-t3": [
      {"k":"hf-kant","n":19,"tit":"فلسفة كانط النقدية ومشكلة الميتافيزيقا","txt":"في السنة الأولى فتحتَ سؤال حدود المعرفة الإنسانية."},
      {"k":"hf-racionalismo","n":14,"tit":"العقلانية والتجريبية: ديكارت وهيوم","txt":"في السنة الأولى رأيتَ أن الحواس والعقل يتنافسان كمصدرين للمعرفة."},
      {"k":"hf-platon","n":6,"tit":"أفلاطون: نظرية المُثُل والجمهورية","txt":"في السنة الأولى ميّزتَ بين الحواس والعقل كسبيلين للمعرفة."},
      {"k":"hf-helenismo","n":10,"tit":"العصر الهلنستي: الكلبية والرواقية والأبيقورية والريبية","txt":"في السنة الأولى رأيتَ الريبية كموقف من المعرفة."},
      {"k":"hf-analitica","n":24,"tit":"الفلسفة التحليلية: فيتغنشتاين والمنعطف اللغوي","txt":"في السنة الأولى رأيتَ أن الحقيقة خاصية من خصائص أحكامنا."},
      {"k":"hf-posmodernidad","n":23,"tit":"نيتشه وما بعد الحداثة: هابرماس في مواجهة الرافضين للحداثة","txt":"في السنة الأولى فحصتَ مفهوم الحقيقة ومعاييرها."},
      {"k":"hf-siglo21","n":27,"tit":"المجتمع الراهن: تحديات القرن 21","txt":"في السنة الأولى رأيتَ كيف تتلاعب ما بعد الحقيقة والأخبار الزائفة بالاقتناع."},
      {"k":"hf-modernidad","n":13,"tit":"ولادة الحداثة: عصر النهضة والبروتستانتية والثورة العلمية","txt":"في السنة الأولى رأيتَ العلم كنظام من المعارف العقلانية."},
      {"k":"hf-existencialismo","n":25,"tit":"الوجودية: هايدغر وسارتر والفلسفة الإسبانية","txt":"في السنة الأولى رأيتَ مذهب المنظور عند أورتيغا ودور التمثّل."},
      {"k":"hf-ilustracion","n":18,"tit":"مشروع التنوير: قوة العقل وحدوده","txt":"في السنة الأولى رأيتَ أن المعرفة تفيد في عدم الانخداع."},
      {"k":"hf-sospecha","n":21,"tit":"فلاسفة الشك: ماركس ونيتشه وفرويد","txt":"في السنة الأولى تعلّمتَ ألّا تثق بما يبدو بديهيًا."},
      {"k":"hf-mito","n":3,"tit":"نشأة الفلسفة: من الأسطورة إلى اللوغوس","txt":"في السنة الأولى رأيتَ أن العلم والفلسفة ينبعان من موقف عقلاني واحد."}
    ],
    "hf-posmodernidad": [
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"سبق أن رأيتَ في السنة الأولى مسألة الحقيقة؛ وهنا تضعها موضع أزمة مع نيتشه وما بعد الحداثة."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"سبق أن رأيتَ في السنة الأولى الشك النيتشوي؛ وهنا ترى إرثه ما بعد الحداثي."},
      {"k":"fil-t7","n":7,"tit":"ما هو الفن؟ (الجماليات)","txt":"سبق أن رأيتَ في السنة الأولى قطيعة دوشامب؛ وهنا تقرؤها كعرض من أعراض ما بعد الحداثة."}
    ],
    "hf-sospecha": [
      {"k":"fil-t3","n":3,"tit":"ماذا يمكننا أن نعرف؟","txt":"سبق أن رأيتَ في السنة الأولى ضرورة عدم الانخداع؛ وهنا تطبّقها كشك فلسفي."},
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"سبق أن رأيتَ في السنة الأولى الشك الأخلاقي عند نيتشه؛ وهنا تقارنه بماركس وفرويد."},
      {"k":"fil-t6","n":6,"tit":"الحياة في المجتمع (الفلسفة السياسية)","txt":"سبق أن رأيتَ في السنة الأولى النقد الماركسي للاتفاق بين غير المتساويين؛ وهنا يفتتح ماركس الشك الاقتصادي."},
      {"k":"fil-t7","n":7,"tit":"ما هو الفن؟ (الجماليات)","txt":"سبق أن رأيتَ في السنة الأولى أن الفن ينقل القيم والمصالح؛ وهنا تطبّق الشك الفلسفي."}
    ],
    "fil-metafisica": [
      {"k":"hf-kant","n":19,"tit":"فلسفة كانط النقدية ومشكلة الميتافيزيقا","txt":"في السنة الأولى رأيتَ أن العلم لا يعوّض الميتافيزيقا."},
      {"k":"hf-historicidad","n":1,"tit":"تاريخانية الفلسفة وكونيتها","txt":"في السنة الأولى فتحتَ سؤال الواقع والوجود."},
      {"k":"hf-preso","n":4,"tit":"مشكلة الواقع عند ما قبل السقراطيين","txt":"في السنة الأولى رأيتَ شك بارمنيدس في أن العالم ليس كما يبدو."},
      {"k":"hf-platon","n":6,"tit":"أفلاطون: نظرية المُثُل والجمهورية","txt":"في السنة الأولى رأيتَ أن الواقع قد لا يكون هو الظاهر."},
      {"k":"hf-metafisica","n":15,"tit":"النقاش الميتافيزيقي الحديث: الثنائية والمادية","txt":"في السنة الأولى ميّزتَ بين الواحدية والتعددية والمثالية والمادية."},
      {"k":"hf-antropologia","n":7,"tit":"الأنثروبولوجيا الكلاسيكية: سقراط وأفلاطون وأرسطو","txt":"في السنة الأولى رأيتَ أن الجوهر هو الشيء الملموس المركّب من مادة وصورة."},
      {"k":"hf-medieval","n":11,"tit":"الفلسفة في العصور الوسطى: المراحل والمناهج ومشكلة الكليات","txt":"في السنة الأولى ميّزتَ بين الجوهر والماهية والأعراض."},
      {"k":"hf-fe-razon","n":12,"tit":"الإيمان والعقل: استيعاب الفلسفة اليونانية ووجود الله","txt":"في السنة الأولى فصلتَ بين الماهية والوجود."},
      {"k":"hf-racionalismo","n":14,"tit":"العقلانية والتجريبية: ديكارت وهيوم","txt":"في السنة الأولى رأيتَ ثنائية ديكارت ومشكلة التفاعل لديه."},
      {"k":"hf-siglo21","n":27,"tit":"المجتمع الراهن: تحديات القرن 21","txt":"في السنة الأولى تساءلتَ عمّا إذا كان بوسع ذكاء اصطناعي أن يفكّر."},
      {"k":"hf-existencialismo","n":25,"tit":"الوجودية: هايدغر وسارتر والفلسفة الإسبانية","txt":"في السنة الأولى رأيتَ أن الزمن يطرح مشكلة الهوية."},
      {"k":"hf-helenismo","n":10,"tit":"العصر الهلنستي: الكلبية والرواقية والأبيقورية والريبية","txt":"في السنة الأولى ميّزتَ بين الحتمية ومذهب الإرادة الحرة والتوافقية."},
      {"k":"hf-etica-deber","n":20,"tit":"أخلاق السعادة وأخلاق الواجب: كانط في مواجهة مذهب المنفعة","txt":"في السنة الأولى رأيتَ أنه بدون حرية لا معنى للوم أو التهنئة."}
    ],
    "hf-medieval": [
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"سبق أن رأيتَ في السنة الأولى ما هي الماهية؛ وهنا ترى النقاش الوسيط حول ما إذا كانت توجد خارج الذهن."},
      {"k":"fil-t4","n":4,"tit":"المنطق والحجاج","txt":"سبق أن رأيتَ في السنة الأولى القضايا A وE وI وO؛ وهنا تتساءل عمّا إذا كانت حدودها الكلية موجودة حقًا."}
    ],
    "hf-fe-razon": [
      {"k":"fil-metafisica","n":"M","tit":"الواقع: ما الموجود وكيف هو؟ (الميتافيزيقا)","txt":"سبق أن رأيتَ في السنة الأولى التمييز بين الماهية والوجود؛ وهنا يستخدمه توما الأكويني للحديث عن الله."},
      {"k":"fil-t4","n":4,"tit":"المنطق والحجاج","txt":"سبق أن رأيتَ في السنة الأولى نصل أوكام؛ وهنا تربطه بفكر غيوم الأوكامي وفكرته عن الإيمان والعقل."}
    ],
    "fil-t4": [
      {"k":"hf-metodos","n":2,"tit":"مناهج الفلسفة","txt":"في السنة الأولى رأيتَ أن المنطق وُلد مع أرسطو كدراسة لشكل الاستدلال."},
      {"k":"hf-racionalismo","n":14,"tit":"العقلانية والتجريبية: ديكارت وهيوم","txt":"في السنة الأولى رأيتَ أن الاستنتاج يضمن النتيجة بينما الاستقراء يجعلها محتملة فقط."},
      {"k":"hf-analitica","n":24,"tit":"الفلسفة التحليلية: فيتغنشتاين والمنعطف اللغوي","txt":"في السنة الأولى رأيتَ أن فريجه ورسل أنشآ المنطق الصوري الذي يؤسس لعلم الحاسوب والفلسفة التحليلية."},
      {"k":"hf-medieval","n":11,"tit":"الفلسفة في العصور الوسطى: المراحل والمناهج ومشكلة الكليات","txt":"في السنة الأولى رأيتَ أن القضايا الحملية تتحدث عن كل S أو بعضها."},
      {"k":"hf-sofistas","n":5,"tit":"التنوير اليوناني: السوفسطائيون وسقراط وأسبازيا","txt":"في السنة الأولى رأيتَ أن التعرف على المغالطات هو دفاع ضد الخداع والتلاعب."},
      {"k":"hf-fe-razon","n":12,"tit":"الإيمان والعقل: استيعاب الفلسفة اليونانية ووجود الله","txt":"في السنة الأولى رأيتَ أن نصل أوكام يقتضي عدم مضاعفة الافتراضات دون ضرورة."},
      {"k":"hf-politica","n":9,"tit":"السياسة الكلاسيكية: أفلاطون وأرسطو","txt":"في السنة الأولى رأيتَ أن التعريف الجيد يجمع بين الجنس القريب والفصل النوعي."}
    ],
    "fil-t5": [
      {"k":"hf-etica","n":8,"tit":"الأخلاق الكلاسيكية: المذهب العقلي والفضائل والسعادة (eudaimonía)","txt":"في السنة الأولى ميّزتَ بين الأخلاق والإيتيقا وفتحتَ سؤال الحياة الطيبة."},
      {"k":"hf-historicidad","n":1,"tit":"تاريخانية الفلسفة وكونيتها","txt":"في السنة الأولى طرحتَ سؤال الحياة الطيبة كمشكلة أخلاقية."},
      {"k":"hf-etica-deber","n":20,"tit":"أخلاق السعادة وأخلاق الواجب: كانط في مواجهة مذهب المنفعة","txt":"في السنة الأولى رأيتَ أن الأخلاق تفترض الحرية وأن كانط يقابل بين الاستقلالية والتبعية."},
      {"k":"hf-existencialismo","n":25,"tit":"الوجودية: هايدغر وسارتر والفلسفة الإسبانية","txt":"في السنة الأولى ربطتَ بين الحرية والمسؤولية الأخلاقية."},
      {"k":"hf-helenismo","n":10,"tit":"العصر الهلنستي: الكلبية والرواقية والأبيقورية والريبية","txt":"في السنة الأولى درستَ الأخلاق المادية التي تسعى إلى السعادة."},
      {"k":"hf-ilustracion","n":18,"tit":"مشروع التنوير: قوة العقل وحدوده","txt":"في السنة الأولى قابلتَ بين الاستقلالية والتبعية."},
      {"k":"hf-racionalismo","n":14,"tit":"العقلانية والتجريبية: ديكارت وهيوم","txt":"في السنة الأولى رأيتَ المذهب الانفعالي عند هيوم: الأحكام الأخلاقية تعبّر عن المشاعر."},
      {"k":"hf-analitica","n":24,"tit":"الفلسفة التحليلية: فيتغنشتاين والمنعطف اللغوي","txt":"في السنة الأولى رأيتَ أن آير يحوّل المذهب الانفعالي إلى تحليل للغة الأخلاقية."},
      {"k":"hf-sofistas","n":5,"tit":"التنوير اليوناني: السوفسطائيون وسقراط وأسبازيا","txt":"في السنة الأولى ميّزتَ بين الموضوعية والنسبية والذاتية الأخلاقية."},
      {"k":"hf-platon","n":6,"tit":"أفلاطون: نظرية المُثُل والجمهورية","txt":"في السنة الأولى رأيتَ أن الموضوعية الأخلاقية تؤكد وجود حقائق أخلاقية كونية."},
      {"k":"hf-utilitarismo","n":17,"tit":"مذهب المنفعة والليبرالية: أسس الرأسمالية","txt":"في السنة الأولى درستَ الحساب السعيدي عند بنتام."},
      {"k":"hf-sospecha","n":21,"tit":"فلاسفة الشك: ماركس ونيتشه وفرويد","txt":"في السنة الأولى رأيتَ جينيالوجيا الأخلاق عند نيتشه."},
      {"k":"hf-posmodernidad","n":23,"tit":"نيتشه وما بعد الحداثة: هابرماس في مواجهة الرافضين للحداثة","txt":"في السنة الأولى درستَ نقد نيتشه للأخلاق."},
      {"k":"hf-siglo21","n":27,"tit":"المجتمع الراهن: تحديات القرن 21","txt":"في السنة الأولى درستَ أخلاق العناية عند نودينجز وترونتو."},
      {"k":"hf-beauvoir","n":26,"tit":"النسوية المعاصرة: سيمون دي بوفوار","txt":"في السنة الأولى رأيتَ أخلاق العناية كنظرية قائمة بذاتها."},
      {"k":"hf-capitalismo","n":22,"tit":"نقد الرأسمالية: من ماركس إلى رولز","txt":"في السنة الأولى ميّزتَ بين أخلاق الحد الأدنى وأخلاق الحد الأقصى."}
    ],
    "hf-utilitarismo": [
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"سبق أن رأيتَ في السنة الأولى مذهب المنفعة؛ وهنا تربطه بالليبرالية والرأسمالية."},
      {"k":"fil-t6","n":6,"tit":"الحياة في المجتمع (الفلسفة السياسية)","txt":"سبق أن رأيتَ في السنة الأولى الإيديولوجيات الكبرى؛ وهنا تُدرس الليبرالية كأساس للرأسمالية."}
    ],
    "hf-beauvoir": [
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"سبق أن رأيتَ في السنة الأولى أخلاق العناية؛ وهنا تضعها في إطار النسوية المعاصرة."},
      {"k":"fil-t6","n":6,"tit":"الحياة في المجتمع (الفلسفة السياسية)","txt":"سبق أن رأيتَ في السنة الأولى موجات النسوية؛ وهنا تُعمَّق أفكارها مع بوفوار وبتلر."}
    ],
    "hf-capitalismo": [
      {"k":"fil-t5","n":5,"tit":"أسئلة الأخلاق","txt":"سبق أن رأيتَ في السنة الأولى أخلاق الحد الأدنى؛ وهنا تربطها براولز وهابرماس."},
      {"k":"fil-t6","n":6,"tit":"الحياة في المجتمع (الفلسفة السياسية)","txt":"سبق أن رأيتَ في السنة الأولى حجاب الجهل؛ وهنا يُفهم راولز في نهاية النقاش الذي فتحه ماركس."},
      {"k":"fil-t7","n":7,"tit":"ما هو الفن؟ (الجماليات)","txt":"سبق أن رأيتَ في السنة الأولى النقاش حول الدور السياسي للفن؛ وهنا تضعه في نقد الرأسمالية."}
    ],
    "fil-t6": [
      {"k":"hf-politica","n":9,"tit":"السياسة الكلاسيكية: أفلاطون وأرسطو","txt":"في السنة الأولى رأيتَ لماذا يُعدّ الإنسان «حيوانًا سياسيًا»؛ وفي السنة الثانية سترى كيف أسّس أفلاطون وأرسطو الفلسفة السياسية."},
      {"k":"hf-contrato","n":16,"tit":"أصل المجتمع والسلطة: ماكيافيلي والعقد الاجتماعي","txt":"في السنة الأولى رأيتَ الدولة كعقد مقابل الجماعة الطبيعية؛ وفي السنة الثانية ستقرأ هوبز ولوك وروسو في نصوصهم."},
      {"k":"hf-platon","n":6,"tit":"أفلاطون: نظرية المُثُل والجمهورية","txt":"في السنة الأولى تخيّلتَ مع أفلاطون المدينة العادلة؛ وفي السنة الثانية سترى نظرية المُثُل التي تقوم عليها."},
      {"k":"hf-capitalismo","n":22,"tit":"نقد الرأسمالية: من ماركس إلى رولز","txt":"في السنة الأولى صمّمتَ المجتمع العادل بعد حجاب الجهل؛ وفي السنة الثانية سيظهر راولز كردّ على نقد الرأسمالية."},
      {"k":"hf-utilitarismo","n":17,"tit":"مذهب المنفعة والليبرالية: أسس الرأسمالية","txt":"في السنة الأولى حدّدتَ ملامح الليبرالية والاشتراكية؛ وفي السنة الثانية سترى الأسس الفلسفية لليبرالية ونقدها."},
      {"k":"hf-siglo21","n":27,"tit":"المجتمع الراهن: تحديات القرن 21","txt":"في السنة الأولى اطلعتَ على تحديات اليوم؛ وفي السنة الثانية ستفكّر فيها مع فلاسفة القرن 21."},
      {"k":"hf-ilustracion","n":18,"tit":"مشروع التنوير: قوة العقل وحدوده","txt":"في السنة الأولى تتبّعتَ موجات النسوية؛ وفي السنة الثانية سترى نشأة الموجة الأولى داخل الأنوار."},
      {"k":"hf-beauvoir","n":26,"tit":"النسوية المعاصرة: سيمون دي بوفوار","txt":"في السنة الأولى درستَ النسوية ومنظور النوع الاجتماعي؛ وفي السنة الثانية ستقرأ سيمون دي بوفوار وجوديث بتلر."},
      {"k":"hf-sospecha","n":21,"tit":"فلاسفة الشك: ماركس ونيتشه وفرويد","txt":"في السنة الأولى قرأتَ نقد ماركس للمجتمع الرأسمالي؛ وفي السنة الثانية سيكون أحد أساتذة الشك."}
    ],
    "hf-contrato": [
      {"k":"fil-t6","n":6,"tit":"الحياة في المجتمع (الفلسفة السياسية)","txt":"سبق أن رأيتَ في السنة الأولى فكرة العقد؛ وهنا يدافع كل من منظّري العقد الاجتماعي عن فكرته، نصًا بنص."}
    ],
    "fil-t7": [
      {"k":"hf-preso","n":4,"tit":"مشكلة الواقع عند ما قبل السقراطيين","txt":"في السنة الأولى رأيتَ أن الفيثاغوريين كانوا يفسّرون الجمال بالعدد والتناسب."},
      {"k":"hf-platon","n":6,"tit":"أفلاطون: نظرية المُثُل والجمهورية","txt":"في السنة الأولى رأيتَ التصور الموضوعي للجمال عند الإغريق."},
      {"k":"hf-racionalismo","n":14,"tit":"العقلانية والتجريبية: ديكارت وهيوم","txt":"في السنة الأولى رأيتَ أن هيوم يجمع بين ذاتية الذوق ومعيار الناقد."},
      {"k":"hf-kant","n":19,"tit":"فلسفة كانط النقدية ومشكلة الميتافيزيقا","txt":"في السنة الأولى رأيتَ أن كانط يميّز بين الذوق والتفضيل الشخصي المجرد."},
      {"k":"hf-analitica","n":24,"tit":"الفلسفة التحليلية: فيتغنشتاين والمنعطف اللغوي","txt":"في السنة الأولى رأيتَ أن تعريف الفن صعب بسبب تنوع الأعمال."},
      {"k":"hf-etica","n":8,"tit":"الأخلاق الكلاسيكية: المذهب العقلي والفضائل والسعادة (eudaimonía)","txt":"في السنة الأولى رأيتَ أن الفن يمكن أن يثقّف أو يطهّر الانفعالات والقيم."},
      {"k":"hf-capitalismo","n":22,"tit":"نقد الرأسمالية: من ماركس إلى رولز","txt":"في السنة الأولى رأيتَ أن الفن يمكن أن يلتزم أو يطالب بالاستقلالية."},
      {"k":"hf-sospecha","n":21,"tit":"فلاسفة الشك: ماركس ونيتشه وفرويد","txt":"في السنة الأولى رأيتَ أن الفن ليس بريئًا ويمكن أن يخدم مصالح."},
      {"k":"hf-politica","n":9,"tit":"السياسة الكلاسيكية: أفلاطون وأرسطو","txt":"في السنة الأولى رأيتَ أن للفن بعدًا سياسيًا."},
      {"k":"hf-posmodernidad","n":23,"tit":"نيتشه وما بعد الحداثة: هابرماس في مواجهة الرافضين للحداثة","txt":"في السنة الأولى رأيتَ أن الفن المعاصر يقطع مع اليقينيات الكلاسيكية."},
      {"k":"hf-siglo21","n":27,"tit":"المجتمع الراهن: تحديات القرن 21","txt":"في السنة الأولى رأيتَ أن الجماليات المعاصرة هي قبل كل شيء سمعية بصرية."}
    ]
  };
  var WEB_REPO = { fil: "aula-de-filosofia-web", hf: "historia-filosofia-web" };
  /* (02-11, P-118) lenguas publicadas de cada web: HF no tiene neerlandés, así que desde la de 1.º en neerlandés se va
     a la de HF en inglés (antes llevaba a una web que no existe) */
  var LENGUAS_WEB = { fil: ["es", "eu", "fr", "en", "ar", "nl"], hf: ["es", "eu", "fr", "en", "ar"] };
  function urlOtraWeb(otra, dir){
    var lang = (document.documentElement.lang || "es").slice(0, 2);
    if (LENGUAS_WEB[otra].indexOf(lang) < 0) lang = "en";
    return "https://mikagiuri.github.io/" + WEB_REPO[otra] + (lang === "es" ? "" : "-" + lang) + "/#" + dir;
  }
  /* (02-11, P-118) ¿lleva este enlace «#sección/clave» a la otra web de Bachillerato? Sí cuando en esta web falta (la
     sección o la clave) y es de la otra materia: temas «hf-…»/«fil-…», términos «g-fil-…» del Diccionario y, en general,
     lo que en la web de 1.º solo tiene HF (Genealogías, las fichas de HF) y al revés. En la web completa no falta nada. */
  var DATOS_SECCION = { teoria: "THEORY", diccionario: "DICCIONARIO", pistas: "PISTAS", biografias: "BIOGRAFIAS" };
  function claveEn(datos, k){
    if (!datos) return false;
    if (Array.isArray(datos)) return datos.some(function(x){ return x && x.id === k; });
    return Object.prototype.hasOwnProperty.call(datos, k);
  }
  function otraWebDe(dir){
    var p = String(dir).split("/"), sec = p[0], k = p[1] || "", T = coll("THEORY");
    if (!T) return null;
    var esta = Object.keys(T).some(function(x){ return /^fil-/.test(x); }) ? (Object.keys(T).some(function(x){ return /^hf-/.test(x); }) ? null : "fil")
      : Object.keys(T).some(function(x){ return /^hf-/.test(x); }) ? "hf" : null;
    if (!esta) return null;   // la web completa o la de la ESO: no se reenvía
    var otra = esta === "fil" ? "hf" : "fil";
    if (!view(sec)) return /^(genealogias|cronogramas|prepara_PAU|comentario)$/.test(sec) ? otra : null;
    if (!k || !DATOS_SECCION[sec] || claveEn(coll(DATOS_SECCION[sec]), k)) return null;
    if (/^teoria$/.test(sec)) return /^hf-/.test(k) ? "hf" : /^fil-/.test(k) ? "fil" : null;
    if (/^diccionario$/.test(sec)) return /^g-fil-/.test(k) ? "fil" : otra;
    return otra;
  }
  /* Tras pintar un texto: los enlaces que salen a la otra web llevan su dirección publicada, se abren en otra pestaña y
     dicen a cuál van, «(en la web de 2.º)», sin estilos nuevos. */
  function marcarOtraWeb(root){
    if (!root) return;
    root.querySelectorAll('a[href^="#"]').forEach(function(a){
      if (a.dataset.otraWeb) return;
      var dir = a.getAttribute("href").slice(1), otra = otraWebDe(dir); if (!otra) return;
      a.dataset.otraWeb = otra;
      a.setAttribute("href", urlOtraWeb(otra, dir)); a.target = "_blank"; a.rel = "noopener";
      a.insertAdjacentText("afterend", " " + t(otra === "hf" ? "otraWebHf" : "otraWebFil"));
    });
  }
  /* (01-11) los enlaces que no se han marcado al pintar (otras vistas) también se abren en la otra web publicada,
     en la misma lengua y en pestaña nueva, en vez de no llevar a ninguna parte */
  document.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var dir = a.getAttribute("href").slice(1), otra = otraWebDe(dir); if (!otra) return;
    e.preventDefault(); e.stopPropagation();
    window.open(urlOtraWeb(otra, dir), "_blank", "noopener");
  }, true);
  function puentesHtml(subject, key){
    var arr = PUENTES[key]; if (!arr || !arr.length) return "";
    var T = coll("THEORY"), otra = subject === "fil" ? "hf" : "fil";
    var url = urlOtraWeb(otra, "teoria/");
    return '<div class="fin-bloque fin-puentes"><h3>' + esc(t(subject === "fil" ? "puenteFil" : "puenteHf")) + '</h3>' + arr.map(function(x){
      var lab = (otra === "hf" ? t("hfSig") + " · " : "") + (typeof x.n === "number" ? t("tema", { n: x.n }) : x.n) + " · " + x.tit;
      /* (27-12-2026) «ir»: el apartado al que lleva el puente cuando no está en la entrada «k» (que sigue siendo la clave del cuestionario previo) */
      var a = T && T[x.k] ? btn({ go: "teoria", arg: x.ir || x.k, label: lab }) : '<a class="itin-lnk" href="' + esc(url + (x.ir || x.k)) + '" target="_blank" rel="noopener">' + esc(lab) + ' ↗</a>';
      /* (01-11, sesión 110) cuestionario de conocimientos previos del puente (previosview.js, solo si existe) */
      var pv = window.Previos ? window.Previos.botonPuente(subject === "fil" ? key + "|" + x.k : x.k + "|" + key) : "";
      return '<div class="fin-puente">' + a + '<p>' + esc(x.txt) + '</p>' + pv + '</div>'; }).join("") + '</div>';
  }
  /* (24-10) ampliación de 1.º (actividades_74): enlaces del final del tema a sus apartados nuevos */
  var AMPLIACION_FIL = {
    "fil-t2": [["#teoria/fil-t2-ampliacion/el-cuerpo-y-la-mente-somos-cuerpo-alma-o-las-dos-cosas", "الانفعالات: الجسد الذي يقيّم"], ["#teoria/fil-t2-ampliacion/cultura-identidad-y-diversidad", "من المواقف إلى السياسات: خمسة نماذج للتعايش"]],
    "fil-t3": [["#teoria/fil-t3/1", "هل يمكننا أن نثق فيما ندركه وفيما نتذكّره؟"], ["#teoria/fil-t3/5", "ما بعد الحقيقة، بتعمّق أكبر"], ["#teoria/fil-t3/7", "من استطاع ممارسة العلم: حواجز لها تاريخ"], ["#teoria/fil-t3/7", "تأثير ماتيلدا"]],
    "fil-metafisica": [["#teoria/fil-metafisica/5", "الذكاء الاصطناعي موضوعًا للدراسة الفلسفية"]],
    "fil-t4": [["#teoria/fil-t4/12", "لماذا نستدل استدلالًا خاطئًا: التحيّزات المعرفية"]],
    "fil-t5": [["#teoria/fil-t5/4", "الرواقية بوصفها أخلاق فضيلة"], ["#teoria/fil-t5/4", "هل يكفي أن يكون المرء شخصًا طيبًا؟ اعتراضات على أخلاق الفضيلة"], ["#teoria/fil-t5/5", "بنية أخلاق الواجب"], ["#teoria/fil-t5/11", "أخلاق البيئة ومجالات أخرى من الأخلاق التطبيقية"]],
    "fil-t6": [["#teoria/fil-t6/3", "الدولة، الأمة، البلد والوطن: أربع كلمات لا تعني الشيء نفسه"], ["#teoria/fil-t6/5", "ما الذي يميّز ديمقراطية ليبرالية"], ["#teoria/fil-t6/6", "الإعلان العالمي لحقوق الإنسان من الداخل"], ["#teoria/fil-t6/6", "كونية أم نسبية؟ النقاش حول أساس الحقوق"], ["#teoria/fil-t6/7", "الحركات الاجتماعية والعصيان المدني"]]
  };
  function finHtml(subject, tema, key){
    var T = coll("THEORY"), teoria = items("teoria", subject, tema);
    var row = function(label, arr){ return arr.length ? '<div class="fin-row"><span class="fin-l">' + esc(label) + '</span><div class="fin-links">' + arr.map(function(x){ return btn(x); }).join("") + '</div></div>' : ""; };
    var cs = conceptosDe(subject, tema);
    var conceptosHtml = cs.length ? '<div class="fin-row"><span class="fin-l">' + esc(t("conceptos")) + '</span><div class="fin-links">' +
      cs.map(function(c){ return '<button class="itin-term" type="button" data-igo="diccionario" data-iarg="' + esc(c.t) + '" title="' + esc(c.def) + '">' + esc(c.t) + '</button>'; }).join("") + '</div></div>' : "";
    /* (07-10) anexos de este tema: fuera de la secuencia, aquí y en el índice de temas */
    var anexosArr = !esAnexo(T[key]) ? Object.keys(T).filter(function(k){ return T[k].subject === subject && esAnexo(T[k]) && T[k].temaN === tema; })
      .map(function(k){ return { go: "teoria", arg: k, label: strip(T[k].title).replace(/^(Exploración|Esplorazioa|Exploration|Anexo|Eranskina|Annexe|Annex|Appendix)\s*-\s*/, "") }; }) : [];
    var epocaArr = epocasDeTeoria(key, subject, tema).map(function(k){ return { go: "biografias", arg: "epoca-" + k, label: nombreEpoca(k) }; });   // (11-10) con / con2 y Filosofía 1.º
    /* (18-10) vídeos en euskera de Ikusgela del tema (videos_eu.js): enlaces externos; en euskera, con su título original */
    var V = G("VIDEOS_EU"), euWeb = (document.documentElement.lang || "").slice(0, 2) === "eu";
    var videosArr = Array.isArray(V) ? V.filter(function(v){ return (v.temas || []).indexOf(key) >= 0; }) : [];
    var videosHtml = videosArr.length ? '<div class="fin-row"><span class="fin-l">' + esc(t("videosEu")) + '</span><div class="fin-links">' +
      videosArr.map(function(v){ return '<a class="itin-lnk" href="https://www.youtube.com/watch?v=' + esc(v.id) + '" target="_blank" rel="noopener" hreflang="eu" title="' + esc(t("videoEu") + " · «" + v.eu_titulo + "»") + '">' +
        esc(euWeb ? v.eu_titulo : v.es) + ' <i>' + esc(v.dur) + '</i></a>' +
        /* (19-10) su transcripción (media/ikusgela/<id>.html, subtítulos de Ikusgela) */
        '<a class="itin-lnk" href="media/ikusgela/' + esc(v.id) + '.html" target="_blank" rel="noopener" hreflang="eu" title="' + esc(t("transcripcionT")) + '">' + esc(t("transcripcion")) + '</a>'; }).join("") + '</div></div>' : "";
    var P = { tarjetas: row(t("tarjetas"), items("tarjetas", subject, tema)), cuestionarios: row(t("cuestionarios"), items("cuestionarios", subject, tema)),
      infografias: row(t("infografias"), items("infografias", subject, tema)), mapas: row(t("mapas"), items("mapas", subject, tema)),
      esquemas: row(t("esquemas"), items("esquemas", subject, tema)), lecturas: row(t("lecturas"), items("lecturas", subject, tema)),
      comentario: row(t("comentarios"), items("comentario", subject, tema)), dilemas: row(t("dilemas"), dilemasDe(teoria.map(function(x){ return x.arg; }))),
      pistas: row(t("pistas"), pistasDe(teoria.map(function(x){ return x.arg; }))), conceptos: conceptosHtml, anexos: row(t("anexos"), anexosArr), epoca: row(t("epoca"), epocaArr), videos: videosHtml };
    /* (18-10, P-025) lo que faltaba. En «Ampliar», una fila de más de seis enlaces se pliega con su total (regla 4.7 de docs/35). */
    var rowFold = function(label, arr){ return arr.length > 6 ? '<details class="fin-row fin-fold"><summary class="fin-l">' + esc(label) + ' (' + arr.length + ')</summary><div class="fin-links">' +
      arr.map(function(x){ return btn(x); }).join("") + '</div></details>' : row(label, arr); };
    var tk = teoria.map(function(x){ return x.arg; });
    var pols = porTemas("POLEMICAS", "polemicas", tk, function(p){ return strip(p.a) + " / " + strip(p.b); });
    P.cronogramas = row(t("cronogramas"), cronosDe(subject, tema));
    P.disertaciones = row(t("disertaciones"), disertDe(subject, tema));
    P.comparativas = row(t("comparativas"), comparativasDe(subject, tema));
    P.logica = row(t("logica"), logicaDe(subject, tema, key));
    P.masFondo = row(t("masFondo"), (AMPLIACION_FIL[key] || []).map(function(x){ return { href: x[0], label: x[1] }; }));
    P.polemicas = rowFold(t("polemicas"), pols);
    P.comunidades = rowFold(t("comunidades"), porTemas("COMUNIDADES", "comunidades", tk, function(c){ return strip(c.nombre); }));
    P.perseguidos = rowFold(t("perseguidos"), porTemas("PERSEGUIDOS", "perseguidos", tk, function(c){ return strip(c.nombre); }));
    P.duelo = rowFold(t("duelo"), dueloDe(subject, pols.map(function(x){ return x.arg; })));
    P.juegos = row(t("juegos"), juegosDe(subject, tema));
    /* (12-10, rediseño Lote 3) la caja del final del tema se ordena en TRES bloques en TODOS los temas */
    var blk = function(titulo, arr){ var inner = arr.filter(Boolean).join(""); return inner ? '<div class="fin-bloque"><h3>' + esc(titulo) + '</h3>' + inner + '</div>' : ""; };
    var amp = function(titulo, arr){ var inner = arr.filter(Boolean).join(""); return inner ? '<details class="fin-bloque fin-amp"><summary>' + esc(titulo) + '</summary>' + inner + '</details>' : ""; };
    var ampComun = [P.anexos].concat(subject === "hf" ? [P.dilemas, P.pistas, P.logica] : [])   /* (22-10) en HF, la lógica va en «Ampliar» */.concat([P.polemicas, P.comunidades, P.perseguidos, P.duelo, P.juegos, P.videos]);
    /* (05-12) puentes de Psicología (js/puentes_psicologia.js, solo web local): «En Psicología» / «En Filosofía» */
    var rowsHtml = (window.PuentesPsi ? window.PuentesPsi.html(key) : "") + puentesHtml(subject, key) + blk(t("blEstudiar"), [P.masFondo, P.tarjetas, P.cuestionarios, P.infografias, P.mapas, P.esquemas, P.conceptos, P.epoca, P.cronogramas]) +
      (subject === "hf" ? blk(t("blPau"), [P.lecturas, P.comentario, P.disertaciones, P.comparativas]) : blk(t("blPensar"), [P.lecturas, P.disertaciones, P.dilemas, P.pistas, P.logica])) +
      amp(t("blAmpliar"), ampComun);
    /* tema anterior / siguiente, en el orden de la materia; desde un anexo, solo «Volver al tema» */
    var ks = temasDe(subject), i = ks.indexOf(key), prev = i > 0 ? ks[i - 1] : null, next = i >= 0 && i < ks.length - 1 ? ks[i + 1] : null;
    if (i < 0 && esAnexo(T[key])) prev = ks.filter(function(k){ return !T[k].sigla && temaOf("teoria", k, T[k]) === tema; })[0] || null;
    var card = function(k, kick, cls){
      if (!k) return '<span class="fin-pn-empty"></span>';
      var tn = temaOf("teoria", k, T[k]), lab = (T[k].sigla ? T[k].sigla + " · " : typeof tn === "number" && typeof T[k].orden !== "number" ? t("tema", { n: tn }) + " · " : "") + strip(T[k].title);   // (05-12) Psicología: sin número
      return '<button class="fin-pn-card' + cls + '" type="button" data-igo="teoria" data-iarg="' + esc(k) + '"><span class="kick">' + esc(kick) + '</span><b>' + esc(lab) + '</b></button>';
    };
    if (!rowsHtml && !prev && !next) return "";
    return '<section class="itin-fin" style="--c:' + (SUBJ_COLOR[subject] || "var(--accent)") + '" aria-label="' + esc(t("seguir")) + '">' +
      (rowsHtml ? '<h2>' + esc(t("seguir")) + '</h2>' + rowsHtml : '') +
      '<div class="fin-pager">' + card(prev, "‹ " + t(i < 0 && esAnexo(T[key]) ? "volverTema" : "anterior"), "") + card(next, t("siguienteTema") + " ›", " fin-next") + '</div></section>';
  }
  /* (02-11, P-107: ideas de Dislegi, aprobadas el 26-10, docs/36) arriba de cada tema, «Antes de empezar: 5 términos»: los
     cinco términos del tema con más importancia (imp) que ya tienen entrada en el Diccionario, con su definición y su ficha.
     Solo en la entrada principal de cada tema, y plegada en una línea con el estilo de «Ampliar» para no desplazar el
     contenido (docs/35, regla 4.1). Las definiciones son las del Diccionario: en cada lengua salen ya traducidas. */
  function antesHtml(subject, tema, key){
    var Gl = G("DICCIONARIO"), T = coll("THEORY"); if (!Array.isArray(Gl) || !T || !view("diccionario")) return "";
    /* (02-11, P-116) la sigla M (Metafísica de 1.º) es la entrada principal de su tema; AP y AA de HF no (sus temas ya la tienen) */
    var prim = temasDe(subject).filter(function(k){ return (!T[k].sigla || T[k].sigla === "M") && !extraDe(k, T[k]) && temaOf("teoria", k, T[k]) === tema; })[0]; if (prim !== key) return "";
    /* a igual importancia, primero el que antes sale en el texto del tema (el que el alumnado se encuentra antes) */
    var txt = strip(T[key].html || "").toLowerCase(), pos = function(g){ var i = txt.indexOf(strip(g.t).toLowerCase()); return i < 0 ? 1e9 : i; };
    var cs = Gl.filter(function(g){ return g && g.id && g.subject === subject && g.t && g.def && gloTema(g) === tema; }).map(function(g){ return { g: g, p: pos(g) }; })
      .sort(function(a, b){ return ((b.g.imp || 0) - (a.g.imp || 0)) || (a.p - b.p); }).slice(0, 5);
    if (!cs.length) return "";
    return '<details class="fin-bloque fin-amp itin-antes" style="--c:' + (SUBJ_COLOR[subject] || "var(--accent)") + '"><summary>' + esc(t("antes", { n: cs.length })) + '</summary><ul>' +
      cs.map(function(x){ return '<li><a href="#diccionario/' + esc(x.g.id) + '"><strong>' + esc(strip(x.g.t)) + '</strong></a> · ' + esc(strip(x.g.def)).replace(/\*([^*]+)\*/g, '<i>$1</i>') + '</li>'; }).join("") + '</ul></details>';
  }
  function itemTema(go_, key){ var c = coll(COLL[go_]), o = c && c[key]; return o ? { subject: o.subject, tema: temaOf(go_, key, o) } : null; }
  function renderTeoria(k){
    k = String(k || "").replace(/(?:\/|§)\d+$/, "");   /* (07-10) «clave/n»: enlace a un apartado */
    var body = document.getElementById("theorybody"), tm = itemTema("teoria", k); if (!body || !tm) return;
    var rel = body.querySelector(".related-row"); if (rel) rel.remove();   // la tira antigua de la cabecera: todo va al final
    body.querySelectorAll(":scope > .itin-fin, :scope > .th-part > .itin-fin, :scope > .itin-antes").forEach(function(o){ o.remove(); });
    if (tm.tema == null) return;
    var ant = document.createElement("div"); ant.innerHTML = antesHtml(tm.subject, tm.tema, k);
    if (ant.firstElementChild){ var head = body.querySelector(":scope > .theory-head"); body.insertBefore(ant.firstElementChild, head ? head.nextSibling : body.firstChild); }
    var tmp = document.createElement("div"); tmp.innerHTML = finHtml(tm.subject, tm.tema, k);
    /* (25-10, el profesor: «solo enlaces relacionados con el apartado, no con el tema completo») en la vista por
       apartados la caja va dentro del ÚLTIMO apartado: sale una sola vez, al final del tema, y no debajo de cada uno */
    var partes = body.querySelectorAll(":scope > .th-part"), host = partes.length ? partes[partes.length - 1] : body;
    if (tmp.firstElementChild) host.appendChild(tmp.firstElementChild);
  }
  function renderDeck(k){
    var host = document.getElementById("itin-tarjetas"), tm = itemTema("tarjetas", k); if (!host) return;
    var pasos = tm && tm.tema != null ? itinerario(tm.subject, tm.tema) : [], ep = tm && view("biografias") ? epocaFicha(tm.subject, tm.tema) : null;
    host.innerHTML = pasos.length > 1 || ep ? stripHtml(pasos, { go: "tarjetas", arg: k }, ep ? [epocaItem(ep)] : null) : "";
  }
  function renderQuiz(k){
    var host = document.getElementById("itin-quiz"), tm = itemTema("cuestionarios", k); if (!host) return;
    var pasos = tm && tm.tema != null ? itinerario(tm.subject, tm.tema) : [], ep = tm && view("biografias") ? epocaFicha(tm.subject, tm.tema) : null;
    host.innerHTML = pasos.length > 1 || ep ? stripHtml(pasos, { go: "cuestionarios", arg: k }, ep ? [epocaItem(ep)] : null) : "";
  }
  function renderClase(k){
    var root = document.getElementById("clases-root"), idx = coll("CLASES_IDX"); if (!root || !idx) return;
    var key = fn("clNorm") ? clNorm(k) : k, it = key && idx[key]; if (!it) return;
    var tema = CLASES_TEMA[it.unidad]; if (!tema) return;
    var pasos = itinerario("ipc", tema); if (pasos.length < 2) return;
    root.querySelectorAll(":scope > .itin-strip").forEach(function(o){ o.remove(); });
    var tmp = document.createElement("div"); tmp.innerHTML = stripHtml(pasos, { go: "clases", arg: sid(it.u.sesiones[0].n) });
    if (tmp.firstElementChild) root.insertBefore(tmp.firstElementChild, root.querySelector(".cl-pager") || null);
  }
  function wrap(name, after){
    var orig = window[name]; if (typeof orig !== "function") return;
    window[name] = function(k){ var out = orig.apply(this, arguments); try { after(k); } catch (e){} return out; };
  }
  /* (11-11) el rastro también se rehace al cambiar de tema dentro de #teoria (por la dirección, el buscador o un enlace
     del texto): esos cambios llaman a loadTheory sin pasar por show(), y la miga se quedaba con el tema anterior */
  function teoriaCambia(k){ renderTeoria(G("theoryKey") != null ? G("theoryKey") : k);   /* (27-12-2026) el tema que se ha abierto: k puede ser «tema/apartado» o una dirección que se reenvía a otra entrada */
    var v = document.getElementById("teoria"); if (v && v.classList.contains("active")) crumbs("teoria"); }
  wrap("loadTheory", teoriaCambia); wrap("loadDeck", renderDeck); wrap("loadQuiz", renderQuiz); wrap("loadClase", renderClase);

  /* ---------- itinerario PAU (Historia de la Filosofía) ---------- */
  function pauPasos(){
    /* (19-10) sin entrada en el menú (p. ej. «resumenes», Resúmenes), el título de la sección: nunca la clave cruda */
    var navLabel = function(id){ var b = document.querySelector('#tabs button[data-view="' + id + '"]'), h = document.querySelector("#" + id + " h1"); return b ? strip(b.textContent) : h ? strip(h.textContent) : ""; };
    var item = function(go_, name, key){ var c = typeof name === "string" ? coll(name) : name; if (!view(go_) || !c || !c[key]) return null; return { go: go_, arg: key, label: strip(c[key].title || c[key].name || key) }; };
    var sec = function(id){ return view(id) ? { go: id, arg: "", label: navLabel(id) || id } : null; };
    var steps = [
      { id: "pau", label: t("pau1"), short: t("spau1"), items: [item("prepara_PAU", pauDatos(), "estructura"), item("prepara_PAU", pauDatos(), "modelos")] },
      { id: "comentario", label: t("pau2"), short: t("spau2"), items: [item("comentario", "COMENTARIO", "metodo"), item("comentario", "COMENTARIO", "consejos"), item("prepara_PAU", pauDatos(), "ejercicio1"), sec("lecturas")] },
      { id: "disertaciones", label: t("pau3"), short: t("spau3"), items: [item("disertaciones", "DISERTACIONES", "metodologia"), item("disertaciones", "DISERTACIONES", "temas"), item("disertaciones", "DISERTACIONES", "comparativas")] },
      { id: "pau-ej3", label: t("pau4"), short: t("spau4"), items: [item("prepara_PAU", pauDatos(), "ejercicio3"), item("prepara_PAU", pauDatos(), "comparativas-temas")] },
      { id: "rubricas", label: t("pau5"), short: t("spau5"), items: [sec("rubricas")] },
      { id: "unidad", label: t("pau6"), short: t("spau6"), items: [sec("cuestionarios"), sec("unidad"), sec("resumenes"), sec("cronogramas")] }
    ];
    return steps.map(function(s){ s.items = s.items.filter(Boolean); return s; }).filter(function(s){ return s.items.length; });
  }
  function pauHere(id){
    var key = { pau: G("pauKey"), comentario: G("comentarioKey"), disertaciones: G("disertKey") }[id];
    return id ? { go: id, arg: key == null ? null : key } : { go: null };
  }
  function pauBar(id){ var pasos = pauPasos(); return pasos.length < 3 ? "" : barHtml(pasos, pauHere(id), t("pau"), t("ariaPau"), "var(--hf)"); }
  function pauHtml(){
    var pasos = pauPasos(); if (pasos.length < 3) return "";
    return '<nav class="itin itin-pau" style="--c:var(--hf)" aria-label="' + esc(t("ariaPau")) + '">' +
      '<div class="itin-top"><span class="itin-kick">' + esc(t("pau")) + '</span><b>' + esc(t("pauLead")) + '</b></div>' + stepsHtml(pasos, { go: null }) + '</nav>';
  }
  var PAU_VIEWS = { pau: 1, disertaciones: 1, comentario: 1, rubricas: 1, unidad: 1 };
  function mount(host, html, where){
    if (!host) return;
    host.querySelectorAll(":scope > .itin").forEach(function(o){ o.remove(); });
    if (!html) return;
    var tmp = document.createElement("div"); tmp.innerHTML = html; var el = tmp.firstElementChild;
    if (where === "start") host.insertBefore(el, host.firstChild); else if (where && where.nodeType) host.insertBefore(el, where); else host.appendChild(el);
  }
  function renderPau(id){
    var sec = document.getElementById(id); if (!sec || !PAU_VIEWS[id]) return;
    var lead = sec.querySelector(":scope > .lead");
    mount(sec, pauBar(id), lead ? lead.nextSibling : "start");
  }
  wrap("loadPau", function(){ renderPau("pau"); }); wrap("loadDisert", function(){ renderPau("disertaciones"); }); wrap("loadComentario", function(){ renderPau("comentario"); });

  /* (25-10, orden del profesor; tabla de bloques hecha con Nous) Filosofía 1.º por bloques, como HF: cada bloque con
     el color de su rama y sus subtemas numerados (1.1, 1.2…) = los apartados <h2> de su teoría (ya traducidos en cada
     lengua) y, detrás, las entradas que son parte del bloque. Lo que no es tema (actividades, ampliaciones, lecturas
     largas) va plegado en «Exploraciones (n)» de su bloque. Una clave nueva que no esté aquí sale al final, sin bloque. */
  var FIL_BLOQUES = [
    /* (25-10, profesor) el apartado 10 de fil-t1 (modelo de examen) y los presocráticos, como exploraciones; «clave/n» = un apartado */
    ["fil-t1", "int", [], ["fil-t1/10", "fil-presocraticos", "fil-utilidad", "fil-t1-lipman", "fil-grandes-preguntas", "fil-montaigne-ensayos", "fil-spinoza-sistema", "fil-comunidades-perseguidos"]],
    ["fil-t2", "ant", [], []],
    ["fil-t2-ciencias", "ant", [], ["fil-t2-ampliacion"]],   // (27-12-2026) el Tema 2, en dos: la mirada filosófica y las ciencias; lo que había antes, como exploración
    ["fil-t3", "con", ["fil-t3-semmelweis"], ["fil-conciencia-espejo"]],
    ["fil-metafisica", "con", [], []],
    ["fil-t4", "log", [], []],
    ["fil-t5", "eti", ["fil-helenismo"], ["fil-t5-minimos-maximos"]],
    ["fil-t6", "pol", [], ["fil-t1-filosofia-mujer", "fil-marxismos", "fil-flora-tristan", "fil-discriminacion"]],
    ["fil-t7", "est", [], []]
  ];
  function filBloquesHtml(T, ks){
    var usadas = {};
    function boton(k, sec, num, label, ga){
      return '<li' + (ga || "") + '><button type="button" data-igo="teoria" data-iarg="' + esc(sec ? k + "/" + sec : k) + '"><span class="temas-n">' + esc(num) + '</span><span class="temas-t">' + esc(label) + '</span></button></li>';
    }
    var html = FIL_BLOQUES.filter(function(b){ return T[b[0]]; }).map(function(b, i){
      var n = i + 1, ga = ' data-rama="' + b[1] + '"', out = "", j = 0, a = 0, aps = {}, re = /<h2\b[^>]*>([\s\S]*?)<\/h2>/g, m;
      usadas[b[0]] = 1;
      while ((m = re.exec(T[b[0]].html || ""))) {
        var tit = strip(m[1]).replace(/^\s*\d+\.\s*/, ""); a++;
        if (b[3].indexOf(b[0] + "/" + a) >= 0) { aps[b[0] + "/" + a] = tit; continue; }   // apartado que va a «Exploraciones»
        j++; out += boton(b[0], (T[b[0]].slug || [])[a - 1] || a, n + "." + j, tit, ga);
      }
      b[2].forEach(function(k){ if (!T[k]) return; usadas[k] = 1; j++; out += boton(k, 0, n + "." + j, strip(T[k].title), ga); });
      var exp = b[3].filter(function(k){ if (aps[k]) return true; if (T[k]) { usadas[k] = 1; return true; } return false; }).map(function(k){
        return '<li class="temas-extra"' + ga + '><button type="button" data-igo="teoria" data-iarg="' + esc(k) + '"><span class="temas-t">' + esc(aps[k] || strip(T[k].title)) + '</span></button></li>';
      });
      if (exp.length) out += '<li class="temas-exp"' + ga + '><details><summary>' + esc(t("exploraciones")) + ' (' + exp.length + ')</summary><ol class="itin-temas">' + exp.join("") + '</ol></details></li>';
      /* (25-10, petición del profesor) cada bloque se pliega y despliega con su cabecera; al entrar, todos plegados */
      return '<details class="filb"' + ga + '><summary><h3 class="temas-b"' + ga + '>' + esc("المحور") + ' ' + n + ' · ' + esc(strip(T[b[0]].title)) + ' <span class="filb-n">(' + j + ')</span></h3></summary><ol class="itin-temas"' + ga + '>' + out + '</ol></details>';
    }).join("");
    var resto = ks.filter(function(k){ return !usadas[k]; });
    if (resto.length) html += '<ol class="itin-temas">' + resto.map(function(k){ return boton(k, 0, "·", strip(T[k].title)); }).join("") + '</ol>';
    return '<div class="sec-head"><h2 class="sec">' + esc(t("temas")) + '</h2></div>' + html;
  }

  /* ---------- ficha de la materia: temas → la web en números → itinerario PAU ---------- */
  function temasHtml(subject){
    var T = coll("THEORY"), ks = temasDe(subject, true), C = G("CURSO");
    if (!ks.length && subject === "ipc" && Array.isArray(C) && view("clases")){   // 2.º ESO en castellano: las unidades de «Clases»
      return '<div class="sec-head"><h2 class="sec">' + esc(t("unidades")) + '</h2></div><ol class="itin-temas" style="--c:var(--ipc)">' + C.filter(function(u){ return u.sesiones && u.sesiones.length; }).map(function(u){
        return '<li><button type="button" data-igo="clases" data-iarg="' + esc(sid(u.sesiones[0].n)) + '"><span class="temas-n">' + esc(t("unidad", { n: u.unidad })) + '</span><span class="temas-t">' + esc(strip(String(u.titulo).replace(/\*\*/g, ""))) + '</span></button></li>';
      }).join("") + '</ol>';
    }
    if (!ks.length) return "";
    /* HF: agrupada por época, con el color de Biografías; Filosofía 1.º: por rama (js/epocas.js). Las demás, seguidas. */
    var EP = { int: "مدخل", ant: "القديمة", med: "الوسيطة", ren: "عصر النهضة", mod: "الحديثة", ilu: "الأنوار", con: "المعاصرة" };
    var RM = { int: "مدخل", ant: "الأنثروبولوجيا", con: "المعرفة", log: "المنطق", eti: "الأخلاق", pol: "السياسة", est: "علم الجمال" };
    var grpNames = null, grpAttr = "", grpOf = null;
    if (subject === "hf"){ grpNames = EP; grpAttr = "ep"; grpOf = window.Epocas ? function(n){ return window.Epocas.epocaDeTema(n); } : function(n){ return n <= 2 ? "int" : n <= 10 ? "ant" : n <= 12 ? "med" : n <= 17 ? "mod" : n <= 20 ? "ilu" : "con"; }; }
    /* (25-10, petición del profesor) en 1.º el Tema 1 también lleva grupo, «Introducción», en gris como la de HF */
    else if (subject === "fil"){ grpNames = RM; grpAttr = "rama"; grpOf = function(n){ return n === 1 ? "int" : window.Ramas ? window.Ramas.ramaDeTema(n) : ({ 2: "ant", 3: "con", 4: "log", 5: "eti", 6: "pol", 7: "est" })[n] || null; }; }
    if (subject === "fil" && T["fil-t1"]) return filBloquesHtml(T, ks);
    var groups = [], last = null;
    ks.forEach(function(k){
      var n = temaOf("teoria", k, T[k]), g = grpOf && typeof n === "number" ? grpOf(n) : "";
      if (!groups.length || last !== g){ groups.push({ g: g, ks: [] }); last = g; }
      groups[groups.length - 1].ks.push(k);
    });
    /* (18-10, orden del profesor) HF empieza por el Tema 3: la Introducción (temas 1-2) y lo que no tenga época, al final */
    if (subject === "hf") groups = groups.filter(function(gr){ return gr.g && gr.g !== "int"; }).concat(groups.filter(function(gr){ return gr.g === "int"; }), groups.filter(function(gr){ return !gr.g; }));
    /* (30-10, petición del profesor) HF con la misma portada que Filosofía 1.º: cada época es un bloque plegable
       «Bloque N · Época (n)», con su color; la Introducción, al final y sin número. n = temas del bloque (sin exploraciones). */
    var bloqueN = 0;
    return '<div class="sec-head"><h2 class="sec">' + esc(t("temas")) + '</h2></div>' + groups.map(function(gr){
      var plegable = subject === "hf" && !!gr.g, nTemas = 0, numB = (plegable && gr.g !== "int") ? ++bloqueN : 0;
      var cuerpo = '<ol class="itin-temas" style="--c:' + (SUBJ_COLOR[subject] || "var(--accent)") + '">' + (function(){
        /* (11-10) las exploraciones de cada tema van plegadas en «Exploraciones (n)», al final de lo de ese tema */
        var out = "", exp = [], ga = gr.g ? ' data-' + grpAttr + '="' + esc(gr.g) + '"' : '';
        function flush(){
          if (!exp.length) return;
          out += '<li class="temas-exp"' + ga + '><details><summary>' + esc(t("exploraciones")) + ' (' + exp.length + ')</summary><ol class="itin-temas">' + exp.join("") + '</ol></details></li>';
          exp = [];
        }
        gr.ks.forEach(function(k){
          var n = temaOf("teoria", k, T[k]), extra = !!extraDe(k, T[k]), anexo = extra && typeof T[k].temaN === "number";   /* anexos: «Exploración - …», sin «Tema N» */
          /* (12-10, rediseño Lote 1 · F4) el ampliado que ya declara su tema en el rótulo («Filosofía · Tema 1»,
             presocráticos; «Filosofía · Tema 5», helenismo) va sangrado bajo su tema y NO repite la ficha «Tema N» */
          var declaraN = extra && !anexo && temaNum(T[k]) != null;
          var li = '<li' + (extra ? ' class="temas-extra"' : '') + ga + '><button type="button" data-igo="teoria" data-iarg="' + esc(k) + '">' +
            (T[k].sigla ? '<span class="temas-n">' + esc(T[k].sigla) + '</span>' : typeof n === "number" && !anexo && !declaraN ? '<span class="temas-n">' + esc(t("tema", { n: n })) + '</span>' : '') + '<span class="temas-t">' + esc(anexo ? strip(T[k].title).replace(/^[^\s-]+ - /, "") : strip(T[k].title)) + (subject === "hf" && !anexo && typeof impBadge === "function" ? ' ' + impBadge("tema", typeof n === "number" && !T[k].sigla ? n : k) : '') + '</span>' + (subject === "hf" && PAU_TEMAS[n] ? '<span class="temas-pau">' + esc(t("pauBadge")) + '</span>' : '') + (anexo && T[k].clase ? '<span class="temas-anexo">في القسم</span>' : '') + '</button></li>';
          if (anexo) exp.push(li);
          else { if (!extra) { flush(); nTemas++; } out += li; }
        });
        flush();
        return out;
      })() + '</ol>';
      if (plegable){
        var nom = esc((grpNames && grpNames[gr.g]) || gr.g);
        return '<details class="filb" data-ep="' + esc(gr.g) + '"><summary><h3 class="temas-b" data-ep="' + esc(gr.g) + '">' + (numB ? esc("المحور") + ' ' + numB + ' · ' : '') + nom + ' <span class="filb-n">(' + nTemas + ')</span></h3></summary>' + cuerpo + '</details>';
      }
      return (gr.g ? '<h3 class="temas-b" data-' + grpAttr + '="' + esc(gr.g) + '">' + esc((grpNames && grpNames[gr.g]) || gr.g) + '</h3>' : '') + cuerpo;
    }).join("");
  }
  ["fil", "hf", "ipc", "mat", "bio"].forEach(function(s){   // (01-11) mat y bio: Refuerzos
    var el = document.getElementById(s); if (!el) return;
    if (singleSubject() === s || s === "mat" || s === "bio") el.querySelectorAll(":scope > .toolrow").forEach(function(o){ o.remove(); });   // sin la fila de botones curados: la lista de temas la sustituye
    var tmp = document.createElement("div");
    tmp.innerHTML = temasHtml(s);
    var first = el.querySelector(":scope > .sec-head");   // «Explora la materia» (la web en números)
    [].slice.call(tmp.children).forEach(function(n){ if (first) el.insertBefore(n, first); else el.appendChild(n); });
    if (s === "hf" && view("prepara_PAU")){
      tmp.innerHTML = '<div class="itin-hub">' + pauHtml() + '</div>';
      var hub = el.querySelector(".hubmap");
      if (tmp.firstElementChild){ if (hub && hub.parentNode === el) el.insertBefore(tmp.firstElementChild, hub.nextSibling); else el.appendChild(tmp.firstElementChild); }
    }
  });

  /* ---------- migas de contexto ---------- */
  var LANDING = { inicio: 1, fil: 1, hf: 1, ipc: 1, mat: 1, bio: 1 };
  function homeId(){ return view("inicio") ? "inicio" : singleSubject(); }
  function crumbs(id){
    var v = document.getElementById(id); if (!v || !v.classList.contains("view")) return;
    var old = v.querySelector(":scope > .crumbs"); if (old) old.remove();
    if (LANDING[id]) return;
    // (13-10) conmutadores: si la vista es un modo de un grupo, la miga usa la ENTRADA del grupo
    // como sección y añade el modo (p. ej. «Practicar › Cuestionarios › Retos»).
    var entry = (typeof commuteEntry === "function") ? commuteEntry(id) : id;
    var mode = (typeof commuteLabel === "function" && entry !== id) ? commuteLabel(id) : "";
    var tabId = entry;   /* la vista «teoria» se abre desde el botón «Teoría» de su materia (#hf o #fil) */
    if (entry === "teoria"){ var TT = G("THEORY"), kk = G("theoryKey"), ss = TT && kk != null && TT[kk] && TT[kk].subject;
      tabId = (ss && document.querySelector('#tabs button[data-view="' + ss + '"]')) ? ss : (["hf", "fil"].filter(function(x){ return document.querySelector('#tabs button[data-view="' + x + '"]'); })[0] || entry); }
    var btn_ = document.querySelector('#tabs button[data-view="' + tabId + '"]'), h1 = v.querySelector("h1.title, h1");
    /* (05-12) materias solo locales sin botón propio (Psicología, 4.º ESO): su botón «teoria» del menú «Webs» de la maestra,
       el que empieza como su nombre en THEORY_SUBJECTS; antes la miga decía «Historia de la Filosofía» */
    if (entry === "teoria" && ss && !document.querySelector('#tabs button[data-view="' + ss + '"]') && typeof THEORY_SUBJECTS !== "undefined" && THEORY_SUBJECTS[ss]){
      var pal = THEORY_SUBJECTS[ss].split(" ")[0] + " " + (THEORY_SUBJECTS[ss].split(" ")[1] || "");
      var alt = Array.prototype.filter.call(document.querySelectorAll('#tabs button[data-view="teoria"]'), function(b){ return strip(b.textContent).indexOf(pal.trim()) === 0; })[0];
      if (alt) btn_ = alt;
    }
    var secLabel = btn_ ? strip(btn_.textContent) : h1 ? strip(h1.textContent) : entry;
    var grp = btn_ && btn_.closest(".navsec"), gl = grp && grp.querySelector(".navgroup") ? strip(grp.querySelector(".navgroup").textContent) : "";
    var item = mode ? "" : crumbItem(id);
    /* (12-10) sin «Inicio» (ya no existe): «Grupo › Sección › [modo o elemento abierto]» */
    var parts = [];
    if (gl) parts.push(esc(gl));
    parts.push(esc(secLabel));
    if (mode) parts.push(esc(mode));
    else if (item) parts.push(esc(item));
    var html = parts.map(function(p, i){ return '<span' + (i === parts.length - 1 ? ' aria-current="page"' : '') + '>' + p + '</span>'; }).join('<span class="crumb-sep" aria-hidden="true">›</span>');
    var nav = document.createElement("nav"); nav.className = "crumbs"; nav.setAttribute("aria-label", t("ariaCrumbs")); nav.innerHTML = html;
    v.insertBefore(nav, v.firstChild);
  }
  /* (12-10) título del elemento abierto: el tema actual en Teoría; el resto de vistas no añaden crumb */
  function crumbItem(id){
    if (id === "teoria"){
      var m = /^#teoria\/([\w-]+)/.exec(location.hash || "");   /* enlace profundo: el tema exacto, no el primero */
      var k = m ? m[1] : G("theoryKey");
      var T = G("THEORY");
      if (k != null && T && T[k]) return T[k].title;
    }
    return null;
  }
  document.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest("[data-crumb]"); if (!a) return;
    e.preventDefault(); if (fn("show")) show(a.dataset.crumb);
  });
  if (fn("show")){
    var origShow = window.show;
    window.show = function(id){ origShow.apply(this, arguments); try { crumbs(id); renderPau(id); } catch (e){}; if (id === "teoria") setTimeout(function(){ try { crumbs("teoria"); } catch (e){} }, 0); };
  }
  var active = document.querySelector(".view.active"); if (active) crumbs(active.id);

  /* arranque: las vistas ya cargaron su primer elemento antes de este envoltorio */
  try {
    if (view("teoria") && G("theoryKey") != null) renderTeoria(G("theoryKey"));
    if (G("deckKey") != null) renderDeck(G("deckKey"));
    if (G("quizKey") != null) renderQuiz(G("quizKey"));
  } catch (e){}

  window.Itinerario = { itinerario: itinerario, marcarOtraWeb: marcarOtraWeb, temaOf: temaOf, go: go, epocaFicha: epocaFicha, gloTema: gloTema, claseTema: function(u){ return CLASES_TEMA[u] || null; }, temasDe: temasDe, esAnexo: esAnexo, PUENTES: PUENTES };
})();
