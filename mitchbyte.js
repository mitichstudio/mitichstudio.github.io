// MITCH BYTE special page: premiere countdown, episode status, character cards, S.C.I. terminal, menu, reveal
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, "0");

  // ---- menu
  const btn = $("#mbMenuBtn"), menu = $("#mbMenu");
  btn.addEventListener("click", () => {
    const open = menu.classList.toggle("is-open");
    btn.setAttribute("aria-expanded", open);
  });
  $$("a", menu).forEach(a => a.addEventListener("click", () => { menu.classList.remove("is-open"); btn.setAttribute("aria-expanded", false); }));

  // ---- countdown to the next episode
  const EPS = $$(".mb-ep").map(el => ({ el, date: new Date(el.dataset.date), title: el.querySelector("h3").textContent, n: el.querySelector(".mb-ep__n").textContent }));
  // after the last episode on the page: a new episode every 4 days, same time as the last one (up to Episode 20)
  const EVERY_DAYS = 4, LAST_EP = 20;
  const NEXT_TITLES = { 5: "Influencer Island" };        // add titles here when they are announced
  for (let n = EPS.length + 1; n <= LAST_EP; n++) {
    const prev = EPS[EPS.length - 1].date;
    EPS.push({ el: null, date: new Date(+prev + EVERY_DAYS * 86400000), title: NEXT_TITLES[n] || "Episode " + n, n: "EP " + n });
  }
  const fmtLocal = d => d.toLocaleString(undefined, { weekday: "long", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const fmtDay = d => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const LIVE_WINDOW = 30 * 60 * 1000; // "premiering now" for 30 minutes

  function tick() {
    const now = Date.now();
    // episode badges
    let nextSet = false;
    EPS.forEach(ep => {
      if (!ep.el) return;
      const s = ep.el.querySelector(".mb-ep__status");
      // a locked (classified) episode that is out gets its YouTube link automatically
      if (now >= ep.date && !ep.el.querySelector(".mb-link")) {
        const a = document.createElement("a");
        a.className = "mb-link"; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Watch on YouTube →";
        a.href = "https://www.youtube.com/results?search_query=" + encodeURIComponent("Mitch Byte " + ep.title);
        ep.el.querySelector(".mb-ep__body").appendChild(a);
      }
      if (now >= ep.date) { s.textContent = "Out now"; s.className = "mb-ep__status is-out"; }
      else if (!nextSet) { s.textContent = "Next · " + fmtDay(ep.date); s.className = "mb-ep__status is-next"; nextSet = true; }
      else { s.textContent = "Coming " + fmtDay(ep.date); s.className = "mb-ep__status"; }
    });
    // hero countdown
    const live = EPS.find(ep => now >= ep.date && now < +ep.date + LIVE_WINDOW);
    const next = EPS.find(ep => now < ep.date);
    const box = $("#countdown");
    if (live) {
      box.classList.add("mb-count--live");
      $("#countLabel").textContent = `🔴 ${live.n} “${live.title}” is premiering right now!`;
      $("#localTime").textContent = "Go go go – it's live on YouTube.";
      $("#heroStatus").textContent = "Premiering now";
      $("#ytLabel").textContent = "Watch now on YouTube";
      return;
    }
    if (!next) {
      box.classList.add("mb-count--live");
      $("#countLabel").textContent = "All episodes out now – binge time!";
      $("#localTime").textContent = "";
      $("#heroStatus").textContent = "Season 1 · out now";
      $("#ytLabel").textContent = "Watch on YouTube";
      return;
    }
    box.classList.remove("mb-count--live");
    const first = next === EPS[0];
    $("#heroStatus").textContent = first ? "Series premiere · Episode 1" : `New episode · ${next.n} · Out now: ${EPS[EPS.indexOf(next) - 1].n}`;
    $("#countLabel").textContent = next.title.startsWith("Episode ") ? `${next.n} drops in` : `${next.n} “${next.title}” ${first ? "premieres" : "drops"} in`;
    $("#localTime").textContent = "Your time: " + fmtLocal(next.date);
    $("#ytLabel").textContent = first ? "Set a reminder on YouTube" : "Watch on YouTube";
    let d = Math.max(0, next.date - now) / 1000;
    $("#cd-d").textContent = Math.floor(d / 86400); d %= 86400;
    $("#cd-h").textContent = pad(Math.floor(d / 3600)); d %= 3600;
    $("#cd-m").textContent = pad(Math.floor(d / 60));
    $("#cd-s").textContent = pad(Math.floor(d % 60));
  }
  tick(); setInterval(tick, 1000);

  // ---- character cards (tap to flip)
  $$(".mb-card").forEach(card => {
    card.setAttribute("aria-pressed", "false");
    card.addEventListener("click", () => {
      const open = card.classList.toggle("is-open");
      card.setAttribute("aria-pressed", open);
    });
  });

  // ---- S.C.I. terminal
  const out = $("#termOut"), keys = $$("#keys span"), dec = $("#decrypt");
  const ep1Out = Date.now() >= EPS[0].date;
  const intro = [
    "> connecting to THE REEF ......... <g>OK</g>",
    "> clearance: VISITOR",
    "> loading ROOT KEY tracker ....... <g>OK</g>",
    "> keys protected by S.C.I.: <y>7</y>",
    ep1Out ? "> new data after Episode 1 – decrypt?" : "> <r>LOCKED</r> until Episode 1 premieres",
  ];
  let started = false;
  function typeLines(lines, done) {
    let i = 0, j = 0, html = out.innerHTML;
    const plain = l => l.replace(/<\/?[rgy]>/g, "");
    const color = l => l.replace(/<([rgy])>/g, '<span class="$1">').replace(/<\/[rgy]>/g, "</span>");
    (function step() {
      if (i >= lines.length) return done && done();
      const p = plain(lines[i]);
      j++;
      out.innerHTML = html + p.slice(0, j);
      if (j >= p.length) { html += color(lines[i]) + "\n"; out.innerHTML = html; i++; j = 0; setTimeout(step, 220); }
      else setTimeout(step, 18);
    })();
  }
  keys.forEach(k => k.classList.add("is-safe"));
  if (!ep1Out) { dec.disabled = true; dec.textContent = "Unlocks after Episode 1"; }
  dec.addEventListener("click", () => {
    if (dec.disabled) return;
    dec.disabled = true;
    typeLines(["> decrypting ......................", "> <r>WARNING: KEY #1 – STOLEN BY NULL</r>", "> S.C.I. 0 | NULL 1", "> <y>One down. Six to go.</y>"], () => {
      keys[0].classList.remove("is-safe"); keys[0].classList.add("is-null");
      dec.textContent = "Decrypted";
    });
  });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && e.target.id === "term" && !started) { started = true; typeLines(intro); }
    if (e.isIntersecting) { e.target.classList.add("is-in"); }
  }), { threshold: .2 });
  io.observe($("#term"));

  // ---- reveal on scroll
  $$(".mb-head, .mb-story__text, .mb-tv, .mb-ep, .mb-card, .mb-files__text, .mb-join__in > *").forEach(el => { el.classList.add("mb-reveal"); io.observe(el); });

  $("#year").textContent = new Date().getFullYear();

  // ---- studio: media viewer, moving previews, contact form
  const view = $("#stView"), stage = $("div", view);
  $$("[data-video], [data-image]").forEach(el => el.addEventListener("click", () => {
    const n = document.createElement(el.dataset.video ? "video" : "img");
    if (el.dataset.video) { n.controls = n.autoplay = n.playsInline = true; } else n.alt = el.dataset.title;
    n.src = el.dataset.video || el.dataset.image;
    stage.replaceChildren(n); view.showModal();
  }));
  $("button", view).addEventListener("click", () => view.close());
  view.addEventListener("click", e => { if (e.target === view) view.close(); });
  view.addEventListener("close", () => stage.replaceChildren());
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    $$(".st-tile video").forEach(v => new IntersectionObserver(([e]) => e.isIntersecting ? v.play().catch(() => {}) : v.pause(), { threshold: .3 }).observe(v));

  const EMAIL = "mitichstudio@gmail.com", form = $("#studioForm"), hint = $("#studioHint");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(form), val = k => String(f.get(k) || "").trim();
    const bad = ["name", "message"].filter(k => { form.elements[k].classList.toggle("is-invalid", !val(k)); return !val(k); });
    if (bad.length) { hint.textContent = "Please add your name and a message."; form.elements[bad[0]].focus(); return; }
    const body = ["Hi Mitich Studio,", "", val("message"), "", "Service: " + val("service"), val("channel") ? "Channel: " + val("channel") : null, "", "– " + val("name")].filter(l => l !== null).join("\n");
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Project inquiry – " + val("service"))}&body=${encodeURIComponent(body)}`;
    hint.textContent = "Your email app should open now. If not, write to " + EMAIL;
  });
})();
