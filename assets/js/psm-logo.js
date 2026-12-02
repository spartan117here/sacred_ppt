/* Sacred Malas — Dual Animated Interactive PSM Logo System (§6C + §6D + §6F) */
(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SLICE_COUNT = prefersReducedMotion ? 1 : 6;

  const LOGO_VARIANTS = {
    corner: {
      kalaSrc: "assets/logo_kalasam.png",
      baseSrc: "assets/logo_base.png",
      alt: "Pothys Swarna Mahal — Idhu Paripooranathin Adayalam",
      getData: () => window.PSM_LOGO_DATA
    },
    hero2: {
      kalaSrc: "assets/logo2_kalasam.png",
      baseSrc: "assets/logo2_base.png",
      alt: "Pothys Swarna Mahal",
      getData: () => window.PSM_LOGO2_DATA
    }
  };

  // Offscreen pixel cache built once per variant from data URI (100% file:// untainted)
  const sampledCache = {};
  function getSampledLogoPoints(variant = "hero2") {
    const key = variant === "corner" ? "corner" : "hero2";
    if (sampledCache[key]) return sampledCache[key];

    sampledCache[key] = new Promise((resolve) => {
      const cfg = LOGO_VARIANTS[key];
      const data = cfg.getData();
      if (!data) {
        resolve([]);
        return;
      }
      const w = data.sampleW;
      const h = data.sampleH;
      const imgK = new Image();
      const imgB = new Image();
      let loaded = 0;

      function onBothLoaded() {
        loaded++;
        if (loaded < 2) return;
        const off = document.createElement("canvas");
        off.width = w;
        off.height = h;
        const ctx = off.getContext("2d", { willReadFrequently: true });

        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(imgK, 0, 0, w, h);
        const pxK = ctx.getImageData(0, 0, w, h).data;

        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(imgB, 0, 0, w, h);
        const pxB = ctx.getImageData(0, 0, w, h).data;

        const pts = [];
        const step = 3;
        const cx = w * 0.5;
        const cy = h * 0.5;
        for (let y = 0; y < h; y += step) {
          for (let x = 0; x < w; x += step) {
            const i = (y * w + x) * 4;
            const ak = pxK[i + 3];
            const ab = pxB[i + 3];
            if (ak > 45) {
              pts.push({
                nx: x / w,
                ny: y / h,
                rgb: `${pxK[i]},${pxK[i + 1]},${pxK[i + 2]}`,
                isKala: true,
                dist: Math.hypot((x - cx) / w, (y - cy) / h)
              });
            } else if (ab > 45) {
              pts.push({
                nx: x / w,
                ny: y / h,
                rgb: `${pxB[i]},${pxB[i + 1]},${pxB[i + 2]}`,
                isKala: false,
                dist: Math.hypot((x - cx) / w, (y - cy) / h)
              });
            }
          }
        }
        resolve(pts);
      }

      imgK.onload = onBothLoaded;
      imgB.onload = onBothLoaded;
      imgK.src = data.kalaUri;
      imgB.src = data.baseUri;
    });
    return sampledCache[key];
  }

  // Eagerly pre-sample hero2 (Gate & End Card) so zero work occurs during transitions
  getSampledLogoPoints("hero2");

  function buildLayeredLogoInstance(container, opts = {}) {
    const isCorner = !!opts.isCorner;
    const variant = opts.logoVariant || (isCorner ? "corner" : "hero2");
    const cfg = LOGO_VARIANTS[variant] || LOGO_VARIANTS.corner;
    const data = cfg.getData();
    const thicknessPx = isCorner ? 7 : 12;

    const root = document.createElement("div");
    root.className = "psm-logo-unit" + (isCorner ? " psm-logo-unit--corner" : " psm-logo-unit--hero");
    root.dataset.logoVariant = variant;

    const aura = document.createElement("div");
    aura.className = "psm-warm-aura";
    root.appendChild(aura);

    const tiltWrap = document.createElement("div");
    tiltWrap.className = "psm-tilt-wrap";

    const baseImg = document.createElement("img");
    baseImg.className = "psm-base-layer";
    // Corner logo renders at <= 150px wide; use 424x259 Retina-crisp data URI to avoid 44x oversized GPU tile uploads
    baseImg.src = (isCorner && data && data.baseUri) ? data.baseUri : cfg.baseSrc;
    baseImg.alt = cfg.alt;
    baseImg.draggable = false;
    tiltWrap.appendChild(baseImg);

    const kalaStage = document.createElement("div");
    kalaStage.className = "psm-kala-stage";
    const kalaSpinner = document.createElement("div");
    kalaSpinner.className = "psm-kala-spinner";

    for (let s = 0; s < SLICE_COUNT; s++) {
      const slice = document.createElement("img");
      slice.className = "psm-kala-slice";
      const isFront = s === SLICE_COUNT - 1;
      slice.src = ((isCorner || !isFront) && data && data.kalaUri) ? data.kalaUri : cfg.kalaSrc;
      slice.alt = "";
      slice.setAttribute("aria-hidden", "true");
      slice.draggable = false;
      if (SLICE_COUNT > 1) {
        const t = s / (SLICE_COUNT - 1);
        const z = ((t - 0.5) * thicknessPx).toFixed(2);
        slice.style.transform = s === 0 ? `translateZ(${z}px) scaleX(-1)` : `translateZ(${z}px)`;
        slice.style.opacity = isFront ? "1" : (0.72 - Math.abs(t - 0.5) * 0.34).toFixed(2);
      }
      kalaSpinner.appendChild(slice);
    }

    const specWrap = document.createElement("div");
    specWrap.className = "psm-kala-spec-wrap";
    if (SLICE_COUNT > 1) {
      specWrap.style.transform = `translateZ(${(thicknessPx / 2 + 0.6).toFixed(2)}px)`;
    }
    if (data && data.kalaUri) {
      const mUrl = `url("${data.kalaUri}")`;
      specWrap.style.webkitMaskImage = mUrl;
      specWrap.style.maskImage = mUrl;
      specWrap.style.webkitMaskSize = "contain";
      specWrap.style.maskSize = "contain";
      specWrap.style.webkitMaskPosition = "center";
      specWrap.style.maskPosition = "center";
      specWrap.style.webkitMaskRepeat = "no-repeat";
      specWrap.style.maskRepeat = "no-repeat";
    }
    const specSweep = document.createElement("div");
    specSweep.className = "psm-kala-spec";
    specWrap.appendChild(specSweep);
    kalaSpinner.appendChild(specWrap);

    kalaStage.appendChild(kalaSpinner);
    tiltWrap.appendChild(kalaStage);

    const sparkles = document.createElement("div");
    sparkles.className = "psm-crown-sparkles";
    for (let i = 0; i < 4; i++) {
      const sp = document.createElement("span");
      sp.className = "psm-sp psm-sp--" + (i + 1);
      sparkles.appendChild(sp);
    }
    tiltWrap.appendChild(sparkles);

    root.appendChild(tiltWrap);
    container.appendChild(root);

    let rotY = 0;
    let spinTween = null;
    let hoverAccelerated = false;
    let isVisible = true;
    let cachedRect = null;

    function spinKalasam(spinCfg = {}) {
      if (prefersReducedMotion || !isVisible) return;
      const turns = spinCfg.turns || 1;
      const duration = spinCfg.duration || 1.5;
      const ease = spinCfg.ease || "glide";
      if (spinTween) spinTween.kill();
      rotY += 360 * turns;
      kalaSpinner.style.willChange = "transform";
      spinTween = gsap.to(kalaSpinner, {
        rotationY: rotY,
        duration,
        ease,
        force3D: true,
        onComplete: () => {
          spinTween = null;
          kalaSpinner.style.willChange = "auto";
        }
      });
      gsap.fromTo(specSweep, { xPercent: -110, opacity: 0 }, {
        xPercent: 120,
        opacity: 0.9,
        duration: Math.min(0.95, duration * 0.72),
        ease: "silk",
        force3D: true,
        onComplete: () => gsap.set(specSweep, { opacity: 0 })
      });
      if (spinCfg.burst) {
        gsap.fromTo(sparkles.children,
          { scale: 0, opacity: 0 },
          { scale: 1.5, opacity: 1, duration: 0.28, stagger: 0.04, yoyo: true, repeat: 1, ease: "silk", force3D: true }
        );
      }
    }

    function acknowledgePulse() {
      if (prefersReducedMotion || !isVisible) return;
      gsap.fromTo(root, { scale: 1 }, { scale: 1.055, duration: 0.26, yoyo: true, repeat: 1, ease: "silk", force3D: true });
      spinKalasam({ turns: 1, duration: 1.45, ease: "glide" });
    }

    let breathTween = null;
    let sparkleTween = null;
    if (!prefersReducedMotion) {
      breathTween = gsap.to(kalaStage, { y: -2, duration: 2.6, repeat: -1, yoyo: true, ease: "sine.inOut", force3D: true });
      sparkleTween = gsap.to(sparkles.children, {
        opacity: 0.75,
        scale: 1.15,
        duration: 1.6,
        stagger: { each: 0.4, repeat: -1, yoyo: true },
        ease: "sine.inOut",
        force3D: true
      });
    }

    const idleInterval = setInterval(() => {
      const isTr = window.__PRES__ && window.__PRES__.state && window.__PRES__.state().isTransitioning;
      if (!document.hidden && isVisible && !hoverAccelerated && !prefersReducedMotion && !isTr && (window.__QUALITY_TIER__ || 3) > 1) {
        spinKalasam({ turns: 1, duration: 1.6, ease: "glide" });
      }
    }, 7000);

    if (!prefersReducedMotion) {
      const rxTo = gsap.quickTo(tiltWrap, "rotationX", { duration: 0.3, ease: "silk" });
      const ryTo = gsap.quickTo(tiltWrap, "rotationY", { duration: 0.3, ease: "silk" });
      const bxTo = gsap.quickTo(baseImg, "x", { duration: 0.32, ease: "silk" });
      const byTo = gsap.quickTo(baseImg, "y", { duration: 0.32, ease: "silk" });

      root.addEventListener("mouseenter", () => {
        hoverAccelerated = true;
        cachedRect = root.getBoundingClientRect();
        tiltWrap.style.willChange = "transform";
        gsap.to(aura, { opacity: 1, scale: 1.1, duration: 0.35, ease: "silk", force3D: true });
        spinKalasam({ turns: 1, duration: 0.85, ease: "glide" });
      });

      root.addEventListener("mousemove", (e) => {
        if (!cachedRect) cachedRect = root.getBoundingClientRect();
        const px = (e.clientX - cachedRect.left) / Math.max(cachedRect.width, 1) - 0.5;
        const py = (e.clientY - cachedRect.top) / Math.max(cachedRect.height, 1) - 0.5;
        rxTo(-py * 24);
        ryTo(px * 24);
        bxTo(-px * 4);
        byTo(-py * 4);
      }, { passive: true });

      root.addEventListener("mouseleave", () => {
        hoverAccelerated = false;
        cachedRect = null;
        tiltWrap.style.willChange = "auto";
        rxTo(0);
        ryTo(0);
        bxTo(0);
        byTo(0);
        gsap.to(aura, { opacity: 0.72, scale: 1, duration: 0.4, ease: "silk", force3D: true });
      });

      window.addEventListener("resize", () => { cachedRect = null; }, { passive: true });
    }

    if (isCorner || opts.preventAdvance) {
      root.addEventListener("pointerdown", (e) => e.stopPropagation());
      root.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        spinKalasam({ turns: 2, duration: 1.35, ease: "back.out(1.25)", burst: true });
      });
    }

    return {
      root,
      variant,
      baseImg,
      kalaStage,
      tiltWrap,
      spinKalasam,
      acknowledgePulse,
      setActive(v) {
        isVisible = !!v;
        if (breathTween) {
          if (v && !document.hidden) breathTween.play();
          else breathTween.pause();
        }
        if (sparkleTween) {
          if (v && !document.hidden) sparkleTween.play();
          else sparkleTween.pause();
        }
      },
      destroy() {
        clearInterval(idleInterval);
      }
    };
  }

  let cachedFlashSprite = null;
  function getFlashSprite() {
    if (cachedFlashSprite) return cachedFlashSprite;
    const sz = 256;
    const c = document.createElement("canvas");
    c.width = sz;
    c.height = sz;
    const fctx = c.getContext("2d");
    const half = sz * 0.5;
    const grad = fctx.createRadialGradient(half, half, 2, half, half, half);
    grad.addColorStop(0, "rgba(255, 245, 200, 0.85)");
    grad.addColorStop(0.5, "rgba(212, 175, 95, 0.35)");
    grad.addColorStop(1, "rgba(212, 175, 95, 0)");
    fctx.fillStyle = grad;
    fctx.fillRect(0, 0, sz, sz);
    cachedFlashSprite = c;
    return c;
  }

  // Pixel-sampled Canvas Formation Animation (Gate & End Card — hero2 variant)
  function runLogoFormation(canvasEl, heroInstance, onDone) {
    const heroRoot = heroInstance.root;
    const variant = heroInstance.variant || "hero2";
    if (prefersReducedMotion || !canvasEl || (window.__QUALITY_TIER__ || 3) <= 1) {
      gsap.set(heroRoot, { opacity: 1 });
      if (canvasEl) canvasEl.style.opacity = "0";
      if (onDone) onDone();
      return { finishNow: () => { gsap.set(heroRoot, { opacity: 1 }); if (onDone) onDone(); } };
    }

    let killed = false;
    let rafId = null;
    const state = { progress: 0, flash: 0 };
    gsap.set(heroRoot, { opacity: 0 });
    canvasEl.style.opacity = "1";

    const ctx = canvasEl.getContext("2d");
    let tl = null;
    let activePts = [];

    const parent = canvasEl.parentElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.0) * 0.68;
    const pw = parent && parent.clientWidth > 10 ? parent.clientWidth : window.innerWidth;
    const ph = parent && parent.clientHeight > 10 ? parent.clientHeight : window.innerHeight;
    const tw = Math.max(1, Math.round(pw * dpr));
    const th = Math.max(1, Math.round(ph * dpr));
    if (canvasEl.width !== tw) canvasEl.width = tw;
    if (canvasEl.height !== th) canvasEl.height = th;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, pw, ph);

    function finishNow() {
      if (killed) return;
      killed = true;
      if (tl) tl.progress(1).kill();
      if (rafId) cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
      canvasEl.style.opacity = "0";
      gsap.set(heroRoot, { opacity: 1 });
      if (onDone) onDone();
    }

    getSampledLogoPoints(variant).then((allPts) => {
      if (killed || !allPts.length) {
        gsap.to(heroRoot, { opacity: 1, duration: 0.4, onComplete: () => { if (onDone) onDone(); } });
        return;
      }

      const stride = (window.__PARTICLE_SCALE__ || 1) < 0.75 ? 2 : 1;
      activePts = [];
      for (let i = 0; i < allPts.length; i += stride) {
        const p = allPts[i];
        const angle = Math.random() * Math.PI * 2;
        const rad = 180 + Math.random() * 440;
        const delay = p.isKala ? (0.28 + p.dist * 0.35) : (p.dist * 0.42);
        // Quantize fill color to 16-level per channel so Canvas2D sets fillStyle by sorted batch (~60 changes/frame instead of 5000!)
        const parts = p.rgb.split(",");
        const qr = (Math.round(parseInt(parts[0], 10) / 16) * 16);
        const qg = (Math.round(parseInt(parts[1], 10) / 16) * 16);
        const qb = (Math.round(parseInt(parts[2], 10) / 16) * 16);
        activePts.push({
          ...p,
          qColor: `rgb(${Math.min(255, qr)},${Math.min(255, qg)},${Math.min(255, qb)})`,
          sx: Math.cos(angle) * rad,
          sy: Math.sin(angle) * rad * 0.72,
          swirl: (Math.random() - 0.5) * 140,
          delay: Math.min(0.42, delay),
          size: p.isKala ? 2.65 : 2.35
        });
      }
      activePts.sort((a, b) => (a.qColor < b.qColor ? -1 : a.qColor > b.qColor ? 1 : 0));

      const flashSprite = getFlashSprite();

      // Single layout read outside the rAF loop
      let logoRect = heroRoot.getBoundingClientRect();
      let canvasRect = canvasEl.getBoundingClientRect();
      if (logoRect.width < 10) {
        logoRect = { left: (pw - 320) * 0.5, top: (ph - 174) * 0.45, width: 320, height: 174 };
      }

      const ox = logoRect.left - canvasRect.left;
      const oy = logoRect.top - canvasRect.top;
      const lw = logoRect.width || 320;
      const lh = logoRect.height || 174;
      const cw = canvasRect.width || pw;
      const ch = canvasRect.height || ph;

      function renderFrame() {
        if (killed) return;
        ctx.clearRect(0, 0, cw, ch);

        const tGlobal = state.progress;
        ctx.globalAlpha = Math.min(1, 0.28 + tGlobal * 0.85);
        let prevCol = "";
        for (let i = 0; i < activePts.length; i++) {
          const pt = activePts[i];
          if (pt.qColor !== prevCol) {
            prevCol = pt.qColor;
            ctx.fillStyle = prevCol;
          }
          const local = Math.max(0, Math.min(1, (tGlobal - pt.delay * 0.55) / Math.max(0.2, 1 - pt.delay * 0.55)));
          const e = local === 1 ? 1 : 1 - Math.pow(2, -10 * local);
          const inv = 1 - e;
          const arc = Math.sin(e * Math.PI) * pt.swirl;
          const px = ox + pt.nx * lw + pt.sx * inv + arc * 0.35;
          const py = oy + pt.ny * lh + pt.sy * inv - Math.abs(arc) * 0.25;
          ctx.fillRect(px, py, pt.size, pt.size);
        }
        ctx.globalAlpha = 1;

        if (state.flash > 0.01) {
          const fx = ox + lw * 0.5;
          const fy = oy + lh * 0.26;
          const rad = lw * 0.45;
          ctx.globalAlpha = state.flash;
          ctx.drawImage(flashSprite, fx - rad, fy - rad, rad * 2, rad * 2);
          ctx.globalAlpha = 1;
        }

        if (tGlobal < 1 && !killed) {
          rafId = requestAnimationFrame(renderFrame);
        }
      }

      rafId = requestAnimationFrame(renderFrame);

      tl = gsap.timeline({
        onComplete: () => {
          killed = true;
          ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
          canvasEl.style.opacity = "0";
          if (onDone) onDone();
        }
      });

      tl.to(state, { progress: 1, duration: 2.05, ease: "silk" }, 0)
        .to(state, { flash: 1, duration: 0.26, yoyo: true, repeat: 1 }, 1.50)
        .to(heroRoot, { opacity: 1, duration: 0.42, ease: "silk" }, 1.72)
        .to(canvasEl, { opacity: 0, duration: 0.36 }, 1.82)
        .call(() => heroInstance.spinKalasam({ turns: 1, duration: 1.4, ease: "glide" }), null, 1.85);
    });

    return { finishNow };
  }

  window.__PSMLOGO__ = {
    create(container, opts) {
      return buildLayeredLogoInstance(container, opts);
    },
    runFormation(canvasEl, heroInstance, onDone) {
      return runLogoFormation(canvasEl, heroInstance, onDone);
    },
    getSampledLogoPoints,
    getFlashSprite
  };
})();
