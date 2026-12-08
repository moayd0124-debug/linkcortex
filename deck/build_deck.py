"""Build the LinkCortex Telethon deck on the organizer's template.

Usage: py -3.11 deck/build_deck.py <template.pptx> <renders_dir> <out.pptx> [video.mp4] [poster.jpg]
Only text inside [ ] is replaced; colours, fonts and positions of template elements are kept.
Added: concept renders, app screenshots, a native flow diagram, QR codes, the demo video, morph transitions.
"""
import copy, io, sys, os
from lxml import etree
from PIL import Image
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

TPL, RENDERS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
VIDEO = sys.argv[4] if len(sys.argv) > 4 else None
POSTER = sys.argv[5] if len(sys.argv) > 5 else None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO_URL = "https://github.com/moayd0124-debug/linkcortex"
APP_URL = "https://moayd0124-debug.github.io/linkcortex/app/"

BG, CARD, ACC, TX, MUT = "07110C", "12201A", "03FF89", "F2FFF8", "8B908D"
p = Presentation(TPL)
S = p.slides


def shape(slide, name):
    for sh in slide.shapes:
        if sh.name == name:
            return sh
    raise KeyError(name)


def set_para(para, text):
    runs = para.runs
    runs[0].text = text
    for r in runs[1:]:
        r._r.getparent().remove(r._r)


def set_text(slide, name, *texts):
    tf = shape(slide, name).text_frame
    paras = tf.paragraphs
    for i, t in enumerate(texts):
        if i < len(paras):
            set_para(paras[i], t)
        else:  # clone last paragraph
            new = copy.deepcopy(paras[-1]._p)
            paras[-1]._p.addnext(new)
            paras = tf.paragraphs
            set_para(paras[-1], t)
    for extra in tf.paragraphs[len(texts):]:
        extra._p.getparent().remove(extra._p)


def crop_img(src, box, size=None):
    im = Image.open(src).convert("RGB").crop(box)
    if size:
        im = im.resize(size, Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "JPEG", quality=92); b.seek(0)
    return b


def add_pic(slide, stream, x, y, w=None, h=None, name=None):
    pic = slide.shapes.add_picture(stream, Emu(x), Emu(y), Emu(w) if w else None, Emu(h) if h else None)
    if name:
        pic.name = name
    return pic


def qr_png(url):
    import qrcode
    q = qrcode.QRCode(border=2, box_size=12)
    q.add_data(url); q.make(fit=True)
    im = q.make_image(fill_color="#07110C", back_color="#F2FFF8").convert("RGB")
    b = io.BytesIO(); im.save(b, "PNG"); b.seek(0)
    return b


def box(slide, x, y, w, h, text, fill=CARD, color=TX, size=20, bold=False, line=None, name=None, shape_type=MSO_SHAPE.ROUNDED_RECTANGLE, sub=None):
    s = slide.shapes.add_shape(shape_type, Emu(x), Emu(y), Emu(w), Emu(h))
    if name:
        s.name = name
    if fill:
        s.fill.solid(); s.fill.fore_color.rgb = RGBColor.from_string(fill)
    else:
        s.fill.background()
    if line:
        s.line.color.rgb = RGBColor.from_string(line); s.line.width = Pt(1.5)
    else:
        s.line.fill.background()
    s.shadow.inherit = False
    tf = s.text_frame; tf.word_wrap = True; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    for m in ("margin_left", "margin_right"):
        setattr(tf, m, Emu(90000))
    lines = text.split("\n")
    for i, t in enumerate(lines):
        para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        para.alignment = PP_ALIGN.CENTER
        r = para.add_run(); r.text = t
        r.font.size = Pt(size if i == 0 else (sub or max(size - 6, 11))); r.font.bold = bold if i == 0 else False
        r.font.color.rgb = RGBColor.from_string(color if i == 0 else MUT)
        r.font.name = "Arial"
        rpr = r._r.get_or_add_rPr()
        cs = etree.SubElement(rpr, "{http://schemas.openxmlformats.org/drawingml/2006/main}cs"); cs.set("typeface", "Arial")
        para._p.get_or_add_pPr().set("rtl", "1")
    return s


