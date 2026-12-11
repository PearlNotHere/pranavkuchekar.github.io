/* ==========================================================
   Motion: GSAP + CSS 3D, one personality per style.
     Studio  — Figma: cards explode into their 3D layer stack on hover,
               an extruded 3D "PK" floats by the contact section.
     Sketch  — Paper: a pencil writes headings, sheets drop onto the desk in 3D,
               photos get un-hatched by an eraser, a folded paper plane flies around.
     Brutal  — Weight: letters tumble down in 3D and land with a thud, blocks slam
               onto the page, cards tilt like heavy slabs, 3D cubes tumble behind.
   Page and style changes use cross-document View Transitions (see styles.css).
   Everything here is optional: without GSAP, with reduced motion, or for bots the
   page still builds with the plain CSS reveal.
   ========================================================== */
(() => {
  "use strict";
  const gsap = window.gsap;
  const root = document.documentElement;
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bot = navigator.webdriver || /bot|crawl|spider|slurp|lighthouse|preview/i.test(navigator.userAgent || "");
  if (!gsap || REDUCED || bot) return;

  const style = /^(sketch|brutal)$/.test(root.dataset.style || "") ? root.dataset.style : "studio";
  const LITE = root.classList.contains("lite");
  const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
  root.classList.add("gs");
  const rand = (a, b) => a + Math.random() * (b - a);
  const BASE = (document.querySelector('link[href*="assets/canvas.css"]') || {}).getAttribute
    ? document.querySelector('link[href*="assets/canvas.css"]').getAttribute("href").replace(/assets\/canvas\.css.*$/, "")
    : "";

  /* split text into letter spans (words stay together so lines wrap normally) */
  function letters(el) {
    if (el.__letters) return el.__letters;
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      if (!node.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
        const w = document.createElement("span");
        w.className = "mx-w"; w.setAttribute("aria-hidden", "true");
        [...part].forEach((ch) => { const s = document.createElement("span"); s.className = "mx-l"; s.textContent = ch; w.appendChild(s); });
        frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return (el.__letters = [...el.querySelectorAll(".mx-l")]);
  }
  // perspective is set once, never tweened (tweening it squeezes the 3D toward zero and warps everything)
  const persp = (t, n) => gsap.set(t, { transformPerspective: n });
  const big = (el) => parseFloat(getComputedStyle(el).fontSize) >= 30;

  /* ======================= SKETCH ======================= */
  const PENCIL = '<svg viewBox="0 0 60 60" aria-hidden="true"><g transform="rotate(35 30 30)"><rect x="24" y="2" width="12" height="40" rx="2" fill="#ffcf3f" stroke="#2b2b2b" stroke-width="2"/><rect x="24" y="2" width="12" height="7" fill="#f28c9b" stroke="#2b2b2b" stroke-width="2"/><path d="M24 42 L30 56 L36 42 Z" fill="#f3d9b1" stroke="#2b2b2b" stroke-width="2" stroke-linejoin="round"/><path d="M28.4 52.3 L30 56 L31.6 52.3 Z" fill="#2b2b2b"/></g></svg>';

  function sketchReveal(el, d) {
    const kind = el.dataset.b;
    if (kind === "type") {
      const dur = Math.min(1.3, 0.35 + el.textContent.length * 0.03);
      gsap.fromTo(el, { clipPath: "inset(-20% 100% -40% 0%)" }, { clipPath: "inset(-20% -6% -40% 0%)", duration: dur, delay: d, ease: "none", clearProps: "clipPath" });
      if (big(el) && !LITE) {
        const p = document.createElement("i");
        p.className = "sk-pencil"; p.innerHTML = PENCIL;
        if (getComputedStyle(el).position === "static") el.style.position = "relative";
        el.appendChild(p);
        gsap.timeline({ delay: d, onComplete: () => p.remove() })
          .set(p, { left: "0%", top: "0%", opacity: 1 })
          .to(p, { left: "100%", duration: dur, ease: "none" }, 0)
          .to(p, { top: "38%", duration: dur / 6, ease: "sine.inOut", yoyo: true, repeat: 5 }, 0)
          .to(p, { y: -60, x: 40, rotation: 40, opacity: 0, duration: 0.45, ease: "power2.in" });
      }
      return;
    }
    if (kind === "img") {
      // a sheet of paper settles onto the desk, then an eraser sweeps the pencil hatching off the photo
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      const h = document.createElement("i");
      h.className = "sk-hatch";
      el.appendChild(h);
      const img = el.querySelector("img");
      const tl = gsap.timeline({ delay: d, onComplete: () => h.remove() });
      persp(el, 900);
      tl.from(el, { rotationX: 38, rotationZ: rand(-5, 5), y: 40, transformOrigin: "50% 100%", opacity: 0, duration: 0.7, ease: "back.out(1.6)" }, 0)
        .fromTo(h, { clipPath: "polygon(0 0, 140% 0, 100% 100%, -40% 100%)" }, { clipPath: "polygon(100% 0, 140% 0, 100% 100%, 100% 100%)", duration: 0.9, ease: "power2.inOut" }, 0.45);
      if (img && !LITE) tl.fromTo(img, { filter: "grayscale(1) contrast(1.5) brightness(1.15)" }, { filter: "grayscale(0) contrast(1) brightness(1)", duration: 1, clearProps: "filter" }, 0.5);
      return;
    }
    if (kind === "rule") { gsap.from(el, { scaleX: 0, transformOrigin: "0 50%", duration: 0.6, delay: d, ease: "power2.out" }); return; }
    // boxes: a paper card is dropped onto the page and flops flat
    persp(el, 1000);
    gsap.from(el, { rotationX: 65, y: -30, rotationZ: rand(-4, 4), transformOrigin: "50% 100%", opacity: 0, duration: 0.8, delay: d, ease: "back.out(1.4)", clearProps: "transform" });
  }

  function sketchHover() {
    if (!FINE) return;
    const scribble = () => {
      const j = () => rand(-3, 3);
      return `M${8 + j()} ${52 + j()} C ${-4 + j()} ${20 + j()}, ${40 + j()} ${4 + j()}, ${70 + j()} ${8 + j()} S ${104 + j()} ${40 + j()}, ${84 + j()} ${66 + j()} S ${20 + j()} ${78 + j()}, ${12 + j()} ${44 + j()} S ${46 + j()} ${10 + j()}, ${78 + j()} ${14 + j()}`;
    };
    document.querySelectorAll(".card").forEach((card) => {
      const title = card.querySelector(".card-row h3");
      card.addEventListener("pointerenter", () => {
        persp(card, 900);
        gsap.to(card, { rotationX: 7, rotationY: -5, z: 30, y: -6, duration: 0.5, ease: "power3.out" });
        if (!title) return;
        let svg = title.querySelector(".sk-circle");
        if (!svg) {
          svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          svg.setAttribute("class", "sk-circle"); svg.setAttribute("viewBox", "0 0 100 80");
          svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
          svg.innerHTML = '<path pathLength="1"/>';
          title.style.position = "relative";
          title.appendChild(svg);
        }
        const path = svg.firstChild;
        path.setAttribute("d", scribble());
        gsap.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.55, ease: "power1.inOut" });
      });
      card.addEventListener("pointerleave", () => {
        gsap.to(card, { rotationX: 0, rotationY: 0, z: 0, y: 0, duration: 0.6, ease: "power3.out", clearProps: "transform" });
        const path = card.querySelector(".sk-circle path");
        if (path) gsap.to(path, { strokeDashoffset: -1, duration: 0.35, ease: "power1.in" });
      });
    });
  }

  /* a real 3D paper plane (four folded triangles) that loops around the hero */
  function paperPlane() {
    const host = document.querySelector(".hero") || document.querySelector(".sec");
    if (!host || LITE) return;
    const wrap = document.createElement("div");
    wrap.className = "sk-plane-wrap"; wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = '<div class="sk-plane"><div class="sk-body"><i class="pw l"></i><i class="pw r"></i><i class="pk l"></i><i class="pk r"></i></div></div>';
    host.style.position = "relative";
    host.appendChild(wrap);
    const plane = wrap.firstChild;
    const W = () => host.clientWidth, H = () => host.clientHeight;
    const fly = () => {
      gsap.killTweensOf(plane);
      const w = W(), h = H();
      gsap.timeline()
        .set(plane, { x: -160, y: h * 0.75, z: 0, rotationZ: -20, rotationX: 10, rotationY: 0, opacity: 1 })
        .to(plane, { keyframes: [
          { x: w * 0.25, y: h * 0.35, rotationZ: -28, rotationX: 25, duration: 1.1 },
          { x: w * 0.5, y: h * 0.12, rotationZ: 15, rotationX: -40, z: 120, duration: 0.9 },
          { x: w * 0.42, y: h * 0.42, rotationZ: 170, rotationX: -70, z: 60, duration: 0.9 },  // loop-the-loop
          { x: w * 0.68, y: h * 0.55, rotationZ: 350, rotationX: 20, z: 0, duration: 0.9 },
          { x: w * 0.86, y: h * 0.08, rotationZ: 340, rotationX: 10, duration: 1.0 },
        ], ease: "sine.inOut" })
        .to(plane, { y: "+=10", rotationX: 18, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
    };
    plane.addEventListener("click", fly);
    setTimeout(fly, 900);
  }

  /* ======================= BRUTAL ======================= */
  let shook = false;
  function shake(power) {
    const c = document.querySelector(".canvas");
    if (!c || LITE) return;
    gsap.fromTo(c, { x: rand(-1, 1) * power, y: power * 0.7 }, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1.2, 0.25)", clearProps: "transform" });
  }
  function brutalReveal(el, d) {
    const kind = el.dataset.b;
    if (kind === "type") {
      if (el.dataset.mode === "char" || big(el)) {
        const ls = letters(el);
        persp(ls, 500);
        gsap.from(ls, {
          y: () => -rand(220, 520), rotationX: () => rand(-200, 200), rotationZ: () => rand(-50, 50),
          opacity: 0, duration: 0.9, delay: d, ease: "bounce.out",
          stagger: { each: 0.028, from: "random" },
          onComplete: () => { if (el.matches(".h-xl") && !shook) { shook = true; shake(10); } },
        });
      } else {
        gsap.from(el, { x: -40, opacity: 0, duration: 0.35, delay: d, ease: "steps(5)", clearProps: "transform" });
      }
      return;
    }
    if (kind === "img") {
      // a heavy door slams open on its hinge
      persp(el, 900);
      gsap.from(el, { rotationY: -95, transformOrigin: "0% 50%", opacity: 0, duration: 0.9, delay: d, ease: "bounce.out", clearProps: "transform" });
      return;
    }
    if (kind === "rule") { gsap.from(el, { scaleX: 0, transformOrigin: "0 50%", duration: 0.5, delay: d, ease: "steps(8)" }); return; }
    // blocks fall out of the screen towards the page and slam down
    persp(el, 1200);
    gsap.timeline({ delay: d })
      .from(el, { z: 420, rotationX: 28, rotationZ: rand(-6, 6), opacity: 0, duration: 0.38, ease: "power4.in" })
      .to(el, { scaleY: 0.9, scaleX: 1.04, transformOrigin: "50% 100%", duration: 0.07, ease: "power1.out" })
      .to(el, { scaleY: 1, scaleX: 1, duration: 0.45, ease: "elastic.out(1, 0.35)", clearProps: "transform" });
  }

  function brutalHover() {
    if (!FINE) return;
    document.querySelectorAll(".card, .btn, .tb-btn").forEach((el) => {
      const isCard = el.classList.contains("card");
      const depth = isCard ? 9 : 5;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
        // the slab tilts toward the pointer and its hard shadow swings away from it
        if (!el.__p) { persp(el, 800); el.__p = 1; }
        gsap.to(el, { rotationY: dx * (isCard ? 16 : 10), rotationX: -dy * (isCard ? 16 : 10), duration: 0.3, ease: "power2.out", overwrite: "auto" });
        el.style.setProperty("--bx", (-dx * depth * 2).toFixed(1) + "px");
        el.style.setProperty("--by", (-dy * depth * 2).toFixed(1) + "px");
      });
      el.addEventListener("pointerleave", () => {
        gsap.to(el, { rotationY: 0, rotationX: 0, duration: 0.6, ease: "elastic.out(1, 0.4)", clearProps: "transform", onComplete: () => (el.__p = 0) });
        el.style.removeProperty("--bx"); el.style.removeProperty("--by");
      });
    });
  }

  /* chunky 3D cubes tumbling behind the page; the pointer gives them a shove */
  function cubes() {
    const bg = document.querySelector(".bg-live.brutal");
    if (!bg) return;
    bg.querySelectorAll(".shape").forEach((s) => s.remove());
    const spots = [
      { c: "#ffd23f", s: 120, l: "-30px", t: "24vh" }, { c: "#ee4266", s: 90, r: "40px", t: "12vh" },
      { c: "#3bceac", s: 110, l: "30px", b: "6vh" }, { c: "#b892ff", s: 80, r: "-10px", b: "18vh" },
    ];
    const made = spots.map((p) => {
      const w = document.createElement("div");
      w.className = "br-cube-wrap";
      Object.assign(w.style, { width: p.s + "px", height: p.s + "px", left: p.l || "", right: p.r || "", top: p.t || "", bottom: p.b || "" });
      const cube = document.createElement("div");
      cube.className = "br-cube";
      cube.style.setProperty("--s", p.s + "px"); cube.style.setProperty("--c", p.c);
      cube.innerHTML = ["f", "k", "l", "r", "t", "b"].map((f) => `<i class="${f}"></i>`).join("");
      w.appendChild(cube); bg.appendChild(w);
      gsap.set(cube, { rotationX: rand(-30, 30), rotationY: rand(0, 90) });
      return cube;
    });
    if (LITE) return;
    const spin = made.map((cube, i) => gsap.to(cube, { rotationY: "+=360", rotationX: "+=180", duration: rand(22, 34), repeat: -1, ease: "none" }));
    if (!FINE) return;
    let last = 0;
    addEventListener("pointermove", (e) => {
      const now = performance.now();
      if (now - last < 80) return;
      last = now;
      made.forEach((cube, i) => {
        const r = cube.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        if (dx * dx + dy * dy < 220 * 220) {
          spin[i].timeScale(14);
          gsap.to(spin[i], { timeScale: 1, duration: 2.2, ease: "power2.out", overwrite: true });
        }
      });
    }, { passive: true });
  }

  /* ======================= STUDIO ======================= */
  /* hovering a card pulls it apart into its layers, like Figma's 3D layer view */
  function studioHover() {
    if (!FINE || LITE) return;
    document.querySelectorAll(".card").forEach((card) => {
      const media = card.querySelector(".media"), row = card.querySelector(".card-row");
      if (!media || !row) return;
      const tags = [["Frame", card], ["Image", media], ["Text", row]].map(([name, host]) => {
        const t = document.createElement("span");
        t.className = "xp-tag"; t.textContent = name; t.setAttribute("aria-hidden", "true");
        host.appendChild(t);
        return t;
      });
      let tl = null;
      const build = () => gsap.timeline({ paused: true, defaults: { duration: 0.55, ease: "power3.inOut" } })
        .to(card, { rotationX: 54, rotationZ: -30, scale: 0.84, transformOrigin: "50% 50%" }, 0)
        .to(media, { z: 95 }, 0.05)
        .to(row, { z: 175 }, 0.1)
        .to(tags, { opacity: 1, duration: 0.25, stagger: 0.05 }, 0.3);
      card.addEventListener("pointerenter", () => {
        if (!card.classList.contains("is-built") && root.classList.contains("lb")) return;   // never while the cursors are building it
        card.classList.add("xp3d");
        persp(card, 1400);
        (tl = tl || build()).timeScale(1).play();
      });
      card.addEventListener("pointerleave", () => {
        if (!tl) return;
        tl.timeScale(1.4).reverse();
        tl.eventCallback("onReverseComplete", () => card.classList.remove("xp3d"));
      });
    });
  }

  /* an extruded 3D "PK" that floats beside the contact section and turns toward the pointer */
  function logo3d() {
    const host = document.querySelector(".contact");
    if (!host || innerWidth < 1100) return;
    const n = LITE ? 8 : 18;
    const wrap = document.createElement("div");
    wrap.className = "pk3d-wrap"; wrap.setAttribute("aria-hidden", "true");
    const obj = document.createElement("div");
    obj.className = "pk3d";
    for (let i = 0; i < n; i++) {
      const img = document.createElement("img");
      img.src = BASE + "assets/logo-pk.svg"; img.alt = ""; img.decoding = "async";
      img.style.transform = `translateZ(${(i - n / 2) * 1.5}px)`;
      img.style.filter = i === n - 1 ? "none" : `brightness(${(0.32 + (i / n) * 0.35).toFixed(2)})`;
      obj.appendChild(img);
    }
    wrap.appendChild(obj);
    host.style.position = "relative";
    host.appendChild(wrap);
    gsap.set(obj, { rotationY: -28, rotationX: 12 });
    const idle = gsap.to(obj, { y: -14, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
    if (!FINE) { gsap.to(obj, { rotationY: 332, duration: 16, repeat: -1, ease: "none" }); return; }
    const rx = gsap.quickTo(obj, "rotationX", { duration: 0.9, ease: "power3.out" });
    const ry = gsap.quickTo(obj, "rotationY", { duration: 0.9, ease: "power3.out" });
    addEventListener("pointermove", (e) => {
      const r = wrap.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth, dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      ry(dx * 80); rx(-dy * 60);
    }, { passive: true });
    // click: a full spin
    wrap.style.pointerEvents = "auto";
    wrap.addEventListener("click", () => gsap.fromTo(obj, { rotationY: "-=360" }, { rotationY: "+=0", duration: 1.2, ease: "power3.out" }));
    void idle;
  }

  /* ======================= wire-up ======================= */
  window.__pkMotion = {
    // called by styles.js for each element as it is revealed (Sketch and Brutalist)
    reveal(el, delayMs) {
      const d = delayMs / 1000;
      if (style === "sketch") sketchReveal(el, d);
      else if (style === "brutal") brutalReveal(el, d);
    },
  };
  const ready = () => {
    if (style === "studio") { studioHover(); logo3d(); }
    if (style === "sketch") { sketchHover(); paperPlane(); }
    if (style === "brutal") { brutalHover(); cubes(); }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
