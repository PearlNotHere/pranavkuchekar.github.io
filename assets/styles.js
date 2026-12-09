/* ==========================================================
   Style switcher + the load animation for each non-Studio style.
   Studio keeps the live cursor build in live.js.
   ========================================================== */
(() => {
  "use strict";
  const root = document.documentElement;
  const STYLES = ["studio", "glass", "pop", "sketch", "brutal", "terminal"];
  const style = STYLES.includes(root.dataset.style) ? root.dataset.style : "studio";

  /* ---------------- style bar ---------------- */
  const bar = document.querySelector(".stylebar");
  if (bar) {
    bar.querySelectorAll(".sb-opt").forEach((b) => {
      const on = b.dataset.style === style;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) requestAnimationFrame(() => { bar.scrollLeft = b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2; });
      b.addEventListener("click", () => {
        if (b.dataset.style === style) return;
        try { localStorage.setItem("pk-style", b.dataset.style); } catch (e) {}
        root.classList.add("style-switching");
        const u = new URL(location.href);
        const hadParam = u.searchParams.has("style");
        u.searchParams.delete("style");
        // reload so the new style plays its own load animation
        setTimeout(() => (hadParam ? location.replace(u.toString()) : location.reload()), 160);
      });
    });
  }

  const FINAL = new URLSearchParams(location.search).has("final") || !root.classList.contains("lb");
  if (style === "studio" || FINAL) return;
  window.__lb = true;

  const items = [...document.querySelectorAll("[data-b]")];
  items.forEach((el, i) => (el.__i = i));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const STEP = { glass: 70, pop: 90, sketch: 110, brutal: 60, terminal: 50 }[style];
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

  const go = () => (style === "terminal" ? boot().then(start) : start());
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go, go);
})();
