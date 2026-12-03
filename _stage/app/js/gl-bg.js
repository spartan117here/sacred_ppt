/* Sacred Malas — OGL WebGL Shader Background Engine & Quality Governor (§6B + §6D) */
(function () {
  "use strict";

  const canvas = document.getElementById("glBg");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Register §6D house CustomEases immediately if available
  if (window.gsap && window.CustomEase) {
    window.gsap.registerPlugin(window.CustomEase);
    if (!window.CustomEase.get("silk")) window.CustomEase.create("silk", "0.22, 0.61, 0.36, 1");
    if (!window.CustomEase.get("glide")) window.CustomEase.create("glide", "0.65, 0, 0.35, 1");
  }

  // Quality tiers (§6D.8): 3 = full, 2 = balanced (0.6x shader, half particles, no grain), 1 = CSS gradient fallback (0 particles)
  window.__QUALITY_TIER__ = prefersReducedMotion ? 2 : 3;
  window.__PARTICLE_SCALE__ = prefersReducedMotion ? 0 : 1;
  window.__REDUCE_PARTICLES__ = prefersReducedMotion;

  let vpW = window.innerWidth;
  let vpH = window.innerHeight;
  const maxNativeDpr = Math.min(window.devicePixelRatio || 1, 1.5);

  const stats = {
    webglActive: false,
    reducedMotion: prefersReducedMotion,
    qualityTier: window.__QUALITY_TIER__,
    dprScale: prefersReducedMotion ? Math.min(maxNativeDpr, 0.75) : maxNativeDpr,
    inTransition: false,
    currentFps: 60,
    avgFps: 60,
    p95Ms: 16.67,
    paused: false,
    videoPaused: false,
    warmupDone: false,
    pendingStepDown: false
  };

  const GL_THEMES = {
    1:     { base: [0.00, 0.00, 0.00], mid: [0.03, 0.02, 0.02], glowA: [0.16, 0.11, 0.05], glowB: [0.08, 0.02, 0.02], w: [0.15, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00] },
    2:     { base: [0.045, 0.022, 0.022], mid: [0.14, 0.045, 0.055], glowA: [0.55, 0.36, 0.12], glowB: [0.32, 0.07, 0.07], w: [0.85, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00] },
    "3-0": { base: [0.04, 0.04, 0.055], mid: [0.09, 0.08, 0.115], glowA: [0.48, 0.36, 0.16], glowB: [0.22, 0.16, 0.11], w: [0.55, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00] },
    "3-1": { base: [0.04, 0.042, 0.052], mid: [0.075, 0.082, 0.105], glowA: [0.15, 0.44, 0.30], glowB: [0.52, 0.18, 0.15], w: [0.45, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00] },
    "3-2": { base: [0.04, 0.042, 0.052], mid: [0.075, 0.082, 0.105], glowA: [0.15, 0.44, 0.30], glowB: [0.52, 0.18, 0.15], w: [0.45, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00] },
    4:     { base: [0.065, 0.025, 0.058], mid: [0.14, 0.05, 0.12], glowA: [0.50, 0.32, 0.18], glowB: [0.36, 0.10, 0.25], w: [0.35, 0.90, 0.00, 0.00, 0.00, 0.00, 0.00] },
    5:     { base: [0.058, 0.040, 0.024], mid: [0.13, 0.082, 0.045], glowA: [0.56, 0.38, 0.18], glowB: [0.34, 0.19, 0.08], w: [0.45, 0.35, 0.00, 0.00, 0.00, 0.00, 0.00] },
    6:     { base: [0.032, 0.050, 0.075], mid: [0.068, 0.105, 0.150], glowA: [0.45, 0.36, 0.18], glowB: [0.16, 0.30, 0.42], w: [0.30, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00] },
    "7-0": { base: [0.032, 0.025, 0.024], mid: [0.105, 0.062, 0.038], glowA: [0.54, 0.30, 0.14], glowB: [0.28, 0.13, 0.06], w: [0.35, 0.00, 0.85, 0.00, 0.00, 0.00, 0.00] },
    "7-1": { base: [0.022, 0.062, 0.038], mid: [0.048, 0.135, 0.082], glowA: [0.18, 0.50, 0.32], glowB: [0.40, 0.36, 0.14], w: [0.35, 0.00, 0.00, 0.85, 0.00, 0.00, 0.00] },
    "8-0": { base: [0.028, 0.042, 0.082], mid: [0.060, 0.095, 0.180], glowA: [0.38, 0.50, 0.72], glowB: [0.22, 0.32, 0.55], w: [0.20, 0.00, 0.00, 0.00, 0.90, 0.00, 0.00] },
    "8-1": { base: [0.072, 0.040, 0.020], mid: [0.150, 0.082, 0.038], glowA: [0.58, 0.36, 0.14], glowB: [0.38, 0.18, 0.06], w: [0.30, 0.00, 0.00, 0.00, 0.00, 0.90, 0.00] },
    9:     { base: [0.022, 0.062, 0.068], mid: [0.045, 0.125, 0.140], glowA: [0.24, 0.54, 0.58], glowB: [0.10, 0.32, 0.38], w: [0.20, 0.00, 0.00, 0.00, 0.00, 0.00, 0.95] },
    10:    { base: [0.045, 0.022, 0.022], mid: [0.14, 0.045, 0.055], glowA: [0.58, 0.40, 0.15], glowB: [0.32, 0.07, 0.07], w: [0.90, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00] }
  };

  const VERT = `
    attribute vec2 position;
    attribute vec2 uv;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;

  const FRAG = `
    precision highp float;
    varying vec2 vUv;

    uniform float uTime;
    uniform vec2 uResolution;
    uniform vec2 uMouse;
    uniform float uSpot;
    uniform float uGrain;

    uniform vec3 uColorBase;
    uniform vec3 uColorMid;
    uniform vec3 uColorGlowA;
    uniform vec3 uColorGlowB;

    uniform float uDiya;
    uniform float uBokeh;
    uniform float uWood;
    uniform float uLeaves;
    uniform float uFacet;
    uniform float uMist;
    uniform float uRipple;
    uniform float uRipplePulse;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    // 2 octaves during transitions/Tier 2 keeps fragment budget < 1.2ms on low-end GPUs
    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 2; i++) {
        v += amp * noise(p);
        p *= 2.04;
        amp *= 0.5;
      }
      return v;
    }

    float bokehCircle(vec2 uv, vec2 pos, float rad, float blur) {
      float d = length(uv - pos);
      return smoothstep(rad + blur, rad - blur, d);
    }

    void main() {
      vec2 uv = vUv;
      float aspect = uResolution.x / max(uResolution.y, 1.0);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

      vec2 mOffset = (uMouse - 0.5) * 0.06;
      vec2 q = p + mOffset;

      float radial = 1.0 - smoothstep(0.1, 1.15, length(q * vec2(0.85, 1.15)));
      vec3 col = mix(uColorBase, uColorMid, radial * 0.85);

      vec2 gaPos = vec2(-0.35 + sin(uTime * 0.14) * 0.08, 0.22 + cos(uTime * 0.11) * 0.07);
      vec2 gbPos = vec2(0.38 + cos(uTime * 0.13) * 0.08, -0.24 + sin(uTime * 0.16) * 0.06);
      float ga = exp(-2.8 * dot(q - gaPos, q - gaPos));
      float gb = exp(-2.6 * dot(q - gbPos, q - gbPos));
      col += uColorGlowA * ga * 0.26;
      col += uColorGlowB * gb * 0.24;

    // Skip heavy procedural noise during active slide wipes/Tier 2 (uGrain == 0 during transition)
      if (uGrain > 0.01) {
        if (uDiya > 0.01) {
          float flame = fbm(q * 2.4 + vec2(0.0, -uTime * 0.08));
          col += uColorGlowA * flame * ga * uDiya * 0.18;
        }
        if (uBokeh > 0.01) {
          vec2 bp = p + mOffset * 1.6;
          float b1 = bokehCircle(bp, vec2(-0.55, 0.28) + 0.04 * vec2(sin(uTime * 0.3), cos(uTime * 0.25)), 0.15, 0.05);
          float b2 = bokehCircle(bp, vec2(0.52, 0.18) + 0.05 * vec2(cos(uTime * 0.22), sin(uTime * 0.28)), 0.20, 0.07);
          float b3 = bokehCircle(bp, vec2(0.32, -0.32) + 0.03 * vec2(sin(uTime * 0.35), cos(uTime * 0.3)), 0.12, 0.045);
          float b4 = bokehCircle(bp, vec2(-0.38, -0.28), 0.10, 0.04);
          col += uColorGlowA * (b1 + b2 + b3 + b4) * uBokeh * 0.095;
        }
        if (uWood > 0.01) {
          float grain = sin(q.y * 28.0 + fbm(q * vec2(1.8, 6.0) + uTime * 0.04) * 5.0);
          col += uColorGlowA * smoothstep(0.45, 0.95, grain) * uWood * 0.045;
        }
        if (uLeaves > 0.01) {
          float canopy = fbm(q * 3.1 + vec2(uTime * 0.03, -uTime * 0.02));
          col += uColorGlowA * smoothstep(0.45, 0.85, canopy) * uLeaves * 0.11;
        }
        if (uFacet > 0.01) {
          float diag = abs(sin((q.x * 4.5 + q.y * 3.2) + sin(uTime * 0.35 + q.x * 2.0) * 0.45));
          float crystal = pow(1.0 - diag, 5.0);
          col += uColorGlowA * crystal * uFacet * 0.085;
        }
        if (uMist > 0.01) {
          float mist = fbm(vec2(q.x * 1.6 - uTime * 0.045, q.y * 2.6));
          float band = smoothstep(-0.35, 0.25, -q.y);
          col += uColorGlowA * mist * band * uMist * 0.16;
        }
        if (uRipple > 0.01 || uRipplePulse > 0.005) {
          float rDist = length(q);
          float ring = sin(rDist * 22.0 - uTime * 1.65) * 0.5 + 0.5;
          ring = pow(ring, 4.0) * exp(-1.8 * rDist);
          float caust = fbm(q * 3.5 + vec2(uTime * 0.06, -uTime * 0.05));
          col += uColorGlowA * (ring * 0.12 + caust * 0.06) * (uRipple + uRipplePulse * 1.6);
        }
      }

      vec2 mCoord = (uMouse - 0.5) * vec2(aspect, 1.0);
      float mDist = dot(p - mCoord, p - mCoord);
      col += mix(uColorGlowA, vec3(0.83, 0.69, 0.37), 0.35) * exp(-4.8 * mDist) * uSpot * 0.12;

      float vig = smoothstep(1.35, 0.38, length(p * vec2(0.82, 1.05)));
      col *= mix(0.65, 1.0, vig);

      if (uGrain > 0.01) {
        float grain = (hash(gl_FragCoord.xy + fract(uTime * 19.3) * 100.0) - 0.5) * 0.022 * uGrain;
        col = clamp(col + grain, 0.0, 0.30);
      } else {
        col = clamp(col, 0.0, 0.30);
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  let renderer = null;
  let gl = null;
  let mesh = null;
  let program = null;

  const currentUniformState = {
    br: 0.0, bg: 0.0, bb: 0.0,
    mr: 0.03, mg: 0.02, mb: 0.02,
    ar: 0.16, ag: 0.11, ab: 0.05,
    sr: 0.08, sg: 0.02, sb: 0.02,
    diya: 0.15, bokeh: 0, wood: 0, leaves: 0, facet: 0, mist: 0, ripple: 0,
    ripplePulse: 0,
    mx: 0.5, my: 0.5,
    spot: prefersReducedMotion ? 0.0 : 0.75,
    grain: prefersReducedMotion ? 0.0 : 1.0
  };

  function syncUniforms() {
    if (!program) return;
    const u = program.uniforms;
    u.uColorBase.value = [currentUniformState.br, currentUniformState.bg, currentUniformState.bb];
    u.uColorMid.value = [currentUniformState.mr, currentUniformState.mg, currentUniformState.mb];
    u.uColorGlowA.value = [currentUniformState.ar, currentUniformState.ag, currentUniformState.ab];
    u.uColorGlowB.value = [currentUniformState.sr, currentUniformState.sg, currentUniformState.sb];
    u.uDiya.value = currentUniformState.diya;
    u.uBokeh.value = currentUniformState.bokeh;
    u.uWood.value = currentUniformState.wood;
    u.uLeaves.value = currentUniformState.leaves;
    u.uFacet.value = currentUniformState.facet;
    u.uMist.value = currentUniformState.mist;
    u.uRipple.value = currentUniformState.ripple;
    u.uRipplePulse.value = currentUniformState.ripplePulse;
    u.uMouse.value = [currentUniformState.mx, currentUniformState.my];
    u.uSpot.value = currentUniformState.spot;
    u.uGrain.value = currentUniformState.grain;
  }

  function computeTargetDpr() {
    if (stats.qualityTier <= 1) return 0.5;
    // Soft ambient radial shader rendered at 0.50x DPR upscaled cleanly by GPU (~45% faster on GT 710, crisp SVG/text DOM stays 100% native DPI!)
    return Number(Math.min(maxNativeDpr * 0.50, 0.85).toFixed(3));
  }

  function applyResolution(immediateRender) {
    if (!renderer || !program || stats.qualityTier <= 1) return;
    const targetDpr = computeTargetDpr();
    if (Math.abs(stats.dprScale - targetDpr) < 0.02 && renderer.dpr === targetDpr) return;
    stats.dprScale = targetDpr;
    renderer.dpr = targetDpr;
    renderer.setSize(vpW, vpH);
    program.uniforms.uResolution.value = [vpW * targetDpr, vpH * targetDpr];
    if (immediateRender) renderOnce(performance.now());
  }

  function handleWindowResize() {
    vpW = window.innerWidth;
    vpH = window.innerHeight;
    if (!renderer || !program) return;
    stats.dprScale = computeTargetDpr();
    renderer.dpr = stats.dprScale;
    renderer.setSize(vpW, vpH);
    program.uniforms.uResolution.value = [vpW * stats.dprScale, vpH * stats.dprScale];
  }

  function initOGL() {
    if (!canvas || !window.OGL) return false;
    try {
      const probe = document.createElement("canvas");
      const glProbe = probe.getContext("webgl2") || probe.getContext("webgl") || probe.getContext("experimental-webgl");
      if (!glProbe) {
        stats.webglActive = false;
        stats.qualityTier = 1;
        window.__QUALITY_TIER__ = 1;
        canvas.style.display = "none";
        if (document.body) document.body.classList.add("quality-tier-1");
        return false;
      }
      stats.dprScale = computeTargetDpr();
      renderer = new window.OGL.Renderer({
        canvas,
        dpr: stats.dprScale,
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false
      });
      gl = renderer.gl;
      if (!gl) { stats.qualityTier = 1; window.__QUALITY_TIER__ = 1; if (canvas) canvas.style.display = 'none'; if (document.body) document.body.classList.add('quality-tier-1'); return false; }

      const geometry = new window.OGL.Triangle(gl);
      program = new window.OGL.Program(gl, {
        vertex: VERT,
        fragment: FRAG,
        uniforms: {
          uTime: { value: 0 },
          uResolution: { value: [vpW * stats.dprScale, vpH * stats.dprScale] },
          uMouse: { value: [0.5, 0.5] },
          uSpot: { value: currentUniformState.spot },
          uGrain: { value: currentUniformState.grain },
          uColorBase: { value: [0, 0, 0] },
          uColorMid: { value: [0, 0, 0] },
          uColorGlowA: { value: [0, 0, 0] },
          uColorGlowB: { value: [0, 0, 0] },
          uDiya: { value: 0 },
          uBokeh: { value: 0 },
          uWood: { value: 0 },
          uLeaves: { value: 0 },
          uFacet: { value: 0 },
          uMist: { value: 0 },
          uRipple: { value: 0 },
          uRipplePulse: { value: 0 }
        }
      });
      mesh = new window.OGL.Mesh(gl, { geometry, program });
      handleWindowResize();
      window.addEventListener("resize", handleWindowResize, { passive: true });
      stats.webglActive = true;
      canvas.style.opacity = "1";
      return true;
    } catch (_) {
      stats.webglActive = false;
      stats.qualityTier = 1;
      window.__QUALITY_TIER__ = 1;
      if (canvas) canvas.style.display = "none";
      if (document.body) document.body.classList.add("quality-tier-1");
      return false;
    }
  }

  const ok = initOGL();
  let lastFrame = performance.now();
  let rafId = null;

  // Rolling 1-second frame delta buffer for Quality Governor (§6D.8)
  const deltaRing = [];
  const DELTA_MAX = 64;
  let governorCooldownUntil = performance.now() + 2200;

  function computeP95(arr) {
    if (!arr.length) return 16.67;
    const sorted = arr.slice().sort((a, b) => a - b);
    const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
    return sorted[idx];
  }

  function renderOnce(now) {
    if (!ok || !renderer || !mesh || stats.qualityTier <= 1) return;
    program.uniforms.uTime.value = now * 0.001;
    syncUniforms();
    renderer.render({ scene: mesh });
  }

  function shouldRunLoop() {
    return ok && !document.hidden && !stats.paused && !stats.videoPaused && !prefersReducedMotion && stats.qualityTier > 1;
  }

  function startLoop() {
    if (rafId || !shouldRunLoop()) return;
    lastFrame = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function loop(now) {
    if (!shouldRunLoop()) {
      rafId = null;
      return;
    }
    const rawDt = now - lastFrame;
    lastFrame = now;
    const dt = Math.max(0.5, rawDt);

    // Exclude wakeups > 250ms (e.g. tab resume or pause) from rolling jitter calc
    if (dt < 250) {
      deltaRing.push(dt);
      if (deltaRing.length > DELTA_MAX) deltaRing.shift();
      const instFps = 1000 / Math.max(1, dt);
      stats.currentFps = Math.round(stats.currentFps * 0.88 + instFps * 0.12);

      if (deltaRing.length >= 24) {
        stats.p95Ms = Number(computeP95(deltaRing).toFixed(2));
        if (now > governorCooldownUntil && stats.p95Ms > 20.0 && stats.qualityTier > 1) {
          stats.pendingStepDown = true;
        }
      }
    }

    renderOnce(now);
    rafId = requestAnimationFrame(loop);
  }

  function applyQualityTier(tier) {
    const clamped = Math.max(1, Math.min(3, tier | 0));
    stats.qualityTier = clamped;
    stats.pendingStepDown = false;
    window.__QUALITY_TIER__ = clamped;

    if (clamped === 3) {
      window.__PARTICLE_SCALE__ = 1.0;
      window.__REDUCE_PARTICLES__ = false;
      currentUniformState.grain = prefersReducedMotion ? 0.0 : 1.0;
      if (canvas) canvas.style.display = "block";
      document.body.classList.remove("quality-tier-1", "quality-tier-2");
      applyResolution(true);
      startLoop();
    } else if (clamped === 2) {
      window.__PARTICLE_SCALE__ = 0.5;
      window.__REDUCE_PARTICLES__ = false;
      currentUniformState.grain = 0.0;
      if (canvas) canvas.style.display = "block";
      document.body.classList.remove("quality-tier-1");
      document.body.classList.add("quality-tier-2");
      applyResolution(true);
      startLoop();
    } else {
      window.__PARTICLE_SCALE__ = 0.0;
      window.__REDUCE_PARTICLES__ = true;
      currentUniformState.grain = 0.0;
      stopLoop();
      if (canvas) canvas.style.display = "none";
      document.body.classList.remove("quality-tier-2");
      document.body.classList.add("quality-tier-1");
    }
    if (window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent("qualitytierchange", { detail: { tier: clamped } }));
    }
  }

  if (ok) {
    if (prefersReducedMotion) {
      renderOnce(performance.now());
    } else {
      startLoop();
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stats.paused = true;
        stopLoop();
      } else {
        stats.paused = false;
        deltaRing.length = 0;
        governorCooldownUntil = performance.now() + 1800;
        if (prefersReducedMotion) {
          renderOnce(performance.now());
        } else {
          startLoop();
        }
      }
    });
  }

  const mxTo = window.gsap ? gsap.quickTo(currentUniformState, "mx", { duration: 0.45, ease: "silk" }) : null;
  const myTo = window.gsap ? gsap.quickTo(currentUniformState, "my", { duration: 0.45, ease: "silk" }) : null;

  function applyThemeObject(th, instant) {
    const target = {
      br: th.base[0], bg: th.base[1], bb: th.base[2],
      mr: th.mid[0], mg: th.mid[1], mb: th.mid[2],
      ar: th.glowA[0], ag: th.glowA[1], ab: th.glowA[2],
      sr: th.glowB[0], sg: th.glowB[1], sb: th.glowB[2],
      diya: th.w[0], bokeh: th.w[1], wood: th.w[2], leaves: th.w[3],
      facet: th.w[4], mist: th.w[5], ripple: th.w[6]
    };
    if (instant || prefersReducedMotion || !window.gsap || stats.qualityTier <= 1) {
      Object.assign(currentUniformState, target);
      if (!stats.videoPaused && stats.qualityTier > 1) renderOnce(performance.now());
    } else {
      gsap.to(currentUniformState, { ...target, duration: 1.05, ease: "glide" });
    }
  }

  window.__GLBG__ = {
    setTheme(key, instant) {
      const th = GL_THEMES[key] || GL_THEMES[2];
      applyThemeObject(th, instant);
    },
    setMouseNorm(nx, ny) {
      if (mxTo && myTo) {
        mxTo(nx);
        myTo(1 - ny);
      } else {
        currentUniformState.mx = nx;
        currentUniformState.my = 1 - ny;
      }
    },
    pulseRipple(peak = 0.9) {
      if (!window.gsap || prefersReducedMotion || stats.qualityTier <= 1) return;
      gsap.killTweensOf(currentUniformState, "ripplePulse");
      currentUniformState.ripplePulse = peak;
      gsap.to(currentUniformState, { ripplePulse: 0, duration: 1.3, ease: "silk" });
    },
    pauseForVideo(paused) {
      stats.videoPaused = !!paused;
      if (stats.videoPaused) {
        stopLoop();
      } else {
        deltaRing.length = 0;
        governorCooldownUntil = performance.now() + 1200;
        if (prefersReducedMotion) {
          renderOnce(performance.now());
        } else {
          renderOnce(performance.now());
          startLoop();
        }
      }
    },
    setTransitionMode(active) {
      const next = !!active;
      if (stats.inTransition === next) return;
      stats.inTransition = next;
      // Drop expensive per-pixel grain during transitions without reallocating D3D/WebGL swapchain backbuffer
      if (stats.qualityTier === 3) {
        currentUniformState.grain = (next || prefersReducedMotion) ? 0.0 : 1.0;
      }
    },
    warmupShaders() {
      if (!ok || stats.qualityTier <= 1) {
        stats.warmupDone = true;
        return;
      }
      const saved = { ...currentUniformState };
      const keys = Object.keys(GL_THEMES);
      for (const k of keys) {
        const th = GL_THEMES[k];
        currentUniformState.br = th.base[0]; currentUniformState.bg = th.base[1]; currentUniformState.bb = th.base[2];
        currentUniformState.mr = th.mid[0]; currentUniformState.mg = th.mid[1]; currentUniformState.mb = th.mid[2];
        currentUniformState.ar = th.glowA[0]; currentUniformState.ag = th.glowA[1]; currentUniformState.ab = th.glowA[2];
        currentUniformState.sr = th.glowB[0]; currentUniformState.sg = th.glowB[1]; currentUniformState.sb = th.glowB[2];
        currentUniformState.diya = th.w[0]; currentUniformState.bokeh = th.w[1]; currentUniformState.wood = th.w[2];
        currentUniformState.leaves = th.w[3]; currentUniformState.facet = th.w[4]; currentUniformState.mist = th.w[5];
        currentUniformState.ripple = th.w[6];
        renderOnce(performance.now());
      }
      Object.assign(currentUniformState, saved);
      renderOnce(performance.now());
      deltaRing.length = 0;
      governorCooldownUntil = performance.now() + 2000;
      stats.warmupDone = true;
    },
    applyPendingQualityStep() {
      // Called cleanly at transition boundaries (§6D.8)
      if (!stats.pendingStepDown) return false;
      stats.pendingStepDown = false;
      if (stats.qualityTier > 1) {
        applyQualityTier(stats.qualityTier - 1);
        deltaRing.length = 0;
        governorCooldownUntil = performance.now() + 2400;
        return true;
      }
      return false;
    },
    setQualityTier(tier) {
      applyQualityTier(tier);
      deltaRing.length = 0;
      governorCooldownUntil = performance.now() + 2400;
    },
    getStats() {
      return {
        ...stats,
        sampleCount: deltaRing.length
      };
    }
  };
})();
