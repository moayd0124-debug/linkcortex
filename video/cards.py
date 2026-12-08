"""Render the video's title cards (1920x1080) as HTML, then to PNG with headless Edge.

Usage: py -3.11 video/cards.py <renders_dir> <fonts_dir> <out_dir>
Cards marked overlay=True get a transparent background (laid over trailer footage).
"""
import subprocess, sys
from pathlib import Path

RENDERS, FONTS, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
ROOT = Path(__file__).resolve().parents[1]
OUT.mkdir(parents=True, exist_ok=True)
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
u = lambda p: Path(p).resolve().as_uri()

CSS = f"""
@font-face{{font-family:Plex;src:url('{u(FONTS/'PlexAr.ttf')}')}}
@font-face{{font-family:Plex;font-weight:700;src:url('{u(FONTS/'PlexArB.ttf')}')}}
@font-face{{font-family:Man;font-weight:800;src:url('{u(FONTS/'Manrope.ttf')}')}}
*{{box-sizing:border-box;margin:0}}
html,body{{width:1920px;height:1080px;overflow:hidden;font-family:Plex,sans-serif;color:#eef4ff;direction:rtl}}
body.solid{{background:radial-gradient(1400px 800px at 75% 20%,#123a5a 0%,transparent 60%),radial-gradient(900px 700px at 10% 90%,#0b3b33 0%,transparent 60%),#05080f}}
body.overlay{{background:transparent}}
.bg{{position:absolute;inset:0;background-size:cover;background-position:center;filter:brightness(.55)}}
.shade{{position:absolute;inset:0;background:linear-gradient(270deg,#05080fee 0%,#05080faa 45%,transparent 75%)}}
.wrap{{position:absolute;inset:0;padding:110px 130px;display:flex;flex-direction:column;justify-content:center}}
h1{{font-weight:700;font-size:104px;line-height:1.15}}
h2{{font-weight:700;font-size:64px;line-height:1.3}}
p{{font-size:40px;line-height:1.6;color:#b8c6e3}}
.acc{{background:linear-gradient(90deg,#2ee6c5,#4c8dff);-webkit-background-clip:text;color:transparent}}
.red{{color:#ff6b5d}} .ok{{color:#36e08a}}
.chips{{display:flex;gap:22px;margin-top:40px;flex-wrap:wrap}}
.chip{{font-size:38px;padding:16px 30px;border-radius:999px;border:2px solid #ff6b5d88;background:#ff6b5d18}}
.chip.g{{border-color:#2ee6c588;background:#2ee6c518}}
.src{{position:absolute;bottom:50px;right:130px;font-size:24px;color:#7f8db0}}
.label{{position:absolute;top:44px;left:60px;font:600 22px Man,sans-serif;color:#ffffff88;direction:ltr}}
.flow{{display:flex;gap:26px;margin-top:60px;align-items:center}}
.node{{flex:1;border:2px solid #22314f;background:#0d1526cc;border-radius:28px;padding:30px 16px;text-align:center}}
.node b{{display:block;font-size:50px}} .node span{{font-size:28px;color:#8b9bbd}}
.node.hl{{border-color:#2ee6c5;background:#0d2c2bcc;box-shadow:0 0 60px #2ee6c544}}
.arrow{{font-size:46px;color:#2ee6c5}}
.phone{{position:absolute;left:150px;top:90px;width:430px;height:900px;border-radius:60px;border:10px solid #1b2436;background:#000;overflow:hidden;box-shadow:0 40px 120px #000,0 0 80px #4c8dff33}}
.phone img{{width:100%;height:100%;object-fit:cover;object-position:top}}
.right{{position:absolute;right:130px;top:0;bottom:0;width:1150px;display:flex;flex-direction:column;justify-content:center}}
.badge{{display:inline-block;font-size:56px;font-weight:700;padding:22px 44px;border-radius:30px;background:#36e08a1c;border:3px solid #36e08a;color:#36e08a;margin-top:40px}}
.rule{{font:600 46px Man,sans-serif;direction:ltr;margin-top:46px;color:#eef4ff;background:#0d1526cc;border:2px solid #22314f;border-radius:24px;padding:26px 36px;display:inline-block}}
.cols{{display:flex;gap:50px;margin-top:50px}}
.col{{flex:1;border:2px solid #22314f;background:#0d1526cc;border-radius:32px;padding:44px}}
.col h3{{font-size:44px;margin-bottom:20px}} .col li{{font-size:36px;line-height:1.7;color:#cfd9f0;list-style:none}}
.logo{{font:800 150px Man,sans-serif;direction:ltr;letter-spacing:-3px}}
.top{{position:absolute;top:80px;right:110px;text-align:right}}
.cyc{{position:relative;width:640px;height:640px;margin-top:20px}}
"""

def page(body, cls="solid", bg=None, label=True):
    b = f'<div class="bg" style="background-image:url({u(bg)})"></div><div class="shade"></div>' if bg else ""
    lab = '<div class="label">LinkCortex</div>' if label else ""
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body class="{cls}">{b}{lab}{body}</body></html>'

