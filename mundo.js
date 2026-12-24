// El mundo: un teatro de papel que se recorre de lado. Lo que falta está en papel blanco; cada historia lo pinta.
const Mundo = (() => {
  'use strict';
  const M = Motor, { TAU, lim, entre, suave, rebote, azar, tono, css, onda } = M, fx = Sonido.fx;
  const PASO = 340, X0 = 200, xDe = i => X0 + i * PASO;
  const CLIMA = {
    luz: ['#fbe0a0', '#f3c878', '#e5ae62', '#b98443'], campo: ['#c4e3c4', '#98cb90', '#7fb87a', '#4c8a54'], jardin: ['#b6ddae', '#82c07c', '#69ab66', '#3c7a49'],
    mar: ['#bfe3ea', '#8ec3d6', '#7dbb8c', '#4d93ad'], desierto: ['#f7e0b2', '#efc583', '#e2aa62', '#a8743c'], ciudad: ['#f0dcc6', '#dfb892', '#cb9d76', '#8f6345'],
    ocaso: ['#f3c1a4', '#dd9a92', '#9fae7c', '#6f6a8f'], monte: ['#cfdfe0', '#a5c2b4', '#86b07f', '#4f7f63'], noche: ['#a39bcb', '#7a72ad', '#6a8f86', '#45506f'],
  };
  const HOJA = ['#f8f1e3', '#f1e7d5', '#e9dcc5', '#dccbae'];

  function abre(caja, op) {
    const H = op.historias, n = H.length, pp = M.polvo(200), vel0 = 330;
    const pinta = H.map(x => op.hechas.has(x.n) && x.n !== op.nuevo ? 1 : 0);
    const primero = op.nuevo != null && op.hechas.size === 1;
    const piezas = H.flatMap((x, i) => x.piezas.map(([k, dx, tipo, y, ancho, nombre], j) => ({ k, i, n: x.n, x: xDe(i) + dx, tipo, y, ancho, nombre, j, f: j * 1.7 + i, brinco: 0, nace: pinta[i] ? 1 : 0 })));
    let sel = Math.max(0, H.findIndex(x => x.n === op.sel)), cam = 0, meta = null, empuje = 0, oscuro = op.hechas.size && !primero ? 0 : 1, noche = op.noche ? 1 : 0, nocheMeta = noche, espera = 0, estreno = op.nuevo != null ? .7 : 0, sacude = 0;
    const lan = { x: xDe(sel) - 66, dir: 1, pose: 'quieta', feliz: 0 };
    const total = xDe(n - 1) + PASO * .92;
    const tope = L => { const a = X0 - L.W * .5, b = Math.max(a, total - L.W * .72); cam = lim(cam, Math.min(a, b), b); };
    const base = L => L.H - op.bajo() / L.s - 74;
    const color = (x, capa) => { const t = (x - X0) / PASO, i = Math.floor(t), w = suave((t - i - .34) / .32), de = j => { j = lim(j, 0, n - 1); return tono(HOJA[capa], CLIMA[H[j].clima][capa], pinta[j]); }; let k = tono(de(i), de(i + 1), w); if (noche) k = tono(k, '#2f2a5c', noche * .42); return k; };
    const banda = (c, L, capa) => { const g = c.createLinearGradient(0, 0, L.W, 0), m = Math.max(6, Math.ceil(L.W / 56)); for (let i = 0; i <= m; i++) g.addColorStop(i / m, css(color(cam + L.W * i / m, capa))); return g; };
    const ver = (x, L, par) => L.W / 2 + (x - cam - L.W / 2) * par;
    const suelo = (x, L) => base(L) + onda(x, 2, 9, 95);

    function va(i, sinCaminar) {
      i = lim(i, 0, n - 1); if (!op.abierta(H[i].n)) { sacude = .5; op.alCerrada(H[i].n); return false; }
      sel = i; if (sinCaminar || M.calma) lan.x = xDe(i) - 66; meta = 'sel'; op.alElegir(H[i].n); return true;
    }
    function toca(p, L) {
      for (let j = piezas.length; j--;) {
        const q = piezas[j]; if (!q.nace || q.sx == null || Math.hypot(p.x - q.sx, p.y - q.sy) > q.ancho * .42) continue;
        q.brinco = 1; pp.brota(q.sx, q.sy - 10, 7, { tam: 5 });
        if (q.k === 'sol' || q.k === 'luna') { nocheMeta = nocheMeta ? 0 : 1; fx.brillo(); op.alTocar(nocheMeta ? 'Es de noche' : 'Es de día'); }
        else { q.k.startsWith('oveja') ? fx.beee() : fx.salto(); op.alTocar(q.nombre); } return;
      }
      const lx = lan.x - cam; if (Math.abs(p.x - lx) < 48 && Math.abs(p.y - (suelo(lan.x, L) - 12)) < 70) { lan.feliz = 1.4; fx.beee(); pp.brota(lx, suelo(lan.x, L) - 80, 6, { tipo: 'corazon', color: '#e8705a', tam: 7 }); return; }
      const i = Math.round((p.x + cam - X0) / PASO);
      if (i >= 0 && i < n && Math.abs(p.x + cam - xDe(i)) < 130) { if (i === sel && Math.abs(p.x + cam - xDe(i)) < 48) op.alEntrar(H[i].n); else { fx.toque(); va(i); } }
    }
    let agarre = null;
    const esc = {
      mide(L) { if (L.listo) { tope(L); return; } L.listo = true; cam = xDe(sel) - L.W / 2; tope(L); },
      baja(p, L) { agarre = { x: p.x, cam, x0: p.x, t: L.t, mueve: false }; empuje = 0; },
      arrastra(p) { if (!agarre) return; if (Math.abs(p.x - agarre.x0) > 8) agarre.mueve = true; if (agarre.mueve) { const v = agarre.cam - (p.x - agarre.x0); empuje = entre(empuje, (v - cam) * 60, .4); cam = v; meta = null; } },
      sube(p, L) { if (agarre && !agarre.mueve) toca(p, L); agarre = null; },
      mueve(dt, L) {
        const t = L.t; pp.mueve(dt); sacude = Math.max(0, sacude - dt); noche = entre(noche, nocheMeta, Math.min(1, dt * 2.5));
        // caminar
        const dx = xDe(sel) - 66 - lan.x; lan.feliz = Math.max(0, lan.feliz - dt);
        if (Math.abs(dx) > 4 && !(estreno > 0)) { lan.dir = Math.sign(dx); lan.x += lan.dir * Math.min(Math.abs(dx), dt * vel0 * (Math.abs(dx) > PASO * 1.5 ? 3 : 1)); lan.pose = 'anda'; } else { lan.pose = lan.feliz > 0 || estreno > 0 ? 'feliz' : 'quieta'; lan.dir = 1; }
        if (meta && !agarre) { const m = xDe(sel) - L.W / 2; cam = entre(cam, m, 1 - Math.pow(.04, dt)); }
        else if (!agarre && Math.abs(empuje) > 4) { cam += empuje * dt; empuje *= Math.pow(.05, dt); }
        tope(L);
        // estreno: se pinta la parte nueva
        if (op.nuevo != null) {
          espera += dt; const i = H.findIndex(x => x.n === op.nuevo);
          if (espera > .7) { oscuro = Math.max(0, oscuro - dt / 1.6); const antes = pinta[i]; pinta[i] = Math.min(1, pinta[i] + dt / 1.5); if (!antes) { fx.brillo(); if (primero) pp.brota(L.W / 2, base(L) - 160, 40, { vida: 1.4 }); } }
          for (const q of piezas) if (q.i === i && !q.nace && espera > 1.2 + q.j * .24) { q.nace = .001; fx.brota(q.j); q.estalla = true; }
          if (estreno > 0 && espera > 1.9 + piezas.filter(q => q.i === i).length * .24) { estreno = 0; op.nuevo = null; op.alPintar(); }
        }
        for (const q of piezas) { if (q.nace && q.nace < 1) q.nace = Math.min(1, q.nace + dt / .75); q.brinco = Math.max(0, q.brinco - dt * 1.8); }
        if (oscuro > .5 && Math.random() < dt * 3) pp.echa(1, () => ({ x: azar(L.W), y: azar(L.H * .2, L.H * .7), vy: -8, vida: 2.2, tam: 2.4, tipo: 'punto', color: '#f6bd4b', alfa: .5 }));
      },
      pinta(c, L) {
        const { W, H: A, t } = L, B = base(L), claro = 1 - oscuro;
        M.cielo(c, W, A, 'dia', 'noche', noche, B + 40);
        if (noche > .02) M.chispas(c, W, B, t, noche, cam * .1);
        const luz1 = pinta[0]; if (luz1 && claro > 0) M.rayos(c, W * .5, B - 20, Math.max(W, A), t, '#fffdf7', .17 * claro * (1 - noche * .7) * luz1, 14);
        M.cerro(c, W, A, x => B - 112 + onda(x + cam * .28, 5, 34, 150), banda(c, L, 0), { sombra: .06, borde: .7 });
        for (const q of piezas) if (q.tipo === 'lejos') una(c, L, q, .62, B - 26);
        M.cerro(c, W, A, x => B - 44 + onda(x + cam * .58, 1, 24, 120), banda(c, L, 1), { sombra: .09 });
        for (const q of piezas) if (q.tipo === 'cuelga' || q.tipo === 'vuela') una(c, L, q, .86);
        M.cerro(c, W, A, x => suelo(x + cam, L), banda(c, L, 2));
        for (const q of piezas) if (q.tipo === 'suelo' || q.tipo === 'anda' || q.tipo === 'agua') una(c, L, q, 1);
        // vereda
        c.save(); c.strokeStyle = 'rgba(255,253,247,.9)'; c.lineWidth = 7; c.lineCap = 'round'; c.setLineDash([1, 19]); c.lineDashOffset = cam; c.beginPath(); for (let x = -20; x <= W + 20; x += 16) { const y = suelo(x + cam, L) + 47; x < 0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); c.restore();
        H.forEach((x, i) => bandera(c, L, x, i));
        const fx0 = xDe(n - 1) + PASO * .74 - cam; if (fx0 < W + 160 && op.letrero) letrero(c, fx0, suelo(fx0 + cam, L) + 30, op.letrero);
        M.lanita(c, { x: lan.x - cam, y: suelo(lan.x, L) + 50, s: .98, dir: lan.dir, t, pose: lan.pose, ropa: op.ropa(), farol: oscuro > .3, habla: Voz.suena() && lan.pose === 'quieta' });
        // frente
        M.cerro(c, W, A, x => B + 92 + onda(x + cam * 1.3, 4, 12, 60), banda(c, L, 3), { sombra: .1, borde: .25 });
        if (oscuro > 0) sombra(c, L);
        pp.pinta(c);
      },
    };
    function una(c, L, q, par, y0) {
      const t = L.t, sx = ver(q.x, L, par); if (sx < -q.ancho || sx > L.W + q.ancho) { q.sx = null; return; }
      const papel = !q.nace, e = q.nace && q.nace < 1 ? Math.max(.02, rebote(q.nace)) : 1, b = q.brinco, alza = b ? Math.abs(Math.sin(b * Math.PI)) * 24 : 0, modo = papel ? 'papel' : 'color', alfa = papel ? .92 : 1;
      let X = sx, Y;
      if (q.tipo === 'cuelga') { const alto = 74 + (base(L) - 190) * q.y; const r = M.cuelga(c, q.k, sx, alto - (papel ? 0 : (1 - Math.min(1, e)) * 160), q.ancho * (1 + b * .12), t + q.f, { modo, alfa, giro: q.k === 'luz' && !papel && !M.calma ? t * .12 : 0 }); X = r.x; Y = r.y; }
      else if (q.tipo === 'vuela') { X += M.calma || papel ? 0 : Math.cos(t * .5 + q.f) * 30; Y = 90 + (base(L) - 190) * q.y + (papel ? 0 : Math.sin(t * 1.3 + q.f) * 9); M.pon(c, q.k, X, Y - alza, q.ancho * e, { modo, alfa, giro: Math.sin(t * 1.3 + q.f) * .06, sy: papel ? 1 : 1 + Math.sin(t * 7 + q.f) * .04 }); }
      else if (q.tipo === 'agua') {
        const g = suelo(q.x, L) + 8, w = q.ancho * .72; c.fillStyle = papel ? '#f8f1e3' : '#5fa3bd'; c.strokeStyle = 'rgba(255,253,247,.9)'; c.lineWidth = 5; c.beginPath(); c.ellipse(sx, g, w, w * .24, 0, 0, TAU); c.fill(); c.stroke();
        const k = (t * .42 + q.f) % 1, sal = papel ? .5 : lim(k * 2.2, 0, 1); Y = g - 14 - Math.sin(sal * Math.PI) * (papel ? 34 : 74) * e - alza;
        c.save(); c.beginPath(); c.rect(sx - 200, g - 400, 400, 404); c.clip(); M.pon(c, q.k, sx + (papel ? 0 : (sal - .5) * 70), Y, q.ancho * e, { modo, alfa, giro: papel ? 0 : (sal - .5) * -1.5, sx: -1 }); c.restore(); X = sx;
        if (!papel && k > .44 && k < .47) pp.brota(sx + 32, g, 3, { tipo: 'punto', color: '#a9d8e8', tam: 4 });
      }
      else {
        let dir = 1; if (q.tipo === 'anda' && !papel && !M.calma) { const v = Math.sin(t * .5 + q.f); X += v * 26; dir = Math.cos(t * .5 + q.f) > 0 ? 1 : -1; }
        const g = (y0 ?? suelo(q.x, L)) + q.y; Y = g - q.ancho * .42 - alza;
        const arb = /arbol|flor|trigo|uva|semilla/.test(q.k); M.pon(c, q.k, X, g - alza, q.ancho * (y0 ? 1 : 1), { pie: true, modo, alfa, sx: dir * (e < 1 ? .6 + .4 * e : 1 + b * .06), sy: e * (1 - b * .05), giro: papel || M.calma ? 0 : arb ? Math.sin(t * 1.1 + q.f) * .025 : q.tipo === 'anda' ? Math.sin(t * 5 + q.f) * .025 : 0 });
      }
      q.sx = X; q.sy = Y; if (q.estalla) { q.estalla = false; pp.brota(X, Y, 14); }
    }
    function bandera(c, L, x, i) {
      const X = xDe(i) - cam; if (X < -80 || X > L.W + 80) return;
      const lista = op.hechas.has(x.n) && x.n !== op.nuevo, ab = op.abierta(x.n), es = i === sel, t = L.t, y = suelo(xDe(i), L) + 60, brinca = ab && !lista && !M.calma ? Math.abs(Math.sin(t * 2.6)) * 7 : 0, tiembla = sacude && !ab && Math.abs(xDe(i) - (cam + L.W / 2)) < 220 ? Math.sin(sacude * 50) * 5 : 0;
      c.save(); c.translate(X + tiembla, y - brinca); c.lineCap = c.lineJoin = 'round';
      if (ab && !lista) { c.fillStyle = 'rgba(255,253,247,.55)'; c.beginPath(); c.ellipse(0, brinca, 34 + Math.sin(t * 2.6) * 4, 9, 0, 0, TAU); c.fill(); }
      const palo = (g, k) => { c.lineWidth = g; c.strokeStyle = k; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -92); c.stroke(); }; palo(17, M.BLANCO); palo(9, M.TINTA); palo(4, '#c98d5b');
      const ond = M.calma ? 0 : Math.sin(t * 3 + i) * 4, tela = () => { c.beginPath(); c.moveTo(1, -98); c.quadraticCurveTo(30, -106 + ond, 60, -96 - ond); c.lineTo(50, -73); c.lineTo(60, -50 - ond); c.quadraticCurveTo(30, -44 + ond, 1, -52); c.closePath(); };
      tela(); c.lineWidth = 15; c.strokeStyle = M.BLANCO; c.stroke(); c.fillStyle = lista ? '#f6bd4b' : ab ? '#e8705a' : '#f1e7d5'; c.fill(); c.lineWidth = 4; c.strokeStyle = ab ? M.TINTA : '#b9a98e'; c.stroke();
      if (lista) { M.estrella(c, 27, -75, 16, 0, .5); c.fillStyle = M.BLANCO; c.fill(); c.lineWidth = 3; c.strokeStyle = M.TINTA; c.lineJoin = 'round'; c.stroke(); }
      else if (ab) M.texto(c, String(x.n), 27, -73, x.n > 99 ? 22 : 30, '#fffdf7');
      else { c.fillStyle = '#b9a98e'; M.caja(c, 16, -80, 22, 18, 4); c.fill(); c.lineWidth = 4; c.strokeStyle = '#b9a98e'; c.beginPath(); c.arc(27, -81, 7, Math.PI, 0); c.stroke(); }
      if (es && ab && !lista) { const s = 1 + (M.calma ? 0 : Math.sin(t * 5) * .08); c.translate(27, -128); c.scale(s, s); c.beginPath(); c.moveTo(-13, -12); c.lineTo(13, -12); c.lineTo(0, 8); c.closePath(); c.lineWidth = 12; c.strokeStyle = M.BLANCO; c.stroke(); c.fillStyle = '#e8705a'; c.fill(); }
      c.restore();
    }
    function letrero(c, x, y, s) { c.save(); c.translate(x, y); c.lineCap = 'round'; for (const [g, k] of [[18, M.BLANCO], [10, M.TINTA], [5, '#c98d5b']]) { c.lineWidth = g; c.strokeStyle = k; c.beginPath(); c.moveTo(-34, 0); c.lineTo(-34, -70); c.moveTo(34, 0); c.lineTo(34, -70); c.stroke(); } M.caja(c, -84, -124, 168, 70, 14); c.lineWidth = 15; c.strokeStyle = M.BLANCO; c.stroke(); c.fillStyle = '#c98d5b'; c.fill(); c.lineWidth = 4; c.strokeStyle = M.TINTA; c.stroke(); s.forEach((r, i) => M.texto(c, r, 0, -89 + (i - (s.length - 1) / 2) * 25, 21, '#fffdf7')); c.restore(); }
    const tapa = document.createElement('canvas');
    function sombra(c, L) {
      const w = Math.ceil(L.W / 2), h = Math.ceil(L.H / 2); if (tapa.width !== w || tapa.height !== h) { tapa.width = w; tapa.height = h; }
      const k = tapa.getContext('2d'), x = (lan.x - cam + 26) / 2, y = (suelo(lan.x, L) + 14) / 2, r = (112 + Math.sin(L.t * 7) * 2 + (1 - oscuro) * 1300) / 2;
      k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, w, h); k.fillStyle = `rgba(20,14,42,${.95 * Math.min(1, oscuro * 1.6)})`; k.fillRect(0, 0, w, h);
      k.globalCompositeOperation = 'destination-out'; const g = k.createRadialGradient(x, y, r * .25, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.6, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill();
      c.drawImage(tapa, 0, 0, L.W, L.H);
    }
    M.carga([...new Set(piezas.map(q => q.k))]); M.carga([...new Set(piezas.filter(q => !q.nace).map(q => q.k))].map(k => [k, 'papel']));
    const L = M.lienzo(caja, esc, { minAlto: 600 });
    return { L, va: d => va(sel + d), ir: num => va(H.findIndex(x => x.n === num)), get sel() { return sel; }, fin: () => L.fin() };
  }
  return { abre };
})();
