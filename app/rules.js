// LinkCortex rule engine.
// The model (or the intent matcher) only understands words. These rules, not the model,
// pick the cause and the single safe step. Every rule names the evidence it needs.
"use strict";

const FAULTS = {
  DNS_BROKEN: {
    id: "DNS_BROKEN",
    title: { ar: "إعداد DNS خاطئ", en: "Faulty DNS setting" },
    why: {
      ar: "الشبكة تصل إلى الإنترنت بعنوان رقمي، لكن أسماء المواقع لا تُترجم. السبب الشائع: «DNS الخاص» مضبوط على خادم لا يعمل.",
      en: "The network reaches the internet by IP address, but site names do not resolve. Common cause: Private DNS set to a server that does not answer."
    },
    step: {
      ar: "الإعدادات ← الشبكة والإنترنت ← DNS الخاص ← اختر «تلقائي». ثم اضغط «تحقّق».",
      en: "Settings → Network & internet → Private DNS → choose Automatic. Then tap Verify."
    }
  },
  DATA_OFF: {
    id: "DATA_OFF",
    title: { ar: "بيانات الجوال مغلقة أو على الشريحة الخطأ", en: "Mobile data off or on the wrong SIM" },
    why: {
      ar: "لا توجد أي شبكة نشطة والـ Wi-Fi مغلق. في الهواتف ثنائية الشريحة يحدث هذا كثيرًا بعد تركيب eSIM جديدة.",
      en: "No active network and Wi-Fi is off. On dual-SIM phones this often happens after a new eSIM is added."
    },
    step: {
      ar: "الإعدادات ← الشبكة ← الشرائح ← «بيانات الجوال» ← اختر الشريحة التي فيها باقة، وفعّل «بيانات الجوال». ثم «تحقّق».",
      en: "Settings → Network → SIMs → Mobile data → pick the SIM with a data plan and turn Mobile data on. Then Verify."
    }
  },
  WIFI_NO_INTERNET: {
    id: "WIFI_NO_INTERNET",
    title: { ar: "Wi-Fi متصل بلا إنترنت", en: "Wi-Fi connected, no internet" },
    why: {
      ar: "الهاتف على Wi-Fi لكن لا شيء يصل للخارج. الهاتف يفضّل Wi-Fi فلا يستخدم بيانات الجوال.",
      en: "The phone is on Wi-Fi but nothing reaches the internet, and it prefers Wi-Fi over mobile data."
    },
    step: {
      ar: "أغلق Wi-Fi مؤقتًا ليعمل الهاتف على بيانات الجوال. ثم «تحقّق».",
      en: "Turn Wi-Fi off for now so the phone uses mobile data. Then Verify."
    }
  },
  SLOW_LINK: {
    id: "SLOW_LINK",
    title: { ar: "اتصال ضعيف جدًا", en: "Very weak connection" },
    why: {
      ar: "الإنترنت يعمل لكن التأخير عالٍ والسرعة منخفضة: غالبًا تغطية ضعيفة في المكان أو شبكة 2G/3G.",
      en: "The internet works, but delay is high and speed low: usually weak coverage here or a 2G/3G network."
    },
    step: {
      ar: "تأكد أن «نوع الشبكة المفضّل» هو 4G/5G، أو اقترب من نافذة. ثم «تحقّق».",
      en: "Make sure Preferred network type is 4G/5G, or move near a window. Then Verify."
    }
  },
  OPERATOR_OUTAGE: {
    id: "OPERATOR_OUTAGE",
    title: { ar: "عطل عند المشغّل في منطقتك", en: "Operator outage in your area" },
    why: {
      ar: "كل الفحوص على الهاتف سليمة، لكن الشبكة نفسها لا تخدم. هذا ليس عطلًا في هاتفك.",
      en: "Every check on the phone is fine, but the network itself is not serving. This is not your phone."
    },
    step: {
      ar: "لا تعيد ضبط الهاتف. أنشئ ملف حالة QR ليصل للدعم من أي هاتف متصل.",
      en: "Do not reset your phone. Create a QR case file so support gets it from any connected phone."
    },
    escalate: true
  },
  ESIM_NOT_READY: {
    id: "ESIM_NOT_READY",
    title: { ar: "الشريحة الإلكترونية eSIM غير جاهزة", en: "eSIM not ready" },
    why: {
      ar: "الـ eSIM لا تُفعَّل بلا إنترنت. نتأكد من الدعم والخطوات ثم نصعّد الحالة بلا بيانات شخصية.",
      en: "An eSIM cannot be activated offline. We check support and steps, then escalate with no personal data."
    },
    step: {
      ar: "الإعدادات ← الشرائح ← تأكد أن الـ eSIM «مفعّلة» وأن «التجوال» مفعّل إن كنت مسافرًا. إن لم تظهر: أنشئ ملف QR.",
      en: "Settings → SIMs → check the eSIM is turned on, and roaming is on if you are travelling. If it is missing: create a QR case."
    },
    escalate: true
  },
  OK: {
    id: "OK",
    title: { ar: "الاتصال سليم", en: "Connection is healthy" },
    why: { ar: "كل الفحوص نجحت على الشبكة الحالية.", en: "All checks passed on the current network." },
    step: { ar: "لا يلزم شيء.", en: "Nothing to do." }
  }
};

// Evidence e:
//  online (bool), type ('wifi'|'cellular'|'none'|'unknown'), ipReach (bool), nameReach (bool),
//  rttMs (number|null), downMbps (number|null), intent (string|null from the understanding layer)
// Returns {fault, confidence, trace[]}. trace lists each rule tested, so the decision is auditable.
function decide(e) {
  const trace = [];
  const t = (rule, pass, note) => { trace.push({ rule, pass, note }); return pass; };

  if (t("R1 eSIM intent", e.intent === "esim", "user talks about eSIM")) {
    if (!(e.ipReach && e.nameReach)) return { fault: FAULTS.ESIM_NOT_READY, confidence: 0.8, trace };
  }
  if (t("R2 no network, Wi-Fi off", !e.online && e.type !== "wifi", "online=" + e.online + ", type=" + e.type))
    return { fault: FAULTS.DATA_OFF, confidence: 0.85, trace };
  if (t("R3 IP reachable, names fail", e.ipReach && !e.nameReach, "ip=" + e.ipReach + ", name=" + e.nameReach))
    return { fault: FAULTS.DNS_BROKEN, confidence: 0.95, trace };
  if (t("R4 Wi-Fi up, nothing reachable", e.type === "wifi" && !e.ipReach && !e.nameReach, "type=wifi, ip=false, name=false"))
    return { fault: FAULTS.WIFI_NO_INTERNET, confidence: 0.85, trace };
  if (t("R5 cellular attached, nothing reachable", e.online && !e.ipReach && !e.nameReach, "link up, no route"))
    return { fault: FAULTS.OPERATOR_OUTAGE, confidence: 0.6, trace };
  if (t("R6 slow link", e.ipReach && e.nameReach && ((e.rttMs ?? 0) > 800 || (e.downMbps ?? 99) < 0.5),
        "rtt=" + e.rttMs + "ms, down=" + e.downMbps + "Mb/s"))
    return { fault: FAULTS.SLOW_LINK, confidence: 0.7, trace };
  t("R7 all checks pass", true, "");
  return { fault: FAULTS.OK, confidence: 0.9, trace };
}

// Verification: the step counts as fixed only if a fresh measurement passes.
function verified(e) { return e.online && e.ipReach && e.nameReach; }

if (typeof module !== "undefined") module.exports = { FAULTS, decide, verified };
