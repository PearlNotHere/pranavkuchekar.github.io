/* Explorers: pick a step, the stage answers. One small engine, one function per project. */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const svg = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  // run fn(0..1) over ms, or jump to the end when motion is off
  const tween = (ms, fn, done) => {
    if (still) { fn(1); if (done) done(); return () => {}; }
    let id, t0;
    const f = (t) => { if (t0 == null) t0 = t; const k = Math.min(1, (t - t0) / ms); fn(k); if (k < 1) id = requestAnimationFrame(f); else if (done) done(); };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  };
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  const onKey = (el, fn) => { el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } }); };

  function make(root) {
    const q = (s) => root.querySelector(s), qa = (s) => [...root.querySelectorAll(s)];
    const btns = qa(".pv-map button"), layers = qa("[data-at]"), on = [];
    const used = () => root.classList.add("used");
    const api = {
      root, q, qa, i: 0, n: btns.length, used, onGo: (f) => on.push(f),
      say(t, s) { if (t != null) q(".xp-t").textContent = t; if (s != null) q(".pv-say").textContent = s; },
      go(i) {
        if (i < 0 || i >= btns.length) return;
        const from = api.i; api.i = i; root.dataset.part = i;
        btns.forEach((b, k) => { b.classList.toggle("on", k === i); if (k === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
        layers.forEach((l) => { const s = l.dataset.at.split(" ").includes(String(i)); l.classList.toggle("on", s); l.inert = !s; });
        const b = btns[i], m = q(".pv-map");
        api.say(b.dataset.title || b.textContent, b.dataset.say);
        if (m.scrollWidth > m.clientWidth) m.scrollTo({ left: b.offsetLeft - m.offsetLeft - m.clientWidth / 2 + b.offsetWidth / 2, behavior: still ? "auto" : "smooth" });
        on.forEach((f) => f(i, from));
      }
    };
    btns.forEach((b, k) => b.addEventListener("click", () => { used(); api.go(k); }));
    root.addEventListener("click", (e) => { const g = e.target.closest("[data-to]"); if (g) { used(); api.go(+g.dataset.to); } });
    const r = q(".pv-reset");
    if (r) r.addEventListener("click", () => { if (api.reset) api.reset(); api.go(0); });
    if (root.classList.contains("xp-drag")) {
      const st = q(".pv-stage"), max = +(root.dataset.turn || btns.length); let x0 = null;
      st.addEventListener("pointerdown", (e) => { if (!e.target.closest("button, input")) x0 = e.clientX; });
      addEventListener("pointermove", (e) => {
        if (x0 == null) return;
        const d = e.clientX - x0; if (Math.abs(d) < Math.max(40, st.clientWidth / 9)) return;
        x0 = e.clientX; used(); api.go(api.i >= max ? 0 : (api.i + (d < 0 ? 1 : -1) + max) % max);
      });
      const end = () => { x0 = null; }; addEventListener("pointerup", end); addEventListener("pointercancel", end);
    }
    if (still) root.classList.add("pv-still");
    return api;
  }
  const pins = (x) => x.onGo((i) => x.qa(".xp-pin").forEach((p) => p.classList.toggle("on", +p.dataset.to === i)));

  const L = {
    mess(x) {
      const box = x.q(".m-dot").closest(".xp-box"), st = x.q(".pv-stage"), now = x.q(".m-now"), done = x.q(".m-done"), dots = [x.q(".m-dot"), x.q(".m-ring")], seg = JSON.parse(x.root.dataset.path); let stop = () => {};
      x.onGo((i) => {
        stop(); if (i < 1) return;
        done.setAttribute("d", seg.slice(0, i - 1).join(" ") || "M0 0"); now.setAttribute("d", seg[i - 1]);
        const len = now.getTotalLength(); now.style.strokeDasharray = len + " " + len;
        stop = tween(Math.max(350, len * 3.4), (k) => {
          const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, p = now.getPointAtLength(len * e);
          now.style.strokeDashoffset = len * (1 - e);
          // on phones the plan is zoomed in, and the view follows the student
          const over = box.offsetWidth - st.clientWidth; box.style.transform = over > 0 ? `translateX(${Math.max(-over / 2, Math.min(over / 2, box.offsetWidth * (.5 - p.x / 1000)))}px)` : ""; dots.forEach((c) => { c.setAttribute("cx", p.x); c.setAttribute("cy", p.y); });
        });
      });
    },
    gyro(x) {
      const g = x.q(".g-roll"), flat = x.q("[data-base=flat]"), round = x.q("[data-base=round]"); let mode = "flat", stop = () => {};
      // wheel centre and radius, as fractions of the 820 x 730 photo
      const CX = .601, CY = .62, R = .2525;
      const pose = (deg, tx) => { g.style.transformOrigin = mode === "flat" ? (deg > 0 ? "69% 91.2%" : "51% 91.2%") : CX * 100 + "% " + CY * 100 + "%"; g.style.transform = `translateX(${tx}px) rotate(${deg}deg)`; };
      const rest = () => { stop(); pose(0, 0); };
      const set = (m) => {
        rest(); mode = m; flat.setAttribute("aria-pressed", m === "flat"); round.setAttribute("aria-pressed", m === "round"); x.root.classList.toggle("is-flat", m === "flat");
        x.say(null, m === "flat" ? "The flat section stops the wheel from rolling. Give it a push." : "A fully round base has nothing to stop it. Give it a push and see.");
      };
      const push = () => {
        rest(); const w = g.clientWidth;
        if (mode === "flat") { x.say(null, "It leans, meets the edge of the flat section and settles back upright."); stop = tween(2600, (k) => pose(k >= 1 ? 0 : 9 * Math.exp(-4.6 * k) * Math.sin(k * 22), 0)); }
        else { x.say(null, "It rolls away. That is why the final wheel has a flat section."); stop = tween(1700, (k) => { const d = 96 * k * k; pose(d, d * Math.PI / 180 * R * w); }); }
      };
      flat.onclick = () => set("flat"); round.onclick = () => set("round"); x.q(".g-push").onclick = push;
      pins(x);
      x.onGo((i) => { const t = i === x.n - 1; x.root.classList.toggle("is-test", t); rest(); if (t) set("flat"); });
      x.reset = rest;
    },
    water: pins,
    z(x) {
      const len = [150, 96, 150, 96, 150, 96, 150], to = [0, 90, 180, 90, 0, 90, 180], P = x.qa(".z-p"), range = x.q("input"), shoes = x.qa(".z-shoe"), G = x.q(".z-g"); let stop = () => {}, timers = [];
      const draw = (t) => {
        let px = 0, py = 0, pts = [[0, 0]];
        to.forEach((a, i) => { const k = ease(Math.max(0, Math.min(1, t * 1.9 - i * .15))), r = a * k * Math.PI / 180; px += Math.cos(r) * len[i]; py += Math.sin(r) * len[i]; pts.push([px, py]); });
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), dx = 500 - (Math.min(...xs) + Math.max(...xs)) / 2, dy = 440 - Math.max(...ys);
        pts = pts.map((p) => [p[0] + dx, p[1] + dy]);
        const d = "M" + pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L");
        P.forEach((p) => p.setAttribute("d", d)); G.setAttribute("transform", `translate(${pts[0][0]} ${pts[0][1]})`);
        const z = ease(t), v = (a, b) => (a + (b - a) * z).toFixed(1); x.q("svg").setAttribute("viewBox", [v(0, 170), v(60, 50), v(1000, 690), v(480, 462)].join(" "));
      };
      const load = (v) => { timers.forEach(clearTimeout); timers = []; shoes.forEach((s, k) => { if (v) timers.push(setTimeout(() => s.classList.add("on"), still ? 0 : 160 * k)); else s.classList.remove("on"); }); };
      const fold = (b, f) => {
        stop(); const a = +range.value / 100;
        if (Math.abs(a - b) < .01) { range.value = b * 100; draw(b); if (f) f(); return; }
        stop = tween(1500, (k) => { const v = a + (b - a) * k; range.value = v * 100; draw(v); }, f);
      };
      range.addEventListener("input", () => { stop(); load(false); draw(+range.value / 100); });
      x.onGo((i) => { load(false); if (i === 0) fold(0); else fold(1, () => { if (i === 2) load(true); }); });
      range.value = 0; draw(0);
    },
    bikes(x) {
      const D = JSON.parse(x.q(".b-data").textContent), ul = x.q(".b-list"), img = x.q(".b-pic img"), K = ["speed", "torque", "weight", "ratio"], U = [" km/h", " Nm", " kg", " hp/kg"]; let sel = D.length - 1;
      const li = D.map((d, k) => {
        const l = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.innerHTML = "<em></em><span><i></i><b></b></span>";
        b.firstChild.textContent = d.name; b.onclick = () => { sel = k; pick(); }; l.append(b); ul.append(l); return l;
      });
      const pick = () => { const d = D[sel]; img.src = d.img; img.alt = d.name + ", hand-drawn"; x.q(".b-pic h4").textContent = d.model; x.q(".b-pic p").textContent = d.engine + ". Best for " + d.best + "."; li.forEach((l, k) => l.firstChild.setAttribute("aria-pressed", k === sel)); };
      x.onGo((i) => {
        const k = K[i], top = Math.max(...D.map((d) => d[k])), order = D.map((_, n) => n).sort((a, b) => D[b][k] - D[a][k]);
        order.forEach((n, pos) => { const l = li[n], v = D[n][k]; l.style.transform = `translateY(${pos * 100}%)`; l.querySelector("i").style.setProperty("--v", v / top); l.querySelector("b").textContent = (k === "ratio" ? v.toFixed(2) : v + (k === "speed" && v === 300 ? "+" : "")) + U[i]; });
      });
      pick();
    },
    f1(x) {
      const p = x.qa(".f-line button"), bs = x.qa(".pv-map button");
      x.onGo((i) => { p.forEach((b, k) => b.classList.toggle("on", k === i)); const d = bs[i].dataset; x.q(".f-txt strong").textContent = d.year; x.q(".f-txt b").textContent = d.title; x.q(".f-txt span").textContent = d.idea; });
    },
    book(x) {
      const S = x.q(".k-svg"), range = x.q("input"), W = 250, D = 170; let e = 1, stop = () => {};
      const pt = (a, b, z) => [(a - b) * .866, (a + b) * .5 - z];
      const face = (p, fill) => S.append(svg("path", { d: "M" + p.map((v) => v.map((n) => n.toFixed(1)).join(" ")).join("L") + "Z", fill, stroke: "rgba(0,0,0,.28)", "stroke-width": .8, "stroke-linejoin": "round" }));
      // a flat box: front-left face, front-right face, top
      const slab = (a, b, z, w, d, h, c) => {
        face([pt(a, b + d, z), pt(a + w, b + d, z), pt(a + w, b + d, z + h), pt(a, b + d, z + h)], c[1]);
        face([pt(a + w, b, z), pt(a + w, b + d, z), pt(a + w, b + d, z + h), pt(a + w, b, z + h)], c[2]);
        face([pt(a, b, z + h), pt(a + w, b, z + h), pt(a + w, b + d, z + h), pt(a, b + d, z + h)], c[0]);
      };
      const thread = (p, o) => S.append(svg("path", { d: "M" + p.map((v) => v.join(" ")).join("L"), class: "k-th", opacity: o }));
      const page = ["#f7f1e6", "#e6dccb", "#d8ccb8"], orange = ["#ea7a2f", "#c9601b", "#ad4f13"], dark = ["#37333a", "#232026", "#19171b"], white = ["#f4f4f4", "#d7d7d7", "#c4c4c4"], red = ["#e33a2c", "#bd2a1e", "#a02217"], sand = ["#f1d9b2", "#d8bd90", "#c7ab7d"];
      const bands = [["#f3a77c", "#d97a44", "#c06a38"], ["#9cc3ef", "#5f95d0", "#5284bd"], ["#a7dba0", "#5fae57", "#519b4a"], ["#f0b6c4", "#cf7f92", "#bb7083"], ["#f7efd9", "#dccfa9", "#cabd97"], ["#8fd9cf", "#4ea99d", "#43968b"]];
      const B = [
        (g) => { // hardbound: signatures, boards, spine
          slab(-6, -6, 0, W + 12, D + 6, 7, orange); let z = 7 + g * 34;
          for (let i = 0; i < 8; i++) { slab(0, 0, z, W, D, 8, page); z += 8 + g * 7; }
          z += g * 26; slab(-6, -6, z, W + 12, D + 6, 7, orange); slab(-6, D + g * 90, 0, W + 12, 7, g < .02 ? z + 7 : 78, orange);
        },
        (g) => { // Japanese bind: coloured signatures, thread over the spine
          slab(0, 0, 0, W, D, 3, dark); let z = 3 + g * 18;
          bands.forEach((c) => { slab(0, 0, z, W, D, 9, c); z += 9 + g * 18; });
          slab(0, 0, z, W, D, 3, dark); const t = z + 3, o = 1 - Math.min(1, g * 6);
          if (o > 0) { const r = D - 26; thread([pt(0, r, t), pt(W, r, t), pt(W, r, 0)], o); [22, 91, 160, 229].forEach((h) => thread([pt(h, r, t), pt(h, D, t), pt(h, D, 0)], o)); }
        },
        (g) => { // perfect bind: two halves of fifty, red partition, glued spine
          slab(0, 0, 0, W, D, 3, white); let z = 3 + g * 28;
          slab(0, 0, z, W, D, 24, page); z += 24 + g * 34; slab(0, 0, z, W, D, 2.5, red); z += 2.5 + g * 34; slab(0, 0, z, W, D, 24, page); z += 24 + g * 28;
          slab(0, 0, z, W, D, 3, dark); slab(0, D + g * 90, 0, W, 3, g < .02 ? z + 3 : 56, white);
        },
        (g) => { // velo bind: thirty pages between two strips, riveted through
          slab(0, D - 24, -5 - g * 10, W, 24, 5, white); let z = g * 34; slab(0, 0, z, W, D, 2.5, dark); z += 2.5 + g * 30;
          for (let i = 0; i < 3; i++) { slab(0, 0, z, W, D, 4, page); z += 4 + g * 14; }
          z += g * 18; slab(0, 0, z, W, D, 2.5, sand); z += 2.5 + g * 42; slab(0, D - 24, z, W, 24, 5, white);
          for (let i = 0; i < 6; i++) { const p = pt(22 + i * 41, D - 12, z + 5); if (g > .02) S.append(svg("path", { d: `M${p[0]} ${p[1] + 12}v${(g * 34).toFixed(1)}`, stroke: "#fff", "stroke-width": 2 })); S.append(svg("ellipse", { cx: p[0], cy: p[1], rx: 4.2, ry: 2.6, fill: "#8d8d8d" })); }
        }];
      const draw = () => { S.textContent = ""; B[x.i](e); range.value = (1 - e) * 100; };
      range.addEventListener("input", () => { stop(); x.used(); e = 1 - range.value / 100; if (e < .02) e = 0; draw(); });
      x.onGo(() => { stop(); e = 1; draw(); stop = tween(1900, (k) => { e = 1 - ease(Math.max(0, (k - .25) / .75)); if (e < .004) e = 0; draw(); }); });
    },
    desi(x) {
      let a; const toks = x.qa(".d-tok"), pans = x.qa(".d-pan button"), geos = x.qa(".d-geo button"), rails = x.qa("[data-why]"), T = x.q(".d-drop");
      const clear = () => { a = { why: {} }; T.textContent = ""; [...toks, ...pans, ...geos].forEach((b) => { b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); }); rails.forEach((r) => r.setAttribute("aria-pressed", "false")); x.root.style.setProperty("--tok", "#f2c14e"); };
      const one = (set, b) => set.forEach((o) => { o.classList.toggle("on", o === b); o.setAttribute("aria-pressed", o === b); });
      const next = () => { const at = x.i; setTimeout(() => { if (x.i === at) x.go(at + 1); }, still ? 250 : 650); };
      toks.forEach((b) => { b.onclick = () => { one(toks, b); a.tok = b.dataset.c; x.root.style.setProperty("--tok", a.tok); T.querySelectorAll("rect").forEach((r) => r.setAttribute("fill", a.tok)); next(); }; });
      pans.forEach((b) => { b.onclick = () => { one(pans, b); a.pan = b.textContent.trim(); next(); }; });
      geos.forEach((b) => { b.onclick = () => { one(geos, b); a.geo = b.textContent.trim(); next(); }; });
      const hit = (r) => {
        const k = r.dataset.why;
        if (a.why[k]) { a.why[k].remove(); delete a.why[k]; r.setAttribute("aria-pressed", "false"); return; }
        const [x0, y0, x1, y1] = r.dataset.l.split(" ").map(Number), an = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI, c = svg("rect", { x: -5, y: -11, width: 10, height: 22, rx: 2, fill: a.tok || "#f2c14e" });
        T.append(c); a.why[k] = c; r.setAttribute("aria-pressed", "true");
        tween(700, (t) => { const e = t * t * .93; c.setAttribute("transform", `translate(${x0 + (x1 - x0) * e} ${y0 + (y1 - y0) * e}) rotate(${an})`); });
      };
      rails.forEach((r) => { r.onclick = () => hit(r); onKey(r, () => hit(r)); });
      x.onGo((i) => {
        if (i !== 4) return; const w = Object.keys(a.why), p = [];
        if (a.pan) p.push("“" + a.pan + "”");
        if (w.length) p.push((w.length > 1 ? "reasons: " : "reason: ") + [...new Set(w.map((k) => k.split(":")[1].toLowerCase()))].join(", "));
        if (a.geo) p.push("place: " + a.geo);
        x.q(".d-you").textContent = p.length ? "You said " + p.join("; ") + "." : "You skipped the board. Start over to answer it.";
      });
      x.reset = clear; clear();
    },
    trees(x) {
      const t = x.qa(".t-t"), f = x.qa(".pv-map button");
      const pick = (g) => {
        t.forEach((o) => o.classList.toggle("sel", o === g)); const s = g.dataset.s;
        x.say(s || "Label hidden", s ? (s === "Tropical palm" ? "One of the palms that edge the island on both sides." : "One of the mixed trees along the middle of the island.") : "This marker’s label is covered on the campus map, so its species isn’t shown here.");
      };
      t.forEach((g) => { g.onclick = () => { x.used(); pick(g); }; onKey(g, () => pick(g)); });
      x.onGo((i) => {
        const s = f[i].dataset.s, c = x.q(".t-scroll");
        t.forEach((g) => { g.classList.remove("sel"); g.classList.toggle("hit", !!s && g.dataset.s === s); g.classList.toggle("dim", !!s && g.dataset.s !== s); });
        const h = s && x.q(".t-t.hit"); if (!h || c.scrollWidth <= c.clientWidth) return;
        const r = h.getBoundingClientRect(), b = c.getBoundingClientRect(); c.scrollTo({ left: c.scrollLeft + r.left - b.left - b.width / 2, behavior: still ? "auto" : "smooth" });
      });
    },
    egypt(x) {
      const b = x.q(".e-btn"); b.onclick = () => b.setAttribute("aria-pressed", x.root.classList.toggle("is-fixed"));
      const ph = [...document.querySelectorAll("[data-section='Photography'] .cs-fig img")]; if (!ph.length || !window.HTMLDialogElement) return;
      const d = document.createElement("dialog"); d.className = "xp-dialog"; d.setAttribute("aria-label", "Photograph"); d.setAttribute("data-lenis-prevent", "");
      d.innerHTML = '<img alt=""><button class="p" type="button">Previous</button><button class="n" type="button">Next</button><button class="x" type="button">Close</button>'; document.body.append(d);
      let i = 0; const im = d.querySelector("img"), show = (k) => { i = (k + ph.length) % ph.length; im.src = ph[i].src; im.alt = ph[i].alt; };
      ph.forEach((p, k) => { const open = () => { show(k); d.showModal(); }; p.classList.add("lb-open"); p.tabIndex = 0; p.setAttribute("role", "button"); p.addEventListener("click", open); onKey(p, open); });
      d.querySelector(".x").onclick = () => d.close(); d.querySelector(".p").onclick = () => show(i - 1); d.querySelector(".n").onclick = () => show(i + 1);
      d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
      d.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
    }
  };
  document.querySelectorAll("[data-xp]").forEach((r) => { const x = make(r); if (L[r.dataset.xp]) L[r.dataset.xp](x); x.go(0); });
})();
