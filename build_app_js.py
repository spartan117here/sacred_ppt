import os

ROOT = r"c:\Users\spart\Downloads\sudden"
SRC = os.path.join(ROOT, "assets", "js", "app.js")
DST = os.path.join(ROOT, "_stage", "app", "js", "app.js")

code = open(SRC, encoding="utf-8").read()

# 0. Try/catch startup safety wrapper
assert '(function () {\n  "use strict";\n\n  const prefersReducedMotion' in code
code = code.replace(
    '(function () {\n  "use strict";\n\n  const prefersReducedMotion',
    '(function () {\n  "use strict";\n\n  try {\n  const prefersReducedMotion',
    1
)

# 1. Asset paths -> app/... and single sacred-video-final.mp4
old_s1 = """    const s1 = addSlideShell(1, "slide--video", null);
    s1.appendChild(el("video", "full-video", {
      id: "vid1",
      src: "vid 1.mp4",
      poster: "assets/images/poster1.png",
      preload: "auto",
      playsinline: ""
    }));"""
new_s1 = """    const s1 = addSlideShell(1, "slide--video", null);
    s1.appendChild(el("video", "full-video", {
      id: "vid1",
      src: "app/video/sacred-video-final.mp4",
      poster: "app/images/poster1.png",
      preload: "auto",
      playsinline: ""
    }));"""
assert old_s1 in code
code = code.replace(old_s1, new_s1, 1)

for img_name in ["hero_karungali.jpg", "karungali.jpg", "tulasi.jpg", "spatika.jpg", "rudraksha.jpg"]:
    code = code.replace(f'"assets/images/{img_name}"', f'"app/images/{img_name}"')

# 2. Slide 10: Direct End Card (no vid2!)
old_s10 = """  // SLIDE 10: Video 2 -> End Card (using hero2 psm_logo 2.png!)
  {
    const s10 = addSlideShell(10, "slide--video", null);
    s10.appendChild(el("video", "full-video", {
      id: "vid2",
      src: "vid 2.mp4",
      poster: "assets/images/poster2.png",
      preload: "auto",
      playsinline: ""
    }));

    const endCard = el("div", "end-card", { id: "endCard" });
    const endCanvas = el("canvas", "formation-canvas", { id: "endLogoCanvas", "aria-hidden": "true" });
    endCard.appendChild(endCanvas);
    const eMount = el("div", "hero-logo-mount anim-item", { id: "endLogoMount" });
    endCard.appendChild(eMount);

    endCard.appendChild(el("div", "end-rule anim-item"));
    const eTitle = el("h1", "end-title anim-item", { "data-end-echo": "p1.title" });
    appendRuns(eTitle, "p1.title", false);
    endCard.appendChild(eTitle);

    s10.appendChild(endCard);
    slideMeta.push({ beats: [], isVideo: true, endCard });
  }"""
new_s10 = """  // SLIDE 10: Direct End Card (hero2 psm_logo 2 + verbatim title; no vid2!)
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
  }"""
assert old_s10 in code
code = code.replace(old_s10, new_s10, 1)

# 3. Nav buttons tabindex=-1 & blur on click
old_nav = """    const btn = el("button", "num-btn" + (i === 1 ? " is-current" : ""), {
      type: "button",
      "data-target-slide": String(i),
      "aria-label": `Go to slide ${i}`
    });
    btn.textContent = String(i);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      jumpToSlide(i, 0);
    });"""
new_nav = """    const btn = el("button", "num-btn" + (i === 1 ? " is-current" : ""), {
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
    });"""
assert old_nav in code
code = code.replace(old_nav, new_nav, 1)

