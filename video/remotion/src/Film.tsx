import React from "react";
import {
  AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig, Easing,
} from "remotion";
import { TIMINGS, TOTAL_FRAMES } from "./timings";

// Fonts: plain @font-face (no delayRender; a render must never wait on a font).
const FONT_CSS = [["Plex", "PlexAr.ttf", 400], ["Plex", "PlexArB.ttf", 700], ["Man", "Manrope.ttf", 800]]
  .map(([f, u, w]) => `@font-face{font-family:"${f}";src:url("${staticFile(u as string)}") format("truetype");font-weight:${w};font-display:block;}`)
  .join("");
if (typeof document !== "undefined" && !document.getElementById("lc-fonts")) {
  const st = document.createElement("style"); st.id = "lc-fonts"; st.textContent = FONT_CSS; document.head.appendChild(st);
}

export const FPS = 30;
export { TOTAL_FRAMES };

const C = {
  bg: "#05080f", card: "#0d1526", line: "#22314f", tx: "#eef4ff", mut: "#8b9bbd",
  teal: "#2ee6c5", blue: "#4c8dff", red: "#ff6b5d", green: "#36e08a", amber: "#ffb547",
};
const GRAD = `linear-gradient(90deg, ${C.teal}, ${C.blue})`;
const XF = 14; // cross-fade frames between scenes

// ---------- helpers ----------
const ease = Easing.bezier(0.22, 1, 0.36, 1);
const t01 = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
const useSpring = (delay = 0, damping = 18) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  return spring({ frame: f - delay, fps, config: { damping, mass: 0.8 } });
};

const Txt: React.FC<{ size?: number; w?: number; c?: string; grad?: boolean; style?: React.CSSProperties; children: React.ReactNode }> =
  ({ size = 48, w = 700, c = C.tx, grad, style, children }) => (
    <div style={{
      fontFamily: "Plex", fontSize: size, fontWeight: w, color: grad ? "transparent" : c, direction: "rtl",
      lineHeight: 1.35, ...(grad ? { backgroundImage: GRAD, WebkitBackgroundClip: "text", backgroundClip: "text" } : {}), ...style,
    }}>{children}</div>
  );

const Rise: React.FC<{ d?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ d = 0, children, style }) => {
  const s = useSpring(d);
  return <div style={{ opacity: s, transform: `translateY(${(1 - s) * 40}px)`, ...style }}>{children}</div>;
};

const Background: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill style={{
        background: `radial-gradient(1200px 700px at ${70 + 8 * Math.sin(f / 90)}% 20%, #123a5a 0%, transparent 60%),
                     radial-gradient(900px 700px at ${15 + 6 * Math.cos(f / 110)}% 90%, #0b3b33 0%, transparent 60%)`,
      }} />
      <AbsoluteFill style={{
        backgroundImage: `linear-gradient(${C.line}33 1px, transparent 1px), linear-gradient(90deg, ${C.line}33 1px, transparent 1px)`,
        backgroundSize: "80px 80px", backgroundPosition: `0 ${(f * 0.4) % 80}px`, opacity: 0.5,
        maskImage: "radial-gradient(ellipse at center, black 30%, transparent 80%)",
      }} />
    </AbsoluteFill>
  );
};

const Node: React.FC<{ x: number; y: number; w?: number; h?: number; title: string; sub?: string; color?: string; on?: number; glow?: number; icon?: string }> =
  ({ x, y, w = 300, h = 130, title, sub, color = C.teal, on = 1, glow = 0, icon }) => (
    <div style={{
      position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: 26,
      background: `${C.card}ee`, border: `3px solid ${color}`, opacity: on, transform: `scale(${0.85 + 0.15 * on})`,
      boxShadow: `0 0 ${20 + 60 * glow}px ${color}${glow > 0.05 ? "88" : "33"}`, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", textAlign: "center",
    }}>
      {icon && <div style={{ fontSize: 40, lineHeight: 1 }}>{icon}</div>}
      <Txt size={34} c={C.tx}>{title}</Txt>
      {sub && <Txt size={22} w={400} c={C.mut}>{sub}</Txt>}
    </div>
  );

