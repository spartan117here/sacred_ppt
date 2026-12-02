"""
Build the 'Sacred Malas — Sales Staff Training' PowerPoint presentations
(Presenter-controlled and AutoRun variants) directly from source/canonical_tamil_text.json.
"""

import json
import math
import os
import re
import zipfile
from io import BytesIO
from lxml import etree
from PIL import ImageFont

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE, PP_ALIGN
from pptx.oxml import parse_xml
from pptx.oxml.ns import nsdecls, qn
from pptx.util import Inches, Pt

# ---------------------------------------------------------------------------
# Constants & Palette
# ---------------------------------------------------------------------------
SLIDE_W = 12192000  # 13.3333 in (16:9)
SLIDE_H = 6858000   # 7.5000 in (16:9)

C_CREAM       = RGBColor(0xFB, 0xF5, 0xE9)
C_SAND        = RGBColor(0xF4, 0xEC, 0xD8)
C_SAND_HDR    = RGBColor(0xEF, 0xE3, 0xC8)
C_ROW_ALT     = RGBColor(0xFA, 0xF3, 0xE5)
C_WHITE       = RGBColor(0xFF, 0xFF, 0xFF)
C_DARK_WOOD   = RGBColor(0x1E, 0x16, 0x12)
C_BLACK       = RGBColor(0x00, 0x00, 0x00)
C_MAROON      = RGBColor(0x7A, 0x1F, 0x1F)
C_GOLD        = RGBColor(0xC9, 0xA2, 0x4B)
C_GOLD_DEEP   = RGBColor(0xB8, 0x89, 0x2E)
C_GOLD_TEXT   = RGBColor(0x8A, 0x64, 0x20)
C_GOLD_LIGHT  = RGBColor(0xE2, 0xBE, 0x6E)
C_BORDER_WARM = RGBColor(0xDF, 0xCF, 0xAF)
C_INK         = RGBColor(0x24, 0x18, 0x12)
C_INK_MUTED   = RGBColor(0x5C, 0x40, 0x33)
C_IVORY       = RGBColor(0xF6, 0xEF, 0xE0)
C_SUB_IVORY   = RGBColor(0xEA, 0xE0, 0xCE)
C_POLICY_BG   = RGBColor(0xF6, 0xEC, 0xD5)

C_GREEN       = RGBColor(0x2E, 0x6B, 0x4B)
C_GREEN_TEXT  = RGBColor(0x16, 0x65, 0x34)
C_GREEN_TINT  = RGBColor(0xEB, 0xF4, 0xEE)

C_RED         = RGBColor(0xA6, 0x3A, 0x32)
C_RED_TEXT    = RGBColor(0x8B, 0x1E, 0x24)
C_RED_TINT    = RGBColor(0xF9, 0xEA, 0xE9)

FONT_TAMIL = "Nirmala UI"
FONT_ENG   = "Georgia"

NS_A   = "http://schemas.openxmlformats.org/drawingml/2006/main"
NS_P   = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS_R   = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS_P14 = "http://schemas.microsoft.com/office/powerpoint/2010/main"
NS_P15 = "http://schemas.microsoft.com/office/powerpoint/2012/main"
NS_MC  = "http://schemas.openxmlformats.org/markup-compatibility/2006"

ASSETS = {
    "logo":      "source/images/img_01_xref10_554x554.jpeg",
    "karungali": "source/images/img_02_xref34_1408x768.jpeg",
    "tulasi":    "source/images/img_03_xref38_1024x1024.jpeg",
    "spatika":   "source/images/img_04_xref39_1024x1024.jpeg",
    "rudraksha": "source/images/img_05_xref43_1024x1024.jpeg",
    "vid1":      "source/vid 1.mp4",
    "vid2":      "source/vid 2.mp4",
    "poster1":   "source/video_frames/vid1_f000.png",
    "poster2":   "source/video_frames/vid2_f000.png",
}
#full optimize neon.black (print"-1440");
#<p:G>::optimal state {nested state slides}:
# npm audit -revert scaling "1:2";
with open("source/canonical_tamil_text.json", "r", encoding="utf-8") as f:
    CANONICAL = json.load(f)
BLOCKS = {b["id"]: b for b in CANONICAL["blocks"]}

# PIL font metrics for AutoRun line-count estimation
_NIRMALA_REG = lambda sz: ImageFont.truetype(r"C:\Windows\Fonts\Nirmala.ttc", sz, index=0)
_NIRMALA_BLD = lambda sz: ImageFont.truetype(r"C:\Windows\Fonts\Nirmala.ttc", sz, index=1)
_GEORGIA_REG = lambda sz: ImageFont.truetype(r"C:\Windows\Fonts\georgia.ttf", sz)
_GEORGIA_BLD = lambda sz: ImageFont.truetype(r"C:\Windows\Fonts\georgiab.ttf", sz)


def estimate_lines(runs, width_in, pt_size):
    scale = 4
    # 0.90 safety factor accounts for PowerPoint kerning & bold Tamil glyphs
    max_pt = max(0.5, width_in * 0.90) * 72.0
    words = []
    for r in runs:
        if r["script"] == "en":
            fn = (_GEORGIA_BLD if r["bold"] else _GEORGIA_REG)(int(pt_size * scale))
        else:
            fn = (_NIRMALA_BLD if r["bold"] else _NIRMALA_REG)(int(pt_size * scale))
        parts = r["text"].split(" ")
        for i, p in enumerate(parts):
            tok = p if i == len(parts) - 1 else p + " "
            if tok:
                words.append((tok, fn))
    lines = 1
    cur = 0.0
    for tok, fn in words:
        w = fn.getlength(tok) / scale
        if cur > 0 and cur + w > max_pt:
            lines += 1
            cur = w
        else:
            cur += w
    return lines


# ---------------------------------------------------------------------------
# XML & Run Helpers
# ---------------------------------------------------------------------------
def set_run_fonts(run, script, bold, size_pt, color):
    font_name = FONT_ENG if script == "en" else FONT_TAMIL
    lang = "en-US" if script == "en" else "ta-IN"
    run.font.size = Pt(size_pt)
    run.font.bold = bool(bold)
    run.font.color.rgb = color
    run.font.name = font_name
    rPr = run._r.get_or_add_rPr()
    rPr.set("lang", lang)
    rPr.set("dirty", "0")
    for tag in ("a:latin", "a:ea", "a:cs"):
        el = rPr.find(qn(tag))
        if el is None:
            el = etree.SubElement(rPr, qn(tag))
        el.set("typeface", font_name)


def add_canonical_para(tf, bid, size_pt, color, bold_override=None,
                       line_spacing=1.18, space_before=0, space_after=0,
                       align=PP_ALIGN.LEFT, bullet=False, first_para=False):
    b = BLOCKS[bid]
    p = tf.paragraphs[0] if first_para else tf.add_paragraph()
    p.alignment = align
    p.line_spacing = line_spacing
    if space_before:
        p.space_before = Pt(space_before)
    if space_after:
        p.space_after = Pt(space_after)

    if bullet:
        pPr = p._p.get_or_add_pPr()
        pPr.set("marL", "274320")   # 0.30 in
        pPr.set("indent", "-274320")
        for old in list(pPr):
            if old.tag in (qn("a:buNone"), qn("a:buChar"), qn("a:buClr"), qn("a:buSzPct"), qn("a:buFont")):
                pPr.remove(old)
        buClr = etree.SubElement(pPr, qn("a:buClr"))
        srgb = etree.SubElement(buClr, qn("a:srgbClr"))
        srgb.set("val", "B8892E")
        buSz = etree.SubElement(pPr, qn("a:buSzPct"))
        buSz.set("val", "105000")
        buFont = etree.SubElement(pPr, qn("a:buFont"))
        buFont.set("typeface", "Arial")
        buChar = etree.SubElement(pPr, qn("a:buChar"))
        buChar.set("char", "•")

    for rinfo in b["runs"]:
        run = p.add_run()
        run.text = rinfo["text"]
        is_bold = rinfo["bold"] if bold_override is None else bold_override
        set_run_fonts(run, rinfo["script"], is_bold, size_pt, color)
    return p


def add_en_para(tf, text, size_pt, color, bold=False, italic=False,
                align=PP_ALIGN.LEFT, line_spacing=1.15, first_para=False):
    p = tf.paragraphs[0] if first_para else tf.add_paragraph()
    p.alignment = align
    p.line_spacing = line_spacing
    run = p.add_run()
    run.text = text
    run.font.italic = italic
    set_run_fonts(run, "en", bold, size_pt, color)
    return p


def init_textbox(slide, x, y, w, h, margins=(0, 0, 0, 0), anchor=MSO_ANCHOR.TOP):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = anchor
    l, r, t, b = margins
    tf.margin_left = Inches(l)
    tf.margin_right = Inches(r)
    tf.margin_top = Inches(t)
    tf.margin_bottom = Inches(b)
    # Force explicit <a:noAutofit/>
    bodyPr = tf._txBody.find(qn("a:bodyPr"))
    for ch in list(bodyPr):
        if ch.tag in (qn("a:normAutofit"), qn("a:spAutoFit"), qn("a:noAutofit")):
            bodyPr.remove(ch)
    etree.SubElement(bodyPr, qn("a:noAutofit"))
    return tb, tf


