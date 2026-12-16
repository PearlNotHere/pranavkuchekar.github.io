/* The Eye from EGO, playable. Colours, costs and timings follow the game's own EyeHUD and EgoMeter scripts. */
(function () {
  const root = document.querySelector("[data-ego-eye]");
  if (!root) return;
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const eye = $(".ee-eye"), fill = $(".ee-fill"), wave = $(".ee-wave"), iris = $(".ee-iris"), pupil = $(".ee-pupil"), ring = $(".ee-ring"), flash = $(".ee-flash"), veins = $(".ee-veins");
  const pips = $$(".ee-pip"), num = $(".ee-num"), bar = $(".ee-bar i"), say = $(".ee-say"), heal = $('[data-do="heal"]');
  const C = { low: [77, 115, 179], mid: [102, 179, 242], high: [255, 230, 77], fullA: [255, 217, 77], fullB: [255, 153, 38], overA: [255, 179, 51], overB: [255, 38, 26], irisOk: [235, 224, 204], irisBad: [217, 46, 46], gold: [255, 217, 89], ink: [12, 10, 10] };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = (c) => `rgb(${c.join(" ")})`, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const s = { ego: 30, shown: 30, hp: 100, full: 0, stagger: 0, tell: 0, clarity: 0, flash: 0, hurt: 0, gate: false, x: 0, y: 0, tx: 0, ty: 0, size: 1 };
  let raf = 0, last = 0, quiet = 0, seen = false, line = "";
  const tell = (t) => { if (t !== line) { line = t; say.textContent = t; } };

  function act(what) {
    if (s.stagger > 0) return;
    const gain = (n, t) => { s.ego = clamp(s.ego + n, 0, 100); s.gate = s.gate && s.ego < 60; tell(s.ego === 100 ? "Full. Spend it, or it will spend you." : t); };
    const spend = (n, t) => { if (s.ego < n) return tell(`Not enough Ego. This costs ${n}.`); s.ego -= n; s.full = 0; tell(t); };
    if (what === "parry") { s.flash = 0.5; s.clarity = 1.2; s.tell = 0; gain(15, "Parry. Clarity opens for 1.2 seconds."); }
    if (what === "dodge") gain(6, "Dodge. A little Ego.");
    if (what === "crit") gain(4, "Critical hit.");
    if (what === "miss") gain(2, "Near miss. Even luck feeds it.");
    if (what === "heavy") spend(40, "Heavy attack. The meter drops.");
    if (what === "spell") spend(40, "Spell. The meter drops.");
    if (what === "boss") { s.tell = 1.4; tell("The boss winds up. The Eye squints: parry now."); }
    if (what === "hit") {
      s.hp -= 20; s.hurt = 0.35;
      if (s.hp <= 0) { s.hp = 100; s.ego = 0; s.full = 0; tell("The Self falls, and begins again."); } else tell(s.hp <= 35 ? "Badly hurt. The iris turns red." : "Hit. The hearts empty.");
    }
    if (what === "heal") {
      if (s.gate) return tell("Rebuild 60 Ego before healing again.");
      if (s.ego < 25) return tell("Healing needs at least 25 Ego.");
      s.hp = Math.min(100, s.hp + Math.round(60 * s.ego / 100)); s.ego = 0; s.full = 0; s.gate = true; tell("Heal. It costs everything in the meter.");
    }
    wake();
  }

  function draw(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016, t = now / 1000; last = now;
    ["stagger", "tell", "clarity", "flash", "hurt"].forEach((k) => (s[k] = Math.max(0, s[k] - dt)));
    if (s.ego === 100 && !s.stagger) {
      s.full += dt;
      if (s.full >= 7) { s.full = 0; s.stagger = 1.5; s.ego = 0; tell("Overflow. Staggered by your own strength."); }
      else if (s.full >= 3) tell(`Overflow in ${Math.ceil(7 - s.full)}. Let go.`);
    } else if (s.ego < 100) s.full = 0;
    const warn = s.full >= 3, k = (r) => 1 - Math.exp(-dt * r), pulse = still ? 0.5 : (Math.sin(t * 6) + 1) / 2;
    s.shown += (s.ego - s.shown) * k(9); if (Math.abs(s.ego - s.shown) < 0.05) s.shown = s.ego;
    if (s.tell) { s.tx = 0.9; s.ty = 0; } else if (still) { s.tx = s.ty = 0; } else if (!s.mouse) { s.tx = Math.sin(t * 0.8) * 0.55; s.ty = Math.sin(t * 1.6) * 0.18; }
    s.x += (s.tx - s.x) * k(s.tell ? 14 : 6); s.y += (s.ty - s.y) * k(s.tell ? 14 : 6);
    s.size += ((s.tell ? 0.5 : s.hp < 25 ? 1.35 : 1) - s.size) * k(10);
    const r = s.shown / 100, f = r < 0.6 ? mix(C.low, C.mid, r / 0.6) : r < 0.995 ? mix(C.mid, C.high, (r - 0.6) / 0.4) : warn ? mix(C.overA, C.overB, pulse) : mix(C.fullA, C.fullB, pulse);
    const top = 152 - r * 304 + (r < 0.04 ? 14 : 0); fill.setAttribute("fill", css(f)); fill.setAttribute("transform", `translate(0 ${top.toFixed(1)})`);
    wave.setAttribute("transform", `translate(${still ? 0 : (-((t * 26) % 80)).toFixed(1)} 0)`);
    let ic = s.hp > 35 ? C.irisOk : mix(C.irisBad, C.irisOk, s.hp / 35 * 0.5); if (s.clarity) ic = mix(ic, C.gold, 0.6);
    iris.setAttribute("fill", css(ic)); veins.setAttribute("opacity", s.hp <= 40 ? (1 - s.hp / 60).toFixed(2) : 0);
    pupil.setAttribute("transform", `translate(${(s.x * 42).toFixed(1)} ${(s.y * 42).toFixed(1)}) scale(${s.size.toFixed(3)})`);
    pupil.setAttribute("fill", css(warn ? mix(C.ink, C.overB, pulse) : C.ink));
    ring.setAttribute("stroke", s.stagger ? css(C.irisBad) : s.clarity ? css(C.gold) : s.tell ? css(C.irisBad) : "currentColor"); ring.setAttribute("stroke-width", s.clarity || s.tell || s.stagger ? 9 : 4);
    flash.setAttribute("r", 168 + (1 - s.flash / 0.5) * 44); flash.setAttribute("opacity", (s.flash / 0.5).toFixed(2));
    const shake = still ? 0 : s.stagger ? 9 * s.stagger / 1.5 : s.hurt ? 6 : 0;
    eye.setAttribute("transform", `translate(${((Math.random() - 0.5) * 2 * shake).toFixed(1)} ${((Math.random() - 0.5) * 2 * shake).toFixed(1)}) scale(1 ${s.stagger > 0.2 ? 0.55 : 1})`);
    const hearts = Math.ceil(s.hp / 100 * 7); pips.forEach((p, i) => p.classList.toggle("off", i >= hearts));
    num.textContent = Math.round(s.shown); bar.style.transform = `scaleX(${r.toFixed(3)})`; bar.style.backgroundColor = css(f);
    root.classList.toggle("is-warn", warn); root.classList.toggle("is-out", s.stagger > 0);
    heal.classList.toggle("is-off", s.gate || s.ego < 25);
    const busy = s.stagger || s.tell || s.clarity || s.flash || s.hurt || s.ego === 100 || s.shown !== s.ego; quiet = busy ? 0 : quiet + dt;
    raf = seen && (busy || (!still) || quiet < 1) ? requestAnimationFrame(draw) : 0; if (!raf) last = 0;
  }
  const wake = () => { quiet = 0; if (!raf && seen) raf = requestAnimationFrame(draw); };

  root.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b) act(b.dataset.do); });
  const stage = $(".ee-stage");
  stage.addEventListener("pointermove", (e) => { const b = stage.getBoundingClientRect(); s.mouse = true; const x = (e.clientX - b.left - b.width / 2) / (b.width / 2), y = (e.clientY - b.top - b.height / 2) / (b.height / 2), l = Math.max(1, Math.hypot(x, y)); s.tx = x / l; s.ty = y / l; wake(); }, { passive: true });
  stage.addEventListener("pointerleave", () => { s.mouse = false; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(root);
  root.classList.add("is-ready");
})();
