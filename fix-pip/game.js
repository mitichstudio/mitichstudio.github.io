// Fix Pip - three repairs: his gears, his code, his story. (c) Mitich Systems AI
"use strict";
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), rad = Math.PI / 180, STAR = '<path d="M12 2.300l2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.500l-6.100 3.400 1.400-6.800L2.200 9.400l6.900-.8z"/>';
const stars = (n, of = 3) => Array.from({ length: of }, (_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? "y" : ""}">${STAR}</svg>`).join("");

/* ---------- progress ---------- */
const KEY = "fix-pip-1"; let save = { s: {}, mem: null, sound: true };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const got = (id) => save.s[id] || 0;

/* ---------- sound ---------- */
const music = new Audio("sound/muzika.mp3"); music.loop = true; music.volume = 0.38; const pool = {}; let voice = null, duck;
function play(n, v = 0.6) { if (!save.sound) return; const a = (pool[n] ||= Array.from({ length: 3 }, () => new Audio(`sound/${n}.mp3`))); const x = a.find((q) => q.paused || q.ended) || a[0]; x.currentTime = 0; x.volume = v; x.play().catch(() => {}); }
function say(n) { return new Promise((r) => { if (voice) voice.pause(); if (!save.sound) return r(); voice = new Audio(`sound/${n}.mp3`); music.volume = 0.14; clearTimeout(duck); const end = () => { duck = setTimeout(() => (music.volume = 0.38), 300); r(); }; voice.onended = end; voice.onerror = end; voice.play().catch(end); }); }
const hush = () => { if (voice) voice.pause(); music.volume = 0.38; };
function soundUI() { $("#sound").setAttribute("aria-pressed", String(save.sound)); $("#sound").setAttribute("aria-label", save.sound ? "Turn sound off" : "Turn sound on"); }
$("#sound").onclick = () => { save.sound = !save.sound; keep(); soundUI(); if (save.sound) music.play().catch(() => {}); else { music.pause(); hush(); } }; soundUI();
document.addEventListener("visibilitychange", () => { if (document.hidden) { music.pause(); if (voice) voice.pause(); } else if (save.sound && started) music.play().catch(() => {}); });

/* ---------- screens ---------- */
let started = false, now = null, stopLoop = null, runId = 0;
function show(id) { $$(".scr").forEach((s) => s.classList.toggle("is-on", s.id === id)); $("#bar").classList.toggle("is-on", id !== "title" && id !== "end"); if (id !== "game") { $("#bar").classList.remove("has-hint"); runId++; stopLoop?.(); stopLoop = null; } }
let noteT; function note(t, ms = 2600) { const n = $("#note"); n.textContent = t; n.classList.add("is-on"); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove("is-on"), ms); }
function sheet({ s = 0, t, p, b }) { $("#shS").innerHTML = s ? stars(s) : ""; $("#shT").textContent = t; $("#shP").textContent = p; const B = $("#shB"); B.innerHTML = ""; b.forEach(([n, f, q]) => { const x = el("button", "btn" + (q ? " btn--quiet" : "")); x.textContent = n; x.onclick = () => { $("#sheet").classList.remove("is-on"); f(); }; B.append(x); }); $("#sheet").classList.add("is-on"); setTimeout(() => B.lastChild.focus({ preventScroll: true }), 60); }