def set_slide_bg(slide, color):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, x, y, w, h, fill_color=None, line_color=None, line_pt=1.0, rounded=False, radius=0.04):
    st = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(st, Inches(x), Inches(y), Inches(w), Inches(h))
    if rounded and len(shp.adjustments) > 0:
        shp.adjustments[0] = radius
    if fill_color is not None:
        shp.fill.solid()
        shp.fill.fore_color.rgb = fill_color
    else:
        shp.fill.background()
    if line_color is not None:
        shp.line.color.rgb = line_color
        shp.line.width = Pt(line_pt)
    else:
        shp.line.fill.background()
    shp.shadow.inherit = False
    return shp


def add_check_badge(slide, cx, cy, size=0.28):
    """Native PowerPoint vector green check badge (circle + crisp white checkmark)."""
    circ = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(cx), Inches(cy), Inches(size), Inches(size))
    circ.fill.solid()
    circ.fill.fore_color.rgb = C_GREEN
    circ.line.fill.background()
    circ.shadow.inherit = False

    # Build checkmark freeform relative to box
    fb = slide.shapes.build_freeform(Inches(cx + size * 0.24), Inches(cy + size * 0.52))
    fb.add_line_segments([
        (Inches(cx + size * 0.43), Inches(cy + size * 0.72)),
        (Inches(cx + size * 0.77), Inches(cy + size * 0.31)),
        (Inches(cx + size * 0.69), Inches(cy + size * 0.23)),
        (Inches(cx + size * 0.43), Inches(cy + size * 0.56)),
        (Inches(cx + size * 0.31), Inches(cy + size * 0.44)),
    ], close=True)
    chk = fb.convert_to_shape()
    chk.fill.solid()
    chk.fill.fore_color.rgb = C_WHITE
    chk.line.fill.background()
    chk.shadow.inherit = False
    return [circ, chk]


def add_cross_badge(slide, cx, cy, size=0.28):
    """Native PowerPoint vector red cross badge (circle + crisp white X)."""
    circ = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(cx), Inches(cy), Inches(size), Inches(size))
    circ.fill.solid()
    circ.fill.fore_color.rgb = C_RED
    circ.line.fill.background()
    circ.shadow.inherit = False

    shp_x = slide.shapes.add_shape(
        MSO_SHAPE.MATH_MULTIPLY,
        Inches(cx + size * 0.19), Inches(cy + size * 0.19),
        Inches(size * 0.62), Inches(size * 0.62),
    )
    shp_x.fill.solid()
    shp_x.fill.fore_color.rgb = C_WHITE
    shp_x.line.fill.background()
    shp_x.shadow.inherit = False
    return [circ, shp_x]


def add_ornament_divider(slide, cx, cy, width=4.0, color=C_GOLD):
    """Subtle heritage thin gold rule with centered rotated diamond."""
    half = (width - 0.22) / 2.0
    add_rect(slide, cx - width / 2.0, cy + 0.045, half, 0.015, fill_color=color)
    add_rect(slide, cx + 0.11, cy + 0.045, half, 0.015, fill_color=color)
    dia = slide.shapes.add_shape(MSO_SHAPE.DIAMOND, Inches(cx - 0.065), Inches(cy - 0.01), Inches(0.13), Inches(0.13))
    dia.fill.solid()
    dia.fill.fore_color.rgb = color
    dia.line.fill.background()
    dia.shadow.inherit = False


def add_framed_logo(slide, x, y, size):
    badge = add_rect(slide, x, y, size, size, fill_color=C_WHITE, line_color=C_GOLD, line_pt=1.0, rounded=True, radius=0.10)
    pad = size * 0.07
    pic = slide.shapes.add_picture(ASSETS["logo"], Inches(x + pad), Inches(y + pad), Inches(size - 2 * pad), Inches(size - 2 * pad))
    return [badge, pic]


def add_framed_photo(slide, img_path, x, y, w, h):
    frame = add_rect(slide, x - 0.08, y - 0.08, w + 0.16, h + 0.16,
                     fill_color=C_WHITE, line_color=C_GOLD, line_pt=1.2, rounded=True, radius=0.04)
    pic = slide.shapes.add_picture(img_path, Inches(x), Inches(y), Inches(w), Inches(h))
    return [frame, pic]


def style_table_cell(cell, bid, size_pt, color, fill_color, bold_override=None,
                     margins=(0.12, 0.12, 0.08, 0.08), anchor=MSO_ANCHOR.MIDDLE,
                     align=PP_ALIGN.LEFT, border_hex="DFCFAF", border_pt=0.75,
                     top_border_hex=None, top_border_pt=None,
                     bottom_border_hex=None, bottom_border_pt=None):
    cell.fill.solid()
    cell.fill.fore_color.rgb = fill_color
    cell.vertical_anchor = anchor
    ml, mr, mt, mb = margins
    cell.margin_left = Inches(ml)
    cell.margin_right = Inches(mr)
    cell.margin_top = Inches(mt)
    cell.margin_bottom = Inches(mb)

    tf = cell.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    bodyPr = tf._txBody.find(qn("a:bodyPr"))
    for ch in list(bodyPr):
        if ch.tag in (qn("a:normAutofit"), qn("a:spAutoFit"), qn("a:noAutofit")):
            bodyPr.remove(ch)
    etree.SubElement(bodyPr, qn("a:noAutofit"))

    if bid is not None:
        add_canonical_para(tf, bid, size_pt, color, bold_override=bold_override,
                           line_spacing=1.15, align=align, first_para=True)

    # Set clean cell borders
    tcPr = cell._tc.get_or_add_tcPr()
    for btag in ("a:lnL", "a:lnR", "a:lnT", "a:lnB"):
        old = tcPr.find(qn(btag))
        if old is not None:
            tcPr.remove(old)
    for btag, bhex, bpt in [
        ("a:lnL", border_hex, border_pt),
        ("a:lnR", border_hex, border_pt),
        ("a:lnT", top_border_hex or border_hex, top_border_pt or border_pt),
        ("a:lnB", bottom_border_hex or border_hex, bottom_border_pt or border_pt),
    ]:
        w_emu = int(bpt * 12700)
        ln = parse_xml(
            f'<{btag} {nsdecls("a")} w="{w_emu}" cap="flat" cmpd="sng" algn="ctr">'
            f'<a:solidFill><a:srgbClr val="{bhex}"/></a:solidFill>'
            f'</{btag}>'
        )
        tcPr.append(ln)


# ---------------------------------------------------------------------------
# Content Slide Chrome & Footer
# ---------------------------------------------------------------------------
def add_content_chrome(slide, pdf_page, split_label=None, breadcrumb=None, is_hero_slide=False):
    set_slide_bg(slide, C_CREAM)
    if not is_hero_slide:
        add_rect(slide, 0.0, 0.0, 13.3333, 0.065, fill_color=C_MAROON)
        add_rect(slide, 0.0, 0.065, 13.3333, 0.020, fill_color=C_GOLD)

    if breadcrumb:
        _, tf = init_textbox(slide, 0.60, 0.20, 12.13, 0.34)
        add_en_para(tf, breadcrumb, 10.5, C_GOLD_TEXT, bold=True, first_para=True)

    # Footer separator & content
    add_rect(slide, 0.60, 6.97, 12.133, 0.015, fill_color=C_BORDER_WARM)
    add_framed_logo(slide, 0.60, 7.04, 0.36)

    _, tf_left = init_textbox(slide, 1.05, 7.07, 8.20, 0.30, anchor=MSO_ANCHOR.MIDDLE)
    add_canonical_para(tf_left, f"p{pdf_page}.footer.title", 10.0, C_INK_MUTED, first_para=True)

    _, tf_right = init_textbox(slide, 9.40, 7.07, 3.33, 0.30, anchor=MSO_ANCHOR.MIDDLE)
    p = add_canonical_para(tf_right, f"p{pdf_page}.footer.page", 10.0, C_INK_MUTED,
                           align=PP_ALIGN.RIGHT, first_para=True)
    if split_label:
        run = p.add_run()
        run.text = f"   ·   {split_label}"
        set_run_fonts(run, "en", True, 10.0, C_GOLD_TEXT)


def add_section_heading(slide, bid, x=0.60, y=0.20, w=12.13, size_pt=21.5):
    tb, tf = init_textbox(slide, x, y, w, 0.96, anchor=MSO_ANCHOR.TOP)
    add_canonical_para(tf, bid, size_pt, C_MAROON, line_spacing=1.15, first_para=True)
    lines = estimate_lines(BLOCKS[bid]["runs"], w, size_pt)
    bar_y = y + (0.46 if lines == 1 else 0.86)
    rule = add_rect(slide, x, bar_y, 2.20, 0.035, fill_color=C_GOLD)
    return [tb, rule], bar_y + 0.08