# 4. Update all isVid / video checks (only Slide 1 is video!)
code = code.replace("const isVid = currentSlide === 1 || (currentSlide === 10 && !inEndCard);", "const isVid = currentSlide === 1;")
code = code.replace("const isVidActive = slideNum === 1 || (slideNum === 10 && !inEndCard);", "const isVidActive = slideNum === 1;")
code = code.replace("slideNum === 1 || (slideNum === 10 && !inEndCard)", "slideNum === 1")
code = code.replace("toNum === 1 || (toNum === 10 && !inEndCard)", "toNum === 1")
code = code.replace('if (nextQ.type === "jump") jumpToSlide(nextQ.slide, nextQ.beat);', 'if (nextQ.type === "jump") jumpToSlide(nextQ.slide, nextQ.beat, nextQ.waitPoster);')

# 5. Presentation state & remove vid2 / add Slide 1 video glyph + poster reset
old_state_block = """  let currentSlide = 1;
  let currentBeat = 0;
  let inEndCard = false;
  let activeTl = null;
  let activeTrStart = 0;
  let activeTrMeta = null;
  let queuedAction = null;
  let hasStarted = false;
  let prewarmFinished = false;
  let vid2Buffered = false;

  const vid1 = document.getElementById("vid1");
  const vid2 = document.getElementById("vid2");
  const endCard = document.getElementById("endCard");
  const startGate = document.getElementById("startGate");

  vid2.addEventListener("canplaythrough", () => { vid2Buffered = true; });"""
new_state_block = """  let currentSlide = 1;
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
  const glyphPlaySvg = document.getElementById("glyphPlaySvg");"""
assert old_state_block in code
code = code.replace(old_state_block, new_state_block, 1)

# 6. Clear transition overlays: add #endDustGroup
assert '"#trFacetGlint", "#trRainbowSweep", "#trSparkles", "#trRippleRings", "#leafGroup"' in code
code = code.replace(
    '"#trFacetGlint", "#trRainbowSweep", "#trSparkles", "#trRippleRings", "#leafGroup"',
    '"#trFacetGlint", "#trRainbowSweep", "#trSparkles", "#trRippleRings", "#leafGroup", "#endDustGroup"'
)

# 7. enforceFinalVisibility & resetVideo cleanup for Slide 10 End Card + Slide 1 poster return
old_enf_end = """    if (sEl === slideEls[9] && inEndCard) {
      if (endFormationCtrl) endFormationCtrl.finishNow();
      gsap.set(endCard, { opacity: 1 });
      endCard.querySelectorAll(".anim-item").forEach((item) => gsap.set(item, { opacity: 1, y: 0, scale: 1 }));
    }"""
new_enf_end = """    if (sEl === slideEls[9]) {
      if (endFormationCtrl) endFormationCtrl.finishNow();
      endCard.classList.add("is-visible");
      endLogo.setActive(true);
      gsap.set(endCard, { opacity: 1 });
      gsap.set(endLogo.root, { opacity: 1 });
      endCard.querySelectorAll(".end-rule, .end-title, .hero-logo-mount").forEach((item) => gsap.set(item, { opacity: 1, y: 0, scale: 1 }));
    }"""
assert old_enf_end in code
code = code.replace(old_enf_end, new_enf_end, 1)

old_reset = """  function resetVideo(v, deferSeek = false) {
    try {
      v.pause();
      if (deferSeek) {
        setTimeout(() => {
          try {
            if (!isVideoSlideActive(v)) {
              if (!v.paused) v.pause();
              if (v.currentTime !== 0) v.currentTime = 0;
            }
          } catch (_) {}
        }, 280);
      } else {
        v.currentTime = 0;
      }
    } catch (_) {}
  }"""
new_reset = """  function resetVideo(v, deferSeek = false, showPoster = false) {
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
  }"""
assert old_reset in code
code = code.replace(old_reset, new_reset, 1)

