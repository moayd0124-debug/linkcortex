"""Deck-only explanatory visuals in the Telethon palette, rendered from HTML with headless Edge.

Usage: py -3.11 deck/visuals.py <fonts_dir> <out_dir>
"""
import subprocess, sys
from pathlib import Path

FONTS, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
u = lambda p: Path(p).resolve().as_uri()
CSS = f"""
@font-face{{font-family:Plex;src:url('{u(FONTS/'PlexAr.ttf')}')}}
@font-face{{font-family:Plex;font-weight:700;src:url('{u(FONTS/'PlexArB.ttf')}')}}
*{{box-sizing:border-box;margin:0}} body{{font-family:Plex;color:#F2FFF8;direction:rtl;background:transparent}}
.row{{display:flex;align-items:center;gap:18px;margin:14px 0}}
.lab{{width:250px;font-weight:700;font-size:34px}}
.st{{flex:1;border-radius:22px;padding:22px 10px;text-align:center;font-size:30px;font-weight:700;background:#12201A;border:2px solid #24382e}}
.bad .st{{border-color:#ff6b5d66;color:#ffb3aa}} .good .st{{border-color:#03FF8988;color:#d8ffe9;background:#0c2a1c}}
.ar{{font-size:34px;color:#8B908D}} .t{{font-size:24px;color:#8B908D;font-weight:400;display:block;margin-top:4px}}
"""
def card(name, w, h, body):
    f = OUT / f"{name}.html"
    f.write_text(f"<!doctype html><html><head><meta charset='utf-8'><style>{CSS}</style></head><body style='width:{w}px;height:{h}px'>{body}</body></html>", encoding="utf-8")
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000",
                    f"--window-size={w},{h}", f"--screenshot={OUT / (name + '.png')}", "--virtual-time-budget=1500", f.as_uri()],
                   check=True, capture_output=True)
    print(name)

card("journey", 2400, 380, """
<div class="row bad"><div class="lab" style="color:#ff6b5d">اليوم</div>
 <div class="st">📵 لا إنترنت</div><div class="ar">◀</div><div class="st">📞 مكالمة وانتظار<span class="t">الموظف لا يرى الهاتف</span></div><div class="ar">◀</div>
 <div class="st">🔁 نفس الأسئلة<span class="t">أعد التشغيل...</span></div><div class="ar">◀</div><div class="st">🏬 زيارة فرع<span class="t">أو يستسلم</span></div></div>
<div class="row good"><div class="lab" style="color:#03FF89">مع LinkCortex</div>
 <div class="st">📵 لا إنترنت</div><div class="ar">◀</div><div class="st">🧠 يفهم ويقيس<span class="t">على الهاتف</span></div><div class="ar">◀</div>
 <div class="st">⚖️ سبب + خطوة<span class="t">قواعد</span></div><div class="ar">◀</div><div class="st">✅ تحقق أو QR<span class="t">في دقائق</span></div></div>
""")