// line that draws itself, with a travelling packet
const Wire: React.FC<{ x1: number; y1: number; x2: number; y2: number; p: number; color?: string; packet?: number; dash?: boolean }> =
  ({ x1, y1, x2, y2, p, color = C.teal, packet, dash }) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    return (
      <svg style={{ position: "absolute", inset: 0 }} width={1920} height={1080}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={4} strokeLinecap="round"
          strokeDasharray={dash ? "10 12" : `${len}`} strokeDashoffset={dash ? 0 : len * (1 - p)} opacity={dash ? p : 0.9} />
        {packet !== undefined && packet > 0 && packet < 1 &&
          <circle cx={x1 + (x2 - x1) * packet} cy={y1 + (y2 - y1) * packet} r={11} fill={color}
            style={{ filter: `drop-shadow(0 0 12px ${color})` }} />}
      </svg>
    );
  };

const Phone: React.FC<{ src: string; x: number; y: number; h?: number; on?: number; rot?: number; scrollY?: number }> =
  ({ src, x, y, h = 860, on = 1, rot = 0, scrollY = 0 }) => {
    const w = h * 0.47;
    return (
      <div style={{
        position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: 58, border: "12px solid #1b2436",
        overflow: "hidden", background: "#000", opacity: on, transform: `translateY(${(1 - on) * 80}px) rotate(${rot}deg)`,
        boxShadow: `0 40px 120px #000, 0 0 80px ${C.blue}44`,
      }}>
        <Img src={staticFile(src)} style={{ width: "100%", transform: `translateY(${-scrollY}px)` }} />
      </div>
    );
  };

const Chip: React.FC<{ children: React.ReactNode; c?: string; on?: number }> = ({ children, c = C.teal, on = 1 }) => (
  <div style={{
    display: "inline-block", padding: "14px 30px", borderRadius: 999, border: `2px solid ${c}`, background: `${c}1c`,
    fontFamily: "Plex", fontWeight: 700, fontSize: 34, color: c, opacity: on, transform: `scale(${0.8 + 0.2 * on})`, margin: 10,
  }}>{children}</div>
);

const Kicker: React.FC<{ n: string; t: string }> = ({ n, t }) => (
  <div style={{ position: "absolute", top: 60, right: 90, display: "flex", gap: 18, alignItems: "center", direction: "rtl" }}>
    <div style={{ fontFamily: "Man", fontWeight: 800, fontSize: 30, color: C.bg, background: GRAD, borderRadius: 12, padding: "4px 16px", direction: "ltr" }}>{n}</div>
    <Txt size={32} c={C.mut} w={700}>{t}</Txt>
  </div>
);