# 8. runSlideTransition -> Slide 1 poster mode, Slide 2 crisp crossfade, Slide 10 Light Collapse & Bloom End Card!
old_rst = """  function runSlideTransition(fromNum, toNum, beatIdx, dir) {
    if (activeTl && activeTl.isActive()) activeTl.progress(1).kill();

    if (fromNum === 1 && toNum !== 1) resetVideo(vid1, true);
    if (fromNum === 10 && toNum !== 10) {
      resetVideo(vid2, true);
      if (endFormationCtrl) endFormationCtrl.finishNow();
      endLogo.setActive(false);
      inEndCard = false;
      endCard.classList.remove("is-visible");
      gsap.set(endCard, { opacity: 0 });
    }

    const fromEl = slideEls[fromNum - 1];
    const toEl = slideEls[toNum - 1];
    const toMeta = slideMeta[toNum - 1];

    // §6D.7 Buffer Video 2 before Slide 10 starts
    if (toNum >= 8 && vid2.readyState < 3 && !vid2Buffered) {
      try { vid2.load(); } catch (_) {}
    }

    currentSlide = toNum;
    currentBeat = beatIdx;
    if (toNum !== 10) {
      inEndCard = false;
      endCard.classList.remove("is-visible");
    }"""

new_rst = """  function runSlideTransition(fromNum, toNum, beatIdx, dir, opts = {}) {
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
    currentBeat = beatIdx;"""
assert old_rst in code
code = code.replace(old_rst, new_rst, 1)

# Remove inEndCard = false in onReverseComplete
code = code.replace("        inEndCard = false;\n", "")

# Adjust Slide 1->2 outgoing overlap & Slide 10 transition
old_out_fade = """      if (!prefersReducedMotion && !lowTier) {
        tl.to(getContainerEls(fromEl).items, { opacity: 0, y: -14 * dir, duration: 0.24, ease: "silk" }, 0);
      }
      tl.to(fromEl, { opacity: 0, duration: (prefersReducedMotion || lowTier) ? 0.18 : 0.28, ease: "silk" }, (prefersReducedMotion || lowTier) ? 0 : 0.04);"""
new_out_fade = """      if (!prefersReducedMotion && !lowTier) {
        tl.to(getContainerEls(fromEl).items, { opacity: 0, y: -14 * dir, duration: 0.24, ease: "silk" }, 0);
      }
      const fromDur = (fromNum === 1 && toNum === 2) ? 0.44 : ((prefersReducedMotion || lowTier) ? 0.18 : 0.28);
      tl.to(fromEl, { opacity: 0, duration: fromDur, ease: "silk" }, (prefersReducedMotion || lowTier) ? 0 : 0.04);"""
assert old_out_fade in code
code = code.replace(old_out_fade, new_out_fade, 1)

# Adjust case 2 to ensure <=0.34s transition into Slide 2 content from video (no black gap >0.5s!)
old_c2 = """        case 2: {
          tl.set("#trBloom", { scale: rev ? 2.4 : 0.2, opacity: 0 }, enterStart)
            .set("#trLensFlare", { opacity: 0, scaleX: 0.1 }, enterStart)
            .set("#insetFrame", { opacity: 0 }, enterStart)
            .to("#trBloom", { scale: rev ? 0.2 : 2.5, opacity: 0.9, duration: 0.56, ease: "silk" }, enterStart)
            .to("#trLensFlare", { opacity: 0.95, scaleX: 1.15, duration: 0.48, ease: "glide" }, enterStart + 0.20)
            .to(toEl, { opacity: 1, duration: 0.35, ease: "silk" }, enterStart + 0.34)
            .to("#insetFrame", { opacity: 1, duration: 0.65, ease: "silk" }, enterStart + 0.30)
            .to("#trLensFlare", { opacity: 0, duration: 0.48, ease: "silk" }, enterStart + 0.60)
            .to("#trBloom", { opacity: 0, duration: 0.58, ease: "glide" }, enterStart + 0.48);
          break;
        }"""
new_c2 = """        case 2: {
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
        }"""
assert old_c2 in code
code = code.replace(old_c2, new_c2, 1)