/* ---------- levels ---------- */
// gears: S drive, T heart, P pegs, box 10 x 10 with 0,0 in the middle; dir 1 = the heart must turn like the drive
const GEARS = [
  { S: [-2.833, 0.257], T: [-0.469, 2.42], P: [[-2.857, 2.656], [-0.043, 0.488]], tray: "m", dir: 0, sol: [[0, "m"]], t: "Drag the gear onto a peg so the gold gear turns the red one." },
  { S: [-2.628, 0.979], T: [2.873, 0.936], P: [[-0.269, 1.418], [-1.33, -1.04], [1.029, -0.601]], tray: "mm", dir: 0, sol: [[1, "m"], [2, "m"]], t: "Pick up a gear. A peg lights up green when the teeth will touch something there." },
  { S: [-2.766, -1.117], T: [2.61, 2.644], P: [[-0.813, -2.511], [-0.42, -0.611], [1.534, -2.005], [2.324, 0.261]], tray: "mmm", dir: 1, sol: [[0, "m"], [2, "m"], [3, "m"]], t: "Now look at the arrows. Every new gear flips the direction, so you need three." },
  { S: [-2.638, 1.969], T: [2.887, -1.785], P: [[-0.831, 2.826], [2.001, 0.009], [0.514, 1.346], [-1.309, 0.474], [0.111, -1.425]], tray: "mssl", dir: 1, sol: [[0, "s"], [2, "m"], [4, "l"]], t: "The way with two gears turns his heart backwards. Find a way with three." },
  { S: [-2.822, 2.444], T: [2.076, 0.308], P: [[-0.625, -0.612], [-0.123, -2.548], [-1.174, 1.311], [1.821, -2.078], [-2.273, 0.521]], tray: "ssmm", dir: -1, sol: [[4, "s"], [0, "m"], [1, "s"], [3, "m"]], t: "The last one. Use all four gears, one after another, from gold to red." },
];
// code: 5 x 5 table, d 0 right 1 down 2 left 3 up; w walk, l r turn, v wave, f own block; par = blocks for three stars
const CODE = [
  { p: [0, 2, 0], get: [["kockaP", 3, 0]], obs: [["lopta", 1, 0], ["bubanj", 4, 3]], max: 10, par: 7, sol: ["wwwlww"], t: "Tap the blocks to write a program that walks Pip to his letter. The arrow on the table shows where he looks." },
  { p: [0, 3, 0], get: [["kockaI", 2, 2]], cat: [4, 1], obs: [["bubanj", 1, 1], ["lopta", 3, 1]], max: 14, par: 10, sol: ["wlwrwwwlv"], t: "Bring the letter I, then stand next to Slikamon, look at him and wave." },
  { p: [0, 0, 0], rep: 4, get: [["lampa0", 4, 0], ["lampa0", 4, 4], ["lampa0", 0, 4], ["lampa0", 0, 0]], obs: [["lopta", 1, 2], ["bubanj", 2, 2], ["cigra", 3, 2]], max: 8, par: 5, sol: ["wwwwr"], t: "Light all four lamps. The whole program repeats four times, so write only one side." },
  { p: [0, 4, 0], own: 6, get: [["kockaP", 1, 3], ["kockaI", 2, 2], ["kockaP", 3, 1], ["lampa0", 4, 0]], obs: [["lopta", 3, 4], ["bubanj", 4, 2], ["cigra", 1, 1]], max: 6, par: 8, sol: ["ffff", "wlwr"], t: "Fill My block with one stair, then use the star again and again." },
  { p: [0, 4, 0], own: 6, get: [["kockaP", 2, 4], ["kockaI", 2, 2], ["kockaP", 4, 2]], cat: [4, 0], obs: [["cigra", 1, 1], ["lopta", 3, 3], ["bubanj", 3, 1]], max: 8, par: 12, sol: ["fwwlwv", "wwlwwr"], t: "Collect all three glowing letters, then stand next to Slikamon and wave." },
];
const JOBS = [["g", "His gears", "Something inside him stopped turning.", 5], ["c", "His code", "He can move, but he forgot how.", 5], ["s", "His story", "The code is right. Something else is missing.", 1]];
const open = (id) => { const k = +id.slice(1); if (id[0] === "g") return !k || got("g" + (k - 1)); if (id[0] === "c") return k ? got("c" + (k - 1)) : got("g4"); return got("c4"); };
const total = () => Object.values(save.s).reduce((a, b) => a + b, 0);
function map() {
  now = null; show("map"); $("#where").textContent = `${total()} of 33 stars`; const J = $("#jobs"); J.innerHTML = "";
  JOBS.forEach(([c, h, p, n]) => { const j = el("article", "job", `<h3>${h}</h3><p>${p}</p>`), L = el("div", "lv" + (n === 1 ? " one" : "")); for (let i = 0; i < n; i++) { const id = c + i, b = el("button", open(id) && !got(id) ? "next" : "", (n === 1 ? (got(id) ? "Play again" : "Load the film") : i + 1) + `<span class="ss">${got(id) || open(id) ? stars(got(id)) : ""}</span>`); b.disabled = !open(id); b.setAttribute("aria-label", `${h}, ${n === 1 ? "start" : "number " + (i + 1)}, ${got(id)} of 3 stars`); b.onclick = () => { play("uzmi"); start(id); }; L.append(b); } j.append(L); J.append(j); });
  if (got("s0")) { const j = $$(".job")[2]; const b = el("button", "btn btn--red", "See Pip awake"); b.style.marginTop = "12px"; b.onclick = () => ending(false); j.append(b); }
}
function start(id) { runId++; stopLoop?.(); stopLoop = null; now = id; $("#sheet").classList.remove("is-on"); $("#note").classList.remove("is-on"); $("#stage").innerHTML = ""; $("#side").innerHTML = ""; show("game"); const k = +id.slice(1), c = id[0]; $("#where").textContent = c === "s" ? "His story" : `${c === "g" ? "His gears" : "His code"}, ${k + 1} of 5`; $("#bar").classList.toggle("has-hint", c !== "s"); (c === "g" ? gears : c === "c" ? code : story)(k); }
function won(id, s, words) {
  save.s[id] = Math.max(got(id), s); keep(); play("uspeh"); const c = id[0], k = +id.slice(1), last = k === 4;
  const nx = last ? (c === "g" ? "c0" : "s0") : c + (k + 1);
  sheet({ s, t: last ? (c === "g" ? "His heart is turning." : "He can walk again.") : ["It works.", "Nicely done.", "Just like that."][k % 3], p: words, b: [["Again", () => start(id), 1], [last ? "Next repair" : "Next", () => start(nx)]] });
  if (last) say(c === "g" ? "v_radi" : "v_nijebudan");
}