APP = ROOT / "docs" / "img"
cards = {
 "s1": (page('<div class="top"><h1>لا إنترنت.<br><span class="red">ولا مساعدة.</span></h1>'
             '<div class="chips"><span class="chip">تطبيق الدعم ✖</span><span class="chip">المحادثة ✖</span><span class="chip">دليل الحل ✖</span></div></div>',
             cls="overlay", label=False), True),
 "s2": (page('<div class="wrap"><p>زوّار دوليون وصلوا المملكة في 2024</p><h1 class="acc" style="font-size:190px">29.7 مليون</h1>'
             '<h2 style="margin-top:30px">حين ينقطع الإنترنت، ينقطع معه<br>كل طريق للمساعدة.</h2>'
             '<p style="margin-top:26px">والموظف لا يرى الهاتف، فتبدأ الأسئلة من الصفر.</p></div>'
             '<div class="src">المصدر: وزارة السياحة، إحصاءات السياحة 2024</div>'), False),
 "s3": (page('<div class="wrap"><div class="logo acc">LinkCortex</div>'
             '<h2 style="margin-top:20px">مهندس اتصالات يعيش داخل هاتفك.</h2><p>يعمل بلا إنترنت.</p></div>',
             bg=RENDERS / "link_0206.jpg"), False),
 "s4": (page(f'<div class="phone"><img src="{u(APP/"diagnosis.jpg")}"></div><div class="right">'
             '<p>١ · افهم</p><h2>«وصلت المطار والنت ما يفتح أي موقع»</h2>'
             '<p style="margin-top:50px">٢ · قِس الأدلة على الهاتف نفسه</p>'
             '<div class="chips"><span class="chip g">متصل بالشبكة؟</span><span class="chip g">يصل بعنوان رقمي؟</span><span class="chip g">يصل باسم الموقع؟</span></div></div>'), False),
 "s5": (page('<div class="wrap"><h2>النموذج يفهم. <span class="acc">القواعد تقرر.</span> الشبكة تثبت.</h2>'
             '<div class="flow"><div class="node"><b>افهم</b><span>كلام العميل</span></div><div class="arrow">◀</div>'
             '<div class="node"><b>قِس</b><span>IP مقابل DNS</span></div><div class="arrow">◀</div>'
             '<div class="node hl"><b>قرّر</b><span>7 قواعد</span></div><div class="arrow">◀</div>'
             '<div class="node"><b>أرشد</b><span>خطوة واحدة</span></div><div class="arrow">◀</div>'
             '<div class="node hl"><b>تحقّق</b><span>قياس جديد</span></div><div class="arrow">◀</div>'
             '<div class="node"><b>QR</b><span>تسليم</span></div></div>'
             '<div class="rule">IP <span class="ok">✔</span> &nbsp;+&nbsp; DNS <span class="red">✖</span> &nbsp;⇒&nbsp; <span class="acc">Faulty DNS</span></div></div>'), False),
 "s6": (page(f'<div class="phone"><img src="{u(APP/"verified.jpg")}"></div><div class="right">'
             '<h2>لا «تم الإصلاح» لأن العميل ضغط زرًّا.</h2><p style="margin-top:24px">قياس جديد للشبكة الحقيقية.</p>'
             '<div><span class="badge">✔ تم التحقق: الشبكة تعمل</span></div></div>'), False),
 "s7": (page('<div class="top"><h2>عطل عند المشغّل؟ eSIM غير مفعّلة؟</h2><h1 class="acc" style="font-size:90px">ملف حالة في رمز QR</h1>'
             '<div class="chips" style="justify-content:flex-start"><span class="chip g">بلا رقم</span><span class="chip g">بلا هوية</span><span class="chip g">بلا موقع</span></div></div>',
             cls="overlay", label=False), True),
 "s8": (page('<div class="wrap"><h2>لماذا يتبنّاه المشغّل؟</h2><div class="cols">'
             '<div class="col"><h3 class="acc">للمشغّل</h3><ul><li>مكالمات دعم أقل</li><li>تذكرة تصل بأدلتها</li><li>فصل عطل الشبكة عن عطل الهاتف</li><li>ترخيص سنوي + لكل مستخدم</li></ul></div>'
             '<div class="col"><h3 class="acc">للعميل</h3><ul><li>حل بلغته ولهجته</li><li>في دقائق، بلا إنترنت</li><li>لا يكرر قصته</li><li>لا تخرج بياناته</li></ul></div>'
             '</div></div>'), False),
 "s9": (page('<div class="top"><div class="logo">LinkCortex</div><h2 style="margin-top:10px">لإصلاح الإنترنت، كنت تحتاج إلى الإنترنت.</h2>'
             '<h1 class="acc" style="font-size:96px">ليس بعد اليوم.</h1></div>', bg=RENDERS / "link_0560.jpg", label=False), False),
}

for k, (html, overlay) in cards.items():
    f = OUT / f"{k}.html"; f.write_text(html, encoding="utf-8")
    args = [EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
            "--window-size=1920,1080", f"--screenshot={OUT / (k + '.png')}", "--virtual-time-budget=1500"]
    if overlay:
        args.append("--default-background-color=00000000")
    subprocess.run(args + [f.as_uri()], check=True, capture_output=True)
    print(k, "ok")
