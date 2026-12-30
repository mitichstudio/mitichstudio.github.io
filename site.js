// Mitich Systems AI - shared by all pages
"use strict";
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], calm = matchMedia("(prefers-reduced-motion: reduce)").matches, MAIL = "mitichstudio@gmail.com";
// header: hides on the way down, comes back on the way up
const top_ = $(".top"), nav = $(".nav"), burger = $(".burger"); let lastY = 0;
const menu = (o) => { nav.classList.toggle("open", o); top_.classList.toggle("menu", o); burger.setAttribute("aria-expanded", String(o)); burger.setAttribute("aria-label", o ? "Close menu" : "Open menu"); document.body.style.overflow = o ? "hidden" : ""; };
burger.onclick = () => menu(!nav.classList.contains("open")); $$("a", nav).forEach((a) => a.addEventListener("click", () => menu(false))); addEventListener("keydown", (e) => { if (e.key === "Escape") menu(false); }); matchMedia("(min-width: 901px)").addEventListener("change", () => menu(false));
addEventListener("scroll", () => { const y = scrollY; top_.classList.toggle("solid", y > 60); if (Math.abs(y - lastY) > 6) { top_.classList.toggle("up", y > lastY && y > 500 && !nav.classList.contains("open")); lastY = y; } }, { passive: true });
// things arrive as you reach them
const seen = new IntersectionObserver((L) => L.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" }); $$(".r").forEach((e) => seen.observe(e));
// background videos only run while visible
const vis = new IntersectionObserver((L) => L.forEach((e) => (e.isIntersecting && !calm ? e.target.play().catch(() => {}) : e.target.pause())), { threshold: 0.1 }); $$("video[data-bg]").forEach((v) => vis.observe(v));
if (matchMedia("(hover: hover)").matches) $$(".reel").forEach((b) => { const v = $("video", b); b.onmouseenter = () => v.play().catch(() => {}); b.onmouseleave = () => v.pause(); });
// viewer
const dlg = $("dialog"); if (dlg) { const box = $("div", dlg); $$("[data-video], [data-image]").forEach((b) => b.addEventListener("click", () => { box.innerHTML = ""; const v = document.createElement(b.dataset.video ? "video" : "img"); v.src = b.dataset.video || b.dataset.image; if (b.dataset.video) { v.controls = v.autoplay = v.playsInline = true; } else v.alt = b.dataset.title || ""; box.append(v); dlg.showModal(); })); dlg.addEventListener("close", () => (box.innerHTML = "")); $("button", dlg).onclick = () => dlg.close(); dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); }; }
// e-mail
const toast = document.createElement("div"); toast.className = "toast"; toast.setAttribute("role", "status"); document.body.append(toast); let tt; const say = (t) => { toast.textContent = t; toast.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("on"), 2400); };
$("#copy")?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(MAIL); say("E-mail address copied"); } catch { say(MAIL); } });
const form = $("form"); form?.addEventListener("submit", (e) => { e.preventDefault(); const f = new FormData(form); let ok = true; ["name", "message"].forEach((k) => { const b = !String(f.get(k)).trim(); form.elements[k].classList.toggle("bad", b); if (b) ok = false; }); if (!ok) return say("Please add your name and a message"); const x = String(f.get("extra") || "").trim(); location.href = `mailto:${MAIL}?subject=${encodeURIComponent(f.get("about"))}&body=${encodeURIComponent(String(f.get("message")).trim() + "\n\n" + (x ? x + "\n" : "") + String(f.get("name")).trim())}`; $(".hint", form).textContent = "Your e-mail app should open now. If not, write to " + MAIL; });
// Pip wakes up with the scroll (home page)
const wake = $(".wake"); if (wake) {
  const c = $("canvas", wake), x = c.getContext("2d"), T = $$(".wake__t", wake), bar = $(".wake__bar i", wake), N = 44, sets = { s: [], v: [] }; let W, H, set, shown = -1;
  const load = (k) => { if (sets[k].length) return; sets[k] = Array.from({ length: N }, () => null); const order = [0, 43, 22, 11, 33, ...Array(N).keys()]; const go = () => { const i = order.shift(); if (i === undefined) return; if (sets[k][i]) return go(); const m = new Image(); m.onload = () => { sets[k][i] = m; if (k === set) draw(true); go(); }; m.onerror = go; m.src = `assets/wake/${k}${String(i).padStart(2, "0")}.webp`; }; go(); go(); go(); go(); };
  const near = (i) => { const L = sets[set]; for (let d = 0; d < N; d++) { if (L[i - d]) return L[i - d]; if (L[i + d]) return L[i + d]; } };
  const at = () => Math.min(1, Math.max(0, -wake.getBoundingClientRect().top / (wake.offsetHeight - innerHeight)));
  function draw(force) { const p = at(), i = Math.round(Math.min(1, p / 0.94) * (N - 1)), m = near(i); if (m && (force || i !== shown)) { shown = i; const k = Math.max(W / m.width, H / m.height), w = m.width * k, h = m.height * k; x.drawImage(m, (W - w) * (set === "s" ? 0.6 : 0.5), (H - h) * (set === "s" ? 0.5 : 0.12), w, h); }
    bar.style.transform = `scaleY(${p})`; const phone = innerWidth <= 900; T.forEach((t, j) => { const a = +t.dataset.a, b = +t.dataset.b, o = Math.min(1, j ? (p - a) / 0.045 : 1, j === T.length - 1 ? 1 : (b - p) / 0.045), q = Math.max(0, o), mv = (p < (a + b) / 2 ? 1 : -1) * (1 - q) * 34; t.style.opacity = q; t.style.transform = phone ? `translateY(${mv}px)` : `translateY(calc(-50% + ${mv}px))`; t.classList.toggle("live", q > 0.6); t.style.visibility = q ? "visible" : "hidden"; }); }
  function fit() { const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(innerWidth * d), h = Math.round($(".wake__pin").offsetHeight * d); if (w === W && h === H) return; W = c.width = w; H = c.height = h; set = innerWidth > innerHeight ? "s" : "v"; if (near2) load(set); draw(true); }
  let near2 = false; new IntersectionObserver((L, o) => { if (L[0].isIntersecting) { near2 = true; load(set); o.disconnect(); } }, { rootMargin: "120% 0px" }).observe(wake); addEventListener("resize", fit); let q = 0; addEventListener("scroll", () => { if (!q) q = requestAnimationFrame(() => { q = 0; draw(); }); }, { passive: true }); fit();
}
// characters (studio page)
const bio = $(".bio"); if (bio) $$(".ag").forEach((b) => (b.onclick = () => { $$(".ag").forEach((q) => q.setAttribute("aria-pressed", String(q === b))); $("h3", bio).textContent = b.dataset.n; $("p", bio).textContent = b.dataset.t; }));
