"use strict";
// 3D kalendar kao mreža neurona. Dani se penju u spirali od korena ka vrhu (jedan krug je jedna nedelja), događaji su veće ćelije, a impulsi putuju redom.
window.BOJE = { "Mitich Studio": "#9a97f2", "Mitich Logic": "#55c4a4", "Mitich Play": "#f09a60", "Mitich Systems AI": "#efcd6e" };
window.MOZAK = (platno, { godina, mesec, dogadjaji, danas, izabran, pogled, klik }) => {
  const c = platno.getContext("2d"), VIS = 2.7, mirno = !pogled.kretanje, TAU = Math.PI * 2;
  const n = new Date(godina, mesec + 1, 0).getDate(), prvi = (new Date(godina, mesec, 1).getDay() + 6) % 7;
  let s = 7 + mesec * 31 + godina; const sl = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // v je visina od 0 (koren) do 1 (vrh); oblik se širi ka gore i zatvara na vrhu.
  const naLopti = (u, v, r) => { const R = (.5 + .78 * Math.sin(Math.PI * (.06 + v * .8))) * (1 + .05 * Math.sin(u * 3 + v * 9)) * r; return [Math.cos(u) * R, (.5 - v) * VIS, Math.sin(u) * R]; };
  const D = [], E = [], M = [], veze = [];
  for (let d = 1; d <= n; d++) { const k = prvi + d - 1, u = k / 7 * TAU, y = (d - .5) / n; D.push({ d, u, y, p: naLopti(u, y, 1), vik: k % 7 > 4 }); }
  const poDanu = {}; dogadjaji.forEach(e => { const d = +e.datum.slice(8), i = poDanu[d] = (poDanu[d] ?? -1) + 1, b = D[d - 1]; E.push({ e, d, p: naLopti(b.u + i * .3, Math.min(1.04, b.y + .03 + i * .03), 1.36 + i * .07), boja: BOJE[e.grana] }); });
  for (let i = 0; i < 150; i++) { const u = sl() * TAU, y = sl() * 1.02 - .02; M.push({ p: naLopti(u, y, .12 + sl() * .8) }); }
  const raz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const luk = (a, b, k) => [(a[0] + b[0]) / 2 * k, (a[1] + b[1]) / 2 * k, (a[2] + b[2]) / 2 * k];
  const veza = (a, b, k, t, boja) => veze.push({ a, b, m: luk(a.p, b.p, k), t, boja });
  M.forEach((m, i) => [...M.slice(i + 1), ...D].map(x => [raz(m.p, x.p), x]).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([, x]) => veza(m, x, .9 + sl() * .25, 0)));
  D.forEach((d, i) => D[i + 1] && veza(d, D[i + 1], 1.12, 1));
  D.forEach((d, i) => D[i + 7] && veza(d, D[i + 7], 1.06, 4));
  const koren = { p: [0, VIS * .62, 0] }; D.slice(0, 7).forEach(d => veza(koren, d, .55, 5));
  E.forEach(e => veza(D[e.d - 1], e, 1, 2, e.boja));
  const lanac = []; for (const g in BOJE) { const x = E.filter(e => e.e.grana === g); x.forEach((e, i) => x[i + 1] && lanac.push([e, x[i + 1]])); }
  E.forEach(e => { const o = E.find(x => x.e.id === e.e.veza); if (o && !lanac.some(l => l[0] === o && l[1] === e)) lanac.push([o, e]); });
  lanac.forEach(([a, b]) => veza(a, b, raz(a.p, b.p) > 1.4 ? .45 : 1.12, 3, b.boja));

  const slike = {}; const celija = boja => slike[boja] ||= (() => { const k = document.createElement("canvas"); k.width = k.height = 128; const x = k.getContext("2d");
    let g = x.createRadialGradient(64, 64, 20, 64, 64, 64); g.addColorStop(0, boja + "66"); g.addColorStop(1, boja + "00"); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    g = x.createRadialGradient(53, 50, 3, 64, 64, 34); g.addColorStop(0, "#fff"); g.addColorStop(.3, boja); g.addColorStop(1, "#1a1c2a"); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 33, 0, TAU); x.fill(); return k; })();
  let w = 0, h = 0, S = 1, visina = 1, rast = 1, cy, sy, cp, sp;
  const proj = p => { const P = (VIS / 2 + (p[1] - VIS / 2) * rast) * visina, x = p[0] * cy - p[2] * sy, z = p[0] * sy + p[2] * cy, y = P * cp - z * sp, q = P * sp + z * cp, f = 3.7 / (3.7 - q); return { x: w / 2 + x * S * f, y: h * (w < 560 ? .55 : .5) + y * S * f, z: q, f }; };
  const jac = z => Math.max(.3, Math.min(1, .68 + z * .38));
  const tacka = (v, t) => { const a = 1 - t, A = v.A, B = v.B, C = v.C; return [a * a * A.x + 2 * a * t * C.x + t * t * B.x, a * a * A.y + 2 * a * t * C.y + t * t * B.y]; };
  function impuls(v, t, boja, vel) { for (let i = 0; i < 6; i++) { const u = t - i * .035 / Math.max(.4, v.du); if (u < 0) break; const [x, y] = tacka(v, u); c.globalAlpha = (1 - i / 6) * jac(v.C.z); c.fillStyle = i ? boja : "#fff"; c.beginPath(); c.arc(x, y, vel * (1 - i * .11), 0, TAU); c.fill(); } }

  function crtaj(T) {
    const o = Math.min(devicePixelRatio || 1, 2), W = platno.clientWidth, H = platno.clientHeight;
    if (W !== w || H !== h || platno.width !== Math.round(W * o)) { w = W; h = H; platno.width = Math.round(W * o); platno.height = Math.round(H * o); }
    visina = w < 560 ? 1.25 : 1; S = Math.min(w / (w < 560 ? 4.5 : 3.75), h / (4.6 * visina)) * pogled.zum; cy = Math.cos(pogled.u); sy = Math.sin(pogled.u); cp = Math.cos(pogled.n); sp = Math.sin(pogled.n);
    c.setTransform(o, 0, 0, o, 0, 0); c.globalAlpha = 1;
    const g = c.createRadialGradient(w / 2, h * .5, 10, w / 2, h * .5, Math.max(w, h) * .7); g.addColorStop(0, "#2b2e4a"); g.addColorStop(1, "#0d0f17"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (!mirno && pogled.rastao !== kljuc) { t0 ||= T; const k = Math.min(1, (T - t0) / 1700); rast = 1 - (1 - k) ** 3; if (k === 1) pogled.rastao = kljuc; } else rast = 1;
    // Osnova ispod korena, da se vidi dubina.
    for (let i = 3; i; i--) { c.beginPath(); for (let k = 0; k <= 48; k++) { const q = proj([Math.cos(k / 48 * TAU) * i * .42, VIS * .62, Math.sin(k / 48 * TAU) * i * .42]); k ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.globalAlpha = .2; c.fillStyle = "#6f73b0"; c.fill(); c.globalAlpha = .35; c.strokeStyle = "#a9afc6"; c.lineWidth = 1; c.stroke(); }
    koren.s = proj(koren.p); koren.sjaj = 0; [...D, ...E, ...M].forEach(x => { x.s = proj(x.p); x.sjaj = 0; });
    const lan = veze.filter(v => v.t === 1), hod = (T / 420) % (n - 1);
    for (const v of veze) { v.A = v.a.s; v.B = v.b.s; v.C = proj(v.m); v.du = Math.hypot(v.A.x - v.B.x, v.A.y - v.B.y) / 100;
      c.globalAlpha = jac((v.A.z + v.B.z) / 2) * [.36, .95, 1, .95, .3, .7][v.t]; c.strokeStyle = v.boja || (v.t ? "#a9afc6" : "#8d93c8"); c.lineWidth = [.8, 2, 2, 2.2, 1, 1.6][v.t];
      c.beginPath(); c.moveTo(v.A.x, v.A.y); c.quadraticCurveTo(v.C.x, v.C.y, v.B.x, v.B.y); c.stroke(); }
    if (!mirno) {
      for (let k = 0; k < 3; k++) { const x = (hod + k * (n - 1) / 3) % (n - 1), i = Math.floor(x); impuls(lan[i], x - i, "#dfe3f2", 2.4); D[i].sjaj = Math.max(D[i].sjaj, 1 - (x - i)); D[i + 1].sjaj = Math.max(D[i + 1].sjaj, x - i); }
      veze.forEach((v, i) => { if (v.t < 2) return; if (v.t > 3) { const t = (T / 1500 + i * .61) % 4; if (t < 1) impuls(v, t, "#b9bff0", 1.7); return; } const t = (T / 2600 + i * .37) % 1.5; if (t < 1) { impuls(v, t, v.boja, v.t === 3 ? 3.4 : 2.2); v.b.sjaj = Math.max(v.b.sjaj, (t - .75) * 4); } else v.b.sjaj = Math.max(v.b.sjaj, 1 - (t - 1) * 2); });
      M.forEach((m, i) => { m.sjaj = Math.max(0, Math.sin(T / 900 + i * 2.4)) ** 6; });
    }
    const vel = Math.max(.8, Math.min(1.25, S / 170));
    [...M, ...D, ...E].sort((a, b) => a.s.z - b.s.z).forEach(x => { const q = x.s;
      if (!x.d) { c.globalAlpha = jac(q.z) * (.55 + x.sjaj * .45); c.fillStyle = "#c3c9de"; c.beginPath(); c.arc(q.x, q.y, (1.7 + x.sjaj * 1.6) * q.f, 0, TAU); c.fill(); return; }
      const r = (x.e ? 15 : 10) * vel * q.f * (1 + x.sjaj * .14) * 1.95; x.r = r / 1.95; c.globalAlpha = jac(q.z) + x.sjaj * .15;
      c.drawImage(celija(x.e ? x.boja : x.vik ? "#6d7390" : "#a0a7c0"), q.x - r, q.y - r, r * 2, r * 2);
      const dan = !x.e && `${godina}-${String(mesec + 1).padStart(2, "0")}-${String(x.d).padStart(2, "0")}`;
      if (dan && (dan === danas || dan === izabran)) { c.globalAlpha = Math.max(.6, jac(q.z)); c.strokeStyle = dan === izabran ? "#fff" : "#efcd6e"; c.lineWidth = 2.4; c.beginPath(); c.arc(q.x, q.y, x.r + 4, 0, TAU); c.stroke(); } });
    // Natpisi: prvo ono što je najbliže, a ono što bi se preklopilo se preskače.
    const zauzeto = []; c.textBaseline = "middle"; c.lineJoin = "round"; c.strokeStyle = "#0d0f17"; c.lineWidth = 4;
    const natpis = (t, x, y, font, boja, a, razmak) => { c.font = font; const m = c.measureText(t).width; if (x + m > w - 8) x -= m + 2 * razmak; if (x < 8) return; const k = [x - 3, y - 10, x + m + 3, y + 10];
      if (zauzeto.some(z => k[0] < z[2] && k[2] > z[0] && k[1] < z[3] && k[3] > z[1])) return; zauzeto.push(k); c.globalAlpha = a; c.strokeText(t, x, y); c.fillStyle = boja; c.fillText(t, x, y); };
    const blizu = a => a.filter(x => x.s.z > -.75).sort((a, b) => b.s.z - a.s.z);
    [...D, ...E].forEach(x => zauzeto.push([x.s.x - x.r * .7, x.s.y - x.r * .7, x.s.x + x.r * .7, x.s.y + x.r * .7]));
    blizu(E).forEach(x => { let t = x.e.naslov; const m = w < 560 ? 20 : 34; if (t.length > m) t = t.slice(0, m - 1).trimEnd() + "…"; natpis(t, x.s.x + x.r + 7, x.s.y, "600 14px 'Segoe UI',system-ui,sans-serif", "#fff", Math.min(1, jac(x.s.z) + .25), x.r + 7); });
    c.textAlign = "center"; D.forEach(x => { c.globalAlpha = Math.min(1, jac(x.s.z) + .1); c.font = `700 ${Math.round(11.5 * vel * x.s.f)}px 'Segoe UI',system-ui,sans-serif`; c.lineWidth = 3; c.strokeText(x.d, x.s.x, x.s.y + .5); c.fillStyle = "#fff"; c.fillText(x.d, x.s.x, x.s.y + .5); }); c.textAlign = "left"; c.globalAlpha = 1;
  }

  const kljuc = `${godina}-${mesec}`; let t0 = 0, vuce = null, pre = 0, ide = false;
  const petlja = T => { if (!platno.isConnected) { ide = false; return; } requestAnimationFrame(petlja); if (T - pre < 30 || document.hidden) return; if (!vuce && !izabran) pogled.u += Math.min(60, T - pre) * .00012; pre = T; crtaj(T); };
  const osvezi = () => mirno && crtaj(0);
  platno.addEventListener("pointerdown", e => { vuce = { x: e.clientX, y: e.clientY, u: pogled.u, n: pogled.n, d: 0 }; platno.setPointerCapture(e.pointerId); });
  platno.addEventListener("pointermove", e => { if (!vuce) return; const x = e.clientX - vuce.x, y = e.clientY - vuce.y; vuce.d = Math.max(vuce.d, Math.hypot(x, y)); pogled.u = vuce.u - x * .008; if (e.pointerType === "mouse") pogled.n = Math.max(-.9, Math.min(.9, vuce.n + y * .006)); osvezi(); });
  platno.addEventListener("pointercancel", () => { vuce = null; });
  platno.addEventListener("pointerup", e => { const v = vuce; vuce = null; if (!v || v.d > 6) return; const k = platno.getBoundingClientRect(), x = (e.clientX - k.left) * w / k.width, y = (e.clientY - k.top) * h / k.height;
    const m = [...D, ...E].filter(a => Math.hypot(a.s.x - x, a.s.y - y) < Math.max(20, a.r + 5)).sort((a, b) => b.s.z - a.s.z)[0]; if (m) klik(m.d); });
  addEventListener("resize", function f() { if (!platno.isConnected) return removeEventListener("resize", f); osvezi(); });
  requestAnimationFrame(T => { crtaj(T); if (!mirno && !ide) { ide = true; requestAnimationFrame(petlja); } });
  return { zum(k) { pogled.zum = Math.max(.7, Math.min(1.8, pogled.zum * k)); osvezi(); } };
};
