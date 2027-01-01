"use strict";
/* ===== Buscador global «Buscar en el aula» =====
   Paleta de comandos que indexa (1) las SECCIONES del menú (cualquier data-view), (2) los TÍTULOS del
   contenido con clave (teoría, lecturas, materiales, infografías, cuestionarios, tarjetas, esquemas, PAU,
   biografias, clases) y, desde el 08-10, (3) el TEXTO COMPLETO: cada apartado de la teoría, cada término
   del diccionario con su definición, cada pregunta de los cuestionarios, cada tarjeta, cada cita y cada
   párrafo de las lecturas. Los resultados salen con el fragmento donde aparece lo buscado, agrupados
   por tipo, y abren el apartado exacto (teoría «#teoria/clave/n», diccionario filtrado por el término,
   y en lecturas, citas y tarjetas se desplaza al fragmento). La coincidencia es por raíz: «epicúreo»
   encuentra «epicureísmo»; «ideak» encuentra «ideia» (reglas simples de castellano y euskera, sin
   diccionario). (30-12) Busca en cualquier escritura: árabe, chino, griego… (ver «otras escrituras»). El índice se construye una vez, al abrir el buscador (unos 3 MB de texto: décimas de
   segundo). Navega reutilizando show() + los loaders globales; no cambia la estructura de navegación.
   Atajos: Ctrl/⌘+K o «/» para abrir, Esc para cerrar, ↑↓ mover, ↵ abrir. */