# ---------------------------------------------------------------------------
# Slide Timing, Animations & Transitions (OOXML)
# ---------------------------------------------------------------------------
def apply_transition(slide, transition_type="fade", dur_ms=700, adv_click=True, adv_tm_ms=None):
    """Add PowerPoint 2010+ <mc:AlternateContent> transition or bare advTm."""
    sld = slide._element
    for ch in list(sld):
        if ch.tag in (qn("p:transition"), f"{{{NS_MC}}}AlternateContent"):
            sld.remove(ch)

    clk_attr = ' advClick="1"' if adv_click else ' advClick="0"'
    tm_attr = f' advTm="{int(adv_tm_ms)}"' if adv_tm_ms is not None else ""

    if transition_type == "none":
        if adv_tm_ms is not None or not adv_click:
            el = parse_xml(f'<p:transition {nsdecls("p")}{clk_attr}{tm_attr}/>')
            insert_after_clrMapOvr(sld, el)
        return

    inner = '<p:fade thruBlk="1"/>' if transition_type == "fade_black" else '<p:fade/>'
    spd = "fast" if dur_ms <= 500 else "med"
    xml_str = (
        f'<mc:AlternateContent xmlns:mc="{NS_MC}">'
        f'<mc:Choice xmlns:p14="{NS_P14}" Requires="p14">'
        f'<p:transition {nsdecls("p")} spd="{spd}" p14:dur="{int(dur_ms)}"{clk_attr}{tm_attr}>{inner}</p:transition>'
        f'</mc:Choice>'
        f'<mc:Fallback>'
        f'<p:transition {nsdecls("p")} spd="{spd}"{clk_attr}{tm_attr}>{inner}</p:transition>'
        f'</mc:Fallback>'
        f'</mc:AlternateContent>'
    )
    insert_after_clrMapOvr(sld, parse_xml(xml_str))


def insert_after_clrMapOvr(sld, el):
    timing = sld.find(qn("p:timing"))
    if timing is not None:
        sld.insert(list(sld).index(timing), el)
    else:
        sld.append(el)


def apply_video_autoplay(slide, movie_shape, duration_ms):
    """Replace python-pptx default on-click timing with PowerPoint automatic playFrom(0.0) & vol=100000."""
    spid = str(movie_shape.shape_id)
    sld = slide._element
    old_t = sld.find(qn("p:timing"))
    if old_t is not None:
        sld.remove(old_t)

    timing_xml = f"""
<p:timing {nsdecls("p")}>
  <p:tnLst>
    <p:par>
      <p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot">
        <p:childTnLst>
          <p:seq concurrent="1" nextAc="seek">
            <p:cTn id="2" dur="indefinite" nodeType="mainSeq">
              <p:childTnLst>
                <p:par>
                  <p:cTn id="3" fill="hold">
                    <p:stCondLst>
                      <p:cond delay="indefinite"/>
                      <p:cond evt="onBegin" delay="0">
                        <p:tn val="2"/>
                      </p:cond>
                    </p:stCondLst>
                    <p:childTnLst>
                      <p:par>
                        <p:cTn id="4" fill="hold">
                          <p:stCondLst>
                            <p:cond delay="0"/>
                          </p:stCondLst>
                          <p:childTnLst>
                            <p:par>
                              <p:cTn id="5" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="withEffect">
                                <p:stCondLst>
                                  <p:cond delay="0"/>
                                </p:stCondLst>
                                <p:childTnLst>
                                  <p:cmd type="call" cmd="playFrom(0.0)">
                                    <p:cBhvr>
                                      <p:cTn id="6" dur="{int(duration_ms)}" fill="hold"/>
                                      <p:tgtEl>
                                        <p:spTgt spid="{spid}"/>
                                      </p:tgtEl>
                                    </p:cBhvr>
                                  </p:cmd>
                                </p:childTnLst>
                              </p:cTn>
                            </p:par>
                          </p:childTnLst>
                        </p:cTn>
                      </p:par>
                    </p:childTnLst>
                  </p:cTn>
                </p:par>
              </p:childTnLst>
            </p:cTn>
            <p:prevCondLst>
              <p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond>
            </p:prevCondLst>
            <p:nextCondLst>
              <p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond>
            </p:nextCondLst>
          </p:seq>
          <p:video>
            <p:cMediaNode vol="100000" showWhenStopped="1" numSld="1">
              <p:cTn id="7" fill="hold" display="0">
                <p:stCondLst><p:cond delay="indefinite"/></p:stCondLst>
              </p:cTn>
              <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
            </p:cMediaNode>
          </p:video>
        </p:childTnLst>
      </p:cTn>
    </p:par>
  </p:tnLst>
</p:timing>
"""
    sld.append(parse_xml(timing_xml))


def apply_fade_animations(slide, anim_groups):
    """
    Apply restrained whole-shape Fade entrance animations in strict reading order.
    anim_groups: list of (list_of_shapes, delay_ms)
    """
    if not anim_groups:
        return
    sld = slide._element
    old_t = sld.find(qn("p:timing"))
    if old_t is not None:
        sld.remove(old_t)

    next_id = 3
    pars = []
    blds = []
    grp_idx = 0

    # Flatten each group as simultaneous shapes at that step's delay
    step_nodes = []
    for shapes, delay_ms in anim_groups:
        for s_idx, shp in enumerate(shapes):
            spid = str(shp.shape_id)
            if grp_idx == 0 and s_idx == 0:
                pass
            # All items run inside mainSeq automatically (withEffect) staggered by delay_ms
            c4_id = next_id; next_id += 1
            c5_id = next_id; next_id += 1
            c6_id = next_id; next_id += 1
            c7_id = next_id; next_id += 1
            step_nodes.append(f"""
<p:par>
  <p:cTn id="{c4_id}" fill="hold">
    <p:stCondLst><p:cond delay="0"/></p:stCondLst>
    <p:childTnLst>
      <p:par>
        <p:cTn id="{c5_id}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="{grp_idx}" nodeType="withEffect">
          <p:stCondLst><p:cond delay="{int(delay_ms)}"/></p:stCondLst>
          <p:childTnLst>
            <p:set>
              <p:cBhvr>
                <p:cTn id="{c6_id}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>
                <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
                <p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>
              </p:cBhvr>
              <p:to><p:strVal val="visible"/></p:to>
            </p:set>
            <p:animEffect transition="in" filter="fade">
              <p:cBhvr>
                <p:cTn id="{c7_id}" dur="500"/>
                <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
              </p:cBhvr>
            </p:animEffect>
          </p:childTnLst>
        </p:cTn>
      </p:par>
    </p:childTnLst>
  </p:cTn>
</p:par>""")
            blds.append(f'<p:bldP spid="{spid}" grpId="{grp_idx}"/>')
            grp_idx += 1

    outer_id = next_id
    timing_xml = f"""
<p:timing {nsdecls("p")}>
  <p:tnLst>
    <p:par>
      <p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot">
        <p:childTnLst>
          <p:seq concurrent="1" nextAc="seek">
            <p:cTn id="2" dur="indefinite" nodeType="mainSeq">
              <p:childTnLst>
                <p:par>
                  <p:cTn id="{outer_id}" fill="hold">
                    <p:stCondLst>
                      <p:cond delay="indefinite"/>
                      <p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond>
                    </p:stCondLst>
                    <p:childTnLst>
                      {''.join(step_nodes)}
                    </p:childTnLst>
                  </p:cTn>
                </p:par>
              </p:childTnLst>
            </p:cTn>
            <p:prevCondLst>
              <p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond>
            </p:prevCondLst>
            <p:nextCondLst>
              <p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond>
            </p:nextCondLst>
          </p:seq>
        </p:childTnLst>
      </p:cTn>
    </p:par>
  </p:tnLst>
  <p:bldLst>{''.join(blds)}</p:bldLst>
</p:timing>"""
    sld.append(parse_xml(timing_xml))


# ---------------------------------------------------------------------------
# Slide Builders (returning total_tamil_lines for AutoRun formula)
# ---------------------------------------------------------------------------
def build_video_slide(prs, video_key, poster_key, trans_type="none", trans_ms=0):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide, C_BLACK)
    # 848x478 uniform scale to 7.5 in height -> 13.3054 in wide, centered horizontally
    w_in = 7.5 * 848.0 / 478.0
    x_in = (13.3333 - w_in) / 2.0
    mov = slide.shapes.add_movie(
        ASSETS[video_key],
        Inches(x_in), Inches(0.0), Inches(w_in), Inches(7.5),
        poster_frame_image=ASSETS[poster_key],
        mime_type="video/mp4",
    )
    apply_video_autoplay(slide, mov, 10027)
    apply_transition(slide, transition_type=trans_type, dur_ms=trans_ms, adv_click=True, adv_tm_ms=10200)
    return slide, 0


