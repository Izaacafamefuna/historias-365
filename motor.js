// El teatro de papel: lienzo, recortes, cerros, partículas y Lanita, la ovejita guía.
const Motor = (() => {
  'use strict';
  const TAU = Math.PI * 2, TINTA = '#40324a', BLANCO = '#fffdf7';
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]calma/.test(location.search);
  const lim = (v, a, b) => v < a ? a : v > b ? b : v;
  const entre = (a, b, t) => a + (b - a) * t;
  const suave = t => (t = lim(t, 0, 1), t * t * (3 - 2 * t));
  const rebote = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -8 * t) * Math.cos(t * TAU * 1.4);
  const azar = (a = 1, b) => b == null ? Math.random() * a : a + Math.random() * (b - a);
  const mezcla = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const memo = new Map();
  const rgb = h => { if (typeof h !== 'string') return h; let v = memo.get(h); if (!v) memo.set(h, v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); return v; };
  const tono = (a, b, t) => { a = rgb(a); b = rgb(b); t = lim(t, 0, 1); return [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t)); };
  const css = (c, alfa) => { c = rgb(c); return alfa == null ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${alfa})`; };

  /* ---------- lienzo: 390 unidades de ancho como mínimo; el alto se acomoda ---------- */
  const tope = (navigator.deviceMemory || 4) <= 2 ? 1.4 : 2;
  const vivos = new Set();
  function lienzo(caja, esc, { minAlto = 480, minAncho = 390 } = {}) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
    caja.append(cv);
    const L = { W: 390, H: 600, s: 1, k: 1, t: 0, cv, c, caja, vivo: true };
    let raf = 0, antes = 0;
    const mide = () => {
      const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return;
      const d = Math.min(devicePixelRatio || 1, tope);
      L.s = Math.min(w / minAncho, h / minAlto); L.W = w / L.s; L.H = h / L.s; L.k = L.s * d;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      esc.mide?.(L);
    };
    const ojo = window.ResizeObserver ? new ResizeObserver(mide) : null; ojo?.observe(caja); mide();
    const fin = () => { if (!L.vivo) return; L.vivo = false; vivos.delete(L); cancelAnimationFrame(raf); ojo?.disconnect(); esc.cierra?.(L); };
    const pinta = () => { c.setTransform(L.k, 0, 0, L.k, 0, 0); esc.pinta(c, L); };
    const cuadro = ahora => {
      if (!L.vivo) return; if (!cv.isConnected) return fin();
      raf = requestAnimationFrame(cuadro);
      const dt = lim((ahora - antes) / 1000 || 0, 0, .05); antes = ahora; L.t += dt; esc.mueve?.(dt, L); pinta();
    };
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / L.s, y: (e.clientY - r.top) / L.s }; };
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch { } L.dedo = pos(e); L.toca = true; esc.baja?.(L.dedo, L); });
    cv.addEventListener('pointermove', e => { if (!L.toca) return; L.dedo = pos(e); esc.arrastra?.(L.dedo, L); });
    const sube = e => { if (!L.toca) return; L.toca = false; esc.sube?.(pos(e), L); };
    cv.addEventListener('pointerup', sube); cv.addEventListener('pointercancel', sube);
    raf = requestAnimationFrame(cuadro);
    vivos.add(L); L.fin = fin; L.paso = dt => { L.t += dt; esc.mueve?.(dt, L); pinta(); };
    return L;
  }

  /* ---------- recortes: cada dibujo se vuelve una calcomanía con borde de papel ---------- */
  const MAR = 14, LADO = 200 + MAR * 2, guardados = new Map();
  const claves = '.a,.b,.c,.d,.d2,.e,.f,.g,.m,.s,.s2,.u,.n';
  const PAPEL = DATOS.estilo + `${claves}{fill:#fbf4e6;stroke:#cdbfa8}.l,.lg,.w{stroke:#cdbfa8}.o{fill:#cdbfa8}`;
  function recorte(k, modo = 'color', q = 1.3) {
    const id = k + modo + q; let r = guardados.get(id); if (r) return r;
    const n = Math.round(LADO * q), nuevo = () => { const x = document.createElement('canvas'); x.width = x.height = n; return x; };
    r = { cv: nuevo(), listo: false }; guardados.set(id, r);
    r.espera = new Promise(ok => {
      const im = new Image();
      im.onload = () => {
        const base = nuevo(); base.getContext('2d').drawImage(im, 0, 0, n, n);
        const sil = nuevo(), sc = sil.getContext('2d'), g = 5.5 * q;
        for (let i = 0; i < 20; i++) sc.drawImage(base, Math.cos(i / 20 * TAU) * g, Math.sin(i / 20 * TAU) * g);
        sc.globalCompositeOperation = 'source-in'; sc.fillStyle = BLANCO; sc.fillRect(0, 0, n, n);
        const c = r.cv.getContext('2d');
        c.shadowColor = 'rgba(43,33,64,.34)'; c.shadowBlur = 6 * q; c.shadowOffsetY = 4 * q; c.drawImage(sil, 0, 0);
        c.shadowColor = 'transparent'; c.drawImage(base, 0, 0); r.listo = true; ok();
      };
      im.onerror = ok;
      im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-MAR} ${-MAR} ${LADO} ${LADO}" width="${n}" height="${n}"><style>${modo === 'papel' ? PAPEL : DATOS.estilo}</style>${DATOS.dibujos[k]}</svg>`);
    });
    return r;
  }
  const carga = lista => Promise.all(lista.map(k => (Array.isArray(k) ? recorte(...k) : recorte(k)).espera));
  // pie: (x,y) es el punto donde se apoya en el suelo. Si no, es el centro.
  function pon(c, k, x, y, ancho, { giro = 0, sx = 1, sy = 1, alfa = 1, modo = 'color', pie = false, q } = {}) {
    const r = recorte(k, modo, q); if (!r.listo || alfa <= 0 || !sx || !sy) return;
    const s = ancho / 200, w = LADO * s;
    c.save(); c.translate(x, y); if (giro) c.rotate(giro); if (sx !== 1 || sy !== 1) c.scale(sx, sy); if (alfa < 1) c.globalAlpha *= alfa;
    c.drawImage(r.cv, -w / 2, pie ? -(178 + MAR) * s : -w / 2, w, w); c.restore();
  }
  // Colgado de un hilo desde arriba, como en un teatrino.
  function cuelga(c, k, x, y, ancho, t, { modo, alfa = 1, sy = 1, sx = 1, mece = .045, giro = 0, hilo = 'rgba(255,253,247,.75)', arriba = -40 } = {}) {
    const a = calma ? 0 : Math.sin(t * .9 + x * .05) * mece, l = y - arriba, px = x + Math.sin(a) * l, py = arriba + Math.cos(a) * l;
    if (hilo) { c.save(); c.globalAlpha *= alfa; c.strokeStyle = hilo; c.lineWidth = 2; c.beginPath(); c.moveTo(x, arriba); c.lineTo(px, py - ancho * .3); c.stroke(); c.restore(); }
    pon(c, k, px, py, ancho, { giro: -a + giro, modo, alfa, sx, sy }); return { x: px, y: py };
  }

  /* ---------- paisaje ---------- */
  const onda = (x, sem, amp, lar) => amp * (Math.sin(x / lar + sem) * .6 + Math.sin(x / (lar * .47) + sem * 2.3) * .3 + Math.sin(x / (lar * .21) + sem * 4.1) * .1);
  function cerro(c, W, H, fn, relleno, { paso = 13, sombra = .12, borde = .55 } = {}) {
    const p = new Path2D(), q = new Path2D(); p.moveTo(-20, H + 20);
    for (let x = -20, i = 0; x <= W + 20 + paso; x += paso, i++) { const y = fn(x); p.lineTo(x, y); i ? q.lineTo(x, y + 1.5) : q.moveTo(x, y + 1.5); }
    p.lineTo(W + 50, H + 20); p.closePath();
    if (sombra) { c.fillStyle = `rgba(43,33,64,${sombra})`; c.translate(0, -8); c.fill(p); c.translate(0, 4); c.fill(p); c.translate(0, 4); }
    c.fillStyle = relleno; c.fill(p);
    if (borde) { c.strokeStyle = `rgba(255,255,255,${borde})`; c.lineWidth = 3; c.stroke(q); }
  }
  const CIELOS = {
    oscuro: ['#140f2b', '#1e1739', '#2b2140'], noche: ['#1f1a44', '#3a3170', '#7a63a0'], dia: ['#6fbfe0', '#a9d8e8', '#fdf0cf'],
    alba: ['#f3a06b', '#f9c98a', '#fff0c9'], tarde: ['#8a6fb0', '#e88b74', '#fbd08a'], luz: ['#fbd36b', '#fde7a6', '#fff8e2'], agua: ['#a9d8e8', '#8ec3d6', '#5fa3bd'],
  };
  function cielo(c, W, H, a, b = a, t = 0, hasta = H) {
    const A = CIELOS[a], B = CIELOS[b], g = c.createLinearGradient(0, 0, 0, hasta);
    [0, .55, 1].forEach((p, i) => g.addColorStop(p, css(tono(A[i], B[i], t)))); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  const CHISPAS = Array.from({ length: 70 }, (_, i) => [(i * 137.5) % 1000 / 1000, (i * 71.3) % 1000 / 1000, 1 + i % 3 * .7, i * 1.7]);
  function chispas(c, W, H, t, alfa = 1, corre = 0) {
    if (alfa <= 0) return; c.save(); c.fillStyle = '#fff6e3';
    for (const [x, y, r, f] of CHISPAS) { c.globalAlpha = alfa * (calma ? .8 : .45 + .5 * Math.abs(Math.sin(t * 1.3 + f))); const X = ((x * W * 1.4 - corre) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * .2; c.beginPath(); c.arc(X, y * H, r, 0, TAU); c.fill(); }
    c.restore();
  }
  function rayos(c, x, y, r, t, color = '#fff6e3', alfa = .28, n = 12) {
    if (alfa <= 0) return; c.save(); c.translate(x, y); c.rotate(calma ? 0 : t * .1); c.globalAlpha = alfa; c.fillStyle = color; c.beginPath();
    for (let i = 0; i < n; i++) { const a = i / n * TAU; c.moveTo(0, 0); c.arc(0, 0, r, a, a + TAU / n * .5); c.closePath(); } c.fill(); c.restore();
  }

  /* ---------- trazos ---------- */
  function estrella(c, x, y, r, giro = 0, q = .5, puntas = 5) { c.beginPath(); for (let i = 0; i < puntas * 2; i++) { const a = giro - Math.PI / 2 + i * Math.PI / puntas, d = i % 2 ? r * q : r; i ? c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) : c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); }
  function caja(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function corazon(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .8, y - r * 1.3, x, y - r * .45); c.bezierCurveTo(x + r * .8, y - r * 1.3, x + r * 1.6, y - r * .2, x, y + r * .9); c.closePath(); }
  function texto(c, s, x, y, tam, color = TINTA, borde = null, { linea = 'center', grosor = .26 } = {}) {
    c.font = `${tam}px Lanita, sans-serif`; c.textAlign = linea; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (borde) { c.strokeStyle = borde; c.lineWidth = tam * grosor; c.strokeText(s, x, y); } c.fillStyle = color; c.fillText(s, x, y);
  }
  // Mano que enseña el gesto antes del primer toque.
  function mano(c, x, y, aprieta = 0, alfa = 1) {
    c.save(); c.globalAlpha *= alfa; c.translate(x, y);
    if (aprieta > 0) { c.strokeStyle = `rgba(255,253,247,${.9 * (1 - aprieta)})`; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 12 + aprieta * 28, 0, TAU); c.stroke(); }
    c.rotate(-.35); c.scale(1 - .06 * (aprieta > 0 ? 1 : 0), 1); c.fillStyle = '#fff'; c.strokeStyle = TINTA; c.lineWidth = 4; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-8, 34); c.lineTo(-8, 4); c.arc(0, 4, 8, Math.PI, 0); c.lineTo(8, 26); c.quadraticCurveTo(16, 21, 19, 29); c.quadraticCurveTo(28, 25, 30, 34); c.quadraticCurveTo(39, 32, 39, 43); c.quadraticCurveTo(40, 66, 26, 74); c.lineTo(4, 74); c.quadraticCurveTo(-10, 66, -20, 50); c.quadraticCurveTo(-24, 40, -15, 38); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  /* ---------- partículas ---------- */
  const FESTIVOS = ['#e8705a', '#f6bd4b', '#7fb87a', '#5fa3bd', '#9b77b8', '#fffdf7'];
  function polvo(max = 180) {
    const P = [];
    return {
      P, echa(n, f) { if (calma) n = Math.ceil(n / 4); for (let i = 0; i < n && P.length < max; i++) P.push({ vx: 0, vy: 0, g: 0, vida: 1, edad: 0, tam: 5, color: '#f6bd4b', tipo: 'punto', giro: 0, vg: 0, roce: 1, ...f(i) }); },
      brota(x, y, n = 14, extra = {}) { this.echa(n, i => { const a = azar(TAU), v = azar(60, 210); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 260, vida: azar(.5, 1), tam: azar(4, 9), tipo: 'estrella', color: FESTIVOS[i % 2], vg: azar(-6, 6), roce: .97, ...extra }; }); },
      mueve(dt) { for (let i = P.length; i--;) { const p = P[i]; p.edad += dt; if (p.edad >= p.vida) { P[i] = P[P.length - 1]; P.pop(); continue; } if (p.edad < 0) continue; p.vy += p.g * dt; if (p.roce < 1) { const r = Math.pow(p.roce, dt * 60); p.vx *= r; p.vy *= r; } p.x += p.vx * dt; p.y += p.vy * dt; p.giro += p.vg * dt; } },
      pinta(c) {
        c.save();
        for (const p of P) {
          if (p.edad < 0) continue; const q = 1 - p.edad / p.vida; c.globalAlpha = Math.min(1, q * 2.4) * (p.alfa ?? 1); c.fillStyle = c.strokeStyle = p.color;
          if (p.tipo === 'estrella') { estrella(c, p.x, p.y, p.tam * (.5 + q * .5), p.giro); c.fill(); }
          else if (p.tipo === 'papel') { c.save(); c.translate(p.x, p.y); c.rotate(p.giro); c.scale(1, Math.cos(p.giro * 2.3 + p.tam)); c.fillRect(-p.tam / 2, -p.tam * .8, p.tam, p.tam * 1.6); c.restore(); }
          else if (p.tipo === 'gota') { c.lineWidth = p.tam * .7; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .02, p.y - p.vy * .022); c.stroke(); }
          else if (p.tipo === 'corazon') { corazon(c, p.x, p.y, p.tam); c.fill(); }
          else if (p.tipo === 'anillo') { c.lineWidth = 5 * q; c.beginPath(); c.arc(p.x, p.y, p.tam * (1 - q) + 6, 0, TAU); c.stroke(); }
          else if (p.tipo === 'letra') texto(c, p.letra, p.x, p.y, p.tam, p.color);
          else { c.beginPath(); c.arc(p.x, p.y, p.tam * (.4 + q * .6), 0, TAU); c.fill(); }
        }
        c.restore();
      },
    };
  }
  // Papelitos por toda la pantalla, encima de cualquier cosa.
  function fiesta(n = 90) {
    const caja = document.createElement('div'); caja.className = 'fiesta'; document.body.append(caja); const pp = polvo(220);
    const L = lienzo(caja, { mueve: dt => { pp.mueve(dt); if (L.t > .3 && !pp.P.length) { L.fin(); caja.remove(); } }, pinta: (c, L) => { c.clearRect(0, 0, L.W, L.H); pp.pinta(c); } });
    pp.echa(n, i => { const izq = i % 2; return { x: izq ? -10 : L.W + 10, y: L.H * azar(.35, .7), vx: (izq ? 1 : -1) * azar(120, 520), vy: azar(-640, -240), g: 620, vida: azar(1.6, 2.8), tam: azar(8, 15), tipo: 'papel', color: FESTIVOS[i % 6], vg: azar(-7, 7), roce: .985 }; });
    setTimeout(() => { L.fin(); caja.remove(); }, 3400);
  }

  /* ---------- Lanita ---------- */
  function bolas(c, lista, color, lin, ex = 0) { c.beginPath(); for (const [x, y, r] of lista) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.lineWidth = 8 + ex * 2; c.strokeStyle = lin; c.stroke(); c.fillStyle = color; c.fill(); }
  const LANA = [[-31, -44, 15], [-20, -58, 16], [-2, -62, 17], [14, -52, 17], [12, -36, 15], [-8, -31, 17], [-27, -32, 14], [-8, -46, 22]];
  function lanita(c, { x, y, s = 1, dir = 1, t = 0, pose = 'quieta', ropa = null, farol = false, habla = false, alto = 0, incl = 0, borde = true, mira = 0 }) {
    const corre = pose === 'corre', anda = corre || pose === 'anda', duerme = pose === 'duerme', f = t * (corre ? 15 : 9);
    let dy = 0, ojos = 'abre', cab = 0, est = 1, patas = [0, 0, 0, 0];
    if (anda) { patas = [0, Math.PI, Math.PI, 0].map(k => Math.sin(f + k) * (corre ? .8 : .5)); dy = -Math.abs(Math.sin(f)) * (corre ? 6 : 3.4); cab = Math.sin(f * 2) * .035; }
    else if (pose === 'feliz') { const b = calma ? .3 : Math.abs(Math.sin(t * 6.5)); dy = -b * 17; est = 1 + (b - .5) * .07; ojos = 'feliz'; cab = Math.sin(t * 6.5) * .08; patas = [-.3 * b, .3 * b, -.3 * b, .3 * b]; }
    else if (pose === 'salta') patas = [.7, -.7, .55, -.55];
    else if (duerme) { ojos = 'cierra'; cab = .16; est = 1 + Math.sin(t * 1.6) * .025; }
    else { est = 1 + Math.sin(t * 2.3) * .016; cab = Math.sin(t * 1.15) * .045; }
    if (ojos === 'abre' && t % 3.4 < .13) ojos = 'cierra';
    const by = duerme ? 20 : 0;
    const pase = b => {
      const LIN = b ? BLANCO : TINTA, ex = b ? 5.5 : 0, K = v => b ? BLANCO : v, lw = v => c.lineWidth = v + ex * 2;
      const forma = (color, g = 4) => { if (color) { c.fillStyle = K(color); c.fill(); } lw(g); c.strokeStyle = LIN; c.stroke(); };
      const oval = (X, Y, rx, ry, r, color, g = 4) => { c.beginPath(); c.ellipse(X, Y, rx, ry, r, 0, TAU); g ? forma(color, g) : (c.fillStyle = K(color), c.fill()); };
      const pata = (X, a, color) => { c.save(); c.translate(X, -28); c.rotate(a); caja(c, -5, 0, 10, 28, 5); forma(color); c.restore(); };
      c.lineJoin = c.lineCap = 'round';
      if (!duerme) { pata(-20, patas[0], '#4b3852'); pata(12, patas[1], '#4b3852'); }
      if (ropa === 'capa') { const v = Math.sin(t * (anda ? 9 : 2)) * 4; c.beginPath(); c.moveTo(18, -60 + by); c.bezierCurveTo(-10, -86 + by, -44, -76 + by, -58 - v, -26 + by + v); c.bezierCurveTo(-40, -16 + by, -18, -20 + by, -4, -24 + by); c.closePath(); forma('#9b77b8'); }
      bolas(c, [[-45, -46 + by, 8.5]], K('#fff6e3'), LIN, ex);
      bolas(c, LANA.map(([X, Y, r]) => [X, Y + by, r * est]), K('#fff6e3'), LIN, ex);
      if (!b) { c.strokeStyle = '#e6d6bd'; c.lineWidth = 3.4; c.beginPath(); c.arc(-20, -50 + by, 7, .3, 2.6); c.moveTo(3, -56 + by); c.arc(-4, -56 + by, 7, .2, 2.6); c.moveTo(-3, -36 + by); c.arc(-10, -38 + by, 7, .3, 2.5); c.stroke(); }
      if (ropa === 'capa' && !b) { c.beginPath(); c.moveTo(14, -62 + by); c.bezierCurveTo(-8, -80 + by, -36, -70 + by, -48, -36 + by); c.bezierCurveTo(-34, -30 + by, -20, -34 + by, -10, -40 + by); c.bezierCurveTo(0, -46 + by, 8, -52 + by, 14, -62 + by); c.closePath(); forma('#9b77b8'); }
      if (ropa === 'alas') { const v = Math.sin(t * (anda || pose === 'feliz' ? 14 : 3)) * .22; for (const [g, X] of [[-.5, -16], [0, -6]]) { c.save(); c.translate(X, -58 + by); c.rotate(g + v); c.beginPath(); c.moveTo(0, 6); c.bezierCurveTo(-10, -20, -34, -40, -46, -34); c.bezierCurveTo(-50, -20, -44, -12, -38, -8); c.bezierCurveTo(-40, 0, -30, 6, -24, 6); c.bezierCurveTo(-18, 14, -6, 14, 0, 6); c.closePath(); forma('#ffffff'); c.restore(); } }
      if (!duerme) { pata(-27, patas[2], '#5b4460'); pata(5, patas[3], '#5b4460'); }
      else { oval(-22, -8, 11, 6, 0, '#5b4460'); oval(2, -7, 11, 6, 0, '#5b4460'); }
      // cuello
      if (ropa === 'bufanda') { c.beginPath(); c.moveTo(8, -56 + by); c.quadraticCurveTo(24, -38 + by, 40, -54 + by); c.lineTo(41, -45 + by); c.quadraticCurveTo(24, -28 + by, 6, -46 + by); c.closePath(); forma('#5fa3bd'); c.save(); c.translate(14, -42 + by); c.rotate(.15 + Math.sin(t * 3) * .1); caja(c, -6, 0, 13, 27, 3); forma('#5fa3bd'); if (!b) { c.strokeStyle = '#fff6e3'; c.lineWidth = 3; c.beginPath(); c.moveTo(-3, 11); c.lineTo(4, 11); c.moveTo(-3, 18); c.lineTo(4, 18); c.stroke(); } c.restore(); }
      else { c.beginPath(); c.moveTo(10, -54 + by); c.quadraticCurveTo(25, -41 + by, 40, -54 + by); lw(b ? 7 : 11); c.strokeStyle = LIN; c.stroke(); if (!b) { c.lineWidth = 5; c.strokeStyle = '#e8705a'; c.stroke(); } if (!farol) { c.beginPath(); c.arc(25, -42 + by, 6, 0, TAU); forma('#f6bd4b', 3.4); if (!b) { c.beginPath(); c.moveTo(25, -41 + by); c.lineTo(25, -37 + by); c.lineWidth = 2.6; c.stroke(); } } }
      if (farol) { if (!b) { const g = c.createRadialGradient(25, -28 + by, 4, 25, -28 + by, 60); g.addColorStop(0, 'rgba(255,221,130,.85)'); g.addColorStop(1, 'rgba(255,221,130,0)'); c.fillStyle = g; c.beginPath(); c.arc(25, -28 + by, 60, 0, TAU); c.fill(); } caja(c, 16, -40 + by, 18, 22, 5); forma('#f6bd4b', 3.6); if (!b) { c.fillStyle = '#fff6e3'; c.beginPath(); c.ellipse(25, -27 + by, 4, 6 + Math.sin(t * 11), 0, 0, TAU); c.fill(); } }
      // cabeza
      c.save(); c.translate(27, -71 + by + (duerme ? 9 : 0)); c.rotate(cab);
      const or = pose === 'feliz' || pose === 'salta' ? -.25 : 0;
      oval(-21, -3, 11, 6.6, .4 + or, '#f3cfae'); oval(21, -3, 11, 6.6, -.4 - or, '#f3cfae');
      if (!b) { oval(-22, -2.6, 6, 3, .4 + or, '#ee9d86', 0); oval(22, -2.6, 6, 3, -.4 - or, '#ee9d86', 0); }
      oval(0, 0, 19, 20.5, 0, '#f8dcc0');
      bolas(c, [[-11.5, -17, 9], [0, -21, 10.5], [11.5, -17, 9]], K('#fff6e3'), LIN, ex);
      if (!b) {
        c.globalAlpha *= .85; oval(-12, 7.5, 4.3, 2.8, 0, '#f2a58f', 0); oval(12, 7.5, 4.3, 2.8, 0, '#f2a58f', 0); c.globalAlpha /= .85;
        c.strokeStyle = TINTA; c.lineWidth = 3.2;
        for (const X of [-7.5, 7.5]) {
          if (ojos === 'abre') { oval(X + mira * 1.6, 0, 3.4, 4.6, 0, TINTA, 0); c.fillStyle = '#fff'; c.beginPath(); c.arc(X - 1 + mira * 1.6, -1.8, 1.4, 0, TAU); c.fill(); }
          else { c.beginPath(); ojos === 'feliz' ? c.arc(X, 2, 4, Math.PI * 1.1, Math.PI * 1.9) : c.arc(X, -1, 4, .15 * Math.PI, .85 * Math.PI); c.stroke(); }
        }
        oval(0, 7.4, 3, 2.1, 0, '#b0604f', 0);
        if (habla) { oval(0, 13, 4, 1.4 + Math.abs(Math.sin(t * 13)) * 3.2, 0, '#8d3f3a', 2); }
        else { c.beginPath(); c.moveTo(-4.6, 11); c.quadraticCurveTo(0, 15.4, 4.6, 11); c.lineWidth = 2.8; c.strokeStyle = TINTA; c.stroke(); }
      }
      if (ropa === 'mono') { c.save(); c.translate(-12, -25); c.rotate(-.3); c.beginPath(); c.moveTo(0, 0); c.lineTo(-14, -9); c.lineTo(-14, 9); c.closePath(); forma('#e8705a'); c.beginPath(); c.moveTo(0, 0); c.lineTo(14, -9); c.lineTo(14, 9); c.closePath(); forma('#e8705a'); oval(0, 0, 4.6, 5, 0, '#f6bd4b', 3.4); c.restore(); }
      if (ropa === 'sombrero') { oval(0, -23, 34, 7.5, 0, '#f0cf83'); c.beginPath(); c.moveTo(-16, -25); c.bezierCurveTo(-15, -50, 15, -50, 16, -25); c.quadraticCurveTo(0, -20, -16, -25); c.closePath(); forma('#f0cf83'); if (!b) { c.beginPath(); c.moveTo(-15.5, -29); c.quadraticCurveTo(0, -24, 15.5, -29); c.lineWidth = 6; c.strokeStyle = '#e8705a'; c.stroke(); } }
      if (ropa === 'corona') { c.beginPath(); c.moveTo(-15, -23); c.lineTo(-18, -44); c.lineTo(-8, -34); c.lineTo(0, -48); c.lineTo(8, -34); c.lineTo(18, -44); c.lineTo(15, -23); c.quadraticCurveTo(0, -18, -15, -23); c.closePath(); forma('#f6bd4b'); if (!b) { oval(0, -30, 3, 3.6, 0, '#e8705a', 0); oval(-9, -28, 2.4, 2.8, 0, '#5fa3bd', 0); oval(9, -28, 2.4, 2.8, 0, '#5fa3bd', 0); } }
      if (ropa === 'lentes' && !b) { c.strokeStyle = '#e8705a'; c.lineWidth = 3.6; for (const X of [-8.5, 8.5]) { c.beginPath(); c.arc(X, 0, 8, 0, TAU); c.fillStyle = 'rgba(169,216,232,.35)'; c.fill(); c.stroke(); } c.beginPath(); c.moveTo(-1, 0); c.lineTo(1, 0); c.stroke(); }
      c.restore();
    };
    c.save(); c.translate(x, y + dy * s - alto); if (incl) c.rotate(incl); c.scale(s * dir / Math.sqrt(est), s * est);
    if (borde) pase(true); pase(false); c.restore();
  }

  /* ---------- otros personajes con movimiento ---------- */
  const CAM = ['M40 128C38 100 54 98 62 82C70 62 84 70 88 88C96 90 100 64 112 66C126 68 126 92 140 100C152 98 152 76 152 58C152 44 178 42 184 56C186 64 176 68 168 68C170 96 164 128 138 132H56C46 134 40 134 40 128Z', 'M66 88C76 104 104 106 116 84L122 108H60Z', 'M40 114q-12 10 -8 24'].map(d => new Path2D(d));
  function camello(c, { x, y, s = 1, t = 0, alto = 0, incl = 0, aire = false, carga }) {
    const f = t * 13; c.save(); c.translate(x, y - alto - Math.abs(Math.sin(f)) * (aire ? 0 : 5) * s); c.rotate(incl); c.scale(s, s); c.translate(-100, -172); c.lineCap = c.lineJoin = 'round';
    for (const b of [true, false]) {
      const g = b ? 11 : 0; c.strokeStyle = b ? BLANCO : TINTA;
      [[52, 0], [72, Math.PI], [118, Math.PI * .6], [138, Math.PI * 1.6]].forEach(([X, k], i) => { const a = aire ? [.7, .5, -.6, -.8][i] : Math.sin(f + k) * .62; c.lineWidth = 9 + g; c.beginPath(); c.moveTo(X, 124); c.lineTo(X - Math.sin(a) * 26, 124 + Math.cos(a) * 26); c.lineTo(X - Math.sin(a) * 26 - Math.sin(a * .3 - .2) * 22, 124 + Math.cos(a) * 26 + 21); c.stroke(); });
      c.lineWidth = 4 + g; c.stroke(CAM[2]); c.fillStyle = b ? BLANCO : '#f6bd4b'; c.fill(CAM[0]); c.stroke(CAM[0]);
      if (!b) { c.fillStyle = '#e8705a'; c.fill(CAM[1]); c.stroke(CAM[1]); c.fillStyle = TINTA; c.beginPath(); c.arc(166, 54, 3.6, 0, TAU); c.fill(); }
    }
    c.restore(); carga?.(c);
  }
  function arbusto(c, x, y, s = 1, color = '#6aa866', dt = 0) { c.save(); c.translate(x, y); c.scale(s * (1 + dt * .06), s * (1 - dt * .05)); const l = [[-38, -16, 20], [-18, -34, 23], [10, -38, 25], [36, -20, 22], [0, -14, 26]]; bolas(c, l, BLANCO, BLANCO, 5.5); bolas(c, l, color, TINTA); c.fillStyle = 'rgba(255,255,255,.28)'; for (const [X, Y] of [[-22, -40], [8, -46], [32, -26]]) { c.beginPath(); c.ellipse(X, Y, 8, 4, -.4, 0, TAU); c.fill(); } c.restore(); }

  // Grano de papel para las pantallas.
  const grano = (() => { try { const n = 96, v = document.createElement('canvas'); v.width = v.height = n; const c = v.getContext('2d'), d = c.createImageData(n, n); for (let i = 0; i < d.data.length; i += 4) { const k = Math.random() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = k; d.data[i + 3] = Math.random() * 9; } c.putImageData(d, 0, 0); return v.toDataURL(); } catch { return ''; } })();
  if (grano) document.documentElement.style.setProperty('--grano', `url(${grano})`);

  return { vivos, TAU, TINTA, BLANCO, FESTIVOS, calma, lim, entre, suave, rebote, azar, mezcla, rgb, tono, css, lienzo, recorte, carga, pon, cuelga, onda, cerro, cielo, chispas, rayos, estrella, caja, corazon, texto, mano, polvo, fiesta, bolas, lanita, camello, arbusto };
})();