// trailer footage as an image sequence (810 frames at 30 fps): robust, frame-exact slow motion
const Trailer: React.FC<{ startSec: number; rate: number }> = ({ startSec, rate }) => {
  const f = useCurrentFrame();
  const idx = Math.min(810, Math.max(1, Math.round(startSec * 30 + f * rate) + 1));
  return <Img src={staticFile(`tr/${String(idx).padStart(4, "0")}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />;
};

// ---------- scenes ----------
const S01: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Trailer startSec={0} rate={0.55} />
      <AbsoluteFill style={{ background: "linear-gradient(270deg,#05080fee 0%,#05080f88 40%,transparent 70%)" }} />
      <div style={{ position: "absolute", top: 170, right: 120 }}>
        <Rise d={10}><Txt size={120} c={C.tx}>لا إنترنت.</Txt></Rise>
        <div style={{ marginTop: 30 }}>
          {["الخرائط", "الرسائل", "المساعدة"].map((x, i) => <Chip key={x} c={C.red} on={t01(f, 60 + i * 25, 80 + i * 25)}>{x} ✖</Chip>)}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const S02: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  const cx = 960, cy = 560, R = 300;
  const items = ["تطبيق الدعم", "المحادثة", "دليل الحل"];
  const rot = f * 0.6;
  return (
    <AbsoluteFill>
      <Background />
      <svg style={{ position: "absolute", inset: 0 }} width={1920} height={1080}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.red} strokeWidth={4} strokeDasharray="18 18"
          strokeDashoffset={-rot * 3} opacity={t01(f, 10, 40)} />
      </svg>
      {items.map((t, i) => {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const on = t01(f, 30 + i * 45, 50 + i * 45);
        return <React.Fragment key={t}>
          <Wire x1={cx} y1={cy} x2={cx + R * Math.cos(a)} y2={cy + R * Math.sin(a)} p={on} color={C.red} dash />
          <Node x={cx + R * Math.cos(a)} y={cy + R * Math.sin(a)} title={t} sub="يحتاج إنترنت" color={C.red} on={on} />
        </React.Fragment>;
      })}
      <Node x={cx} y={cy} w={260} h={260} title="الإنترنت" sub="مقطوع ✖" color={C.red} on={t01(f, 0, 20)} glow={0.5 + 0.5 * Math.sin(f / 8)} />
      <div style={{ position: "absolute", bottom: 120, width: "100%", textAlign: "center", opacity: t01(f, d - 150, d - 120) }}>
        <Txt size={64}>لإصلاح الإنترنت ← <span style={{ color: C.red }}>تحتاج الإنترنت</span></Txt>
      </div>
    </AbsoluteFill>
  );
};

const Counter: React.FC<{ to: number; dec?: number; start: number; dur?: number; suffix?: string }> = ({ to, dec = 0, start, dur = 45, suffix = "" }) => {
  const f = useCurrentFrame();
  const v = to * t01(f, start, start + dur);
  return <>{v.toFixed(dec)}{suffix}</>;
};

const S03: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Background />
      <Kicker n="01" t="المشكلة" />
      <div style={{ position: "absolute", top: 200, right: 120, left: 120, display: "flex", gap: 60, direction: "rtl" }}>
        <Rise d={5} style={{ flex: 1 }}>
          <div style={{ background: `${C.card}dd`, border: `2px solid ${C.line}`, borderRadius: 32, padding: 50 }}>
            <Txt size={150} grad><Counter to={29.7} dec={1} start={10} /> مليون</Txt>
            <Txt size={38} c={C.mut} w={400}>زائر دولي وصل المملكة في 2024</Txt>
          </div>
        </Rise>
        <Rise d={60} style={{ flex: 0.7 }}>
          <div style={{ background: `${C.card}dd`, border: `2px solid ${C.line}`, borderRadius: 32, padding: 50 }}>
            <Txt size={150} grad><Counter to={19} start={65} /> ليلة</Txt>
            <Txt size={38} c={C.mut} w={400}>متوسط إقامة الزائر</Txt>
          </div>
        </Rise>
      </div>
      {/* agent can't see the phone */}
      <div style={{ position: "absolute", bottom: 130, right: 120, left: 120, display: "flex", alignItems: "center", gap: 40, direction: "rtl", opacity: t01(f, 160, 190) }}>
        <div style={{ fontSize: 110 }}>🎧</div>
        <div style={{ flex: 1, height: 6, background: `repeating-linear-gradient(90deg, ${C.red} 0 20px, transparent 20px 40px)`, opacity: 0.8 }} />
        <div style={{ fontSize: 110, filter: "blur(6px)", opacity: 0.6 }}>📱</div>
        <Txt size={46} c={C.red}>الموظف لا يرى الهاتف ← يبدأ من الصفر</Txt>
      </div>
      <div style={{ position: "absolute", bottom: 40, right: 120 }}><Txt size={22} c={C.mut} w={400}>المصدر: وزارة السياحة، إحصاءات 2024</Txt></div>
    </AbsoluteFill>
  );
};

const S04: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, d], [1.05, 1.18]);
  return (
    <AbsoluteFill>
      <Img src={staticFile("link_0206.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})`, filter: "brightness(.6)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(270deg,#05080ff2 0%,#05080f99 50%,transparent 80%)" }} />
      <div style={{ position: "absolute", top: 300, right: 120 }}>
        <div style={{ fontFamily: "Man", fontWeight: 800, fontSize: 170, letterSpacing: -4, direction: "ltr", backgroundImage: GRAD,
          WebkitBackgroundClip: "text", color: "transparent", opacity: useSpring(5), transform: `scale(${0.9 + 0.1 * useSpring(5)})`, transformOrigin: "right" }}>LinkCortex</div>
        <Rise d={30}><Txt size={60}>منظومة ذكاء اصطناعي كاملة داخل الهاتف</Txt></Rise>
        <div style={{ marginTop: 20 }}>
          <Chip on={t01(f, 70, 90)}>على الجهاز</Chip><Chip on={t01(f, 85, 105)}>بلا إنترنت</Chip><Chip on={t01(f, 100, 120)} c={C.blue}>بلا بيانات شخصية</Chip>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// architecture geometry shared by S05-S10
const ARCH = {
  orch: { x: 960, y: 560 },
  slm: { x: 960, y: 250 },
  agents: [
    { k: "sense", t: "وكيل القياس", s: "يفحص الشبكة", x: 1420, y: 430, i: "📡" },
    { k: "diag", t: "وكيل التشخيص", s: "7 قواعد", x: 1420, y: 730, i: "⚖️" },
    { k: "guide", t: "وكيل الإرشاد", s: "خطوة واحدة", x: 960, y: 880, i: "🧭" },
    { k: "verify", t: "وكيل التحقق", s: "قياس جديد", x: 500, y: 730, i: "✅" },
    { k: "handoff", t: "وكيل التسليم", s: "رمز QR", x: 500, y: 430, i: "🔳" },
  ],
};

const Architecture: React.FC<{ reveal: number; focus?: string; f: number }> = ({ reveal, focus, f }) => {
  const { orch, slm, agents } = ARCH;
  const dim = (k: string) => (focus && focus !== k ? 0.35 : 1);
  return (
    <>
      {/* phone boundary */}
      <div style={{ position: "absolute", left: 270, top: 120, width: 1380, height: 900, borderRadius: 60, border: `3px dashed ${C.teal}66`,
        opacity: t01(reveal, 0, 0.15) }} />
      <div style={{ position: "absolute", left: 300, top: 135, opacity: t01(reveal, 0, 0.15) }}>
        <Txt size={26} c={C.teal}>📱 داخل هاتف العميل · بلا إنترنت</Txt>
      </div>
      <Wire x1={orch.x} y1={orch.y} x2={slm.x} y2={slm.y} p={t01(reveal, 0.15, 0.3)} color={C.blue}
        packet={focus === "slm" || focus === "guide" ? (f % 45) / 45 : undefined} />
      {agents.map((a, i) => (
        <Wire key={a.k} x1={orch.x} y1={orch.y} x2={a.x} y2={a.y} p={t01(reveal, 0.3 + i * 0.1, 0.4 + i * 0.1)}
          color={focus === a.k ? C.teal : C.line} packet={focus === a.k ? (f % 40) / 40 : undefined} />
      ))}
      <Node x={slm.x} y={slm.y} w={420} h={150} title="النموذج اللغوي الصغير" sub="يفهم ويصوغ · لا يقرر" color={C.blue} icon="🧠"
        on={t01(reveal, 0.1, 0.25) * dim("slm")} glow={focus === "slm" || focus === "guide" ? 0.8 : 0} />
      <Node x={orch.x} y={orch.y} w={300} h={150} title="المنسّق" sub="يدير الحلقة" color={C.amber} icon="🔄"
        on={t01(reveal, 0.05, 0.2) * (focus ? 0.9 : 1)} glow={0.2} />
      {agents.map((a, i) => (
        <Node key={a.k} x={a.x} y={a.y} w={330} h={150} title={a.t} sub={a.s} icon={a.i} color={C.teal}
          on={t01(reveal, 0.3 + i * 0.1, 0.45 + i * 0.1) * dim(a.k)} glow={focus === a.k ? 0.9 : 0} />
      ))}
    </>
  );
};

const S05: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  return (<AbsoluteFill><Background /><Kicker n="02" t="المنظومة" />
    <Architecture reveal={t01(f, 0, d * 0.85)} f={f} /></AbsoluteFill>);
};

