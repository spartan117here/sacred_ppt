/* Sacred Malas — Sales Staff Training (V2 + §6B–§6F Butter-Smooth GSAP & Dual Logo Engine) */
(function () {
  "use strict";

  try {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Register offline bundled GSAP 3.15+ plugins
  gsap.registerPlugin(
    CustomEase,
    CustomBounce,
    DrawSVGPlugin,
    MorphSVGPlugin,
    MotionPathPlugin,
    Flip,
    Observer,
    ScrambleTextPlugin,
    SplitText
  );

  // §6D.2: Strictly two house eases ("silk" out, "glide" inOut) + small accent bounces
  if (!CustomEase.get("silk")) CustomEase.create("silk", "0.22, 0.61, 0.36, 1");
  if (!CustomEase.get("glide")) CustomEase.create("glide", "0.65, 0, 0.35, 1");
  CustomBounce.create("beadBounce", { strength: 0.42, squash: 2 });
  CustomBounce.create("sealThump", { strength: 0.34, squash: 1.5 });

  gsap.defaults({ force3D: true });

  const BLOCKS = {};
  (window.CANONICAL_DATA.blocks || []).forEach((b) => {
    BLOCKS[b.id] = b;
  });

  // -------------------------------------------------------------------------
  // Contextual Themes (CSS fallback vars + Motif ID + WebGL Shader Theme)
  // -------------------------------------------------------------------------
  const THEMES = {
    1:     { base: "#000000", mid: "#0b0707", end: "#000000", glowA: "rgba(212,175,95,0.04)", glowB: "rgba(122,31,31,0.04)", motif: null },
    2:     { base: "#0d0707", mid: "#2a0f12", end: "#1a0b08", glowA: "rgba(218,154,58,0.18)", glowB: "rgba(122,31,31,0.22)", motif: "motif-lotus" },
    "3-0": { base: "#0c0c10", mid: "#1c1922", end: "#0e0d12", glowA: "rgba(212,175,95,0.14)", glowB: "rgba(95,78,56,0.14)", motif: "motif-ledger" },
    "3-1": { base: "#0c0d10", mid: "#161820", end: "#0d0c10", glowA: "rgba(63,168,119,0.15)", glowB: "rgba(209,84,74,0.14)", motif: "motif-ledger" },
    "3-2": { base: "#0c0d10", mid: "#161820", end: "#0d0c10", glowA: "rgba(63,168,119,0.15)", glowB: "rgba(209,84,74,0.14)", motif: "motif-ledger" },
    4:     { base: "#140912", mid: "#2a1125", end: "#150a12", glowA: "rgba(212,155,105,0.15)", glowB: "rgba(130,42,95,0.20)", motif: "motif-bokeh" },
    5:     { base: "#120d08", mid: "#261a10", end: "#140e09", glowA: "rgba(212,165,92,0.16)", glowB: "rgba(135,82,36,0.18)", motif: "motif-beads" },
    6:     { base: "#0a1017", mid: "#152230", end: "#0b121a", glowA: "rgba(212,175,95,0.15)", glowB: "rgba(64,116,158,0.16)", motif: "motif-ruler" },
    "7-0": { base: "#090808", mid: "#1d130d", end: "#0d0907", glowA: "rgba(212,132,72,0.18)", glowB: "rgba(98,52,28,0.20)", motif: "motif-wood" },
    "7-1": { base: "#07140d", mid: "#112c1d", end: "#08150e", glowA: "rgba(63,168,119,0.18)", glowB: "rgba(182,160,72,0.14)", motif: "motif-tulasi" },
    "8-0": { base: "#090d1a", mid: "#141f38", end: "#0b1020", glowA: "rgba(165,198,255,0.16)", glowB: "rgba(98,128,210,0.16)", motif: "motif-crystal" },
    "8-1": { base: "#170e07", mid: "#2e1b0d", end: "#180f08", glowA: "rgba(224,152,72,0.19)", glowB: "rgba(148,74,28,0.18)", motif: "motif-mist" },
    9:     { base: "#071416", mid: "#0e262b", end: "#08171a", glowA: "rgba(96,204,214,0.16)", glowB: "rgba(42,126,138,0.18)", motif: "motif-ripple" },
    10:    { base: "#0d0707", mid: "#2a0f12", end: "#1a0b08", glowA: "rgba(212,175,95,0.18)", glowB: "rgba(122,31,31,0.22)", motif: "motif-lotus" }
  };

  // Pre-cached viewport & DOM geometry (zero layout reads inside tweens or pointer handlers)
  const vpCache = { w: window.innerWidth, h: window.innerHeight };
  const cornerGeom = { lw: 120, lh: 73 };
  const navBtnMetrics = [];
  const productCtrlList = [];

  // -------------------------------------------------------------------------
  // DOM Text Rendering Helpers (100% Verbatim from CANONICAL_DATA)
  // -------------------------------------------------------------------------
  function el(tag, cls, attrs) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    }
    return node;
  }

  function appendPhraseHighlight(sp, text, phrases) {
    let rem = text;
    while (rem.length > 0) {
      let earliestIdx = -1;
      let matched = "";
      for (const p of phrases) {
        const idx = rem.indexOf(p);
        if (idx !== -1 && (earliestIdx === -1 || idx < earliestIdx)) {
          earliestIdx = idx;
          matched = p;
        }
      }
      if (earliestIdx === -1) {
        sp.appendChild(document.createTextNode(rem));
        break;
      }
      if (earliestIdx > 0) {
        sp.appendChild(document.createTextNode(rem.slice(0, earliestIdx)));
      }
      const kp = document.createElement("span");
      kp.className = "key-phrase";
      kp.appendChild(document.createTextNode(matched));
      const uSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      uSvg.setAttribute("class", "phrase-underline");
      uSvg.setAttribute("viewBox", "0 0 120 8");
      uSvg.setAttribute("preserveAspectRatio", "none");
      uSvg.setAttribute("aria-hidden", "true");
      uSvg.innerHTML = '<path class="draw-path" d="M2,5 Q60,1 118,5" fill="none" stroke="#F0CC76" stroke-width="2.4" stroke-linecap="round"/>';
      kp.appendChild(uSvg);
      sp.appendChild(kp);
      rem = rem.slice(earliestIdx + matched.length);
    }
  }

  function appendRuns(parent, blockId, opts = {}) {
    const b = BLOCKS[blockId];
    if (!b) throw new Error("Missing canonical block: " + blockId);
    b.runs.forEach((r) => {
      const sp = document.createElement("span");
      if (r.script === "en") {
        sp.className = "en" + (r.bold ? " ta-bold" : "");
        sp.setAttribute("lang", "en");
      } else {
        sp.className = "ta" + (r.bold ? " ta-bold" : "");
        sp.setAttribute("lang", "ta");
      }
      if (opts.countNumbers && /\d+/.test(r.text)) {
        const parts = r.text.split(/(\d+)/);
        parts.forEach((part) => {
          if (/^\d+$/.test(part)) {
            const numSpan = document.createElement("span");
            numSpan.className = "count-num";
            numSpan.dataset.target = part;
            numSpan.textContent = part;
            sp.appendChild(numSpan);
          } else if (part) {
            sp.appendChild(document.createTextNode(part));
          }
        });
      } else if (opts.highlightPhrases && r.script !== "en") {
        appendPhraseHighlight(sp, r.text, opts.highlightPhrases);
      } else {
        sp.textContent = r.text;
      }
      parent.appendChild(sp);
    });
  }

  function canonBlock(tag, cls, blockId, opts = {}) {
    const node = el(tag, cls, { "data-canon-id": blockId });
    appendRuns(node, blockId, opts);
    return node;
  }

  function svgCheckIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "ico-svg");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML =
      '<circle cx="12" cy="12" r="10.5" fill="rgba(63,168,119,0.22)" stroke="#3FA877" stroke-width="1.6"/>' +
      '<polyline points="7.2 12.4 10.6 15.8 17.2 8.6" fill="none" stroke="#8ff0c2" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>';
    return svg;
  }

  function svgCrossIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "ico-svg");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML =
      '<circle cx="12" cy="12" r="10.5" fill="rgba(209,84,74,0.22)" stroke="#D1544A" stroke-width="1.6"/>' +
      '<line x1="8.5" y1="8.5" x2="15.5" y2="15.5" stroke="#ff9d96" stroke-width="2.1" stroke-linecap="round"/>' +
      '<line x1="15.5" y1="8.5" x2="8.5" y2="15.5" stroke="#ff9d96" stroke-width="2.1" stroke-linecap="round"/>';
    return svg;
  }

  function buildQABlock(qId, dontId, sayId) {
    const wrap = el("div", "qa-layout");
    const qRow = el("div", "qa-quote-row anim-item");
    const qMark = el("span", "qa-quote-mark", { "aria-hidden": "true" });
    qMark.textContent = "“";
    qRow.appendChild(qMark);
    qRow.appendChild(canonBlock("div", "qa-question", qId));
    wrap.appendChild(qRow);

    if (dontId) {
      const dBox = el("div", "qa-dont anim-item");
      dBox.appendChild(svgCrossIcon());
      dBox.appendChild(canonBlock("div", "qa-dont-txt", dontId));
      wrap.appendChild(dBox);
    }

    const sBox = el("div", "qa-say anim-item");
    sBox.appendChild(svgCheckIcon());
    sBox.appendChild(canonBlock("div", "qa-say-txt", sayId));
    wrap.appendChild(sBox);
    return wrap;
  }

  // §6E Cinematic Product Photo Beat Builder (Iris + Sweep + Ken Burns + Orbiting Sparkles + 3D Tilt + Flip Morph)
  function buildProductBeat(photoSrc, headId, introId, b1Id, b2Id, noteId) {
    const grid = el("div", "product-grid");
    const photoWrap = el("div", "product-photo-wrap");
    photoWrap.appendChild(el("div", "product-hover-glow"));
    photoWrap.appendChild(el("div", "product-ring"));
    photoWrap.appendChild(el("div", "product-ring product-ring--outer"));

    // 6 Orbiting Sparkles along circular MotionPath inside SVG overlay around ring
    const spSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    spSvg.setAttribute("class", "product-sparkles");
    spSvg.setAttribute("viewBox", "-130 -130 260 260");
    spSvg.setAttribute("aria-hidden", "true");
    spSvg.style.width = "calc(100% + 56px)";
    spSvg.style.height = "calc(100% + 56px)";
    spSvg.style.inset = "-28px";
    const orbitPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const orbitId = "prodOrbit_" + productCtrlList.length;
    orbitPath.setAttribute("id", orbitId);
    orbitPath.setAttribute("d", "M 114,0 A 114,114 0 1,1 -114,0 A 114,114 0 1,1 114,0");
    orbitPath.setAttribute("fill", "none");
    spSvg.appendChild(orbitPath);

    const sparkleEls = [];
    for (let i = 0; i < 6; i++) {
      const sp = document.createElementNS("http://www.w3.org/2000/svg", "path");
      sp.setAttribute("class", "product-sparkle-star");
      sp.setAttribute("d", "M 0,-7 L 2,-2 L 7,0 L 2,2 L 0,7 L -2,2 L -7,0 L -2,-2 Z");
      sp.setAttribute("fill", i % 2 === 0 ? "#FFF8DE" : "#D4AF5F");
      sp.setAttribute("opacity", "0.45");
      spSvg.appendChild(sp);
      sparkleEls.push(sp);
    }
    photoWrap.appendChild(spSvg);

    const mask = el("div", "product-photo-mask");
    const img = el("img", "product-photo", { src: photoSrc, alt: BLOCKS[headId].text, decoding: "async" });
    const sweep = el("div", "product-light-sweep");
    const sheen = el("div", "product-spec-sheen");
    mask.append(img, sweep, sheen);
    photoWrap.appendChild(mask);
    grid.appendChild(photoWrap);

    const ctrl = {
      wrap: photoWrap,
      mask,
      img,
      sweep,
      sheen,
      hoverGlow: photoWrap.querySelector(".product-hover-glow"),
      ringInner: photoWrap.querySelector(".product-ring:not(.product-ring--outer)"),
      ringOuter: photoWrap.querySelector(".product-ring--outer"),
      orbitId: "#" + orbitId,
      sparkleEls,
      kbTween: null,
      floatTween: null,
      orbitTweens: [],
      twinkleTween: null,
      ringTweens: [],
      slideEl: null,
      beatEl: null,
      isPlaying: false
    };
    productCtrlList.push(ctrl);

    const copy = el("div", "product-copy");
    copy.appendChild(canonBlock("h3", "product-name anim-item", headId));
    copy.appendChild(canonBlock("p", "product-intro anim-item", introId));

    const pts = el("div", "product-points");
    [[b1Id, "01"], [b2Id, "02"]].forEach(([bid, num]) => {
      const pt = el("div", "prod-point anim-item");
      const nEl = el("span", "prod-point-num en-shimmer", { "aria-hidden": "true" });
      nEl.textContent = num;
      pt.appendChild(nEl);
      pt.appendChild(canonBlock("div", "prod-point-txt", bid));
      pts.appendChild(pt);
    });
    copy.appendChild(pts);
    copy.appendChild(canonBlock("div", "seller-note anim-item", noteId));
    grid.appendChild(copy);
    return grid;
  }

  // -------------------------------------------------------------------------
  // Build 10 Numbered Slides (Beats <= 3 per slide)
  // -------------------------------------------------------------------------
  const slidesRoot = document.getElementById("slidesRoot");
  const slideEls = [];
  const slideMeta = [];

  function addSlideShell(num, extraClass, ghostNumeral) {
    const s = el("section", "slide" + (extraClass ? " " + extraClass : ""), {
      id: "slide-" + num,
      "data-slide": String(num)
    });
    if (ghostNumeral) {
      const gn = el("div", "ghost-numeral", { "aria-hidden": "true" });
      gn.textContent = ghostNumeral;
      s.appendChild(gn);
    }
    slidesRoot.appendChild(s);
    slideEls.push(s);
    return s;
  }

  // SLIDE 1: Video 1
  {
    const s1 = addSlideShell(1, "slide--video", null);
    s1.appendChild(el("video", "full-video", {
      id: "vid1",
      src: "app/video/sacred-video-final.mp4",
      poster: "app/images/poster1.png",
      preload: "auto",
      playsinline: ""
    }));
    slideMeta.push({ beats: [], isVideo: true });
  }

  // SLIDE 2: Cover + Contents
  {
    const s2 = addSlideShell(2, "", "01");
    const grid = el("div", "cover-grid");

    const hero = el("div", "cover-hero");
    hero.appendChild(canonBlock("div", "cover-kicker anim-item", "p1.kicker"));
    hero.appendChild(canonBlock("h1", "cover-title anim-item", "p1.title"));
    hero.appendChild(canonBlock("p", "cover-sub anim-item", "p1.subtitle"));
    hero.appendChild(canonBlock("div", "cover-footer-once anim-item", "p1.footer.title"));
    grid.appendChild(hero);

    const tocPanel = el("div", "toc-panel");
    tocPanel.appendChild(canonBlock("h2", "toc-title anim-item", "p1.toc.heading"));

    const colHeads = el("div", "toc-col-heads anim-item");
    colHeads.appendChild(canonBlock("div", "", "p1.toc.h.c1"));
    colHeads.appendChild(canonBlock("div", "", "p1.toc.h.c2"));
    colHeads.appendChild(canonBlock("div", "", "p1.toc.h.c3"));
    tocPanel.appendChild(colHeads);

    const list = el("div", "toc-list");
    for (let r = 1; r <= 5; r++) {
      const row = el("div", "toc-row anim-item");
      row.appendChild(canonBlock("div", "toc-num", `p1.toc.r${r}.c1`));
      row.appendChild(canonBlock("div", "toc-sec", `p1.toc.r${r}.c2`));
      row.appendChild(canonBlock("div", "toc-desc", `p1.toc.r${r}.c3`));
      row.appendChild(el("div", "toc-row-line"));
      list.appendChild(row);
    }
    tocPanel.appendChild(list);
    grid.appendChild(tocPanel);
    s2.appendChild(grid);
    slideMeta.push({ beats: [s2] });
  }

  // SLIDE 3: Core Sales Policy + Golden Rules (Beats 0..2)
  {
    const s3 = addSlideShell(3, "", "02");

    const secH = el("div", "sec-head anim-item", { id: "s3GoldenHead", style: "display:none;" });
    secH.appendChild(canonBlock("h2", "", "p2.sec1.heading"));
    s3.appendChild(secH);

    const hdrBar = el("div", "ledger-grid anim-item", {
      id: "s3GoldenCols",
      style: "display:none;flex:0 0 auto;grid-template-rows:auto;padding-top:0;margin-bottom:clamp(6px,1vh,12px);"
    });
    const hSay = el("div", "ledger-hdr ledger-hdr--say", { style: "grid-column:1;grid-row:1;" });
    hSay.appendChild(svgCheckIcon());
    hSay.appendChild(canonBlock("div", "", "p2.table1.h.c1"));
    hdrBar.appendChild(hSay);
    const hDont = el("div", "ledger-hdr ledger-hdr--dont", { style: "grid-column:3;grid-row:1;" });
    hDont.appendChild(svgCrossIcon());
    hDont.appendChild(canonBlock("div", "", "p2.table1.h.c2"));
    hdrBar.appendChild(hDont);
    s3.appendChild(hdrBar);

    const stage = el("div", "beats-stage");

    const b1 = el("div", "beat is-active");
    const polWrap = el("div", "policy-wrap");
    const sealSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    sealSvg.setAttribute("class", "gold-seal-badge anim-item");
    sealSvg.setAttribute("viewBox", "0 0 120 120");
    sealSvg.setAttribute("aria-hidden", "true");
    sealSvg.innerHTML =
      '<circle class="draw-path" cx="60" cy="60" r="54" fill="rgba(212,175,95,0.08)" stroke="#D4AF5F" stroke-width="2.2"/>' +
      '<circle class="draw-path" cx="60" cy="60" r="44" fill="none" stroke="rgba(212,175,95,0.55)" stroke-width="1.2" stroke-dasharray="4 4"/>' +
      '<polygon points="60,22 69,46 95,46 74,61 82,86 60,71 38,86 46,61 25,46 51,46" fill="none" stroke="#D4AF5F" stroke-width="1.8"/>';
    polWrap.appendChild(sealSvg);

    const pol = el("div", "policy-statement anim-item");
    pol.appendChild(canonBlock("p", "", "p1.policy", {
      highlightPhrases: ["மேல் ரக", "ஆய்வகப் பரிசோதனை"]
    }));
    const svgLine = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svgLine.setAttribute("viewBox", "0 0 560 14");
    svgLine.setAttribute("class", "gold-sweep-line");
    svgLine.setAttribute("aria-hidden", "true");
    svgLine.innerHTML = '<path class="draw-path" d="M2,8 Q200,2 558,7" fill="none" stroke="#D4AF5F" stroke-width="2.4" stroke-linecap="round"/>';
    pol.appendChild(svgLine);
    polWrap.appendChild(pol);
    b1.appendChild(polWrap);

    function buildGoldenRowsBeat(rowIndices) {
      const b = el("div", "beat");
      const gw = el("div", "golden-wrap");
      gw.appendChild(el("div", "ledger-half-glow ledger-half-glow--say"));
      gw.appendChild(el("div", "ledger-half-glow ledger-half-glow--dont"));
      const grid = el("div", "ledger-grid", { style: "grid-template-rows:repeat(2,1fr);" });
      const div = el("div", "ledger-divider", { style: "grid-row:1 / span 2;" });
      grid.appendChild(div);
      rowIndices.forEach((r, idx) => {
        const cSay = el("div", "ledger-cell ledger-cell--say anim-item", { style: `grid-column:1;grid-row:${idx + 1};` });
        cSay.appendChild(canonBlock("div", "", `p2.table1.r${r}.c1`));
        grid.appendChild(cSay);

        const cDont = el("div", "ledger-cell ledger-cell--dont anim-item", { style: `grid-column:3;grid-row:${idx + 1};` });
        cDont.appendChild(canonBlock("div", "", `p2.table1.r${r}.c2`));
        grid.appendChild(cDont);
      });
      gw.appendChild(grid);
      b.appendChild(gw);
      return b;
    }

    const b2 = buildGoldenRowsBeat([1, 2]);
    const b3 = buildGoldenRowsBeat([3, 4]);

    stage.append(b1, b2, b3);
    s3.appendChild(stage);
    slideMeta.push({ beats: [b1, b2, b3], goldenChrome: [secH, hdrBar] });
  }

  // SLIDE 4: Customer Q&A Q1–Q3 (3 Beats)
  {
    const s4 = addSlideShell(4, "", "03");
    const secH = el("div", "sec-head");
    secH.appendChild(canonBlock("h2", "", "p2.sec2.heading"));
    s4.appendChild(secH);

    const stage = el("div", "beats-stage");
    const b1 = el("div", "beat is-active");
    b1.appendChild(buildQABlock("p2.q1.question", "p2.q1.dont_say", "p2.q1.say"));
    const b2 = el("div", "beat");
    b2.appendChild(buildQABlock("p3.q2.question", null, "p3.q2.say"));
    const b3 = el("div", "beat");
    b3.appendChild(buildQABlock("p3.q3.question", "p3.q3.dont_say", "p3.q3.say"));
    stage.append(b1, b2, b3);
    s4.appendChild(stage);
    slideMeta.push({ beats: [b1, b2, b3], persistentHead: secH });
  }

  // SLIDE 5: Bead Size Q&A Q4, Q5 (2 Beats)
  {
    const s5 = addSlideShell(5, "", "04");
    const secH = el("div", "sec-head");
    secH.appendChild(canonBlock("h2", "", "p3.sec3.heading"));
    s5.appendChild(secH);

    const stage = el("div", "beats-stage");
    const b1 = el("div", "beat is-active");
    b1.appendChild(buildQABlock("p3.q4.question", null, "p3.q4.say"));
    const b2 = el("div", "beat");
    b2.appendChild(buildQABlock("p3.q5.question", null, "p3.q5.say"));
    stage.append(b1, b2);
    s5.appendChild(stage);
    slideMeta.push({ beats: [b1, b2], persistentHead: secH });
  }

  // SLIDE 6: Q6 (with subtle dark-scrimmed hero_karungali.jpg Ken Burns backdrop) + Bead Size Visual
  let heroBackdropImg = null;
  let heroBackdropKb = null;
  {
    const s6 = addSlideShell(6, "", "05");
    const stage = el("div", "beats-stage");

    const b1 = el("div", "beat is-active");
    const hbWrap = el("div", "hero-backdrop-wrap", { "aria-hidden": "true" });
    heroBackdropImg = el("img", "hero-backdrop-img", {
      src: "app/images/hero_karungali.jpg",
      alt: "",
      decoding: "async"
    });
    hbWrap.appendChild(heroBackdropImg);
    b1.appendChild(hbWrap);
    b1.appendChild(buildQABlock("p4.q6.question", null, "p4.q6.say"));

    const b2 = el("div", "beat");
    const bv = el("div", "bead-visual-wrap");
    const ch = el("div", "bead-col-headers anim-item");
    for (let c = 1; c <= 4; c++) ch.appendChild(canonBlock("div", "", `p4.size_table.h.c${c}`));
    bv.appendChild(ch);

    const barPcts = [0.76, 0.88, 1.0];
    const sizes = ["6", "7", "8"];
    for (let r = 1; r <= 3; r++) {
      const row = el("div", "bead-row anim-item");
      const sc = el("div", "bead-size-cell");
      const cal = el("div", "bead-caliper");
      cal.appendChild(el("div", `bead-circle bead-circle--${sizes[r - 1]}`));
      const calSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      calSvg.setAttribute("class", "caliper-svg");
      calSvg.setAttribute("viewBox", "0 0 40 10");
      calSvg.setAttribute("aria-hidden", "true");
      calSvg.innerHTML =
        '<path class="draw-path" d="M2,1 L2,7 L38,7 L38,1" fill="none" stroke="#D4AF5F" stroke-width="1.3"/>';
      cal.appendChild(calSvg);
      sc.appendChild(cal);
      sc.appendChild(canonBlock("div", "", `p4.size_table.r${r}.c1`));
      row.appendChild(sc);

      const lc = el("div", "bead-len-cell");
      const track = el("div", "len-track");
      const bar = el("div", "len-bar");
      bar.style.width = `${Math.round(barPcts[r - 1] * 100)}%`;
      track.appendChild(bar);
      lc.appendChild(track);
      lc.appendChild(canonBlock("div", "bead-len-text", `p4.size_table.r${r}.c2`, { countNumbers: true }));
      row.appendChild(lc);

      row.appendChild(canonBlock("div", "bead-who", `p4.size_table.r${r}.c3`));
      row.appendChild(canonBlock("div", "bead-feat", `p4.size_table.r${r}.c4`));
      bv.appendChild(row);
    }
    b2.appendChild(bv);
    stage.append(b1, b2);
    s6.appendChild(stage);
    slideMeta.push({ beats: [b1, b2] });
  }

  // SLIDE 7: Karungali + Tulasi (2 Beats)
  {
    const s7 = addSlideShell(7, "", "06");
    const secH = el("div", "sec-head");
    secH.appendChild(canonBlock("h2", "", "p4.sec4.heading"));
    s7.appendChild(secH);

    const stage = el("div", "beats-stage");
    const b1 = el("div", "beat is-active");
    b1.appendChild(buildProductBeat(
      "app/images/karungali.jpg",
      "p4.prod1.heading", "p4.prod1.intro", "p5.prod1.bullet1", "p5.prod1.bullet2", "p5.prod1.seller_note"
    ));
    const b2 = el("div", "beat");
    b2.appendChild(buildProductBeat(
      "app/images/tulasi.jpg",
      "p5.prod2.heading", "p5.prod2.intro", "p5.prod2.bullet1", "p5.prod2.bullet2", "p5.prod2.seller_note"
    ));
    stage.append(b1, b2);
    s7.appendChild(stage);
    slideMeta.push({ beats: [b1, b2], persistentHead: secH });
  }

  // SLIDE 8: Spatika + Rudraksha (2 Beats)
  {
    const s8 = addSlideShell(8, "", "07");
    const stage = el("div", "beats-stage");
    const b1 = el("div", "beat is-active");
    b1.appendChild(buildProductBeat(
      "app/images/spatika.jpg",
      "p5.prod3.heading", "p5.prod3.intro", "p6.prod3.bullet1", "p6.prod3.bullet2", "p6.prod3.seller_note"
    ));
    const b2 = el("div", "beat");
    b2.appendChild(buildProductBeat(
      "app/images/rudraksha.jpg",
      "p6.prod4.heading", "p6.prod4.intro", "p6.prod4.bullet1", "p6.prod4.bullet2", "p6.prod4.seller_note"
    ));
    stage.append(b1, b2);
    s8.appendChild(stage);
    slideMeta.push({ beats: [b1, b2] });
  }

  // SLIDE 9: Customer Care Tip (1 Beat)
  {
    const s9 = addSlideShell(9, "", "08");
    const secH = el("div", "sec-head anim-item");
    secH.appendChild(canonBlock("h2", "", "p6.sec5.heading"));
    s9.appendChild(secH);

    const stage = el("div", "beats-stage");
    const b1 = el("div", "beat is-active");
    const cw = el("div", "care-wrap");
    cw.appendChild(canonBlock("div", "care-label anim-item", "p6.care_tip.label"));
    const qb = el("div", "care-quote-box anim-item");
    qb.appendChild(canonBlock("p", "care-body", "p6.care_tip.body"));
    cw.appendChild(qb);
    b1.appendChild(cw);
    stage.appendChild(b1);
    s9.appendChild(stage);
    slideMeta.push({ beats: [b1] });
  }

  // SLIDE 10: Direct End Card (hero2 psm_logo 2 + verbatim title; no vid2!)
  {
    const s10 = addSlideShell(10, "", null);
    const endCard = el("div", "end-card is-visible", { id: "endCard" });
    const endCanvas = el("canvas", "formation-canvas", { id: "endLogoCanvas", "aria-hidden": "true" });
    endCard.appendChild(endCanvas);
    const eMount = el("div", "hero-logo-mount anim-item", { id: "endLogoMount" });
    endCard.appendChild(eMount);

    endCard.appendChild(el("div", "end-rule anim-item"));
    const eTitle = el("h1", "end-title anim-item", { "data-end-echo": "p1.title" });
    appendRuns(eTitle, "p1.title", false);
    endCard.appendChild(eTitle);

    s10.appendChild(endCard);
    slideMeta.push({ beats: [], isVideo: false, isEndSlide: true, endCard });
  }

  // Instantiate §6C + §6F Dual PSM Logos:
  // - Corner (Slides 2..9): psm logo without background.png ("corner")
  // - Start Gate & End Card: psm_logo 2.png ("hero2")
  const cornerLogoMount = document.getElementById("cornerLogoMount");
  const cornerLogo = window.__PSMLOGO__.create(cornerLogoMount, { isCorner: true, logoVariant: "corner", preventAdvance: true });
  cornerLogo.setActive(false);

  const gateLogoMount = document.getElementById("gateLogoMount");
  const gateLogo = window.__PSMLOGO__.create(gateLogoMount, { isCorner: false, logoVariant: "hero2", preventAdvance: false });
  gateLogo.setActive(false);

  const endLogoMount = document.getElementById("endLogoMount");
  const endLogo = window.__PSMLOGO__.create(endLogoMount, { isCorner: false, logoVariant: "hero2", preventAdvance: true });
  endLogo.setActive(false);

  let gateFormationCtrl = null;
  let endFormationCtrl = null;
  let lastLogoSlide = -1;

  function cacheLayoutGeometry() {
    vpCache.w = window.innerWidth;
    vpCache.h = window.innerHeight;
    const lw = cornerLogoMount.offsetWidth || Math.min(150, Math.max(96, vpCache.w * 0.07));
    const lh = cornerLogoMount.offsetHeight || lw * (1036 / 1695);
    cornerGeom.lw = lw;
    cornerGeom.lh = lh;
    navBtnMetrics.length = 0;
    numBtns.forEach((b) => {
      navBtnMetrics.push({ left: b.offsetLeft + 4, width: Math.max(10, b.offsetWidth - 8) });
    });
  }

  let logoBtnFs = null;
  let lastLogoShown = false;
  let pendingLogoAck = false;
  function syncLogoAndFullscreen(slideNum, instant) {
    if (!logoBtnFs) logoBtnFs = document.getElementById("btnFullscreen");
    if (!logoBtnFs) return;
    const showCorner = hasStarted && slideNum >= 2 && slideNum <= 9;
    const dur = (instant || prefersReducedMotion) ? 0 : 0.48;
    if (showCorner) {
      if (!lastLogoShown || instant) {
        lastLogoShown = true;
        cornerLogoMount.classList.add("is-visible");
        cornerLogo.setActive(true);
        if (dur === 0) {
          gsap.set(cornerLogoMount, { opacity: 1 });
          gsap.set(logoBtnFs, { x: -(cornerGeom.lw + 14), y: Math.round((cornerGeom.lh - 40) / 2) });
        } else {
          gsap.to(cornerLogoMount, { opacity: 1, duration: dur, ease: "silk", overwrite: "auto" });
          gsap.to(logoBtnFs, { x: -(cornerGeom.lw + 14), y: Math.round((cornerGeom.lh - 40) / 2), duration: dur, ease: "silk", overwrite: "auto" });
        }
      }
      if (lastLogoSlide !== slideNum) {
        lastLogoSlide = slideNum;
        if (!instant && !prefersReducedMotion) pendingLogoAck = true;
      }
    } else {
      lastLogoSlide = slideNum;
      pendingLogoAck = false;
      if (lastLogoShown || instant) {
        lastLogoShown = false;
        cornerLogoMount.classList.remove("is-visible");
        cornerLogo.setActive(false);
        gsap.to(cornerLogoMount, { opacity: 0, duration: (instant || prefersReducedMotion) ? 0 : 0.24, overwrite: "auto" });
        gsap.to(logoBtnFs, { x: 0, y: 0, duration: dur, ease: "silk", overwrite: "auto" });
      }
    }
  }

  // -------------------------------------------------------------------------
  // SplitText Kinetic Setup STRICTLY on English Display Runs (NEVER Tamil!)
  // -------------------------------------------------------------------------
  const splitDisplayMap = new Map();
  if (!prefersReducedMotion) {
    document.querySelectorAll(".cover-kicker [lang='en'], .toc-title [lang='en'], .cover-footer-once [lang='en']").forEach((enEl) => {
      const sp = new SplitText(enEl, { type: "words" });
      splitDisplayMap.set(enEl, sp.words);
    });
  }

  // -------------------------------------------------------------------------
  // Build Blinds / Bead Orbs / Static Facet Overlay for Signature Transitions (§6D compositor-only)
  // -------------------------------------------------------------------------
  const trBeadOrbs = document.getElementById("trBeadOrbs");
  const beadOrbEls = [];
  const orbPositions = [
    [22, 28], [50, 22], [78, 30],
    [28, 72], [52, 76], [76, 68]
  ];
  orbPositions.forEach(([vx, vy]) => {
    const orb = el("div", "tr-bead-orb");
    orb.style.left = `${vx}vw`;
    orb.style.top = `${vy}vh`;
    trBeadOrbs.appendChild(orb);
    beadOrbEls.push(orb);
  });

  const trBlinds = document.getElementById("trBlinds");
  const blindEls = [];
  for (let i = 0; i < 6; i++) {
    const b = el("div", "tr-blind");
    trBlinds.appendChild(b);
    blindEls.push(b);
  }

  const trFacetsSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  trFacetsSvg.setAttribute("class", "tr-facets");
  trFacetsSvg.setAttribute("viewBox", "0 0 100 100");
  trFacetsSvg.setAttribute("preserveAspectRatio", "none");
  const facetPolys = [
    "0,0 50,0 28,48 0,38",
    "50,0 100,0 72,44 28,48",
    "100,0 100,56 72,44",
    "0,38 28,48 16,100 0,100",
    "28,48 72,44 52,100 16,100",
    "72,44 100,56 100,100 52,100"
  ];
  const facetEls = facetPolys.map((pts, idx) => {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    p.setAttribute("points", pts);
    p.setAttribute("fill", idx % 2 === 0 ? "#0d1428" : "#15203d");
    p.setAttribute("stroke", "rgba(184,212,255,0.45)");
    p.setAttribute("stroke-width", "0.35");
    trFacetsSvg.appendChild(p);
    return p;
  });
  document.getElementById("transitionLayer").appendChild(trFacetsSvg);
  const trFacetGlintEl = document.getElementById("trFacetGlint");
  const trSparklesSvg = document.getElementById("trSparkles");
  const trSparkleEls = Array.from(trSparklesSvg.querySelectorAll(".sparkle"));

  // -------------------------------------------------------------------------
  // Persistent Bottom Numbers (1..10) + Elastic Underline + Magnetic Hover
  // -------------------------------------------------------------------------
  const slideNumbersNav = document.getElementById("slideNumbers");
  const numUnderline = document.getElementById("numUnderline");
  const numBtns = [];
  for (let i = 1; i <= 10; i++) {
    const btn = el("button", "num-btn" + (i === 1 ? " is-current" : ""), {
      type: "button",
      tabindex: "-1",
      "data-target-slide": String(i),
      "aria-label": `Go to slide ${i}`
    });
    btn.textContent = String(i);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      btn.blur();
      jumpToSlide(i, 0, i === 1);
    });
    if (!prefersReducedMotion) {
      const qx = gsap.quickTo(btn, "x", { duration: 0.25, ease: "silk" });
      const qy = gsap.quickTo(btn, "y", { duration: 0.25, ease: "silk" });
      let bRect = null;
      btn.addEventListener("mouseenter", () => { bRect = btn.getBoundingClientRect(); });
      btn.addEventListener("mousemove", (e) => {
        if (!bRect) bRect = btn.getBoundingClientRect();
        qx((e.clientX - (bRect.left + bRect.width / 2)) * 0.22);
        qy((e.clientY - (bRect.top + bRect.height / 2)) * 0.22);
      }, { passive: true });
      btn.addEventListener("mouseleave", () => { bRect = null; qx(0); qy(0); });
    }
    slideNumbersNav.appendChild(btn);
    numBtns.push(btn);
  }

  function updateNumberNav(slideNum) {
    numBtns.forEach((b, idx) => b.classList.toggle("is-current", idx + 1 === slideNum));
    slideNumbersNav.classList.toggle("video-dim", slideNum === 1);
    const m = navBtnMetrics[slideNum - 1];
    if (m) {
      gsap.to(numUnderline, {
        x: m.left,
        width: m.width,
        duration: prefersReducedMotion ? 0.14 : 0.62,
        ease: prefersReducedMotion ? "silk" : "elastic.out(1, 0.72)",
        overwrite: "auto"
      });
    }
  }

  // -------------------------------------------------------------------------
  // §6E Product Photo Continuous Loops + Interactive 3D Hover + Orbiting Sparkles
  // -------------------------------------------------------------------------
  if (!prefersReducedMotion) {
    productCtrlList.forEach((ctrl) => {
      // Continuous dual gold rings (paused on non-active slides & during heavy slide wipes to keep 60fps!)
      ctrl.ringTweens.push(
        gsap.to(ctrl.ringInner, { rotation: 360, duration: 48, repeat: -1, ease: "none", paused: true }),
        gsap.to(ctrl.ringOuter, { rotation: -360, duration: 72, repeat: -1, ease: "none", paused: true })
      );

      // Slow Ken Burns (1.00 <-> 1.06, 15s) & gentle vertical breath (+/- 6px)
      ctrl.kbTween = gsap.to(ctrl.img, { scale: 1.06, duration: 15, repeat: -1, yoyo: true, ease: "sine.inOut", paused: true });
      ctrl.floatTween = gsap.to(ctrl.mask, { y: -6, duration: 4.8, repeat: -1, yoyo: true, ease: "sine.inOut", paused: true });

      // 6 Orbiting Sparkles via circular MotionPath + staggered twinkle
      ctrl.sparkleEls.forEach((sp, idx) => {
        const startPos = idx / ctrl.sparkleEls.length;
        const ot = gsap.to(sp, {
          motionPath: {
            path: ctrl.orbitId,
            align: ctrl.orbitId,
            alignOrigin: [0.5, 0.5],
            start: startPos,
            end: startPos + 1
          },
          duration: 24 + idx * 2,
          repeat: -1,
          ease: "none",
          paused: true
        });
        ctrl.orbitTweens.push(ot);
      });
      ctrl.twinkleTween = gsap.to(ctrl.sparkleEls, {
        opacity: 0.95,
        scale: 1.32,
        transformOrigin: "50% 50%",
        duration: 1.4,
        stagger: { each: 0.35, repeat: -1, yoyo: true },
        ease: "sine.inOut",
        paused: true
      });

      // Interactive cursor hover: 3D tilt (+/- 10deg), +8px lift, pre-rendered glow opacity, opposite sheen
      const rX = gsap.quickTo(ctrl.wrap, "rotationX", { duration: 0.35, ease: "silk" });
      const rY = gsap.quickTo(ctrl.wrap, "rotationY", { duration: 0.35, ease: "silk" });
      const wY = gsap.quickTo(ctrl.wrap, "y", { duration: 0.38, ease: "silk" });
      const sX = gsap.quickTo(ctrl.sheen, "x", { duration: 0.32, ease: "silk" });
      const sY = gsap.quickTo(ctrl.sheen, "y", { duration: 0.32, ease: "silk" });
      let cachedWrapRect = null;

      ctrl.wrap.addEventListener("mouseenter", () => {
        cachedWrapRect = ctrl.wrap.getBoundingClientRect();
        ctrl.wrap.style.willChange = "transform";
        wY(-8);
        gsap.to(ctrl.hoverGlow, { opacity: 1, duration: 0.35, ease: "silk" });
        gsap.to(ctrl.sheen, { opacity: 0.9, duration: 0.3, ease: "silk" });
      });
      ctrl.wrap.addEventListener("mousemove", (e) => {
        if (!cachedWrapRect) cachedWrapRect = ctrl.wrap.getBoundingClientRect();
        const px = (e.clientX - cachedWrapRect.left) / Math.max(cachedWrapRect.width, 1) - 0.5;
        const py = (e.clientY - cachedWrapRect.top) / Math.max(cachedWrapRect.height, 1) - 0.5;
        rX(-py * 20); // +/- 10deg
        rY(px * 20);
        sX(-px * 52); // opposite specular highlight
        sY(-py * 52);
      }, { passive: true });
      ctrl.wrap.addEventListener("mouseleave", () => {
        cachedWrapRect = null;
        rX(0);
        rY(0);
        wY(0);
        sX(0);
        sY(0);
        gsap.to([ctrl.hoverGlow, ctrl.sheen], {
          opacity: 0,
          duration: 0.38,
          ease: "silk",
          onComplete: () => { ctrl.wrap.style.willChange = "auto"; }
        });
      });
    });

    if (heroBackdropImg) {
      heroBackdropKb = gsap.to(heroBackdropImg, { scale: 1.07, duration: 16, repeat: -1, yoyo: true, ease: "sine.inOut", paused: true });
    }
  }

  function syncAmbientSlideLoops(slideNum, beatIdx, isVid, forcePause = false) {
    // Pause product & backdrop GPU animations unless resting cleanly on that active slide/beat
    const isTransitioningNow = !!activeTl;
    const allowMotion = !isVid && !forcePause && !isTransitioningNow;
    const activeSlideEl = slideEls[slideNum - 1];
    productCtrlList.forEach((ctrl) => {
      if (!ctrl.slideEl) {
        ctrl.slideEl = ctrl.wrap.closest(".slide");
        ctrl.beatEl = ctrl.wrap.closest(".beat");
      }
      const onThisSlide = allowMotion && ctrl.slideEl === activeSlideEl && (!ctrl.beatEl || ctrl.beatEl.classList.contains("is-active"));
      if (ctrl.kbTween && ctrl.isPlaying !== onThisSlide) {
        ctrl.isPlaying = onThisSlide;
        if (onThisSlide) {
          ctrl.ringTweens.forEach((t) => t.play());
          ctrl.kbTween.play();
          ctrl.floatTween.play();
          ctrl.twinkleTween.play();
          ctrl.orbitTweens.forEach((t) => t.play());
        } else {
          ctrl.ringTweens.forEach((t) => t.pause());
          ctrl.kbTween.pause();
          ctrl.floatTween.pause();
          ctrl.twinkleTween.pause();
          ctrl.orbitTweens.forEach((t) => t.pause());
        }
      }
    });
    if (heroBackdropKb) {
      if (allowMotion && slideNum === 6 && beatIdx === 0) heroBackdropKb.play();
      else heroBackdropKb.pause();
    }
  }

  // -------------------------------------------------------------------------
  // Global Ambient Motion Layer: Cursor Spotlight & QuickTo Parallax
  // -------------------------------------------------------------------------
  let ambientBlobA = null;
  let ambientBlobB = null;
  if (!prefersReducedMotion) {
    ambientBlobA = gsap.to(".diya-blob--a", { x: "6vw", y: "5vh", scale: 1.12, duration: 9, repeat: -1, yoyo: true, ease: "sine.inOut", paused: true });
    ambientBlobB = gsap.to(".diya-blob--b", { x: "-5vw", y: "-6vh", scale: 1.15, duration: 11, repeat: -1, yoyo: true, ease: "sine.inOut", paused: true });

    const spot = document.getElementById("cursorSpotlight");
    const spotX = gsap.quickTo(spot, "x", { duration: 0.35, ease: "silk" });
    const spotY = gsap.quickTo(spot, "y", { duration: 0.35, ease: "silk" });

    const beadFollowers = Array.from(document.querySelectorAll(".float-bead")).map((b) => ({
      strength: parseFloat(b.dataset.repel || "20"),
      qx: gsap.quickTo(b, "x", { duration: 0.65, ease: "silk" }),
      qy: gsap.quickTo(b, "y", { duration: 0.65, ease: "silk" })
    }));

    const parallaxFollowers = Array.from(document.querySelectorAll(".ghost-numeral, .parallax-orb")).map((p) => ({
      depth: parseFloat(p.dataset.depth || "1") * 14,
      qx: gsap.quickTo(p, "x", { duration: 0.7, ease: "silk" }),
      qy: gsap.quickTo(p, "y", { duration: 0.7, ease: "silk" })
    }));

    const hbParX = heroBackdropImg ? gsap.quickTo(heroBackdropImg, "x", { duration: 0.65, ease: "silk" }) : null;
    const hbParY = heroBackdropImg ? gsap.quickTo(heroBackdropImg, "y", { duration: 0.65, ease: "silk" }) : null;

    window.addEventListener("mousemove", (e) => {
      const nx = e.clientX / Math.max(vpCache.w, 1);
      const ny = e.clientY / Math.max(vpCache.h, 1);
      spotX(e.clientX);
      spotY(e.clientY);
      if (window.__GLBG__) window.__GLBG__.setMouseNorm(nx, ny);
      const dx = nx - 0.5;
      const dy = ny - 0.5;
      for (const f of parallaxFollowers) {
        f.qx(-dx * f.depth);
        f.qy(-dy * f.depth);
      }
      if (currentSlide === 5) {
        for (const bf of beadFollowers) {
          bf.qx(dx * bf.strength);
          bf.qy(dy * bf.strength);
        }
      }
      if (currentSlide === 6 && currentBeat === 0 && hbParX && hbParY) {
        hbParX(-dx * 22);
        hbParY(-dy * 16);
      }
    }, { passive: true });
  }

  // -------------------------------------------------------------------------
  // Adaptive Gold Dust Canvas (video isolated + quality tier scaled)
  // -------------------------------------------------------------------------
  const dustCanvas = document.getElementById("dustCanvas");
  const dctx = dustCanvas.getContext("2d");
  const particles = [];
  const BASE_PARTICLES = prefersReducedMotion ? 0 : 34;
  let convergeMode = false;
  let convergeStart = 0;
  let dustPaused = false;
  let dustRaf = null;

  function resizeDust() {
    // 0.5x buffer for soft floating dust: 4x smaller PCIe texture upload per frame on low-bandwidth GPUs
    dustCanvas.width = Math.max(1, Math.round(vpCache.w * 0.5));
    dustCanvas.height = Math.max(1, Math.round(vpCache.h * 0.5));
    dctx.setTransform(0.5, 0, 0, 0.5, 0, 0);
  }
  resizeDust();

  for (let i = 0; i < BASE_PARTICLES; i++) {
    particles.push({
      x: Math.random() * vpCache.w,
      y: Math.random() * vpCache.h,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.15 - Math.random() * 0.35,
      r: 0.9 + Math.random() * 1.6,
      a: 0.16 + Math.random() * 0.34
    });
  }

  function renderDust(ts) {
    if (document.hidden || dustPaused || (window.__QUALITY_TIER__ || 3) <= 1) {
      dustRaf = null;
      return;
    }
    const w = vpCache.w;
    const h = vpCache.h;
    dctx.clearRect(0, 0, w, h);
    const scale = window.__PARTICLE_SCALE__ ?? 1;
    const activeCount = Math.floor(BASE_PARTICLES * scale);
    if (activeCount > 0) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      if (convergeMode && ts - convergeStart > 1450) {
        convergeMode = false;
        particles.forEach((p) => {
          p.x = Math.random() * w;
          p.y = Math.random() * h;
        });
      }
      dctx.fillStyle = convergeMode ? "rgba(235, 200, 120, 0.68)" : "rgba(212, 175, 95, 0.34)";
      dctx.beginPath();
      for (let i = 0; i < activeCount; i++) {
        const p = particles[i];
        if (convergeMode) {
          p.x += (cx - p.x) * 0.085;
          p.y += (cy - p.y) * 0.085;
        } else {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
          if (p.x < -10) p.x = w + 10;
          if (p.x > w + 10) p.x = -10;
        }
        dctx.moveTo(p.x + p.r, p.y);
        dctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      }
      dctx.fill();
    }
    if (!prefersReducedMotion) dustRaf = requestAnimationFrame(renderDust);
  }

  function setDustPaused(paused) {
    dustPaused = !!paused;
    if (dustPaused) {
      if (dustRaf) {
        cancelAnimationFrame(dustRaf);
        dustRaf = null;
      }
      dctx.clearRect(0, 0, dustCanvas.width, dustCanvas.height);
    } else if (!prefersReducedMotion && BASE_PARTICLES > 0 && (window.__QUALITY_TIER__ || 3) > 1 && !dustRaf) {
      dustRaf = requestAnimationFrame(renderDust);
    }
  }

  if (BASE_PARTICLES > 0) dustRaf = requestAnimationFrame(renderDust);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !dustPaused && !prefersReducedMotion && BASE_PARTICLES > 0 && !dustRaf) {
      dustRaf = requestAnimationFrame(renderDust);
    }
  });
  window.addEventListener("qualitytierchange", (ev) => {
    const tier = (ev && ev.detail && ev.detail.tier) || window.__QUALITY_TIER__ || 3;
    if (tier <= 1) {
      setDustPaused(true);
      if (ambientBlobA && ambientBlobB && !prefersReducedMotion) {
        ambientBlobA.play();
        ambientBlobB.play();
      }
    } else if (ambientBlobA && ambientBlobB) {
      ambientBlobA.pause();
      ambientBlobB.pause();
    }
  });

  // -------------------------------------------------------------------------
  // Video & Background Isolation Controller (§6D.7)
  // -------------------------------------------------------------------------
  function isolateForVideo(isVideoActive) {
    setDustPaused(isVideoActive);
    if (window.__GLBG__) window.__GLBG__.pauseForVideo(isVideoActive);
    if (ambientBlobA && ambientBlobB) {
      if (isVideoActive || (window.__QUALITY_TIER__ || 3) > 1) {
        ambientBlobA.pause();
        ambientBlobB.pause();
      } else if (!prefersReducedMotion) {
        ambientBlobA.play();
        ambientBlobB.play();
      }
    }
  }

  const motifSvgs = Array.from(document.querySelectorAll(".motif-svg"));
  const insetFrameEl = document.getElementById("insetFrame");
  const containerCache = new WeakMap();
  function getContainerEls(container) {
    let entry = containerCache.get(container);
    if (entry) return entry;
    const splitChars = [];
    splitDisplayMap.forEach((chars, enEl) => {
      if (container.contains(enEl)) splitChars.push(...chars);
    });
    entry = {
      items: container.querySelectorAll(".anim-item"),
      mask: container.querySelector(".product-photo-mask"),
      photo: container.querySelector(".product-photo"),
      sweep: container.querySelector(".product-light-sweep"),
      tocNums: container.querySelectorAll(".toc-num"),
      tocLines: container.querySelectorAll(".toc-row-line"),
      drawLines: container.querySelectorAll(".phrase-underline, .gold-sweep-line, .caliper-svg"),
      seal: container.querySelector(".gold-seal-badge"),
      gSay: container.querySelector(".ledger-half-glow--say"),
      gDont: container.querySelector(".ledger-half-glow--dont"),
      lenBars: container.querySelectorAll(".len-bar"),
      nums: container.querySelectorAll(".count-num"),
      wraps: container.querySelectorAll(".product-photo-wrap"),
      masks: container.querySelectorAll(".product-photo-mask"),
      sweeps: container.querySelectorAll(".product-light-sweep"),
      splitChars
    };
    containerCache.set(container, entry);
    return entry;
  }
  slideEls.forEach((s) => {
    getContainerEls(s);
    s.querySelectorAll(".beat").forEach((b) => getContainerEls(b));
  });

  // -------------------------------------------------------------------------
  // Contextual Theme Switcher
  // -------------------------------------------------------------------------
  function applyTheme(slideNum, beatIdx, instant = false, skipAmbientSync = false) {
    const key = THEMES[`${slideNum}-${beatIdx}`] ? `${slideNum}-${beatIdx}` : slideNum;
    const th = THEMES[key] || THEMES[2];
    const vars = {
      "--bg-base": th.base,
      "--bg-mid": th.mid,
      "--bg-end": th.end,
      "--glow-color": th.glowA,
      "--glow-secondary": th.glowB
    };
    if (instant || prefersReducedMotion || (window.__QUALITY_TIER__ || 3) > 1) {
      gsap.set("#stage", vars);
    } else {
      gsap.to("#stage", { ...vars, duration: 0.95, ease: "glide" });
    }
    if (window.__GLBG__) window.__GLBG__.setTheme(key, instant);

    motifSvgs.forEach((m) => {
      m.classList.toggle("active", m.id === th.motif);
    });
    const isVidActive = slideNum === 1;
    insetFrameEl.classList.toggle("dimmed", isVidActive);
    isolateForVideo(isVidActive);

    const s3Meta = slideMeta[2];
    if (s3Meta && s3Meta.goldenChrome) {
      const showCols = slideNum === 3 && beatIdx >= 1;
      s3Meta.goldenChrome.forEach((node) => {
        node.style.display = showCols ? (node.classList.contains("ledger-grid") ? "grid" : "block") : "none";
      });
    }
    syncLogoAndFullscreen(slideNum, instant);
    if (!skipAmbientSync) syncAmbientSlideLoops(slideNum, beatIdx, isVidActive);
  }

  // -------------------------------------------------------------------------
  // Presentation State, Graceful Interruption Queue & Pre-Warm Engine
  // -------------------------------------------------------------------------
  let currentSlide = 1;
  let currentBeat = 0;
  let activeTl = null;
  let activeTrStart = 0;
  let activeTrMeta = null;
  let queuedAction = null;
  let hasStarted = false;
  let prewarmFinished = false;
  let glyphTl = null;

  const vid1 = document.getElementById("vid1");
  const endCard = document.getElementById("endCard");
  const startGate = document.getElementById("startGate");
  const videoStateGlyph = document.getElementById("videoStateGlyph");
  const glyphPauseSvg = document.getElementById("glyphPauseSvg");
  const glyphPlaySvg = document.getElementById("glyphPlaySvg");

  function clearTransitionOverlays() {
    gsap.set([
      "#trGlint", "#trGlintBar", "#trBloom", "#trLensFlare", "#trCurtainL", "#trCurtainR",
      "#trWipeVeil", "#trWipeEdge", "#trDiagSweep", "#trBeadOrbs",
      "#trFacetGlint", "#trRainbowSweep", "#trSparkles", "#trRippleRings", "#leafGroup", "#endDustGroup"
    ], { opacity: 0, clearProps: "transform" });
    gsap.set(trFacetsSvg, { opacity: 0, clearProps: "transform" });
    gsap.set(blindEls, { scaleX: 0 });
    gsap.set(beadOrbEls, { opacity: 0, scale: 0.2 });
    gsap.set(".r-ring", { opacity: 0, scale: 0.1 });
  }

  function revealContainerItems(tl, container, startAt, slideNum) {
    const c = getContainerEls(container);
    // §6D.3 Compositor-only transform (y) + opacity on text blocks (NO clip-path on multiple items!)
    const items = c.items;
    if (items.length) {
      if (prefersReducedMotion) {
        tl.set(items, { opacity: 1, y: 0, clearProps: "transform" }, startAt);
      } else {
        tl.fromTo(
          items,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.56,
            stagger: 0.065,
            ease: "silk",
            clearProps: "transform"
          },
          startAt
        );
      }
    }

    // §6E Product Photo Circular Iris + Scale + Diagonal Light Sweep
    const { mask, photo, sweep, tocNums, tocLines, drawLines, seal, gSay, gDont, lenBars, nums, splitChars } = c;
    if (mask && photo) {
      if (prefersReducedMotion) {
        tl.set(mask, { clearProps: "clipPath,transform" }, startAt);
        tl.set(photo, { scale: 1 }, startAt);
      } else {
        tl.fromTo(
          mask,
          { clipPath: "circle(0% at 50% 50%)" },
          { clipPath: "circle(50% at 50% 50%)", duration: 0.88, ease: "glide" },
          startAt
        );
        tl.fromTo(
          photo,
          { scale: 1.18 },
          { scale: 1, duration: 0.96, ease: "silk" },
          startAt
        );
        if (sweep) {
          tl.fromTo(
            sweep,
            { xPercent: -115, opacity: 0 },
            { xPercent: 125, opacity: 0.9, duration: 0.85, ease: "glide", onComplete: () => gsap.set(sweep, { opacity: 0 }) },
            startAt + 0.34
          );
        }
      }
    }

    // Kinetic SplitText stagger strictly on English display spans (never Tamil)
    if (!prefersReducedMotion && splitChars.length) {
      tl.fromTo(splitChars, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.40, stagger: 0.014, ease: "silk" }, startAt + 0.06);
    }

    if (!prefersReducedMotion && slideNum === 2) {
      tocNums.forEach((nEl, i) => {
        const finalTxt = nEl.dataset.origNum || nEl.textContent.trim();
        nEl.dataset.origNum = finalTxt;
        tl.to(nEl, {
          duration: 0.58,
          scrambleText: { text: finalTxt, chars: "0123456789", speed: 0.6 }
        }, startAt + 0.08 + i * 0.05);
      });
      if (tocLines.length) {
        tl.fromTo(tocLines, { scaleX: 0 }, { scaleX: 1, duration: 0.55, stagger: 0.06, ease: "silk" }, startAt + 0.14);
      }
    }

    // Draw-line & ornament reveals via pure GPU scaleX/opacity (zero SVG stroke-dashoffset rasterization thrash)
    if (drawLines.length) {
      if (prefersReducedMotion) {
        tl.set(drawLines, { scaleX: 1, opacity: 1 }, startAt);
      } else {
        tl.fromTo(drawLines, { scaleX: 0, transformOrigin: "left center", opacity: 0.2 }, { scaleX: 1, opacity: 1, duration: 0.72, stagger: 0.08, ease: "silk" }, startAt + 0.14);
      }
    }

    if (seal && !prefersReducedMotion) {
      tl.fromTo(seal, { scale: 1.42, rotation: -12, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.80, ease: "sealThump", clearProps: "transform" }, startAt + 0.05);
    }

    if (gSay && gDont) {
      tl.to([gSay, gDont], { opacity: prefersReducedMotion ? 0.65 : 0.9, duration: prefersReducedMotion ? 0.15 : 0.68, ease: "silk" }, startAt + 0.08);
    }

    if (lenBars.length && !prefersReducedMotion) {
      tl.fromTo(lenBars, { scaleX: 0 }, { scaleX: 1, duration: 0.72, stagger: 0.10, ease: "silk" }, startAt + 0.12);
    }
    if (nums.length && !prefersReducedMotion) {
      nums.forEach((n) => {
        const target = parseInt(n.dataset.target, 10);
        const obj = { val: 0 };
        tl.to(obj, {
          val: target,
          duration: 0.72,
          ease: "silk",
          onUpdate: () => { n.textContent = String(Math.round(obj.val)); },
          onComplete: () => { n.textContent = String(target); }
        }, startAt + 0.10);
      });
    }
  }

  function enforceFinalVisibility(slideIdx, beatIdx) {
    const sEl = slideEls[slideIdx - 1];
    slideEls.forEach((s, idx) => {
      const active = idx === slideIdx - 1;
      s.classList.toggle("is-active", active);
      gsap.set(s, { opacity: active ? 1 : 0, zIndex: active ? 6 : 1, clearProps: "clipPath,filter,transform" });
    });
    const meta = slideMeta[slideIdx - 1];
    if (meta.beats.length > 0 && meta.beats[0] !== sEl) {
      meta.beats.forEach((b, i) => {
        const isAct = i === beatIdx;
        b.classList.toggle("is-active", isAct);
        gsap.set(b, { opacity: isAct ? 1 : 0, clearProps: "clipPath,transform" });
      });
    }
    const c = getContainerEls(sEl);
    if (c.items.length) gsap.set(c.items, { opacity: 1, y: 0, clearProps: "clipPath,transform" });
    if (c.wraps.length) gsap.set(c.wraps, { opacity: 1, x: 0, y: 0, scale: 1, rotation: 0, clearProps: "transform" });
    if (c.masks.length) gsap.set(c.masks, { opacity: 1, x: 0, rotation: 0, scale: 1, clipPath: "circle(50% at 50% 50%)", clearProps: "transform" });
    if (c.sweeps.length) gsap.set(c.sweeps, { opacity: 0, xPercent: 125 });
    c.tocNums.forEach((n) => { if (n.dataset.origNum) n.textContent = n.dataset.origNum; });
    c.nums.forEach((n) => { n.textContent = n.dataset.target; });
    if (c.drawLines.length) gsap.set(c.drawLines, { scaleX: 1, opacity: 1 });
    if (c.splitChars.length) gsap.set(c.splitChars, { opacity: 1, y: 0, clearProps: "transform" });
    clearTransitionOverlays();
    syncLogoAndFullscreen(slideIdx, true);
    if (sEl === slideEls[9]) {
      if (endFormationCtrl) endFormationCtrl.finishNow();
      endCard.classList.add("is-visible");
      endLogo.setActive(true);
      gsap.set(endCard, { opacity: 1 });
      gsap.set(endLogo.root, { opacity: 1 });
      endCard.querySelectorAll(".end-rule, .end-title, .hero-logo-mount").forEach((item) => gsap.set(item, { opacity: 1, y: 0, scale: 1 }));
    }
  }

  function resetVideo(v, deferSeek = false, showPoster = false) {
    try {
      v.pause();
      const doReset = () => {
        if (!isVideoSlideActive(v) || showPoster) {
          if (!v.paused) v.pause();
          try { v.currentTime = 0; } catch (_) {}
          if (showPoster) {
            try { v.load(); } catch (_) {}
          }
        }
      };
      if (deferSeek) setTimeout(doReset, 240);
      else doReset();
    } catch (_) {}
  }

  function completeOrDrainQueue() {
    const nextQ = queuedAction;
    queuedAction = null;
    if (nextQ) {
      if (nextQ.type === "next") nextAction();
      else if (nextQ.type === "prev") prevAction();
      else if (nextQ.type === "jump") jumpToSlide(nextQ.slide, nextQ.beat, nextQ.waitPoster);
      return;
    }
    if (window.__GLBG__) {
      window.__GLBG__.setTransitionMode(false);
      window.__GLBG__.applyPendingQualityStep();
    }
    const isVid = currentSlide === 1;
    setDustPaused(isVid || (window.__QUALITY_TIER__ || 3) <= 1);
    syncAmbientSlideLoops(currentSlide, currentBeat, isVid, false);
    if (pendingLogoAck && !isVid && currentSlide >= 2 && currentSlide <= 9) {
      pendingLogoAck = false;
      cornerLogo.acknowledgePulse();
    }
  }

  function runSlideTransition(fromNum, toNum, beatIdx, dir, opts = {}) {
    if (activeTl && activeTl.isActive()) activeTl.progress(1).kill();

    if (fromNum === 1 && toNum !== 1) resetVideo(vid1, true, false);
    if (fromNum === 10 && toNum !== 10) {
      if (endFormationCtrl) endFormationCtrl.finishNow();
      endLogo.setActive(false);
    }
    if (toNum === 1 && opts.waitPoster) {
      resetVideo(vid1, false, true);
    }

    const fromEl = slideEls[fromNum - 1];
    const toEl = slideEls[toNum - 1];
    const toMeta = slideMeta[toNum - 1];

    currentSlide = toNum;
    currentBeat = beatIdx;

    // Step down quality ONLY at transition boundary if governor flagged p95 > 20 ms
    if (window.__GLBG__) {
      window.__GLBG__.applyPendingQualityStep();
      window.__GLBG__.setTransitionMode(true);
    }

    applyTheme(toNum, beatIdx, false, true);
    setDustPaused(true);
    syncAmbientSlideLoops(toNum, beatIdx, toNum === 1, true);
    updateNumberNav(toNum);

    if (toMeta.beats.length > 0 && toMeta.beats[0] !== toEl) {
      toMeta.beats.forEach((b, i) => {
        b.classList.toggle("is-active", i === beatIdx);
        gsap.set(b, { opacity: i === beatIdx ? 1 : 0 });
      });
    }

    activeTrStart = performance.now();
    activeTrMeta = { kind: "slide", fromNum, toNum, fromBeat: 0, toBeat: beatIdx, dir };

    const tl = gsap.timeline({
      defaults: { force3D: true },
      onComplete: () => {
        enforceFinalVisibility(toNum, beatIdx);
        activeTl = null;
        activeTrMeta = null;
        completeOrDrainQueue();
      },
      onReverseComplete: () => {
        // §6D.9 Graceful mid-transition reverse back to source slide
        currentSlide = fromNum;
        currentBeat = activeTrMeta ? activeTrMeta.fromBeat : 0;
        clearTransitionOverlays();
        applyTheme(fromNum, currentBeat, true);
        updateNumberNav(fromNum);
        enforceFinalVisibility(fromNum, currentBeat);
        activeTl = null;
        activeTrMeta = null;
        if (window.__GLBG__) window.__GLBG__.setTransitionMode(false);
      }
    });
    activeTl = tl;

    const lowTier = (window.__QUALITY_TIER__ || 3) <= 1;

    // 1. Outgoing slide exit (strict compositor transform + opacity; .slide already keeps GPU promotion cleanly)
    if (fromEl !== toEl) {
      gsap.set(fromEl, { zIndex: 6, opacity: 1 });
      gsap.set(toEl, { zIndex: 7, opacity: 0 });
      toEl.classList.add("is-active");
      if (!prefersReducedMotion && !lowTier) {
        tl.to(getContainerEls(fromEl).items, { opacity: 0, y: -14 * dir, duration: 0.24, ease: "silk" }, 0);
      }
      const fromDur = (fromNum === 1 && toNum === 2) ? 0.44 : ((prefersReducedMotion || lowTier) ? 0.18 : 0.28);
      tl.to(fromEl, { opacity: 0, duration: fromDur, ease: "silk" }, (prefersReducedMotion || lowTier) ? 0 : 0.04);
    } else {
      gsap.set(toEl, { zIndex: 6, opacity: 1 });
      toEl.classList.add("is-active");
    }

    const rev = dir < 0;
    const enterStart = (prefersReducedMotion || lowTier || fromEl === toEl) ? 0 : 0.22;

    if (prefersReducedMotion || lowTier || fromEl === toEl) {
      const yOff = lowTier && fromEl !== toEl ? 18 * dir : 0;
      tl.fromTo(toEl, { opacity: 0, y: yOff }, { opacity: 1, y: 0, duration: 0.36, ease: "silk", clearProps: "transform" }, enterStart);
    } else {
      // §6B + §6D Choreographed Multi-Layer Transitions (Unified overlapping phases, <= 1.7s, compositor only)
      switch (toNum) {
        case 1: {
          tl.set("#trGlint", { opacity: 1 }, enterStart)
            .set("#trGlintBar", { opacity: 0.9, scaleX: 0.1 }, enterStart)
            .set(toEl, { opacity: 1 }, enterStart)
            .to("#trGlintBar", { scaleX: 1.08, opacity: 0, duration: 0.72, ease: "silk" }, enterStart)
            .to("#trGlint", { opacity: 0, duration: 0.72, ease: "silk" }, enterStart + 0.06);
          break;
        }
        case 2: {
          const es2 = fromNum === 1 ? 0.06 : enterStart;
          tl.set("#trBloom", { scale: rev ? 2.4 : 0.2, opacity: 0 }, es2)
            .set("#trLensFlare", { opacity: 0, scaleX: 0.1 }, es2)
            .set("#insetFrame", { opacity: 0 }, es2)
            .to("#trBloom", { scale: rev ? 0.2 : 2.5, opacity: 0.85, duration: 0.52, ease: "silk" }, es2)
            .to("#trLensFlare", { opacity: 0.95, scaleX: 1.15, duration: 0.48, ease: "glide" }, es2 + 0.14)
            .to(toEl, { opacity: 1, duration: 0.38, ease: "silk" }, es2 + 0.16)
            .to("#insetFrame", { opacity: 1, duration: 0.62, ease: "silk" }, es2 + 0.20)
            .to("#trLensFlare", { opacity: 0, duration: 0.46, ease: "silk" }, es2 + 0.54)
            .to("#trBloom", { opacity: 0, duration: 0.54, ease: "glide" }, es2 + 0.44);
          break;
        }
        case 3: {
          gsap.set("#trCurtainL", { xPercent: -100, opacity: 1 });
          gsap.set("#trCurtainR", { xPercent: 100, opacity: 1 });
          tl.to("#trCurtainL", { xPercent: 0, duration: 0.24, ease: "glide" }, 0)
            .to("#trCurtainR", { xPercent: 0, duration: 0.24, ease: "glide" }, 0)
            .set(toEl, { opacity: 1 }, 0.26)
            .to("#trCurtainL", { xPercent: -104, duration: 0.78, ease: "glide" }, 0.28)
            .to("#trCurtainR", { xPercent: 104, duration: 0.78, ease: "glide" }, 0.28)
            .set(["#trCurtainL", "#trCurtainR"], { opacity: 0, clearProps: "transform" });
          break;
        }
        case 4: {
          // Pure compositor dark velvet curtain + gold blade sweep
          tl.set("#trWipeVeil", { xPercent: 0, scaleX: 1, opacity: 0.96, transformOrigin: rev ? "left center" : "right center" }, enterStart)
            .set("#trWipeEdge", { x: rev ? vpCache.w : 0, opacity: 1 }, enterStart)
            .set(toEl, { opacity: 0 }, enterStart)
            .to(toEl, { opacity: 1, duration: 0.50, ease: "silk" }, enterStart + 0.12)
            .to("#trWipeVeil", { scaleX: 0, duration: 0.80, ease: "glide" }, enterStart + 0.04)
            .to("#trWipeEdge", { x: rev ? 0 : vpCache.w, duration: 0.80, ease: "glide" }, enterStart + 0.04)
            .to(["#trWipeEdge", "#trWipeVeil"], { opacity: 0, duration: 0.18, ease: "silk" });
          break;
        }
        case 5: {
          // Light 6-orb compositor bloom + bead bounce (<= 30% overdraw)
          tl.set("#trBeadOrbs", { opacity: 1 }, enterStart)
            .fromTo(beadOrbEls, { scale: 0.25, opacity: 0 }, { scale: 1.12, opacity: 0.72, duration: 0.42, stagger: { amount: 0.18, from: rev ? "edges" : "center" }, ease: "silk" }, enterStart)
            .fromTo(toEl, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.56, ease: "silk", clearProps: "transform" }, enterStart + 0.12)
            .to(beadOrbEls, { scale: 1.45, opacity: 0, duration: 0.40, ease: "silk" }, enterStart + 0.44)
            .fromTo("#motif-beads .float-bead", { y: -76 }, { y: 0, duration: 0.84, stagger: 0.08, ease: "beadBounce" }, enterStart + 0.16)
            .set("#trBeadOrbs", { opacity: 0 });
          break;
        }
        case 6: {
          tl.set(blindEls, { scaleX: 1, transformOrigin: rev ? "left center" : "right center" }, enterStart)
            .set(toEl, { opacity: 1 }, enterStart + 0.02)
            .to(blindEls, { scaleX: 0, duration: 0.65, stagger: { amount: 0.30, from: rev ? "end" : "start" }, ease: "glide" }, enterStart + 0.04)
            .fromTo("#motif-ruler", { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.65, ease: "silk", clearProps: "transform" }, enterStart + 0.14);
          break;
        }
        case 7: {
          // Single promoted mask reserved for the circular Karungali photo; slide uses diagonal compositor blade + orbs
          tl.set("#trDiagSweep", { opacity: 1, xPercent: rev ? 130 : -110 }, enterStart)
            .set("#leafGroup", { opacity: 1 }, enterStart)
            .set(toEl, { opacity: 0, y: 16 * dir }, enterStart)
            .to("#trDiagSweep", { xPercent: rev ? -110 : 135, opacity: 0, duration: 0.90, ease: "glide" }, enterStart)
            .to("#leafOrb1", { motionPath: { path: "#leafPath1", align: "#leafPath1", alignOrigin: [0.5, 0.5], autoRotate: true }, duration: 1.05, ease: "glide" }, enterStart + 0.04)
            .to("#leafOrb2", { motionPath: { path: "#leafPath2", align: "#leafPath2", alignOrigin: [0.5, 0.5], autoRotate: true }, duration: 1.15, ease: "glide" }, enterStart + 0.08)
            .to("#leafOrb3", { motionPath: { path: "#leafPath3", align: "#leafPath3", alignOrigin: [0.5, 0.5] }, duration: 1.05, ease: "glide" }, enterStart + 0.12)
            .to(toEl, { opacity: 1, y: 0, duration: 0.52, ease: "silk", clearProps: "transform" }, enterStart + 0.14)
            .to("#leafGroup", { opacity: 0, duration: 0.25, ease: "silk" }, enterStart + 0.95);
          break;
        }
        case 8: {
          // Single-layer facet fade + diagonal crystal glint (zero SVG scale re-rasterization, zero stacked full-screen sweeps)
          tl.set(trFacetsSvg, { opacity: 0.80 }, enterStart)
            .set(trFacetGlintEl, { xPercent: -100, opacity: 0.9 }, enterStart)
            .set(trSparklesSvg, { opacity: 1 }, enterStart)
            .set(toEl, { opacity: 0, scale: 0.98 }, enterStart)
            .to(toEl, { opacity: 1, scale: 1, duration: 0.54, ease: "silk", clearProps: "transform" }, enterStart + 0.06)
            .to(trFacetsSvg, { opacity: 0, duration: 0.72, ease: "glide" }, enterStart + 0.06)
            .to(trFacetGlintEl, { xPercent: 200, opacity: 0, duration: 0.84, ease: "silk" }, enterStart + 0.08)
            .fromTo(trSparkleEls, { scale: 0, opacity: 0 }, { scale: 1.32, opacity: 0.92, duration: 0.30, stagger: 0.08, yoyo: true, repeat: 1, ease: "silk" }, enterStart + 0.22)
            .set([trFacetsSvg, trSparklesSvg], { opacity: 0 });
          break;
        }
        case 9: {
          if (window.__GLBG__) window.__GLBG__.pulseRipple(1.1);
          tl.set(toEl, { opacity: 0, scale: 0.97 }, enterStart)
            .set("#trRippleRings", { opacity: 1 }, enterStart)
            .fromTo("#trRippleRings .r-ring",
              { scale: 0.15, opacity: 0.72 },
              { scale: 3.2, opacity: 0, duration: 1.10, stagger: 0.15, ease: "silk" },
              enterStart
            )
            .to(toEl, { opacity: 1, scale: 1, duration: 0.65, ease: "glide", clearProps: "transform" }, enterStart + 0.08)
            .set("#trRippleRings", { opacity: 0 });
          break;
        }
        case 10: {
          if (!prefersReducedMotion && (window.__QUALITY_TIER__ || 3) > 1) {
            convergeMode = true;
            convergeStart = performance.now();
          }
          tl.set(toEl, { opacity: 0 }, enterStart)
            .set("#trBloom", { scale: 1.8, opacity: 0 }, enterStart)
            .set("#endDustGroup", { opacity: 1 }, enterStart)
            .to("#endDust1", { motionPath: { path: "#endDustPath1", align: "#endDustPath1", alignOrigin: [0.5, 0.5] }, duration: 0.48, ease: "glide" }, enterStart)
            .to("#endDust2", { motionPath: { path: "#endDustPath2", align: "#endDustPath2", alignOrigin: [0.5, 0.5] }, duration: 0.48, ease: "glide" }, enterStart + 0.02)
            .to("#endDust3", { motionPath: { path: "#endDustPath3", align: "#endDustPath3", alignOrigin: [0.5, 0.5] }, duration: 0.48, ease: "glide" }, enterStart + 0.04)
            .to("#endDust4", { motionPath: { path: "#endDustPath4", align: "#endDustPath4", alignOrigin: [0.5, 0.5] }, duration: 0.48, ease: "glide" }, enterStart + 0.06)
            .to("#trBloom", { scale: 0.25, opacity: 0.92, duration: 0.30, ease: "glide" }, enterStart + 0.10)
            .to(toEl, { opacity: 1, duration: 0.42, ease: "silk" }, enterStart + 0.16)
            .to("#trBloom", { scale: 1.5, opacity: 0, duration: 0.28, ease: "silk" }, enterStart + 0.36)
            .to("#endDustGroup", { opacity: 0, duration: 0.16, ease: "silk" }, enterStart + 0.38);
          break;
        }
      }
    }

    if (toNum === 10) {
      endLogo.setActive(true);
      const endCanvas = document.getElementById("endLogoCanvas");
      if (endFormationCtrl) endFormationCtrl.finishNow();
      tl.call(() => {
        if (currentSlide === 10) {
          endFormationCtrl = window.__PSMLOGO__.runFormation(endCanvas, endLogo);
        }
      }, null, enterStart + 0.58);
      if (prefersReducedMotion || lowTier) {
        revealContainerItems(tl, toEl, 0, 10);
      } else {
        tl.fromTo(endCard.querySelectorAll(".end-rule, .end-title"),
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.78, stagger: 0.14, ease: "silk", clearProps: "transform" },
          enterStart + 1.10
        );
      }
    } else if (!toMeta.isVideo) {
      const targetContainer = toMeta.beats[beatIdx] || toEl;
      if (prefersReducedMotion || lowTier) {
        if (toMeta.persistentHead) revealContainerItems(tl, toMeta.persistentHead, 0, toNum);
        if (toMeta.goldenChrome && beatIdx >= 1) toMeta.goldenChrome.forEach((n) => revealContainerItems(tl, n, 0, toNum));
        revealContainerItems(tl, targetContainer, 0, toNum);
      } else {
        const revealDelay = (toNum === 5 || toNum === 7) ? 0.10 : (fromNum === 1 && toNum === 2 ? 0.08 : 0.26);
        const startBase = (fromNum === 1 && toNum === 2) ? 0.06 : enterStart;
        if (toMeta.persistentHead) revealContainerItems(tl, toMeta.persistentHead, startBase + (toNum === 5 || toNum === 7 ? 0.06 : 0.16), toNum);
        if (toMeta.goldenChrome && beatIdx >= 1) toMeta.goldenChrome.forEach((n) => revealContainerItems(tl, n, startBase + 0.12, toNum));
        revealContainerItems(tl, targetContainer, startBase + revealDelay, toNum);
      }
    }

    if (toNum === 1 && fromNum !== 1 && hasStarted && !opts.waitPoster) {
      tl.call(() => playVideoWithAudio(vid1), null, ">-0.02");
    }
  }

  function switchBeat(slideNum, fromBeat, toBeat, dir) {
    if (activeTl && activeTl.isActive()) activeTl.progress(1).kill();
    const meta = slideMeta[slideNum - 1];
    if (!meta || meta.beats.length <= 1 || fromBeat === toBeat) return;
    const outB = meta.beats[fromBeat];
    const inB = meta.beats[toBeat];
    if (!outB || !inB) return;
    currentBeat = toBeat;

    if (window.__GLBG__) {
      window.__GLBG__.applyPendingQualityStep();
      window.__GLBG__.setTransitionMode(true);
    }

    applyTheme(slideNum, toBeat, false, true);
    setDustPaused(true);

    // §6E Capture Flip state on Slide 7 & Slide 8 circular photo masks (mirrored curved arc while rings keep phase-locked continuous rotation!)
    let ringFlipState = null;
    const isProductMorph = (slideNum === 7 || slideNum === 8) && !prefersReducedMotion && (window.__QUALITY_TIER__ || 3) > 1;
    if (isProductMorph) {
      const inMask = inB.querySelector(".product-photo-mask");
      if (inMask) {
        gsap.set(inMask, { x: dir * -46, y: dir * -28, rotation: dir * -22, scale: 0.88 });
        ringFlipState = Flip.getState(inMask);
        gsap.set(inMask, { x: 0, y: 0, rotation: 0, scale: 1 });
      }
    }

    activeTrStart = performance.now();
    activeTrMeta = { kind: "beat", fromNum: slideNum, toNum: slideNum, fromBeat, toBeat, dir };

    const tl = gsap.timeline({
      defaults: { force3D: true },
      onComplete: () => {
        enforceFinalVisibility(slideNum, toBeat);
        activeTl = null;
        activeTrMeta = null;
        completeOrDrainQueue();
      },
      onReverseComplete: () => {
        currentBeat = fromBeat;
        clearTransitionOverlays();
        applyTheme(slideNum, fromBeat, true);
        enforceFinalVisibility(slideNum, fromBeat);
        activeTl = null;
        activeTrMeta = null;
        if (window.__GLBG__) window.__GLBG__.setTransitionMode(false);
      }
    });
    activeTl = tl;

    gsap.set(outB, { opacity: 1, willChange: "transform,opacity" });
    gsap.set(inB, { willChange: "transform,opacity" });
    outB.classList.remove("is-active");
    inB.classList.add("is-active");
    syncAmbientSlideLoops(slideNum, toBeat, false);

    const lowTier = (window.__QUALITY_TIER__ || 3) <= 1;
    if (prefersReducedMotion || lowTier) {
      if (meta.goldenChrome && toBeat >= 1) meta.goldenChrome.forEach((n) => revealContainerItems(tl, n, 0, slideNum));
      revealContainerItems(tl, inB, 0, slideNum);
      tl.to(outB, { opacity: 0, duration: 0.16, ease: "silk" }, 0).to(inB, { opacity: 1, duration: 0.22, ease: "silk" }, 0);
    } else {
      const outMask = outB.querySelector(".product-photo-mask");
      if (outMask && isProductMorph) {
        tl.to(outMask, { x: dir * 46, y: dir * -28, scale: 0.86, rotation: dir * 18, opacity: 0, duration: 0.42, ease: "glide", clearProps: "transform" }, 0);
      }
      tl.to(outB, { opacity: 0, y: -14 * dir, duration: 0.26, ease: "silk", clearProps: "transform" }, 0);

      if (slideNum === 3 || slideNum === 4) {
        gsap.set(inB, { opacity: 0, x: 24 * dir });
        tl.to(inB, { opacity: 1, x: 0, duration: 0.52, ease: "silk", clearProps: "transform" }, 0.16);
      } else if (slideNum === 7) {
        gsap.set(inB, { opacity: 0, y: 14 * dir });
        tl.to(inB, { opacity: 1, y: 0, duration: 0.52, ease: "silk", clearProps: "transform" }, 0.16);
        if (ringFlipState) {
          tl.add(Flip.from(ringFlipState, { duration: 0.80, ease: "silk", clearProps: "transform" }), 0.14);
        }
      } else if (slideNum === 8) {
        gsap.set(inB, { opacity: 0, scale: 0.98 });
        tl.to(inB, { opacity: 1, scale: 1, duration: 0.56, ease: "silk", clearProps: "transform" }, 0.16);
        if (ringFlipState) {
          tl.add(Flip.from(ringFlipState, { duration: 0.78, ease: "silk", clearProps: "transform" }), 0.14);
        }
      } else {
        gsap.set(inB, { opacity: 0, y: 16 * dir });
        tl.to(inB, { opacity: 1, y: 0, duration: 0.52, ease: "silk", clearProps: "transform" }, 0.16);
      }
      if (meta.goldenChrome && fromBeat === 0 && toBeat >= 1) {
        meta.goldenChrome.forEach((n) => revealContainerItems(tl, n, 0.12, slideNum));
      }
      revealContainerItems(tl, inB, 0.22, slideNum);
    }
  }

  function showVideoGlyph(mode) {
    if (!videoStateGlyph) return;
    if (glyphPauseSvg) glyphPauseSvg.style.display = mode === "pause" ? "block" : "none";
    if (glyphPlaySvg) glyphPlaySvg.style.display = mode === "play" ? "block" : "none";
    if (glyphTl) glyphTl.kill();
    glyphTl = gsap.timeline();
    glyphTl.fromTo(videoStateGlyph,
      { opacity: 0, scale: 0.82 },
      { opacity: 1, scale: 1, duration: 0.18, ease: "silk" }
    ).to(videoStateGlyph, { opacity: 0, scale: 1.06, duration: 0.48, ease: "glide" }, 0.32);
  }

  function toggleSlide1Video() {
    if (currentSlide !== 1 || !hasStarted) return;
    if (vid1.paused) {
      vid1.muted = false;
      vid1.volume = 1.0;
      const p = vid1.play();
      if (p && p.catch) p.catch(() => {});
      showVideoGlyph("play");
    } else {
      vid1.pause();
      showVideoGlyph("pause");
    }
  }

  function restartVideoIfOver3s() {
    if (currentSlide !== 1 || !hasStarted) return;
    if (vid1.currentTime > 3) {
      vid1.currentTime = 0;
      vid1.muted = false;
      vid1.volume = 1.0;
      const p = vid1.play();
      if (p && p.catch) p.catch(() => {});
      showVideoGlyph("play");
    }
  }

  function isVideoSlideActive(v) {
    return v === vid1 && currentSlide === 1;
  }

  function playVideoWithAudio(v) {
    if (!isVideoSlideActive(v) || queuedAction) return;
    v.muted = false;
    v.volume = 1.0;
    v.currentTime = 0;
    const p = v.play();
    if (p && p.catch) {
      p.catch((err) => {
        if ((err && err.name === "AbortError") || !isVideoSlideActive(v) || queuedAction) return;
        v.muted = true;
        const p2 = v.play();
        if (p2 && p2.catch) p2.catch(() => {});
      });
    }
  }

  vid1.addEventListener("ended", () => {
    if (currentSlide === 1 && hasStarted) jumpToSlide(2, 0);
  });

  // §6D.9 Graceful Interruption Helper
  function handleActiveInterruption(requested) {
    const elapsed = performance.now() - activeTrStart;
    // Queue within first 150ms without jerking
    if (elapsed < 150) {
      queuedAction = requested;
      return true;
    }
    if (requested.type === "prev" && activeTrMeta && !activeTl.reversed()) {
      queuedAction = null;
      activeTl.timeScale(2.8).reverse();
      return true;
    }
    // Accelerate forward cleanly & run next queued action on completion (never progress(1) snap!)
    queuedAction = requested;
    gsap.to(activeTl, { timeScale: 3.5, duration: 0.10, ease: "silk" });
    return true;
  }

  function nextAction() {
    if (!hasStarted || currentSlide === 10) return;
    if (activeTl && activeTl.isActive()) {
      handleActiveInterruption({ type: "next" });
      return;
    }
    if (currentSlide === 1) {
      runSlideTransition(1, 2, 0, 1);
      return;
    }
    const meta = slideMeta[currentSlide - 1];
    if (meta.beats.length > 1 && currentBeat < meta.beats.length - 1) {
      switchBeat(currentSlide, currentBeat, currentBeat + 1, 1);
    } else if (currentSlide < 10) {
      runSlideTransition(currentSlide, currentSlide + 1, 0, 1);
    }
  }

  function prevAction() {
    if (!hasStarted) return;
    if (activeTl && activeTl.isActive()) {
      handleActiveInterruption({ type: "prev" });
      return;
    }
    const meta = slideMeta[currentSlide - 1];
    if (meta.beats.length > 1 && currentBeat > 0) {
      switchBeat(currentSlide, currentBeat, currentBeat - 1, -1);
    } else if (currentSlide > 1) {
      const prevNum = currentSlide - 1;
      const prevBeats = slideMeta[prevNum - 1].beats.length;
      runSlideTransition(currentSlide, prevNum, Math.max(0, prevBeats - 1), -1, { waitPoster: prevNum === 1 });
    }
  }

  function jumpToSlide(targetNum, beatIdx, waitPoster = false) {
    if (!hasStarted) {
      if (gateFormationCtrl) gateFormationCtrl.finishNow();
      gateLogo.setActive(false);
      hasStarted = true;
      startGate.classList.add("is-hidden");
    }
    if (activeTl && activeTl.isActive()) {
      handleActiveInterruption({ type: "jump", slide: targetNum, beat: beatIdx, waitPoster });
      return;
    }
    if (targetNum === currentSlide && currentBeat === beatIdx) return;
    const dir = targetNum >= currentSlide ? 1 : -1;
    runSlideTransition(currentSlide, targetNum, beatIdx, dir, { waitPoster });
  }

  // Only for static DOM inspection scripts (never bound to user clicks/keys!)
  function snapActive() {
    queuedAction = null;
    if (activeTl) {
      activeTl.progress(1).kill();
      activeTl = null;
      activeTrMeta = null;
      enforceFinalVisibility(currentSlide, currentBeat);
      if (window.__GLBG__) window.__GLBG__.setTransitionMode(false);
    }
  }

  // -------------------------------------------------------------------------
  // §6D.5 Pre-Warm Pipeline During Gate / Video 1 (Before Slide 2!)
  // -------------------------------------------------------------------------
  function prewarmPresentation() {
    if (prewarmFinished) return Promise.resolve();
    const fontPromise = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
    const imgs = Array.from(document.images);
    const decodePromises = imgs.map((im) => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()));

    return Promise.all([fontPromise, ...decodePromises]).then(() => {
      // Pre-rasterize EVERY unique canonical Tamil & English string at actual presentation font sizes/weights
      // into DirectWrite/Skia's persistent GPU glyph atlas so no slide ever stalls 200ms on first visit!
      try {
        const c = document.createElement("canvas");
        c.width = 16;
        c.height = 16;
        const g = c.getContext("2d");
        const uniqueChars = Array.from(new Set((window.CANONICAL_DATA.blocks || []).map(b => b.text).join(""))).join("");
        const specs = [
          "700 51px 'Noto Serif Tamil', serif",
          "700 47px 'Noto Serif Tamil', serif",
          "400 38px 'Noto Sans Tamil', sans-serif",
          "700 38px 'Noto Serif Tamil', serif",
          "400 30px 'Noto Sans Tamil', sans-serif",
          "700 30px 'Noto Sans Tamil', sans-serif",
          "400 27px 'Noto Sans Tamil', sans-serif",
          "700 27px 'Noto Sans Tamil', sans-serif",
          "600 22px 'Playfair Display', serif",
          "600 22px 'Cormorant Garamond', serif"
        ];
        specs.forEach((fSpec) => {
          g.font = fSpec;
          for (let i = 0; i < uniqueChars.length; i += 24) {
            g.fillText(uniqueChars.slice(i, i + 24), 0, 12);
          }
        });
      } catch (_) {}

      if (window.__GLBG__ && window.__GLBG__.warmupShaders) {
        window.__GLBG__.warmupShaders();
      }

      // §6D.5 Full invisible dry-run of transition timelines & slides (0.005 opacity above Slide 1)
      // so Chromium RasterDecoderImpl, SplitText/ScrambleText glyphs, cornerLogo 3D slices, and circular photo masks are 100% warm before Slide 2!
      return new Promise((resolve) => {
        if (prefersReducedMotion || currentSlide !== 1 || activeTl) {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              prewarmFinished = true;
              resolve();
            });
          });
          return;
        }
        const trLayer = document.getElementById("transitionLayer");
        if (trLayer) trLayer.style.zIndex = "9";
        const splitChars = Array.from(splitDisplayMap.values()).flat();
        const overlays = [
          "#trGlint", "#trGlintBar", "#trBloom", "#trLensFlare", "#trCurtainL", "#trCurtainR",
          "#trWipeVeil", "#trWipeEdge", "#trDiagSweep", "#trBeadOrbs", beadOrbEls,
          trFacetsSvg, "#trFacetGlint", "#trSparkles", "#leafGroup", blindEls, "#trRippleRings", ".r-ring"
        ];

        // Dry-run WebGL shader wake & ALL SVG MotionPath alignments upfront (including Slide 7/8 orbiting sparkles!)
        if (window.__GLBG__) {
          window.__GLBG__.setTheme(2, true);
          window.__GLBG__.setTheme(1, true);
        }
        const dryMotion = gsap.timeline();
        dryMotion
          .to("#leafOrb1", { motionPath: { path: "#leafPath1", align: "#leafPath1", alignOrigin: [0.5, 0.5], autoRotate: true }, duration: 1 }, 0)
          .to("#leafOrb2", { motionPath: { path: "#leafPath2", align: "#leafPath2", alignOrigin: [0.5, 0.5], autoRotate: true }, duration: 1 }, 0)
          .to("#leafOrb3", { motionPath: { path: "#leafPath3", align: "#leafPath3", alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)
          .to("#endDust1", { motionPath: { path: "#endDustPath1", align: "#endDustPath1", alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)
          .to("#endDust2", { motionPath: { path: "#endDustPath2", align: "#endDustPath2", alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)
          .to("#endDust3", { motionPath: { path: "#endDustPath3", align: "#endDustPath3", alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)
          .to("#endDust4", { motionPath: { path: "#endDustPath4", align: "#endDustPath4", alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)
          .progress(0.5)
          .progress(0)
          .kill();
        gsap.set("#trWipeVeil", { scaleX: 0.6 });
        productCtrlList.forEach((ctrl) => {
          ctrl.orbitTweens.forEach((ot) => {
            ot.progress(0.01).progress(0).pause();
          });
        });

        function warmBatch(slidesList, withEnd, durationMs, cb) {
          if (currentSlide !== 1 || activeTl) { cb(); return; }
          const allNodes = [];
          const allMasks = [];
          const allBeats = [];
          const dryTls = [];
          const activeCtrls = [];
          slidesList.forEach((s) => {
            if (!s) return;
            s.style.opacity = "0.005";
            s.style.zIndex = "9";
            s.querySelectorAll(".beat:not(.is-active)").forEach((b) => {
              b.style.opacity = "0.005";
              allBeats.push(b);
            });
            s.querySelectorAll(".anim-item, .gold-seal-badge, .product-photo, .product-ring, .product-ring--outer, .product-light-sweep, .product-hover-glow, .product-spec-sheen, .product-sparkle, .hero-backdrop-img, .end-rule, .end-title").forEach((n) => allNodes.push(n));
            s.querySelectorAll(".product-photo-mask").forEach((m) => allMasks.push(m));
            // Dry-run reveal timeline to progress 0.85 so GSAP parses CSS/masks/transforms & GPU commits .product-light-sweep over .product-photo-mask!
            const dryTl = gsap.timeline({ defaults: { force3D: true } });
            revealContainerItems(dryTl, s, 0, parseInt(s.dataset.slide || "2", 10));
            dryTl.progress(0.85);
            dryTls.push(dryTl);
          });
          productCtrlList.forEach((ctrl) => {
            const pSlide = ctrl.wrap.closest(".slide");
            if (slidesList.includes(pSlide)) {
              activeCtrls.push(ctrl);
              ctrl.ringTweens.forEach((t) => t.progress(0.15));
              if (ctrl.kbTween) ctrl.kbTween.progress(0.15);
              if (ctrl.floatTween) ctrl.floatTween.progress(0.15);
              if (ctrl.twinkleTween) ctrl.twinkleTween.progress(0.15);
              ctrl.orbitTweens.forEach((ot) => ot.progress(0.15));
            }
          });
          if (heroBackdropKb && slidesList.includes(slideEls[5])) {
            heroBackdropKb.progress(0.15);
          }
          if (withEnd && slideEls[9]) {
            slideEls[9].style.opacity = "0.005";
            slideEls[9].style.zIndex = "9";
            const ecw = document.getElementById("endLogoCanvas");
            if (ecw) ecw.style.opacity = "0.005";
            gsap.set(endLogo.root, { opacity: 0.005 });
            gsap.set(endLogo.kalaStage.querySelector(".psm-kala-spinner"), { rotationY: 45 });
            slideEls[9].querySelectorAll(".end-rule, .end-title").forEach((n) => allNodes.push(n));
          }
          gsap.set(allNodes, { y: 1, scale: 1.005 });
          gsap.set(allMasks, { clipPath: "circle(50% at 50% 50%)", scale: 1.005 });
          slidesList.forEach((s) => {
            if (!s) return;
            gsap.set(getContainerEls(s).sweeps, { xPercent: 10, opacity: 0.85 });
          });

          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              setTimeout(() => {
                dryTls.forEach((dtl) => dtl.progress(1).kill());
                activeCtrls.forEach((ctrl) => {
                  ctrl.ringTweens.forEach((t) => t.progress(0).pause());
                  if (ctrl.kbTween) ctrl.kbTween.progress(0).pause();
                  if (ctrl.floatTween) ctrl.floatTween.progress(0).pause();
                  if (ctrl.twinkleTween) ctrl.twinkleTween.progress(0).pause();
                  ctrl.orbitTweens.forEach((ot) => ot.progress(0).pause());
                });
                if (heroBackdropKb && slidesList.includes(slideEls[5])) {
                  heroBackdropKb.progress(0).pause();
                }
                if (currentSlide === 1 && !activeTl) {
                  slidesList.forEach((s) => { if (s) { s.style.opacity = "0"; s.style.zIndex = "1"; } });
                  allBeats.forEach((b) => { b.style.opacity = "0"; });
                  if (withEnd && slideEls[9]) {
                    slideEls[9].style.opacity = "0";
                    slideEls[9].style.zIndex = "1";
                    const ecw = document.getElementById("endLogoCanvas");
                    if (ecw) ecw.style.opacity = "0";
                    gsap.set(endLogo.root, { opacity: 0 });
                    gsap.set(endLogo.kalaStage.querySelector(".psm-kala-spinner"), { rotationY: 0 });
                  }
                }
                const activeSlideEl = slideEls[currentSlide - 1];
                const safeNodes = allNodes.filter((n) => !activeSlideEl || !activeSlideEl.contains(n));
                const safeMasks = allMasks.filter((m) => !activeSlideEl || !activeSlideEl.contains(m));
                if (safeNodes.length) gsap.set(safeNodes, { opacity: 1, y: 0, scale: 1, clearProps: "transform" });
                if (safeMasks.length) gsap.set(safeMasks, { clipPath: "circle(50% at 50% 50%)", clearProps: "transform" });
                slidesList.forEach((s) => {
                  if (s && s !== activeSlideEl) {
                    const sw = getContainerEls(s).sweeps;
                    if (sw.length) gsap.set(sw, { opacity: 0, xPercent: -115 });
                  }
                });
                cb();
              }, durationMs);
            });
          });
        }

        // Pre-allocate #endLogoCanvas GPU 2D SkSurface + flash sprite during startup (prevents 242ms first-allocation flush during vid2 -> End!)
        try {
          const ec = document.getElementById("endLogoCanvas");
          if (ec) {
            const dprC = Math.min(window.devicePixelRatio || 1, 1.0) * 0.60;
            ec.width = Math.max(1, Math.round(vpCache.w * 0.72 * dprC));
            ec.height = Math.max(1, Math.round(vpCache.h * 0.68 * dprC));
            const ectx = ec.getContext("2d");
            ectx.fillStyle = "rgba(212,175,95,0.01)";
            ectx.fillRect(0, 0, 2, 2);
            if (window.__PSMLOGO__ && window.__PSMLOGO__.getFlashSprite) {
              ectx.globalAlpha = 0.01;
              ectx.drawImage(window.__PSMLOGO__.getFlashSprite(), 0, 0, 64, 64);
              ectx.globalAlpha = 1;
            }
            ectx.clearRect(0, 0, ec.width, ec.height);
          }
        } catch (_) {}

        cornerLogoMount.style.opacity = "0.005";
        gsap.set(cornerLogo.kalaStage.querySelector(".psm-kala-spinner"), { rotationY: 45 });
        gsap.set(splitChars, { y: 1 });
        gsap.set(overlays, { opacity: 0.005, scale: 1 });
        gsap.set("#trWipeVeil", { scaleX: 0.65 });
        gsap.set("#trWipeEdge", { x: Math.round(vpCache.w * 0.65) });

        warmBatch(slideEls.slice(1, 5), false, 160, () => {
          warmBatch(slideEls.slice(5, 9), true, 160, () => {
            if (currentSlide === 1 && !activeTl) cornerLogoMount.style.opacity = "0";
            gsap.set(cornerLogo.kalaStage.querySelector(".psm-kala-spinner"), { rotationY: 0 });
            gsap.set(splitChars, { clearProps: "transform" });
            if (trLayer) trLayer.style.zIndex = "20";
            clearTransitionOverlays();
            prewarmFinished = true;
            resolve();
          });
        });
      });
    });
  }

  // -------------------------------------------------------------------------
  // Fullscreen & Idle Auto-Hide Controls
  // -------------------------------------------------------------------------
  const btnFullscreen = document.getElementById("btnFullscreen");
  const fsExpand = document.getElementById("fsIconExpand");
  const fsCompress = document.getElementById("fsIconCompress");

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
  }
  function requestFS() {
    const elRoot = document.documentElement;
    if (elRoot.requestFullscreen) return elRoot.requestFullscreen();
    if (elRoot.webkitRequestFullscreen) return elRoot.webkitRequestFullscreen();
    if (elRoot.msRequestFullscreen) return elRoot.msRequestFullscreen();
    return Promise.resolve();
  }
  function exitFS() {
    if (document.exitFullscreen) return document.exitFullscreen();
    if (document.webkitExitFullscreen) return document.webkitExitFullscreen();
    if (document.msExitFullscreen) return document.msExitFullscreen();
    return Promise.resolve();
  }
  function syncFSIcon() {
    const fs = isFullscreen();
    fsExpand.style.display = fs ? "none" : "block";
    fsCompress.style.display = fs ? "block" : "none";
    showControls();
  }
  function toggleFullscreen() {
    if (isFullscreen()) exitFS();
    else Promise.resolve(requestFS()).catch(() => {});
  }

  btnFullscreen.addEventListener("click", (e) => {
    e.stopPropagation();
    btnFullscreen.blur();
    toggleFullscreen();
  });
  document.addEventListener("fullscreenchange", syncFSIcon);
  document.addEventListener("webkitfullscreenchange", syncFSIcon);
  document.addEventListener("MSFullscreenChange", syncFSIcon);

  if (!prefersReducedMotion) {
    const fsSvgs = btnFullscreen.querySelectorAll("svg");
    const fx = gsap.quickTo(fsSvgs, "x", { duration: 0.25, ease: "silk" });
    const fy = gsap.quickTo(fsSvgs, "y", { duration: 0.25, ease: "silk" });
    let fsRect = null;
    btnFullscreen.addEventListener("mouseenter", () => { fsRect = btnFullscreen.getBoundingClientRect(); });
    btnFullscreen.addEventListener("mousemove", (e) => {
      if (!fsRect) fsRect = btnFullscreen.getBoundingClientRect();
      fx((e.clientX - (fsRect.left + fsRect.width / 2)) * 0.28);
      fy((e.clientY - (fsRect.top + fsRect.height / 2)) * 0.28);
    }, { passive: true });
    btnFullscreen.addEventListener("mouseleave", () => { fsRect = null; fx(0); fy(0); });
  }

  let idleTimer = null;
  function showControls() {
    document.body.classList.remove("cursor-hidden");
    btnFullscreen.classList.remove("idle-hidden");
    slideNumbersNav.classList.remove("idle-hidden");
    if (idleTimer) clearTimeout(idleTimer);
    if (isFullscreen()) {
      idleTimer = setTimeout(() => {
        document.body.classList.add("cursor-hidden");
        btnFullscreen.classList.add("idle-hidden");
        slideNumbersNav.classList.add("idle-hidden");
      }, 2500);
    }
  }
  window.addEventListener("mousemove", showControls, { passive: true });
  window.addEventListener("mousedown", showControls, { passive: true });

  window.addEventListener("resize", () => {
    cacheLayoutGeometry();
    resizeDust();
    syncLogoAndFullscreen(currentSlide, true);
    updateNumberNav(currentSlide);
  }, { passive: true });

  // -------------------------------------------------------------------------
  // Keyboard, Click, Touch & Wheel Navigation
  // -------------------------------------------------------------------------
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      toggleFullscreen();
      return;
    }
    if (!hasStarted) {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        beginPresentation(true);
      }
      return;
    }
    if (currentSlide === 1) {
      if (e.key === " ") {
        e.preventDefault();
        toggleSlide1Video();
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        skipVideoOrNext();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        restartVideoIfOver3s();
      } else if (e.key === "End") {
        e.preventDefault();
        jumpToSlide(10, 0);
      }
      return;
    }
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " " || e.key === "PageDown") {
      e.preventDefault();
      nextAction();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") {
      e.preventDefault();
      prevAction();
    } else if (e.key === "Home") {
      e.preventDefault();
      jumpToSlide(1, 0, true);
    } else if (e.key === "End") {
      e.preventDefault();
      jumpToSlide(10, 0);
    }
  });

  function skipVideoOrNext() {
    if (currentSlide === 1) runSlideTransition(1, 2, 0, 1);
    else nextAction();
  }

  document.getElementById("stage").addEventListener("click", (e) => {
    if (!hasStarted || currentSlide === 1 || currentSlide === 10) return;
    if (e.target.closest("#btnFullscreen") || e.target.closest("#slideNumbers") || e.target.closest("#cornerLogoMount") || e.target.closest("#startGate")) return;
    nextAction();
  });

  let lastWheelAt = 0;
  Observer.create({
    target: window,
    type: "touch,wheel",
    tolerance: 45,
    preventDefault: false,
    allowClicks: true,
    onLeft: () => {
      if (!hasStarted) return;
      if (currentSlide === 1) skipVideoOrNext();
      else nextAction();
    },
    onRight: () => {
      if (!hasStarted) return;
      if (currentSlide === 1) restartVideoIfOver3s();
      else prevAction();
    },
    onDown: () => {
      const now = Date.now();
      if (hasStarted && currentSlide >= 2 && now - lastWheelAt > 420) {
        lastWheelAt = now;
        nextAction();
      }
    },
    onUp: () => {
      const now = Date.now();
      if (hasStarted && currentSlide >= 2 && now - lastWheelAt > 420) {
        lastWheelAt = now;
        prevAction();
      }
    }
  });

  // -------------------------------------------------------------------------
  // Startup & Always-Shown Start Gate
  // -------------------------------------------------------------------------
  function beginPresentation(tryFS) {
    if (hasStarted) return;
    if (gateFormationCtrl) gateFormationCtrl.finishNow();
    gateLogo.setActive(false);
    hasStarted = true;
    startGate.classList.add("is-hidden");
    if (tryFS) Promise.resolve(requestFS()).catch(() => {});
    applyTheme(1, 0, true);
    updateNumberNav(1);
    playVideoWithAudio(vid1);
    runSlideTransition(1, 1, 0, 1);
  }

  startGate.addEventListener("click", (e) => {
    if (e.target.closest("#btnFullscreen")) return;
    beginPresentation(true);
  });

  function showStartGate() {
    resetVideo(vid1, false, true);
    hasStarted = false;
    syncLogoAndFullscreen(1, true);
    startGate.classList.remove("is-hidden");
    gateLogo.setActive(true);
    const gateCanvas = document.getElementById("gateLogoCanvas");
    const promptEl = document.getElementById("gatePrompt");
    gsap.set(promptEl, { opacity: prefersReducedMotion ? 0.92 : 0 });
    gateFormationCtrl = window.__PSMLOGO__.runFormation(gateCanvas, gateLogo, () => {
      gsap.to(promptEl, { opacity: 0.92, duration: prefersReducedMotion ? 0.2 : 0.65, ease: "silk" });
    });
  }

  window.addEventListener("load", () => {
    cacheLayoutGeometry();
    applyTheme(1, 0, true);
    slideEls[0].classList.add("is-active");
    gsap.set(slideEls[0], { opacity: 1 });
    updateNumberNav(1);

    // Pre-warm fonts, image textures, and WebGL shader presets cleanly behind Start Gate
    prewarmPresentation();
    showStartGate();
  });

  window.__PRES__ = {
    beginPresentation,
    jumpToSlide,
    switchBeat: (s, b) => {
      if (currentSlide !== s || slideMeta[s - 1].beats.length <= 1) jumpToSlide(s, b);
      else switchBeat(s, currentBeat, b, b >= currentBeat ? 1 : -1);
    },
    nextAction,
    prevAction,
    snapActive,
    prewarmPresentation,
    logoCtrl: () => ({ cornerLogo, gateLogo, endLogo }),
    perfTelemetry: () => {
      const gls = window.__GLBG__ ? window.__GLBG__.getStats() : {};
      return {
        prewarmFinished,
        qualityTier: gls.qualityTier || window.__QUALITY_TIER__,
        webglStats: gls
      };
    },
    state: () => ({ currentSlide, currentBeat, inEndCard: currentSlide === 10, hasStarted, slideCount: slideEls.length, isTransitioning: Boolean(activeTl || queuedAction), vid1Paused: vid1.paused, vid1Time: vid1.currentTime })
  };

  window.__PRES_OK__ = true;
  } catch (err) {
    if (window.__SHOW_FALLBACK__) window.__SHOW_FALLBACK__(err);
  }
})();