# Replace case 10 with Light Collapse & Bloom + MotionPath converging dust + Hero2 formation
old_c10 = """        case 10: {
          gsap.set("#trGlint", { opacity: 0 });
          gsap.set("#trGlintBar", { opacity: 0, scaleX: 0.2 });
          tl.to("#trGlint", { opacity: 1, duration: 0.20, ease: "glide" }, 0)
            .to("#trGlintBar", { opacity: 0.9, scaleX: 1, duration: 0.20, ease: "silk" }, 0.05)
            .set(toEl, { opacity: 1 }, 0.22)
            .to("#trGlint", { opacity: 0, duration: 0.26, ease: "silk" }, 0.24)
            .to("#trGlintBar", { opacity: 0, duration: 0.22, ease: "silk" }, 0.25);
          break;
        }"""
new_c10 = """        case 10: {
          if (!prefersReducedMotion && (window.__QUALITY_TIER__ || 3) > 1) {
            convergeMode = true;
            convergeStart = performance.now();
          }
          tl.set(toEl, { opacity: 0 }, enterStart)
            .set("#trBloom", { scale: 1.8, opacity: 0 }, enterStart)
            .set("#endDustGroup", { opacity: 1 }, enterStart)
            .to("#endDust1", { motionPath: { path: "#endDustPath1", align: "#endDustPath1", alignOrigin: [0.5, 0.5] }, duration: 0.85, ease: "glide" }, enterStart)
            .to("#endDust2", { motionPath: { path: "#endDustPath2", align: "#endDustPath2", alignOrigin: [0.5, 0.5] }, duration: 0.85, ease: "glide" }, enterStart + 0.04)
            .to("#endDust3", { motionPath: { path: "#endDustPath3", align: "#endDustPath3", alignOrigin: [0.5, 0.5] }, duration: 0.85, ease: "glide" }, enterStart + 0.06)
            .to("#endDust4", { motionPath: { path: "#endDustPath4", align: "#endDustPath4", alignOrigin: [0.5, 0.5] }, duration: 0.85, ease: "glide" }, enterStart + 0.08)
            .to("#trBloom", { scale: 0.25, opacity: 0.92, duration: 0.58, ease: "glide" }, enterStart + 0.14)
            .to(toEl, { opacity: 1, duration: 0.52, ease: "silk" }, enterStart + 0.28)
            .to("#trBloom", { scale: 2.2, opacity: 0, duration: 0.62, ease: "silk" }, enterStart + 0.72)
            .to("#endDustGroup", { opacity: 0, duration: 0.25, ease: "silk" }, enterStart + 0.78);
          break;
        }"""
assert old_c10 in code
code = code.replace(old_c10, new_c10, 1)

# Update post-transition triggers in runSlideTransition
old_post_call = """    if (!toMeta.isVideo) {
      const targetContainer = toMeta.beats[beatIdx] || toEl;
      if (prefersReducedMotion || lowTier) {
        if (toMeta.persistentHead) revealContainerItems(tl, toMeta.persistentHead, 0, toNum);
        if (toMeta.goldenChrome && beatIdx >= 1) toMeta.goldenChrome.forEach((n) => revealContainerItems(tl, n, 0, toNum));
        revealContainerItems(tl, targetContainer, 0, toNum);
      } else {
        const revealDelay = (toNum === 5 || toNum === 7) ? 0.10 : 0.26;
        if (toMeta.persistentHead) revealContainerItems(tl, toMeta.persistentHead, enterStart + (toNum === 5 || toNum === 7 ? 0.06 : 0.16), toNum);
        if (toMeta.goldenChrome && beatIdx >= 1) toMeta.goldenChrome.forEach((n) => revealContainerItems(tl, n, enterStart + 0.12, toNum));
        revealContainerItems(tl, targetContainer, enterStart + revealDelay, toNum);
      }
    }

    if (toNum === 1 && fromNum !== 1 && hasStarted) {
      tl.call(() => playVideoWithAudio(vid1), null, ">-0.02");
    } else if (toNum === 10 && !inEndCard && hasStarted) {
      tl.call(() => playVideoWithAudio(vid2), null, ">-0.02");
    }"""
new_post_call = """    if (toNum === 10) {
      endLogo.setActive(true);
      const endCanvas = document.getElementById("endLogoCanvas");
      if (endFormationCtrl) endFormationCtrl.finishNow();
      tl.call(() => {
        if (currentSlide === 10) {
          endFormationCtrl = window.__PSMLOGO__.runFormation(endCanvas, endLogo);
        }
      }, null, enterStart + 0.18);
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
    }"""