const SidePanel: React.FC<{ children: React.ReactNode; on: number }> = ({ children, on }) => (
  <div style={{ position: "absolute", left: 60, top: 170, width: 640, padding: 40, borderRadius: 32, background: `${C.bg}f2`,
    border: `2px solid ${C.teal}88`, boxShadow: `0 0 80px ${C.teal}22`, opacity: on, transform: `translateX(${(1 - on) * -60}px)` }}>
    {children}
  </div>
);

const Typing: React.FC<{ text: string; start: number; cps?: number; style?: React.CSSProperties }> = ({ text, start, cps = 1.4, style }) => {
  const f = useCurrentFrame();
  const n = Math.max(0, Math.min(text.length, Math.floor((f - start) * cps)));
  return <span style={style}>{text.slice(0, n)}</span>;
};

const S06: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  return (<AbsoluteFill><Background /><Kicker n="2.1" t="النموذج اللغوي: يفهم" />
    <div style={{ transform: "translateX(260px) scale(.82)", transformOrigin: "center" }}><Architecture reveal={1} focus="slm" f={f} /></div>
    <SidePanel on={t01(f, 5, 25)}>
      <Txt size={30} c={C.mut} w={400}>كلام العميل</Txt>
      <div style={{ background: C.card, borderRadius: 24, padding: 24, margin: "12px 0 24px", border: `1px solid ${C.line}` }}>
        <Txt size={38}><Typing text="«وصلت المطار والنت ما يفتح أي موقع»" start={20} /></Txt>
      </div>
      <Txt size={30} c={C.mut} w={400}>نية منظّمة من قائمة مغلقة</Txt>
      <div style={{ fontFamily: "Man", fontSize: 32, direction: "ltr", color: C.teal, background: "#08101e", borderRadius: 20, padding: 24, marginTop: 12,
        opacity: t01(f, 90, 110), border: `1px solid ${C.blue}66` }}>
        {'{ "intent": ["travel", "no_internet"] }'}
      </div>
      <div style={{ marginTop: 26, opacity: t01(f, 150, 170) }}><Chip c={C.red}>✖ لا يقرر السبب</Chip></div>
    </SidePanel>
  </AbsoluteFill>);
};

