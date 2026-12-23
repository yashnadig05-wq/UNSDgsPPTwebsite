// Sound made in the browser: hot wind, a low hum of the city, and fire. Nothing is downloaded and nothing needs a licence.
class Sound {
  constructor() { this.on = false; }
  start() {
    if (this.c) { this.c.resume(); this.on = true; return; }
    const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), n = c.sampleRate * 6, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let br = 0; for (let i = 0; i < n; i++) { br = (br + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = br * 3.2; } for (let i = 0; i < 9000; i++) { const k = i / 9000; d[i] = d[i] * k + d[n - 9000 + i] * (1 - k); } }
    const cr = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = cr.getChannelData(ch); for (let k = 0; k < 170; k++) { const s = Math.floor(Math.random() * (n - 3000)), l = 60 + Math.random() * 900, a = Math.pow(Math.random(), 3) * .9; for (let i = 0; i < l; i++) d[s + i] += (Math.random() * 2 - 1) * a * Math.pow(1 - i / l, 4); } }
    this.m = c.createGain(); this.m.gain.value = 0; const cp = c.createDynamicsCompressor(); this.m.connect(cp); cp.connect(c.destination);
    const loop = (buf, type, f, q, rate) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; s.loopEnd = 6 - 9000 / c.sampleRate; s.playbackRate.value = rate; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.m); s.start(); return { g: g.gain, f: fl.frequency }; };
    this.wind = loop(b, 'bandpass', 420, .7, 1); this.low = loop(b, 'lowpass', 90, .8, .6); this.fire = loop(b, 'lowpass', 520, .3, 1.25); this.crack = loop(cr, 'highpass', 900, .3, 1);
    this.hum = [41.2, 61.9, 82.7].map((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f; g.gain.value = 0; o.connect(g); g.connect(this.m); o.start(); return g.gain; });
    this.on = true;
  }
  stop() { this.on = false; if (this.m) this.m.gain.setTargetAtTime(0, this.c.currentTime, .3); }
  set(p, film) {               // p: film position; film: 0 once the chapters begin
    if (!this.on || !this.c) return; const t = this.c.currentTime, k = (g, v) => g.setTargetAtTime(v, t, .5), G = Math.sin(performance.now() / 2300) * .5 + .5;
    this.m.gain.setTargetAtTime(document.hidden ? 0 : .8, t, .6);
    const fire = film * K([[62, 0], [70, .10], [80, .18], [90, .55], [103, .95], [118, .85], [126, .15], [134, 0]], p), dread = film * K([[0, .5], [14, .55], [40, .12], [74, .12], [84, .6], [103, 1], [120, .7], [141, .25]], p);
    k(this.wind.g, (film ? K([[0, .25], [16, .5], [28, .95], [40, .35], [66, .22], [120, .3], [141, .1]], p) : .10) * (.6 + .4 * G)); this.wind.f.setTargetAtTime(340 + 260 * G, t, .8);
    k(this.low.g, .25 + dread * 1.3); k(this.fire.g, fire * 1.05); k(this.crack.g, fire * .55); this.hum.forEach((g, i) => k(g, (film ? dread : .10) * [.10, .055, .04][i]));
  }
}
