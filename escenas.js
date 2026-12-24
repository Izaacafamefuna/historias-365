// Las láminas del cuento, con movimiento: un escenario con telón y Lanita contando al frente.
const Escena = (() => {
  'use strict';
  const M = Motor, { TAU, lim, entre, suave, rebote, azar, onda } = M, fx = Sonido.fx;
  const SUELOS = {
    campo: ['#c4e3c4', '#98cb90', '#7fb87a'], jardin: ['#b6ddae', '#82c07c', '#69ab66'], desierto: ['#f7e0b2', '#efc583', '#e2aa62'], ciudad: ['#f0dcc6', '#dfb892', '#cb9d76'], noche: ['#5d5490', '#4a5f7a', '#41706a'], arena: ['#6b5a93', '#9a7a8f', '#c79a70'], seco: ['#e7d3b3', '#d3b083', '#b98d5f'],
  };
  function marco(c, W, H, t) {
    const v = M.calma ? 0 : Math.sin(t * 1.1) * 1.5; c.save();
    for (const lado of [0, 1]) { c.save(); if (lado) { c.translate(W, 0); c.scale(-1, 1); } c.fillStyle = 'rgba(43,33,64,.2)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(32 + v, 0); c.quadraticCurveTo(26 + v, H * .5, 15, H); c.lineTo(0, H); c.fill(); for (const [a, k] of [[25, '#b94b3c'], [17, '#d4604e'], [9, '#e8705a']]) { c.fillStyle = k; c.beginPath(); c.moveTo(0, 0); c.lineTo(a + v, 0); c.quadraticCurveTo(a - 5 + v, H * .5, a - 9, H); c.lineTo(0, H); c.fill(); } c.restore(); }
    const n = Math.round(W / 56), w = W / n; for (const [d, k] of [[5, 'rgba(43,33,64,.2)'], [0, '#f6bd4b'], [-6, '#e8705a']]) { c.fillStyle = k; c.beginPath(); c.moveTo(0, -5); c.lineTo(0, 15 + d); for (let i = 0; i < n; i++) c.quadraticCurveTo(w * (i + .5), 43 + d + (i % 2 ? v : -v), w * (i + 1), 15 + d); c.lineTo(W, -5); c.fill(); }
    c.restore();
  }
  // esp: {c:cielo, c2, s:suelo, k:[[dibujo,x%,y,ancho,gesto,espera,nombre]], p:partículas}
  function abre(caja, esp, op) {
    const pp = M.polvo(120), cosas = esp.k.map(([k, x, y, ancho, gesto, espera = 0, nombre], i) => ({ k, x, y, ancho, gesto, espera, nombre, f: i * 1.9, v: 0, brinco: 0 }));
    const S = SUELOS[esp.s], mar = esp.s === 'mar' || esp.s === 'hondo';
    const piso = L => L.H * (esp.s === 'hondo' ? .3 : mar ? .66 : .74);
    const yo = { feliz: 0 };
    const esc = {
      baja(p, L) {
        for (let i = cosas.length; i--;) { const q = cosas[i]; if (q.v > 0 && q.sx != null && Math.hypot(p.x - q.sx, p.y - q.sy) < q.ancho * .46) { q.brinco = 1; q.k.startsWith('oveja') ? fx.beee() : fx.salto(); pp.brota(q.sx, q.sy, 7); if (q.nombre) op.alTocar?.(q.nombre); return; } }
        if (p.x < 110 && p.y > L.H - 120) { yo.feliz = 1.2; fx.beee(); } else pp.brota(p.x, p.y, 5, { tam: 4 });
      },
      mueve(dt, L) {
        const { W, H, t } = L; pp.mueve(dt); yo.feliz = Math.max(0, yo.feliz - dt);
        for (const q of cosas) { if (t > q.espera + .25 && q.v < 1) { if (!q.v && q.espera) fx.brota(cosas.indexOf(q)); q.v = Math.min(1, q.v + dt / .8); } q.brinco = Math.max(0, q.brinco - dt * 1.7); }
        const cae = (r, f) => { if (Math.random() < dt * r) pp.echa(1, f); };
        if (esp.p === 'luz') cae(16, () => ({ x: W / 2 + azar(-30, 30), y: H * .45, vx: azar(-90, 90), vy: azar(-90, 90), vida: 1.8, tam: azar(3, 7), tipo: 'estrella', color: '#fff6e3' }));
        if (esp.p === 'burbujas') cae(5, () => ({ x: azar(W), y: H + 8, vy: azar(-70, -34), vida: 5, tam: azar(3, 7), color: 'rgba(255,253,247,.7)' }));
        if (esp.p === 'hojas') cae(2.4, () => ({ x: azar(W), y: -10, vx: azar(-18, 18), vy: azar(26, 48), vg: azar(-2, 2), vida: 7, tam: azar(6, 9), tipo: 'papel', color: ['#7fb87a', '#f6bd4b', '#e8705a'][Math.random() * 3 | 0] }));
        if (esp.p === 'polvo') cae(18, () => ({ x: W / 2 + azar(-90, 90), y: H * .74, vx: azar(-14, 14), vy: azar(-70, -20), vida: 1.6, tam: azar(3, 6), color: '#e0b277' }));
        if (esp.p === 'corazones') cae(2.2, () => ({ x: azar(W * .3, W * .85), y: H * .6, vy: azar(-50, -30), vx: azar(-10, 10), vida: 2.6, tam: azar(7, 12), tipo: 'corazon', color: '#e8705a' }));
        if (esp.p === 'niebla') cae(3, () => ({ x: azar(W), y: azar(H * .2, H * .9), vx: azar(-6, 6), vida: 3, tam: 2.2, color: '#8a7bb5' }));
        if (esp.p === 'sueno') cae(1.4, () => ({ x: azar(W * .45, W * .85), y: H * .62, vy: -26, vx: 8, vida: 2.6, tam: azar(16, 26), tipo: 'letra', letra: 'z', color: '#fff6e3' }));
      },
      pinta(c, L) {
        const { W, H, t } = L, P = piso(L), cambio = esp.c2 ? (esp.va ? (Math.sin(t * .35 - 1.2) + 1) / 2 : suave((t - .7) / 1.6)) : 0;
        if (esp.c === 'mitad') { M.cielo(c, W, H, 'luz'); c.save(); c.beginPath(); c.moveTo(W * .56, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(W * .44, H); c.clip(); M.cielo(c, W, H, 'noche'); M.chispas(c, W, H, t, .9); c.restore(); c.strokeStyle = 'rgba(255,253,247,.9)'; c.lineWidth = 6; c.beginPath(); c.moveTo(W * .56, 0); c.lineTo(W * .44, H); c.stroke(); }
        else { M.cielo(c, W, H, esp.c, esp.c2 || esp.c, cambio, mar ? P + 30 : P + 20); const osc = v => v === 'noche' ? 1 : 0; M.chispas(c, W, P, t, entre(osc(esp.c), osc(esp.c2 || esp.c), cambio)); }
        if (esp.r) M.rayos(c, W / 2, H * .46, W, t, '#fffdf7', .5 * (esp.c2 ? cambio : 1), 14);
        const de = g => { for (const q of cosas) if (g(q)) una(c, L, q, P, cambio); };
        de(q => q.gesto === 'baja' || q.gesto === 'cuelga' || q.gesto === 'crece');
        if (S) { M.cerro(c, W, H, x => P - 34 + onda(x + 40, 3, 20, 90), S[0], { sombra: .07 }); de(q => q.gesto === 'lejos'); M.cerro(c, W, H, x => P - 6 + onda(x, 1, 14, 80), S[1], { sombra: .09 }); M.cerro(c, W, H, x => P + 22 + onda(x, 4, 7, 70), S[2]); }
        if (mar) { de(q => q.gesto === 'sube'); for (let i = 0; i < 3; i++) M.cerro(c, W, H, x => P + i * (H - P) / 3.4 + Math.sin(x / 22 + t * (1.2 + i * .3) + i * 2) * 4.5, ['#a9d8e8', '#8ec3d6', '#5fa3bd'][i], { sombra: .07 }); }
        de(q => !['baja', 'cuelga', 'crece', 'lejos', 'sube'].includes(q.gesto));
        pp.pinta(c); marco(c, W, H, t);
        M.lanita(c, { x: 56, y: H - 5, s: .9, t, pose: yo.feliz ? 'feliz' : 'quieta', habla: Voz.suena(), ropa: op.ropa, farol: esp.c === 'oscuro' && !esp.c2, mira: .8 });
      },
    };
    function una(c, L, q, P, cambio) {
      if (q.v <= 0) { q.sx = null; return; }
      const { W, H, t } = L, e = q.v < 1 ? Math.max(.02, rebote(q.v)) : 1, b = q.brinco, alza = b ? Math.abs(Math.sin(b * Math.PI)) * 22 : 0, est = lim(H / 330, .72, 1.25), an = q.ancho * est;
      let X = W * q.x / 100, Y = H * q.y / 100, o = {};
      if (q.gesto === 'cuelga') { const r = M.cuelga(c, q.k, X, Y - (1 - Math.min(1, e)) * H * .6, an * (1 + b * .1), t + q.f); X = r.x; Y = r.y; q.sx = X; q.sy = Y; return; }
      if (q.gesto === 'baja') Y = entre(H * .2, P + 40, (Math.sin(t * .35 - 1.2) + 1) / 2);
      else if (q.gesto === 'crece') { M.pon(c, q.k, X, Y - alza, an * e, { giro: q.k === 'luz' && !M.calma ? t * .15 : Math.sin(t) * .03 }); q.sx = X; q.sy = Y; return; }
      else if (q.gesto === 'vuela') { X += M.calma ? 0 : Math.cos(t * .55 + q.f) * 38; Y += Math.sin(t * 1.4 + q.f) * 10; o = { giro: Math.sin(t * 1.4 + q.f) * .07, sy: 1 + Math.sin(t * 7 + q.f) * .05, sx: Math.sin(t * .55 + q.f) > 0 ? -1 : 1 }; }
      else if (q.gesto === 'nada') { const v = 24 + q.f * 5, dir = q.f % 3.8 > 1.8 ? -1 : 1, an0 = W + an * 1.4, r = M.calma ? X : (((X + dir * t * v) % an0) + an0) % an0 - an * .7; X = r; Y += Math.sin(t * 2 + q.f) * 7; o = { sx: -dir, giro: Math.sin(t * 2 + q.f) * .06 }; }
      else if (q.gesto === 'sube') { Y = entre(H + an * .6, P + H * (q.y / 100), suave(q.v < 1 ? q.v : 1)); M.pon(c, q.k, X, Y - alza, an, { pie: true }); q.sx = X; q.sy = Y - an * .4; return; }
      else {
        const g = P + (q.gesto === 'lejos' ? -16 : 26 + q.y); let dir = 1; if (q.gesto === 'anda' && !M.calma) { X += Math.sin(t * .6 + q.f) * 20; dir = Math.cos(t * .6 + q.f) > 0 ? 1 : -1; }
        const planta = /arbol|flor|trigo|uva|semilla/.test(q.k); M.pon(c, q.k, X, g - alza, an, { pie: true, sx: dir * (e < 1 ? .55 + .45 * e : 1 + b * .06), sy: e * (1 - b * .05), giro: M.calma ? 0 : planta ? Math.sin(t * 1.2 + q.f) * .03 : q.gesto === 'anda' ? Math.sin(t * 5 + q.f) * .03 : 0 }); q.sx = X; q.sy = g - an * .42; return;
      }
      M.pon(c, q.k, X, Y - alza, an * e, o); q.sx = X; q.sy = Y;
    }
    M.carga(cosas.map(q => q.k));
    return M.lienzo(caja, esc, { minAlto: 250 });
  }
  return { abre, marco, SUELOS };
})();
