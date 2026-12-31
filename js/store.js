"use strict";
/* (30-12-2026) Rótulo de un tema sin las siglas de trabajo («Historia de la Filosofía · AA», «Filosofía · M»): solo cambia lo que se
   pinta; el dato («tema», «sigla») sigue igual, porque de él salen el orden y los enlaces entre recursos. */
const TEMA_M = "ميتافيزيقا";
function temaVisible(s){ return String(s == null ? "" : s).replace(/\s*·\s*(?:AP|AA)(?=\s*$)/, "").replace(/·\s*M\s*\(([^)]*)\)\s*$/, "· $1").replace(/·\s*M\s*$/, "· " + TEMA_M); }
/* Almacenamiento seguro en el navegador (envuelto en try/catch). */
const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
/* (DUA D0.2, 23-10) Desplazamiento «smooth» o «auto»: mira prefers-reduced-motion
   y, para el futuro panel «Aa», <html data-motion="reduce">. */
window.A11y = window.A11y || {};
A11y.motion = function(){
  try {
    if (document.documentElement.dataset.motion === "reduce") return "auto";
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return "auto";
  } catch (e) {}
  return "smooth";
};

/* (31-12-2026, el profesor: «antropología debería ser un solo bloque, no dos») un tema que en los datos son varias entradas de
   THEORY (cada una con su dirección, que no cambia) y en la web se ve como UNO: un título, un índice, un recuento y una
   numeración seguida de apartados. Es solo presentación: las direcciones #teoria/<entrada>/<apartado> de cada parte siguen valiendo.
   Las demás vistas preguntan aquí: theoryClaves (las entradas del tema), theoryPrincipal (la primera), theoryTitulo (el del
   tema) y theoryAntes (cuántos apartados llevan delante los de esa parte). */
const THEORY_UNIDOS = [{ title: "الإنسان", partes: ["fil-t2", "fil-t2-ciencias"] }];
function theoryUnido(k){
  const u = THEORY_UNIDOS.find(x => x.partes.includes(k)); if (!u) return null;
  if (typeof THEORY === "undefined") return null;
  const ps = u.partes.filter(p => THEORY[p]); return ps.length > 1 && ps.includes(k) ? { title: u.title, partes: ps } : null;
}
function theoryClaves(k){ const u = theoryUnido(k); return u ? u.partes : [k]; }
function theoryPrincipal(k){ return theoryClaves(k)[0]; }
function theoryTitulo(k){ const u = theoryUnido(k); return u ? u.title : THEORY[k] ? THEORY[k].title : k; }
function theoryAntes(k){ const ps = theoryClaves(k); return ps.slice(0, ps.indexOf(k)).reduce((n, p) => n + (String(THEORY[p].html || "").match(/<h2\b/g) || []).length, 0); }
/* temas de una lista de entradas, sin repetir el que son varias partes (la primera que haya de cada tema) */
function theorySinRepetir(ks){ const v = {}; return ks.filter(k => { const p = theoryPrincipal(k); if (v[p]) return false; v[p] = 1; return true; }); }
/* «3. Título» → «19. Título»: el número del apartado dentro del tema entero */
function theoryRenumera(s, antes){ return String(s).replace(/^(\s*)(\d+)(?=\.)/, (m, a, n) => a + (+n + antes)); }
