// Page behaviour: scroll drives the film and the chapters; keys and buttons play to the next moment.
{
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, END = 143, STOPS = [5, 20.5, 35.2, 48, 60, 77, 86.4, 104, 116.5, 132.5, 143];
  let film = null, snd = new Sound(), P = 0, W = innerWidth, H = innerHeight, auto = null, idleT = 0;
  const F = $('#film'), scenes = $$('.scene').map(el => ({ el, st: $('.stage', el), beats: $$('.beat', el), air: $('.air', el), shade: $('.shade', el), shots: $$('.shot', el).map(e => ({ e, b: +e.dataset.b, t: +e.dataset.t || 0, film: e.tagName === 'VIDEO', on: false, t0: 0 })) }));

  // ----- content built from data -----
  $('#lulc').innerHTML = [[1990, 132.45, 161.03, 641.49], [2000, 181.55, 185.55, 569.10], [2010, 276.46, 203.84, 452.10], [2019, 305.24, 226.60, 357.47]].map(([y, a, b, c]) => {
    const k = 946; return `<p>${y}<span><i style="--w:${a / k * 100}%;background:#c8361c;color:#fff">${Math.round(a)}</i><i style="--w:${b / k * 100}%;background:#6d8748;color:#fff">${Math.round(b)}</i><i style="--w:${c / k * 100}%;background:#bfa684;color:#1c120c">${Math.round(c)}</i></span></p>`; }).join('') + '<p class="k" style="display:block"><span style="flex-wrap:wrap"><i style="--c:#c8361c">Built up</i><i style="--c:#6d8748">Vegetation</i><i style="--c:#bfa684">Bare and uncultivated</i></span></p>';
  $('#gantt').innerHTML = [['Diagnose and co-design', 1, 3, 'Choose wards, measure a baseline', '#7a2a1a'], ['Prepare and procure', 3, 5, 'Agree sites, safety standards, contracts', '#96391d'], ['Implement', 5, 9, 'Cool roofs, rest points, shade routes', '#c0501f'], ['Monitor and adapt', 9, 12, 'Readings and user feedback', '#d98a3c', '#1c0f08'], ['Evaluate', 12, 13, '', '#f1e6d8', '#1c0f08']]
    .map(([n, a, b, t, c, k]) => `<p class="${b > 12 ? 'last' : ''}"><i style="--a:${a};--b:${b > 12 ? 13 : b};--c:${c};${k ? '--k:' + k : ''};${b > 12 ? 'padding-inline:8px;text-align:center' : ''}">${n}</i>${t || a < 9 ? `<span style="${a > 8 ? 'grid-column:3/9;grid-row:1;text-align:right;padding-right:12px' : `grid-column:${b}/13`}">Months ${a} to ${b - 1}. ${t}</span>` : ''}</p>`).join('') + '<p style="display:block;color:#d8c8b6">Month 12 is a public evaluation, a cost review and a decision on expansion.</p>';
  const link = (t, u) => `<li>${t}${u ? ` <a href="${u}">${u.replace('https://', '')}</a>` : ''}</li>`;
  $('#refs').innerHTML = [['Ahmedabad Municipal Corporation (2018). Ahmedabad Heat Action Plan 2018: Guide to Extreme Heat Planning in Ahmedabad, India.'], ['Chaturvedi, S., Shukla, K., Rajasekar, E., & Bhatt, N. (2022). A spatio-temporal assessment and prediction of Ahmedabad’s urban growth between 1990–2030. Journal of Geographical Sciences, 32(9), 1791–1812.', 'https://doi.org/10.1007/s11442-022-2023-4'], ['Hess, J. J., et al. (2018). Building resilience to climate change: Pilot evaluation of the impact of India’s first Heat Action Plan on all-cause mortality. Journal of Environmental and Public Health, 7973519.', 'https://doi.org/10.1155/2018/7973519'], ['Mohammad, P., Goswami, A., & Bonafoni, S. (2019). The impact of the land cover dynamics on surface urban heat island variations in semi-arid cities. Sensors, 19(17), 3701.', 'https://doi.org/10.3390/s19173701'], ['Mohanty, M., Mohapatra, M., Lal, V. F., Gupta, V., & Devi, C. (2022). Climate of Ahmedabad. India Meteorological Department.'], ['Raval, A., et al. (2018). Effects of occupational heat exposure on traffic police workers in Ahmedabad, Gujarat. Indian Journal of Occupational and Environmental Medicine, 22(3), 144–151.', 'https://doi.org/10.4103/ijoem.IJOEM_125_18'], ['Vellingiri, S., et al. (2020). Combating climate change-induced heat stress: Assessing cool roofs in the urban slums of Ahmedabad. Indian Journal of Occupational and Environmental Medicine, 24(1), 25–29.', 'https://doi.org/10.4103/ijoem.IJOEM_120_19'], ['United Nations. The 17 Goals: 3, 8, 11 and 13.', 'https://sdgs.un.org/goals']].map(a => link(...a)).join('');
  $('#pics').innerHTML = [['Sunset over rooftops, Sosa Films, Pexels.', 'https://www.pexels.com/video/4023788/'], ['Atal Bridge from the riverfront, Ranjeet Chauhan, Pexels.', 'https://www.pexels.com/photo/22638520/'], ['Atal Bridge from the air, Pexels.', 'https://www.pexels.com/photo/13426056/'], ['Ahmedabad street, Atharva Sawale, Pexels.', 'https://www.pexels.com/photo/33305052/'], ['Peanut vendor in Ahmedabad, Deepa Godiawala, Pexels.', 'https://www.pexels.com/video/10649673/'], ['Rickshaw driver in Ahmedabad, Pexels.', 'https://www.pexels.com/photo/20882100/'], ['Bricklayer, Pexels.', 'https://www.pexels.com/photo/35281188/'], ['Rooftops, Pexels.', 'https://www.pexels.com/photo/10822937/'], ['Market street, Hindustani Lens, Pexels.', 'https://www.pexels.com/video/20613696/'], ['Filmed fire, Pexels.', 'https://www.pexels.com/video/2715412/'], ['Filmed smoke, Pexels.', 'https://www.pexels.com/video/9694810/'], ['Homes in Ahmedabad, Emmanuel Dyan, CC BY 2.0.', 'https://www.flickr.com/photos/emmanueldyan/5933941516'], ['Law Garden, Ahmedabad, Emmanuel Dyan, CC BY 2.0.', 'https://www.flickr.com/photos/emmanueldyan/4050753296'], ['Contains modified Copernicus Sentinel-2 data, 2026.'], ['Landsat 5 and Landsat 8 images courtesy of the U.S. Geological Survey.'], ['Type: Bodoni Moda and Libre Franklin, SIL Open Font License.']].map(a => link(...a)).join('');

  // the team's systems map, drawn twice: first the pathway of risk, then where action enters
  const N = { a: [0, 0, 'Urban expansion', 'and denser building'], b: [1, 0, 'Roof, road and', 'surface materials'], c: [0, 1, 'Vegetation, shade', 'and evaporation'], d: [1, 1, 'Local heat exposure', 'day, night, indoors'], e: [2, 1, 'Unequal vulnerability', 'age, housing, work'], f: [2, 0, 'Health and work', 'strain, illness, lost work'], g: [1, 2, 'Local adaptation', 'shade, cool roofs, water'] };
  const sys = (el, act) => {
    const tall = W < 700, bw = tall ? 168 : 330, bh = tall ? 74 : 112, gx = tall ? 190 : 500, gy = tall ? 128 : 178;
    const pos = tall ? { a: [0, 0], b: [1, 0], c: [0, 1], d: [1, 1], e: [1, 2], f: [1, 3], g: [0, 2.5] } : null, xy = k => { const [x, y] = pos ? pos[k] : N[k]; return [x * gx, y * gy]; };
    const VW = gx * (tall ? 1 : 2) + bw, VH = gy * (tall ? 3 : 2) + bh, col = { a: '#8a6a50', b: '#8a6a50', c: '#6d8748', d: '#c8361c', e: '#8a4a6a', f: '#c8361c', g: '#6d8748' }, green = k => k === 'c' || k === 'g';
    const E = [['a', 'b'], ['b', 'd'], ['c', 'd', 'cools'], ['d', 'e', 'unequal access'], ['e', 'f'], ['g', 'd', 'protects'], ['g', 'a', 'feedback']];
    let s = `<svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Systems map. Urban expansion changes roof, road and surface materials, which raise local heat exposure. Vegetation and shade cool it. Exposure meets unequal vulnerability and leads to health and work effects. Local adaptation reduces exposure and feeds back into planning.">`;
    for (const [p, q, t] of E) {
      const on = act ? green(p) : !green(p); if (!act && p === 'g') continue; const [x1, y1] = xy(p), [x2, y2] = xy(q), c = green(p) ? '#a9c47c' : '#f0b27a'; let d, lx, ly;
      if (p === 'g' && q === 'a') { d = tall ? `M${x1 + 14} ${y1}V${bh + 8}` : `M${x1} ${y1 + bh / 2}H${-34}V${bh / 2}H-8`; lx = tall ? 24 : gx * .30; ly = tall ? y1 - 34 : y1 + bh / 2 - 12; }
      else if (p === 'g' && tall) { d = `M${x1 + bw} ${y1 + bh / 2}H${x1 + bw + 9}V${y2 + bh - 14}H${x2 - 4}`; }
      else if (Math.abs(y1 - y2) < 1) { const r = x2 > x1; d = `M${r ? x1 + bw : x1} ${y1 + bh / 2}H${r ? x2 - 9 : x2 + bw + 9}`; lx = (Math.min(x1, x2) + bw + Math.max(x1, x2)) / 2; ly = y1 + bh / 2 - 13; }
      else { const dn = y2 > y1; d = `M${x1 + bw / 2} ${dn ? y1 + bh : y1}V${dn ? y2 - 9 : y2 + bh + 9}`; lx = x1 + bw / 2 + 12; ly = (Math.min(y1, y2) + bh + Math.max(y1, y2)) / 2 + 5; }
      s += `<g opacity="${on ? 1 : .28}"><path class="dr" pathLength="1" d="${d}" fill="none" stroke="${c}" stroke-width="${on ? 3 : 2}" marker-end="url(#m${green(p) ? 1 : 0}${act ? 'b' : ''})"/>${t && !tall ? `<text x="${lx}" y="${ly}" fill="${c}" font-size="19" text-anchor="${Math.abs(y1 - y2) < 1 ? 'middle' : 'start'}">${t}</text>` : ''}</g>`;
    }
    for (const k in N) { if (!act && k === 'g') continue; const [x, y] = xy(k), n = N[k], on = act ? green(k) || k === 'd' : 1; s += `<g opacity="${on ? 1 : .34}"><rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${col[k]}"/><text x="${x + bw / 2}" y="${y + bh * .43}" text-anchor="middle" fill="#fff" font-family="Bodoni,serif" font-size="${tall ? 16 : 29}">${n[2]}</text><text x="${x + bw / 2}" y="${y + bh * .73}" text-anchor="middle" fill="#fff" font-size="${tall ? 13 : 19}">${n[3]}</text></g>`; }
    el.innerHTML = s + `<defs>${[['0', '#f0b27a'], ['1', '#a9c47c']].map(([i, c]) => `<marker id="m${i}${act ? 'b' : ''}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('')}</defs></svg>`;
  };

  // ----- the day and night temperature map (chapter 3) -----
  const map = { c: $('#lst'), last: -1 }; const load = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.blob(); }).then(b => createImageBitmap(b));
  const ramp = v => { const S = [[0, 11, 13, 19], [.3, 51, 19, 22], [.58, 143, 26, 14], [.82, 230, 92, 20], [1, 255, 219, 148]]; let i = 0; while (i < 3 && v > S[i + 1][0]) i++; const a = S[i], b = S[i + 1], t = clamp((v - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t); };
  const initMap = async () => {
    const [t, s] = await Promise.all([load('assets/img/lst.png'), load('assets/img/sat_far.jpg')]); const o = document.createElement('canvas'); o.width = t.width; o.height = t.height; const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(t, 0, 0); map.d = x.getImageData(0, 0, t.width, t.height); map.s = s; map.o = o; map.x = x; map.last = -1;
  };
  const drawMap = n => {      // n: 0 day, 1 night
    if (!map.d) return; const c = map.c, w = Math.round(Math.min(W, 1600)), h = Math.round(w * H / W); const key = `${n.toFixed(2)}|${w}|${h}`; if (map.last === key) return; map.last = key; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const { d, o, x, s } = map, im = x.createImageData(d.width, d.height), wd = d.width, sh = .55 + .45 * Math.abs(n * 2 - 1);
    for (let i = 0; i < d.data.length; i += 4) { const r = d.data[i], g = d.data[i + 1], v = (r + (g - r) * n) / 255, q = ramp(v); im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = clamp((d.data[i + 2] - 90) / 70) * 255 * sh; }
    x.putImageData(im, 0, 0); const g = c.getContext('2d'), narrow = W < 821, kmh = narrow ? 92 : 47, px = h / kmh, cx = narrow ? w * .5 : w * .72, cy = narrow ? h * .29 : h * .5;
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#0b0706'; g.fillRect(0, 0, w, h); const S = 94 * px; g.filter = 'grayscale(.75) brightness(.42) sepia(.35)'; g.drawImage(s, cx - S * .5485 + 1.7 * px, cy - S * .5 - 2.1 * px, S, S); g.filter = 'none';
    const mw = 42 * px, mh = 37.5 * px; g.globalAlpha = .84; g.imageSmoothingQuality = 'high'; g.drawImage(o, cx - mw / 2, cy - mh / 2, mw, mh); g.globalAlpha = 1; g.globalCompositeOperation = 'overlay'; g.globalAlpha = .55; g.filter = 'grayscale(1) contrast(1.3)'; g.drawImage(s, cx - S * .5485 + 1.7 * px, cy - S * .5 - 2.1 * px, S, S); g.filter = 'none'; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (!narrow) { const l = g.createLinearGradient(0, 0, w * .62, 0); l.addColorStop(0, 'rgba(11,7,6,1)'); l.addColorStop(.3, 'rgba(11,7,6,.96)'); l.addColorStop(.62, 'rgba(11,7,6,.72)'); l.addColorStop(1, 'rgba(11,7,6,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); }
    $('#lk0').textContent = n < .5 ? '41.1 °C' : '24.5 °C'; $('#lk1').textContent = n < .5 ? '46.4 °C, summer day' : '28.2 °C, summer night';
  };

  // ----- layout -----
  const lay = () => { W = innerWidth; H = innerHeight; scenes.forEach(s => { s.n = s.beats.length; s.el.style.height = `${(s.n * 1.15 + .85) * 100}vh`; s.top = 0; }); scenes.forEach(s => s.top = s.el.offsetTop); sys($('#sys'), 0); sys($('#sys2'), 1); map.last = -1; };
  const vh = () => $('.stage').offsetHeight || H, filmLen = () => F.offsetHeight - vh();
  const beatY = (s, i) => s.top + ((i + .5) * 1.15 - .15 + .5 * .0) * H;            // scroll position at which beat i is fully shown
  let stops = []; const mkStops = () => { const L = filmLen(); stops = STOPS.map(p => ({ y: p / END * L, p })); scenes.forEach((s, k) => s.beats.forEach((b, i) => stops.push({ y: beatY(s, i), s: k, b: i }))); stops.push({ y: $('#credits').offsetTop }); };

  // ----- the film behind the chapters: each slide has its own moving shot -----
  const clips = {}, clip = u => clips[u] ||= fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.blob(); }).then(b => URL.createObjectURL(b.type.startsWith('video') ? b : new Blob([b], { type: 'video/mp4' }))).catch(() => u);   // from memory, so a slide never waits on the network
  const fetchShots = k => {
    const s = scenes[k]; if (!s || s.got) return; s.got = true;
    s.shots.forEach(h => {
      if (h.e.dataset.poster) h.e.poster = h.e.dataset.poster; if (!h.film) h.e.src = h.e.dataset.src; else { h.e.preload = 'auto'; clip(h.e.dataset.src).then(u => { h.e.src = u; if (h.on && !calm) h.e.play().catch(() => {}); }); }

    });
    $$('img[loading]', s.el).forEach(m => m.loading = 'eager'); if (s.air) s.air.src = s.air.dataset.src;
  };
  const enter = (h, now) => { h.on = true; h.t0 = now - 12000; if (h.film && !calm) h.e.play().catch(() => {}); };
  const leave = h => { h.on = false; if (h.film) h.e.pause(); };


  // ----- playing to a moment -----
  // match and move: each part of a slide glides into its counterpart on the next one
  let pend = null, run = null, named = [];
  const ITEMS = '.duel>div,.three>div,.pair>p,.bars>p,.alert>p,.acts>li,.goals>p,.sdg>p,.big,#lulc>p:not(.k),#gantt i,#sys>svg,#sys2>svg';
  const name = () => {                                                    // give the parts now on screen their shared names
    const y = scrollY, L = filmLen(); let root, bg, parts = [];
    if (y <= L + 2) { root = $('#title'); parts = [['title', $('h1', root)], ['text0', $('p', root)]]; bg = 'film'; }
    else if (y >= $('#credits').offsetTop - 2) { root = $('#credits'); parts = [['title', $('h2', root)]]; bg = 'credits'; }
    else {
      const s = scenes.filter(s => s.st.style.display === 'block').pop(); if (!s) return ''; root = s.beats.find(b => b.style.visibility === 'visible'); if (!root) return '';
      parts = [['title', $('h2,.say', root)], ['year', $('.year', root)], ['src', $('.src', root)]];
      $$(ITEMS, root).forEach((e, i) => parts.push(['item' + i, e])); [...root.children].filter(e => e.matches('p:not(.src):not(.big):not(.year):not(.say)')).forEach((e, i) => parts.push(['text' + i, e]));
      bg = s.el.id === 'growth' && root !== s.beats[2] ? 'land' : s.el.id === 'night' ? 'map' : s.shots.filter(h => h.e.style.visibility === 'visible').map(h => h.e.dataset.src).pop();
    }
    named = parts.filter(([, e]) => e && e.getClientRects().length).map(([n, e]) => { e.style.viewTransitionName = 'm-' + n; return e; }); return bg;
  };
  const unname = () => { named.forEach(e => { e.style.viewTransitionName = ''; }); named = []; };
  const shift = y => {
    const land = () => { scrollTo(0, y); P = clamp(y / filmLen()) * END; frame(performance.now()); };
    if (calm || !document.startViewTransition || document.hidden) { land(); return; }
    if (run) run.skipTransition(); pend = y; unname(); const was = name(), root = document.documentElement;
    const t = run = document.startViewTransition(() => { unname(); land(); if (pend === y) pend = null; root.classList.toggle('samebg', name() === was); });
    t.ready.catch(() => {}); t.finished.catch(() => {}).then(() => { if (run === t) { run = null; unname(); } });
  };
  const go = (y, ms) => { y = clamp(y, 0, document.documentElement.scrollHeight - H); if (calm || !ms) { auto = null; shift(y); return; } auto = { a: scrollY, b: y, t: performance.now(), ms }; };
  const next = d => {
    const y = auto ? auto.b : pend ?? scrollY, e = 6; let i = d > 0 ? stops.findIndex(s => s.y > y + e) : stops.length - 1 - [...stops].reverse().findIndex(s => s.y < y - e); if (i < 0 || i >= stops.length) return d < 0 ? go(0, 1200) : 0;
    const t = stops[i], from = auto ? scrollY : y, dp = Math.abs(t.y - from) / filmLen() * END; go(t.y, t.p && from <= filmLen() + 2 ? clamp(dp * 560, 1600, 13000) / (d < 0 ? 2.6 : 1) : 0);
  };
  const toScene = k => { go(k === 0 ? 0 : k > scenes.length ? $('#credits').offsetTop : beatY(scenes[k - 1], 0), 0); menu(false); };

  // ----- each frame -----
  const caps = $$('.cap').map(e => ({ e, a: +e.dataset.a, b: +e.dataset.b, o: -1 })), ring = $('#ring'), title = $('#title'); let capO = '', perf = { t: 0, n: 0, l: 0 }, cur = -1;
  const css = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; e.style[k] = v; } };
  function tick(now) { requestAnimationFrame(tick); frame(now); }
  function frame(now) {
    if (auto) { const k = clamp((now - auto.t) / auto.ms), long = auto.ms > 2500, e = long ? (k < .12 ? k * k / .24 : k > .88 ? 1 - (1 - k) * (1 - k) / .24 - 0 : (k - .06)) : k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; const lo = .06, hi = .94; const q = long ? clamp(k < .12 ? k * k / .24 / .88 : k > .88 ? 1 - (1 - k) * (1 - k) / .24 / .88 : (k - lo) / .88) : e; scrollTo(0, auto.a + (auto.b - auto.a) * q); if (k >= 1) auto = null; }

    const y = scrollY, L = filmLen(), inFilm = y < L + H;
    if (film && film.ready && inFilm) {
      const want = clamp(y / L) * END; P += (want - P) * (calm || Math.abs(want - P) > 30 ? 1 : auto ? .22 : .085); if (Math.abs(want - P) < .002) P = want;
      const f = film.render(P, now), r = f && f.ring;
      if (r && r.o > .01) { css(ring, 'opacity', r.o.toFixed(2)); const R = r.r * Math.min(H * 1.3, W * 1.5) / 100; css(ring, 'transform', `translate(${(r.x * W).toFixed(1)}px,${(r.y * vh()).toFixed(1)}px) scale(${R.toFixed(3)})`); } else css(ring, 'opacity', '0');
      let co = 0; for (const c of caps) { const o = clamp(Math.min((P - c.a) / 1.6, (c.b - P) / 1.4)); co = Math.max(co, o); css(c.e, 'opacity', o.toFixed(2)); } co = co.toFixed(2); if (co !== capO) { capO = co; $('#caps').style.setProperty('--o', co); }
      const t = clamp((P - 137) / 3.4); css(title, 'visibility', t ? 'visible' : 'hidden'); css(title, 'opacity', t.toFixed(2)); css(title, 'transform', `scale(${(1.035 - .035 * t).toFixed(4)})`);
      if (perf.l) { perf.t += now - perf.l; if (++perf.n === 45) { const ms = perf.t / 45; if (ms > 27 && film.scale > .5) film.scale = Math.max(.5, film.scale * (ms > 45 ? .72 : .85)); perf.t = perf.n = 0; } } perf.l = now;
    } else { perf.l = 0; if (film && film.ready) film.pause(); }
    snd.set(P, y < L + H * .5 ? 1 : 0);
    scenes.forEach((s, k) => {
      const q = (y - s.top) / H, on = q > (k ? -.2 : -.6) && q < s.n * 1.15 + .9;
      css(s.st, 'display', on ? 'block' : 'none'); if (on) { fetchShots(k); fetchShots(k + 1); }
      if (s.air && s.got && !calm) { if (on && s.air.paused) s.air.play().catch(() => {}); else if (!on && !s.air.paused) s.air.pause(); }
      if (!on) { s.shots.forEach(h => h.on && leave(h)); return; }

      const x = (q + .15) / 1.15;          // beat i is centred at i + .5
      s.beats.forEach((b, i) => { const o = i === Math.min(s.n - 1, Math.max(0, Math.floor(x))); css(b, 'visibility', o ? 'visible' : 'hidden'); css(b, 'opacity', o ? '1' : '0'); css(b, 'transform', 'none'); if (!b._g) { b._g = 1; b.style.setProperty('--g', '1'); } });
      const live = calm ? 0 : now / 1000, shown = s.shots.map(h => x >= h.b || !h.b ? 1 : 0);
      s.shots.forEach((h, i) => {
        const o = shown[i], vis = o > 0 && !shown.some((v, m) => m > i && v >= 1); if (vis && !h.on) enter(h, now); else if (!vis && h.on) leave(h);
        css(h.e, 'opacity', o.toFixed(2)); css(h.e, 'visibility', vis ? 'visible' : 'hidden');
        if (vis && !h.film && !calm) { const t = (now - h.t0) / 1000; css(h.e, 'transform', `translate3d(${(1.5 * Math.sin(t * .13)).toFixed(3)}%,${(1.1 * Math.sin(t * .09)).toFixed(3)}%,0) scale(${(1.09 + .03 * Math.sin(t * .11 - 1.5)).toFixed(5)})`); }
      });
      if (s.el.id === 'growth') { const e = x >= 1 ? 1 : 0; css($('#ls19'), 'clipPath', `inset(0 ${((1 - e) * 100).toFixed(2)}% 0 0)`); { const w0 = $('#ls19').offsetWidth; css($('#wipe'), 'left', (W - w0 + e * w0).toFixed(1) + 'px'); } css($('#wipe'), 'opacity', e > .001 && e < .999 ? '1' : '0'); css($('.sat', s.el), 'transform', calm ? 'none' : `scale(${(1.045 + .035 * Math.sin(live * .16)).toFixed(5)})`); css($('.sat', s.el), 'opacity', x >= 2 ? '0' : '1'); }
      if (s.el.id === 'night') { drawMap(x >= 1 ? 1 : 0); css(map.c, 'transform', calm ? 'none' : `scale(${(1.05 + .045 * Math.sin(live * .17)).toFixed(5)})`); }
    });
    const c = y < L + H * .4 ? 0 : y > $('#credits').offsetTop - H * .5 ? scenes.length + 1 : 1 + Math.max(0, scenes.findIndex((s, i) => y < (scenes[i + 1] ? scenes[i + 1].top : 1e9) - H * .5)); if (c !== cur) { cur = c; if (c === 0) fetchShots(0); $$('#menu button').forEach((b, i) => b.setAttribute('aria-current', i === c)); }
    css($('#prog i'), 'transform', `scaleX(${(y / Math.max(1, document.documentElement.scrollHeight - H)).toFixed(4)})`);
  }

  // ----- controls -----
  const wake = () => { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => { if ($('#menu').hidden) document.body.classList.add('idle'); }, 2600); };
  const menu = o => { $('#menu').hidden = !o; $('#bChap').setAttribute('aria-expanded', o); if (o) $('#menu button').focus({ preventScroll: true }); wake(); };
  const sound = o => { o ? snd.start() : snd.stop(); $('#bSound').textContent = o ? 'Sound on' : 'Sound off'; $('#bSound').setAttribute('aria-pressed', o); };
  const full = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen().catch(() => {}); else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => {}); };
  $('#menu').innerHTML = ['Opening film', ...scenes.map(s => s.el.dataset.name), 'Credits and sources'].map(n => `<button type="button">${n}</button>`).join(''); $$('#menu button').forEach((b, i) => b.onclick = () => toScene(i));
  $('#bChap').onclick = () => menu($('#menu').hidden); $('#bSound').onclick = () => sound(!snd.on); $('#bFull').onclick = full; $('#bNext').onclick = () => next(1); $('#bPrev').onclick = () => next(-1); $('#home').onclick = e => { e.preventDefault(); toScene(0); };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.body.classList.contains('loading')) return; const k = e.key, onBtn = /^(BUTTON|A)$/.test(document.activeElement?.tagName || '');
    if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(k) || (k === ' ' && !onBtn && !e.shiftKey)) { e.preventDefault(); next(1); } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k) || (k === ' ' && !onBtn)) { e.preventDefault(); next(-1); }
    else if (k === 'Home') { e.preventDefault(); toScene(0); } else if (k === 'End') { e.preventDefault(); toScene(99); } else if (k === 'Escape') menu(false); else if (/^[1-7]$/.test(k)) toScene(+k); else if (k === 'f' || k === 'F') full(); else if (k === 's' || k === 'S') sound(!snd.on);
  });
  for (const ev of ['wheel', 'touchstart']) addEventListener(ev, () => { auto = null; if (!$('#menu').hidden) return; }, { passive: true });
  for (const ev of ['mousemove', 'touchstart', 'focusin']) addEventListener(ev, wake, { passive: true });
  document.addEventListener('pointerdown', e => { if (!$('#menu').hidden && !e.target.closest('#menu,#bChap')) menu(false); });
  let rz = 0, lw = 0; const relay = () => { lay(); mkStops(); }; addEventListener('resize', () => { if (innerWidth === lw && Math.abs(innerHeight - H) < 130 && 'ontouchstart' in window) return; lw = innerWidth; clearTimeout(rz); rz = setTimeout(relay, 120); });

  // ----- start -----
  history.scrollRestoration = 'manual'; lw = innerWidth; relay(); if (document.fonts) document.fonts.ready.then(relay);
  const begin = s => { document.body.classList.remove('loading'); $('#load').classList.add('gone'); setTimeout(() => $('#load').hidden = true, 1700); relay(); if (s) sound(true); if (film) for (const k in film.vid) if (film.vid[k].v.src) film.vid[k].v.play().catch(() => {}); wake(); if (!calm && scrollY < 5) setTimeout(() => { if (scrollY < 5) next(1); }, 500); };
  $('#goSound').onclick = () => begin(true); $('#goQuiet').onclick = () => begin(false);
  (async () => {
    initMap().catch(() => {});
    try { film = new Film($('#gl')); film.still = false; await film.load(k => { $('#lbar').style.width = (k * 100).toFixed(0) + '%'; $('#lmsg').textContent = `Loading the film, ${(k * 100).toFixed(0)}%`; }); }
    catch (err) { console.error(err); film = null; F.style.height = '100vh'; title.style.cssText = 'opacity:1;visibility:visible'; $('#gl').style.background = 'url(assets/img/bridge.jpg) center/cover'; $('#lmsg').textContent = 'This device could not play the opening film. The chapters still work.'; stops.length = 0; relay(); }
    if (film) $('#lmsg').hidden = true; $('.lb').hidden = true; $('#start').hidden = false; requestAnimationFrame(tick); window.__site = { go, next, stops: () => stops, film, get P() { return P; } };
  })();
}
