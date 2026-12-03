import base64
import hashlib
import io
import json
import os
import re
import shutil
import zipfile
from PIL import Image

ROOT = r"c:\Users\spart\Downloads\sudden"
STAGE = os.path.join(ROOT, "_stage")
APP = os.path.join(STAGE, "app")


def stage_assets():
    if os.path.exists(STAGE):
        shutil.rmtree(STAGE)
    for sub in ["css", "js/vendor", "images", "video"]:
        os.makedirs(os.path.join(APP, sub), exist_ok=True)

    # 1. Embedded base64 woff2 fonts.css (drop latin-ext; verify 100% glyph coverage)
    canon = json.load(open(os.path.join(ROOT, "source", "canonical_tamil_text.json"), encoding="utf-8"))
    all_txt = " ".join(b["text"] for b in canon["blocks"]) + " Click to begin 0123456789 POTHYS SWARNA MAHAL"
    uncovered = sorted({
        (ch, hex(ord(ch)))
        for ch in all_txt
        if not (ord(ch) <= 0xFF or 0x0B82 <= ord(ch) <= 0x0BFA or 0x2000 <= ord(ch) <= 0x206F)
    })
    assert not uncovered, f"Uncovered codepoints in fonts: {uncovered}"

    css_in = open(os.path.join(ROOT, "assets", "css", "fonts.css"), encoding="utf-8").read()
    blocks = re.findall(r"/\*[^*]*\*/\s*@font-face\s*\{[^}]+\}", css_in)
    kept = []
    for blk in blocks:
        if "latin-ext" in blk:
            continue
        m = re.search(r"url\('\.\./fonts/([^']+)'\)", blk)
        if m:
            fname = m.group(1)
            b64 = base64.b64encode(open(os.path.join(ROOT, "assets", "fonts", fname), "rb").read()).decode("ascii")
            blk = blk.replace(f"url('../fonts/{fname}')", f"url('data:font/woff2;base64,{b64}')")
        kept.append(blk)
    open(os.path.join(APP, "css", "fonts.css"), "w", encoding="utf-8").write("\n\n".join(kept) + "\n")

    # 2. Data.js verbatim from canonical_tamil_text.json
    shutil.copy2(os.path.join(ROOT, "assets", "js", "data.js"), os.path.join(APP, "js", "data.js"))

    # 3. Vendor GSAP (only used plugins) + OGL
    vendor_files = [
        "gsap.min.js",
        "CustomEase.min.js",
        "CustomBounce.min.js",
        "DrawSVGPlugin.min.js",
        "MorphSVGPlugin.min.js",
        "MotionPathPlugin.min.js",
        "Flip.min.js",
        "Observer.min.js",
        "ScrambleTextPlugin.min.js",
        "SplitText.min.js",
        "ogl.min.js",
    ]
    for vf in vendor_files:
        shutil.copy2(os.path.join(ROOT, "vendor", vf), os.path.join(APP, "js", "vendor", vf.lower()))

    # 4. Resize mala photos to 600x600 (390px max display * 1.5 = 585px); hero backdrop 1408x768; poster1 from sacred video final frame 0
    mala_map = {
        "karungali.jpg": "img_02_xref34_1408x768.jpeg",  # hero below
    }
    product_sources = {
        "karungali.jpg": os.path.join(ROOT, "assets", "images", "karungali.jpg"),
        "tulasi.jpg": os.path.join(ROOT, "assets", "images", "tulasi.jpg"),
        "spatika.jpg": os.path.join(ROOT, "assets", "images", "spatika.jpg"),
        "rudraksha.jpg": os.path.join(ROOT, "assets", "images", "rudraksha.jpg"),
    }
    for out_name, src_path in product_sources.items():
        im = Image.open(src_path).convert("RGB")
        im_res = im.resize((600, 600), Image.Resampling.LANCZOS)
        im_res.save(os.path.join(APP, "images", out_name), "JPEG", quality=90, optimize=True)

    shutil.copy2(os.path.join(ROOT, "assets", "images", "hero_karungali.jpg"), os.path.join(APP, "images", "hero_karungali.jpg"))

    poster_src = r"C:\Users\spart\.gemini\antigravity\brain\cfd5037d-bff0-405d-9dde-159d4e3114f4\scratch\video_check\poster_final.png"
    shutil.copy2(poster_src, os.path.join(APP, "images", "poster1.png"))

    # Copy logos & split layers into app/images/
    for lf in ["logo.png", "logo2.png", "logo_kalasam.png", "logo_base.png", "logo2_kalasam.png", "logo2_base.png"]:
        shutil.copy2(os.path.join(ROOT, "assets", lf), os.path.join(APP, "images", lf))

    # 5. Build logo-data.js with BOTH data URIs and precomputed build-time sampled particles (~4,200 particles!)
    def img_to_uri(pil_im):
        buf = io.BytesIO()
        pil_im.save(buf, format="PNG", optimize=True)
        return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")

    def sample_particles(kala_im, base_im, target_w, target_h, step):
        k_small = kala_im.resize((target_w, target_h), Image.Resampling.LANCZOS).convert("RGBA")
        b_small = base_im.resize((target_w, target_h), Image.Resampling.LANCZOS).convert("RGBA")
        kp = k_small.load()
        bp = b_small.load()
        cx, cy = target_w * 0.5, target_h * 0.5
        palette = []
        pal_idx = {}
        pts = []
        for y in range(0, target_h, step):
            for x in range(0, target_w, step):
                r1, g1, b1, a1 = kp[x, y]
                r2, g2, b2, a2 = bp[x, y]
                if a1 > 45:
                    rgb = (r1, g1, b1)
                    is_k = 1
                elif a2 > 45:
                    rgb = (r2, g2, b2)
                    is_k = 0
                else:
                    continue
                qr = min(255, round(rgb[0] / 16) * 16)
                qg = min(255, round(rgb[1] / 16) * 16)
                qb = min(255, round(rgb[2] / 16) * 16)
                col = f"rgb({qr},{qg},{qb})"
                if col not in pal_idx:
                    pal_idx[col] = len(palette)
                    palette.append(col)
                dist = min(1.0, ((x - cx) / target_w) ** 2 + ((y - cy) / target_h) ** 2) ** 0.5
                pts.append([round(x / target_w * 1000), round(y / target_h * 1000), pal_idx[col], is_k, round(dist * 100)])
        return palette, pts

    l1_k = Image.open(os.path.join(APP, "images", "logo_kalasam.png"))
    l1_b = Image.open(os.path.join(APP, "images", "logo_base.png"))
    l2_k = Image.open(os.path.join(APP, "images", "logo2_kalasam.png"))
    l2_b = Image.open(os.path.join(APP, "images", "logo2_base.png"))

    l1_k_424 = l1_k.resize((424, 259), Image.Resampling.LANCZOS)
    l1_b_424 = l1_b.resize((424, 259), Image.Resampling.LANCZOS)
    l2_pal, l2_pts = sample_particles(l2_k, l2_b, 422, 229, 3)
    print(f"Precomputed hero2 particles: {len(l2_pts)} points, {len(l2_pal)} quantized colors")

    logo_data_js = (
        "// Auto-generated offline logo data & precomputed formation particles (no tainted canvas on file://)\n"
        "window.PSM_LOGO_DATA = "
        + json.dumps({
            "width": 1695,
            "height": 1036,
            "kalaUri": img_to_uri(l1_k_424),
            "baseUri": img_to_uri(l1_b_424),
        }, separators=(",", ":"))
        + ";\nwindow.PSM_LOGO2_DATA = "
        + json.dumps({
            "width": 1689,
            "height": 917,
            "kalaUri": img_to_uri(l2_k),
            "baseUri": img_to_uri(l2_b),
            "palette": l2_pal,
            "particles": l2_pts,
        }, separators=(",", ":"))
        + ";\n"
    )
    open(os.path.join(APP, "js", "logo-data.js"), "w", encoding="utf-8").write(logo_data_js)

    # 6. Copy sacred video final.mp4 byte-exact -> app/video/sacred-video-final.mp4
    vid_src = os.path.join(ROOT, "sacred video final.mp4")
    vid_dst = os.path.join(APP, "video", "sacred-video-final.mp4")
    shutil.copy2(vid_src, vid_dst)
    assert hashlib.sha256(open(vid_src, "rb").read()).hexdigest() == hashlib.sha256(open(vid_dst, "rb").read()).hexdigest()

    # 7. Plain ASCII README.txt
    readme = (
        "Pothys Swarna Mahal - Sacred Malas Sales Staff Training Presentation\r\n"
        "=====================================================================\r\n\r\n"
        "1. Double-click 'Start Presentation.html' to open in Microsoft Edge or Google Chrome (no internet required).\r\n"
        "2. Click once on the opening screen (or press Space / Enter) to enter fullscreen and start Video 1 with audio.\r\n"
        "3. Controls: Space = pause/play on the video slide, then Space or Right Arrow = Next; Left Arrow = Previous.\r\n"
        "4. Press F to toggle fullscreen at any time, or Esc to exit fullscreen.\r\n"
        "5. If Windows warns about the extracted zip files: right-click the .zip > Properties > check Unblock > OK, then extract.\r\n"
        "6. If double-clicking does not open in a modern browser: right-click 'Start Presentation.html' > Open with > Microsoft Edge (or Chrome).\r\n"
    )
    open(os.path.join(STAGE, "README.txt"), "w", encoding="ascii").write(readme)
    print("Stage prep done cleanly.")


if __name__ == "__main__":
    stage_assets()
