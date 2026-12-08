// LinkCortex app: probes the network, asks the rules, guides one step, verifies, and hands off by QR.
"use strict";

const $ = (s) => document.querySelector(s);
const state = { lang: "ar", sim: null, lastEvidence: null, lastDecision: null, userText: "", understood: null, tried: [] };

// ---------- i18n ----------
const T = {
  ar: {
    tagline: "مهندس اتصالات على هاتفك، يعمل بلا إنترنت",
    ask: "صف المشكلة بكلامك", ph: "مثال: وصلت المطار وركبت شريحة إلكترونية وما فيه نت",
    diagnose: "شخّص الآن", verify: "تحقّق", makeQR: "أنشئ ملف حالة QR", scanReply: "امسح رد المساعد",
    evidence: "الأدلة المقاسة على الهاتف", cause: "السبب", step: "الخطوة الآمنة", trace: "مسار القرار (القواعد)",
    fixed: "تم التحقق: الشبكة تعمل الآن", notFixed: "لم يُصلح بعد: الشبكة ما زالت لا تعمل",
    tabC: "العميل", tabH: "المساعد المتصل", tabJ: "صندوق الحكم",
    helperIntro: "هاتف متصل (صديق، موظف، أو الدعم): امسح QR العميل لترى الحالة كاملة، ثم أعد ردك كـ QR.",
    scan: "افتح الكاميرا وامسح", paste: "أو الصق الرمز", open: "افتح", reply: "ردّك على العميل", makeReply: "أنشئ QR الرد",
    judgeIntro: "اختر عطلًا مخفيًا. التطبيق لا يعرف اختيارك؛ يقيس الأدلة فقط. كل عطل هنا محاكى ومعلن.",
    real: "وضع حقيقي: قياس الشبكة الفعلية", simOn: "محاكاة معلنة", confidence: "الثقة",
    online: "متصل بالشبكة", type: "نوع الاتصال", ip: "الوصول بعنوان رقمي (1.1.1.1)", name: "الوصول باسم موقع (DNS)", rtt: "التأخير", down: "السرعة المقدّرة",
    yes: "نعم", no: "لا", unknown: "غير معروف", caseTitle: "ملف الحالة (بلا رقم أو هوية أو موقع)", replyTitle: "رد المساعد",
    understood: "فهمت", noPersonal: "لا يحتوي الرمز على رقم أو هوية شريحة أو موقع.", privacy: "كل شيء يبقى على الهاتف.",
    intentNames: { esim: "شريحة إلكترونية", travel: "مسافر", no_internet: "لا يوجد إنترنت", slow: "بطء", wifi: "واي فاي", apps_only: "بعض التطبيقات فقط" }
  },
  en: {
    tagline: "A telecom engineer on your phone that works with no internet",
    ask: "Describe the problem in your own words", ph: "e.g. I just landed, added an eSIM and there is no internet",
    diagnose: "Diagnose now", verify: "Verify", makeQR: "Create QR case file", scanReply: "Scan helper's reply",
    evidence: "Evidence measured on the phone", cause: "Cause", step: "Safe step", trace: "Decision path (rules)",
    fixed: "Verified: the network works now", notFixed: "Not fixed yet: the network still fails",
    tabC: "Customer", tabH: "Connected helper", tabJ: "Judge's box",
    helperIntro: "A connected phone (friend, agent, or support): scan the customer's QR to see the full case, then return your answer as a QR.",
    scan: "Open camera and scan", paste: "or paste the code", open: "Open", reply: "Your reply to the customer", makeReply: "Create reply QR",
    judgeIntro: "Pick a hidden fault. The app does not know your choice; it only measures evidence. Every fault here is simulated and labelled.",
    real: "Real mode: measure the actual network", simOn: "Labelled simulation", confidence: "Confidence",
    online: "Network attached", type: "Connection type", ip: "Reach by IP (1.1.1.1)", name: "Reach by name (DNS)", rtt: "Delay", down: "Estimated speed",
    yes: "yes", no: "no", unknown: "unknown", caseTitle: "Case file (no number, SIM identity or location)", replyTitle: "Helper's reply",
    understood: "Understood", noPersonal: "The code holds no number, SIM identity or location.", privacy: "Everything stays on the phone.",
    intentNames: { esim: "eSIM", travel: "traveller", no_internet: "no internet", slow: "slow", wifi: "Wi-Fi", apps_only: "some apps only" }
  }
};
const tr = (k) => T[state.lang][k];