assert old_post_call in code
code = code.replace(old_post_call, new_post_call, 1)

# 9. Remove showEndCard / vid2 listener / fix isVideoSlideActive, vid1 ended, Slide 1 Play/Pause Glyph
old_vid_block = """  function showEndCard() {
    if (activeTl && activeTl.isActive()) activeTl.progress(1).kill();
    try { vid2.pause(); } catch (_) {}
    inEndCard = true;
    applyTheme(10, 0, false);
    updateNumberNav(10);
    endCard.classList.add("is-visible");
    endLogo.setActive(true);

    if (!prefersReducedMotion && (window.__QUALITY_TIER__ || 3) > 1) {
      convergeMode = true;
      convergeStart = performance.now();
    }

    const endCanvas = document.getElementById("endLogoCanvas");
    if (endFormationCtrl) endFormationCtrl.finishNow();
    setDustPaused(true);
    endFormationCtrl = window.__PSMLOGO__.runFormation(endCanvas, endLogo, () => {
      if (inEndCard && (window.__QUALITY_TIER__ || 3) > 1) setDustPaused(false);
    });

    activeTrStart = performance.now();
    const tl = gsap.timeline({
      defaults: { force3D: true },
      onComplete: () => {
        activeTl = null;
        try { if (vid2.paused && vid2.currentTime !== 0) vid2.currentTime = 0; } catch (_) {}
        completeOrDrainQueue();
      }
    });
    activeTl = tl;

    if (prefersReducedMotion || (window.__QUALITY_TIER__ || 3) <= 1) {
      tl.to(endCard, { opacity: 1, duration: 0.25, ease: "silk" }, 0);
    } else {
      gsap.set(endCard, { opacity: 0 });
      tl.to(endCard, { opacity: 1, duration: 0.62, ease: "silk" }, 0.14)
        .fromTo(endCard.querySelectorAll(".end-rule, .end-title"),
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.80, stagger: 0.14, ease: "silk", clearProps: "transform" },
          1.42
        );
    }
  }

  function isVideoSlideActive(v) {
    if (v === vid1) return currentSlide === 1;
    if (v === vid2) return currentSlide === 10 && !inEndCard;
    return false;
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
    if (currentSlide === 1) jumpToSlide(2, 0);
  });
  vid2.addEventListener("ended", () => {
    if (currentSlide === 10 && !inEndCard) showEndCard();
  });"""

new_vid_block = """  function showVideoGlyph(mode) {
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
  });"""
assert old_vid_block in code
code = code.replace(old_vid_block, new_vid_block, 1)

# 10. Clean nextAction / prevAction / jumpToSlide
old_actions = """  function nextAction() {
    if (!hasStarted) return;
    if (activeTl && activeTl.isActive()) {
      handleActiveInterruption({ type: "next" });
      return;
    }
    if (currentSlide === 10) {
      if (!inEndCard) showEndCard();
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
    if (currentSlide === 10 && inEndCard) {
      inEndCard = false;
      endCard.classList.remove("is-visible");
      gsap.set(endCard, { opacity: 0 });
      runSlideTransition(10, 9, slideMeta[8].beats.length - 1, -1);
      return;
    }
    const meta = slideMeta[currentSlide - 1];
    if (meta.beats.length > 1 && currentBeat > 0) {
      switchBeat(currentSlide, currentBeat, currentBeat - 1, -1);
    } else if (currentSlide > 1) {
      const prevNum = currentSlide - 1;
      const prevBeats = slideMeta[prevNum - 1].beats.length;
      runSlideTransition(currentSlide, prevNum, Math.max(0, prevBeats - 1), -1);
    }
  }

  function jumpToSlide(targetNum, beatIdx) {
    if (!hasStarted) {
      hasStarted = true;
      startGate.classList.add("is-hidden");
    }
    if (activeTl && activeTl.isActive()) {
      handleActiveInterruption({ type: "jump", slide: targetNum, beat: beatIdx });
      return;
    }
    if (targetNum === currentSlide && currentBeat === beatIdx && !inEndCard) return;
    const dir = targetNum >= currentSlide ? 1 : -1;
    runSlideTransition(currentSlide, targetNum, beatIdx, dir);
  }"""

