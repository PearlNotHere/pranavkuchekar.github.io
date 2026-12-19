/* Live prototypes on the UI/UX project pages. One small engine: a device frame, screens, navigation, a step map. */
(function () {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function make(root) {
    const vp = root.querySelector(".pv-vp"), scr = root.querySelector(".pv-scr"), stage = root.querySelector(".pv-stage");
    const screens = [...root.querySelectorAll(".pv-s")], byId = {}, say = root.querySelector(".pv-say"), map = root.querySelector(".pv-map");
    screens.forEach((s) => (byId[s.dataset.s] = s));
    const hooks = {}, api = { root, state: {}, cur: null, stack: [] };
    let nudgeT = 0, toastT = 0;
    const emit = (n, d) => (hooks[n] || []).forEach((f) => f(d));
    api.on = (n, f) => ((hooks[n] = hooks[n] || []).push(f), api);
    api.$ = (q) => api.cur.querySelector(q);
    api.say = (t) => { if (say && t && say.textContent !== t) say.textContent = t; };
    api.toast = (t) => {
      let el = scr.querySelector(".pv-toast"); if (!el) { el = document.createElement("div"); el.className = "pv-toast"; el.setAttribute("role", "status"); scr.appendChild(el); }
      el.textContent = t; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 1800);
    };
    function nudge() {
      clearTimeout(nudgeT); root.querySelectorAll(".pv-nudge").forEach((e) => e.classList.remove("pv-nudge"));
      nudgeT = setTimeout(() => { const n = api.cur && [...api.cur.querySelectorAll("[data-next]")].find((e) => !e.closest("[hidden]")); if (n) n.classList.add("pv-nudge"); }, 2600);
    }
    api.go = (id, back) => {
      const next = byId[id]; if (!next || next === api.cur) return;
      const prev = api.cur; if (prev && !back) api.stack.push(prev.dataset.s);
      screens.forEach((s) => s.classList.remove("is-in", "is-out", "from-l", "from-r"));
      if (prev) { prev.classList.add("is-out", back ? "from-r" : "from-l"); prev.setAttribute("aria-hidden", "true"); prev.inert = true; }
      next.classList.add("is-in", back ? "from-l" : "from-r"); next.removeAttribute("aria-hidden"); next.inert = false; next.scrollTop = 0;
      api.cur = next; api.say(next.dataset.say);
      const step = next.dataset.step || id;
      map && map.querySelectorAll("button").forEach((b) => { const on = b.dataset.jump === step; b.classList.toggle("on", on); b.setAttribute("aria-current", on ? "step" : "false"); });
      api.note && api.note(); emit("enter:" + id, next); emit("enter", next); nudge();
    };
    api.back = () => { const id = api.stack.pop(); if (id) api.go(id, true); };
    api.reset = () => { api.stack = []; emit("reset"); api.go(screens[0].dataset.s, true); api.stack = []; };
    scr.addEventListener("click", (e) => {
      const t = e.target.closest("[data-go],[data-back],[data-pick],[data-toggle],[data-act],[data-soon]"); if (!t || !scr.contains(t)) return;
      if (t.matches("a")) e.preventDefault();
      if (t.dataset.pick !== undefined) { const g = t.closest("[data-group]"); g.querySelectorAll("[data-pick]").forEach((b) => { b.classList.toggle("on", b === t); b.setAttribute("aria-pressed", b === t); }); emit("pick:" + g.dataset.group, t); }
      if (t.dataset.toggle !== undefined) { const on = !t.classList.contains("on"); t.classList.toggle("on", on); t.setAttribute("aria-pressed", on); emit("toggle", t); }
      if (t.dataset.act) emit("act:" + t.dataset.act, t);
      if (t.dataset.soon !== undefined) api.toast(t.dataset.soon || "Not part of this prototype");
      if (t.dataset.back !== undefined) api.back();
      if (t.dataset.go) api.go(t.dataset.go);
      nudge();
    });
    map && map.addEventListener("click", (e) => { const b = e.target.closest("[data-jump]"); if (b) { emit("jump", b.dataset.jump); api.go(b.dataset.jump); } });
    const r = root.querySelector(".pv-reset"); r && r.addEventListener("click", api.reset);
    /* fit the device into the space, so the whole screen and the controls stay in view */
    /* fit the device into the space: phones keep their width and grow or shrink in height, web pages reflow */
    const W0 = +scr.dataset.w, dev = root.querySelector(".pv-dev"), web = dev.dataset.kind === "web";
    function fit() {
      const padX = dev.offsetWidth - vp.offsetWidth, padY = dev.offsetHeight - vp.offsetHeight;
      const aw = (root.classList.contains("pv-wide") && !web ? stage.clientWidth * .42 : stage.clientWidth) - 24 - padX, ah = stage.clientHeight - 24 - padY;
      let w = W0, h, k;
      if (web) { k = Math.max(Math.min(1, aw / W0), +scr.dataset.min || 0.6); w = Math.min(W0, aw / k); h = ah / k; }
      else { k = Math.min(1, aw / W0); h = Math.min(Math.max(ah / k, W0 * 1.5), W0 * 2.17); k = Math.min(k, ah / h); }
      scr.style.width = w + "px"; scr.style.height = h + "px"; scr.style.transform = `scale(${k})`;
      vp.style.width = w * k + "px"; vp.style.height = h * k + "px"; root.style.setProperty("--pv-k", k); root.classList.toggle("pv-narrow", web && w < 760);
    }
    /* on wide screens the step title and note sit beside the device; on narrow ones the note sits under it */
    const note = document.createElement("div"), side = root.querySelector(".pv-side"); note.className = "pv-note"; note.innerHTML = "<b></b><h3></h3>"; stage.prepend(note);
    const mq = matchMedia("(min-width: 901px)"), place = () => { const w = mq.matches && !web; root.classList.toggle("pv-wide", w); if (w) note.append(say); else side.prepend(say); };
    api.note = () => { const b = map && map.querySelector("button.on"); if (!b) return; const i = [...map.querySelectorAll("button")].indexOf(b) + 1; note.querySelector("b").textContent = String(i).padStart(2, "0") + " / " + String(map.querySelectorAll("button").length).padStart(2, "0"); note.querySelector("h3").textContent = b.textContent; };
    mq.addEventListener("change", () => { place(); fit(); }); place();
    new ResizeObserver(fit).observe(stage); fit();
    screens.forEach((s) => { s.setAttribute("aria-hidden", "true"); s.inert = true; s.setAttribute("data-lenis-prevent", ""); });
    map && map.setAttribute("data-lenis-prevent", "");
    api.go(screens[0].dataset.s); api.stack = [];
    if (still) root.classList.add("pv-still");
    return api;
  }

  /* ---------- per-project behaviour ---------- */
  const L = {};
  L.iith = (a) => {
    const R = a.root, q = (s) => R.querySelector(s), qa = (s) => [...R.querySelectorAll(s)];
    let size = "M", joined = new Set(), filter = "all", tab = "all";
    const news = () => qa(".ii-post").forEach((p) => (p.hidden = !p.dataset.tags.split(" ").includes(filter)));
    const rides = () => { qa(".ii-ride").forEach((r) => (r.hidden = tab === "mine" && !joined.has(r.dataset.r))); q(".ii-empty").style.display = tab === "mine" && !joined.size ? "block" : "none"; };
    a.on("pick:news", (b) => { filter = b.dataset.pick; news(); });
    a.on("pick:rides", (b) => { tab = b.dataset.pick; rides(); a.say(tab === "mine" ? (joined.size ? "Rides you joined stay here, with the other travellers." : "Join a ride from All Rides and it shows up here.") : "Rides are listed by date and route with free seats. Open a ride and join it."); });
    a.on("act:ride", (b) => { const r = b.closest(".ii-ride"), on = !r.classList.contains("open"); r.classList.toggle("open", on); b.setAttribute("aria-expanded", on); });
    a.on("act:join", (b) => {
      const r = b.closest(".ii-ride"), id = r.dataset.r, n = r.querySelector(".ii-seats b"), names = r.querySelector(".ii-trav small");
      if (joined.has(id)) { joined.delete(id); n.textContent = +n.textContent + 1; b.textContent = "Join"; b.classList.remove("done"); names.textContent = names.textContent.replace(/, You$/, ""); a.toast("You left the ride"); }
      else { if (+n.textContent < 1) return a.toast("This ride is full"); joined.add(id); n.textContent = +n.textContent - 1; b.textContent = "Leave"; b.classList.add("done"); names.textContent += ", You"; a.toast("You joined the ride. See My Rides"); }
      rides();
    });
    a.on("pick:size", (b) => { size = b.dataset.pick; qa(".ii-sz").forEach((e) => (e.textContent = size)); });
    a.on("act:txn", (b) => { b.classList.add("filled"); b.firstChild.textContent = "T2503021343E05F2FAAD7"; });
    a.on("act:upi", (b) => { b.classList.add("filled"); b.firstChild.textContent = "yourname@upi"; });
    a.on("act:copy", () => a.toast("UPI ID copied"));
    a.on("act:buy", (b) => {
      const miss = qa(".ii-pay .ii-field[data-act]").filter((f) => !f.classList.contains("filled"));
      if (miss.length) { a.toast("Tap the fields to fill in the payment details"); miss[0].classList.add("pv-nudge"); return; }
      b.classList.add("wait"); b.textContent = "Placing order…"; setTimeout(() => { b.classList.remove("wait"); b.textContent = "Complete Purchase"; a.go("done"); }, 700);
    });
    a.on("enter:pay", () => { a.stack = a.stack.filter((s) => s !== "pay"); });
    a.on("reset", () => {
      filter = "all"; tab = "all"; size = "M"; joined.clear();
      qa("[data-group]").forEach((g) => { const d = g.dataset.group === "size" ? g.querySelector('[data-pick="M"]') : g.querySelector("[data-pick]"); g.querySelectorAll("[data-pick]").forEach((b) => { b.classList.toggle("on", b === d); b.setAttribute("aria-pressed", b === d); }); });
      qa(".ii-sz").forEach((e) => (e.textContent = "M"));
      qa(".ii-ride").forEach((r, i) => { r.classList.toggle("open", !i); r.querySelector(".ii-seats b").textContent = [2, 3, 1][i]; const j = r.querySelector(".ii-join"); j.textContent = "Join"; j.classList.remove("done"); const s = r.querySelector(".ii-trav small"); s.textContent = s.textContent.replace(/, You$/, ""); });
      qa(".ii-pay .ii-field[data-act]").forEach((f, i) => { f.classList.remove("filled"); f.firstChild.textContent = ["Transaction ID", "Your UPI ID"][i]; });
      qa(".ii-meal").forEach((m) => { m.classList.remove("on"); m.setAttribute("aria-pressed", "false"); });
      news(); rides();
    });
  };

  L.radium = (a) => {
    const R = a.root, q = (s) => R.querySelector(s), qa = (s) => [...R.querySelectorAll(s)];
    const hero = q(".ra-hero"), MAT = { reflective: ["Reflective", 100, "Reflective · catches headlights"], radium: ["Radium", 0, "Radium · glows at night"], matte: ["Matte", -50, "Matte · no glare"] };
    let mat = "radium", size = 899, sizeName = "Med", upi = "";
    const price = () => qa(".ra-price").forEach((e) => (e.textContent = "₹" + (size + MAT[mat][1]).toLocaleString("en-IN")));
    const art = (src) => qa(".ra-hero img, .ra-line img").forEach((i) => { if (i.getAttribute("src") !== src) i.src = src; });
    R.addEventListener("click", (e) => { const d = e.target.closest("[data-d]"); if (d) art("work/radium-app/p/" + d.dataset.d + ".webp"); });
    a.on("pick:mat", (b) => { mat = b.dataset.pick; hero.dataset.mat = mat; q(".ra-badge").textContent = MAT[mat][2]; qa(".ra-mat").forEach((e) => (e.textContent = MAT[mat][0])); price();
      a.say({ radium: "Radium glows after dark, so the preview dims the car and lights the decal.", reflective: "Reflective catches light. The sheen sweeps across like headlights.", matte: "Matte flattens the colour and kills the glare." }[mat]); });
    a.on("pick:size", (b) => { size = +b.dataset.pick; sizeName = b.textContent; qa(".ra-sz").forEach((e) => (e.textContent = sizeName)); price(); });
    a.on("act:upload", (b) => { const on = !b.classList.contains("on"); b.classList.toggle("on", on); b.querySelector("span").textContent = on ? "my-design.png added ✓" : "Add your design here"; });
    a.on("pick:upi", (b) => { upi = b.dataset.pick; });
    a.on("act:pay", (b) => { if (!upi) { a.toast("Choose a UPI app first"); q(".ra-upi button").classList.add("pv-nudge"); return; } b.classList.add("wait"); b.firstChild.textContent = "Opening " + upi + "… "; setTimeout(() => { b.classList.remove("wait"); b.firstChild.textContent = "Proceed "; a.go("done"); }, 800); });
    a.on("act:home", () => a.reset());
    a.on("reset", () => { mat = "radium"; size = 899; sizeName = "Med"; upi = ""; hero.dataset.mat = mat; q(".ra-badge").textContent = MAT.radium[2]; art("work/radium-app/p/flames.webp");
      qa("[data-group]").forEach((g) => { const d = g.querySelector({ mat: '[data-pick="radium"]', size: '[data-pick="899"]', cats: "[data-pick]" }[g.dataset.group] || "x"); g.querySelectorAll("[data-pick]").forEach((b) => { b.classList.toggle("on", b === d); b.setAttribute("aria-pressed", b === d); }); });
      qa(".ra-mat").forEach((e) => (e.textContent = "Radium")); qa(".ra-sz").forEach((e) => (e.textContent = "Med")); price(); const u = q(".ra-up"); u.classList.remove("on"); u.querySelector("span").textContent = "Add your design here"; });
  };

  L.uc = (a) => {
    const R = a.root, q = (s) => R.querySelector(s), qa = (s) => [...R.querySelectorAll(s)];
    const set = (c, v) => qa(c).forEach((e) => (e.textContent = v));
    const st = { gender: "any", exp: 3, plan: "Daily", day: "Today", slot: "10:30 AM", who: "Priya Sharma" };
    const CG = [{ g: "female", y: 5, l: ["Hindi", "Telugu"] }, { g: "male", y: 5, l: ["Hindi", "Telugu"] }, { g: "female", y: 3, l: ["Telugu", "English"] }];
    const langs = () => qa(".uc-chips .on").map((b) => b.textContent);
    function match() {
      const L2 = langs(); let n = 0;
      qa(".uc-cg").forEach((c, i) => { const m = CG[i], ok = (st.gender === "any" || m.g === st.gender) && m.y >= st.exp && (!L2.length || m.l.some((x) => L2.includes(x))); c.hidden = !ok; n += ok; });
      q(".uc-why").textContent = n ? `${n} caregiver${n > 1 ? "s" : ""} match your care requirements, availability and preferences.` : "No exact match. Try fewer preferences.";
      return n;
    }
    const PRICE = { hour: ["Hourly", "Hourly visits · up to 8 hrs", "from ₹2,599"], day: ["Daily", "Daily care · 8 hrs", "₹2,599"], month: ["Monthly", "Monthly plan · 8 hrs a day", "₹2,599 a day"] };
    a.on("pick:gender", (b) => (st.gender = b.dataset.pick)); a.on("pick:exp", (b) => (st.exp = +b.dataset.pick));
    a.on("pick:plan", (b) => { const p = PRICE[b.dataset.pick]; st.plan = p[0]; set(".uc-plan", p[0]); q(".uc-bill span").textContent = p[1]; set(".uc-price", p[2]); });
    a.on("pick:day", (b) => { st.day = b.dataset.pick; set(".uc-day", st.day); set(".uc-when2", st.day === "Today" ? "today" : st.day === "Tomorrow" ? "tomorrow" : "on " + st.day); });
    a.on("pick:slot", (b) => { st.slot = b.dataset.pick; set(".uc-slot", st.slot); });
    a.on("act:find", (b) => { b.classList.add("wait"); b.textContent = "Matching…"; setTimeout(() => { b.classList.remove("wait"); b.textContent = "Find caregivers"; match(); a.go("match"); }, 650); });
    a.on("enter:match", () => match());
    a.on("act:pick", (b) => { st.who = b.dataset.name; set(".uc-cgname", st.who); q(".uc-who-av").innerHTML = b.closest(".uc-cg").querySelector("svg").outerHTML.replace(/\bc(\d+)\b/g, "w$1"); a.go("when"); });
    a.on("act:book", (b) => { b.classList.add("wait"); b.textContent = "Confirming…"; setTimeout(() => { b.classList.remove("wait"); b.textContent = "Confirm booking"; a.go("done"); a.stack = []; }, 700); });
    a.on("enter:when", () => { if (!q(".uc-who-av").innerHTML) q(".uc-who-av").innerHTML = q(".uc-cg svg").outerHTML.replace(/\bc(\d+)\b/g, "w$1"); });
    const defaults = { gender: "any", exp: "3", plan: "day", day: "Today", slot: "10:30 AM", mob: "walks" }, onSet = ["Hindi", "Telugu", "Medicine reminders", "Meals", "Company"];
    a.on("reset", () => {
      Object.assign(st, { gender: "any", exp: 3, plan: "Daily", day: "Today", slot: "10:30 AM", who: "Priya Sharma" });
      qa("[data-group]").forEach((g) => { const d = g.querySelector(`[data-pick="${defaults[g.dataset.group]}"]`); g.querySelectorAll("[data-pick]").forEach((x) => { x.classList.toggle("on", x === d); x.setAttribute("aria-pressed", x === d); }); });
      qa("[data-toggle]").forEach((x) => { const on = onSet.some((s) => x.textContent.includes(s)); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
      set(".uc-plan", "Daily"); q(".uc-bill span").textContent = PRICE.day[1]; set(".uc-price", PRICE.day[2]); set(".uc-day", "Today"); set(".uc-when2", "today"); set(".uc-slot", "10:30 AM"); set(".uc-cgname", "Priya Sharma"); q(".uc-who-av").innerHTML = ""; match();
    });
  };

  /* ---------- OPD: explorable journey map ---------- */
  function journey(root) {
    const D = JSON.parse(root.querySelector(".oj-data").textContent), q = (s) => root.querySelector(s), qa = (s) => [...root.querySelectorAll(s)];
    const line = q(".oj-done"), me = q(".oj-me"), card = q(".oj-card"), play = q(".oj-play"), nodes = qa(".oj-n"), L0 = line.getTotalLength();
    const at = nodes.map((n) => ({ x: +n.dataset.x, y: +n.dataset.y }));
    const len = at.map((p) => { let lo = 0, hi = L0; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; line.getPointAtLength(m).x < p.x ? (lo = m) : (hi = m); } return hi; });
    line.style.strokeDasharray = L0; let cur = -1, timer = 0;
    function show(i) {
      i = Math.max(0, Math.min(D.length - 1, i)); const d = D[i], p = at[i];
      line.style.strokeDashoffset = L0 - len[i]; me.style.left = p.x / 10 + "%"; me.style.top = (p.y + 30) / 2 + "%";
      nodes.forEach((n, k) => { n.classList.toggle("on", k === i); n.classList.toggle("past", k <= i); });
      root.style.setProperty("--oj-c", d.c);
      q(".oj-k").textContent = String(i + 1).padStart(2, "0") + " / " + D.length; q(".oj-name").textContent = d.n; const m = q(".oj-mood"); m.textContent = "Satisfaction: " + d.m.toLowerCase(); m.dataset.m = d.m;
      q(".oj-does").textContent = d.d; q(".oj-q").textContent = "“" + d.t + "”"; q(".oj-feels").innerHTML = d.f.map((f) => "<span>" + f + "</span>").join("");
      q(".oj-p b").textContent = d.p[0]; q(".oj-p span").textContent = d.p[1]; q(".oj-o b").textContent = d.o[0]; q(".oj-o span").textContent = d.o[1];
      if (cur !== i) { card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap"); }
      qa(".pv-map button").forEach((b, k) => { b.classList.toggle("on", k === i); b.setAttribute("aria-current", k === i ? "step" : "false"); });
      const b = qa(".pv-map button")[i]; if (b && b.parentElement.parentElement.scrollWidth > b.parentElement.parentElement.clientWidth) b.parentElement.parentElement.scrollTo({ left: b.parentElement.offsetLeft - 12, behavior: "smooth" });
      cur = i;
    }
    const stop = () => { clearInterval(timer); timer = 0; play.setAttribute("aria-pressed", "false"); play.querySelector("span").textContent = "Walk the visit"; };
    play.addEventListener("click", () => { if (timer) return stop(); if (cur >= D.length - 1) show(0); play.setAttribute("aria-pressed", "true"); play.querySelector("span").textContent = "Pause"; timer = setInterval(() => { if (cur >= D.length - 1) stop(); else show(cur + 1); }, 2600); });
    q(".pv-map").addEventListener("click", (e) => { const b = e.target.closest("[data-jump]"); if (b) { stop(); show(+b.dataset.jump); } });
    nodes.forEach((n, k) => n.addEventListener("click", () => { stop(); show(k); }));
    q(".pv-reset").addEventListener("click", () => { stop(); show(0); });
    root.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { stop(); show(cur + (e.key === "ArrowRight" ? 1 : -1)); } });
    new IntersectionObserver((es) => es.forEach((x) => { if (!x.isIntersecting) stop(); })).observe(root);
    if (still) root.classList.add("pv-still");
    show(0);
  }
  document.querySelectorAll("[data-journey]").forEach(journey);

  L.igh = (a) => {
    const R = a.root, q = (s) => R.querySelector(s), qa = (s) => [...R.querySelectorAll(s)], set = (c, v) => qa(c).forEach((e) => (e.textContent = v));
    const TAKEN = { a: ["r2", "r3", "r6"], b: ["r1", "r4"] }, DATES = { a: ["Fri 9 Jan – Sun 11 Jan", "Fri 9 Jan, from 12 PM"], b: ["Sat 24 Jan – Mon 26 Jan", "Sat 24 Jan, from 12 PM"] };
    let dates = "", room = null, status = "none";
    const mark = () => qa(".gh-room").forEach((r) => { const off = !!dates && TAKEN[dates].includes(r.dataset.room); r.classList.toggle("off", off); r.setAttribute("aria-disabled", off); });
    a.on("pick:dates", (b) => { dates = b.dataset.pick; mark(); set(".gh-rd", DATES[dates][0]); set(".gh-rd2", DATES[dates][1]); a.say("Three rooms are taken on these dates. Pick a free one."); });
    a.on("act:room", (b) => {
      if (!dates) { a.toast("Pick your dates first"); q(".gh-dates button").classList.add("pv-nudge"); return; }
      if (b.classList.contains("off")) return a.toast("That room is booked on these dates");
      room = b; const p = +b.dataset.p; set(".gh-rt", b.dataset.t); set(".gh-total", "₹" + (p * 2).toLocaleString("en-IN")); set(".gh-rn", b.dataset.n); set(".gh-rt2", b.dataset.t.split(" · ")[0]);
      qa(".gh-rimg").forEach((i) => (i.src = b.querySelector("img").src)); a.go("book");
    });
    a.on("pick:as", (b) => { const s = b.dataset.pick === "student"; q(".gh-who-l").textContent = s ? "IITH email" : b.dataset.pick === "faculty" ? "Employee ID" : "Student’s roll number"; q(".gh-who-v").textContent = s ? "xx00btech00000@iith.ac.in" : b.dataset.pick === "faculty" ? "IITH-F-0000" : "XX00BTECH00000"; });
    a.on("act:submit", (b) => { b.classList.add("wait"); b.textContent = "Sending…"; setTimeout(() => { b.classList.remove("wait"); b.textContent = "Submit request"; status = "pending"; paint(); a.go("status"); a.stack = ["rooms"]; }, 700); });
    function paint() {
      const li = qa(".gh-track li"), st = q(".gh-st"), req = q(".gh-req"), pill = q(".gh-pill");
      li.forEach((l) => l.classList.remove("done", "now")); st.classList.toggle("ok", status === "ok");
      if (status === "ok") { li[0].classList.add("done"); li[1].classList.add("done"); li[2].classList.add("done"); li[3].classList.add("now"); q(".gh-st-h").textContent = "Approved. Your room is ready."; q(".gh-st-p").textContent = "Room " + q(".gh-rn").textContent + " is assigned. Show this page at reception on arrival."; }
      else if (status === "no") { li[0].classList.add("done"); li[1].classList.add("now"); q(".gh-st-h").textContent = "The office needs a different date"; q(".gh-st-p").textContent = "They’ll call you to suggest another room or date."; }
      else { li[0].classList.add("done"); li[1].classList.add("now"); q(".gh-st-h").textContent = "Your request is with the guesthouse office"; q(".gh-st-p").textContent = "We’ve sent a copy to your phone. Most requests are approved within 4 hours."; }
      req.classList.toggle("ok", status === "ok"); req.classList.toggle("no", status === "no"); pill.textContent = { ok: "Approved", no: "Declined" }[status] || "Pending";
      q(".gh-pend").textContent = status === "pending" || status === "none" ? 1 : 0; q(".gh-occ").textContent = status === "ok" ? 26 : 25; q(".gh-av").textContent = status === "ok" ? 14 : 15;
      const rec = q(".gh-recent"), n = rec.querySelector(".new"); if (status === "ok" && !n) rec.insertAdjacentHTML("afterbegin", '<span class="new"><i></i>Room ' + q(".gh-rn").textContent + "<small>Booked by Parent</small></span>"); if (status !== "ok" && n) n.remove();
    }
    a.on("act:approve", () => { status = "ok"; paint(); a.toast("Approved. The guest is notified by SMS."); a.say("Approved. Go back to the guest view to see what they see."); });
    a.on("act:reject", () => { status = "no"; paint(); a.toast("Declined. The office will call the guest."); });
    a.on("enter:status", () => { if (status === "none") { status = "pending"; paint(); } a.say(status === "ok" ? "The guest sees the approval as soon as staff approve it. No email chains." : "The guest can see exactly where the request is. Now switch to the staff portal to approve it."); });
    a.on("enter:staff", () => { if (status === "none") { status = "pending"; paint(); } });
    a.on("reset", () => { dates = ""; status = "none"; room = null; qa(".gh-dates button").forEach((b) => { b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); }); mark(); paint();
      qa('[data-group="as"] button').forEach((b) => { const on = b.dataset.pick === "parent"; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); q(".gh-who-l").textContent = "Student’s roll number"; q(".gh-who-v").textContent = "XX00BTECH00000"; set(".gh-rd", DATES.a[0]); });
    paint();
  };
  const ready = [];
  document.querySelectorAll("[data-proto]").forEach((r) => { const a = (r.pv = make(r)); L[r.dataset.proto] && L[r.dataset.proto](a); ready.push(a); });
  (window.PVQ || []).forEach((f) => f(ready)); window.PVQ = { push: (f) => f(ready) };
})();
