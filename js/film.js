// The opening film. A playhead P (0 to 132) drives one continuous WebGL shot list; P comes from the scroll position.
class Film {
  constructor(cv, opt = {}) {
    this.cv = cv; this.opt = opt; this.ready = false; this.scale = 1; this.t0 = performance.now(); this.slow = 0;
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
    if (!gl) throw new Error('no webgl2');
    this.mobile = Math.min(screen.width, screen.height) < 820 || /iPhone|iPad|Android/i.test(navigator.userAgent);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.pr = {}; for (const k in SH) this.pr[k] = this.prog(VERT, SH[k]);
    this.pr.ember = this.prog(EMBER_V, EMBER_F); this.pr.dust = this.prog(DUST_V, DUST_F);
    this.tex = {}; this.vid = {}; this.seq = {}; this.kA = 1024 / 1088; this.kB = 1600 / 880;
    this.dummy = this.mk(1, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    this.fb = [this.target(), this.target()];
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
  }
  prog(v, f) {
    const g = this.gl, p = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) {
      const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o);
      if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o));
      g.attachShader(p, o);
    }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
    const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name] = [g.getUniformLocation(p, a.name), a.type]; }
    return { p, u };
  }
  mk() {
    const g = this.gl, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
    for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
    return t;
  }
  target() { return { t: this.mk(), f: this.gl.createFramebuffer(), w: 0, h: 0 }; }
  size() {
    const cw = this.cv.clientWidth || innerWidth, ch = this.cv.clientHeight || innerHeight;
    const cap = this.mobile ? 1100 * 700 : 1920 * 1080, d = Math.min(devicePixelRatio || 1, 2);
    const k = Math.min(d, Math.sqrt(cap / (cw * ch))) * this.scale, w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k));
    if (this.cv.width !== w || this.cv.height !== h) {
      this.cv.width = w; this.cv.height = h; const g = this.gl;
      for (const T of this.fb) {
        g.bindTexture(g.TEXTURE_2D, T.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
        g.bindFramebuffer(g.FRAMEBUFFER, T.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, T.t, 0);
      }
    }
    this.W = w; this.H = h; this.asp = w / h;
  }
  // ----- loading -----
  async load(onp) {
    const A = 'assets/', imgs = ['sat_far.jpg', 'sat_near.jpg', 'aerial.jpg', 'bridge.jpg', 'bridge_d.webp', 'street.jpg', 'street_d.webp', 'lst.png'];
    const range = (d, n) => Array.from({ length: n }, (_, i) => `${A}seq/${d}/${String(i).padStart(3, '0')}.webp`);
    this.seq = { sun: { f: range('sun', 46) }, man: { f: range('man', 86) }, mand: { f: range('mand', 20) } };
    const jobs = [...imgs.map(n => async () => { this.tex[n.split('.')[0]] = this.img(await this.bmp(A + 'img/' + n), true); })];
    for (const k in this.seq) { const q = this.seq[k]; q.b = []; q.c = new Map(); q.t = this.mk(); q.cur = -1; jobs.push(async () => { const L = await (await this.blob(`${A}seq/${k}.json`)).text(); JSON.parse(L).forEach((b, i) => { const r = atob(b), n = new Uint8Array(r.length); for (let j = 0; j < n.length; j++) n[j] = r.charCodeAt(j); q.b[i] = new Blob([n], { type: 'image/webp' }); }); }); }
    let done = 0; const tot = jobs.length + 2; const step = () => onp && onp(++done / tot);
    const run = async () => { while (jobs.length) { await jobs.shift()(); step(); } };
    // the clips stream on their own; they are needed later in the film
    for (const [k, mip] of [['loom', 1], ['spread', 1], ['billow', 0], ['smoke', 0]]) this.video(k, `${A}video/${k}.mp4`, mip);
    await Promise.all(Array.from({ length: 8 }, run));
    await this.frame('sun', 0); step(); await this.frame('man', 85); step(); this.ready = true;
  }
  async blob(u) { const r = await fetch(u); if (!r.ok) throw new Error('Could not load ' + u); return r.blob(); }
  async bmp(u) { return createImageBitmap(await this.blob(u), { colorSpaceConversion: 'none' }); }
  img(b, mip) {
    const g = this.gl, t = this.mk(); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, 0);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b);
    if (mip) { g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); }
    b.close && b.close(); return t;
  }
  frame(k, i) {              // decode one still of a sequence, keep a small window around it
    const q = this.seq[k]; i = Math.max(0, Math.min(q.f.length - 1, i));
    if (!q.c.has(i) && q.b[i]) {
      const p = createImageBitmap(q.b[i]).then(b => { p.b = b; return b; }); q.c.set(i, p);
      if (q.c.size > 14) { let far = -1, fd = -1; for (const j of q.c.keys()) { const d = Math.abs(j - i); if (d > fd && j !== q.cur) { fd = d; far = j; } } const o = q.c.get(far); if (o && o.b) { o.b.close(); q.c.delete(far); } }
    }
    return q.c.get(i);
  }
  useSeq(k, x) {
    const q = this.seq[k], i = Math.max(0, Math.min(q.f.length - 1, Math.round(x))), g = this.gl;
    if (q.cur !== i) {
      let p = this.frame(k, i), j = i;
      if (!(p && p.b)) for (let d = 1; d < 9; d++) { const a = q.c.get(i - d), b = q.c.get(i + d); if (a && a.b) { p = a; j = i - d; break; } if (b && b.b) { p = b; j = i + d; break; } }
      if (p && p.b && q.cur !== j) { g.bindTexture(g.TEXTURE_2D, q.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, p.b); q.cur = j; }
      const dir = i > (q.last ?? i) ? 1 : -1; q.last = i; for (let d = 1; d < 4; d++) this.frame(k, i + d * dir); this.frame(k, i - dir);
    }
    return q.t;
  }
  video(k, src, mip) {
    const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto' });
    this.blob(src).then(b => { v.src = URL.createObjectURL(b.type.startsWith('video') ? b : new Blob([b], { type: 'video/mp4' })); }).catch(e => console.warn(e.message));   // from memory: never waits on the network mid-film
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); this.vid[k] = { v, mip, t: this.mk(), last: -1, on: 0 };
  }
  useVid(k) {
    const q = this.vid[k], g = this.gl, v = q.v; q.on = this.fn;
    if (v.paused && v.src && !this.still) v.play().catch(() => {});
    if (v.readyState >= 2 && v.currentTime !== q.last) {
      q.last = v.currentTime; g.bindTexture(g.TEXTURE_2D, q.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, v);
      if (q.mip) { g.generateMipmap(g.TEXTURE_2D); if (!q.m) { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); q.m = 1; } }
      q.ok = 1;
    }
    return q.ok ? q.t : this.dummy;
  }
  // ----- drawing -----
  run(name, U, mode, count) {
    const g = this.gl, P = this.pr[name]; g.useProgram(P.p); let n = 0; U = { uRes: [this.W, this.H], uT: this.T, ...U };
    for (const k in P.u) {
      const [l, t] = P.u[k]; let v = U[k];
      if (t === g.SAMPLER_2D) { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, v || this.dummy); g.uniform1i(l, n++); }
      else if (t === g.FLOAT) g.uniform1f(l, v || 0); else if (t === g.FLOAT_VEC2) g.uniform2fv(l, v || [0, 0]); else if (t === g.FLOAT_VEC3) g.uniform3fv(l, v || [0, 0, 0]); else g.uniform4fv(l, v || [0, 0, 0, 0]);
    }
    g.activeTexture(g.TEXTURE0); mode === 'pts' ? g.drawArrays(g.POINTS, 0, count) : g.drawArrays(g.TRIANGLES, 0, 3);
  }
  ext(a, z) { const s = this.asp; return s > a ? [1 / z, a / s / z] : [s / a / z, 1 / z]; }
  cam(a, x, y, z) { const t = this.still ? 0 : this.T; x += Math.sin(t * .31) * .0022 + Math.sin(t * .73) * .0008; y += Math.sin(t * .23 + 1) * .0018; z *= 1.006; const e = this.ext(a, z), c = (v, h) => h >= .5 ? .5 : Math.max(h, Math.min(1 - h, v)); return { uC: [c(x, e[0] / 2), c(y, e[1] / 2)], uE: e }; }
  scr(c, x, y) { return [(x - c.uC[0]) / c.uE[0] + .5, (y - c.uC[1]) / c.uE[1] + .5]; }
  render(p, now) {
    if (!this.ready) return null; const g = this.gl; this.fn = (this.fn || 0) + 1; this.size(); this.T = ((now - this.t0) / 1000) % 600; this.P = p;
    const S = this.shots(p); let act = S.filter(s => p >= s.a && p <= s.b); if (!act.length) act = [S[p < S[0].a ? 0 : S.length - 1]]; act = act.slice(0, 2);
    act.forEach((s, i) => { g.bindFramebuffer(g.FRAMEBUFFER, this.fb[i].f); g.viewport(0, 0, this.W, this.H); g.disable(g.BLEND); s.draw(); });
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.W, this.H); g.disable(g.BLEND);
    let mix = 0, mode = 0; if (act.length > 1) { const [x, y] = act; mix = (p - y.a) / (x.b - y.a); mode = y.m || 0; }
    const f = this.fx(p); this.ringPos = f.ring;
    this.run('post', { uA: this.fb[0].t, uB: act[1] ? this.fb[1].t : null, uS: mix || f.ray ? this.useVid('smoke') : null, uMix: mix, uMode: mode, uBlack: f.black, uShim: f.shim, uRay: f.ray, uRayP: f.rayp, uRayW: f.rayw, uGrain: .045 });
    if (f.ember > 0) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); this.run('ember', { uAmt: f.ember, uPx: this.H / 420, uWind: .22, uSrc: f.src || [.5, 0] }, 'pts', this.mobile ? 260 : 620); g.disable(g.BLEND); }
    for (const k in this.vid) { const q = this.vid[k]; if (!q.v.paused && this.fn - q.on > 40) q.v.pause(); }
    return f;
  }
  pause() { for (const k in this.vid) this.vid[k].v.pause(); }

  // ----- the shot list -----
  shots(p) {
    const T = this.tex, wide = this.asp > 1, me = this, P = p;
    return [
      { a: 0, b: 17, draw() {                                        // the sun goes down over the rooftops
        const z = K([[0, 2.05], [5, 1.9], [11, 1.0], [13, 1.02], [17, 3.4]], p), x = K([[0, .655], [5, .655], [11, .56], [13, .56], [17, .64]], p), y = K([[0, .50], [5, .52], [11, .55], [17, .66]], p);
        const c = me.cam(16 / 9, x, y, wide ? z : z * .8);
        me.run('sun', { ...c, uA: me.useSeq('sun', K([[0, 0], [5, 1], [13, 22], [17, 26]], p)), uND: K([[0, 1], [4, .96], [10, 0]], p), uBloom: K([[0, 0], [12, .05], [17, 1.25]], p) }); } },
      { a: 14, b: 40, m: 1, draw() {                                 // from orbit down to the river
        me.run('descent', { uA: T.sat_far, uB: T.sat_near, uD: T.aerial, uS: me.useVid('smoke'), uW: Math.exp(K([[14, Math.log(92000)], [17, Math.log(74000)], [33, Math.log(395)], [40, Math.log(270)]], p, 1)),
          uHaze: K([[14, .5], [18, .10], [23, .16], [27, .75], [29.6, 1.15], [30.8, 1.1], [33.5, .06], [36, .02], [40, .3]], p), uAer: K([[29.7, 0], [30.7, 1]], p) }); } },
      { a: 36, b: 55, m: 0, draw() { me.run('scene', me.bridgeDay(p)); } },
      { a: 51, b: 66.5, m: 0, draw() { me.run('scene', me.street(p)); } },
      { a: 63.5, b: 90, m: 2, draw() { me.run('scene', me.man(p)); } },
      { a: 87, b: 110, m: 2, draw() { me.run('scene', me.rise(p - 5)); } },
      { a: 106.5, b: 124.5, m: 2, draw() { me.run('scene', me.city(p - 5)); if (p > 119.5) me.dust(p - 5); } },
      { a: 123, b: 300, m: 0, draw() { const p = P - 5;
        const W = K([[118, 52000], [132, 44000], [140, 60000]], p), k = K([[118.5, 0], [125, 1], [131, 1], [136, 0]], p);
        me.run('map', { uA: T.sat_far, uD: T.lst, uK: k, uW: wide ? W : W * 1.9, uSat: 1 }); if (p < 128) me.dust(p); } },
    ];
  }
  base(img, d) { return { uA: this.tex[img], uD: this.tex[d], uS: this.useVid('smoke'), uSky0: .015, uSky1: .055, uKB0: .015, uKB1: .055, uLit: 5.2, uDay: 1 }; }
  bridgeDay(p) {
    const w = this.asp > 1, c = this.cam(1.5, K([[36, w ? .5 : .40], [55, w ? .54 : .52]], p, 1), K([[36, .44], [55, .60]], p, 1), K([[36, 1.04], [46, 1.16], [55, 1.9]], p));
    this.cB = c; return { ...this.base('bridge', 'bridge_d'), ...c, uDolly: K([[36, 0], [55, .09]], p, 1), uP: [K([[36, -.012], [55, .016]], p, 1), 0], uHeat: .22, uDay: .75 };
  }
  street(p) {
    const w = this.asp > 1, c = this.cam(2 / 3, K([[51, .5], [67, .49]], p), K([[51, w ? .56 : .5], [59, w ? .66 : .55], [67, w ? .80 : .66]], p), K([[51, 1.02], [60, 1.28], [67, 2.1]], p));
    this.cS = c; return { ...this.base('street', 'street_d'), ...c, uDolly: K([[51, 0], [67, .22]], p, 1), uHeat: K([[51, .4], [60, 1.25]], p), uSky0: .01, uSky1: .04 };
  }
  man(p) {
    const w = this.asp > 1, fr = K([[63, 84], [69, 68], [74, 28], [77, 13], [90, 7]], p), y = K([[63, .44], [69, .46], [74, .36], [77, w ? .275 : .42], [86, w ? .262 : .42]], p), z = K([[63, 1.25], [70, 1.02], [77, 1.02], [86, 1.13]], p), c = this.cam(.5625, w ? .5 : .47, y, z);
    this.cM = c; const n = K([[76, 0], [81, .9]], p), on = p > 77 ? 1 : 0;
    // the forming hand reaches down behind him, over the road
    const kw = w ? 1.75 : 1.5, kh = kw * .5625 / this.kA;
    return { uA: this.useSeq('man', fr), uD: this.useSeq('mand', Math.min(19, fr)), uS: this.useVid('smoke'), ...c, uP: [K([[63, 0], [77, 0], [86, .02]], p, 1), 0], uSky0: .03, uSky1: .06, uKB0: .10, uKB1: .15, uLit: 1.6, uDay: .55, uHeat: K([[63, .8], [77, .7], [86, 1]], p),
      uNight: n, uFocus: K([[70, 0], [77, .5], [82, .1]], p), uFoc: this.scr(c, .30, y), uK: on ? this.useVid('loom') : null, uF: on ? this.useVid('billow') : null, uKOn: on, uKGain: 1.05,
      uKR: [.80 - .84 * kw, (w ? .265 : .30) - .80 * kh, kw, kh], uKO: [.84, .86], uRev: K([[77.5, -.25], [86, .66], [90, .85]], p), uFire: K([[76, 0], [79.5, .42], [83, .20], [89, .10]], p), uSmoke: K([[63, .10], [70, .05], [77, .12], [86, .2], [90, .5]], p) };
  }
  rise(p) {
    const w = this.asp > 1, c = this.cam(2 / 3, .52, K([[82, w ? .72 : .56], [86, w ? .66 : .54], [97, w ? .285 : .47], [105, w ? .30 : .46]], p), K([[82, 1.28], [97, 1.0], [105, 1.0]], p));
    this.cS = c; const kw = K([[82, .80], [105, .93]], p, 1) * (w ? 1 : .86), kh = kw * (2 / 3) / this.kA;
    return { ...this.base('street', 'street_d'), ...c, uSky0: .01, uSky1: .04, uKB0: .17, uKB1: .26, uLit: 2.1, uNight: 1, uHeat: .5, uP: [K([[82, -.01], [105, .012]], p, 1), 0], uK: this.useVid('loom'), uF: this.useVid('billow'), uKOn: 1, uKGain: K([[82, 1.0], [97, 1.12]], p),
      uKR: [.52 - kw / 2, .070 - .125 * kh, kw, kh], uKO: [.84, .82], uRev: K([[82, .42], [87, .62], [97, 1.55]], p), uFront: 1, uFire: K([[82, .35], [90, .28], [98, .05]], p), uSmoke: K([[82, .75], [90, .45], [97, .26], [105, .34]], p) };
  }
  cityRect(p) { const w = this.asp > 1, kw = (w ? .97 : .50) * K([[101, 1.08], [119, .98]], p, 1), kh = kw * 1.5 / this.kB, x = w ? .5 : .46; return [x - kw / 2, .625 - .895 * kh, kw, kh]; }
  city(p) {
    const w = this.asp > 1, c = this.cam(1.5, w ? .5 : .46, K([[101, .385], [110, .41], [119, .42]], p), K([[101, 1.16], [111, 1.0], [119, 1.0]], p));
    this.cB = c; return { ...this.base('bridge', 'bridge_d'), ...c, uNight: 1, uHeat: .5, uP: [K([[101, .012], [119, -.012]], p, 1), 0], uK: this.useVid('spread'), uF: this.useVid('billow'), uKOn: 1, uKGain: K([[101, 1.15], [114, 1.15], [118.5, 0]], p),
      uKR: this.cityRect(p), uKO: [.5, .55], uRev: K([[101, .25], [110, 1.3], [114.6, 1.3], [118, -.3]], p), uWater: .835, uSmoke: K([[101, .6], [109, .16], [119, .3]], p) };
  }
  dust(p) {
    if (!this.cB) this.city(p); const g = this.gl, c = this.cB, r = this.cityRect(Math.min(p, 119)); const [x0, y0] = this.scr(c, r[0], r[1]), [x1, y1] = this.scr(c, r[0] + r[2], r[1] + r[3]);
    const W = K([[118, 52000], [132, 44000], [140, 60000]], p);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
    this.run('dust', { uK: this.useVid('spread'), uM: this.tex.lst, uQ: K([[114.5, 0], [124, 1]], p, 1), uPx: Math.max(1.2, this.H / 480), uKS: [x0, y0, x1 - x0, y1 - y0], uW: this.asp > 1 ? W : W * 1.9, uFade: K([[123, 0], [128, 1]], p) }, 'pts', this.mobile ? 14000 : 42000);
    g.disable(g.BLEND);
  }
  // things that belong to the whole frame: the ray, its marker, embers, haze, black
  fx(p) {
    const f = { black: K([[0, 1], [2.2, 0], [135, 0], [140, 1]], p), shim: K([[0, .5], [13, .6], [17, .3], [40, .2], [56, .7], [66, 1], [77, .8], [95, .7], [123, .6], [131, .15]], p), ember: 0, ray: 0, rayp: [0, 0, 0, 0], rayw: .02 };
    f.ember = K([[75, 0], [80, .45], [88, .7], [102, 1], [117, .75], [127, .35], [135, .0]], p); f.src = [.72, K([[77, .75], [90, 0]], p)];
    let r = null;
    if (p > 40 && p < 56 && this.cB) {             // bridge: the ray lands on the crown of the arch, then leaves along the river
      const t = this.scr(this.cB, .36, .575); f.ray = K([[42.5, 0], [45, .95], [51, .95], [54.5, 0]], p); f.rayp = [t[0] + .30, -.12, t[0], t[1]]; f.rayw = .034;
      r = { x: t[0], y: t[1], r: K([[43.5, .16], [46.5, .055], [51, .05], [55, .075]], p), o: K([[43.5, 0], [45.5, 1], [53, 1], [55, .0]], p) };
    }
    if (p > 54 && p < 66 && this.cS) {             // street: the same ray, now on asphalt
      const t = this.scr(this.cS, .50, .80); f.ray = K([[54.5, 0], [57, .85], [62, .8], [65, 0]], p); f.rayp = [t[0] + .16, -.15, t[0], t[1]]; f.rayw = .055;
      r = { x: t[0], y: t[1], r: K([[55, .10], [58, .062], [65, .09]], p), o: K([[55, 0], [57.5, 1], [62.5, 1], [65, 0]], p) };
    }
    if (p > 69 && p < 84 && this.cM) {             // the vendor: the marker opens until it holds the whole man
      const x = K([[70, .52], [77, .275]], p), y = K([[70, .44], [77, .225], [84, .22]], p), t = this.scr(this.cM, x, y);
      r = { x: t[0], y: t[1], r: K([[69.5, .06], [73, .075], [79, .30], [84, .62]], p), o: K([[69.5, 0], [71, 1], [79, .9], [82.5, 0]], p) };
    }
    f.ring = r; return f;
  }
}
// keyframes with eased (default) or even pacing
function K(k, p, lin) {
  if (p <= k[0][0]) return k[0][1]; const n = k.length; if (p >= k[n - 1][0]) return k[n - 1][1];
  let i = 0; while (p > k[i + 1][0]) i++; const [a, x] = k[i], [b, y] = k[i + 1]; let t = (p - a) / (b - a);
  if (!lin) { // monotone cubic, so neighbouring moves flow into each other
    const s = (y - x) / (b - a), l = i ? (x - k[i - 1][1]) / (a - k[i - 1][0]) : 0, r = i + 2 < n ? (k[i + 2][1] - y) / (k[i + 2][0] - b) : 0, h = (u, v) => u * v <= 0 ? 0 : 2 * u * v / (u + v), m0 = h(l, s) * (b - a), m1 = h(s, r) * (b - a), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * y + (t3 - t2) * m1;
  } return x + (y - x) * t;
}
