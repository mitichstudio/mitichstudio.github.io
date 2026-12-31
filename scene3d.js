// Mitich Systems AI - the 3D world behind each page. A rendered picture + its distance map, moved in WebGL, and somebody who jumps out of it.
"use strict";
(() => {
  const root = document.querySelector(".s3"); if (!root) return;
  const calmed = matchMedia("(prefers-reduced-motion: reduce)").matches, name = root.dataset.s3, D = JSON.parse(root.dataset.info), still = root.querySelector(".s3__pic"), pic = root.querySelector(".s3__pic2"), cv = root.querySelector(".s3__gl"), fx = root.querySelector(".s3__fx"), veil = root.querySelector(".s3__veil"), img = root.querySelector(".s3__bg"), hero = document.querySelector(".hero3");
  const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), BASE = "assets/3d/";
  let W = 0, H = 0, k = "L", I = D.L, R = { x: 0, y: 0, w: 1, h: 1 }, mx = 0, my = 0, tx = 0, ty = 0, sc = 0, gl = null, G = null, live = true;
  // ---- where the picture lies on the screen: it always covers it, and its hero stays in sight
  function fit() {
    const w = root.clientWidth, h = root.clientHeight, nk = w / h < 0.9 ? "P" : "L"; if (!w || !h) return;
    const ch = nk !== k || !W; W = w; H = h; k = nk; I = D[k]; const s = Math.max(W / I.w, H / I.h) * 1.045, rw = I.w * s, rh = I.h * s, f = k === "L" ? 0.7 : 0.5;
    R = { x: lim(W * f - rw * I.fx, W - rw * 0.985, -rw * 0.015), y: k === "L" ? (H - rh) * 0.62 : (H - rh) * 0.2, w: rw, h: rh };
    pic.style.cssText = still.style.cssText = `left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;--u:${R.w * (I.front ? I.front[2] - I.front[0] : 0.5)}px`; root.dataset.k = k; place();
    const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(W * d); cv.height = Math.round(H * d); fx.width = Math.round(W * d); fx.height = Math.round(H * d); if (ch) { img.src = BASE + name + "_" + k + ".jpg"; if (gl) load(); } draw();
  }
  const pc = (v) => (v * 100).toFixed(3) + "%", rect = (e, b) => { e.style.left = pc(b[0]); e.style.top = pc(b[1]); e.style.width = pc(b[2] - b[0]); e.style.height = pc(b[3] - b[1]); };
  function place() {
    const fr = pic.querySelector(".s3__front"), cl = pic.querySelector(".s3__clip"), put = (e, u) => { if (!e.style.backgroundImage.includes(u)) e.style.backgroundImage = `url(${BASE + u})`; };
    if (fr) { rect(fr, I.front); put(fr, name + "_" + k + "_front.webp"); const cut = I.front[1] + (I.front[3] - I.front[1]) * 0.5; cl.style.height = pc(cut); cl.style.setProperty("--fx", pc(I.front[0])); }
    pic.querySelectorAll("[data-key]").forEach((e, i) => { rect(e, I.keys[i]); put(e, name + "_" + k + "_key" + i + ".webp"); const b = I.keys[i], s = I.slots[i]; e.style.setProperty("--dx", ((s[0] - (b[0] + b[2]) / 2) / (b[2] - b[0])) * 100 + "%"); e.style.setProperty("--dy", ((s[1] - (b[1] + b[3]) / 2) / (b[3] - b[1])) * 100 + "%"); });
    const p = pic.querySelector(".pip"); if (p) { const c = I.front[1] + (I.front[3] - I.front[1]) * 0.5, b = I.pip; p.style.left = pc(b[0]); p.style.width = pc(b[2] - b[0]); p.style.top = pc(b[1] / c); p.style.height = pc((b[3] - b[1]) / c); put(p, name + "_" + k + "_pip.webp"); }
    const bu = pic.querySelector(".say"); if (bu) { const x = R.x + I.say[0] * R.w, half = Math.min(bu.offsetWidth / 2 + 14, W / 2); bu.style.left = lim(x, half, W - half - (H < 500 && W > H ? 76 : 0)) - R.x + "px"; bu.style.top = Math.max(I.say[1] * R.h, (H < 500 && W > H ? 8 : 74) - R.y + bu.offsetHeight) + "px"; bu.style.setProperty("--tip", lim(50 + ((x - lim(x, half, W - half)) / bu.offsetWidth) * 100, 14, 86) + "%"); }
  }
  // ---- the picture gets its depth back
  const VS = "attribute vec2 p;varying vec2 t;void main(){t=p*.5+.5;t.y=1.-t.y;gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;varying vec2 t;uniform sampler2D A,B;uniform vec4 R;uniform vec2 S,O;uniform float T,F,K;
    float h1(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
    vec3 burst(vec2 p,float n){float id=floor(T*.42+n*.37),q=fract(T*.42+n*.37);vec2 c=vec2(mix(.06,.25,h1(vec2(id,n))),mix(.13,.30,h1(vec2(n,id+3.))));vec2 d=(p-c)*vec2(1.78,1.);float r=length(d),a=atan(d.y,d.x),e=1.-exp(-q*5.);
      float ray=pow(abs(cos(a*9.+id)),14.);float ring=smoothstep(.11*e+.004,.11*e-.02,r)*smoothstep(.11*e-.075,.11*e,r);vec3 col=h1(vec2(id,7.))>.5?vec3(1.,.62,.22):h1(vec2(id,9.))>.5?vec3(1.,.32,.30):vec3(.45,.75,1.);return col*(ray*ring*2.2+.10*exp(-r*22.))*pow(1.-q,1.4);}
    void main(){vec2 u=(t*S-R.xy)/R.zw,p=u;for(int i=0;i<9;i++){float d=texture2D(B,p).r;p=mix(p,u-O*(d-F),.72);}
      vec3 c=texture2D(A,p).rgb;float d=texture2D(B,p).r,l=dot(c,vec3(.3,.6,.1));
      float w=smoothstep(.55,.8,l)*step(p.y,.22);c*=1.+w*.13*sin(T*2.1+p.x*58.)*sin(T*.9+p.x*21.);
      if(K>.5&&d<.158&&p.x<.32&&p.y<.7)c+=burst(p,0.)+burst(p,1.)+burst(p,2.);
      gl_FragColor=vec4(c,1.);}`;
  function webgl() {
    gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" }); if (!gl) return;
    try {
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); gl.useProgram(p); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      G = { u: {}, tex: [gl.createTexture(), gl.createTexture()], ok: false }; for (const n of ["A", "B", "R", "S", "O", "T", "F", "K"]) G.u[n] = gl.getUniformLocation(p, n); gl.uniform1i(G.u.A, 0); gl.uniform1i(G.u.B, 1);
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); gl = null; root.classList.remove("is-3d"); }); load();
    } catch (e) { console.warn(e); gl = null; }
  }
  const get = (u) => new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = u; });
  async function load() {
    const want = k; try { const L = await Promise.all([get(`${BASE}${name}_${want}.jpg`), get(`${BASE}${name}_${want}_dub.png`)]); if (want !== k || !gl) return;
      L.forEach((m, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, G.tex[i]); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, m); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }); G.ok = true; draw(); root.classList.add("is-3d"); } catch { /* the still picture stays */ }
  }
  function draw() { if (!gl || !G || !G.ok) return; const u = G.u; gl.viewport(0, 0, cv.width, cv.height); gl.uniform4f(u.R, R.x, R.y, R.w, R.h); gl.uniform2f(u.S, W, H); const a = k === "L" ? 0.05 : 0.07; gl.uniform2f(u.O, mx * a, (my * 0.6 + sc * 0.9) * a); gl.uniform1f(u.T, performance.now() / 1000); gl.uniform1f(u.F, I.d); gl.uniform1f(u.K, name === "systems" && k === "L" ? 1 : 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  // ---- things in the air: gold dust, confetti, sparks
  const c2 = fx.getContext("2d"), rnd = (a, b) => a + Math.random() * (b - a), COL = { systems: ["#ffd98a", "#ffc04d", "#fff1cf"], studio: ["#ffb13b", "#ff5a4a", "#2fb7ac", "#f6ead0", "#8a6bff"], logic: ["#8ff0be", "#e9dfc3", "#45c98a"] }[name]; let P = [];
  const mote = (any) => (name === "studio" ? { x: rnd(0, 1), y: any ? rnd(-0.1, 1) : -0.05, vx: rnd(-0.01, 0.01), vy: rnd(0.035, 0.08), s: rnd(5, 10), a: rnd(0, 6), va: rnd(-2.5, 2.5), c: COL[(Math.random() * 5) | 0], q: 1 } : { x: rnd(0, 1), y: any ? rnd(0, 1) : 1.04, vx: rnd(-0.008, 0.008), vy: -rnd(0.008, 0.028), s: rnd(1.2, 2.9), a: rnd(0, 6), va: rnd(0.6, 1.8), c: COL[(Math.random() * 3) | 0] });
  function boom(x, y, n) { if (calmed) return; for (let i = 0; i < n; i++) { const a = rnd(-2.6, -0.54), v = rnd(0.25, 0.95); P.push({ x, y, vx: (Math.cos(a) * v * H) / W, vy: Math.sin(a) * v, g: 0.95, s: name === "studio" ? rnd(6, 12) : rnd(3, 6.5), a: rnd(0, 6), va: rnd(-9, 9), c: COL[(Math.random() * COL.length) | 0], q: 1, life: rnd(1.1, 2.3) }); } }
  function air(dt) {
    const d = fx.width / W; c2.setTransform(d, 0, 0, d, 0, 0); c2.clearRect(0, 0, W, H);
    P = P.filter((o) => { if (o.g) { o.vy += o.g * dt; o.life -= dt; o.vx *= 1 - dt * 0.9; } o.x += o.vx * dt + (o.q && !o.g ? Math.sin(o.a) * 0.0004 : 0); o.y += o.vy * dt; o.a += o.va * dt; if (!o.g && (o.y > 1.08 || o.y < -0.12)) Object.assign(o, mote(false)); return !o.g || (o.life > 0 && o.y < 1.1); });
    for (const o of P) { const x = o.x * W + mx * o.s * 1.6, y = o.y * H; c2.fillStyle = o.c; if (o.q) { c2.globalAlpha = o.g ? lim(o.life * 2) : 0.9; c2.save(); c2.translate(x, y); c2.rotate(o.a * 0.6); c2.scale(1, Math.cos(o.a * 1.3)); c2.fillRect(-o.s / 2, -o.s / 3, o.s, o.s * 0.66); c2.restore(); } else { c2.globalAlpha = 0.18 + 0.42 * Math.abs(Math.sin(o.a)); c2.beginPath(); c2.arc(x, y, o.s, 0, 7); c2.fill(); } } c2.globalAlpha = 1;
  }
  // ---- the jump
  const saying = root.querySelector(".say"), word = saying && saying.querySelector("b"), party = new Date() < new Date(2027, 1, 1), TXT = party ? "HAPPY NEW YEAR!" : "HELLO!"; let tm = [];
  if (word) { saying.setAttribute("aria-label", TXT); word.innerHTML = party ? "HAPPY<br>NEW YEAR!" : TXT; if (!party) root.classList.add("is-plain"); }
  const later = (f, t) => tm.push(setTimeout(f, t));
  function jump() {
    tm.forEach(clearTimeout); tm = []; root.classList.remove("go", "talk"); void root.offsetWidth; const at = I.pop, x = (R.x + at[0] * R.w) / W, y = (R.y + at[1] * R.h) / H;
    if (calmed) { root.classList.add("go", "talk"); return; }
    root.classList.add("go"); later(() => boom(x, y, W < 700 ? 34 : 64), name === "systems" ? 260 : 120); later(() => { place(); root.classList.add("talk"); if (name === "logic") type(); }, { systems: 1150, studio: 1500, logic: 1450 }[name]);
  }
  function type() { const full = word.innerHTML; saying.style.minWidth = saying.offsetWidth + "px"; saying.style.minHeight = saying.offsetHeight + "px"; const L = full.split("<br>"); let n = 0; const all = L.join("").length, step = () => { n++; let q = n; word.innerHTML = L.map((l) => { const s = l.slice(0, Math.max(0, q)); q -= l.length; return s; }).join("<br>"); if (n < all) later(step, 75); }; word.innerHTML = ""; step(); }
  document.querySelectorAll(".hi").forEach((b) => (b.onclick = jump));
  // ---- time
  addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; } }, { passive: true });
  const scrolled = () => { const s = scrollY / (innerHeight || 1); sc = lim(s, 0, 3); veil.style.opacity = lim((s - 0.25) / 0.6) * 0.92; pic.style.opacity = fx.style.opacity = 1 - lim((s - 0.3) / 0.45); root.classList.toggle("far", s > 0.75); still.style.transform = pic.style.transform = `translate3d(0,${-lim(s) * 7}%,0)`; }; addEventListener("scroll", scrolled, { passive: true });
  let last = 0, lx = 9, ls = 9, slow = 0;
  function loop(now) {
    requestAnimationFrame(loop); if (document.hidden) return; const far = scrollY > innerHeight * 1.1; if (now - last < (far ? 60 : 15)) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const auto = matchMedia("(hover: none)").matches; if (auto) { tx = Math.sin(now / 2600) * 0.75; ty = Math.cos(now / 3400) * 0.5; } mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    if (far && Math.abs(mx - lx) < 0.003 && sc === ls) return; lx = mx; ls = sc; const y0 = R.y; R.y = y0 - lim(sc) * 0.07 * R.h; draw(); R.y = y0; if (!far) air(dt);
  }
  document.documentElement.classList.add("has3"); fit(); addEventListener("resize", fit); scrolled(); webgl();
  const front = [...(D[k].files || [])].map((f) => get(BASE + name + "_" + k + "_" + f).catch(() => 0)); if (name === "studio") front.push(...["mitch", "kasikara", "valdez", "mac"].map((n) => get(BASE + n + ".webp").catch(() => 0)));
  Promise.race([Promise.all(front), new Promise((r) => setTimeout(r, 6000))]).then(() => { root.classList.add("ready"); setTimeout(jump, 700); });
  if (!calmed) { for (let i = 0; i < (innerWidth < 700 ? 18 : 34); i++) P.push(mote(true)); requestAnimationFrame(loop); }
})();
