# Flags & Source Observations (`FLAGS.md`)

Verification of `Sacred Malas Sales Staff Training Guide.pdf` (6 pages) against rendered 250 DPI page images (`source/page_01.png`–`source/page_06.png`), PyMuPDF span/dict extraction, and `pypdf` extraction produced **0 `UNCLEAR` items**. Every Tamil and English word, vowel sign, Grantha conjunct, number, unit, and punctuation mark in the PDF was legible with 100% certainty.

The following source inconsistencies and media notes are **flagged for human awareness only** — **all text is preserved verbatim as printed in the PDF** (nothing was edited, "corrected", or altered):

## 1. Source PDF Text Inconsistencies (Kept Verbatim)

1. **`கண்திஷ்டி` vs `கண் திருஷ்டி` (PDF Page 5 vs Page 3 & Page 5)**
   - On PDF Page 5 (`p5.prod1.bullet1`, Karungali Malai bullet 1), the bold lead-in reads **`கண்திஷ்டி`** (no space, `திஷ்டி`), while the immediately following body text in the same bullet reads **`கண் திருஷ்டி`**, and PDF Page 3 (`p3.q3.dont_say`) also reads **`கண் திருஷ்டி`**.
   - Both spellings are preserved verbatim in their respective locations.

2. **TOC Row 4 vs Section 4 Heading (PDF Page 1 vs Page 4)**
   - PDF Page 1 Table of Contents Row 4 (`p1.toc.r4.c2`) reads: **`மாலை வாரியான விளக்கக் குறிப்புகள் (Product-Wise Talking Points)`**
   - PDF Page 4 Section 4 heading (`p4.sec4.heading`) reads: **`4. மாலை வாரியான பாதுகாப்பான விளக்கக் குறிப்புகள் (Product-Wise Talking Points)`** (includes the extra word **`பாதுகாப்பான`**).
   - Both are preserved verbatim.

3. **TOC Row 2 & Row 5 vs Section 2 & Section 5 Headings (PDF Page 1 vs Page 2 & Page 6)**
   - TOC Row 2 (`p1.toc.r2.c2`) reads **`பொதுவான வாடிக்கையாளர் கேள்விகள்`**, whereas Section 2 heading (`p2.sec2.heading`) reads **`2. பொதுவான வாடிக்கையாளர் கேள்விகளும் பதில்களும்`**.
   - TOC Row 5 (`p1.toc.r5.c2`) reads **`பராமரிப்பு ஆலோசனை`**, whereas Section 5 heading (`p6.sec5.heading`) reads **`5. வாடிக்கையாளர் பராமரிப்பு ஆலோசனை`**.
   - All preserved verbatim.

4. **Slash Spacing & Length Dash Formatting Variations**
   - PDF Page 1 TOC Row 1 (`p1.toc.r1.c3`) uses `மருத்துவ/அமானுஷ்ய` (no spaces around `/`), and Page 5 (`p5.prod1.seller_note`) uses `கப்/கம்பி`, Page 3 (`p3.q5.say`) uses `சார்/மேடம்`.
   - Page 2 (`p2.table1.r4.c1`) uses `92.5 / Pure Silver` and Page 3 (`p3.q2.say`) uses `வெள்ளி கம்பி / வெள்ளி கப்` (with spaces around `/`).
   - Page 4 Q6 (`p4.q6.say`) formats bead lengths as `20–22 இன்ச்`, `22–24 இன்ச்`, `24–26 இன்ச்` (no `~`, no spaces around en-dash `–`), whereas the Page 4 table (`p4.size_table.r1.c2`–`r3.c2`) formats them as `~20 – 22 இன்ச்`, `~22 – 24 இன்ச்`, `~24 – 26 இன்ச்` (with `~` and spaces around `–`).
   - All preserved verbatim.

5. **Bullet Markers on Product Cards (PDF Pages 5–6)**
   - In the PDF, the 8 bullet points across the 4 malas (`p5.prod1.bullet1/2`, `p5.prod2.bullet1/2`, `p6.prod3.bullet1/2`, `p6.prod4.bullet1/2`) use CSS disc list markers (drawn vectors, not Unicode `•` characters in the text layer). The deck renders native PowerPoint bullet/marker styling without inserting extra `•` characters into the canonical text strings.

6. **`✅` and `❌` Emoji Markers**
   - Present in the PDF on Page 2 and Page 3 (`table1` headers, Q1–Q6 answers). Per design guidelines (§4.4), replaced visually in the slides with native green checkmark / red cross vector badges without changing any adjoining Tamil or English label text.

## 2. Video & Media Observations (Kept Byte-for-Byte Unmodified)

1. **Video Order Observation (`vid 1.mp4` vs `vid 2.mp4`)**
   - `vid 1.mp4` shows close-ups of the Spatika and Rudraksha malas and displays a burned-in closing-style banner: `"வாடிக்கையாளர் பராமரிப்பு ஆலோசனை (Customer Care Tip) - Remove mala before bathing, using soap, shampoo, or perfume to preserve its luster and silver craftsmanship."`
   - `vid 2.mp4` opens with a stand displaying the manual cover (`POTHYS SWARNA MAHAL — EMPLOYEE SALES MANUAL`), hands opening to the Table of Contents, and burned-in intro captions (`"POTHYS SWARNA MAHAL - EMPLOYEE SALES MANUAL | 1. Golden Rules (Do's & Don'ts) | 2. General Customer Q&A"`).
   - Content-wise, `vid 2.mp4` reads like an opening video and `vid 1.mp4` reads like a closing video. Per Hard Rule 1 & §10.1, the deck strictly follows your requested sequence (**START → `vid 1.mp4` → Content Slides → `vid 2.mp4` → END**) and notes this for a quick optional swap.

2. **Burned-in Garbled Caption Text in `vid 2.mp4`**
   - Around t = 6–9 s (`vid2_f192.png`, `vid2_f239.png`), burned-in captions in `vid 2.mp4` contain AI-video-generated text artifacts (e.g., `"Top-Grade Devotional mueleweirs"` and `"ஆலேசனை"` instead of `"ஆலோசனை"`). Left untouched per §1.5 & §10.2.

3. **Resolution & Baked-in Letterboxing**
   - Both `vid 1.mp4` and `vid 2.mp4` are `848×478`, 24 fps, H.264 High + AAC-LC stereo 48 kHz, `10.027 s` (`mvhd`: 481280/48000, video `mdhd`: 10.000 s, audio `mdhd`: 10.027 s), with ~46 px black bars baked into the opening frames. Both are embedded byte-for-byte unchanged (`SHA-256` verified).
