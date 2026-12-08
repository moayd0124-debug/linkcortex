// Understanding layer: turns the customer's words (Arabic, Gulf dialect, or English) into an intent.
// It never decides the cause. In this prototype it is an on-device keyword and phrase matcher;
// the Android build swaps in a small on-device language model behind the same interface.
"use strict";

const INTENTS = [
  { id: "esim", words: ["esim", "e-sim", "شريحة الكترونية", "شريحة إلكترونية", "الشريحة الالكترونية", "ايسيم", "إي سيم", "qr الشريحة", "تفعيل الشريحة"] },
  { id: "travel", words: ["مسافر", "سفر", "المطار", "مطار", "تجوال", "roaming", "airport", "travel", "abroad", "زائر", "حاج", "معتمر", "visitor"] },
  { id: "no_internet", words: ["ما فيه نت", "مافي نت", "مافيه نت", "النت مقطوع", "لا يوجد انترنت", "لا يوجد إنترنت", "النت ما يشتغل", "ما يفتح", "no internet", "not working", "cant connect", "can't connect", "offline", "انقطع", "مقطوع", "ما يشتغل"] },
  { id: "slow", words: ["بطيء", "بطيئ", "ثقيل", "يعلق", "slow", "lag", "تقطيع", "ضعيف"] },
  { id: "wifi", words: ["واي فاي", "وايفاي", "wifi", "wi-fi", "الراوتر", "router"] },
  { id: "apps_only", words: ["الواتس", "واتساب", "whatsapp", "بعض المواقع", "some sites", "المتصفح", "browser", "التطبيقات تفتح", "apps work"] }
];

function norm(s) {
  return (s || "").toLowerCase()
    .replace(/[إأآا]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/[ًٌٍَُِّْ]/g, "");
}

function understand(text) {
  const n = norm(text);
  const hits = [];
  for (const it of INTENTS) for (const w of it.words) if (n.includes(norm(w))) { hits.push(it.id); break; }
  const lang = /[؀-ۿ]/.test(text) ? "ar" : "en";
  const primary = hits.includes("esim") ? "esim" : hits[0] || null;
  return { intent: primary, all: hits, lang };
}

if (typeof module !== "undefined") module.exports = { understand };
