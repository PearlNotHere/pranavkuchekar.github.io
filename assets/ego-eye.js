/* The Eye from EGO as a working HUD. Colours, costs, moods and timings follow the game's own EyeHUD and EgoMeter scripts. */
(function () {
  const root = document.querySelector("[data-ego-eye]");
  if (!root) return;
  const $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, lite = document.documentElement.classList.contains("lite");
  const E = {};
  ["eye", "scl", "fill", "wave", "veins", "ball", "iris", "pupil", "cast", "flash", "ring", "wav", "drip", "count", "hurt", "num", "mood", "line", "say", "auto"].forEach((k) => (E[k] = $(".ee-" + k)));
  const lu = $(".lu"), ll = $(".ll"), dot = $(".ee-pupil circle"), pips = $$(".ee-pip"), cracks = $$(".ee-crk > g"), bar = $(".bh"), phase = $(".bp"), spark = $(".sc-spark"), stage = $(".ee-stage");
  const pops = [$(".p1"), $(".p2")], chips = $$("[data-show]");
  const body = { s: $(".sf"), b: $(".bf") }, poses = { s: {}, b: {} };
  for (const k in body) body[k].querySelectorAll("[data-pose]").forEach((g) => (poses[k][g.dataset.pose] = g));
  const C = { low: [77, 115, 179], mid: [102, 179, 242], high: [255, 230, 77], fullA: [255, 217, 77], fullB: [255, 153, 38], overA: [255, 179, 51], overB: [255, 38, 26], ok: [235, 224, 204], bad: [217, 46, 46], gold: [255, 217, 89], ink: [12, 10, 10], bone: [240, 235, 219], anger: [255, 217, 199], calm: [224, 242, 255] };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = (c) => `rgb(${c.join(" ")})`, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const s = { ego: 30, shown: 30, hp: 100, boss: 100, full: 0, idle: 0, t: 0, x: 0, y: 0, size: 1, lid: 0, tilt: 0, wind: 0, gate: false, dead: false, play: false, combo: 0, nextBlink: 2.5, swing: 3 };
  const T = { stagger: 0, clarity: 0, flash: 0, hurt: 0, active: 0, lock: 0, glad: 0, blink: 0, shut: 0, shake: 0, dodge: 0, cast: 0 };
  let raf = 0, last = 0, seen = false, odd = false, auto = !still, step = 0, quiet = 0, jobs = [];
  const later = (sec, fn) => jobs.push({ at: s.t + sec, fn });
  const say = (t) => { if (E.say.textContent !== t) E.say.textContent = t; };
  const kick = (el) => { el.classList.remove("go"); el.getBoundingClientRect(); el.classList.add("go"); };
  const pop = (i, t, good) => { pops[i].textContent = t; pops[i].classList.toggle("bad", !good); kick(pops[i]); };
  const turn = { s: 0, b: 0 };
  function pose(who, name, sec, move) {
    const id = ++turn[who];
    for (const k in poses[who]) poses[who][k].toggleAttribute("hidden", k !== name);
    body[who].style.transform = move ? `translateX(${move}px)` : "";
    if (sec) later(sec, () => { if (turn[who] === id) pose(who, "idle"); });
  }
  function phaseTwo(on) { root.classList.toggle("is-two", on); phase.textContent = on ? "The Failure" : "The Lesson"; }
  function gain(n) { s.ego = clamp(s.ego + n, 0, 100); if (s.ego >= 60) s.gate = false; s.idle = 0; pop(1, "+" + n, true); }
  function spend(n) {
    if (s.ego < n) { pop(1, "Need " + n, false); say(`Not enough Ego. This costs ${n}.`); return false; }
    s.ego -= n; s.full = 0; s.idle = 0; pop(1, "−" + n, true); return true;
  }
  function hurtBoss(n) {
    if (s.dead) return;
    const was = s.boss; s.boss = Math.max(0, s.boss - n); s.wind = 0;
    if (s.boss <= 0) {
      s.dead = true; pose("b", "down"); T.glad = 4; E.line.textContent = "“You learned what I could not.”"; say("The Before falls. The Eye grows calm.");
      later(4.5, () => { s.boss = 100; s.dead = false; E.line.textContent = ""; pose("b", "idle"); phaseTwo(false); });
    } else {
      pose("b", "hit", 0.45, 30);
      if (was > 50 && s.boss <= 50) { phaseTwo(true); say("Half health. His own Ego overflows."); }
    }
  }
  function damage() {
    s.hp -= 20; T.hurt = 0.7; T.shut = 0.2; T.shake = 12; T.clarity = 0; s.idle = 0;
    pop(0, "−20", false); kick(E.drip);
    if (s.hp <= 0) {
      s.hp = 0; pose("s", "down", 1.8); T.shut = 1.8; say("The Self falls, and begins again.");
      later(1.8, () => { s.hp = 100; s.ego = 0; s.full = 0; s.boss = 100; phaseTwo(false); });
    } else { pose("s", "hit", 0.55, -46); say(s.hp <= 20 ? "Nearly gone. The pupil widens with fear." : s.hp <= 40 ? "The veins spread and the glass cracks." : "Hit. A heart breaks and the glass cracks."); }
  }
  function wind(sec) { if (s.dead || s.wind || T.stagger) return; s.wind = sec; pose("b", "wind"); say("He winds up. The Eye squints: parry now."); }
  function strike() {
    s.wind = 0; pose("b", "strike", 0.5, -190);
    if (T.dodge > 0) { if (T.dodge < 0.5) { pop(0, "Near miss", true); gain(2); say("Near miss. Even luck feeds it."); } return; }
    later(0.12, damage);
  }
  const ready = () => !T.stagger && s.hp > 0;
  const acts = {
    attack() {
      if (!ready()) return; pose("s", "attack", 0.32, 150); if (s.dead) return;
      const crit = ++s.combo % 3 === 0, two = s.boss <= 50; hurtBoss(crit ? 10 : 5);
      if (crit) { gain(4); pop(0, "Critical", true); }
      if (!s.dead && two === s.boss <= 50) say(crit ? "Critical hit. A little Ego." : "Light attacks are free. Every third one is critical here.");
    },
    parry() {
      if (!ready() || T.lock) return;
      T.active = 0.18; pose("s", "parry", 0.5);
      if (s.wind) { s.wind = 0; T.flash = 0.5; T.clarity = 1.2; kick(spark); kick(E.wav); pose("b", "hit", 0.6, 60); gain(15); say(s.ego >= 100 ? "Full. Spend it, or it will spend you." : "Parry. Clarity opens for 1.2 seconds."); }
      else { later(0.18, () => (T.lock = 0.5)); say("Too early. A missed parry locks you for half a second."); }
    },
    dodge() { if (!ready()) return; T.dodge = 0.75; pose("s", "dodge", 0.5, -90); if (s.wind > 0) { gain(6); say("Dodge. A little Ego."); } else say("Nothing to dodge yet. Wait for his wind up."); },
    heavy() { if (ready() && spend(40)) { pose("s", "heavy", 0.6, 190); T.shake = 5; say("Heavy attack. The meter drops."); hurtBoss(18); } },
    spell() { if (ready() && spend(40)) { pose("s", "spell", 0.7); T.cast = 0.7; kick(E.wav); say("Spell. The Eye itself opens."); hurtBoss(18); } },
    heal() {
      if (!ready()) return;
      if (s.gate) { say("Rebuild 60 Ego before healing again."); return pop(1, "Not yet", false); }
      if (s.ego < 25) { say("Healing needs at least 25 Ego."); return pop(1, "Need 25", false); }
      const n = Math.round(60 * s.ego / 100); s.ego = 0; s.full = 0; s.gate = true; s.idle = 0; T.shut = 0.6; pose("s", "kneel", 1); pop(0, "+" + n, true);
      later(0.4, () => (s.hp = Math.min(100, s.hp + n))); say("Heal. It costs everything in the meter.");
    },
  };
  function calm() {
    for (const k in T) T[k] = 0;
    jobs = []; s.wind = 0; s.full = 0; s.idle = 0; s.gate = false; if (s.dead) s.boss = 100; s.dead = false; if (s.hp <= 0) s.hp = 100;
    if (s.boss <= 50) s.boss = 100; phaseTwo(false); E.line.textContent = ""; pose("s", "idle"); pose("b", "idle");
  }
  const shows = {
    threat: [4, () => { s.hp = 100; wind(2); later(1.6, acts.dodge); }],
    clarity: [3.6, () => { s.hp = 100; wind(1.4); later(0.9, acts.parry); later(1.6, () => { s.combo = 2; acts.attack(); }); }],
    damage: [6.4, () => { s.hp = 100; s.ego = Math.max(s.ego, 45); [0.3, 1.6, 2.9, 4.2].forEach((t) => later(t, () => { pose("b", "strike", 0.45, -190); later(0.12, damage); })); }],
    heal: [3.6, () => { if (s.hp > 60) s.hp = 30; s.ego = 100; say("Hurt, with a full meter. Time to let go."); later(1.2, acts.heal); }],
    overflow: [7.6, () => { s.hp = 100; s.ego = 100; s.full = 1.4; say("Full. Spend it, or it will spend you."); }],
    angry: [4.8, () => { s.hp = 100; s.ego = 30; s.idle = 11; later(4.4, () => (s.idle = 0)); say("Idle too long. The Eye narrows and turns restless."); }],
  };
  const order = Object.keys(shows);
  const light = (k) => chips.forEach((c) => c.classList.toggle("on", c.dataset.show === k));
  function show(k) { calm(); light(k); shows[k][1](); later(shows[k][0], () => { light(); s.ego = Math.min(s.ego, 60); if (auto) next(); }); }
  const next = () => show(order[step++ % order.length]);
  function setAuto(on) { auto = on; E.auto.textContent = on ? "Pause demo" : "Play demo"; E.auto.setAttribute("aria-pressed", on); E.say.setAttribute("aria-live", on ? "off" : "polite"); }

  function draw(now) {
    raf = requestAnimationFrame(draw);
    if (lite && (odd = !odd)) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; s.t += dt;
    for (const k in T) T[k] = Math.max(0, T[k] - dt * (k === "shake" ? 25 : 1));
    const due = jobs.filter((j) => j.at <= s.t); if (due.length) { jobs = jobs.filter((j) => j.at > s.t); due.forEach((j) => j.fn()); }
    s.idle += dt; quiet += dt;
    if (s.wind > 0) { s.wind -= dt; if (s.wind <= 0) strike(); }
    /* once the visitor joins in, the boss fights back; he waits when they stop */
    if (s.play && quiet < 7 && !s.dead && !T.stagger && s.hp > 0 && !s.wind) { s.swing -= dt; if (s.swing <= 0) { const two = s.boss <= 50; s.swing = two ? 1.9 : 2.8; wind(two ? 0.95 : 1.25); } }
    if (s.ego >= 100 && !T.stagger) {
      s.full += dt;
      if (s.full >= 7) { s.full = 0; s.ego = 0; s.wind = 0; T.stagger = 1.2; T.shake = 22; pose("s", "down", 1.2); pop(0, "Staggered", false); say("Overflow. Staggered by your own strength."); }
      else if (s.full >= 3) say(`Overflow in ${Math.ceil(7 - s.full)}. Let go.`);
    } else if (s.ego < 100) s.full = 0;
    const warn = s.full >= 3, afraid = s.hp < 25, angry = s.idle > 8 && !s.wind && !s.full, k = (r) => 1 - Math.exp(-dt * r), pulse = still ? 0.5 : (Math.sin(s.t * 6) + 1) / 2;
    s.shown += (s.ego - s.shown) * k(9); if (Math.abs(s.ego - s.shown) < 0.1) s.shown = s.ego;
    /* where the pupil looks */
    let tx = 0.75, ty = -0.45, sp = 6;
    if (s.wind) { tx = 0.85; ty = -0.6; sp = 14; } else if (T.hurt) { tx = -0.5; ty = 0.5; sp = 16; } else if (angry) { tx = Math.sin(s.t * 5) * 1.05; ty = Math.sin(s.t * 7) * 0.25; sp = 10; } else if (T.glad) { tx = Math.sin(s.t * 0.8) * 0.7; ty = Math.sin(s.t * 1.6) * 0.25; }
    if (afraid && !still) { tx += Math.sin(s.t * 31) * 0.07; ty += Math.cos(s.t * 37) * 0.07; }
    s.x += (tx - s.x) * k(sp); s.y += (ty - s.y) * k(sp);
    const size = s.wind ? 0.5 : T.glad ? 1.2 : angry ? 0.7 : afraid ? 1.35 : 1; s.size += (size - s.size) * k(10);
    /* eyelids: blink, squint, flinch, anger */
    s.nextBlink -= dt; if (s.nextBlink <= 0) { T.blink = 0.13; s.nextBlink = afraid ? 1.1 : 2.4 + Math.random() * 2.6; }
    const lid = T.stagger || T.shut || (T.blink && !still) ? 1 : s.wind ? 0.42 : angry ? 0.4 : T.glad ? 0.3 : warn ? 0.2 * pulse : s.hp <= 40 ? 0.22 : 0.08;
    s.lid += (lid - s.lid) * k(T.shut || T.blink || T.stagger ? 34 : 16); s.tilt += ((angry ? 13 : s.wind ? 6 : 0) - s.tilt) * k(12);
    const L = s.lid, a = lerp(-40, 10, L).toFixed(1), b = lerp(-232, 44, L).toFixed(1), c = lerp(60, 10, L).toFixed(1), d = lerp(226, 44, L).toFixed(1);
    lu.setAttribute("d", `M-190 -220H190V${a}Q0 ${b} -190 ${a}Z`); ll.setAttribute("d", `M-190 220H190V${c}Q0 ${d} -190 ${c}Z`);
    lu.setAttribute("transform", `rotate(${s.tilt.toFixed(1)})`); ll.setAttribute("transform", `rotate(${(-s.tilt * 0.5).toFixed(1)})`);
    /* colours */
    const r = s.shown / 100, f = r < 0.6 ? mix(C.low, C.mid, r / 0.6) : r < 0.995 ? mix(C.mid, C.high, (r - 0.6) / 0.4) : warn ? mix(C.overA, C.overB, pulse) : mix(C.fullA, C.fullB, pulse);
    E.fill.setAttribute("fill", css(f)); E.fill.setAttribute("transform", `translate(0 ${(134 - r * 268 + (r < 0.04 ? 14 : 0)).toFixed(1)})`);
    E.wave.setAttribute("transform", `translate(${still ? 0 : (-((s.t * 26) % 80)).toFixed(1)} 0)`);
    E.scl.setAttribute("fill", css(T.glad ? mix(C.bone, C.calm, 0.8) : angry ? mix(C.bone, C.anger, 0.8) : C.bone));
    let ic = s.hp > 35 ? C.ok : mix(C.bad, C.ok, s.hp / 35 * 0.6); if (T.clarity) ic = mix(ic, C.gold, 0.6);
    E.iris.setAttribute("fill", css(ic)); E.veins.setAttribute("opacity", s.hp <= 60 ? (1 - s.hp / 75).toFixed(2) : 0);
    E.ball.setAttribute("transform", `translate(${(s.x * 20).toFixed(1)} ${(s.y * 18).toFixed(1)}) scale(${afraid ? 0.88 : 1})`);
    E.pupil.setAttribute("transform", `translate(${(s.x * 22).toFixed(1)} ${(s.y * 22).toFixed(1)}) scale(${s.size.toFixed(3)})`); dot.setAttribute("fill", css(warn ? mix(C.ink, C.overB, pulse) : C.ink));
    E.cast.setAttribute("r", (40 + (1 - T.cast / 0.7) * 130).toFixed(1)); E.cast.setAttribute("opacity", (T.cast / 0.7).toFixed(2));
    E.flash.setAttribute("opacity", T.hurt ? (T.hurt / 0.7 * 0.75).toFixed(2) : 0);
    const ring = T.flash || T.active ? "#ffff66" : T.lock || T.stagger ? "#b33333" : T.clarity ? "#ffd959" : s.wind ? "#e04a3a" : "#eadfc9";
    E.ring.setAttribute("stroke", ring); E.ring.setAttribute("stroke-width", ring === "#eadfc9" ? 3 : 9);
    E.count.setAttribute("stroke-dasharray", `${s.full ? (100 - s.full / 7 * 100).toFixed(1) : 0} 100`);
    E.hurt.setAttribute("opacity", still ? 0 : clamp(T.hurt * 0.9 + (afraid ? 0.35 + pulse * 0.2 : 0) + (warn ? pulse * 0.35 : 0), 0, 0.9).toFixed(2));
    const sh = still ? 0 : T.shake; E.eye.setAttribute("transform", `translate(${((Math.random() - 0.5) * 2 * sh).toFixed(1)} ${((Math.random() - 0.5) * 2 * sh).toFixed(1)})`);
    const hearts = Math.ceil(s.hp / 100 * 7); pips.forEach((p, i) => p.classList.toggle("off", i >= hearts)); cracks.forEach((g, i) => g.classList.toggle("on", s.hp <= 80 - i * 20));
    E.num.textContent = Math.round(s.shown); bar.style.transform = `scaleX(${s.boss / 100})`;
    const mood = T.stagger ? "Stagger" : T.lock ? "Locked" : T.flash ? "Parry" : T.clarity ? "Clarity" : T.hurt ? "Hurt" : warn ? "Overflow" : s.wind ? "Threat" : T.glad ? "At ease" : afraid ? "Afraid" : angry ? "Angry" : s.ego >= 100 ? "Full" : "Calm";
    if (E.mood.textContent !== mood) E.mood.textContent = mood;
  }
  const run = () => { if (seen && !raf) { last = 0; raf = requestAnimationFrame(draw); } }, halt = () => { cancelAnimationFrame(raf); raf = 0; };
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    /* keep the Eye in sight while the buttons are used */
    const box = stage.getBoundingClientRect(); if (box.top < 60 || box.bottom > innerHeight) root.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    quiet = 0;
    if (b === E.auto) { setAuto(!auto); calm(); light(); s.play = false; if (auto) next(); else say("Press any button. The Eye answers."); return; }
    if (b.dataset.show) { setAuto(false); s.play = false; return show(b.dataset.show); }
    if (!s.play) { setAuto(false); calm(); light(); s.play = true; s.swing = 1.6; if (s.hp < 60) s.hp = 100; }
    acts[b.dataset.do]();
  });
  let begun = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { run(); if (auto && !begun) { begun = true; later(0.8, () => auto && next()); } } else halt(); }, { threshold: 0.25 }).observe(stage);
  setAuto(auto);
})();