// ---------- probes (real) ----------
function withTimeout(p, ms) { return Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("timeout")), ms))]); }
async function reach(url) {
  const t0 = performance.now();
  try { await withTimeout(fetch(url + "?r=" + Math.random(), { mode: "no-cors", cache: "no-store" }), 3500); return { ok: true, ms: Math.round(performance.now() - t0) }; }
  catch { return { ok: false, ms: null }; }
}
async function measure() {
  if (state.sim) return simEvidence(state.sim);
  const c = navigator.connection || {};
  const [ip, name] = await Promise.all([reach("https://1.1.1.1/cdn-cgi/trace"), reach("https://one.one.one.one/cdn-cgi/trace")]);
  return {
    simulated: false, online: navigator.onLine, type: c.type || (navigator.onLine ? "unknown" : "none"),
    ipReach: ip.ok, nameReach: name.ok, rttMs: name.ms ?? ip.ms ?? (c.rtt || null), downMbps: c.downlink ?? null
  };
}

// ---------- judge's box (labelled simulation) ----------
const SIMS = {
  DNS_BROKEN: { online: true, type: "cellular", ipReach: true, nameReach: false, rttMs: 90, downMbps: 12 },
  DATA_OFF: { online: false, type: "none", ipReach: false, nameReach: false, rttMs: null, downMbps: null },
  WIFI_NO_INTERNET: { online: true, type: "wifi", ipReach: false, nameReach: false, rttMs: null, downMbps: null },
  SLOW_LINK: { online: true, type: "cellular", ipReach: true, nameReach: true, rttMs: 1400, downMbps: 0.2 },
  OPERATOR_OUTAGE: { online: true, type: "cellular", ipReach: false, nameReach: false, rttMs: null, downMbps: null },
  ESIM_NOT_READY: { online: false, type: "none", ipReach: false, nameReach: false, rttMs: null, downMbps: null }
};
const HEALTHY = { online: true, type: "cellular", ipReach: true, nameReach: true, rttMs: 70, downMbps: 18 };
function simEvidence(id) { return Object.assign({ simulated: true }, state.simFixed ? HEALTHY : SIMS[id]); }

// ---------- rendering ----------
function yn(v) { return v === true ? `<b class="ok">${tr("yes")}</b>` : v === false ? `<b class="bad">${tr("no")}</b>` : tr("unknown"); }
function renderEvidence(e) {
  return `<div class="card"><h3>${tr("evidence")} ${e.simulated ? `<span class="pill sim">${tr("simOn")}</span>` : ""}</h3>
  <ul class="ev">
    <li><span>${tr("online")}</span>${yn(e.online)}</li>
    <li><span>${tr("type")}</span><b>${e.type}</b></li>
    <li><span>${tr("ip")}</span>${yn(e.ipReach)}</li>
    <li><span>${tr("name")}</span>${yn(e.nameReach)}</li>
    <li><span>${tr("rtt")}</span><b>${e.rttMs != null ? e.rttMs + " ms" : "—"}</b></li>
    <li><span>${tr("down")}</span><b>${e.downMbps != null ? e.downMbps + " Mb/s" : "—"}</b></li>
  </ul></div>`;
}
function renderDecision(d) {
  const f = d.fault, L = state.lang;
  const trace = d.trace.map((x) => `<li class="${x.pass ? "hit" : ""}">${x.pass ? "●" : "○"} ${x.rule} <small>${x.note}</small></li>`).join("");
  return `<div class="card cause ${f.id === "OK" ? "good" : ""}"><h3>${tr("cause")}</h3>
    <div class="big">${f.title[L]}</div><p>${f.why[L]}</p>
    <div class="conf">${tr("confidence")}: ${Math.round(d.confidence * 100)}%</div></div>
  <div class="card step"><h3>${tr("step")}</h3><p class="stepText">${f.step[L]}</p>
    <div class="row"><button id="btnVerify" class="primary">${tr("verify")}</button>
    ${f.escalate || f.id !== "OK" ? `<button id="btnQR">${tr("makeQR")}</button>` : ""}</div></div>
  <details class="card"><summary>${tr("trace")}</summary><ul class="trace">${trace}</ul></details>`;
}