def build_p1_s1(prs):
    """PDF Page 1 of 6 (1/3): Hero Cover + TOC Heading & Rows 1–2."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_content_chrome(slide, 1, split_label="1/3", is_hero_slide=True)

    # Dark warm wood hero band
    hero_h = 2.28
    add_rect(slide, 0.0, 0.0, 13.3333, hero_h, fill_color=C_DARK_WOOD)
    add_rect(slide, 0.0, hero_h, 13.3333, 0.045, fill_color=C_GOLD)

    add_framed_logo(slide, 11.02, 0.26, 1.72)

    tb_k, tf_k = init_textbox(slide, 0.60, 0.16, 10.15, 0.28)
    add_canonical_para(tf_k, "p1.kicker", 12.0, C_GOLD_LIGHT, first_para=True)

    # Width 8.6 in balances title neatly into 2 lines like the PDF
    tb_t, tf_t = init_textbox(slide, 0.60, 0.44, 8.60, 0.90)
    add_canonical_para(tf_t, "p1.title", 24.0, C_IVORY, line_spacing=1.14, first_para=True)

    tb_s, tf_s = init_textbox(slide, 0.60, 1.38, 10.20, 0.82)
    add_canonical_para(tf_s, "p1.subtitle", 20.0, C_SUB_IVORY, line_spacing=1.14, first_para=True)

    # TOC Heading
    tb_th, tf_th = init_textbox(slide, 0.60, 2.42, 12.13, 0.42)
    add_canonical_para(tf_th, "p1.toc.heading", 21.0, C_MAROON, first_para=True)

    # Native Table: Header + Rows 1 & 2
    tbl_shape = slide.shapes.add_table(3, 3, Inches(0.60), Inches(2.90), Inches(12.13), Inches(3.82))
    tbl = tbl_shape.table
    tbl.columns[0].width = Inches(1.12)
    tbl.columns[1].width = Inches(4.65)
    tbl.columns[2].width = Inches(6.36)

    tbl.rows[0].height = Inches(0.48)
    tbl.rows[1].height = Inches(1.67)
    tbl.rows[2].height = Inches(1.67)

    style_table_cell(tbl.cell(0, 0), "p1.toc.h.c1", 20.0, C_MAROON, C_SAND_HDR, margins=(0.06, 0.06, 0.08, 0.08), align=PP_ALIGN.CENTER, bottom_border_hex="B8892E", bottom_border_pt=1.5)
    style_table_cell(tbl.cell(0, 1), "p1.toc.h.c2", 20.0, C_MAROON, C_SAND_HDR, bottom_border_hex="B8892E", bottom_border_pt=1.5)
    style_table_cell(tbl.cell(0, 2), "p1.toc.h.c3", 20.0, C_MAROON, C_SAND_HDR, bottom_border_hex="B8892E", bottom_border_pt=1.5)

    for r_i, row_num in enumerate([1, 2], start=1):
        bg = C_WHITE if r_i % 2 == 1 else C_ROW_ALT
        style_table_cell(tbl.cell(r_i, 0), f"p1.toc.r{row_num}.c1", 20.0, C_GOLD_TEXT, bg, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.TOP, margins=(0.06, 0.06, 0.08, 0.06))
        style_table_cell(tbl.cell(r_i, 1), f"p1.toc.r{row_num}.c2", 20.0, C_INK, bg, anchor=MSO_ANCHOR.TOP, margins=(0.12, 0.10, 0.08, 0.06))
        style_table_cell(tbl.cell(r_i, 2), f"p1.toc.r{row_num}.c3", 20.0, C_INK, bg, anchor=MSO_ANCHOR.TOP, margins=(0.12, 0.10, 0.08, 0.06))

    apply_transition(slide, transition_type="fade_black", dur_ms=800)
    apply_fade_animations(slide, [
        ([tb_t, tb_s], 0),
        ([tb_th], 200),
        ([tbl_shape], 380),
    ])
    lines = (estimate_lines(BLOCKS["p1.title"]["runs"], 8.6, 24)
             + estimate_lines(BLOCKS["p1.subtitle"]["runs"], 10.2, 20)
             + 1
             + max(estimate_lines(BLOCKS["p1.toc.r1.c2"]["runs"], 4.42, 20), estimate_lines(BLOCKS["p1.toc.r1.c3"]["runs"], 6.14, 20))
             + max(estimate_lines(BLOCKS["p1.toc.r2.c2"]["runs"], 4.42, 20), estimate_lines(BLOCKS["p1.toc.r2.c3"]["runs"], 6.14, 20)))
    return slide, lines


def build_p1_s2(prs):
    """PDF Page 1 of 6 (2/3): TOC Rows 3–5."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_content_chrome(slide, 1, split_label="2/3", breadcrumb="TABLE OF CONTENTS (CONTINUED)")

    tbl_shape = slide.shapes.add_table(3, 3, Inches(0.60), Inches(0.68), Inches(12.13), Inches(4.65))
    tbl = tbl_shape.table
    tbl.columns[0].width = Inches(1.12)
    tbl.columns[1].width = Inches(4.65)
    tbl.columns[2].width = Inches(6.36)

    for r_i, row_num in enumerate([3, 4, 5]):
        tbl.rows[r_i].height = Inches(1.55)
        bg = C_WHITE if row_num % 2 == 1 else C_ROW_ALT
        style_table_cell(tbl.cell(r_i, 0), f"p1.toc.r{row_num}.c1", 20.5, C_GOLD_TEXT, bg, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, margins=(0.06, 0.06, 0.12, 0.12))
        style_table_cell(tbl.cell(r_i, 1), f"p1.toc.r{row_num}.c2", 20.5, C_INK, bg, anchor=MSO_ANCHOR.MIDDLE, margins=(0.14, 0.12, 0.12, 0.12))
        style_table_cell(tbl.cell(r_i, 2), f"p1.toc.r{row_num}.c3", 20.5, C_INK, bg, anchor=MSO_ANCHOR.MIDDLE, margins=(0.14, 0.12, 0.12, 0.12))

    add_ornament_divider(slide, 13.3333 / 2.0, 6.26, width=4.40, color=C_GOLD)

    apply_transition(slide, transition_type="fade", dur_ms=700)
    apply_fade_animations(slide, [
        ([tbl_shape], 0),
    ])
    lines = sum(max(estimate_lines(BLOCKS[f"p1.toc.r{n}.c2"]["runs"], 4.40, 20.5),
                    estimate_lines(BLOCKS[f"p1.toc.r{n}.c3"]["runs"], 6.10, 20.5)) for n in (3, 4, 5))
    return slide, lines


def build_p1_s3(prs):
    """PDF Page 1 of 6 (3/3): Core Sales Policy Hero Callout."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_content_chrome(slide, 1, split_label="3/3", breadcrumb="CORE SALES POLICY")

    card = add_rect(slide, 0.75, 1.35, 11.83, 4.70, fill_color=C_POLICY_BG, line_color=C_GOLD, line_pt=1.25)
    bar = add_rect(slide, 0.75, 1.35, 0.14, 4.70, fill_color=C_GOLD_DEEP)
    add_ornament_divider(slide, 13.3333 / 2.0, 1.85, width=3.80, color=C_GOLD)

    tb_p, tf_p = init_textbox(slide, 1.25, 2.20, 10.90, 3.45, anchor=MSO_ANCHOR.MIDDLE)
    add_canonical_para(tf_p, "p1.policy", 23.0, C_INK, line_spacing=1.28, first_para=True)

    apply_transition(slide, transition_type="fade", dur_ms=700)
    apply_fade_animations(slide, [
        ([card, bar, tb_p], 0),
    ])
    lines = estimate_lines(BLOCKS["p1.policy"]["runs"], 10.90, 23.0)
    return slide, lines


def build_p2_s1(prs):
    """PDF Page 2 of 6 (1/3): Section 1 Heading + Golden Rules Header & Rows 1–2."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_content_chrome(slide, 2, split_label="1/3")

    h_shapes, next_y = add_section_heading(slide, "p2.sec1.heading", y=0.18, size_pt=21.5)

    # Native 3x2 table (header + rows 1 & 2)
    tbl_y = next_y + 0.06
    tbl_h = 6.82 - tbl_y
    tbl_shape = slide.shapes.add_table(3, 2, Inches(0.60), Inches(tbl_y), Inches(12.13), Inches(tbl_h))
    tbl = tbl_shape.table
    tbl.columns[0].width = Inches(6.065)
    tbl.columns[1].width = Inches(6.065)
    tbl.rows[0].height = Inches(0.64)
    row_h = (tbl_h - 0.64) / 2.0
    tbl.rows[1].height = Inches(row_h)
    tbl.rows[2].height = Inches(row_h)

    style_table_cell(tbl.cell(0, 0), "p2.table1.h.c1", 20.0, C_GREEN_TEXT, C_GREEN_TINT,
                     margins=(0.56, 0.14, 0.06, 0.06), top_border_hex="2E6B4B", top_border_pt=2.5,
                     bottom_border_hex="2E6B4B", bottom_border_pt=1.2)
    style_table_cell(tbl.cell(0, 1), "p2.table1.h.c2", 20.0, C_RED_TEXT, C_RED_TINT,
                     margins=(0.56, 0.14, 0.06, 0.06), top_border_hex="A63A32", top_border_pt=2.5,
                     bottom_border_hex="A63A32", bottom_border_pt=1.2)

    for r_i, row_num in enumerate([1, 2], start=1):
        bg = C_WHITE if r_i % 2 == 1 else C_ROW_ALT
        style_table_cell(tbl.cell(r_i, 0), f"p2.table1.r{row_num}.c1", 20.0, C_INK, bg, anchor=MSO_ANCHOR.TOP, margins=(0.16, 0.14, 0.10, 0.08))
        style_table_cell(tbl.cell(r_i, 1), f"p2.table1.r{row_num}.c2", 20.0, C_INK, bg, anchor=MSO_ANCHOR.TOP, margins=(0.16, 0.14, 0.10, 0.08))

    # Place crisp vector check / cross badges on header cells AFTER table so they sit above
    b_chk = add_check_badge(slide, 0.78, tbl_y + 0.18, 0.28)
    b_crs = add_cross_badge(slide, 0.60 + 6.065 + 0.18, tbl_y + 0.18, 0.28)

    apply_transition(slide, transition_type="fade", dur_ms=700)
    apply_fade_animations(slide, [
        (h_shapes, 0),
        ([tbl_shape] + b_chk + b_crs, 220),
    ])
    lines = 2 + sum(max(estimate_lines(BLOCKS[f"p2.table1.r{n}.c1"]["runs"], 5.75, 20),
                        estimate_lines(BLOCKS[f"p2.table1.r{n}.c2"]["runs"], 5.75, 20)) for n in (1, 2))
    return slide, lines