const S07: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  const p1 = t01(f, 60, 110), p2 = t01(f, 120, 170);
  return (<AbsoluteFill><Background /><Kicker n="2.2" t="وكيل القياس" />
    <Phone src="diagnosis.jpg" x={1560} y={500} h={680} on={t01(f, 0, 20)} scrollY={0} />
    <Node x={330} y={560} w={300} h={170} title="الخادم نفسه" sub="Cloudflare" icon="🖥️" color={C.blue} />
    <Wire x1={1320} y1={420} x2={480} y2={500} p={t01(f, 40, 60)} color={C.green} packet={p1 < 1 ? p1 : undefined} />
    <Wire x1={1320} y1={700} x2={480} y2={620} p={t01(f, 100, 120)} color={C.red} packet={p2 < 0.55 ? p2 : undefined} />
    <div style={{ position: "absolute", left: 830, top: 330, opacity: t01(f, 40, 60) }}>
      <Txt size={40} c={C.green}>بالعنوان الرقمي 1.1.1.1 ✔</Txt></div>
    <div style={{ position: "absolute", left: 760, top: 700, opacity: t01(f, 100, 120) }}>
      <Txt size={40} c={C.red}>بالاسم one.one.one.one ✖</Txt></div>
    <div style={{ position: "absolute", left: 830, top: 600, opacity: t01(f, 150, 165), fontSize: 64 }}>💥</div>
    <div style={{ position: "absolute", bottom: 120, width: "100%", textAlign: "center", opacity: t01(f, 200, 230) }}>
      <Txt size={46}>الخادم نفسه، والفرق الوحيد: <span style={{ color: C.teal }}>تحليل الاسم (DNS)</span></Txt></div>
  </AbsoluteFill>);
};