new_actions = """  function nextAction() {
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
  }"""
assert old_actions in code
code = code.replace(old_actions, new_actions, 1)

# Clean prewarmPresentation references to vid2 / endCard inline style + add endDustPaths dryMotion
old_dry = """          .to("#leafOrb3", { motionPath: { path: "#leafPath3", align: "#leafPath3", alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)"""
new_dry = """          .to("#leafOrb3", { motionPath: { path: "#leafPath3", align: "#leafPath3", alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)
          .to("#endDust1", { motionPath: { path: "#endDustPath1", align: "#endDustPath1", alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)
          .to("#endDust2", { motionPath: { path: "#endDustPath2", align: "#endDustPath2", alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)
          .to("#endDust3", { motionPath: { path: "#endDustPath3", align: "#endDustPath3", alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)
          .to("#endDust4", { motionPath: { path: "#endDustPath4", align: "#endDustPath4", alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)"""
assert old_dry in code
code = code.replace(old_dry, new_dry, 1)

old_end_warm = """          if (withEnd && slideEls[9]) {
            slideEls[9].style.opacity = "0.005";
            slideEls[9].style.zIndex = "9";
            const v2 = document.getElementById("vid2");
            if (v2) v2.style.opacity = "0";
            endCard.style.opacity = "0.005";
            endCard.style.zIndex = "9";
            gsap.set(endLogo.root, { opacity: 0.005 });
            gsap.set(endLogo.kalaStage.querySelector(".psm-kala-spinner"), { rotationY: 45 });
            slideEls[9].querySelectorAll(".end-rule, .end-title").forEach((n) => allNodes.push(n));
          }"""
new_end_warm = """          if (withEnd && slideEls[9]) {
            slideEls[9].style.opacity = "0.005";
            slideEls[9].style.zIndex = "9";
            gsap.set(endLogo.root, { opacity: 0.005 });
            gsap.set(endLogo.kalaStage.querySelector(".psm-kala-spinner"), { rotationY: 45 });
            slideEls[9].querySelectorAll(".end-rule, .end-title").forEach((n) => allNodes.push(n));
          }"""
assert old_end_warm in code
code = code.replace(old_end_warm, new_end_warm, 1)

old_end_warm_clean = """                  if (withEnd && slideEls[9]) {
                    slideEls[9].style.opacity = "0";
                    slideEls[9].style.zIndex = "1";
                    const v2 = document.getElementById("vid2");
                    if (v2) v2.style.opacity = "";
                    endCard.style.opacity = "";
                    endCard.style.zIndex = "";
                    gsap.set(endLogo.root, { opacity: 0 });
                    gsap.set(endLogo.kalaStage.querySelector(".psm-kala-spinner"), { rotationY: 0 });
                  }"""
new_end_warm_clean = """                  if (withEnd && slideEls[9]) {
                    slideEls[9].style.opacity = "0";
                    slideEls[9].style.zIndex = "1";
                    gsap.set(endLogo.root, { opacity: 0 });
                    gsap.set(endLogo.kalaStage.querySelector(".psm-kala-spinner"), { rotationY: 0 });
                  }"""
assert old_end_warm_clean in code
code = code.replace(old_end_warm_clean, new_end_warm_clean, 1)

# 11. Fullscreen button blur, msfullscreenchange & Key/Click/Touch & Always-Shown Start Gate on load
old_fs_ev = """  btnFullscreen.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleFullscreen();
  });
  document.addEventListener("fullscreenchange", syncFSIcon);
  document.addEventListener("webkitfullscreenchange", syncFSIcon);"""