/* ================= 1  gears ================= */
const R = { s: 0.8, m: 1.2, l: 1.6 }, TE = { s: 10, m: 15, l: 20 }, IM = { s: "z10", m: "z15", l: "z20" }, NM = { s: "small gear", m: "medium gear", l: "big gear" };
function gears(k) {
  const L = GEARS[k], st = $("#stage"), box = el("div", "box"); st.append(box); let U = 40, bad = 0, helped = 0, done = false, sel = null, drag = null, spin = 0, power = 0, jamT = 0;
  const heart = el("div", "heart"); box.append(heart);
  const mk = (p, z, img) => { const e = el("div", "g", `<img src="img/${img}.webp" alt="" draggable="false">`); box.append(e); return { p, z, e, a: 0, r: R[z], n: TE[z] }; };
  const S = mk(L.S, "m", "zstart"), T = mk(L.T, "m", "zkraj"), on = new Map();
  const pegs = L.P.map((p, i) => { const b = el("button", "peg"); b.setAttribute("aria-label", `Peg ${i + 1}`); b.onclick = () => { if (sel !== null) { put(sel, i); select(null); } }; box.append(b); return b; });
  const arrow = (cls) => { const a = el("div", "arrow " + cls, '<svg viewBox="-60 -60 120 120" width="100%" height="100%"><g><path d="M-36 -26A44 44 0 0 1 36 -26"/><polygon points="24,-17 47,-9 45,-34"/></g></svg>'); box.append(a); return a; };
  const aS = arrow(""), aT = L.dir ? arrow("") : null; if (aT && L.dir < 0) $("g", aT).setAttribute("transform", "scale(-1 1)");
  const side = $("#side"), task = el("p", "task"), tray = el("div", "tray"); task.textContent = L.t; side.append(task, tray);
  const G = [...L.tray].map((z, i) => { const b = el("button", "", `<img src="img/${IM[z]}.webp" alt="" draggable="false">`); b.setAttribute("aria-label", NM[z]); tray.append(b); const o = { z, b, i, r: R[z], n: TE[z], at: null, e: null, a: 0, home: 0 };
    b.onpointerdown = (e) => grab(e, o); b.onclick = (e) => { if (e.detail === 0) select(sel === i ? null : i); }; return o; });
  function mark(g) { pegs.forEach((q, i) => { let f = "", p = L.P[i]; if (g && !G.some((o) => o !== g && o.at === i)) { const O = [S, T, ...G.filter((o) => o !== g && o.at !== null)]; f = O.some((o) => D(o.p, p) < o.r + g.r - 0.06) ? "no" : O.some((o) => Math.abs(D(o.p, p) - o.r - g.r) < 0.06) ? "fit" : ""; } q.classList.toggle("fit", f === "fit"); q.classList.toggle("no", f === "no"); }); }
  function select(i) { sel = i; mark(i === null ? null : G[i]); G.forEach((g) => g.b.classList.toggle("sel", g.i === i)); st.classList.toggle("arm", i !== null); }
  function size() { const b = st.getBoundingClientRect(); U = Math.max(22, Math.min(b.width, b.height) * 0.98 / 10.1); box.style.setProperty("--u", U + "px"); const tw = innerWidth > innerHeight ? Math.min(34, innerHeight * 0.075) : Math.min(32, innerWidth * 0.078, innerHeight * 0.044); G.forEach((g) => { const w = 2 * (g.r + 0.2) * tw * (G.length > 4 && innerHeight < 700 ? 0.86 : 1); g.b.style.width = g.b.style.height = w + "px"; }); [S, T, ...G].forEach(place); pegs.forEach((q, i) => { q.style.left = (L.P[i][0] + 5.05) * U + "px"; q.style.top = (L.P[i][1] + 5.05) * U + "px"; });
    [[aS, S], [aT, T]].forEach(([a, g]) => { if (!a) return; const w = 1.5 * U; a.style.width = a.style.height = w + "px"; a.style.margin = `${-w / 2}px 0 0 ${-w / 2}px`; a.style.transform = `translate(${g.p[0] * U}px,${g.p[1] * U}px)`; }); const w = 5.4 * U; heart.style.cssText = `width:${w}px;height:${w}px;left:${(T.p[0] + 5.05) * U - w / 2}px;top:${(T.p[1] + 5.05) * U - w / 2}px`; }
  function place(g) { if (!g.e) return; const w = 2 * (g.r + 0.2) * U; g.e.style.width = g.e.style.height = w + "px"; g.e.style.margin = `${-w / 2}px 0 0 ${-w / 2}px`; }
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), all = () => [S, T, ...G.filter((g) => g.at !== null)];
  function net() { // who is turned by whom, which way, and is it stuck
    const A = all(), seen = new Map([[S, { d: 1, par: null }]]), q = [S]; let jam = false;
    while (q.length) { const a = q.shift(); for (const b of A) if (b !== a && Math.abs(D(a.p, b.p) - a.r - b.r) < 0.06) { const d = -seen.get(a).d; if (seen.has(b)) { if (seen.get(b).d !== d) jam = true; } else { seen.set(b, { d, par: a }); q.push(b); } } }
    return { seen, jam };
  }
  function put(i, pg) {
    const g = G[i], p = L.P[pg]; if (done) return;
    if ([S, T, ...G.filter((q) => q !== g && q.at !== null)].some((q) => D(q.p, p) < q.r + g.r - 0.06)) { play("ne"); note("No room there. Look for a green peg."); back(g); box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake"); return; }
    if (g.at !== null && g.at !== pg) pegs[g.at].classList.remove("busy");
    g.at = pg; g.p = p; pegs[pg].classList.add("busy"); if (!g.e) { g.e = el("div", "g", `<img src="img/${IM[g.z]}.webp" alt="" draggable="false">`); box.append(g.e); g.h = el("div", "grab"); g.h.onpointerdown = (e) => grab(e, g); box.append(g.h); } place(g); const w = 2 * g.r * U; g.h.style.cssText = `width:${w}px;height:${w}px;left:${(p[0] + 5.05) * U - w / 2}px;top:${(p[1] + 5.05) * U - w / 2}px`; g.b.classList.add("gone"); play("stavi"); check();
  }
  function back(g) { if (g.at !== null) pegs[g.at].classList.remove("busy"); g.at = null; g.e?.remove(); g.h?.remove(); g.e = g.h = null; g.b.classList.remove("gone"); }
  function check() {
    const { seen, jam } = net(); jamT = jam ? 1 : 0; const t = seen.get(T); aT?.classList.remove("good", "bad");
    if (jam) { play("ne"); note("Stuck. These gears block each other. Tap one to take it off."); bad++; return; }
    if (!t) return;
    if (L.dir && t.d !== L.dir) { aT.classList.add("bad"); play("ne", 0.45); note("It turns, but the wrong way. Tap a gear to take it off."); bad++; return; }
    aT?.classList.add("good"); done = true; heart.classList.add("on"); $("#bar").classList.remove("has-hint"); const me = runId; play("zvezda"); if (k === 2) say("v_klik");
    setTimeout(() => { if (me === runId) won("g" + k, helped ? 1 : bad <= 1 ? 3 : bad <= 4 ? 2 : 1, helped ? "You used a hint. Try it alone for more stars." : bad <= 1 ? "Clean work, almost no wrong tries." : "Fewer wrong tries bring more stars."); }, 2100);
  }
  function grab(e, g) {
    if (done || drag) return; e.preventDefault(); const from = g.at, x0 = e.clientX, y0 = e.clientY, touch = e.pointerType !== "mouse"; let moved = false; const gh = el("div", "g", `<img src="img/${IM[g.z]}.webp" alt="">`), w = 2 * (g.r + 0.2) * U; gh.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${w}px;z-index:7`; let near = null; drag = g;
    const mv = (q) => {
      if (q.pointerId !== e.pointerId) return; if (!moved && Math.hypot(q.clientX - x0, q.clientY - y0) < 6) return;
      if (!moved) { moved = true; select(null); st.classList.add("arm"); if (from !== null) back(g); g.b.classList.add("gone"); mark(g); document.body.append(gh); play("uzmi", 0.4); }
      const b = box.getBoundingClientRect(), y = q.clientY - (touch ? 46 : 0), px = (q.clientX - b.left) / U - 5.05, py = (y - b.top) / U - 5.05; let m = 1.15; near = null; L.P.forEach((p, i) => { const d = D(p, [px, py]); if (d < m && !pegs[i].classList.contains("busy")) { m = d; near = i; } }); pegs.forEach((z, i) => z.classList.toggle("near", i === near));
      gh.style.transform = `translate(${q.clientX - w / 2}px,${y - w / 2}px)`;
    };
    const up = (q) => {
      if (q.pointerId !== e.pointerId) return; removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); gh.remove(); pegs.forEach((z) => z.classList.remove("near")); drag = null; mark(sel === null ? null : G[sel]); st.classList.toggle("arm", sel !== null);
      if (!moved) { if (from !== null) { back(g); bad += 0.5; play("uzmi"); check(); } else select(sel === g.i ? null : g.i); return; }
      g.b.classList.remove("gone"); if (near !== null && q.type === "pointerup") put(g.i, near); else { play("uzmi", 0.3); check(); }
    };
    addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  }
  $("#hint").onclick = () => {
    if (done) return; const m = L.sol.find(([p, z]) => !G.some((g) => g.at === p && g.z === z)); if (!m) { G.filter((g) => g.at !== null && !L.sol.some(([p, z]) => p === g.at && z === g.z)).forEach(back); check(); return; }
    helped++; G.filter((g) => g.at !== null && !L.sol.some(([p, z]) => p === g.at && z === g.z)).forEach(back); const g = G.find((q) => q.at === null && q.z === m[1]); select(g.i); pegs.forEach((q) => q.classList.remove("show")); pegs[m[0]].classList.add("show"); note(`Try the ${NM[m[1]]} here.`); setTimeout(() => pegs[m[0]].classList.remove("show"), 3200);
  };
  let last = performance.now(), raf;
  (function tick(t) {
    raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; const { seen, jam } = net(); power += ((jam ? 0 : 1) - power) * Math.min(1, dt * 5); spin = spin + dt * 46 * power; S.a = spin + (jam ? Math.sin(t / 28) * 1.3 : 0);
    for (const [g, v] of seen) if (v.par) { const a = v.par, th = Math.atan2(g.p[1] - a.p[1], g.p[0] - a.p[0]) / rad, pa = 360 / a.n, pb = 360 / g.n; g.a = th + 180 - pb * (0.5 - (th - a.a) / pa); }
    all().forEach((g) => { g.e.style.transform = `translate(${g.p[0] * U}px,${g.p[1] * U}px) rotate(${g.a}deg)`; });
  })(last);
  const ro = new ResizeObserver(() => { size(); G.forEach((g) => { if (g.h) { const w = 2 * g.r * U; g.h.style.cssText = `width:${w}px;height:${w}px;left:${(g.p[0] + 5.05) * U - w / 2}px;top:${(g.p[1] + 5.05) * U - w / 2}px`; } }); }); ro.observe(st); size();
  stopLoop = () => { cancelAnimationFrame(raf); ro.disconnect(); }; if (k === 0 && !got("g0")) say("v_unutra");
}

/* ================= 2  code ================= */
const IC = { w: '<path d="M12 20V5M6 11l6-6 6 6"/>', l: '<path d="M8 4L4 8l4 4M4 8h9a6 6 0 0 1 6 6v6"/>', r: '<path d="M16 4l4 4-4 4M20 8h-9a6 6 0 0 0-6 6v6"/>', v: '<path d="M7 12V6.500a1.500 1.500 0 0 1 3 0V11M10 10V4.500a1.500 1.500 0 0 1 3 0V10M13 10V5.500a1.500 1.500 0 0 1 3 0V12M16 9.500a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6h-1c-2 0-3.500-1-4.500-2.500L4.300 14a1.500 1.500 0 0 1 2.500-1.600"/>', f: '<path d="M12 3.500l2.600 5.500 6 .7-4.400 4.100 1.200 6L12 16.800 6.600 19.800l1.200-6L3.400 9.700l6-.7z"/>' }, BN = { w: "Walk", l: "Left", r: "Right", v: "Wave", f: "My block" };
const block = (c) => `<span class="bl ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[c]}</svg></span>`;
function code(k) {
  const L = CODE[k], st = $("#stage"), tb = el("div", "table", '<div class="table__bg"></div>'), P = [[], []]; st.append(tb); let U = 26, act = 0, busy = false, runs = 0; const me0 = runId, SN = Math.sin(42 * rad), CN = Math.cos(42 * rad), px = (c, r) => [(c - 2) * 2.6, (r - 2) * 2.6 * SN];
  const sp = (img, c, r, w, foot) => { const e = el("div", "sp", "<i></i>"), o = { e, c, r, w, foot, img }; if (img) { const m = el("div"); m.style.cssText = "position:absolute;inset:0"; m.innerHTML = `<img src="${img}" alt="" style="width:100%;height:100%;object-fit:contain">`; e.append(m); } tb.append(e); return o; };
  const face = el("div", "face", '<svg viewBox="-50 -50 100 100"><path d="M-22 -26L16 0L-22 26" /></svg>'); tb.append(face);
  const draw = (o) => { if (o === pip) { const [fx, fy] = px(o.c + [1, 0, -1, 0][o.d] * 0.86, o.r + [0, 1, 0, -1][o.d] * 0.86), w = 1.7 * U; face.style.cssText = `width:${w}px;height:${w}px;transform:translate(${fx * U - w / 2}px,${fy * U - w / 2}px) scaleY(${SN}) rotate(${o.d * 90}deg)`; } const [x, y] = px(o.c, o.r), w = o.w * U; o.e.style.width = o.e.style.height = w + "px"; o.e.style.transform = `translate(${x * U - w / 2}px,${(y - (o.z || 0) + o.foot) * U - w / 2}px)`; o.e.style.zIndex = Math.round(o.r * 10) + (o === pip ? 5 : 2); const i = $("i", o.e), s = (o.sh || 1.9) * U; i.style.cssText = `width:${s}px;height:${s * 0.62}px;left:${w / 2 - s / 2}px;top:${w / 2 - (o.foot - (o.z || 0)) * U - s * 0.31}px`; };
  const obs = L.obs.map(([n, c, r]) => sp(`img/${n}.webp`, c, r, 4, -0.817)); let items = [], cat = L.cat ? Object.assign(sp("img/mac.webp", ...L.cat, 2.5, -0.95), { sh: 1.7 }) : null;
  const pip = Object.assign(sp(null, L.p[0], L.p[1], 7.2, -1.486), { d: L.p[2], sh: 2.5 }), body = el("div", "pip"); body.style.cssText = "position:absolute;inset:0"; pip.e.append(body); const ROW = [1, 0, 3, 2]; let fr = 0; const pose = (n) => { fr = n; body.style.backgroundPosition = `${n / 14 * 100}% ${ROW[pip.d] / 3 * 100}%`; };
  function reset() { items.forEach((o) => o.e.remove()); items = L.get.map(([n, c, r]) => Object.assign(sp(`img/${n}.webp`, c, r, 4, -0.817), { n, on: false, sh: 2.5 })); items.forEach((o) => o.e.classList.add("aim")); pip.c = L.p[0]; pip.r = L.p[1]; pip.d = L.p[2]; pip.z = 0; pose(0); drawAll(); }
  const drawAll = () => [...obs, ...items, pip, ...(cat ? [cat] : [])].forEach(draw);
  const ro = new ResizeObserver(() => { const b = st.getBoundingClientRect(); U = Math.min(b.width / 14.6, b.height / 13.6); tb.style.setProperty("--u", U + "px"); tb.style.top = `calc(50% + ${1.35 * U}px)`; drawAll(); });
  // the program
  const side = $("#side"), task = el("p", "task"), pr = el("div", "prog"), pal = el("div", "pal"), acts = el("div", "acts"); task.textContent = L.t; side.append(task, pr, pal, acts);
  const rows = [0, ...(L.own ? [1] : [])].map((q) => { const r = el("div", "prog__row"); r.onclick = () => { act = q; list(); }; pr.append(r); return r; }), lim = [L.max, L.own || 0];
  function list(run) { rows.forEach((r, q) => { r.classList.toggle("act", rows.length > 1 && q === act); r.innerHTML = `<div class="prog__name"><span>${q ? "My block" : "Program"}${!q && L.rep ? ", repeats " + L.rep + " times" : ""}</span><span>${P[q].length} / ${lim[q]}</span></div>`; for (let i = 0; i < lim[q]; i++) { const c = P[q][i]; if (!c) { r.append(el("span", "slot")); continue; } const b = el("button", "bl " + c, `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[c]}</svg>`); b.setAttribute("aria-label", `${BN[c]}, tap to remove`); if (run && run[0] === q && run[1] === i) b.classList.add("run"); b.onclick = (e) => { e.stopPropagation(); if (busy) return; act = q; P[q].splice(i, 1); play("uzmi", 0.4); list(); }; r.append(b); } }); }
  [..."wlrv", ...(L.own ? ["f"] : [])].filter((c) => c !== "v" || L.cat).forEach((c) => { const b = el("button", "", block(c) + BN[c]); b.onclick = () => { if (busy) return; if (c === "f" && act === 1) act = 0; if (P[act].length >= lim[act]) { play("ne", 0.4); note(rows.length > 1 && act === 0 ? "The program is full. Fill My block too." : "No more room. Tap a block to remove it."); return; } P[act].push(c); play("stavi", 0.4); list(); }; pal.append(b); });
  const go = el("button", "btn", "Run"), cl = el("button", "btn btn--quiet", "Clear"); acts.append(cl, go); cl.onclick = () => { if (busy) return; P[0] = []; P[1] = []; act = 0; list(); reset(); }; go.onclick = () => (busy ? (busy = false) : run());
  const ok = () => me0 === runId && busy, slow = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.5 : 1;
  const anim = (ms, f) => new Promise((r) => { const t0 = performance.now(); (function q(t) { const u = Math.min(1, (t - t0) / (ms * slow)); f(Math.max(0, u)); if (u < 1 && ok()) requestAnimationFrame(q); else r(); })(t0); });
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1]; let waved = false, fails = 0;
  const blockd = (c, r) => c < 0 || r < 0 || c > 4 || r > 4 || L.obs.some((o) => o[1] === c && o[2] === r) || (L.cat && L.cat[0] === c && L.cat[1] === r);
  function pick() { const o = items.find((q) => !q.on && q.c === pip.c && q.r === pip.r); if (!o) return; o.on = true; play("zvezda", 0.5); if (o.n === "lampa0") { $("img", o.e).src = "img/lampa1.webp"; o.e.classList.add("lit"); } else o.e.classList.add("got"); }
  async function step(c) {
    if (c === "w") { const c0 = pip.c, r0 = pip.r, c1 = c0 + DX[pip.d], r1 = r0 + DY[pip.d]; if (blockd(c1, r1)) { play("ne"); await anim(340, (u) => { const s = Math.sin(u * Math.PI) * 0.22; pip.c = c0 + DX[pip.d] * s; pip.r = r0 + DY[pip.d] * s; draw(pip); }); return "wall"; } let q = -1; await anim(470, (u) => { pip.c = c0 + (c1 - c0) * u; pip.r = r0 + (r1 - r0) * u; const f = Math.floor(u * 7.99); if (f !== q) { q = f; pose(1 + f); if (f === 1 || f === 5) play("korak", 0.5); } draw(pip); }); pip.c = c1; pip.r = r1; pose(0); draw(pip); pick(); return; }
    if (c === "l" || c === "r") { play("okret", 0.5); await anim(300, (u) => { if (u > 0.45 && !pip.t) { pip.t = 1; pip.d = (pip.d + (c === "r" ? 1 : 3)) % 4; pose(0); } pip.z = Math.sin(u * Math.PI) * 0.35; draw(pip); }); pip.t = 0; pip.z = 0; draw(pip); return; }
    if (c === "v") { const hit = L.cat && pip.c + DX[pip.d] === L.cat[0] && pip.r + DY[pip.d] === L.cat[1]; if (hit) say("v_mahni"); await anim(1000, (u) => pose(9 + (Math.floor(u * 11.9) % 6))); pose(0); if (hit) { waved = true; play("zvezda", 0.4); await anim(420, (u) => { cat.z = Math.sin(u * Math.PI) * 0.7; draw(cat); }); cat.z = 0; draw(cat); } }
  }
  const fin = () => items.every((o) => o.on) && (!L.cat || waved);
  async function run() {
    if (!P[0].length) { note("The program is empty. Tap a block first."); play("ne", 0.4); return; } if (P[0].includes("f") && !P[1].length) { note("My block is empty. Teach it something."); play("ne", 0.4); act = 1; list(); return; }
    reset(); waved = false; busy = true; runs++; go.textContent = "Stop"; let res = null; await anim(260, () => {});
    outer: for (let n = 0; n < (L.rep || 1); n++) for (let i = 0; i < P[0].length; i++) { if (!ok()) break outer; list([0, i]); if (P[0][i] === "f") { for (let j = 0; j < P[1].length; j++) { if (!ok()) break outer; list([1, j]); res = await step(P[1][j]); if (res || fin()) break outer; } } else { res = await step(P[0][i]); if (res || fin()) break outer; } await anim(70, () => {}); }
    if (me0 !== runId) return; const stopped = !busy; go.textContent = "Run"; list();
    if (fin()) { const n = P[0].length + (L.own ? P[1].length : 0); $("#bar").classList.remove("has-hint"); go.disabled = true; await anim(900, (u) => pose(9 + (Math.floor(u * 9.9) % 6))); busy = false; if (me0 !== runId) return; won("c" + k, helped ? (helped > 1 ? 1 : 2) : n <= L.par ? 3 : n <= L.par + 3 ? 2 : 1, helped ? "You used a hint. Try it alone for more stars." : `You used ${n} blocks. Three stars need ${L.par} or fewer.`); return; }
    busy = false; if (stopped) { reset(); return; } play("ne", 0.4); note(res === "wall" ? "Something is in the way. Look where he stopped." : items.some((o) => !o.on) ? "Not there yet. Something is still waiting for him." : "He has to stand next to Slikamon, look at him and wave.", 3200); if (++fails % 3 === 0) setTimeout(() => { if (me0 === runId && !busy) note("Need help? Tap the lamp at the top.", 4500); }, 3300);
  }
  let helped = 0; const H = ["Three steps, turn left, then two more. Count them on the table.", "One step, then up and around the drum. At the end Pip must look at Slikamon.", "One side is four steps and one turn. The repeat does the rest.", "One stair is: walk, left, walk, right. Put that in My block, then use the star four times.", "My block: walk, walk, left, walk, walk, right. After that: two steps, left, one step and wave."];
  $("#hint").onclick = () => { if (busy) return; helped++; if (helped === 1) { note(H[k] + " Tap the lamp again for more help.", 7500); return; } const [a, b] = L.sol, half = helped === 2; reset(); P[1] = b ? [...b] : []; P[0] = half ? (b ? [] : [...a].slice(0, Math.ceil(a.length / 2))) : [...a]; act = 0; list(); play("stavi", 0.4); note(half ? (b ? "My block is ready. Now write the program above it." : "This is the first half. Finish it, or tap the lamp once more.") : "This is the whole program. Press Run and watch how it works.", 6000); };
  reset(); list(); ro.observe(st); stopLoop = () => { ro.disconnect(); busy = false; }; if (k === 0 && !got("c0")) say("v_kod");
}

/* ================= 3  the story ================= */
function story() {
  const st = $("#stage"), f = el("div", "film"), strip = el("div", "strip"), pj = el("div", "proj"), me = runId; f.append(strip, pj); st.append(f); const T = ["He was the first toy in the window.", "Then the lights went out, and people forgot.", "One night, somebody found him.", "And he was not alone any more."]; let ord = [2, 0, 3, 1], sel = null, tries = 0; const side = $("#side"), task = el("p", "task"), go = el("button", "btn", "Play the film"), acts = el("div", "acts"); task.textContent = "The film fell apart. Put the four pictures in the right order: tap one, then tap the place where it belongs."; acts.append(go); side.append(task, acts); pj.innerHTML = [1, 2, 3, 4].map((i) => `<img src="img/p${i}.webp" alt="">`).join("");
  const D = ["Children look at Pip in a bright shop window", "The shop window is dark, Pip looks sad", "Pip lies broken on the table, Mitch stands next to him", "People stand in front of the open toy shop"];
  function list() { strip.innerHTML = ""; ord.forEach((n, i) => { const b = el("button", "fr" + (sel === i ? " sel" : ""), `<img src="img/p${n + 1}.webp" alt="${D[n]}" draggable="false"><b>${i + 1}</b>`); b.onclick = () => { play("uzmi", 0.4); if (sel === null) sel = i; else { if (sel !== i) { [ord[sel], ord[i]] = [ord[i], ord[sel]]; play("stavi", 0.4); } sel = null; } list(); }; strip.append(b); }); }
  list(); if (!got("s0")) say("v_film");
  go.onclick = async () => {
    tries++; sel = null; go.disabled = true; const good = ord.every((n, i) => n === i); f.classList.add("play1"); await wait(500);
    for (let i = 0; i < 4; i++) { if (me !== runId) return; $$("img", pj).forEach((m, j) => m.classList.toggle("on", j === ord[i])); if (ord[i] !== i) { play("ne"); task.textContent = i === 0 ? "This is not how it began." : "Wait. That is not what happened next."; await wait(1700); break; } task.textContent = T[i]; play("zvezda", 0.35); await wait(2700); }
    if (me !== runId) return; if (!good) { f.classList.remove("play1"); $$("img", pj).forEach((m) => m.classList.remove("on")); go.disabled = false; list(); return; }
    // which memory he keeps
    f.classList.remove("play1"); strip.classList.add("three"); strip.innerHTML = ""; task.textContent = "Pip has room for one more picture, right behind his little door. Which memory should he keep?"; go.remove();
    ["The children who waved back", "The night the carousel sang", "Mitch and Slikamon, his first new friends"].forEach((n, i) => { const b = el("button", "fr", `<img src="img/m${i + 1}.webp" alt="${n}" draggable="false">`); b.setAttribute("aria-label", n); b.onclick = async () => { save.mem = i; save.s.s0 = Math.max(got("s0"), tries === 1 ? 3 : tries === 2 ? 2 : 1); keep(); $$(".fr", strip).forEach((q) => q.classList.toggle("sel", q === b)); task.textContent = n + "."; play("uspeh"); await wait(1500); if (me === runId) ending(true); }; strip.append(b); });
  };
  stopLoop = null;
}

/* ================= the end ================= */
const MEM = ["the children who waved back", "the night the carousel sang", "Mitch and Slikamon, his first new friends"];
async function ending(first) {
  hush(); now = "end"; const E = $("#end"), S = $("#says"); E.classList.remove("is-awake", "is-done"); S.classList.remove("is-on"); show("end"); const me = runId; const line = async (t, v, ms) => { S.textContent = t; S.classList.add("is-on"); await Promise.all([say(v), wait(ms)]); S.classList.remove("is-on"); await wait(450); };
  $("#endText").textContent = `Behind his little door he keeps a picture: ${MEM[save.mem ?? 2]}. You have ${total()} of 33 stars. Nothing is broken forever.`; if (!window.CARD && !$("#cardjs")) { const s = el("script"); s.id = "cardjs"; s.src = "card.js?v=1"; document.body.append(s); }
  await wait(first ? 1500 : 500); if (me !== runId) return; play("budjenje", 0.8); E.classList.add("is-awake"); await wait(2300); if (first) { if (me !== runId) return; await line("I remember.", "v_secam", 1500); if (me !== runId) return; await line("My name is Pip.", "v_ime", 1900); } if (me === runId) E.classList.add("is-done");
}
$("#endMap").onclick = map;
const img = (s) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = s; });
async function card() {
  for (let i = 0; i < 50 && !window.CARD; i++) await wait(100); await document.fonts.load("800 100px Figtree"); const c = el("canvas"); c.width = 1080; c.height = 1920; const x = c.getContext("2d"), [bg, m] = await Promise.all([img(CARD.bg), img(CARD.m[save.mem ?? 2])]);
  x.drawImage(bg, 0, 0, 1080, 1920); const g = x.createLinearGradient(0, 980, 0, 1480); g.addColorStop(0, "rgba(18,12,8,0)"); g.addColorStop(1, "rgba(18,12,8,.97)"); x.fillStyle = g; x.fillRect(0, 980, 1080, 940);
  x.save(); x.translate(270, 1290); x.rotate(-0.07); x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = 40; x.shadowOffsetY = 16; x.fillStyle = "#f1e7cf"; x.fillRect(-206, -130, 412, 260); x.shadowColor = "transparent"; x.drawImage(m, -188, -112, 376, 186); x.fillStyle = "#4a3b2a"; x.textAlign = "center"; x.font = "700 27px Figtree"; x.fillText("Pip remembers", 0, 111); x.restore();
  x.textAlign = "center"; x.fillStyle = "#f8f0de"; x.font = "800 132px Figtree"; x.fillText("I fixed Pip.", 540, 1590); const n = total(); x.fillStyle = "#ffc04d"; x.font = "800 54px Figtree"; x.fillText(`${n} of 33 stars`, 540, 1672); x.fillStyle = "#e6dabf"; x.font = "600 38px Figtree"; x.fillText("Can you? Play free in your browser", 540, 1745); x.font = "700 38px Figtree"; x.fillText("mitichstudio.github.io/fix-pip", 540, 1800);
  return new Promise((r) => c.toBlob(r, "image/jpeg", 0.92));
}
$("#share").onclick = async () => {
  const b = $("#share"); b.disabled = true; try { const blob = await card(), file = new File([blob], "i-fixed-pip.jpg", { type: "image/jpeg" }); if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) await navigator.share({ files: [file], title: "Fix Pip" }); else { const a = el("a"); a.href = URL.createObjectURL(blob); a.download = "i-fixed-pip.jpg"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); note("Saved. It fits a story on any phone."); } } catch (e) { if (e?.name !== "AbortError") note("The picture could not be saved here."); } b.disabled = false;
};

