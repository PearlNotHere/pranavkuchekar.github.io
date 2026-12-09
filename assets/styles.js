/* ==========================================================
   Style switcher + the load animation for each non-Studio style.
   Studio keeps the live cursor build in live.js.
   ========================================================== */
(() => {
  "use strict";
  const root = document.documentElement;
  const STYLES = ["studio", "glass", "pop", "sketch", "brutal", "terminal", "synth", "clay", "blueprint"];
  const style = STYLES.includes(root.dataset.style) ? root.dataset.style : "studio";
  const LITE = root.classList.contains("lite");

  /* load this style's own web fonts before anything is revealed, so no text shows in a fallback font first */
  const fontsReady = (() => {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const sf = document.getElementById("pk-sf");
    const sheet = sf && !sf.sheet ? new Promise((r) => { sf.addEventListener("load", r); sf.addEventListener("error", r); }) : Promise.resolve();
    const loadAll = () => {
      const cs = getComputedStyle(root), fams = new Set(), loads = [];
      ["--f-display", "--f-ui", "--f-mono"].forEach((v) => (cs.getPropertyValue(v).match(/"[^"]+"/g) || []).forEach((f) => fams.add(f)));
      fams.forEach((f) => ["400", "500", "600", "700"].forEach((w) => loads.push(document.fonts.load(w + " 1em " + f).catch(() => {}))));
      return Promise.all(loads).then(() => document.fonts.ready);
    };
    return Promise.race([sheet.then(loadAll), new Promise((r) => setTimeout(r, 2500))]);
  })();
  window.__pkFonts = fontsReady;

  /* ---------------- style bar ---------------- */
  const bar = document.querySelector(".stylebar");
  if (bar) {
    bar.querySelectorAll(".sb-opt").forEach((b) => {
      const on = b.dataset.style === style;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) requestAnimationFrame(() => { bar.scrollLeft = b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2; });
      b.addEventListener("click", () => {
        if (b.dataset.style === style) return;
        const to = b.dataset.style;
        try { localStorage.setItem("pk-style", to); } catch (e) {}
        const fk = window.__pkF && window.__pkF[to];
        if (fk) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=" + fk + "&display=swap"; document.head.appendChild(l); }
        const u = new URL(location.href);
        const hadParam = u.searchParams.has("style");
        u.searchParams.delete("style");
        const go = () => (hadParam ? location.replace(u.toString()) : location.reload());
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) { go(); return; }
        // a circle in the new style's look grows from the button, then the page reloads into it
        const r = b.getBoundingClientRect();
        const label = b.textContent.trim();
        const ov = document.createElement("div");
        ov.className = "sw-overlay";
        ov.dataset.to = to;
        ov.style.setProperty("--sw-x", r.left + r.width / 2 + "px");
        ov.style.setProperty("--sw-y", r.top + r.height / 2 + "px");
        ov.innerHTML = "<span></span>";
        ov.firstChild.textContent = label;
        document.body.appendChild(ov);
        try { sessionStorage.setItem("pk-switch", JSON.stringify({ l: label })); } catch (e) {}
        setTimeout(go, 620);
      });
    });
  }


  /* ---------------- live background, one per style ---------------- */
  const bot = navigator.webdriver || /bot|crawl|spider|slurp|lighthouse|preview/i.test(navigator.userAgent || "");
  function buildBackground() {
    const bg = document.createElement("div");
    bg.className = "bg-live " + style;
    bg.setAttribute("aria-hidden", "true");
    const at = (cls, css) => `<i class="${cls}" style="${css}"></i>`;
    const rnd = (a, b) => (a + Math.random() * (b - a)).toFixed(1);
    if (style === "studio") bg.innerHTML = at("dots", "") + at("spot s1", "") + at("spot s2", "");
    if (style === "glass") { bg.innerHTML = ["b1", "b2", "b3"].map((b) => at("blob " + b, "")).join(""); if (!LITE) liquid(bg); }
    if (style === "clay") bg.innerHTML = ["b1", "b2", "b3", "b4"].map((b) => at("blob " + b, "")).join("");
    if (style === "synth") bg.innerHTML = at("stars", "") + at("sun", "") + at("floor", "") + at("grid", "");
    if (style === "pop") {
      const spots = [["star", "left:-46px;top:30vh"], ["bolt", "right:-30px;top:40vh"], ["ring", "left:-50px;bottom:10vh"], ["star", "right:-20px;bottom:6vh;width:80px;height:80px"], ["bolt", "left:46vw;bottom:-30px;width:70px;height:70px"]];
      bg.innerHTML = at("dots", "") + spots.map(([k, pos], i) => at("shape " + k, `${pos};animation:bg-bob ${rnd(7, 11)}s ease-in-out ${-i}s infinite`)).join("");
    }
    if (style === "brutal") {
      const spots = [["circle", "left:-90px;top:30vh;width:140px;height:140px"], ["square", "right:-30px;top:12vh;width:110px;height:110px;transform:rotate(12deg)"], ["tri", "left:-50px;bottom:4vh;width:120px;height:110px"], ["plus", "right:-30px;bottom:14vh;width:90px;height:90px"]];
      bg.innerHTML = spots.map(([k, pos], i) => at("shape " + k, `${pos};animation-delay:${-i * 3}s`)).join("");
    }
    if (style === "sketch") {
      const D = ["M10 60 Q30 10 50 60 T90 60", "M50 10 L61 40 L94 40 L67 60 L78 92 L50 72 L22 92 L33 60 L6 40 L39 40 Z",
                 "M50 50 m-4 0 a4 4 0 1 0 8 0 a8 8 0 1 0 -16 0 a14 14 0 1 0 28 0 a20 20 0 1 0 -40 0", "M10 70 Q40 72 70 40 M58 38 L72 38 L70 52",
                 "M25 70 a15 15 0 0 1 2-30 a20 20 0 0 1 38-6 a15 15 0 0 1 12 36 Z", "M50 85 C10 55 15 20 40 25 C46 26 50 32 50 36 C50 32 54 26 60 25 C85 20 90 55 50 85 Z"];
      const pos = ["left:1.5vw;top:18vh", "right:2vw;top:26vh", "left:2vw;top:58vh", "right:3vw;top:66vh", "left:3vw;bottom:4vh", "right:2.5vw;bottom:2vh"];
      bg.innerHTML = D.map((d, i) => `<svg viewBox="0 0 100 100" style="${pos[i]}"><path pathLength="1" d="${d}" style="animation-delay:${i * 1.4}s"/></svg>`).join("");
    }
    if (style === "blueprint") {
      const circ = (sz, pos, dur) => `<svg viewBox="0 0 200 200" style="${pos};width:${sz}px;height:${sz}px;animation-duration:${dur}s">
        <circle cx="100" cy="100" r="96"/><circle cx="100" cy="100" r="62" stroke-dasharray="4 6"/><line x1="0" y1="100" x2="200" y2="100"/><line x1="100" y1="0" x2="100" y2="200"/>
        ${Array.from({ length: 24 }, (_, k) => { const a = (k * 15 * Math.PI) / 180; return `<line x1="${100 + 88 * Math.cos(a)}" y1="${100 + 88 * Math.sin(a)}" x2="${100 + 96 * Math.cos(a)}" y2="${100 + 96 * Math.sin(a)}"/>`; }).join("")}</svg>`;
      bg.innerHTML = at("grid", "") + circ(360, "right:-90px;top:12vh", 70) + circ(240, "left:-70px;bottom:6vh", 90);
    }
    if (style === "terminal" && !LITE) {
      const c = document.createElement("canvas");
      bg.appendChild(c);
      const ctx = c.getContext("2d");
      const chars = "01アイウエオカキクケコサシスセソタチツテトナニヌネノ<>/{}#$%";
      let cols = [], fs = 16, last = 0;
      const size = () => { c.width = innerWidth; c.height = innerHeight; cols = Array.from({ length: Math.ceil(innerWidth / fs) }, () => Math.random() * -50); };
      size(); addEventListener("resize", size);
      const tick = (t) => {
        requestAnimationFrame(tick);
        if (document.hidden || t - last < 60) return;
        last = t;
        ctx.fillStyle = "rgba(3,10,4,.18)"; ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = "#39ff6a"; ctx.font = fs + "px monospace";
        cols.forEach((y, i) => {
          ctx.fillText(chars[(Math.random() * chars.length) | 0], i * fs, y * fs);
          cols[i] = y * fs > c.height && Math.random() > 0.975 ? 0 : y + 1;
        });
      };
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(tick);
    }
    document.body.prepend(bg);
  }

  /* Glass: a slow liquid of merging colour blobs (metaballs), drawn small and scaled up smoothly */
  function liquid(bg) {
    const c = document.createElement("canvas");
    c.className = "liquid";
    bg.appendChild(c);
    const ctx = c.getContext("2d", { alpha: true });
    const SCALE = 9;
    const COLORS = [[123, 92, 255], [0, 194, 255], [255, 79, 163], [255, 154, 61], [61, 107, 255], [180, 90, 255], [0, 230, 200]];
    let W = 0, H = 0, img = null, blobs = [];
    const size = () => {
      W = Math.max(40, Math.ceil(innerWidth / SCALE)); H = Math.max(40, Math.ceil(innerHeight / SCALE));
      c.width = W; c.height = H; img = ctx.createImageData(W, H);
      if (!blobs.length) blobs = COLORS.map((col, i) => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22,
        r: H * (0.13 + Math.random() * 0.1), col, ph: i * 1.3,
      }));
    };
    size(); addEventListener("resize", size);
    let last = 0, t0 = performance.now();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = (t) => {
      if (!still) requestAnimationFrame(frame);
      if (document.hidden || t - last < 50) return;
      last = t;
      const time = (t - t0) / 1000, d = img.data;
      for (const b of blobs) {
        b.x += b.vx + Math.sin(time * 0.3 + b.ph) * 0.08; b.y += b.vy + Math.cos(time * 0.27 + b.ph) * 0.08;
        if (b.x < -b.r * 0.4 || b.x > W + b.r * 0.4) b.vx *= -1;
        if (b.y < -b.r * 0.4 || b.y > H + b.r * 0.4) b.vy *= -1;
        b.rr = b.r * (1 + Math.sin(time * 0.6 + b.ph) * 0.12);
      }
      let i = 0;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++, i += 4) {
          let f = 0, R = 0, G = 0, B = 0;
          for (const b of blobs) {
            const dx = x - b.x, dy = y - b.y;
            const v = (b.rr * b.rr) / (dx * dx + dy * dy + 1);
            f += v; R += b.col[0] * v; G += b.col[1] * v; B += b.col[2] * v;
          }
          if (f < 0.85) { d[i + 3] = 0; continue; }
          const a = Math.min(1, (f - 0.85) / 0.35);
          const lit = Math.min(1.25, 0.85 + f * 0.08);           // brighter where blobs pile up
          d[i] = Math.min(255, (R / f) * lit); d[i + 1] = Math.min(255, (G / f) * lit); d[i + 2] = Math.min(255, (B / f) * lit);
          d[i + 3] = a * 235;
        }
      }
      ctx.putImageData(img, 0, 0);
    };
    requestAnimationFrame(frame);
  }
  if (!bot) buildBackground();


  /* Glass: panels refract the moving liquid behind them (Chromium supports SVG filters in backdrop-filter) */
  if (style === "glass" && !bot && !LITE) {
    const brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
    const chromium = brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand));
    if (chromium) {
      const defs = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      defs.setAttribute("width", "0"); defs.setAttribute("height", "0"); defs.setAttribute("aria-hidden", "true");
      defs.style.position = "absolute";
      defs.innerHTML = '<filter id="lg-refract" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.0045 0.0065" numOctaves="1" seed="7" result="n"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter>';
      document.body.appendChild(defs);
      root.classList.add("lg-refract");
    }
  }

  /* Glass: the specular light follows the pointer across surfaces */
  if (style === "glass") {
    addEventListener("pointermove", (e) => {
      const el = e.target.closest && e.target.closest(".card, .btn, .xp-row, .skill, .pnext-link");
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      el.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    }, { passive: true });
  }

  /* arriving from a style switch: the circle shrinks back into this style's button */
  const SWITCHED = root.classList.contains("sw-in");
  if (SWITCHED) {
    const on = document.querySelector('.sb-opt[aria-pressed="true"]');
    if (on) {
      const r = on.getBoundingClientRect();
      root.style.setProperty("--sw-x", r.left + r.width / 2 + "px");
      root.style.setProperty("--sw-y", r.top + r.height / 2 + "px");
    }
    fontsReady.then(() => {
      root.classList.add("sw-go");
      setTimeout(() => root.classList.remove("sw-in", "sw-go"), 900);
    });
  }

  const FINAL = new URLSearchParams(location.search).has("final") || !root.classList.contains("lb");
  if (style === "studio" || FINAL) return;
  window.__lb = true;

  const items = [...document.querySelectorAll("[data-b]")];
  items.forEach((el, i) => (el.__i = i));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const STEP = { glass: 70, pop: 90, sketch: 110, brutal: 60, terminal: 50, synth: 80, clay: 75, blueprint: 70 }[style];
  const MAX = 1100;

  /* ---------------- per-style extras ---------------- */
  const BURSTS = ["POW!", "BAM!", "WOW!", "ZAP!", "BOOM!", "KAPOW!"];
  let burstN = Math.floor(Math.random() * BURSTS.length);

  function roughPath() {
    const j = () => (Math.random() - 0.5) * 1.8;
    const pts = [[j(), j()], [100 + j(), j()], [100 + j(), 100 + j()], [j(), 100 + j()]];
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i <= 4; i++) {
      const p = pts[i % 4], q = pts[i - 1];
      d += ` Q${((p[0] + q[0]) / 2 + j()).toFixed(1)} ${((p[1] + q[1]) / 2 + j()).toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    }
    return d;
  }
  const SKETCH_FRAMES = ".card, .case-media, .pslide, .portrait, .hero-meta";

  const FX = {
    pop(el, delay) {
      if (!el.matches("h1, h2") || Math.random() < 0.35) return;
      setTimeout(() => {
        const b = document.createElement("span");
        b.className = "pop-burst";
        b.setAttribute("aria-hidden", "true");
        b.textContent = BURSTS[burstN++ % BURSTS.length];
        el.appendChild(b);
        setTimeout(() => b.remove(), 1400);
      }, delay + 260);
    },
    blueprint(el) {
      if (!el.matches(".card, .case-media, .pslide, .portrait, .hero-meta") || el.querySelector(":scope > .bp-line")) return;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "bp-line"); svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = '<path pathLength="1" d="M0 0 H100 V100 H0 Z"/><path pathLength="1" d="M-6 0 H106 M-6 100 H106 M0 -6 V106 M100 -6 V106" style="opacity:.5"/>';
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.appendChild(svg);
    },
    sketch(el) {
      if (!el.matches(SKETCH_FRAMES) || el.querySelector(":scope > .sk-line")) return;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "sk-line");
      svg.setAttribute("viewBox", "-2 -2 104 104");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = `<path pathLength="1" d="${roughPath()}"/><path pathLength="1" d="${roughPath()}"/>`;
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.appendChild(svg);
    },
  };

  /* ---------------- terminal: typed text ---------------- */
  function split(el) {
    if (el.__units) return el.__units;
    const perChar = el.dataset.mode === "char" || el.textContent.trim().split(/\s+/).length <= 6;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      if (!node.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
        if (perChar) {
          const w = document.createElement("span"); w.style.whiteSpace = "nowrap";
          [...part].forEach((ch) => { const s = document.createElement("span"); s.className = "u"; s.textContent = ch; w.appendChild(s); });
          frag.appendChild(w);
        } else {
          const s = document.createElement("span"); s.className = "u"; s.textContent = part; frag.appendChild(s);
        }
      });
      node.parentNode.replaceChild(frag, node);
    });
    return (el.__units = [...el.querySelectorAll(".u")]);
  }
  async function typeOut(el, delay) {
    const units = split(el);
    el.classList.add("is-building");
    await sleep(delay);
    const caret = document.createElement("span");
    caret.className = "term-caret";
    caret.setAttribute("aria-hidden", "true");
    const per = Math.max(6, Math.min(38, 900 / Math.max(units.length, 1)));
    for (let i = 0; i < units.length; i++) {
      units[i].classList.add("on");
      units[i].after(caret);
      if (i % 2 === 0) await sleep(per * 2);
    }
    setTimeout(() => caret.remove(), 600);
    el.classList.remove("is-building");
    el.classList.add("is-built");
  }

  /* ---------------- reveal on scroll ---------------- */
  const pending = new Set();
  let flushT = 0;
  function reveal(el, delay) {
    if (el.classList.contains("is-built") || el.__rev) return;
    el.__rev = true;
    if (style === "terminal" && el.dataset.b === "type") { typeOut(el, delay); return; }
    el.style.setProperty("--d", delay + "ms");
    el.classList.add("is-built");
    if (FX[style]) FX[style](el, delay);
  }
  function flush() {
    const batch = [...pending].sort((a, b) => a.__i - b.__i);
    pending.clear();
    batch.forEach((el, k) => reveal(el, Math.min(k * STEP, MAX)));
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { pending.add(e.target); io.unobserve(e.target); } });
    clearTimeout(flushT);
    flushT = setTimeout(flush, 24);
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0 });
  const start = () => items.forEach((el) => io.observe(el));

  /* ---------------- terminal: boot screen ---------------- */
  async function boot() {
    let seen = false;
    try { seen = !!sessionStorage.getItem("pk-booted"); sessionStorage.setItem("pk-booted", "1"); } catch (e) {}
    const page = (location.pathname.split("/").pop() || "index.html");
    const lines = seen
      ? [`<span class="dim">pran@os:~$</span> open ${page}`, "loading ... ok"]
      : ["PRAN-OS v2.6  (c) 2026 Pranav Kuchekar", "", "mounting /design ............ ok", "loading 14 projects ......... ok",
         "calibrating phosphor ........ ok", "", `<span class="dim">pran@os:~$</span> open ${page}`];
    const box = document.createElement("div");
    box.className = "term-boot";
    box.setAttribute("aria-hidden", "true");
    document.body.appendChild(box);
    let skip = false;
    const end = () => { skip = true; };
    addEventListener("pointerdown", end, { once: true });
    addEventListener("keydown", end, { once: true });
    for (const line of lines) {
      if (skip) break;
      box.innerHTML += line + "\n";
      await sleep(seen ? 120 : 140);
    }
    await sleep(skip ? 0 : 180);
    box.classList.add("done");
    setTimeout(() => box.remove(), 400);
  }

  const go = () => setTimeout(() => (style === "terminal" ? boot().then(start) : start()), SWITCHED ? 480 : 0);
  fontsReady.then(go, go);
})();