new_fs_ev = """  btnFullscreen.addEventListener("click", (e) => {
    e.stopPropagation();
    btnFullscreen.blur();
    toggleFullscreen();
  });
  document.addEventListener("fullscreenchange", syncFSIcon);
  document.addEventListener("webkitfullscreenchange", syncFSIcon);
  document.addEventListener("MSFullscreenChange", syncFSIcon);"""
assert old_fs_ev in code
code = code.replace(old_fs_ev, new_fs_ev, 1)

old_input_block = """  window.addEventListener("keydown", (e) => {
    if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      toggleFullscreen();
      return;
    }
    if (!hasStarted) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " " || e.key === "PageDown") {
      e.preventDefault();
      nextAction();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") {
      e.preventDefault();
      prevAction();
    } else if (e.key === "Home") {
      e.preventDefault();
      jumpToSlide(1, 0);
    } else if (e.key === "End") {
      e.preventDefault();
      if (currentSlide === 10 && !inEndCard) showEndCard();
      else jumpToSlide(10, 0);
    }
  });

  document.getElementById("stage").addEventListener("click", (e) => {
    if (!hasStarted) return;
    if (e.target.closest("#btnFullscreen") || e.target.closest("#slideNumbers") || e.target.closest("#startGate")) return;
    nextAction();
  });

  let lastWheelAt = 0;
  Observer.create({
    target: window,
    type: "touch,wheel",
    tolerance: 45,
    preventDefault: false,
    allowClicks: true,
    onLeft: () => { if (hasStarted) nextAction(); },
    onRight: () => { if (hasStarted) prevAction(); },
    onDown: () => {
      const now = Date.now();
      if (hasStarted && now - lastWheelAt > 420) {
        lastWheelAt = now;
        nextAction();
      }
    },
    onUp: () => {
      const now = Date.now();
      if (hasStarted && now - lastWheelAt > 420) {
        lastWheelAt = now;
        prevAction();
      }
    }
  });

  // -------------------------------------------------------------------------
  // Startup & Autoplay Gate (§1 + §6D.5 + §6F)
  // -------------------------------------------------------------------------
  function beginPresentation(tryFS) {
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
  startGate.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      beginPresentation(true);
    }
  });

  function showBlockedStartGate() {
    resetVideo(vid1);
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

    // Pre-warm fonts, image textures, and WebGL shader presets immediately
    prewarmPresentation();

    vid1.muted = false;
    vid1.volume = 1.0;
    const p = vid1.play();
    if (p && p.then) {
      p.then(() => {
        hasStarted = true;
        startGate.classList.add("is-hidden");
        syncLogoAndFullscreen(1, true);
      }).catch(() => {
        showBlockedStartGate();
      });
    } else {
      showBlockedStartGate();
    }
  });

  window.__PRES__ = {
    jumpToSlide,
    switchBeat: (s, b) => {
      if (currentSlide !== s || slideMeta[s - 1].beats.length <= 1) jumpToSlide(s, b);
      else switchBeat(s, currentBeat, b, b >= currentBeat ? 1 : -1);
    },
    showEndCard,
    nextAction,
    prevAction,
    snapActive,
    prewarmPresentation,
    logoCtrl: () => ({ cornerLogo, gateLogo, endLogo }),
    perfTelemetry: () => {
      const gls = window.__GLBG__ ? window.__GLBG__.getStats() : {};
      return {
        prewarmFinished,
        vid2Buffered,
        qualityTier: gls.qualityTier || window.__QUALITY_TIER__,
        webglStats: gls
      };
    },
    state: () => ({ currentSlide, currentBeat, inEndCard, hasStarted, slideCount: slideEls.length, isTransitioning: Boolean(activeTl || queuedAction) })
  };
})();"""

new_input_block = """  window.addEventListener("keydown", (e) => {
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
})();"""
assert old_input_block in code
code = code.replace(old_input_block, new_input_block, 1)

open(DST, "w", encoding="utf-8").write(code)
print("Generated _stage/app/js/app.js successfully, bytes=", len(code))