/* ---------- start ---------- */
$("#back").onclick = () => { play("uzmi", 0.4); hush(); if (now) map(); else { show("title"); titleUI(); } };
function titleUI() { const n = Object.keys(save.s).length; $("#play").textContent = n ? "Continue the repair" : "Start the repair"; $("#again").hidden = !n; $("#title").classList.toggle("is-awake", !!got("s0")); }
$("#play").onclick = () => { started = true; if (save.sound) music.play().catch(() => {}); play("uzmi"); if (Object.keys(save.s).length) map(); else start("g0"); };
$("#again").onclick = () => sheet({ t: "Start over?", p: "All your stars will be gone.", b: [["Keep them", () => {}, 1], ["Start over", () => { save.s = {}; save.mem = null; keep(); titleUI(); }]] });
addEventListener("keydown", (e) => { if (e.key === "Escape" && now && !$("#sheet").classList.contains("is-on")) $("#back").click(); }); titleUI();
["zstart", "zkraj", "z10", "z15", "z20", "kutija", "osa", "tabla", "pip"].forEach((n) => { new Image().src = `img/${n}.webp`; });
(function dust() { // slow dust in the lamp light
  const c = $("#dust"), x = c.getContext("2d"); if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; let w, h; const fit = () => { w = c.width = innerWidth; h = c.height = innerHeight; }; fit(); addEventListener("resize", fit); const d = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.9, s: 0.004 + Math.random() * 0.01, p: Math.random() * 6 })); let l = 0;
  (function t(n) { requestAnimationFrame(t); if (!$("#title").classList.contains("is-on")) return; const dt = Math.min(50, n - l) / 1000; l = n; x.clearRect(0, 0, w, h); for (const q of d) { q.y -= q.s * dt * 1.4; q.x += Math.sin(n / 2600 + q.p) * 0.004 * dt; if (q.y < 0) q.y = 1; x.globalAlpha = 0.22 + 0.2 * Math.sin(n / 1500 + q.p); x.fillStyle = "#ffdfa6"; x.beginPath(); x.arc(q.x * w, q.y * h, q.r, 0, 7); x.fill(); } })(0);
})();