def ba(slide, name, before, after):
    """One line: a red 'قبل:' label, the old state, an arrow, a green 'بعد:' label, the new state."""
    para = shape(slide, name).text_frame.paragraphs[0]
    set_para(para, "x")
    r0 = para.runs[0]
    parts = [("قبل: ", "FF6B5D", True), (before, None, False), ("     ←     ", "8B908D", False),
             ("بعد: ", ACC, True), (after, ACC, True)]
    r0.text = parts[0][0]
    prev = r0
    for t, col, b in parts[1:]:
        nr = copy.deepcopy(r0._r); prev._r.addnext(nr)
        prev = type(r0)(nr, para)
        prev.text = t
        if col: prev.font.color.rgb = RGBColor.from_string(col)
        prev.font.bold = b
    r0.font.color.rgb = RGBColor.from_string("FF6B5D"); r0.font.bold = True

# ---------- remove the guide slide (template asks to delete it before upload) ----------
sldIdLst = p.slides._sldIdLst
first = sldIdLst[0]
p.part.drop_rel(first.rId)
sldIdLst.remove(first)
S = p.slides

R = lambda n: os.path.join(RENDERS, n)
VIS = os.path.join(ROOT, "deck", "visuals")

# ---------- 1. title ----------
s = S[0]
set_text(s, "TextBox 2", "LinkCortex")
set_text(s, "TextBox 3", "مهندس اتصالات على هاتف العميل، يعمل بلا إنترنت")
set_text(s, "TextBox 5", "المسار  تسهيل خدمة العملاء", "الفريق  LinkCortex", "اعضاء الفريق: ",
         " عمار — Product Manager · محمد — UX Design ", " مجتبى — Business Analyst · مؤيد — AI Engineer ")
add_pic(s, crop_img(R("link_0560.jpg"), (1000, 80, 1920, 1080)), 600000, 2700000, h=6900000, name="hero")

# ---------- 2. problem ----------
s = S[1]
set_text(s, "TextBox 3", "حين ينقطع الإنترنت، ينقطع معه كل طريق للمساعدة.")
set_text(s, "TextBox 5", "24.8%")
set_text(s, "TextBox 6", "من يواجهها؟ ذكروا غياب الدعم حين تحدث المشكلة (Holafly 2026)")
set_text(s, "TextBox 8", "1 من كل 4")
set_text(s, "TextBox 9", "كم تتكرر؟ من مكالمات مراكز خدمة المشغّلين تتعلق بمشكلة في الهاتف نفسه")
set_text(s, "TextBox 11", "65% إلى 81%")
set_text(s, "TextBox 12", "كم تكلّف؟ رضا العملاء عن مراكز الاتصال حسب المشغّل")
set_text(s, "TextBox 13", "الدليل  تطبيق الدعم والمحادثة والأدلة كلها تحتاج إنترنت، والموظف لا يرى الهاتف فيبدأ الأسئلة من الصفر.")
set_text(s, "TextBox 14", "المصادر: Holafly 2026 (24.8%)؛ دراسة Ovum وCellebrite، أكثر من 4,000 مستهلك (1 من كل 4)؛ هيئة الاتصالات والفضاء والتقنية، مؤشر تجربة المستخدم 2025 (65% إلى 81%)")
add_pic(s, open(os.path.join(VIS, "s02.png"), "rb"), 600000, 6250000, w=5000000, name="circle")