const RULES = [
  ["R1", "eSIM + لا اتصال", "eSIM غير جاهزة"], ["R2", "لا شبكة، Wi-Fi مغلق", "البيانات مغلقة"],
  ["R3", "الرقم ✔ والاسم ✖", "إعداد DNS خاطئ"], ["R4", "Wi-Fi بلا وصول", "Wi-Fi بلا إنترنت"],
  ["R5", "جوال متصل بلا وصول", "عطل عند المشغّل"], ["R6", "تأخير > 800ms", "اتصال ضعيف"], ["R7", "كل شيء سليم", "سليم"],
];
const S08: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  const scan = Math.min(2, Math.floor(t01(f, 30, 120) * 3));
  const hit = f > 125;
  return (<AbsoluteFill><Background /><Kicker n="2.3" t="وكيل التشخيص: القواعد تقرر" />
    <div style={{ position: "absolute", top: 170, right: 120, width: 1000 }}>
      {RULES.map((r, i) => {
        const active = i === scan && !hit; const win = hit && i === 2;
        return (
          <div key={r[0]} style={{ display: "flex", gap: 24, alignItems: "center", direction: "rtl", padding: "14px 26px", marginBottom: 10,
            borderRadius: 18, background: win ? "#0d2c2b" : active ? "#13203a" : `${C.card}cc`,
            border: `2px solid ${win ? C.teal : active ? C.blue : C.line}`, opacity: t01(f, i * 4, i * 4 + 12),
            boxShadow: win ? `0 0 50px ${C.teal}55` : "none" }}>
            <div style={{ fontFamily: "Man", fontWeight: 800, fontSize: 30, color: win ? C.teal : C.mut, width: 60 }}>{r[0]}</div>
            <Txt size={32} w={400} style={{ flex: 1 }}>{r[1]}</Txt>
            <Txt size={32} c={win ? C.teal : C.mut}>{r[2]}</Txt>
          </div>);
      })}
    </div>
    <div style={{ position: "absolute", left: 100, top: 300, width: 600, opacity: t01(f, 130, 150), transform: `scale(${0.9 + 0.1 * t01(f, 130, 150)})` }}>
      <div style={{ borderRadius: 32, border: `3px solid ${C.red}`, padding: 40, background: `${C.card}f0` }}>
        <Txt size={30} c={C.mut} w={400}>السبب</Txt>
        <Txt size={58}>إعداد DNS خاطئ</Txt>
        <Txt size={34} c={C.teal}>الثقة 95% · مسار قرار مكشوف</Txt>
      </div>
      <div style={{ marginTop: 30, opacity: t01(f, 200, 220) }}><Chip>قواعد قابلة للتدقيق</Chip><Chip c={C.red}>لا هلوسة</Chip></div>
    </div>
  </AbsoluteFill>);
};

const S09: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  const crumbs = ["الإعدادات", "الشبكة والإنترنت", "DNS الخاص", "تلقائي"];
  return (<AbsoluteFill><Background /><Kicker n="2.4" t="وكيل الإرشاد" />
    <div style={{ transform: "translateX(260px) scale(.82)" }}><Architecture reveal={1} focus="guide" f={f} /></div>
    <SidePanel on={t01(f, 5, 25)}>
      <Txt size={30} c={C.mut} w={400}>القواعد اختارت ← النموذج يصوغ بلغة العميل</Txt>
      <div style={{ marginTop: 26 }}>
        {crumbs.map((c, i) => (
          <div key={c} style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16, opacity: t01(f, 40 + i * 30, 55 + i * 30),
            transform: `translateX(${(1 - t01(f, 40 + i * 30, 55 + i * 30)) * -30}px)` }}>
            <div style={{ width: 54, height: 54, borderRadius: 999, background: i === 3 ? C.teal : C.card, border: `2px solid ${C.teal}`,
              color: i === 3 ? C.bg : C.teal, fontFamily: "Man", fontWeight: 800, fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div>
            <Txt size={42}>{c}</Txt>
          </div>))}
      </div>
      <div style={{ marginTop: 10, opacity: t01(f, 170, 190) }}><Chip>خطوة آمنة واحدة</Chip></div>
    </SidePanel>
  </AbsoluteFill>);
};

const S10: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  const cx = 1250, cy = 560, R = 290;
  const steps = ["افهم", "قِس", "قرّر", "أرشد", "تحقّق"];
  const lap = t01(f, 10, d * 0.45);
  const second = t01(f, d * 0.5, d * 0.85);
  const failed = lap >= 1 && second < 0.02;
  const ok = second >= 1;
  return (<AbsoluteFill><Background /><Kicker n="2.5" t="وكيل التحقق: الحلقة" />
    <svg style={{ position: "absolute", inset: 0 }} width={1920} height={1080}>
      <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.line} strokeWidth={6} />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke={ok ? C.green : C.teal} strokeWidth={8} strokeLinecap="round"
        strokeDasharray={2 * Math.PI * R} strokeDashoffset={2 * Math.PI * R * (1 - (second > 0 ? second : lap))}
        transform={`rotate(-90 ${cx} ${cy})`} style={{ filter: `drop-shadow(0 0 14px ${ok ? C.green : C.teal})` }} />
    </svg>
    {steps.map((s, i) => {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      return <Node key={s} x={cx + R * Math.cos(a)} y={cy + R * Math.sin(a)} w={190} h={96} title={s}
        color={i === 4 ? (ok ? C.green : failed ? C.red : C.teal) : C.teal} glow={i === 4 && (ok || failed) ? 1 : 0} />;
    })}
    <div style={{ position: "absolute", left: cx - 200, top: cy - 70, width: 400, textAlign: "center" }}>
      {failed && <Txt size={50} c={C.red}>✖ لم يُصلح بعد</Txt>}
      {failed && <Txt size={28} c={C.mut} w={400}>تعود الحلقة</Txt>}
      {ok && <Txt size={54} c={C.green}>✔ تم التحقق</Txt>}
    </div>
    <div style={{ position: "absolute", left: 90, top: 300, width: 600 }}>
      <Rise d={10}><Txt size={54}>«تم الإصلاح»</Txt></Rise>
      <Rise d={30}><Txt size={38} c={C.mut} w={400}>لا يقولها إلا وكيل التحقق، بعد قياس جديد ناجح للشبكة الحقيقية.</Txt></Rise>
    </div>
  </AbsoluteFill>);
};