async function diagnose() {
  state.userText = $("#say").value.trim(); state.tried = [];
  $("#out").innerHTML = `<div class="card pulse">…</div>`;
  const r = await Orchestrator.diagnose(state.userText, state.lang); // language model -> sensing -> diagnosis -> guide
  state.understood = r.understood;
  if (r.understood.lang !== state.lang && state.userText) setLang(r.understood.lang, true);
  const u = r.understood;
  $("#understood").innerHTML = u.all.length ? `${tr("understood")}: ` + u.all.map((i) => `<span class="pill">${tr("intentNames")[i]}</span>`).join(" ") : "";
  const e = r.evidence, d = r.decision;
  state.lastEvidence = e; state.lastDecision = d;
  $("#out").innerHTML = renderEvidence(e) + renderDecision(d);
  bindDecision();
}
function bindDecision() {
  const v = $("#btnVerify"); if (v) v.onclick = verify;
  const q = $("#btnQR"); if (q) q.onclick = makeCaseQR;
}
async function verify() {
  state.tried.push(state.lastDecision.fault.id);
  const { evidence: e, fixed: ok } = await Orchestrator.verify(); // only the verify agent may say "fixed"
  const box = document.createElement("div");
  box.className = "card verdict " + (ok ? "good" : "badc");
  box.innerHTML = `<div class="big">${ok ? "✔ " + tr("fixed") : "✖ " + tr("notFixed")}</div>` +
    `<small>${tr("ip")}: ${e.ipReach ? "✔" : "✖"} · ${tr("name")}: ${e.nameReach ? "✔" : "✖"} ${e.simulated ? "· " + tr("simOn") : ""}</small>`;
  $("#out").prepend(box);
  if (!ok && !$("#btnQR")) { const b = document.createElement("button"); b.textContent = tr("makeQR"); b.onclick = makeCaseQR; box.appendChild(b); }
}

// ---------- QR handoff ----------
function b64e(obj) { return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function b64d(s) { s = s.trim().replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(decodeURIComponent(escape(atob(s)))); }
function qrSvg(text) { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); }

function makeCaseQR() {
  const kase = Orchestrator.handoff(state); // handoff agent: no number, SIM identity or location
  const code = b64e(kase);
  showModal(`<h3>${tr("caseTitle")}</h3><div class="qr">${qrSvg(code)}</div><p class="muted">${tr("noPersonal")}</p>
    <p class="mono">#${kase.id}</p><textarea readonly class="code">${code}</textarea>
    <button id="scanBack" class="primary">${tr("scanReply")}</button>`);
  $("#scanBack").onclick = () => { closeModal(); openScanner((txt) => showReply(txt)); };
}
function showReply(txt) {
  try {
    const r = b64d(txt);
    if (r.k !== "LR1") throw 0;
    showModal(`<h3>${tr("replyTitle")} · #${r.id}</h3><div class="card good"><p class="big">${escapeHtml(r.msg)}</p></div>`);
  } catch { alert("?"); }
}
function escapeHtml(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

function helperOpen(txt) {
  let c; try { c = b64d(txt); if (c.k !== "LC1") throw 0; } catch { $("#hout").innerHTML = `<div class="card badc">?</div>`; return; }
  const L = state.lang, f = FAULTS[c.cause] || FAULTS.OK;
  const suggested = c.cause === "OPERATOR_OUTAGE"
    ? (L === "ar" ? "يوجد عطل مؤقت في منطقتك ونعمل عليه. لا تُعِد ضبط هاتفك؛ ستعود الخدمة تلقائيًا." : "There is a temporary outage in your area and we are on it. Do not reset your phone; service will return by itself.")
    : c.cause === "ESIM_NOT_READY"
      ? (L === "ar" ? "أعدنا إرسال ملف الـ eSIM. افتح الإعدادات ← الشرائح ← أضف eSIM وامسح الرمز الجديد من رسالتك." : "We re-issued your eSIM profile. Open Settings → SIMs → Add eSIM and scan the new code from your message.")
      : f.step[L];
  $("#hout").innerHTML = `<div class="card"><h3>#${c.id} · ${f.title[L]}</h3>
    <p>“${escapeHtml(c.said || "")}”</p>
    <ul class="ev"><li><span>${tr("online")}</span>${yn(c.ev.on)}</li><li><span>${tr("type")}</span><b>${c.ev.ty}</b></li>
    <li><span>${tr("ip")}</span>${yn(c.ev.ip)}</li><li><span>${tr("name")}</span>${yn(c.ev.dn)}</li></ul>
    <p class="muted">${c.ev.sim ? tr("simOn") + " · " : ""}${tr("confidence")} ${Math.round(c.conf * 100)}% · tried: ${(c.tried || []).join(", ") || "—"}</p></div>
    <div class="card"><h3>${tr("reply")}</h3><textarea id="replyText">${suggested}</textarea>
    <button id="mkReply" class="primary">${tr("makeReply")}</button><div id="replyQR"></div></div>`;
  $("#mkReply").onclick = () => { $("#replyQR").innerHTML = `<div class="qr">${qrSvg(b64e({ k: "LR1", id: c.id, msg: $("#replyText").value.slice(0, 300) }))}</div>`; };
}

// ---------- camera scanner (BarcodeDetector, else jsQR) ----------
async function openScanner(onText) {
  showModal(`<video id="cam" playsinline muted></video><canvas id="cv" hidden></canvas><p class="muted">${tr("scan")}…</p>`);
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); }
  catch { closeModal(); const t = prompt(tr("paste")); if (t) onText(t); return; }
  const v = $("#cam"); v.srcObject = stream; await v.play();
  const det = "BarcodeDetector" in window ? new BarcodeDetector({ formats: ["qr_code"] }) : null;
  const cv = $("#cv"), ctx = cv.getContext("2d", { willReadFrequently: true });
  const stop = () => stream.getTracks().forEach((t) => t.stop());
  const tick = async () => {
    if (!document.body.contains(v)) return stop();
    let txt = null;
    if (det) { const r = await det.detect(v).catch(() => []); if (r[0]) txt = r[0].rawValue; }
    else if (v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; ctx.drawImage(v, 0, 0); const img = ctx.getImageData(0, 0, cv.width, cv.height); const r = jsQR(img.data, cv.width, cv.height); if (r) txt = r.data; }
    if (txt) { stop(); closeModal(); onText(txt); } else requestAnimationFrame(tick);
  };
  tick();
}