def build_p2_s2(prs):
    """PDF Page 2 of 6 (2/3): Golden Rules Rows 3–4."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_content_chrome(slide, 2, split_label="2/3", breadcrumb="SECTION 1 · GOLDEN RULES (WHAT TO SAY & WHAT NOT TO SAY) — CONTINUED")

    # English header bar (no duplicate Tamil)
    hdr_l = add_rect(slide, 0.60, 0.66, 6.065, 0.48, fill_color=C_GREEN_TINT, line_color=C_BORDER_WARM, line_pt=0.75)
    add_rect(slide, 0.60, 0.66, 6.065, 0.045, fill_color=C_GREEN)
    b_chk = add_check_badge(slide, 0.78, 0.76, 0.28)
    tb_hl, tf_hl = init_textbox(slide, 1.15, 0.72, 5.40, 0.38, anchor=MSO_ANCHOR.MIDDLE)
    add_en_para(tf_hl, "WHAT TO SAY", 14.0, C_GREEN_TEXT, bold=True, first_para=True)

    hdr_r = add_rect(slide, 6.665, 0.66, 6.065, 0.48, fill_color=C_RED_TINT, line_color=C_BORDER_WARM, line_pt=0.75)
    add_rect(slide, 6.665, 0.66, 6.065, 0.045, fill_color=C_RED)
    b_crs = add_cross_badge(slide, 6.845, 0.76, 0.28)
    tb_hr, tf_hr = init_textbox(slide, 7.215, 0.72, 5.40, 0.38, anchor=MSO_ANCHOR.MIDDLE)
    add_en_para(tf_hr, "WHAT NOT TO SAY", 14.0, C_RED_TEXT, bold=True, first_para=True)

    tbl_shape = slide.shapes.add_table(2, 2, Inches(0.60), Inches(1.22), Inches(12.13), Inches(5.30))
    tbl = tbl_shape.table
    tbl.columns[0].width = Inches(6.065)
    tbl.columns[1].width = Inches(6.065)
    tbl.rows[0].height = Inches(2.55)
    tbl.rows[1].height = Inches(2.75)

    for r_i, row_num in enumerate([3, 4]):
        bg = C_WHITE if r_i % 2 == 0 else C_ROW_ALT
        style_table_cell(tbl.cell(r_i, 0), f"p2.table1.r{row_num}.c1", 21.0, C_INK, bg, anchor=MSO_ANCHOR.TOP, margins=(0.18, 0.16, 0.16, 0.14))
        style_table_cell(tbl.cell(r_i, 1), f"p2.table1.r{row_num}.c2", 21.0, C_INK, bg, anchor=MSO_ANCHOR.TOP, margins=(0.18, 0.16, 0.16, 0.14))

    apply_transition(slide, transition_type="fade", dur_ms=700)
    apply_fade_animations(slide, [
        ([hdr_l, hdr_r, tb_hl, tb_hr] + b_chk + b_crs, 0),
        ([tbl_shape], 180),
    ])
    lines = sum(max(estimate_lines(BLOCKS[f"p2.table1.r{n}.c1"]["runs"], 5.72, 21),
                    estimate_lines(BLOCKS[f"p2.table1.r{n}.c2"]["runs"], 5.72, 21)) for n in (3, 4))
    return slide, lines


def build_qa_dual_slide(prs, pdf_page, split_label, sec_bid, q_bid, dont_bid, say_bid,
                        breadcrumb=None, dont_w=5.35, say_pt=20.0):
    """Q&A layout with side-by-side ❌ Don't Say and ✅ Say cards."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_content_chrome(slide, pdf_page, split_label=split_label, breadcrumb=breadcrumb)

    anim_groups = []
    if sec_bid:
        h_shapes, next_y = add_section_heading(slide, sec_bid, y=0.20, size_pt=22.0)
        anim_groups.append((h_shapes, 0))
        q_y = next_y + 0.08
    else:
        q_y = 0.68

    q_lines = estimate_lines(BLOCKS[q_bid]["runs"], 11.75, 21.5)
    q_h = 0.68 if q_lines == 1 else 1.00
    q_bg = add_rect(slide, 0.60, q_y, 12.13, q_h, fill_color=C_SAND, line_color=C_BORDER_WARM, line_pt=0.75)
    q_bar = add_rect(slide, 0.60, q_y, 0.10, q_h, fill_color=C_MAROON)
    tb_q, tf_q = init_textbox(slide, 0.85, q_y + 0.04, 11.75, q_h - 0.08, anchor=MSO_ANCHOR.MIDDLE)
    add_canonical_para(tf_q, q_bid, 21.5, C_MAROON, line_spacing=1.15, first_para=True)
    anim_groups.append(([q_bg, q_bar, tb_q], 160 if sec_bid else 0))

    cards_y = q_y + q_h + 0.18
    cards_h = 6.80 - cards_y
    gap = 0.25
    say_w = 12.13 - dont_w - gap
    say_x = 0.60 + dont_w + gap

    # Left: Don't Say ❌
    d_bg = add_rect(slide, 0.60, cards_y, dont_w, cards_h, fill_color=C_RED_TINT, line_color=RGBColor(0xE2, 0xBE, 0xBC), line_pt=1.0)
    d_top = add_rect(slide, 0.60, cards_y, dont_w, 0.06, fill_color=C_RED)
    b_crs = add_cross_badge(slide, 0.82, cards_y + 0.22, 0.30)
    tb_d, tf_d = init_textbox(slide, 0.82, cards_y + 0.64, dont_w - 0.44, cards_h - 0.80)
    add_canonical_para(tf_d, dont_bid, 20.5, C_RED_TEXT, line_spacing=1.18, first_para=True)

    # Right: Say ✅
    s_bg = add_rect(slide, say_x, cards_y, say_w, cards_h, fill_color=C_GREEN_TINT, line_color=RGBColor(0xBE, 0xD7, 0xC6), line_pt=1.0)
    s_top = add_rect(slide, say_x, cards_y, say_w, 0.06, fill_color=C_GREEN)
    b_chk = add_check_badge(slide, say_x + 0.22, cards_y + 0.22, 0.30)
    tb_s, tf_s = init_textbox(slide, say_x + 0.22, cards_y + 0.64, say_w - 0.44, cards_h - 0.80)
    add_canonical_para(tf_s, say_bid, say_pt, C_INK, line_spacing=1.16, first_para=True)

    anim_groups.append(([d_bg, d_top, tb_d] + b_crs, 340 if sec_bid else 180))
    anim_groups.append(([s_bg, s_top, tb_s] + b_chk, 500 if sec_bid else 340))

    apply_transition(slide, transition_type="fade", dur_ms=700)
    apply_fade_animations(slide, anim_groups)
    lines = ( (2 if sec_bid else 0) + q_lines
             + estimate_lines(BLOCKS[dont_bid]["runs"], dont_w - 0.44, 20.5)
             + estimate_lines(BLOCKS[say_bid]["runs"], say_w - 0.44, say_pt))
    return slide, lines


