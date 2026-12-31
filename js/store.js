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
