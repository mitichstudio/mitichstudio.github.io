// Mitich Systems AI – 3D brain (plain WebGL, no libraries). Loads its shape only when the section is close.
(() => {
  const host = document.querySelector("[data-brain]");
  if (!host) return;
  const canvas = host.querySelector("canvas");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fail = () => host.classList.add("no-3d");

  new IntersectionObserver((e, o) => {
    if (!e[0].isIntersecting) return;
    o.disconnect();
    const s = document.createElement("script");
    s.src = "brain-data.js"; s.onload = start; s.onerror = fail;
    document.head.append(s);
  }, { rootMargin: "700px" }).observe(host);

  const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

  function start() {
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return fail();

    // ---- shape
    const pos16 = new Int16Array(bytes(BRAIN.p).buffer), fold = bytes(BRAIN.g), idx = new Uint16Array(bytes(BRAIN.i).buffer);
    const n = pos16.length / 3, P = new Float32Array(n * 3), Nn = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {            // the front of the brain looks along x, up is y
      P[i * 3] = pos16[i * 3 + 1] / 23000; P[i * 3 + 1] = pos16[i * 3 + 2] / 23000 - 0.06; P[i * 3 + 2] = pos16[i * 3] / 23000;
    }
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const k of [a, b, c]) { Nn[k] += x; Nn[k + 1] += y; Nn[k + 2] += z; }
    }
    const G = new Float32Array(n); for (let i = 0; i < n; i++) G[i] = fold[i] / 255;

    // ---- programs
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
    const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); const c = {}; return { p, u: (k) => c[k] ?? (c[k] = gl.getUniformLocation(p, k)), a: (k) => gl.getAttribLocation(p, k) }; };
    const CAM = "uniform mat3 R;uniform vec2 S;const float D=5.2;vec4 pj(vec3 q){float w=D-q.z;return vec4(q.xy*S*D,(w-1.5)/7.*w*2.-w,w);}";
    const mesh = prog(`attribute vec3 p,m;attribute float g;varying vec3 vN,vP,vO;varying float vG;${CAM}
      void main(){vec3 q=R*p;vN=R*m;vP=q;vO=p;vG=g;gl_Position=pj(q);}`,
      `precision highp float;varying vec3 vN,vP,vO;varying float vG;uniform float T,B;
      void main(){vec3 n=normalize(vN),v=normalize(vec3(0.,0.,5.2)-vP);if(B>.5)n=-n;
      float nv=clamp(dot(n,v),0.,1.),f=pow(1.-nv,2.4),gr=1.-smoothstep(.22,.62,vG);
      float side=smoothstep(-.9,.9,vP.x);vec3 warm=vec3(1.,.52,.16),cool=vec3(.24,1.,.64),tint=mix(warm,cool,side);
      float w=sin(vO.x*5.-T*1.7+sin(vO.y*4.+T*.6)*1.3+vO.z*3.),run=pow(max(w,0.),6.);
      vec3 l1=normalize(vec3(-.55,.75,.6)),l2=normalize(vec3(.8,.1,.35));
      float d=max(dot(n,l1),0.),s=pow(max(dot(n,normalize(l1+v)),0.),38.),s2=pow(max(dot(n,normalize(l2+v)),0.),22.);
      vec3 steel=vec3(.34,.41,.52)*(.16+.85*d)+vec3(.95,.98,1.)*s*.75+tint*s2*.35;
      vec3 c=steel+tint*f*.75+tint*gr*(.24+1.35*run);
      float txt=(1.-smoothstep(.62,.98,abs(vP.x)))*(1.-smoothstep(.20,.42,abs(vP.y)));
      float a=B>.5?.92:clamp(.34+.55*f+.28*gr+.5*s,0.,1.);
      if(B>.5)c=c*.30+vec3(.006,.012,.022);else a*=mix(1.,.20,txt);
      gl_FragColor=vec4(c*a,a);}`);
    const quad = prog(`attribute vec2 p;varying vec2 t;uniform vec2 S,H;uniform vec2 K;const float D=5.2;void main(){t=p*.5+.5;vec2 q=p*H;float w=D-(q.x*K.x+q.y*K.y);gl_Position=vec4(q*S*D,0.,w);}`,
      `precision mediump float;varying vec2 t;uniform sampler2D I;uniform float T;void main(){vec4 c=texture2D(I,vec2(t.x,1.-t.y));float sw=exp(-pow((t.x+t.y*.18-fract(T*.13)*1.8+.3)*9.,2.));gl_FragColor=vec4(c.rgb*(1.+sw*.55),c.a);}`);
    const dots = prog(`attribute vec4 p;varying vec3 vC;varying float vA;uniform float T,X;${CAM}
      void main(){float k=fract(p.w+T*.055);float r=mix(2.5,.35,k);float a=p.x+k*3.2;vec3 q=vec3(cos(a)*r,p.y*(1.-k)*1.5,sin(a)*r);
      vC=p.z>.5?vec3(.24,1.,.64):vec3(1.,.55,.2);vA=smoothstep(0.,.25,k)*(1.-smoothstep(.75,1.,k));gl_Position=pj(q);gl_PointSize=X*(1.+2.2*fract(p.w*17.))*5.2/(5.2-q.z);}`,
      `precision mediump float;varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),1.8)*vA;gl_FragColor=vec4(vC*a,a*.4);}`);

    const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    const bP = buf(P), bN = buf(Nn), bG = buf(G), bI = buf(idx, gl.ELEMENT_ARRAY_BUFFER), bQ = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    const ND = 190, dd = new Float32Array(ND * 4); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < ND; i++) dd.set([rnd() * 6.283, rnd() * 2 - 1, i % 2, rnd()], i * 4);
    const bD = buf(dd);
    const attr = (pr, k, b, s) => { const l = pr.a(k); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0); };

    // ---- the name inside the brain
    const tex = gl.createTexture();
    const drawName = () => {
      const c = document.createElement("canvas"); c.width = 2048; c.height = 1024; const x = c.getContext("2d");
      x.textAlign = "center"; x.textBaseline = "middle";
      const font = (s) => `900 ${s}px "Avenir Next","Avenir","Segoe UI Black","Segoe UI","Helvetica Neue",Arial,sans-serif`;
      const line = (t, y, want, col) => {
        x.font = font(300); const s = Math.min(330, 300 * want / x.measureText(t).width); x.font = font(s);
        x.shadowColor = "rgba(90,200,255,.95)"; x.shadowBlur = 70; x.fillStyle = "rgba(120,215,255,.9)"; x.fillText(t, 1024, y); x.shadowBlur = 24; x.fillText(t, 1024, y);
        x.shadowBlur = 0; const g = x.createLinearGradient(0, y - s * .4, 0, y + s * .4); g.addColorStop(0, "#fff"); g.addColorStop(1, col); x.fillStyle = g; x.fillText(t, 1024, y);
      };
      line("MITICH", 380, 1180, "#c9dcf5"); line("SYSTEMS AI", 660, 1560, "#c9dcf5");
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    };
    drawName();

    // ---- view: slow turn, follows the pointer or a finger a little
    let mx = 0, my = 0, sx = 0, sy = 0, turn = 0, last = 0, on = false, drag = null, spin = 0;
    host.addEventListener("pointermove", (e) => {
      const r = host.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width * 2 - 1; my = (e.clientY - r.top) / r.height * 2 - 1;
      if (drag !== null) { spin += (e.clientX - drag) * .008; drag = e.clientX; }
    });
    host.addEventListener("pointerdown", (e) => { drag = e.clientX; });
    addEventListener("pointerup", () => { drag = null; });
    host.addEventListener("pointerleave", () => { mx = my = 0; });

    function frame(ms) {
      const t = still ? 6 : ms / 1000, dt = Math.min(.05, t - last || 0); last = t;
      const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      sx += (mx - sx) * .05; sy += (my - sy) * .05; if (!still) turn += dt * .22;
      const fit = Math.min(1 / 1.16, W / H / 1.42), S = [fit * H / W, fit];
      const ry = turn + spin + sx * .35, rx = .16 + sy * .18 + Math.sin(t * .5) * .03, cy = Math.cos(ry), s1 = Math.sin(ry), cx = Math.cos(rx), s2 = Math.sin(rx);
      const R = [cy, s2 * s1, -cx * s1, 0, cx, s2, s1, -s2 * cy, cx * cy];
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(mesh.p); attr(mesh, "p", bP, 3); attr(mesh, "m", bN, 3); attr(mesh, "g", bG, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI);
      gl.uniformMatrix3fv(mesh.u("R"), false, R); gl.uniform2fv(mesh.u("S"), S); gl.uniform1f(mesh.u("T"), t);
      gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(0); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.GEQUAL); // inside: only the far wall
      gl.uniform1f(mesh.u("B"), 1); gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);

      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.useProgram(quad.p); attr(quad, "p", bQ, 2); gl.uniform2fv(quad.u("S"), S); gl.uniform2f(quad.u("H"), 1.02, .51); gl.uniform2f(quad.u("K"), sx * .35, -sy * .25);
      gl.uniform1f(quad.u("T"), t); gl.bindTexture(gl.TEXTURE_2D, tex); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.useProgram(mesh.p); attr(mesh, "p", bP, 3); attr(mesh, "m", bN, 3); attr(mesh, "g", bG, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI);
      gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LEQUAL); gl.cullFace(gl.BACK); gl.uniform1f(mesh.u("B"), 0);
      gl.colorMask(false, false, false, false); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      gl.colorMask(true, true, true, true); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);

      gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.useProgram(dots.p); attr(dots, "p", bD, 4);
      gl.uniformMatrix3fv(dots.u("R"), false, R); gl.uniform2fv(dots.u("S"), S); gl.uniform1f(dots.u("T"), t); gl.uniform1f(dots.u("X"), H / 190);
      gl.drawArrays(gl.POINTS, 0, ND); gl.depthMask(true);
      if (on && !still) requestAnimationFrame(frame);
    }
    host.classList.add("is-3d");
    new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = performance.now() / 1000; requestAnimationFrame(frame); } }).observe(host);
    if (still) addEventListener("resize", () => requestAnimationFrame(frame));
    window.__brain = (ms, a) => { if (a !== undefined) turn = a; frame(ms); };
  }
})();
