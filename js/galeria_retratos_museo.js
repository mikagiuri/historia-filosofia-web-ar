"use strict";
/* ===== Galería · retratos de museo (dominio público) ===== push a GALERIA
   Los retratos que antes salían en la tira «Retratos y obras» (retratosview.js, ya retirada) al final
   de la teoría pasan ahora a la Galería, en el grupo «Retrato · museo», sin duplicar lo ya existente.
   Bloque por época, como galeria_retratos2.js. */
const RETRATOS_BLOQUE = {
  "سقراط": "A", "أفلاطون": "A", "أرسطو": "A", "هيباتيا الإسكندرية": "A", "أسبازيا": "A", "ألكيبيادس": "A",
  "الإسكندر الأكبر": "A", "ديوجين": "A", "أبيقور": "A", "سينيكا": "A", "ماركوس أوريليوس": "A",
  "مدرسة أثينا": "A", "موت سقراط": "A", "أكاديمية أفلاطون": "A", "أمثولة الكهف": "A", "عرّافة دلفي": "A",
  "أوغسطين": "B", "توما الأكويني": "B", "ابن رشد": "B", "ديكارت": "B", "اسبينوزا": "B", "جون لوك": "B",
  "ديفيد هيوم": "B", "روسو": "B", "كانط": "B", "هيغل": "B", "كارل ماركس": "B", "نيتشه": "B", "شوبنهاور": "B",
  "جون ستيوارت ميل": "B", "نيكولاس كوبرنيكوس": "B", "غاليليو غاليلي": "B", "إسحاق نيوتن": "B", "تشارلز داروين": "B",
  "ماري وولستونكرافت": "B", "أولمب دو غوج": "B", "ماري كوري": "B", "روزاليند فرانكلين": "B",
  "سيمون دي بوفوار": "C", "حنا أرندت": "C", "أورتيغا إي غاسيت": "C", "ماريا زامبرانو": "C", "فيتغنشتاين": "C",
  "إرنست كاسيرر": "C", "كارل بوبر": "C", "توماس كون": "C", "ألبرت أينشتاين": "C", "ويليام جيمس": "C", "جون ديوي": "C"
};
try {
  if (typeof RETRATOS !== "undefined" && Array.isArray(RETRATOS) && typeof GALERIA !== "undefined" && Array.isArray(GALERIA)) {
    const ya = new Set(GALERIA.map(function (g) { return String(g.t || "").toLowerCase().trim(); }));
    const yaF = new Set(GALERIA.map(function (g) { return g.f; }));
    RETRATOS.forEach(function (r) {
      const nom = r.name;
      if (!nom || ya.has(nom.toLowerCase().trim())) return;   // duplicado: ya está en la Galería
      if (yaF.has(r.file)) return;   // (25-10) y por la ruta: en fr y ar el título traducido no coincide y el retrato salía dos veces
      GALERIA.push({
        f: r.file,
        t: nom,
        pie: [r.title, (r.artist && r.artist !== "Desconocido" && r.artist !== "مؤلف مجهول") ? r.artist : "", r.license, "Wikimedia Commons"].filter(Boolean).join(" · "),
        bloque: RETRATOS_BLOQUE[nom] || "B",
        unidad: "صورة شخصية · متحف (ملكية عامة)",
        ia: false
      });
    });
  }
} catch (e) {}