// ---------- modal / tabs / language ----------
function showModal(html) { $("#modalBody").innerHTML = html; $("#modal").hidden = false; }
function closeModal() { $("#modal").hidden = true; $("#modalBody").innerHTML = ""; }
function setLang(l, keep) {
  state.lang = l; document.documentElement.lang = l; document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-t]").forEach((n) => (n.textContent = tr(n.dataset.t)));
  $("#say").placeholder = tr("ph");
  $("#langBtn").textContent = l === "ar" ? "EN" : "ع";
  renderJudge();
  if (!keep && state.lastDecision) { $("#out").innerHTML = renderEvidence(state.lastEvidence) + renderDecision(state.lastDecision); bindDecision(); }
}
function renderJudge() {
  const L = state.lang;
  const items = Object.keys(SIMS).map((k) => `<button class="fault ${state.sim === k ? "on" : ""}" data-f="${k}">${FAULTS[k].title[L]}</button>`).join("");
  $("#judgeList").innerHTML = `<button class="fault ${!state.sim ? "on" : ""}" data-f="">${tr("real")}</button>` + items +
    (state.sim ? `<label class="fixchk"><input type="checkbox" id="simFixed" ${state.simFixed ? "checked" : ""}> ${L === "ar" ? "طبّق الخطوة (محاكاة الإصلاح)" : "Apply the step (simulate the fix)"}</label>` : "");
  document.querySelectorAll(".fault").forEach((b) => (b.onclick = () => { state.sim = b.dataset.f || null; state.simFixed = false; renderJudge(); updateBadge(); }));
  const sf = $("#simFixed"); if (sf) sf.onchange = () => { state.simFixed = sf.checked; };
}
function updateBadge() { $("#simBadge").hidden = !state.sim; }

function tab(name) {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("on", t.dataset.tab === name));
  document.querySelectorAll(".pane").forEach((p) => (p.hidden = p.id !== name));
}

window.addEventListener("load", () => {
  $("#diag").onclick = diagnose;
  $("#langBtn").onclick = () => setLang(state.lang === "ar" ? "en" : "ar");
  $("#modalClose").onclick = closeModal;
  document.querySelectorAll(".tab").forEach((t) => (t.onclick = () => tab(t.dataset.tab)));
  $("#hscan").onclick = () => openScanner(helperOpen);
  $("#hopen").onclick = () => helperOpen($("#hpaste").value);
  const off = () => { $("#net").className = "dot " + (navigator.onLine ? "on" : "off"); };
  window.addEventListener("online", off); window.addEventListener("offline", off); off();
  const qs = new URLSearchParams(location.search);
  setLang(qs.get("lang") === "en" ? "en" : "ar");
  if (qs.get("tab")) tab(qs.get("tab"));
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
});
