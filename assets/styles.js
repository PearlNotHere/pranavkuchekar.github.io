/* ==========================================================
   Style switch + the load animation for Sketch and Brutalist.
   Studio keeps the live cursor build in live.js.
   ========================================================== */
(() => {
  "use strict";
  const root = document.documentElement;
  const STYLES = ["studio", "sketch", "brutal"];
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

  /* ---------------- style switch (in the main nav) ---------------- */
  const bar = document.querySelector(".tb-styles");
  if (bar) {
    bar.querySelectorAll(".sb-opt").forEach((b) => {
      const on = b.dataset.style === style;
      b.setAttribute("aria-pressed", on ? "true" : "false");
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
        // browsers with cross-document View Transitions get the new style's own 3D page transition (styles.css).
        // The label is stored either way: if the browser skips the transition, the new page falls back to the circle reveal.
        if ("CSSViewTransitionRule" in window) {
          try { sessionStorage.setItem("pk-switch", JSON.stringify({ l: b.textContent.trim() })); } catch (e) {}
          location.replace(u.toString());
          return;
        }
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
    document.body.prepend(bg);
  }

  if (!bot) buildBackground();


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
  const STEP = { sketch: 110, brutal: 60 }[style];
  const MAX = 1100;

  /* ---------------- per-style extras ---------------- */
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

  /* ---------------- reveal on scroll ---------------- */
  const pending = new Set();
  let flushT = 0;
  function reveal(el, delay) {
    if (el.classList.contains("is-built") || el.__rev) return;
    el.__rev = true;
    el.style.setProperty("--d", delay + "ms");
    el.classList.add("is-built");
    if (window.__pkMotion) window.__pkMotion.reveal(el, delay);   // GSAP version (motion.js)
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

  const go = () => setTimeout(start, SWITCHED ? 480 : 0);
  fontsReady.then(go, go);
})();