# ---------- 3. how it works ----------
s = S[2]
set_text(s, "TextBox 17", "النموذج يفهم، القواعد تقرر، والشبكة تثبت.")
set_text(s, "TextBox 19", "الاساسات", "هاتف العميل وحده: فحوص الشبكة، 7 قواعد، فهم اللهجة، بلا إنترنت")
set_text(s, "TextBox 21", "المخرجات", "سبب واحد، خطوة آمنة واحدة، ثم «تم التحقق» من قياس حقيقي")
set_text(s, "TextBox 23", "التكامل مع المشغّل بلا بنية جديدة", "رقم SMS مختصر، نقطتا فحص، كود رصيد USSD، ورمز QR")
set_text(s, "TextBox 25", "النموذج قد يخترع سببًا ← القواعد وحدها تقرر، ولا يُعلن الإصلاح إلا بعد قياس جديد ناجح")
# native flow diagram under the risk box (morph-friendly, Arabic shaped by PowerPoint)
steps = [("افهم", "كلام العميل"), ("قِس", "IP مقابل DNS"), ("قرّر", "القواعد"), ("أرشد", "خطوة واحدة"), ("تحقّق", "قياس جديد"), ("QR", "تسليم بلا إنترنت")]
n = len(steps); W = 16002000; gap = 260000; bw = (W - gap * (n - 1)) // n; y = 8550000; h = 1150000
for i, (a, b) in enumerate(steps):
    x = 1143000 + W - (i + 1) * bw - i * gap  # right-to-left
    hl = i in (2, 4)
    box(s, x, y, bw, h, a + "\n" + b, fill=("0B3B24" if hl else CARD), color=(ACC if hl else TX), size=22, bold=True,
        line=(ACC if hl else None), name=f"flow{i}")
    if i < n - 1:
        ar = s.shapes.add_shape(MSO_SHAPE.LEFT_ARROW, Emu(x - gap + 40000), Emu(y + h // 2 - 90000), Emu(gap - 80000), Emu(180000))
        ar.fill.solid(); ar.fill.fore_color.rgb = RGBColor.from_string(ACC); ar.line.fill.background(); ar.name = f"arrow{i}"


# ---------- extra slides: the system (cloned header from "how it works") ----------
def clone_header(src, title, kicker):
    ns = p.slides.add_slide(src.slide_layout)
    from pptx.opc.packuri import PackURI
    clone_header.k = getattr(clone_header, "k", 100) + 1
    ns.part.partname = PackURI(f"/ppt/slides/slide{clone_header.k}.xml")
    bg = src._element.cSld.find("{http://schemas.openxmlformats.org/presentationml/2006/main}bg")
    if bg is not None:
        ns._element.cSld.insert(0, copy.deepcopy(bg))
    for nm in ("Group 14", "TextBox 16", "TextBox 17"):
        el = copy.deepcopy(shape(src, nm)._element)
        for blip in el.iter("{http://schemas.openxmlformats.org/drawingml/2006/main}blip"):
            key = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed"
            old = blip.get(key)
            if old:
                blip.set(key, ns.part.relate_to(src.part.related_part(old), "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image"))
        ns.shapes._spTree.append(el)
    set_text(ns, "TextBox 17", title)
    set_text(ns, "TextBox 16", kicker)
    lst = p.slides._sldIdLst; el = lst[-1]; lst.remove(el); return ns, el

src = S[2]
a, ela = clone_header(src, "نموذج يفهم، ووكلاء ينفّذون.", "02  المنظومة")
add_pic(a, open(os.path.join(VIS, "arch.png"), "rb"), 1143000, 2250000, w=13600000, name="arch")
for i, (t1, t2) in enumerate([("النموذج اللغوي", "يفهم ويصوغ فقط"), ("وكيل القياس", "يفحص الشبكة"), ("وكيل التشخيص", "7 قواعد تقرر"),
                              ("وكيل الإرشاد", "خطوة واحدة"), ("وكيل التحقق", "وحده يقول «تم»"), ("وكيل التسليم", "QR بلا هوية")]):
    box(a, 15250000, 2150000 + i * 1280000, 1900000, 1150000, t1 + chr(10) + t2, fill=CARD, color=ACC, size=17, bold=True, name=f"leg{i}", sub=13)
b, elb = clone_header(src, "يقيس، فتقرر القواعد، ثم يثبت.", "02  كيف يقرر")
W3 = 5150000
for i, (img, cap) in enumerate([("dns.png", "1  القياس: الرقم ✔ والاسم ✖ = DNS"), ("rules.png", "2  التشخيص: أول قاعدة تنطبق"), ("loop.png", "3  التحقق: لا «تم» بلا قياس")]):
    x = 1143000 + (2 - i) * (W3 + 275000)
    add_pic(b, open(os.path.join(VIS, img), "rb"), x, 3000000, w=W3, name=f"step{i}")
    box(b, x, 6050000, W3, 700000, cap, fill=None, color=TX, size=20, bold=True, name=f"cap{i}")
box(b, 1143000, 7300000, 16002000, 1400000, "النموذج لا يختار السبب أبدًا: يحوّل الكلام إلى نية من قائمة مغلقة، والقرار لقواعد مكشوفة يراها المستخدم في «مسار القرار».",
    fill=CARD, color=TX, size=22, name="guard")
lst = p.slides._sldIdLst
lst.insert(3, ela); lst.insert(4, elb)
S = p.slides

# ---------- 4. impact ----------
s = S[5]
set_text(s, "TextBox 3", "عطل الإعدادات يُحل على الهاتف، وما عداه يصل للدعم مكتملًا.")
set_text(s, "TextBox 5", "مكالمات الدعم بسبب أعطال الإعدادات (DNS، شريحة البيانات، البيانات المغلقة)")
ba(s, "TextBox 6", "كلها مكالمة أو زيارة فرع", "خفض 30%")
set_text(s, "TextBox 8", "وقت العميل حتى الحل وهو بلا إنترنت")
ba(s, "TextBox 9", "انتظار مكالمة وتكرار القصة", "أقل من 3 دقائق على الهاتف")
set_text(s, "TextBox 12", "يصلح بنفسه بلغته دون إنترنت ودون تكرار القصة، ولا تخرج بياناته الشخصية")
set_text(s, "TextBox 15", "مكالمات أقل، وتذكرة تصل بالأدلة، وفصل عطل الشبكة عن عطل الهاتف")
add_pic(s, open(os.path.join(VIS, "journey.png"), "rb"), 1443000, 7600000, w=15400000, name="journey")

# ---------- 5. business ----------
s = S[6]
set_text(s, "TextBox 2", "يخفض مكالمات الدعم ويحوّل كل عطل إلى تذكرة مكتملة، بلا بنية جديدة.")
set_text(s, "TextBox 16", "المشغّلون الثلاثة، والمشغّلون الافتراضيون، ومزوّدو eSIM للزوار")
set_text(s, "TextBox 18", "ترخيص سنوي لكل مشغّل + رسم لكل مستخدم نشط، أو حزمة داخل تطبيق المشغّل")
set_text(s, "TextBox 20", "السعودية أولًا: 29.7 مليون زائر سنويًا؛ ثم الخليج ومواسم الحج والعمرة؛ القواعد تُنقل لأي مشغّل")
for (x, big, small, nm) in [(12115800, "B2B", "المشغّل يدفع، العميل مجانًا", "k1"), (6781800, "SaaS", "ترخيص + لكل مستخدم", "k2"), (1447800, "GCC", "نفس القواعد، أي مشغّل", "k3")]:
    box(s, x, 6200000, 4343400, 2000000, big + "\n" + small, fill=None, color=ACC, size=54, bold=True, name=nm, sub=20)

# ---------- 6. demo: the film only, full slide ----------
s = S[7]
for sh in list(s.shapes):
    sh._element.getparent().remove(sh._element)
if VIDEO and os.path.exists(VIDEO):
    mv = s.shapes.add_movie(VIDEO, 0, 0, p.slide_width, p.slide_height, poster_frame_image=POSTER, mime_type="video/mp4")
    mv.name = "video"

# ---------- 7. thanks ----------
s = S[8]
set_text(s, "TextBox 3", "LinkCortex")
set_text(s, "TextBox 4", "فريق LinkCortex")
add_pic(s, qr_png(REPO_URL), 1143000, 6500000, w=2400000, name="qrrepo")
box(s, 3700000, 7300000, 6000000, 800000, "المستودع: github.com/moayd0124-debug/linkcortex", fill=None, color=MUT, size=16, name="repolabel")
add_pic(s, crop_img(R("link_0560.jpg"), (0, 0, 1920, 1080)), 1143000, 2700000, w=6000000, name="hero")

# ---------- morph transitions on every slide ----------
NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"
XML = ('<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" '
       'xmlns:p="%s" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main">'
       '<mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159">'
       '<p:transition spd="slow" p14:dur="1200"><p159:morph option="byObject"/></p:transition></mc:Choice>'
       '<mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>') % NS_P
for sl in S:
    el = sl._element
    for old in el.findall("{%s}transition" % NS_P):
        el.remove(old)
    node = etree.fromstring(XML)
    after = el.find("{%s}clrMapOvr" % NS_P)
    (after if after is not None else el.find("{%s}cSld" % NS_P)).addnext(node)

p.save(OUT)
print("saved", OUT)