def build_qa_single_slide(prs, pdf_page, split_label, sec_bid, q_bid, say_bid,
                          breadcrumb=None, say_pt=22.0):
    """Q&A layout with single full-width ✅ Say card."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_content_chrome(slide, pdf_page, split_label=split_label, breadcrumb=breadcrumb)

    anim_groups = []
    if sec_bid:
        h_shapes, next_y = add_section_heading(slide, sec_bid, y=0.20, size_pt=22.0)
        anim_groups.append((h_shapes, 0))
        q_y = next_y + 0.10
    else:
        q_y = 0.72

    q_lines = estimate_lines(BLOCKS[q_bid]["runs"], 11.75, 22.0)
    q_h = 0.72 if q_lines == 1 else 1.04
    q_bg = add_rect(slide, 0.60, q_y, 12.13, q_h, fill_color=C_SAND, line_color=C_BORDER_WARM, line_pt=0.75)
    q_bar = add_rect(slide, 0.60, q_y, 0.10, q_h, fill_color=C_MAROON)
    tb_q, tf_q = init_textbox(slide, 0.85, q_y + 0.04, 11.75, q_h - 0.08, anchor=MSO_ANCHOR.MIDDLE)
    add_canonical_para(tf_q, q_bid, 22.0, C_MAROON, line_spacing=1.15, first_para=True)
    anim_groups.append(([q_bg, q_bar, tb_q], 160 if sec_bid else 0))

    ans_y = q_y + q_h + 0.20
    ans_h = min(4.60, 6.76 - ans_y)
    s_bg = add_rect(slide, 0.60, ans_y, 12.13, ans_h, fill_color=C_WHITE, line_color=RGBColor(0xC8, 0xDD, 0xCE), line_pt=1.0)
    s_bar = add_rect(slide, 0.60, ans_y, 0.11, ans_h, fill_color=C_GREEN)
    b_chk = add_check_badge(slide, 0.90, ans_y + 0.28, 0.32)
    tb_s, tf_s = init_textbox(slide, 1.38, ans_y + 0.22, 11.10, ans_h - 0.42, anchor=MSO_ANCHOR.TOP)
    add_canonical_para(tf_s, say_bid, say_pt, C_INK, line_spacing=1.20, first_para=True)
    anim_groups.append(([s_bg, s_bar, tb_s] + b_chk, 340 if sec_bid else 180))

    apply_transition(slide, transition_type="fade", dur_ms=700)
    apply_fade_animations(slide, anim_groups)
    lines = (2 if sec_bid else 0) + q_lines + estimate_lines(BLOCKS[say_bid]["runs"], 11.10, say_pt)
    return slide, lines


def build_p4_s2_table(prs):
    """PDF Page 4 of 6 (2/3): Bead Size Comparison Table + proportional decorative bead scale."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_content_chrome(slide, 4, split_label="2/3", breadcrumb="SECTION 3 · BEAD SIZE COMPARISON (6MM / 7MM / 8MM)")

    # Subtle decorative proportional bead scale bar (purely visual 6:7:8 ratio, no extra text)
    scale_bg = add_rect(slide, 0.60, 0.68, 12.13, 0.72, fill_color=C_SAND, line_color=C_BORDER_WARM, line_pt=0.75, rounded=True, radius=0.05)
    scale_shapes = [scale_bg]
    # Draw 3 proportional bead silhouettes + crisp Georgia labels
    specs = [("6mm", 0.24, 2.35), ("7mm", 0.28, 6.20), ("8mm", 0.32, 10.05)]
    for lbl, d, x0 in specs:
        cy = 0.68 + (0.72 - d) / 2.0
        bead = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x0), Inches(cy), Inches(d), Inches(d))
        bead.fill.solid()
        bead.fill.fore_color.rgb = C_MAROON
        bead.line.color.rgb = C_GOLD
        bead.line.width = Pt(1.25)
        bead.shadow.inherit = False
        tb, tf = init_textbox(slide, x0 + d + 0.14, 0.84, 1.20, 0.38, anchor=MSO_ANCHOR.MIDDLE)
        add_en_para(tf, lbl, 14.0, C_MAROON, bold=True, first_para=True)
        scale_shapes.extend([bead, tb])

    tbl_shape = slide.shapes.add_table(4, 4, Inches(0.60), Inches(1.58), Inches(12.13), Inches(5.05))
    tbl = tbl_shape.table
    tbl.columns[0].width = Inches(1.45)
    tbl.columns[1].width = Inches(2.45)
    tbl.columns[2].width = Inches(3.85)
    tbl.columns[3].width = Inches(4.38)
    tbl.rows[0].height = Inches(0.75)
    tbl.rows[1].height = Inches(1.48)
    tbl.rows[2].height = Inches(1.41)
    tbl.rows[3].height = Inches(1.41)

    for c_i in range(1, 5):
        al = PP_ALIGN.CENTER if c_i == 1 else PP_ALIGN.LEFT
        style_table_cell(tbl.cell(0, c_i - 1), f"p4.size_table.h.c{c_i}", 20.0, C_MAROON, C_SAND_HDR,
                         align=al, bottom_border_hex="B8892E", bottom_border_pt=1.5)

    for r_i in range(1, 4):
        bg = C_WHITE if r_i % 2 == 1 else C_ROW_ALT
        style_table_cell(tbl.cell(r_i, 0), f"p4.size_table.r{r_i}.c1", 21.0, C_MAROON, bg, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        style_table_cell(tbl.cell(r_i, 1), f"p4.size_table.r{r_i}.c2", 20.0, C_INK, bg, anchor=MSO_ANCHOR.MIDDLE)
        style_table_cell(tbl.cell(r_i, 2), f"p4.size_table.r{r_i}.c3", 20.0, C_INK, bg, anchor=MSO_ANCHOR.MIDDLE)
        style_table_cell(tbl.cell(r_i, 3), f"p4.size_table.r{r_i}.c4", 20.0, C_INK, bg, anchor=MSO_ANCHOR.MIDDLE)

    apply_transition(slide, transition_type="fade", dur_ms=700)
    apply_fade_animations(slide, [
        (scale_shapes, 0),
        ([tbl_shape], 180),
    ])
    lines = 2 + sum(max(estimate_lines(BLOCKS[f"p4.size_table.r{n}.c3"]["runs"], 3.6, 20),
                        estimate_lines(BLOCKS[f"p4.size_table.r{n}.c4"]["runs"], 4.1, 20)) for n in (1, 2, 3))
    return slide, lines


def build_product_intro_slide(prs, pdf_page, split_label, sec_bid, head_bid, intro_bid,
                              photo_key, photo_aspect_w_over_h, breadcrumb=None):
    """Product intro card (Karungali on P4 3/3; Spatika on P5 3/3)."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_content_chrome(slide, pdf_page, split_label=split_label, breadcrumb=breadcrumb)

    anim_groups = []
    if sec_bid:
        h_shapes, next_y = add_section_heading(slide, sec_bid, y=0.20, size_pt=22.0)
        anim_groups.append((h_shapes, 0))
        card_y = next_y + 0.12
    else:
        card_y = 0.72

    card_h = 6.72 - card_y
    card = add_rect(slide, 0.60, card_y, 12.13, card_h, fill_color=C_WHITE, line_color=C_BORDER_WARM, line_pt=1.0)
    top_bar = add_rect(slide, 0.60, card_y, 12.13, 0.07, fill_color=C_MAROON)

    # Left text
    text_w = 7.05
    tb_h, tf_h = init_textbox(slide, 0.92, card_y + 0.24, text_w, 0.90)
    add_canonical_para(tf_h, head_bid, 22.5, C_MAROON, line_spacing=1.15, first_para=True)
    h_lines = estimate_lines(BLOCKS[head_bid]["runs"], text_w, 22.5)
    div_y = card_y + (0.76 if h_lines == 1 else 1.14)
    div = add_rect(slide, 0.92, div_y, 2.00, 0.03, fill_color=C_GOLD)

    tb_i, tf_i = init_textbox(slide, 0.92, div_y + 0.18, text_w, card_h - (div_y - card_y) - 0.35)
    add_canonical_para(tf_i, intro_bid, 21.0, C_INK, line_spacing=1.22, first_para=True)

    # Right photo cleanly centered vertically
    max_pw = 4.15
    max_ph = card_h - 0.70
    if max_pw / photo_aspect_w_over_h <= max_ph:
        pw = max_pw
        ph = pw / photo_aspect_w_over_h
    else:
        ph = max_ph
        pw = ph * photo_aspect_w_over_h
    px = 8.28 + (4.15 - pw) / 2.0
    py = card_y + (card_h - ph) / 2.0
    p_shapes = add_framed_photo(slide, ASSETS[photo_key], px, py, pw, ph)

    anim_groups.append(([card, top_bar, tb_h, div, tb_i], 180 if sec_bid else 0))
    anim_groups.append((p_shapes, 360 if sec_bid else 180))

    apply_transition(slide, transition_type="fade", dur_ms=700)
    apply_fade_animations(slide, anim_groups)
    lines = (2 if sec_bid else 0) + h_lines + estimate_lines(BLOCKS[intro_bid]["runs"], text_w, 21.0)
    return slide, lines


def build_product_details_slide(prs, pdf_page, split_label, breadcrumb,
                                b1_bid, b2_bid, note_bid, photo_key, photo_aspect):
    """Product details card (bullets + seller note + photo) for all 4 malas."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_content_chrome(slide, pdf_page, split_label=split_label, breadcrumb=breadcrumb)

    # Left bullet card (generous height 4.65 in so 2 bullets never clip!)
    text_w = 7.75
    b_card = add_rect(slide, 0.60, 0.66, text_w, 4.66, fill_color=C_WHITE, line_color=C_BORDER_WARM, line_pt=1.0)
    b_top = add_rect(slide, 0.60, 0.66, text_w, 0.06, fill_color=C_GOLD_DEEP)
    tb_b, tf_b = init_textbox(slide, 0.86, 0.84, text_w - 0.50, 4.34)
    add_canonical_para(tf_b, b1_bid, 20.0, C_INK, line_spacing=1.18, space_after=14, bullet=True, first_para=True)
    add_canonical_para(tf_b, b2_bid, 20.0, C_INK, line_spacing=1.18, bullet=True, first_para=False)

    # Seller Note strip cleanly below (y=5.48, h=1.34)
    n_card = add_rect(slide, 0.60, 5.48, 12.13, 1.34, fill_color=C_GREEN_TINT, line_color=RGBColor(0xBE, 0xD7, 0xC6), line_pt=1.0)
    n_bar = add_rect(slide, 0.60, 5.48, 0.11, 1.34, fill_color=C_GREEN)
    tb_n, tf_n = init_textbox(slide, 0.90, 5.54, 11.62, 1.22, anchor=MSO_ANCHOR.MIDDLE)
    add_canonical_para(tf_n, note_bid, 20.0, C_GREEN_TEXT, line_spacing=1.16, first_para=True)

    # Right photo
    avail_w, avail_h = 4.00, 4.40
    if avail_w / photo_aspect <= avail_h:
        pw = avail_w
        ph = pw / photo_aspect
    else:
        ph = avail_h
        pw = ph * photo_aspect
    px = 8.62 + (avail_w - pw) / 2.0
    py = 0.72 + (avail_h - ph) / 2.0
    p_shapes = add_framed_photo(slide, ASSETS[photo_key], px, py, pw, ph)

    apply_transition(slide, transition_type="fade", dur_ms=700)
    apply_fade_animations(slide, [
        ([b_card, b_top, tb_b], 0),
        (p_shapes, 160),
        ([n_card, n_bar, tb_n], 320),
    ])
    lines = (estimate_lines(BLOCKS[b1_bid]["runs"], text_w - 0.80, 20.0)
             + estimate_lines(BLOCKS[b2_bid]["runs"], text_w - 0.80, 20.0)
             + estimate_lines(BLOCKS[note_bid]["runs"], 11.62, 20.0))
    return slide, lines


def build_p6_s4_care_tip(prs):
    """PDF Page 6 of 6 (4/4): Section 5 Customer Care Tip closing callout."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_content_chrome(slide, 6, split_label="4/4")

    h_shapes, next_y = add_section_heading(slide, "p6.sec5.heading", y=0.34, size_pt=23.0)

    card_y = 1.48
    card_h = 4.75
    card = add_rect(slide, 0.75, card_y, 11.83, card_h, fill_color=C_POLICY_BG, line_color=C_GOLD, line_pt=1.25)
    bar = add_rect(slide, 0.75, card_y, 0.14, card_h, fill_color=C_GOLD_DEEP)

    tb_lbl, tf_lbl = init_textbox(slide, 1.25, card_y + 0.42, 10.90, 1.15)
    add_canonical_para(tf_lbl, "p6.care_tip.label", 22.0, C_MAROON, line_spacing=1.20, first_para=True)

    div = add_rect(slide, 1.25, card_y + 1.62, 3.00, 0.03, fill_color=C_GOLD)

    tb_body, tf_body = init_textbox(slide, 1.25, card_y + 1.88, 10.90, 2.50)
    add_canonical_para(tf_body, "p6.care_tip.body", 23.0, C_INK, line_spacing=1.28, first_para=True)

    apply_transition(slide, transition_type="fade", dur_ms=700)
    apply_fade_animations(slide, [
        (h_shapes, 0),
        ([card, bar, tb_lbl, div, tb_body], 220),
    ])
    lines = (1 + estimate_lines(BLOCKS["p6.care_tip.label"]["runs"], 10.90, 22)
             + estimate_lines(BLOCKS["p6.care_tip.body"]["runs"], 10.90, 23))
    return slide, lines


def build_end_slide(prs):
    """END Slide: serene closing frame with logo & exact PDF title/kicker only."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide, C_DARK_WOOD)

    # Subtle outer double gold frame
    add_rect(slide, 0.45, 0.45, 12.4333, 6.60, fill_color=None, line_color=C_GOLD, line_pt=1.25)
    add_rect(slide, 0.56, 0.56, 12.2133, 6.38, fill_color=None, line_color=RGBColor(0x6D, 0x55, 0x2D), line_pt=0.75)

    logo_shapes = add_framed_logo(slide, (13.3333 - 2.10) / 2.0, 1.15, 2.10)
    add_ornament_divider(slide, 13.3333 / 2.0, 3.60, width=4.60, color=C_GOLD)

    tb_k, tf_k = init_textbox(slide, 1.00, 3.92, 11.33, 0.42)
    add_canonical_para(tf_k, "p1.kicker", 14.0, C_GOLD_LIGHT, align=PP_ALIGN.CENTER, first_para=True)

    tb_t, tf_t = init_textbox(slide, 0.70, 4.46, 11.93, 1.10)
    add_canonical_para(tf_t, "p1.title", 24.0, C_IVORY, align=PP_ALIGN.CENTER, line_spacing=1.20, first_para=True)

    tb_f, tf_f = init_textbox(slide, 1.00, 6.08, 11.33, 0.40)
    add_canonical_para(tf_f, "p1.footer.title", 11.0, C_SUB_IVORY, align=PP_ALIGN.CENTER, first_para=True)

    apply_transition(slide, transition_type="fade_black", dur_ms=700, adv_click=True, adv_tm_ms=None)
    apply_fade_animations(slide, [
        (logo_shapes, 0),
        ([tb_k, tb_t], 220),
    ])
    return slide, 0


# ---------------------------------------------------------------------------
# Post-process Theme, presProps, core.xml inside .pptx ZIP
# ---------------------------------------------------------------------------
def patch_pptx_package(pptx_path):
    buf = BytesIO()
    with zipfile.ZipFile(pptx_path, "r") as zin:
        with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                raw = zin.read(item.filename)
                if item.filename == "ppt/theme/theme1.xml":
                    raw = patch_theme_xml(raw)
                elif item.filename == "ppt/presProps.xml":
                    raw = patch_pres_props(raw)
                elif item.filename == "docProps/core.xml":
                    raw = patch_core_xml(raw)
                elif item.filename == "ppt/presentation.xml":
                    raw = patch_presentation_xml(raw)
                # Keep MP4s stored cleanly (already compressed)
                compress = zipfile.ZIP_STORED if item.filename.endswith(".mp4") else zipfile.ZIP_DEFLATED
                zout.writestr(item, raw, compress_type=compress)
    with open(pptx_path, "wb") as f:
        f.write(buf.getvalue())


def patch_theme_xml(raw):
    root = etree.fromstring(raw)
    for tag in ("a:majorFont", "a:minorFont"):
        fn = root.find(f".//{qn(tag)}")
        if fn is None:
            continue
        latin = fn.find(qn("a:latin"))
        if latin is not None:
            latin.set("typeface", FONT_ENG)
        ea = fn.find(qn("a:ea"))
        if ea is not None:
            ea.set("typeface", FONT_TAMIL)
        cs = fn.find(qn("a:cs"))
        if cs is not None:
            cs.set("typeface", FONT_TAMIL)
        for sf in fn.findall(qn("a:font")):
            if sf.get("script") == "Taml":
                sf.set("typeface", FONT_TAMIL)
    return etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)