const S11: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  return (<AbsoluteFill>
    <Trailer startSec={9} rate={13 / (d / FPS)} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#05080fdd 0%,transparent 35%,transparent 80%,#05080fcc 100%)" }} />
    <div style={{ position: "absolute", top: 60, right: 100, textAlign: "right" }}>
      <Rise d={5}><Txt size={44} c={C.mut}>عطل عند المشغّل؟ eSIM غير مفعّلة؟</Txt></Rise>
      <Rise d={25}><Txt size={84} grad>وكيل التسليم: ملف حالة في رمز QR</Txt></Rise>
      <div>{["بلا رقم", "بلا هوية", "بلا موقع"].map((x, i) => <Chip key={x} on={t01(f, 80 + i * 20, 100 + i * 20)}>{x}</Chip>)}</div>
    </div>
    <div style={{ position: "absolute", bottom: 110, width: "100%", textAlign: "center", opacity: t01(f, d - 120, d - 90) }}>
      <Txt size={60} grad>المساعدة تنتقل بالضوء</Txt></div>
  </AbsoluteFill>);
};

const S12: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  return (<AbsoluteFill><Background /><Kicker n="03" t="النموذج الأولي يعمل الآن" />
    <Phone src="diagnosis.jpg" x={1450} y={580} h={780} on={t01(f, 0, 25)} rot={-4} scrollY={interpolate(f, [0, d], [0, 220])} />
    <Phone src="verified.jpg" x={960} y={560} h={820} on={t01(f, 25, 50)} />
    <Phone src="qr_case.jpg" x={470} y={580} h={780} on={t01(f, 50, 75)} rot={4} />
    <div style={{ position: "absolute", bottom: 90, width: "100%", display: "flex", justifyContent: "center", gap: 10, opacity: t01(f, 90, 110) }}>
      <Chip>تشخيص حقيقي</Chip><Chip c={C.green}>تحقق</Chip><Chip c={C.blue}>QR في الاتجاهين</Chip><Chip c={C.amber}>المحاكاة معلنة</Chip>
    </div>
  </AbsoluteFill>);
};

