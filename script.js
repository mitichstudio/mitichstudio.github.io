// Mitich Studio – studio website
const EMAIL = "mitichstudio@gmail.com";

// ---- nav: background on scroll + mobile menu
const nav = document.querySelector(".nav");
const menu = document.querySelector("#menu");
const menuBtn = document.querySelector("#menuBtn");

const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 20);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

function setMenu(open) {
  menu.classList.toggle("is-open", open);
  nav.classList.toggle("menu-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));

// ---- reveal on scroll (staggered inside each group)
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const siblings = [...e.target.parentElement.children].filter((el) => el.classList.contains("reveal"));
    const i = Math.max(0, siblings.indexOf(e.target));
    e.target.style.transitionDelay = `${Math.min(i, 6) * 70}ms`;
    e.target.classList.add("is-in");
    io.unobserve(e.target);
  });
}, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
// hero is above the fold: show it right away; everything else reveals on scroll
document.querySelectorAll(".hero .reveal").forEach((el, i) => {
  el.style.transitionDelay = `${i * 90}ms`;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-in")));
});
document.querySelectorAll(".reveal:not(.hero .reveal)").forEach((el) => io.observe(el));

// ---- work tiles: preview videos play on hover (desktop) and when visible (touch)
const canHover = window.matchMedia("(hover: hover)").matches;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
document.querySelectorAll(".work__item video").forEach((v) => {
  const tile = v.closest(".work__item");
  if (v.hasAttribute("data-autoplay") && !reduce) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.3 }).observe(v);
  } else if (canHover) {
    tile.addEventListener("mouseenter", () => v.play().catch(() => {}));
    tile.addEventListener("mouseleave", () => v.pause());
  } else if (!reduce) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.5 }).observe(v);
  }
});
if (reduce) document.querySelector(".hero__video")?.pause();

// ---- media viewer (videos + images)
const viewer = document.querySelector("#viewer");
const stage = document.querySelector("#viewerStage");
const vTitle = document.querySelector("#viewerTitle");

function openViewer({ video, image, title }) {
  stage.innerHTML = "";
  if (video) {
    const v = document.createElement("video");
    v.src = video; v.controls = true; v.autoplay = true; v.playsInline = true;
    stage.append(v);
  } else {
    const img = document.createElement("img");
    img.src = image; img.alt = title || "";
    stage.append(img);
  }
  vTitle.textContent = title || "";
  viewer.showModal();
}
function closeViewer() { viewer.close(); }
viewer.addEventListener("close", () => { stage.innerHTML = ""; });
document.querySelector("#viewerClose").addEventListener("click", closeViewer);
viewer.addEventListener("click", (e) => { if (e.target === viewer) closeViewer(); });

document.querySelectorAll("[data-video], [data-image]").forEach((el) => {
  el.addEventListener("click", () => openViewer({ video: el.dataset.video, image: el.dataset.image, title: el.dataset.title }));
});

// ---- toast
const toast = document.createElement("div");
toast.className = "toast"; toast.setAttribute("role", "status");
document.body.append(toast);
let toastTimer;
function showToast(msg) {
  toast.textContent = msg; toast.classList.add("is-on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("is-on"), 2200);
}

// ---- copy email
const copyBtn = document.querySelector("#copyEmail");
copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(EMAIL);
    copyBtn.textContent = "✓ Copied!";
    showToast("Email copied to clipboard");
  } catch {
    showToast(EMAIL);
  }
  setTimeout(() => { copyBtn.textContent = "Copy email"; }, 2000);
});

// ---- contact form → opens the visitor's email app with the message ready
const form = document.querySelector("#contactForm");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = new FormData(form);
  let ok = true;
  ["name", "message"].forEach((k) => {
    const field = form.elements[k];
    const bad = !String(f.get(k) || "").trim();
    field.classList.toggle("is-invalid", bad);
    if (bad) ok = false;
  });
  if (!ok) { showToast("Please add your name and a message"); return; }

  const subject = `Project inquiry – ${f.get("service")}`;
  const body = [
    `Hi Mitich Studio,`,
    ``,
    String(f.get("message")).trim(),
    ``,
    `Service: ${f.get("service")}`,
    f.get("channel") ? `Channel: ${String(f.get("channel")).trim()}` : null,
    ``,
    `– ${String(f.get("name")).trim()}`,
  ].filter((l) => l !== null).join("\n");

  window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  document.querySelector("#formHint").textContent = "Your email app should open now. If not, write to " + EMAIL;
});

// ---- footer year
document.querySelector("#year").textContent = new Date().getFullYear();

// Mitch Byte promo: say "out now" once the premiere has started
(() => {
  const el = document.getElementById("mbPromoWhen");
  if (el && Date.now() >= new Date("2026-12-12T20:00:00+01:00")) el.textContent = "out now on YouTube";
})();
