/* World: the page is a 3D space. Each section is a station; scrolling flies a camera
   from one to the next. The camera is derived from scrollY, so reloads, back/forward
   and #hash links all land in the right place. Each style builds its own world:
     Studio  - frames floating over an endless dotted canvas
     Sketch  - pages lying flat on a desk that pop up like a pop-up book as you arrive
     Brutal  - concrete slabs that rise out of a grid floor and slam into place
   Off for ?final, bots and reduced motion: those get the normal flat page. */
(() => {
  const root = document.documentElement;
  const ua = navigator.userAgent || "";
  if (location.search.includes("final") || navigator.webdriver || /bot|crawl|spider|slurp|lighthouse|facebookexternalhit|embedly|preview/i.test(ua)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const wrap = document.querySelector(".frame-wrap");
  const stage = wrap && wrap.querySelector(".frame");
  if (!stage) return;

  const STYLE = root.dataset.style || "studio";
  const TOUCH = matchMedia("(pointer: coarse)").matches;
  const D = 1500;                                   // depth between stations (px)
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  root.classList.add("world");

  /* ---------- scene graph ---------- */
  const cam = document.createElement("div");
  cam.className = "w-cam";
  const floor = document.createElement("div");
  floor.className = "w-floor";
  floor.setAttribute("aria-hidden", "true");
  const secs = [...stage.children].filter((n) => n.matches("section"));
  const foot = stage.querySelector(":scope > .foot");
  if (foot && secs.length) secs[secs.length - 1].appendChild(foot);
  stage.prepend(cam);
  cam.appendChild(floor);
  secs.forEach((s) => cam.appendChild(s));

  const names = secs.map((s) => s.dataset.section || s.id || "Section");
  const pad2 = (n) => String(n).padStart(2, "0");
  const st = secs.map((el, i) => {
    el.classList.add("w-st");
    const tag = document.createElement("div");
    tag.className = "w-tag";
    tag.setAttribute("aria-hidden", "true");
    tag.innerHTML = STYLE === "sketch" ? `p.${i + 1} <b>${names[i]}</b>`
      : STYLE === "brutal" ? `<b>${pad2(i + 1)}</b> ${names[i]}`
      : `<b>#</b> ${names[i]} <span></span>`;
    el.appendChild(tag);
    let num = null;
    if (STYLE === "brutal") {
      num = document.createElement("div");
      num.className = "w-num";
      num.setAttribute("aria-hidden", "true");
      num.textContent = pad2(i + 1);
      cam.insertBefore(num, el);
    }
    return { el, tag, num, h: 0, dw: 0, a: 0, b: 0 };
  });
  const N = st.length;

  // where each station sits in the world (x as a fraction of the stage width)
  const PATH = {
    studio: (i) => ({ x: [0, 1.15, 0.05, 1.2, 0.1, 1.1][i % 6], y: [0, -0.35, 0.3, -0.3, 0.35, 0][i % 6] }),
    sketch: (i) => ({ x: [0, 0.9, -0.1, 0.85, -0.15, 0.8][i % 6], y: 0 }),
    brutal: (i) => ({ x: [0, -1.1, 0, -1.1, 0, -1.1][i % 6], y: 0 }),
  }[STYLE] || ((i) => ({ x: 0, y: 0 }));

  /* ---------- HUD: station rail + depth readout ---------- */
  const hud = document.createElement("nav");
  hud.className = "w-hud";
  hud.setAttribute("aria-label", "Sections");
  hud.innerHTML = `<div class="w-z" aria-hidden="true"></div>` +
    names.map((n, i) => `<button type="button" data-i="${i}"><i>${pad2(i + 1)}</i><span>${n}</span></button>`).join("");
  document.body.appendChild(hud);
  const hudBtns = [...hud.querySelectorAll("button")];
  const zOut = hud.querySelector(".w-z");
  hud.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go(+b.dataset.i); });

  /* ---------- layout: scroll length per station ---------- */
  let H = 0, W = 0, TRAVEL = 0, total = 0, top0 = 0, tbh = 0;
  function measure() {
    H = stage.clientHeight; W = stage.clientWidth;
    tbh = parseFloat(getComputedStyle(stage).top) || 0;
    TRAVEL = Math.round(H * (TOUCH ? 0.75 : 0.95));
    const rest = Math.round(H * 0.3);              // a short pause at every station
    let y = 0;
    st.forEach((s, i) => {
      s.h = s.el.offsetHeight;
      s.dw = Math.max(0, s.h - H + 40);
      if (i > 0) y += TRAVEL;
      s.a = y;                                      // arrived
      y += s.dw + (i < N - 1 ? rest : 0);
      s.b = y;                                      // leaving
    });
    total = y;
    wrap.style.height = total + H + "px";
    top0 = wrap.getBoundingClientRect().top + scrollY - tbh;
    s0 = s1 = clamp(scrollY - top0, 0, total);
  }

  /* ---------- easing per style (all driven by scroll position, not time) ---------- */
  const EASE = {
    studio: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    sketch: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
    // falls in hard, overshoots, settles: a slab slamming down
    brutal: (t) => (t < 0.72 ? Math.pow(t / 0.72, 3) * 1.06 : 1.06 - 0.06 * (1 - Math.pow(1 - (t - 0.72) / 0.28, 2))),
  }[STYLE] || ((t) => t);

  // continuous station index c and each station's own vertical scroll
  function locate(s) {
    for (let i = 0; i < N; i++) {
      const p = st[i];
      if (s <= p.b || i === N - 1) {
        if (i > 0 && s < p.a) {                      // flying from i-1 to i
          const t = clamp((s - (p.a - TRAVEL)) / TRAVEL, 0, 1);
          return { c: i - 1 + EASE(t), raw: t, i, dwell: -1 };
        }
        return { c: i, raw: 0, i, dwell: clamp(s - p.a, 0, p.dw) };
      }
    }
    return { c: N - 1, raw: 0, i: N - 1, dwell: 0 };
  }

  /* ---------- pointer steering + drag to look around ---------- */
  let px = 0, py = 0, lx = 0, ly = 0, drag = null, dx = 0, dy = 0;
  if (!TOUCH) {
    addEventListener("pointermove", (e) => {
      px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5;
      if (drag) {
        dx = clamp((e.clientX - drag.x) / innerWidth * 70, -38, 38);
        dy = clamp((e.clientY - drag.y) / innerHeight * -40, -22, 22);
        if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) { drag.on = true; root.classList.add("w-drag"); }
      }
    }, { passive: true });
    stage.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("a,button,input,textarea,select,[contenteditable]")) return;
      drag = { x: e.clientX, y: e.clientY, on: false };
    });
    const end = () => { if (drag && drag.on) { const k = (e) => { e.stopPropagation(); e.preventDefault(); }; addEventListener("click", k, { capture: true, once: true }); setTimeout(() => removeEventListener("click", k, true), 0); } drag = null; dx = dy = 0; root.classList.remove("w-drag"); };
    addEventListener("pointerup", end);
    addEventListener("blur", end);
  }

  /* ---------- render ---------- */
  let s0 = 0, s1 = 0, last = -1, lastKey = "";
  function frame() {
    const target = clamp(scrollY - top0, 0, total);
    s1 = Math.abs(target - s1) < 0.5 ? target : lerp(s1, target, TOUCH ? 0.35 : 0.16);
    lx = lerp(lx, px * 6 + dx, 0.08);
    ly = lerp(ly, py * -4 + dy, 0.08);
    const L = locate(s1);
    const c = L.c, f = Math.floor(c), fr = c - f;
    const A = PATH(f), B = PATH(Math.min(f + 1, N - 1));
    const camX = lerp(A.x, B.x, fr) * W, camY = lerp(A.y, B.y, fr) * H;
    const arc = Math.sin(fr * Math.PI), dir = B.x > A.x ? 1 : B.x < A.x ? -1 : 0;
    const yaw = arc * dir * (STYLE === "sketch" ? 8 : 14), roll = STYLE === "sketch" ? 0 : -arc * dir * (STYLE === "brutal" ? 5 : 3);
    const pitch = STYLE === "sketch" ? arc * 10 : 0;   // sketch: looks down at the desk between pages
    cam.style.transform = `rotateX(${(ly + pitch).toFixed(2)}deg) rotateY(${(lx - yaw).toFixed(2)}deg) rotateZ(${roll.toFixed(2)}deg)`;

    const key = s1.toFixed(1) + "|" + W + "|" + H;
    if (key !== lastKey) {
      lastKey = key;
      st.forEach((p, i) => {
        const rel = i - c;                          // >0 ahead, <0 behind
        const show = rel > -0.42 && rel < 2.6;
        if (!show) {
          p.el.style.visibility = "hidden";
          p.el.style.transform = "translate3d(-200vw,0,-9000px)";
          p.el.dataset.far = "";
          if (p.num) p.num.style.visibility = "hidden";
          return;
        }
        const P = PATH(i);
        const x = P.x * W - camX, z = -rel * D;
        const own = i < L.i ? p.dw : i === L.i && L.dwell >= 0 ? L.dwell : 0;
        let y = (p.h < H ? (H - p.h) / 2 : 0) - own + P.y * H - camY;
        let rot = "";
        const ahead = clamp(rel, 0, 1);
        if (STYLE === "studio") rot = `rotateY(${(-Math.sign(P.x || 1) * ahead * 28).toFixed(2)}deg)`;
        if (STYLE === "sketch") rot = `rotateX(${(ahead * 78).toFixed(2)}deg)`;
        if (STYLE === "brutal") { y += Math.pow(clamp(rel * 1.25 - 0.1, 0, 1), 1.6) * H * 0.95; rot = `rotateZ(${(ahead * (i % 2 ? 7 : -7)).toFixed(2)}deg)`; }
        p.el.style.visibility = "visible";
        p.el.style.opacity = rel < -0.05 ? clamp(1 - (-rel - 0.05) / 0.33, 0, 1).toFixed(3) : rel > 1.9 ? clamp((2.6 - rel) / 0.7, 0, 1).toFixed(3) : "1";
        p.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) ${rot}`;
        p.el.style.setProperty("--ahead", ahead.toFixed(3));
        if (Math.abs(rel) < 0.3) delete p.el.dataset.far; else p.el.dataset.far = "";
        if (p.num) {
          p.num.style.visibility = rel > 0.05 ? "visible" : "hidden";
          p.num.style.opacity = clamp(rel * 2, 0, 1).toFixed(3);
          p.num.style.transform = `translate3d(${(x + (i % 2 ? -1 : 1) * W * 0.28).toFixed(1)}px,${(H * 0.08 - camY).toFixed(1)}px,${(z - 700).toFixed(1)}px)`;
        }
      });
      // the floor slides under the camera
      floor.style.backgroundPosition = `${(-camX * 0.5).toFixed(1)}px ${(c * D * 0.5).toFixed(1)}px`;
      const near = Math.round(c);
      if (near !== last) {
        last = near;
        hudBtns.forEach((b, i) => b.toggleAttribute("aria-current", i === near));
      }
      zOut.textContent = (STYLE === "brutal" ? "DEPTH " : "Z ") + Math.round(-c * D).toLocaleString("en-US") + (STYLE === "studio" ? "  ·  " + Math.round(100 * (1 - Math.sin(fr * Math.PI) * 0.62)) + "%" : "");
    }
    requestAnimationFrame(frame);
  }

  /* ---------- navigation inside the world ---------- */
  function stationY(i, el) {
    const p = st[clamp(i, 0, N - 1)];
    let off = 0;
    if (el && p.dw) off = clamp(el.getBoundingClientRect().top - p.el.getBoundingClientRect().top - H * 0.3, 0, p.dw);
    return top0 + p.a + off;
  }
  function go(i, el, instant) { scrollTo({ top: stationY(i, el), behavior: instant ? "auto" : "smooth" }); }
  const stationOf = (el) => st.findIndex((p) => p.el.contains(el));

  // #hash links: fly to the station instead of the browser's flat jump
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const u = new URL(a.href, location.href);
    if (u.pathname !== location.pathname || !u.hash) return;
    const t = document.getElementById(decodeURIComponent(u.hash.slice(1)));
    const i = t ? stationOf(t) : -1;
    if (i < 0) return;
    e.preventDefault();
    history.replaceState(null, "", u.hash);
    go(i, t);
  });

  // clicking a project: the camera dives into its card, then the page opens
  stage.addEventListener("click", (e) => {
    const card = e.target.closest && e.target.closest("a.card[href]");
    if (!card || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const r = card.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const k = Math.max(sr.width / r.width, sr.height / r.height) * 1.08;
    const tx = sr.left + sr.width / 2 - (r.left + r.width / 2), ty = sr.top + sr.height / 2 - (r.top + r.height / 2);
    root.classList.add("w-dive");
    card.classList.add("w-dove");
    card.style.transform = `translate(${tx}px,${ty}px) scale(${k})`;
    setTimeout(() => { location.href = card.href; }, 620);
  });
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    root.classList.remove("w-dive");
    document.querySelectorAll(".w-dove").forEach((c) => { c.classList.remove("w-dove"); c.style.transform = ""; });
  });

  // arrow keys step between stations
  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test((e.target.tagName || ""))) return;
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    go(Math.round(locate(s1).c) + (e.key === "ArrowRight" ? 1 : -1));
  });

  // keyboard focus brings its station to the camera
  document.addEventListener("focusin", (e) => {
    const i = stationOf(e.target);
    if (i < 0 || !e.target.matches(":focus-visible")) return;
    const y = stationY(i, e.target);
    if (Math.abs(scrollY - y) > 4) go(i, e.target, true);
  });

  // a flight left halfway finishes on its own once scrolling stops (not on touch: it fights momentum)
  let idle = 0;
  if (!TOUCH) addEventListener("scroll", () => {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (window.__pkNoSnap) return;
      const L = locate(clamp(scrollY - top0, 0, total));
      if (L.dwell >= 0 || L.raw < 0.04 || L.raw > 0.96) return;
      go(L.raw > 0.5 ? L.i : L.i - 1);
    }, 180);
  }, { passive: true });

  /* ---------- keep the layout in step with content (the live build types text in) ---------- */
  let mq = 0;
  const remeasure = () => {
    cancelAnimationFrame(mq);
    mq = requestAnimationFrame(() => {
      const L = locate(clamp(scrollY - top0, 0, total));
      const i = L.i, into = L.dwell >= 0 ? L.dwell : 0;
      const before = L.dwell >= 0 ? top0 + st[i].a + into : null;
      measure();
      if (before != null) { const y = top0 + st[i].a + Math.min(into, st[i].dw); if (Math.abs(scrollY - y) > 1) scrollTo(0, y); }
      lastKey = "";
    });
  };
  const ro = new ResizeObserver(remeasure);
  st.forEach((p) => ro.observe(p.el));
  ro.observe(stage);

  measure();
  if (location.hash) {
    const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const i = t ? stationOf(t) : -1;
    if (i >= 0) requestAnimationFrame(() => go(i, t, true));
  }
  requestAnimationFrame(frame);
  window.__pkWorld = { go, measure, locate: () => locate(s1) };
})();