const S13: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  const ring = (k: number) => t01(f, d * 0.55 + k * 25, d * 0.55 + k * 25 + 30);
  return (<AbsoluteFill><Background /><Kicker n="04" t="نموذج العمل" />
    <Node x={1550} y={330} w={360} h={170} title="المشغّل يدفع" sub="ترخيص سنوي · حزمة SDK" icon="🏢" color={C.amber} on={t01(f, 0, 20)} />
    <Wire x1={1370} y1={330} x2={1130} y2={330} p={t01(f, 20, 40)} color={C.amber} packet={(f % 40) / 40} />
    <Node x={960} y={330} w={320} h={170} title="LinkCortex" sub="على هاتف العميل" icon="📱" color={C.teal} on={t01(f, 30, 50)} />
    <Wire x1={790} y1={330} x2={550} y2={330} p={t01(f, 50, 70)} color={C.teal} packet={(f % 40) / 40} />
    <Node x={370} y={330} w={360} h={170} title="العميل مجانًا" sub="حل بلغته، في دقائق" icon="🙂" color={C.green} on={t01(f, 60, 80)} />
    <div style={{ position: "absolute", top: 520, right: 120, left: 120, display: "flex", gap: 30, direction: "rtl" }}>
      {["مكالمات أقل", "تذكرة تصل بأدلتها", "فصل عطل الشبكة عن عطل الهاتف"].map((x, i) => (
        <div key={x} style={{ flex: 1, opacity: t01(f, 100 + i * 25, 120 + i * 25), background: `${C.card}dd`, border: `2px solid ${C.line}`, borderRadius: 26, padding: 30, textAlign: "center" }}>
          <Txt size={38}>{x}</Txt></div>))}
    </div>
    <div style={{ position: "absolute", bottom: 60, right: 120, left: 120, display: "flex", gap: 40, justifyContent: "center", direction: "rtl" }}>
      {["السعودية", "الخليج", "أي مشغّل في العالم"].map((x, i) => (
        <div key={x} style={{ opacity: ring(i), transform: `scale(${0.7 + 0.3 * ring(i)})`, padding: "18px 40px", borderRadius: 999,
          border: `3px solid ${C.teal}`, boxShadow: `0 0 ${20 + i * 20}px ${C.teal}55` }}><Txt size={40} c={C.teal}>{x}</Txt></div>))}
    </div>
  </AbsoluteFill>);
};

const S14: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  return (<AbsoluteFill>
    <Img src={staticFile("link_0560.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${interpolate(f, [0, d], [1.02, 1.12])})`, filter: "brightness(.7)" }} />
    <AbsoluteFill style={{ background: "linear-gradient(270deg,#05080fee 0%,#05080f88 45%,transparent 75%)" }} />
    <div style={{ position: "absolute", top: 250, right: 120 }}>
      <Rise d={5}><Txt size={60} c={C.tx}>لإصلاح الإنترنت، كنت تحتاج إلى الإنترنت.</Txt></Rise>
      <Rise d={60}><Txt size={110} grad>ليس بعد اليوم.</Txt></Rise>
      <div style={{ fontFamily: "Man", fontWeight: 800, fontSize: 130, direction: "ltr", color: C.tx, opacity: t01(f, 110, 140), marginTop: 20 }}>LinkCortex</div>
    </div>
    <AbsoluteFill style={{ background: "#000", opacity: t01(f, d - 25, d) }} />
  </AbsoluteFill>);
};

const SCENES: Record<string, React.FC<{ d: number }>> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07,
  s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14 };

// ---------- captions ----------
const Caption: React.FC<{ text: string; d: number }> = ({ text, d }) => {
  const f = useCurrentFrame();
  const parts = text.split(/(?<=[.،؟!:])\s+/).filter(Boolean);
  const total = parts.reduce((a, p) => a + p.length, 0);
  let acc = 0, idx = 0;
  for (let i = 0; i < parts.length; i++) {
    const end = (acc + parts[i].length) / total * d;
    if (f < end) { idx = i; break; }
    acc += parts[i].length; idx = i;
  }
  return (
    <div style={{ position: "absolute", bottom: 26, left: 0, right: 0, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ maxWidth: 1500, padding: "8px 26px", borderRadius: 14, background: "#000000aa", fontFamily: "Plex", fontSize: 30,
        color: "#ffffffee", direction: "rtl", textAlign: "center" }}>{parts[idx]}</div>
    </div>
  );
};

export const Film: React.FC<{ noCaptions?: boolean }> = ({ noCaptions }) => (
  <AbsoluteFill style={{ background: C.bg }}>
    {TIMINGS.map((t, i) => {
      const Comp = SCENES[t.id];
      const from = Math.max(0, t.from - (i ? XF : 0));
      const dur = t.dur + (i ? XF : 0) + XF;
      return (
        <Sequence key={t.id} from={from} durationInFrames={dur}>
          <FadeWrap dur={dur}><Comp d={dur} /></FadeWrap>
        </Sequence>
      );
    })}
    {!noCaptions && TIMINGS.map((t) => (
      <Sequence key={"c" + t.id} from={t.from + t.voiceStart} durationInFrames={t.voiceDur}>
        <Caption text={t.say} d={t.voiceDur} />
      </Sequence>
    ))}
    <Audio src={staticFile("mix.wav")} />
  </AbsoluteFill>
);

const FadeWrap: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  const o = Math.min(t01(f, 0, XF), 1 - t01(f, dur - XF, dur));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