(function(){
  /* ---- normalización ----
     fold(): minúsculas y sin acentos, CONSERVANDO la longitud (carácter a carácter), para poder localizar
     la coincidencia en el texto original y recortar el fragmento. */
  var ACC = { "á":"a","à":"a","ä":"a","â":"a","ã":"a","é":"e","è":"e","ë":"e","ê":"e","í":"i","ì":"i","ï":"i","î":"i",
    "ó":"o","ò":"o","ö":"o","ô":"o","õ":"o","ú":"u","ù":"u","ü":"u","û":"u","ñ":"n","ç":"c","ý":"\x79" };
  function fold(s){ return (s == null ? "" : String(s)).toLowerCase().replace(/[áàäâãéèëêíìïîóòöôõúùüûñçý]/g, function(c){ return ACC[c] || c; }); }
  /* ---- otras escrituras (30-12) ----
     Hasta la v326 lo buscado se partía por [^a-z0-9]: en árabe y en chino no quedaba ninguna palabra y salía «Sin resultados».
     Lo escrito en letras latinas se sigue partiendo y comparando igual que antes; lo demás:
       · árabe: norm() quita el tashkil y el tatwil y unifica las formas de alef; «الحرية» encuentra también «حرية»,
         «للحرية» o «وحرية» (sin el artículo, solo a comienzo de palabra y si quedan 3 letras o más);
       · chino (y japonés): no hay espacios; se busca la consulta entera y, si no está en ninguna parte, por parejas de caracteres;
       · griego: sin acentos ni espíritus, y la sigma final como sigma; otras escrituras: la palabra tal cual.
     norm() puede acortar el texto (el tashkil desaparece): origen() da la posición de cada carácter en el original. */
  var QUITA = /[\u064B-\u065F\u0670\u0640]/g, ALEF = /[\u0622\u0623\u0625\u0671]/g, GRIEGO = /[\u0370-\u03FF\u1F00-\u1FFF]/g;
  function norm(s){
    return fold(s).replace(QUITA, "").replace(ALEF, "\u0627").replace(GRIEGO, function(c){ return c === "ς" ? "σ" : c.normalize("NFD").charAt(0); });
  }
  function origen(src){ var f = fold(src), m = []; for (var i = 0; i < f.length; i++) if (f.charAt(i).search(QUITA) < 0) m.push(i); m.push(f.length); return m; }
  var CJK = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー";
  /* una palabra: letras latinas y cifras (como siempre), una tira de caracteres chinos, o letras de otra escritura */
  var PALABRA = new RegExp("[a-z0-9]+|[" + CJK + "]+|(?![" + CJK + "]|\\p{Script=Latin}|\\p{Script=Common}|\\p{Script=Inherited})\\p{L}(?:(?![" + CJK + "]|\\p{Script=Latin})[\\p{L}\\p{M}\\p{Nd}])*|[\\u0660-\\u0669]+", "gu");
  var ES_CJK = new RegExp("^[" + CJK + "]", "u"), AR = "\u0620-\u064A\u0671-\u06D3";
  function esLat(t){ return /^[a-z0-9]/.test(t); }
  /* palabras de la consulta: [{ t: texto normalizado, lat, cjk, re: (árabe con artículo) la palabra sin él }] */
  function palabras(q){
    var conHamza = {};   /* «إلحاد» (ateísmo) no es «ال» + «حاد»: con hamza en la alef no hay artículo */
    (fold(q).replace(QUITA, "").match(/[\u0622\u0623\u0625][\u0620-\u064A]*/g) || []).forEach(function(w){ conHamza[norm(w)] = 1; });
    return (norm(q).match(PALABRA) || []).map(function(t){
      var o = { t: t, lat: esLat(t), cjk: ES_CJK.test(t), re: null };
      if (/^\u0627\u0644[\u0620-\u064A]{3,}$/.test(t) && !conHamza[t])
        o.re = new RegExp("(^|[^" + AR + "])((?:[وف]?(?:[بك]?ال|لل|[بكل])?)" + t.slice(2) + ")");
      return o;
    });
  }
  /* parejas de caracteres de una tira china, sin las que llevan una partícula («批判的思维» → 批判, 思维); si no queda ninguna, todas */
  var PARTICULA = /[的了是和与]/;
  function parejas(t){
    var r = []; for (var i = 0; i + 2 <= t.length; i++) r.push(t.substr(i, 2));
    var sin = r.filter(function(x){ return !PARTICULA.test(x); });
    return sin.length ? sin : r;
  }
  /* el trozo más largo de una tira china (2 caracteres o más, sin partículas en las puntas) que está en el texto */
  function trozo(t, f){
    for (var n = t.length; n >= 2; n--) for (var i = 0; i + n <= t.length; i++){
      var x = t.substr(i, n);
      if (f.indexOf(x) >= 0 && !PARTICULA.test(x.charAt(0)) && !PARTICULA.test(x.charAt(n - 1))) return x;
    }
    return "";
  }
  /* dónde está una palabra que no es latina en un texto normalizado: { pos, len } o null */
  function situa(f, o){
    var p = f.indexOf(o.t), n = o.t.length, m;
    if (p < 0 && o.re && (m = o.re.exec(f))){ p = m.index + m[1].length; n = m[2].length; }
    if (p < 0 && o.cjk){ var tr = trozo(o.t, f); if (tr){ p = f.indexOf(tr); n = tr.length; } }
    if (p < 0) return null;
    if (/^[\u0620-\u064A]/.test(o.t)){   /* árabe: la palabra entera, para no partir letras que van unidas */
      var L = new RegExp("[" + AR + "]");
      while (p > 0 && L.test(f.charAt(p - 1))){ p--; n++; }
      while (p + n < f.length && L.test(f.charAt(p + n))) n++;
    }
    return { pos: p, len: n };
  }
  /* la consulta entera como frase (dos palabras o más), aunque cambien los signos entre ellas: «l'art» y «l’art» */
  function frase(f, toks){
    if (toks.length < 2) return null;
    var cuerpo = toks.map(function(o){ return o.t; }).join("[^\\p{L}\\p{N}]+");
    var m = new RegExp("(^|[^\\p{L}\\p{N}])(" + cuerpo + ")", "u").exec(f) || new RegExp("()(" + cuerpo + ")", "u").exec(f);
    return m ? { pos: m.index + m[1].length, len: m[2].length } : null;
  }
  /* dónde se resalta una palabra latina: donde aparezca; las de 2 o 3 letras de una consulta de varias palabras, solo a comienzo
     de palabra («art», en «l'art de la parole», no resalta «p[art]ager») */
  function sitioLatina(f, t, toks){
    if (toks.length < 2 || t.length > 3) return f.indexOf(t);
    var m = new RegExp("(^|[^\\p{L}\\p{N}])" + t, "u").exec(f);
    return m ? m.index + m[1].length : -1;
  }
  function suelta(o){ return o.t.length === 1 && !o.cjk && !/[0-9]/.test(o.t); }   /* una letra sola no se resalta */
  var _tmp = null;
  function textOf(n){   /* texto de un elemento: entidades decodificadas y un espacio entre bloques contiguos */
    if (!_tmp) _tmp = document.createElement("div");
    _tmp.innerHTML = (n.innerHTML || "").replace(/<(br|\/p|\/li|\/td|\/th|\/tr|\/h[1-6]|\/div|\/dd|\/dt|\/blockquote|\/figcaption)[^>]*>/gi, " $&");
    return (_tmp.textContent || "").replace(/\s+/g, " ").trim();
  }
  function strip(s){ return String(s || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/\*\*?/g, "").replace(/\s+/g, " ").trim(); }
  /* raíz: quita terminaciones frecuentes del castellano y del euskera; solo en palabras de 5+ letras y
     dejando al menos 4. «epicureismo» y «epicureos» → «epicure»; «ideiak», «ideiaren» → «ideia». */
  var SUF = ["mente", "ciones", "cion", "siones", "sion", "ismos", "ismo", "istas", "ista", "idades", "idad", "ables", "able", "ibles", "ible",
    "mientos", "miento", "adores", "ador", "ismoa", "ismoak", "tasuna", "tasunak", "tasun", "keta", "ketak", "ekin", "arekin", "etara", "etako", "etan",
    "aren", "arentzat", "ari", "ak", "ek", "ko", "ra", "tik", "an", "es", "os", "as", "o", "a", "e", "s"];
  function stem(w){
    if (w.length < 5) return w;
    for (var i = 0; i < SUF.length; i++){
      var sf = SUF[i];
      if (w.length - sf.length >= 4 && w.slice(-sf.length) === sf) return w.slice(0, -sf.length);
    }
    return w;
  }
  function stems(text){ return " " + fold(text).split(/[^a-z0-9]+/).filter(Boolean).map(stem).join(" ") + " "; }

  var SUBJ = { fil: "الفلسفة 1", hf: "تاريخ الفلسفة", ipc: "التفكير النقدي" };
  function subjName(s){ return SUBJ[s] || ""; }
  var BLOCK = { A: "المحور A", B: "المحور B", C: "المحور C" };
  var LOADER = window.VIEW_LOADERS || {
    teoria: "loadTheory", lecturas: "loadLectura", materiales: "loadMaterial",
    infografias: "loadInfografia", cuestionarios: "loadQuiz", tarjetas: "loadDeck",
    esquemas: "loadEsq", prepara_PAU: "loadPau", mapas: "loadMap"
  };
  /* orden de los grupos en los resultados */
  var ORDER = ["القسم", "الدروس", "الفقرة", "القاموس", "قراءة", "مقطع", "اقتباس", "سؤال", "بطاقة", "خطاطة", "المورد", "قصة", "إنفوغرافيك", "اختبار", "بطاقات", "PAU", "سِيرة", "Clase"];

  var index = null;
  /* entrada: { type, label, meta, go, arg, text (fragmento original donde buscar), hay (norm de label+meta+clave),
                body (norm del texto), st (raíces del texto), find (texto que localizar en la vista al abrir) } */
  function add(out, e){
    var full = (e.label || "") + " " + (e.meta || "") + " " + (e.arg || "");
    e.hay = norm(full); e.body = norm(e.text || ""); e.st = stems(full + " " + (e.text || ""));
    out.push(e);
  }
  function build(){
    if (index) return index;
    var out = [];
    /* (1) Secciones del menú */
    var seen = {}, tabs = document.getElementById("tabs");
    if (tabs) tabs.querySelectorAll("button[data-view]").forEach(function(b){
      var id = b.dataset.view, label = strip(b.textContent);
      if (!id || seen[id]) return; seen[id] = 1;
      add(out, { type: "القسم", label: label, meta: "الانتقال إلى القسم", go: id, arg: null, text: "" });
    });
    /* (2) títulos con clave */
    function addAll(obj, go, labelFn, metaFn, type, textFn){
      if (typeof obj === "undefined" || !obj) return;
      Object.keys(obj).forEach(function(k){
        var it = obj[k]; if (!it) return;
        var label = strip(labelFn(it)); if (!label) return;
        add(out, { type: type, label: label, meta: strip(metaFn(it)), go: go, arg: k, text: textFn ? strip(textFn(it)) : "" });
      });
    }
    var T = typeof THEORY !== "undefined" ? THEORY : null;
    /* (31-12-2026) el tema que en los datos son varias entradas (theoryClaves, store.js) sale una vez, con su título; los de sus partes también se encuentran */
    var TU = T && {};
    if (T) Object.keys(T).forEach(function(k){ var ks = theoryClaves(k); if (ks[0] === k) TU[k] = ks.length > 1 ? { title: theoryTitulo(k), tema: T[k].tema, partes: ks.map(function(x){ return T[x].title; }).join(" · ") } : T[k]; });
    addAll(TU, "teoria", function(i){ return i.title; }, function(i){ return temaVisible(i.tema); }, "الدروس", function(i){ return i.partes || ""; });
    var LE = typeof LECTURAS !== "undefined" ? LECTURAS : null;
    addAll(LE, "lecturas", function(i){ return i.title; }, function(i){ return temaVisible(i.tema); }, "قراءة");
    var matsSinCuentos = null, cuentos = null;
    if (typeof MATERIALS !== "undefined" && MATERIALS){ matsSinCuentos = {}; cuentos = {}; Object.keys(MATERIALS).forEach(function(k){ (/^ipc-lec-/.test(k) && !/soluciones/.test(k) ? cuentos : matsSinCuentos)[k] = MATERIALS[k]; }); }
    addAll(matsSinCuentos, "materiales", function(i){ return i.title; }, function(i){ return temaVisible(i.tema); }, "المورد", function(i){ return i.html || i.desc || ""; });
    addAll(cuentos, "cuentos", function(i){ return i.title; }, function(i){ return "قصص للتفكير"; }, "قصة");
    addAll(typeof INFOGRAFIAS !== "undefined" ? INFOGRAFIAS : null, "infografias", function(i){ return i.label || i.title; }, function(i){ return subjName(i.subject) + (i.block && BLOCK[i.block] ? " · " + BLOCK[i.block] : ""); }, "إنفوغرافيك");
    var Q = typeof QUIZZES !== "undefined" ? QUIZZES : null;
    addAll(Q, "cuestionarios", function(i){ return i.name; }, function(i){ return subjName(i.subject); }, "اختبار");
    var D = typeof DECKS !== "undefined" ? DECKS : null;
    addAll(D, "tarjetas", function(i){ return i.name; }, function(i){ return subjName(i.subject); }, "بطاقات");
    var ES = typeof ESQUEMAS !== "undefined" ? ESQUEMAS : null;
    addAll(ES, "esquemas", function(i){ return i.title; }, function(i){ return temaVisible(i.tema) || subjName(i.subject); }, "خطاطة", function(i){
      var v = i.v3 || i.v2; if (!v) return ""; var parts = [v.pregunta || "", v.raiz || "", v.idea || ""];
      (function walk(n){ parts.push((n.rel || "") + " " + (n.t || "") + " " + (n.d || "") + " " + (n.a || "")); (n.c || []).forEach(walk); })({ c: v.ramas || [] });
      return parts.join(" · "); });
    addAll(typeof PAU !== "undefined" ? PAU : null, "prepara_PAU", function(i){ return i.title; }, function(i){ return i.kick || "PAU"; }, "PAU");
    addAll(typeof BIOGRAFIAS !== "undefined" ? BIOGRAFIAS : null, "biografias", function(i){ return i.name; }, function(i){ return i.dates + (i.role ? " · " + i.role : ""); }, "سِيرة", function(i){ return [String(i.idea || "").replace(/\*/g, ""), i.bio, i.anecdota].filter(Boolean).join(" · "); });
    /* (11-10) fichas de época (epocas_fichas.js): se abren en Biografías («epoca-<clave>») */
    if (typeof EPOCAS_FICHAS !== "undefined" && EPOCAS_FICHAS && typeof bioNombreFicha === "function" && document.getElementById("biografias")){
      var EFI = {}; Object.keys(EPOCAS_FICHAS).forEach(function(k){ EFI["epoca-" + k] = EPOCAS_FICHAS[k]; });
      addAll(EFI, "biografias", function(i){ var k = Object.keys(EPOCAS_FICHAS).find(function(x){ return EPOCAS_FICHAS[x] === i; }); return bioNombreFicha(k); }, function(i){ return i.anos || ""; }, "العصر",
        function(i){ return [i.abre, i.social, i.politico, i.ciencia, i.arte, i.pensamiento, i.rupturas].filter(Boolean).join(" · "); });
    }
    addAll(typeof CLASES_IDX !== "undefined" ? CLASES_IDX : null, "clases", function(i){ return i.label; }, function(i){ return i.meta; }, "Clase");

    /* (3) texto completo */
    /* teoría: un apartado por cada <h2> de primer nivel, con el mismo número que el «§» (theoryMarcaSecs) */
    if (T) Object.keys(T).forEach(function(k){
      var t = T[k]; if (!t || !t.html) return;
      var d = document.createElement("div"); d.innerHTML = t.html;
      var sec = 0, title = "", buf = [], varias = theoryClaves(k).length > 1, tit = varias ? theoryTitulo(k) : t.title, antes = varias ? theoryAntes(k) : 0;
      function flush(){
        var text = strip(buf.join(" ")); buf = [];
        if (!text) return;
        add(out, { type: "الفقرة", label: (title || tit), meta: tit + " · " + temaVisible(t.tema), go: "teoria", arg: sec ? k + "/" + ((t.slug || [])[sec - 1] || sec) : k, text: text });
      }
      [].forEach.call(d.children, function(n){
        if (n.tagName === "H2"){ flush(); sec++; title = strip(antes ? theoryRenumera(n.textContent, antes) : n.textContent); }
        else buf.push(textOf(n));
      });
      flush();
    });
    /* diccionario: término + definición (+ raíz) */
    if (typeof DICCIONARIO !== "undefined" && DICCIONARIO) DICCIONARIO.forEach(function(g){
      add(out, { type: "القاموس", label: g.t, meta: (g.area || "") + (g.tema ? " · " + temaVisible(g.tema) : ""), go: "diccionario", arg: null, glo: g, text: strip((g.def || "") + (g.et ? " · " + g.et : "")) });
    });
    /* lecturas: por párrafo (o bloque), agrupando los muy cortos */
    if (LE) Object.keys(LE).forEach(function(k){
      var t = LE[k]; if (!t || !t.html) return;
      var d = document.createElement("div"); d.innerHTML = t.html;
      var cur = "", h = "";
      function flush(){ var text = strip(cur); cur = ""; if (text.length > 40) add(out, { type: "مقطع", label: h || t.title, meta: t.title, go: "lecturas", arg: k, text: text, find: text.slice(0, 60) }); }
      [].forEach.call(d.querySelectorAll("h2, h3, p, li, blockquote"), function(n){
        if (n.tagName === "H2" || n.tagName === "H3"){ flush(); h = strip(n.textContent); return; }
        if (n.closest("blockquote") && n.tagName !== "BLOCKQUOTE") return;
        cur += " " + textOf(n);
        if (cur.length > 500) flush();
      });
      flush();
    });
    /* cuestionarios: cada pregunta con sus opciones */
    if (Q) Object.keys(Q).forEach(function(k){
      var q = Q[k]; if (!q || !q.items) return;
      q.items.forEach(function(it){ if (it && it.q) add(out, { type: "سؤال", label: strip(it.q), meta: q.name, go: "cuestionarios", arg: k, text: strip((it.o || []).join(" · ")) }); });
    });
    /* tarjetas: anverso y reverso */
    if (D) Object.keys(D).forEach(function(k){
      var dk = D[k]; if (!dk || !dk.cards) return;
      dk.cards.forEach(function(c){ if (c && c[1]) add(out, { type: "بطاقة", label: strip(c[1]), meta: dk.name, go: "tarjetas", arg: k, text: strip(c[2] || ""), find: strip(c[1]).slice(0, 60) }); });
    });
    /* citas */
    if (typeof CITAS !== "undefined" && CITAS && document.getElementById("adagios")) CITAS.forEach(function(c){
      if (c && c.c) add(out, { type: "اقتباس", label: strip(c.c), meta: c.a || "", go: "adagios", arg: "frases", text: strip(c.o || ""), find: strip(c.c).slice(0, 60) });
    });
    /* polémicas (11-10) */
    if (typeof POLEMICAS !== "undefined" && POLEMICAS && document.getElementById("polemicas")) POLEMICAS.forEach(function(p){
      add(out, { type: "سجال", label: p.a + " / " + p.b, meta: p.fechas, go: "polemicas", arg: p.id, text: strip(p.pregunta + " " + p.contexto + " " + p.tesis_a + " " + p.tesis_b) });
    });
    /* adagios (09-10) */
    if (typeof ADAGIOS !== "undefined" && ADAGIOS && document.getElementById("adagios")) ADAGIOS.forEach(function(a){
      if (a && a.es) add(out, { type: "مأثورة", label: a.es, meta: "", go: "adagios", arg: a.id, text: strip(a.la + " " + (a.sen || "") + " " + (a.o || "")), find: a.es.slice(0, 60) });   // el latín, solo tras λ: se busca pero no se muestra
    });
    index = out;
    return out;
  }

  /* ---- búsqueda ---- */
  function matchTok(e, o){
    var t = o.t;
    if (e.hay.indexOf(t) >= 0 || e.body.indexOf(t) >= 0) return true;
    if (!o.lat) return !!o.re && (o.re.test(e.hay) || o.re.test(e.body));
    var s = stem(t); if (s.length < 3) return false;
    return e.st.indexOf(" " + s) >= 0;   /* raíz de la palabra buscada = inicio de alguna raíz del texto */
  }
  /* ¿la entrada es justo lo buscado? Vale con su nombre entero, sin el paréntesis («Eudaimonía (felicidad)»), con lo que va
     dentro de él o con una de sus partes («Fenómeno / noúmeno»), en singular o en plural */
  /* «Dialéctica (Platón)»: el nombre de un pensador entre paréntesis no convierte esa entrada en «lo buscado» cuando se busca al pensador */
  function esAutor(x){ return typeof BIOGRAFIAS !== "undefined" && Object.keys(BIOGRAFIAS).some(function(k){ return (" " + norm(BIOGRAFIAS[k].name) + " ").indexOf(" " + x + " ") >= 0; }); }
  function esTermino(label, nq){
    var n = norm(label).trim(), partes = [n, n.replace(/\s*[(（][^()（）]*[)）]/g, "")];
    (n.match(/[(（][^()（）]*[)）]/g) || []).forEach(function(x){ x = x.slice(1, -1).trim(); if (!esAutor(x) && !/^(problema|clasica|moderna|arazoa|klasikoa|modernoa)$/.test(x)) partes.push(x); });   // esos paréntesis solo matizan
    if (n.indexOf("/") >= 0) partes = partes.concat(partes[1].split("/"));
    return partes.some(function(x){ x = x.replace(/\*/g, "").trim(); return !!x && (x === nq || x + "s" === nq || x + "es" === nq || nq + "s" === x || nq + "es" === x ||
      x === nq + "a" || nq === x + "k" || x.replace(/^ال/, "") === nq.replace(/^ال/, "")); });   // euskera sin artículo o en plural («bertute», «bertuteak»), árabe sin «ال»
  }
  /* chino, cuando la consulta entera no está en ninguna parte: cuántas parejas de caracteres faltan (-1: menos de la mitad) */
  function faltan(e, t){
    var ps = parejas(t), n = ps.length, no = 0;
    ps.forEach(function(par){ if (e.hay.indexOf(par) < 0 && e.body.indexOf(par) < 0) no++; });
    return n > 0 && no * 2 <= n ? no : -1;
  }
  function search(q){
    var nq = norm(q).trim();
    if (!nq) return [];
    var toks = palabras(q);
    if (!toks.length) return [];
    function pasada(toks, porParejas){
      var res = [];
      build().forEach(function(e){
        var score = 0;
        for (var i = 0; i < toks.length; i++) if (!matchTok(e, toks[i])){
          var no = porParejas && toks[i].cjk ? faltan(e, toks[i].t) : -1;
          if (no < 0) return;
          score += 10 * no;
        }
        var nl = norm(e.label);
        if (nl === nq) score -= 200;
        else if (nl.indexOf(nq) === 0) score -= 120;
        else if (nl.indexOf(nq) >= 0) score -= 60;
        else if (e.hay.indexOf(nq) >= 0) score -= 30;
        else if (e.body.indexOf(nq) >= 0) score -= 20;   /* la frase entera, en el texto */
        if (e.type === "القسم") score -= 5;
        if (e.type === "القاموس") score -= 10;
        score += Math.min(10, Math.floor((e.text || "").length / 400));   /* a igualdad, el fragmento corto */
        res.push({ e: e, score: score });
      });
      return res;
    }
    var res = pasada(toks, false), lat = toks.filter(function(o){ return o.lat; });
    if (!res.length && toks.some(function(o){ return o.cjk && o.t.length > 2; })) res = pasada(toks, true);
    if (!res.length && lat.length && lat.length < toks.length){ toks = lat; res = pasada(lat, false); }   /* «logos (λόγος)»: si no están las dos, vale la latina, como antes */
    res.sort(function(a, b){ return a.score - b.score || a.e.label.localeCompare(b.e.label); });
    /* agrupado por tipo, en el orden de ORDER, con tope por grupo y total */
    var groups = {}, total = 0;
    res.forEach(function(r){ var t = r.e.type; if (!groups[t]) groups[t] = []; if (groups[t].length < 12 && total < 80){ groups[t].push(r.e); total++; } });
    var items = [];
    ORDER.filter(function(t, i, a){ return a.lastIndexOf(t) === i; }).concat(Object.keys(groups).filter(function(t){ return ORDER.indexOf(t) < 0; })).forEach(function(t){
      if (groups[t]) groups[t].forEach(function(e){ items.push(e); });
    });
    /* (31-12-2026) si lo buscado es un término del Diccionario, su definición sale la primera (antes, hacia el puesto 13) */
    var exactas = build().filter(function(e){ return e.type === "القاموس" && esTermino(e.label, nq); });   // en todo el Diccionario: en plural («culturas») la entrada puede no estar entre los resultados
    if (exactas.length) items = exactas.concat(items.filter(function(e){ return exactas.indexOf(e) < 0; }));
    return { items: items, total: Math.max(res.length, items.length), toks: toks };
  }

  /* qué palabras se prueban para resaltar cuando la frase entera no está: si la consulta trae alguna de 4 letras o más (o de
     otra escritura), solo esas, en el orden en que se escribieron; las cortas («de», «la», «art») no se resaltan solas.
     Con «l'art de la parole» se resalta «parole», no «de». Una consulta hecha solo de palabras cortas se queda como está. */
  function conPeso(toks){
    var largas = toks.filter(function(o){ return !o.lat || o.t.length >= 4; });
    return largas.length ? largas : toks;
  }
  /* fragmento con lo buscado resaltado: la frase entera si está; si no, la primera palabra con peso que aparezca. Se busca en el
     texto normalizado y se recorta el original (si norm() lo ha acortado, con las posiciones de origen()) */
  function snippet(e, toks){
    var src = e.text || "", f = e.body, h = frase(f, toks), cjk = false, cand = conPeso(toks);
    for (var i = 0; i < cand.length && !h; i++){
      var o = cand[i]; if (suelta(o)) continue;
      if (!o.lat){ h = situa(f, o); continue; }
      var p = sitioLatina(f, o.t, toks); if (p >= 0) h = { pos: p, len: o.t.length };
      else { var s = stem(o.t); if (s.length >= 3){ var re = new RegExp("(^|[^a-z0-9])(" + s + "[a-z0-9]*)"); var m = re.exec(f); if (m) h = { pos: m.index + m[1].length, len: m[2].length }; } }
    }
    if (!h) return { pre: src.slice(0, 160), hit: "", post: src.length > 160 ? "…" : "" };
    cjk = ES_CJK.test(f.charAt(h.pos));   /* un carácter chino ocupa el doble: menos texto delante, para que lo resaltado se vea */
    var r = enOriginal(src, f, h), pos = r.pos, fin = r.fin;
    var a = Math.max(0, pos - (cjk ? 20 : 70)), b = Math.min(src.length, fin + (cjk ? 60 : 110));
    if (a > 0 && !cjk){ var sp = src.lastIndexOf(" ", a + 15); if (sp > a - 60 && sp > 0 && sp < pos) a = sp + 1; }
    return { pre: (a > 0 ? "…" : "") + src.slice(a, pos), hit: src.slice(pos, fin), post: src.slice(fin, b) + (b < src.length ? "…" : "") };
  }
  function enOriginal(src, f, h){
    if (f.length === src.length) return { pos: h.pos, fin: h.pos + h.len };
    var m = origen(src); return { pos: m[h.pos], fin: m[h.pos + h.len] };   /* el final, donde empieza lo siguiente: el tashkil de la última letra va dentro */
  }
  function markLabel(label, toks){
    var f = norm(label), h = frase(f, toks), cand = conPeso(toks);
    for (var i = 0; i < cand.length && !h; i++){
      var o = cand[i]; if (suelta(o)) continue;
      if (!o.lat){ h = situa(f, o); continue; }
      var p = sitioLatina(f, o.t, toks); if (p >= 0) h = { pos: p, len: o.t.length };
    }
    if (!h) return { pre: label, hit: "", post: "" };
    var r = enOriginal(String(label), f, h);
    return { pre: label.slice(0, r.pos), hit: label.slice(r.pos, r.fin), post: label.slice(r.fin) };
  }

  /* ---- interfaz ---- */
  var ov, input, list, count, current = [], sel = -1, lastToks = [];

  function css(){
    var s = document.createElement("style");
    s.textContent =
      ".searchbtn{margin-right:.15rem}" +
      ".search-ov{position:fixed;inset:0;z-index:1000;display:flex;justify-content:center;align-items:flex-start;" +
        "padding:8vh 16px 16px;background:rgba(20,21,25,.42);backdrop-filter:blur(2px)}" +
      ".search-ov[hidden]{display:none}" +
      ".search-box{width:min(720px,100%);background:var(--surface,#fff);color:var(--ink,#222);" +
        "border:1px solid var(--line,#ccc);border-radius:var(--radius,14px);box-shadow:var(--shadow,0 12px 40px rgba(0,0,0,.3));overflow:hidden;display:flex;flex-direction:column;max-height:84vh}" +
      ".search-box input{width:100%;box-sizing:border-box;border:0;border-bottom:1px solid var(--line,#ccc);" +
        "background:transparent;color:inherit;font:500 1.05rem/1.3 var(--sans,system-ui);padding:.95rem 1.1rem;outline:none}" +
      ".search-count{padding:.35rem 1rem 0;color:var(--muted,#666);font-size:.78rem}" +
      ".search-res{list-style:none;margin:0;padding:.3rem;overflow-y:auto;overflow-x:hidden;flex:1;min-height:0}" +
      ".search-res li.s-group{padding:.6rem .7rem .15rem;color:var(--muted,#666);font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;font-weight:600;cursor:default}" +
      ".search-res li.s-it{display:grid;grid-template-columns:1fr auto;gap:.1rem .6rem;padding:.5rem .7rem;border-radius:10px;cursor:pointer}" +
      ".search-res li .s-label{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".search-res li .s-meta{grid-column:1/-1;color:var(--muted,#666);font-size:.8rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".search-res li .s-snip{grid-column:1/-1;font-size:.86rem;line-height:1.35;color:var(--ink,#222);opacity:.85;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
      ".search-res li mark{background:color-mix(in srgb,var(--accent,#357) 22%,transparent);color:inherit;border-radius:3px;padding:0 1px}" +
      ".search-res li .s-type{color:var(--muted,#666);font-size:.72rem;letter-spacing:.04em;text-transform:uppercase;" +
        "border:1px solid var(--line,#ccc);border-radius:999px;padding:.05rem .5rem;flex:none;align-self:start}" +
      ".search-res li.sel,.search-res li.s-it:hover{background:var(--surface-2,#eee)}" +
      ".search-res li.sel .s-type{border-color:var(--accent,#357)}" +
      ".search-empty{padding:.9rem 1rem;color:var(--muted,#666)}" +
      ".search-hint{padding:.5rem .9rem;border-top:1px solid var(--line,#ccc);color:var(--muted,#666);font-size:.78rem}" +
      ".search-flash{animation:searchflash 2.4s ease-out}@keyframes searchflash{0%,40%{background:color-mix(in srgb,var(--accent,#357) 22%,transparent)}100%{background:transparent}}" +
      "@media (max-width:520px){.search-ov{padding:3vh 8px 8px}.search-box{max-height:92vh}.search-res li .s-label{white-space:normal}.search-hint{display:none}}";
    document.head.appendChild(s);
  }

  /* (02-11, P-040) en las webs del alumnado el texto de los temas y de las biografías llega bajo demanda: al abrir el
     buscador se piden y, cuando llegan, el índice se rehace con ellos */
  var tmTextos = null;   // llegan varios temas seguidos: el índice se rehace una vez
  document.addEventListener("textos-llegan", function(){ index = null; clearTimeout(tmTextos); tmTextos = setTimeout(function(){ if (ov && !ov.hidden && input && input.value) render(search(input.value)); }, 250); });
  function pedirTextos(){ if (window.cargarTextos) Object.keys(window.DIFERIDOS || {}).forEach(function(n){ window.cargarTextos(n); }); }
  function ensure(){
    pedirTextos();
    if (ov) return;
    css();
    ov = document.createElement("div");
    ov.className = "search-ov"; ov.id = "searchoverlay"; ov.hidden = true;
    ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "البحث في القسم");
    ov.innerHTML =
      '<div class="search-box">' +
        '<input id="searchinput" type="search" autocomplete="off" spellcheck="false" ' +
          'placeholder="ابحثوا في كل الموقع: الدروس، القاموس، القراءات، الأسئلة، الاقتباسات…" aria-label="البحث في القسم">' +
        '<div class="search-count" id="searchcount"></div>' +
        '<ul id="searchresults" class="search-res" role="listbox" aria-label="النتائج"></ul>' +
        '<div class="search-hint">↑↓ تنقّل · ↵ فتح · esc إغلاق</div>' +
      '</div>';
    document.body.appendChild(ov);
    input = ov.querySelector("#searchinput");
    list = ov.querySelector("#searchresults");
    count = ov.querySelector("#searchcount");
    ov.addEventListener("mousedown", function(e){ if (e.target === ov) close(); });
    var tm = null;
    input.addEventListener("input", function(){ clearTimeout(tm); tm = setTimeout(function(){ render(search(input.value)); }, 90); });
    input.addEventListener("keydown", onKey);
    list.addEventListener("click", function(e){
      var li = e.target.closest("li[data-i]"); if (li) activate(+li.dataset.i);
    });
  }

  function setMarked(el, parts){   /* textContent por trozos: sin inyectar HTML de los datos */
    el.textContent = "";
    el.appendChild(document.createTextNode(parts.pre));
    if (parts.hit){ var m = document.createElement("mark"); m.textContent = parts.hit; el.appendChild(m); }
    el.appendChild(document.createTextNode(parts.post));
  }
  function render(r){
    var items = r && r.items ? r.items : [];
    current = items; sel = items.length ? 0 : -1; lastToks = r && r.toks ? r.toks : [];
    if (!input.value.trim()){ list.innerHTML = ""; count.textContent = ""; return; }
    if (!items.length){ list.innerHTML = '<li class="search-empty">لا توجد نتائج</li>'; count.textContent = ""; return; }
    count.textContent = r.total + " " + (r.total === 1 ? "نتيجة" : "نتائج") + (r.total > items.length ? " · " + "تُعرض الأولى فقط:" : "");
    var html = "", lastType = null;
    items.forEach(function(e, i){
      if (e.type !== lastType){ html += '<li class="s-group"></li>'; lastType = e.type; }
      html += '<li role="option" class="s-it' + (i === sel ? " sel" : "") + '" data-i="' + i + '"><span class="s-label"></span><span class="s-type"></span><span class="s-meta"></span><span class="s-snip"></span></li>';
    });
    list.innerHTML = html;
    var lis = list.querySelectorAll("li"), gi = 0, type = null;
    [].forEach.call(lis, function(li){
      if (li.classList.contains("s-group")){ type = items[+li.nextElementSibling.dataset.i].type; li.textContent = type; return; }
      var e = items[+li.dataset.i];
      setMarked(li.querySelector(".s-label"), markLabel(e.label, lastToks));
      li.querySelector(".s-type").textContent = e.type;
      li.querySelector(".s-meta").textContent = e.meta || "";
      var sn = li.querySelector(".s-snip");
      if (e.text){ setMarked(sn, snippet(e, lastToks)); } else sn.remove();
    });
    list.scrollTop = 0;
  }

  function move(d){
    if (!current.length) return;
    sel = (sel + d + current.length) % current.length;
    [].forEach.call(list.querySelectorAll("li.s-it"), function(li){ li.classList.toggle("sel", +li.dataset.i === sel); });
    var el = list.querySelector('li[data-i="' + sel + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }

  /* tras abrir la vista: localiza el fragmento en la pantalla y lo señala */
  function scrollToText(viewId, find){
    [].forEach.call(document.querySelectorAll(".search-flash"), function(x){ x.classList.remove("search-flash"); });   /* el resalte anterior */
    var view = document.getElementById(viewId); if (!view || !find) return;
    var want = norm(find).replace(/\s+/g, "");   /* sin espacios: textContent y textOf los reparten distinto */
    /* el elemento VISIBLE más pequeño que contiene el texto (los contenedores también lo contienen) */
    var cands = view.querySelectorAll("p, li, dd, dt, td, th, summary, h2, h3, h4, blockquote, article, .card, .flashcard, .cit, figure, div"), best = null, bestLen = Infinity;
    var hidden = null, hiddenLen = Infinity;
    for (var i = 0; i < cands.length; i++){
      var el = cands[i], txt = norm(el.textContent || "").replace(/\s+/g, "");
      if (txt.indexOf(want) < 0) continue;
      if (el.offsetParent === null){ if (txt.length < hiddenLen){ hidden = el; hiddenLen = txt.length; } continue; }   /* oculto (desplegable cerrado) */
      if (txt.length < bestLen){ best = el; bestLen = txt.length; }
    }
    if (!best && hidden){   /* está dentro de un <details> cerrado: se abre y se usa */
      var d = hidden.closest("details"), n = 0;
      while (d && n++ < 6){ d.open = true; d = d.parentElement && d.parentElement.closest("details"); }
      if (hidden.offsetParent !== null) best = hidden;
    }
    if (!best) return false;
    best.scrollIntoView({ block: "center" }); best.classList.remove("search-flash"); void best.offsetWidth; best.classList.add("search-flash");
    return true;
  }

  function activate(i){
    var e = current[i]; if (!e) return;
    var q = input ? input.value : "";   // lo buscado, antes de cerrar (T3)
    close();
    if (typeof show === "function") show(e.go);
    if (e.go === "diccionario" && e.glo){
      /* el diccionario se filtra por el término: materia y bloque del término, área «todas», búsqueda = término */
      try {
        if (typeof gloSubject !== "undefined"){ gloSubject = e.glo.subject || gloSubject; gloBloque = "all"; gloArea = "all"; gloQuery = e.glo.t; }
        if (typeof renderGloControls === "function") renderGloControls();
        if (typeof renderGloList === "function") renderGloList();
      } catch (err) {}
      setTimeout(function(){ scrollToText("diccionario", e.glo.t); }, 60);
      return;
    }
    var fn = LOADER[e.go];
    if (e.arg && fn && typeof window[fn] === "function") window[fn](e.arg);
    /* (13-11, 3b-0074 T3) un resultado de «Apartado» abría el apartado por el principio y había que buscar a mano la frase
       (en el tema 2, «animal político» está a media docena de pantallas). Ahora se va a lo buscado: la frase entera si
       está tal cual en el apartado; si no, su palabra más larga que esté. Se reintenta un rato por si el texto del tema
       aún está llegando (carga diferida). La dirección sigue siendo la del apartado (#teoria/<tema>%2F<n>): no hace falta
       llevar el bloque en ella y las direcciones de siempre no cambian */
    var find = e.find || (e.type === "الفقرة" ? loBuscado(e.text, q) : "");
    /* (14-11, 3b-0083) show() cambia location.hash y el «hashchange» llega DESPUÉS, como tarea aparte: routeFromHash
       vuelve a llamar a show(), que sube al principio (scrollTo(0,0)). Si el texto del tema ya estaba cargado, el primer
       intento saltaba a la frase al momento y ese hashchange lo deshacía: la frase quedaba resaltada pero fuera de la
       pantalla (1171 px en web_hf_eu, una de cada tres veces). Ahora el primer intento espera a que pase el hashchange y,
       tras el salto, se comprueba un momento después que la frase sigue en pantalla; si no, se vuelve a llevar a ella */
    if (find){
      /* el texto de alrededor puede seguir llegando y empujar la frase hacia abajo: se vigila un rato y se deja de
         vigilar en cuanto quien lee toca, pulsa una tecla o mueve la rueda, para no pelear con su desplazamiento.
         (28-12) El rato pasa de 1,5 s a 5,5 s: en un aparato lento, el texto de una web traducida llegaba después y la
         frase quedaba resaltada pero fuera de la pantalla (2975 px en web_fil_nl, dos veces en el corredor de GitHub) */
      var suelta = false, mano = function(){ suelta = true; };
      ["wheel", "touchstart", "keydown", "mousedown"].forEach(function(t){ window.addEventListener(t, mano, { once: true, passive: true }); });
      var intenta = function(n){
        if (scrollToText(e.go, find)){ [300, 800, 1500, 2500, 4000, 5500].forEach(function(ms){ setTimeout(sigueAhi, ms); }); return; }
        if (n < 15) setTimeout(function(){ intenta(n + 1); }, 200);
      };
      var sigueAhi = function(){
        if (suelta) return;
        var f = document.querySelector("#" + e.go + " .search-flash"); if (!f) return;
        var r = f.getBoundingClientRect();
        if (r.bottom < 0 || r.top > (window.innerHeight || 800)) f.scrollIntoView({ block: "center" });
      };
      setTimeout(function(){ intenta(0); }, 60);
    }
  }
  function loBuscado(texto, consulta){
    var n = norm(texto || ""), t = n.replace(/\s+/g, ""), c = String(consulta || "").trim();
    if (!c) return "";
    if (t.indexOf(norm(c).replace(/\s+/g, "")) >= 0) return c;
    var ps = palabras(c), fr = frase(n, ps);
    if (fr) return n.substr(fr.pos, fr.len);   /* la frase, con otros signos entre las palabras («l'art» por «l’art») */
    var pal = c.split(/\s+/).filter(function(w){ return w.length > 3 && t.indexOf(norm(w)) >= 0; });
    ps.forEach(function(o){ if (o.lat || suelta(o)) return; var h = situa(n, o); if (h) pal.push(n.substr(h.pos, h.len)); });   /* árabe, chino… */
    pal.sort(function(a, b){ return b.length - a.length; });
    return pal[0] || "";
  }

  function onKey(e){
    if (e.key === "ArrowDown"){ e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp"){ e.preventDefault(); move(-1); }
    else if (e.key === "Enter"){ e.preventDefault(); if (sel >= 0) activate(sel); }
    else if (e.key === "Escape"){ e.preventDefault(); close(); }
  }

  var prev = null;   /* (DUA D0.4, 23-10) al cerrar con el foco dentro, vuelve a donde estaba */ function open(){ ensure(); prev = document.activeElement; ov.hidden = false; input.value = ""; render(null); input.focus(); }
  function close(){ if (!ov) return; var dentro = ov.contains(document.activeElement); ov.hidden = true; if (dentro && prev && prev.focus && document.contains(prev)){ try { prev.focus(); } catch (e){} } prev = null; }

  function mountBtn(){
    var bar = document.querySelector(".bar-in"); if (!bar) return;
    var btn = document.createElement("button");
    btn.className = "theme searchbtn"; btn.id = "searchbtn"; btn.type = "button";
    btn.title = "البحث في القسم (Ctrl+K)"; btn.setAttribute("aria-label", "البحث في القسم");
    btn.textContent = "🔎";
    btn.addEventListener("click", open);
    var ref = document.getElementById("navtoggle") || document.getElementById("theme");
    if (ref) bar.insertBefore(btn, ref); else bar.appendChild(btn);
  }
  mountBtn();

  document.addEventListener("keydown", function(e){
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")){ e.preventDefault(); open(); return; }
    if (e.key === "/" && !(ov && !ov.hidden)){
      var a = document.activeElement, tag = a && a.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (a && a.isContentEditable)) return;
      e.preventDefault(); open();
    }
  });
})();