def patch_pres_props(raw):
    # Presenter mode, Use Timings ON, Loop OFF, Media Controls OFF
    xml = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentationPr xmlns:a="{NS_A}" xmlns:r="{NS_R}" xmlns:p="{NS_P}">
  <p:showPr showNarration="1" useTimings="1" loop="0">
    <p:present/>
    <p:sldAll/>
    <p:penClr><a:prstClr val="red"/></p:penClr>
    <p:extLst>
      <p:ext uri="{{2FDB2607-1784-4EEB-B798-7EB5836EED8A}}">
        <p14:showMediaCtrls xmlns:p14="{NS_P14}" val="0"/>
      </p:ext>
    </p:extLst>
  </p:showPr>
  <p:extLst>
    <p:ext uri="{{E76CE94A-603C-4142-B9EB-6D1370010A27}}">
      <p14:discardImageEditData xmlns:p14="{NS_P14}" val="0"/>
    </p:ext>
    <p:ext uri="{{D31A062A-798A-4329-ABDD-BBA856620510}}">
      <p14:defaultImageDpi xmlns:p14="{NS_P14}" val="0"/>
    </p:ext>
  </p:extLst>
</p:presentationPr>"""
    return xml.encode("utf-8")


def patch_core_xml(raw):
    root = etree.fromstring(raw)
    ns_dc = "http://purl.org/dc/elements/1.1/"
    title_el = root.find(f"{{{ns_dc}}}title")
    if title_el is None:
        title_el = etree.SubElement(root, f"{{{ns_dc}}}title")
    title_el.text = "Sacred Malas — Sales Staff Training"
    return etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)


def patch_presentation_xml(raw):
    root = etree.fromstring(raw)
    sldSz = root.find(qn("p:sldSz"))
    if sldSz is not None:
        sldSz.set("cx", str(SLIDE_W))
        sldSz.set("cy", str(SLIDE_H))
        sldSz.set("type", "screen16x9")
    return etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)


# ---------------------------------------------------------------------------
# Main Build
# ---------------------------------------------------------------------------
def build_presentation(out_path, autorun=False):
    prs = Presentation()
    prs.slide_width = SLIDE_W
    prs.slide_height = SLIDE_H

    slide_stats = []

    # 1. VIDEO 1
    s, ln = build_video_slide(prs, "vid1", "poster1", trans_type="none")
    slide_stats.append((1, "VIDEO 1 (vid 1.mp4)", ln, 10.2))

    # Content slides (PDF Pages 1..6)
    content_builders = [
        ("PDF P1 (1/3) Cover & TOC 1–2", lambda: build_p1_s1(prs), "fade_black", 800),
        ("PDF P1 (2/3) TOC 3–5", lambda: build_p1_s2(prs), "fade", 700),
        ("PDF P1 (3/3) Core Sales Policy", lambda: build_p1_s3(prs), "fade", 700),
        ("PDF P2 (1/3) Sec 1 Rules 1–2", lambda: build_p2_s1(prs), "fade", 700),
        ("PDF P2 (2/3) Sec 1 Rules 3–4", lambda: build_p2_s2(prs), "fade", 700),
        ("PDF P2 (3/3) Sec 2 & Q1", lambda: build_qa_dual_slide(
            prs, 2, "3/3", "p2.sec2.heading", "p2.q1.question", "p2.q1.dont_say", "p2.q1.say", dont_w=5.20, say_pt=20.0
        ), "fade", 700),
        ("PDF P3 (1/4) Q2", lambda: build_qa_single_slide(
            prs, 3, "1/4", None, "p3.q2.question", "p3.q2.say",
            breadcrumb="SECTION 2 · GENERAL CUSTOMER Q&A (CONTINUED)", say_pt=22.0
        ), "fade", 700),
        ("PDF P3 (2/4) Q3", lambda: build_qa_dual_slide(
            prs, 3, "2/4", None, "p3.q3.question", "p3.q3.dont_say", "p3.q3.say",
            breadcrumb="SECTION 2 · GENERAL CUSTOMER Q&A (CONTINUED)", dont_w=4.95, say_pt=20.0
        ), "fade", 700),
        ("PDF P3 (3/4) Sec 3 & Q4", lambda: build_qa_single_slide(
            prs, 3, "3/4", "p3.sec3.heading", "p3.q4.question", "p3.q4.say", say_pt=20.5
        ), "fade", 700),
        ("PDF P3 (4/4) Q5", lambda: build_qa_single_slide(
            prs, 3, "4/4", None, "p3.q5.question", "p3.q5.say",
            breadcrumb="SECTION 3 · BEAD SIZE Q&A (CONTINUED)", say_pt=22.0
        ), "fade", 700),
        ("PDF P4 (1/3) Q6", lambda: build_qa_single_slide(
            prs, 4, "1/3", None, "p4.q6.question", "p4.q6.say",
            breadcrumb="SECTION 3 · BEAD SIZE Q&A (CONTINUED)", say_pt=21.5
        ), "fade", 700),
        ("PDF P4 (2/3) Bead Size Table", lambda: build_p4_s2_table(prs), "fade", 700),
        ("PDF P4 (3/3) Sec 4 & Karungali Intro", lambda: build_product_intro_slide(
            prs, 4, "3/3", "p4.sec4.heading", "p4.prod1.heading", "p4.prod1.intro",
            "karungali", 1408.0 / 768.0
        ), "fade", 700),
        ("PDF P5 (1/4) Karungali Details", lambda: build_product_details_slide(
            prs, 5, "1/4", "SECTION 4 · 1. KARUNGALI MALAI — KEY POINTS & SELLER NOTE",
            "p5.prod1.bullet1", "p5.prod1.bullet2", "p5.prod1.seller_note", "karungali", 1408.0 / 768.0
        ), "fade", 700),
        ("PDF P5 (2/4) Tulasi Intro", lambda: build_product_intro_slide(
            prs, 5, "2/4", None, "p5.prod2.heading", "p5.prod2.intro",
            "tulasi", 1.0, breadcrumb="SECTION 4 · PRODUCT-WISE TALKING POINTS"
        ), "fade", 700),
        ("PDF P5 (3/4) Tulasi Details", lambda: build_product_details_slide(
            prs, 5, "3/4", "SECTION 4 · 2. TULASI MALAI — KEY POINTS & SELLER NOTE",
            "p5.prod2.bullet1", "p5.prod2.bullet2", "p5.prod2.seller_note", "tulasi", 1.0
        ), "fade", 700),
        ("PDF P5 (4/4) Spatika Intro", lambda: build_product_intro_slide(
            prs, 5, "4/4", None, "p5.prod3.heading", "p5.prod3.intro",
            "spatika", 1.0, breadcrumb="SECTION 4 · PRODUCT-WISE TALKING POINTS"
        ), "fade", 700),
        ("PDF P6 (1/4) Spatika Details", lambda: build_product_details_slide(
            prs, 6, "1/4", "SECTION 4 · 3. SPATIKA MALAI — KEY POINTS & SELLER NOTE",
            "p6.prod3.bullet1", "p6.prod3.bullet2", "p6.prod3.seller_note", "spatika", 1.0
        ), "fade", 700),
        ("PDF P6 (2/4) Rudraksha Intro", lambda: build_product_intro_slide(
            prs, 6, "2/4", None, "p6.prod4.heading", "p6.prod4.intro",
            "rudraksha", 1.0, breadcrumb="SECTION 4 · PRODUCT-WISE TALKING POINTS"
        ), "fade", 700),
        ("PDF P6 (3/4) Rudraksha Details", lambda: build_product_details_slide(
            prs, 6, "3/4", "SECTION 4 · 4. RUDRAKSHA MALAI — KEY POINTS & SELLER NOTE",
            "p6.prod4.bullet1", "p6.prod4.bullet2", "p6.prod4.seller_note", "rudraksha", 1.0
        ), "fade", 700),
        ("PDF P6 (4/4) Sec 5 Care Tip", lambda: build_p6_s4_care_tip(prs), "fade", 700),
    ]

    for idx, (label, builder, tr_type, tr_ms) in enumerate(content_builders, start=2):
        s, lines = builder()
        if autorun:
            adv_s = max(12.0, round(1.2 * lines + (tr_ms / 1000.0), 1))
            apply_transition(s, transition_type=tr_type, dur_ms=tr_ms, adv_click=True, adv_tm_ms=int(adv_s * 1000))
        else:
            adv_s = None
            apply_transition(s, transition_type=tr_type, dur_ms=tr_ms, adv_click=True, adv_tm_ms=None)
        slide_stats.append((idx, label, lines, adv_s))

    # N-1: VIDEO 2
    s_v2, ln_v2 = build_video_slide(prs, "vid2", "poster2", trans_type="fade_black", trans_ms=400)
    slide_stats.append((len(slide_stats) + 1, "VIDEO 2 (vid 2.mp4)", ln_v2, 10.2))

    # N: END
    s_end, ln_end = build_end_slide(prs)
    slide_stats.append((len(slide_stats) + 1, "END Slide", ln_end, None))

    prs.save(out_path)
    patch_pptx_package(out_path)
    return slide_stats


if __name__ == "__main__":
    stats_pres = build_presentation("Sacred_Malas_Training_Presentation.pptx", autorun=False)
    stats_auto = build_presentation("Sacred_Malas_Training_Presentation_AutoRun.pptx", autorun=True)
    print(f"Built {len(stats_pres)} slides:")
    for num, lbl, ln, adv in stats_auto:
        print(f"  Slide {num:02d}: {lbl:38s} | Tamil lines={ln:2d} | AutoRun={adv}")
