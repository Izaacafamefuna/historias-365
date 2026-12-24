// Los juegos de acción. Todos se ganan: equivocarse solo da una pista. Cada uno enseña el gesto antes del primer toque.
const Juegos = (() => {
  'use strict';
  const M = Motor, { TAU, lim, entre, suave, rebote, azar, onda, mezcla } = M, fx = Sonido.fx;
  const NUM = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce'.split(' ');
  const lejos = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const TECHO = 78; // espacio de la barra de arriba
  function campo(c, L, P, S, corre = 0, noche = 0) { const { W, H } = L; M.cerro(c, W, H, x => P - 58 + onda(x + corre * .3, 3, 26, 110), S[0], { sombra: .07 }); M.cerro(c, W, H, x => P - 18 + onda(x + corre * .6, 1, 15, 80), S[1], { sombra: .09 }); M.cerro(c, W, H, x => P + 14 + onda(x + corre, 4, 7, 70), S[2]); }

  /* 1. Farol: la luz sigue al dedo y descubre lo escondido */
  function farol(J, { busca = 'luz', n = 6, fondo = 'vacio', ancho = 62, uno = 'luz' }) {
    const tapa = document.createElement('canvas'); let cosas = null, claro = 0, hallo = 0, fin = 0; const luz = { x: 195, y: 330, r: 84 };
    const adorno = fondo === 'vacio' ? [] : ['arbol', 'arbol', 'nube'];
    return {
      claves: [busca, ...adorno], ve: () => cosas,
      mide(L) {
        if (cosas) return; const cel = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cel.push([i, j]);
        cosas = mezcla(cel).slice(0, n).map(([i, j]) => ({ x: L.W * (.18 + i * .32) + azar(-18, 18), y: TECHO + 84 + (L.H - TECHO - 234) * (j + .35) / 2.7 + azar(-14, 14), e: 0, ya: 0, f: azar(6) }));
      },
      mueve(dt, L) {
        const t = L.t; fin = Math.max(0, fin - dt);
        if (L.toca) { luz.x = entre(luz.x, L.dedo.x, Math.min(1, dt * 16)); luz.y = entre(luz.y, L.dedo.y - 44, Math.min(1, dt * 16)); }
        else if (!J.tocado) { luz.x = L.W / 2 + Math.cos(t * 1.1) * 105; luz.y = L.H * .44 + Math.sin(t * 1.7) * 80; }
        luz.r = 88 + Math.sin(t * 6) * 2;
        for (const q of cosas) {
          if (q.ya) { q.ya = Math.min(1, q.ya + dt * 1.4); continue; }
          if (J.tocado && lejos(q, luz) < 58) { q.e += dt * 3; if (q.e >= 1) { q.ya = .01; hallo++; fx.estrella(hallo); J.pp.brota(q.x, q.y, 16); J.avance(hallo, n); if (hallo === n) { fx.brillo(); J.gana(J.cfg.fin || '¡Encendiste toda la luz!'); } else J.di(NUM[hallo]); } } else q.e = Math.max(0, q.e - dt);
        }
        claro = entre(claro, hallo === n ? 1 : hallo / n * .42, Math.min(1, dt * 1.8));
      },
      pinta(c, L) {
        const { W, H, t } = L, P = H - 150;
        if (fondo === 'vacio') { M.cielo(c, W, H, 'luz'); M.rayos(c, W / 2, H * .45, H, t, '#fffdf7', .5); for (let i = 0; i < 3; i++) M.cerro(c, W, H, x => P + i * 44 + Math.sin(x / 26 + t * (1 + i * .3) + i) * 5, ['#a9d8e8', '#8ec3d6', '#5fa3bd'][i], { sombra: .08 }); }
        else { M.cielo(c, W, H, 'dia'); M.pon(c, 'nube', W * .76, 150, 92); campo(c, L, P, Escena.SUELOS[fondo] || Escena.SUELOS.campo); M.pon(c, 'arbol', W * .14, P + 18, 150, { pie: true }); M.pon(c, 'arbol', W * .9, P + 30, 180, { pie: true }); }
        for (const q of cosas) { const k = q.ya ? 1 + (1 - rebote(q.ya)) * .5 : 1 + q.e * .25; M.pon(c, busca, q.x, q.y, ancho * k * (q.ya ? 1.12 : 1), { giro: M.calma ? 0 : Math.sin(t * 2 + q.f) * .12 }); }
        // oscuridad con huecos de luz
        const w = Math.ceil(W / 2), h = Math.ceil(H / 2); if (tapa.width !== w || tapa.height !== h) { tapa.width = w; tapa.height = h; }
        const k = tapa.getContext('2d'); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, w, h); k.fillStyle = `rgba(20,14,42,${.965 * (1 - claro)})`; k.fillRect(0, 0, w, h); k.globalCompositeOperation = 'destination-out';
        const hueco = (x, y, r) => { const g = k.createRadialGradient(x / 2, y / 2, r * .1, x / 2, y / 2, r / 2); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.62, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.beginPath(); k.arc(x / 2, y / 2, r / 2, 0, TAU); k.fill(); };
        hueco(luz.x, luz.y, luz.r); for (const q of cosas) if (q.ya) hueco(q.x, q.y, 60 * q.ya + 10);
        c.drawImage(tapa, 0, 0, W, H);
        for (const q of cosas) if (!q.ya && !M.calma && Math.sin(t * .9 + q.f * 3) > .955) { M.estrella(c, q.x, q.y, 7, t); c.fillStyle = 'rgba(253,231,166,.85)'; c.fill(); }
        J.pp.pinta(c); if (!J.tocado) M.mano(c, luz.x, luz.y + 44);
      },
    };
  }

  /* 2. Riego: la nube sigue al dedo y la lluvia hace crecer las plantas */
  function riego(J, { plantas = ['flor', 'trigo', 'arbol', 'uva', 'flor'], nombres = [] }) {
    const n = plantas.length, nube = { x: 195, y: 214 }, gotas = []; let pl = null, listas = 0, cae = 0; const yo = { x: 60, dir: 1 };
    return {
      claves: ['nube', ...plantas], ve: () => pl, mide(L) { pl ||= plantas.map((k, i) => ({ k, a: 0, ya: 0, f: i })); pl.forEach((p, i) => p.x = L.W * (i + .5) / n); },
      mueve(dt, L) {
        const { t } = L, P = L.H - 190, meta = L.toca ? L.dedo.x : J.tocado ? nube.x : L.W / 2 + Math.sin(t * 1.3) * L.W * .3; nube.x = entre(nube.x, lim(meta, 40, L.W - 40), Math.min(1, dt * 11));
        if (L.toca || !J.tocado) { cae += dt * 44; while (cae > 1) { cae--; gotas.push({ x: nube.x + azar(-36, 36), y: nube.y + 34, v: azar(420, 560) }); if (Math.random() < .12) fx.gota(); } }
        for (let i = gotas.length; i--;) {
          const g = gotas[i]; g.y += g.v * dt; if (g.y < P + 34) continue; gotas.splice(i, 1); if (Math.random() < .35) J.pp.echa(1, () => ({ x: g.x, y: P + 30, vx: azar(-40, 40), vy: azar(-70, -30), g: 300, vida: .35, tam: 3, color: '#a9d8e8' }));
          if (!J.tocado) continue; const p = pl.reduce((a, b) => Math.abs(b.x - g.x) < Math.abs(a.x - g.x) ? b : a); if (Math.abs(p.x - g.x) > L.W / n * .62 || p.a >= 1) continue; p.a = Math.min(1, p.a + .032);
          if (p.a >= 1) { p.ya = .01; listas++; fx.brota(listas * 2); J.pp.brota(p.x, P - 40, 18); J.avance(listas, n); if (listas === n) J.gana(J.cfg.fin || '¡Qué bonito jardín!'); else J.di(cap(nombres[p.f] || '¡Muy bien!')); }
        }
        for (const p of pl) if (p.ya) p.ya = Math.min(1, p.ya + dt * 1.3);
        const d = nube.x - yo.x; if (Math.abs(d) > 14) { yo.dir = Math.sign(d); yo.x += yo.dir * Math.min(Math.abs(d), dt * 150); yo.anda = true; } else yo.anda = false;
      },
      pinta(c, L) {
        const { W, H, t } = L, P = H - 190, v = pl.reduce((s, p) => s + p.a, 0) / n; M.cielo(c, W, H, 'tarde', 'dia', v, P); if (listas === n) M.rayos(c, W / 2, P, H, t, '#fffdf7', .3);
        const A = Escena.SUELOS.seco, B = Escena.SUELOS.jardin; campo(c, L, P, [0, 1, 2].map(i => M.css(M.tono(A[i], B[i], v))));
        for (const p of pl) {
          const y = P + 36, e = p.ya ? rebote(p.ya) : 0, tam = 118 * (.2 + .8 * suave(p.a)) * (1 + .1 * Math.sin(e * Math.PI));
          c.fillStyle = '#8f6a48'; c.beginPath(); c.ellipse(p.x, y + 2, 26, 9, 0, 0, TAU); c.fill();
          if (p.a < .22) { c.strokeStyle = M.TINTA; c.lineWidth = 9; c.lineCap = 'round'; const h = 8 + p.a * 90; c.beginPath(); c.moveTo(p.x, y); c.lineTo(p.x, y - h); c.stroke(); c.strokeStyle = '#7fb87a'; c.lineWidth = 4; c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(p.x + s * 8, y - h - 3, 9, 5, -s * .5, 0, TAU); c.fillStyle = '#7fb87a'; c.fill(); c.lineWidth = 3; c.strokeStyle = M.TINTA; c.stroke(); } }
          else M.pon(c, p.k, p.x, y + 4, tam, { pie: true, giro: M.calma ? 0 : Math.sin(t * 1.6 + p.f) * .03 });
          if (p.a > 0 && p.a < 1) { M.caja(c, p.x - 24, y + 18, 48, 10, 5); c.fillStyle = 'rgba(255,253,247,.85)'; c.fill(); M.caja(c, p.x - 24, y + 18, Math.max(10, 48 * p.a), 10, 5); c.fillStyle = '#5fa3bd'; c.fill(); }
        }
        c.strokeStyle = '#5fa3bd'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); for (const g of gotas) { c.moveTo(g.x, g.y); c.lineTo(g.x, g.y - 11); } c.stroke();
        M.pon(c, 'nube', nube.x, nube.y + Math.sin(t * 2) * 3, 132); M.lanita(c, { x: yo.x, y: H - 40, s: .95, dir: yo.dir, t, pose: listas === n ? 'feliz' : yo.anda ? 'anda' : 'quieta', ropa: J.ropa });
        J.pp.pinta(c); if (!J.tocado) M.mano(c, nube.x, nube.y + 26);
      },
    };
  }

  /* 3. Une las estrellas contando */
  const FIG = {
    estrella: { k: 'estrella', q: 'una estrella', p: [[.5, .05], [.78, .95], [.04, .38], [.96, .38], [.22, .95]] }, luna: { k: 'luna', q: 'la luna', p: [[.62, .04], [.28, .14], [.08, .45], [.2, .8], [.55, .97], [.88, .82], [.55, .66], [.48, .35]] },
    pez: { k: 'pez', q: 'un pez', p: [[.02, .5], [.3, .2], [.62, .3], [.96, .1], [.96, .9], [.62, .7], [.3, .8]] }, casa: { k: 'casa', q: 'una casa', p: [[.12, .95], [.12, .42], [.5, .05], [.88, .42], [.88, .95]] },
    corona: { k: 'corona', q: 'una corona', p: [[.1, .9], [.04, .2], [.3, .55], [.5, .08], [.7, .55], [.96, .2], [.9, .9]] }, corazon: { k: 'corazon', q: 'un corazón', p: [[.5, .95], [.1, .5], [.12, .15], [.35, .06], [.5, .28], [.65, .06], [.88, .15], [.9, .5]] },
    barca: { k: 'barca', q: 'una barca', p: [[.04, .62], [.2, .95], [.8, .95], [.96, .62], [.55, .62], [.55, .05], [.88, .5]] }, sol: { k: 'sol', q: 'el sol', p: [[.5, .04], [.82, .18], [.96, .5], [.82, .82], [.5, .96], [.18, .82], [.04, .5], [.18, .18]] },
  };
  function puntos(J, { figuras = ['estrella', 'luna'] }) {
    let r = 0, va = 0, pts = [], lista = 0, L0 = null, hecho = 0; const total = figuras.reduce((s, f) => s + FIG[f].p.length, 0);
    const arma = L => { const f = FIG[figuras[r]], w = Math.min(L.W * .72, 300), x = (L.W - w) / 2, y = TECHO + 116; pts = f.p.map(([a, b]) => ({ x: x + a * w, y: y + b * w * 1.02 })); };
    const prueba = (p, L) => { if (lista || va >= pts.length) return; if (lejos(p, pts[va]) < 40) { va++; hecho++; fx.estrella(va); J.pp.brota(pts[va - 1].x, pts[va - 1].y, 8, { tam: 5 }); J.avance(hecho, total); if (va === pts.length) { lista = .01; fx.brillo(); J.di(`¡Es ${FIG[figuras[r]].q}!`); J.pp.brota(L.W / 2, TECHO + 262, 26); } else J.di(NUM[va]); } };
    return {
      claves: figuras.map(f => FIG[f].k), ve: () => ({ pts, va, lista }), mide(L) { L0 = L; arma(L); }, baja: prueba, arrastra: prueba,
      mueve(dt, L) { if (!lista) return; lista += dt; if (lista > 2.3) { if (r + 1 < figuras.length) { r++; va = 0; lista = 0; arma(L); } else if (lista < 900) { lista = 999; J.gana(J.cfg.fin || '¡Encendiste el cielo!'); } } },
      pinta(c, L) {
        const { W, H, t } = L, P = H - 130; M.cielo(c, W, H, 'noche', 'noche', 0, P); M.chispas(c, W, P, t, .7); campo(c, L, P, Escena.SUELOS.noche);
        const f = FIG[figuras[r]], cierra = lista > 0; c.lineJoin = c.lineCap = 'round';
        if (cierra) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.fillStyle = `rgba(253,231,166,${Math.min(.35, lista * .4)})`; c.fill(); }
        for (const [g, k] of [[14, 'rgba(246,189,75,.35)'], [5, '#fde7a6']]) { c.lineWidth = g; c.strokeStyle = k; c.beginPath(); for (let i = 0; i < va; i++) i ? c.lineTo(pts[i].x, pts[i].y) : c.moveTo(pts[i].x, pts[i].y); if (cierra) c.closePath(); else if (L.toca && va) c.lineTo(L.dedo.x, L.dedo.y); c.stroke(); }
        pts.forEach((p, i) => { const ya = i < va, sig = i === va && !cierra, s = sig && !M.calma ? 1 + Math.sin(t * 6) * .14 : 1; if (sig) { c.fillStyle = 'rgba(246,189,75,.3)'; c.beginPath(); c.arc(p.x, p.y, 34 * s, 0, TAU); c.fill(); } M.estrella(c, p.x, p.y, (ya ? 21 : 24) * s, ya ? t * .5 : 0, .56); c.fillStyle = ya ? '#f6bd4b' : '#fffdf7'; c.fill(); c.lineWidth = 4; c.strokeStyle = M.TINTA; c.stroke(); if (!ya) M.texto(c, String(i + 1), p.x, p.y + 1, 17); });
        if (cierra) M.pon(c, f.k, W / 2, TECHO + 116 + Math.min(W * .72, 300) / 2, 230 * rebote((lista - .5) / 1.1));
        M.lanita(c, { x: 62, y: H - 30, s: .95, t, pose: cierra ? 'feliz' : 'quieta', habla: Voz.suena() && !cierra, ropa: J.ropa }); J.pp.pinta(c);
        if (!J.tocado && pts.length) { const k = (t * .45) % 2, i = Math.min(1, Math.floor(k)), u = suave(k - i); M.mano(c, entre(pts[i].x, pts[i + 1].x, u), entre(pts[i].y, pts[i + 1].y, u) + 6); }
      },
    };
  }

  /* 4. Cada animal a su lugar */
  const CASA = { mar: 'en el mar', cielo: 'en el cielo', tierra: 'en la tierra' };
  function lugares(J, { animales }) {
    const cola = animales.map(([k, z, nombre, ancho = 92]) => ({ k, z, nombre, ancho, x: 0, y: 0, ya: 0, v: 0, f: azar(6) })); let i = 0, lleva = null, vuelve = 0, listo = 0, marca = null, marcaT = 0;
    const zonas = L => ({ cielo: [TECHO, L.H * .36], tierra: [L.H * .36, L.H * .69], mar: [L.H * .69, L.H] });
    const centro = L => ({ x: L.W / 2, y: L.H * .52 });
    const llama = L => { const q = cola[i]; if (!q) return; Object.assign(q, centro(L), { v: 0 }); fx.salto(); J.di(`${cap(q.nombre)}. ¿Dónde vive?`); };
    let empezo = false;
    return {
      claves: [...cola.map(q => q.k), 'nube'], ve: () => ({ cola, i }), mide(L) { if (!empezo) { empezo = true; const q = cola[0]; Object.assign(q, centro(L)); } },
      baja(p, L) { const q = cola[i]; if (q && !q.ya && lejos(p, q) < 74) { lleva = q; fx.toque(); } }, arrastra(p) { if (lleva) { lleva.x = p.x; lleva.y = p.y - 12; } },
      sube(p, L) {
        if (!lleva) return; const q = lleva; lleva = null; const Z = zonas(L), z = q.y < Z.cielo[1] ? 'cielo' : q.y > Z.mar[0] ? 'mar' : 'tierra'; const ce = centro(L); if (z === 'tierra' && q.z !== 'tierra' && lejos(q, ce) < 40) return;
        if (z === q.z) { q.ya = .01; const [a, b] = Z[z]; q.y = lim(q.y, a + 46, b - (z === 'mar' ? 40 : 30)); q.x = lim(q.x, 54, L.W - 54); q.x0 = q.x; q.y0 = q.y; listo++; fx.bien(); J.pp.brota(q.x, q.y, 14); marca = z; marcaT = .6; J.avance(listo, cola.length); i++; if (i === cola.length) J.gana(J.cfg.fin || '¡Todos están en su lugar!'); else setTimeout(() => J.vivo() && llama(L), 750); }
        else { fx.mal(); vuelve = 1; J.di(`${cap(q.nombre)} vive ${CASA[q.z]}.`); }
      },
      mueve(dt, L) { marcaT = Math.max(0, marcaT - dt); const q = cola[i]; if (q) { q.v = Math.min(1, q.v + dt * 1.6); if (vuelve && !lleva) { const ce = centro(L); q.x = entre(q.x, ce.x, Math.min(1, dt * 9)); q.y = entre(q.y, ce.y, Math.min(1, dt * 9)); if (lejos(q, ce) < 3) vuelve = 0; } } for (const a of cola) if (a.ya) a.ya += dt; },
      pinta(c, L) {
        const { W, H, t } = L, Z = zonas(L); M.cielo(c, W, H, 'dia', 'dia', 0, Z.cielo[1] + 40); M.cuelga(c, 'nube', W * .17, 142, 84, t); M.cuelga(c, 'nube', W * .84, 176, 66, t + 2); const S = Escena.SUELOS.campo;
        M.cerro(c, W, H, x => Z.cielo[1] + onda(x, 3, 16, 90), S[1], { sombra: .09 }); M.cerro(c, W, H, x => Z.cielo[1] + 58 + onda(x, 1, 10, 80), S[2]);
        const de = z => cola.forEach(q => { if (!q.ya || q.z !== z) return; let X = q.x0, Y = q.y0, o = {}; if (!M.calma) { if (z === 'mar') { const d = Math.cos(t * .5 + q.f); X += Math.sin(t * .5 + q.f) * 46; Y += Math.sin(t * 2 + q.f) * 5; o = { sx: d > 0 ? -1 : 1, giro: Math.sin(t * 2 + q.f) * .08 }; } else if (z === 'cielo') { X += Math.sin(t * .6 + q.f) * 40; Y += Math.sin(t * 1.5 + q.f) * 9; o = { sx: Math.cos(t * .6 + q.f) > 0 ? 1 : -1, sy: 1 + Math.sin(t * 8 + q.f) * .05 }; } else { Y -= Math.abs(Math.sin(t * 2.2 + q.f)) * 5; o = { giro: Math.sin(t * 2.2 + q.f) * .04 }; } } q.x = X; q.y = Y; M.pon(c, q.k, X, Y, q.ancho * .86, o); });
        de('cielo'); de('tierra'); for (let k = 0; k < 3; k++) { M.cerro(c, W, H, x => Z.mar[0] + k * 46 + Math.sin(x / 22 + t * (1.2 + k * .3) + k * 2) * 5, ['#a9d8e8', '#8ec3d6', '#5fa3bd'][k], { sombra: .08 }); if (k === 2) de('mar'); }
        if (marcaT) { const [a, b] = Z[marca]; c.fillStyle = `rgba(255,253,247,${marcaT * .5})`; c.fillRect(0, a, W, b - a); }
        const q = cola[i]; if (q && !q.ya) { const e = rebote(q.v), s = lleva ? 1.15 : 1 + (M.calma ? 0 : Math.sin(t * 3) * .03); c.fillStyle = 'rgba(255,253,247,.4)'; if (!lleva) { c.beginPath(); c.arc(q.x, q.y, 74 * e, 0, TAU); c.fill(); } M.pon(c, q.k, q.x, q.y, q.ancho * 1.3 * e * s, { giro: lleva ? Math.sin(t * 9) * .06 : 0 }); if (!J.tocado) { const u = suave((t * .55) % 1.4), Y = entre(q.y, (Z[q.z][0] + Z[q.z][1]) / 2, u); M.mano(c, q.x + 10, Y + 16, 0, 1 - Math.max(0, u * 1.2 - .9)); } }
        J.pp.pinta(c);
      },
    };
  }

  /* 5. Escondidas: los animales se asoman y hay que saludarlos */
  function escondidas(J, { quienes, n = 8, testigos = true }) {
    let mat = null, hola = 0, sig = .4, ultimo = -1, orden = mezcla(quienes), oi = 0, baile = 0;
    const lugar = [[.23, .34], [.76, .36], [.5, .48], [.17, .6], [.82, .61], [.5, .74]];
    return {
      claves: [...quienes.map(q => q[0]), 'arbol', ...(testigos ? ['pareja'] : [])], ve: () => mat, mide(L) { mat ||= lugar.map(() => ({ q: null, v: 0, t: 0, s: 0 })); mat.forEach((m, i) => { m.x = L.W * lugar[i][0]; m.y = TECHO + 30 + (L.H - TECHO - 60) * lugar[i][1]; }); },
      baja(p) { if (baile) return; for (const m of mat) if (m.q && m.v > .3 && !m.s && Math.abs(p.x - m.x) < 64 && p.y > m.y - 120 && p.y < m.y + 20) { m.s = .01; hola++; fx.estrella(hola); J.pp.brota(m.x, m.y - 62, 9, { tipo: 'corazon', color: '#e8705a', tam: 8 }); J.avance(Math.min(hola, n), n); if (hola >= n) { baile = .01; J.gana(J.cfg.fin || '¡Saludaste a todos!'); } else J.di(`¡Hola, ${m.q[1]}!`); return; } J.pp.brota(p.x, p.y, 3, { color: '#7fb87a', tipo: 'papel' }); },
      mueve(dt, L) {
        if (baile) { baile += dt; for (const [i, m] of mat.entries()) { m.q ||= orden[i % orden.length]; m.v = Math.min(1, m.v + dt * 2); } return; }
        sig -= dt; const dura = entre(2.7, 1.7, hola / n);
        if (sig <= 0) { const li = mat.map((m, i) => i).filter(i => !mat[i].q && i !== ultimo); if (li.length > 2) { const i = li[Math.random() * li.length | 0]; ultimo = i; mat[i].q = orden[oi++ % orden.length]; mat[i].t = dura; mat[i].v = 0; mat[i].s = 0; fx.paso(); } sig = J.tocado ? entre(1.15, .75, hola / n) : 1.6; }
        for (const m of mat) { if (!m.q) continue; if (m.s) { m.s += dt; if (m.s > .75) m.v -= dt * 4; } else { m.t -= dt; m.v = m.t > 0 ? Math.min(1, m.v + dt * 4) : m.v - dt * 3; } if (m.v <= 0 && (m.s || m.t <= 0)) { m.q = null; m.v = 0; m.s = 0; } }
      },
      pinta(c, L) {
        const { W, H, t } = L; M.cielo(c, W, H, 'dia', 'dia', 0, H * .34); const S = Escena.SUELOS.jardin; M.cerro(c, W, H, x => H * .2 + onda(x, 3, 18, 90), S[0], { sombra: .07 }); M.pon(c, 'arbol', W * .5, H * .3, 210, { pie: true }); M.cerro(c, W, H, x => H * .29 + onda(x, 1, 12, 80), S[1], { sombra: .08 }); M.cerro(c, W, H, x => H * .46 + onda(x, 5, 10, 90), '#77b873', { sombra: .07 }); M.cerro(c, W, H, x => H * .7 + onda(x, 2, 9, 70), S[2], { sombra: .07 });
        mat.forEach((m, i) => { const e = suave(m.v), h = m.s ? Math.abs(Math.sin(m.s * 9)) * 20 : 0, g = baile && !M.calma ? Math.abs(Math.sin(t * 5 + i)) * 16 : 0; if (m.q) M.pon(c, m.q[0], m.x, m.y - 74 * e + 26 - h - g, 104, { giro: M.calma ? 0 : Math.sin(t * 3 + i) * .07 }); const tiembla = m.q && m.v < .5 && !M.calma ? Math.sin(t * 30) : 0; M.arbusto(c, m.x, m.y + 26, 1.12, i % 2 ? '#5fa062' : '#6aae66', tiembla); });
        if (testigos) M.pon(c, 'pareja', W * .84, H - 16, 112, { pie: true, giro: M.calma ? 0 : Math.sin(t * 2) * .03 }); M.lanita(c, { x: 56, y: H - 22, s: .9, t, pose: baile ? 'feliz' : 'quieta', ropa: J.ropa, habla: Voz.suena() });
        J.pp.pinta(c); if (!J.tocado) { const m = mat.find(m => m.q && m.v > .8); if (m) M.mano(c, m.x + 12, m.y - 40, (t * 1.6) % 1); }
      },
    };
  }

  /* 6. Carrera: brincar piedras y juntar estrellas */
  function carrera(J, { quien = 'camello', junta = 'estrella', regalos = [], meta = 'casa', largo = 7600, suelo = 'arena', noche = true, destino = 'Belén' }) {
    let x = 0, v = 0, y = 0, vy = 0, aire = false, golpe = 0, pide = 0, hechos = 0, llego = 0, lento = 0; const cosas = [];
    { let p = 760, i = 0; while (p < largo - 700) { const g = 480 + azar(170) - p / largo * 70; cosas.push({ t: 'piedra', x: p, f: i }); const m = 5; for (let j = 0; j < m; j++) cosas.push({ t: 'junta', x: p + (j - 2) * 46, y: 74 + Math.sin(j / (m - 1) * Math.PI) * 74, f: j }); if (i % 2) for (let j = 0; j < 3; j++) cosas.push({ t: 'junta', x: p + g / 2 + (j - 1) * 46, y: 46, f: j }); p += g; i++; } regalos.forEach(([k, nombre], j) => cosas.push({ t: 'regalo', k, nombre, x: largo * (j + 1) / (regalos.length + 1) + 40, y: 128, f: j })); }
    const S = Escena.SUELOS[suelo] || Escena.SUELOS.campo, cx = 104, tam = quien === 'camello' ? .84 : 1.05;
    const salta = () => { pide = .14; };
    return {
      claves: [junta, meta, 'estrella', ...regalos.map(r => r[0]), ...(quien === 'camello' || quien === 'lanita' ? [] : [quien])],
      baja: salta, puntaje: () => hechos, ve: () => ({ cosas, x, y, cx }),
      mueve(dt, L) {
        const vmax = 262; if (!J.tocado) { v = entre(v, 120, dt * 2); } else v = entre(v, llego ? 0 : golpe > 0 ? 90 : vmax, Math.min(1, dt * (llego ? 1.6 : 2.4)));
        x += v * dt; golpe = Math.max(0, golpe - dt); pide = Math.max(0, pide - dt); if (!J.tocado && x > 380) x = 380;
        if (pide && !aire && !llego) { aire = true; vy = 585; pide = 0; fx.salto(); J.pp.echa(6, () => ({ x: cx - 20 + azar(-14, 14), y: L.H - 170, vx: azar(-90, -10), vy: azar(-50, -10), vida: .5, tam: azar(4, 8), color: '#f0d3a4', alfa: .7 })); }
        if (aire) { vy -= (L.toca && vy > 0 ? 1180 : 1620) * dt; y += vy * dt; if (y <= 0) { y = 0; aire = false; vy = 0; fx.paso(); } }
        for (const q of cosas) {
          if (q.ya) { if (q.t === 'piedra') { q.ya += dt; } continue; } const X = q.x - x + cx; if (X < -80 || X > 460) continue;
          if (q.t === 'piedra') { if (Math.abs(X - cx - 6) < 38 && y < 34 && !golpe) { golpe = 1; q.ya = .01; fx.golpe(); lento++; J.pp.brota(X, L.H - 186, 9, { color: '#c98d5b', tipo: 'punto' }); if (lento === 1 || lento % 4 === 0) J.di('¡Toca para brincar!'); } }
          else if (Math.abs(X - cx - 14) < 46 && Math.abs(q.y - (y + 62)) < 56) { q.ya = 1; const Y = L.H - 164 - q.y; if (q.t === 'regalo') { fx.brillo(); J.di(cap(q.nombre)); J.pp.brota(X, Y, 20); J.regalos = (J.regalos || 0) + 1; } else { hechos++; fx.estrella(hechos % 8); J.pp.brota(X, Y, 5, { tam: 5, vida: .4 }); } J.puntos(hechos); }
        }
        J.barra(lim(x / (largo - 330), 0, 1)); if (!llego && x > largo - 330) { llego = .01; J.gana(J.cfg.fin || `¡Llegaste a ${destino}!`); } if (llego) llego += dt;
      },
      pinta(c, L) {
        const { W, H, t } = L, P = H - 164; M.cielo(c, W, H, noche ? 'noche' : 'dia', noche ? 'noche' : 'dia', 0, P); if (noche) M.chispas(c, W, P, t, .95, x * .05);
        const ex = W * .76 + Math.sin(t * .7) * 6, ey = 188; M.rayos(c, ex, ey, 190, t, '#fde7a6', .26, 10); M.pon(c, 'estrella', ex, ey, 96 + Math.sin(t * 3) * 4);
        M.cerro(c, W, H, u => P - 96 + onda(u + x * .16, 3, 34, 130), S[0], { sombra: .08 }); M.cerro(c, W, H, u => P - 46 + onda(u + x * .4, 1, 22, 100), S[1], { sombra: .1 }); M.cerro(c, W, H, u => P + 6 + onda(u + x, 4, 3, 90), S[2]);
        c.strokeStyle = 'rgba(255,253,247,.4)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); for (let i = -1; i < W / 90 + 1; i++) { const X = i * 90 - x % 90; c.moveTo(X, P + 54 + (i & 1) * 26); c.lineTo(X + 26, P + 54 + (i & 1) * 26); } c.stroke();
        const fin = largo - x + cx + 60; if (fin < W + 200) M.pon(c, meta, fin, P + 18, 190, { pie: true });
        for (const q of cosas) {
          const X = q.x - x + cx; if (X < -80 || X > W + 80) continue;
          if (q.t === 'piedra') { const k = q.ya || 0; if (k > 1) continue; c.save(); c.translate(X + k * 180, P + 12 - Math.sin(k * Math.PI) * 90); c.rotate(k * 7); const l = [[-13, -10, 13], [6, -15, 16], [19, -7, 10]]; M.bolas(c, l, M.BLANCO, M.BLANCO, 4); M.bolas(c, l, '#a898a8', M.TINTA); c.restore(); }
          else if (!q.ya) { const Y = P - q.y + Math.sin(t * 4 + q.f) * 3; if (q.t === 'regalo') { c.fillStyle = 'rgba(253,231,166,.35)'; c.beginPath(); c.arc(X, Y, 44 + Math.sin(t * 5) * 3, 0, TAU); c.fill(); M.pon(c, q.k, X, Y, 72); } else if (junta === 'estrella') { M.estrella(c, X, Y, 15, Math.sin(t * 2 + q.f) * .3, .55); c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = M.BLANCO; c.stroke(); c.fillStyle = '#f6bd4b'; c.fill(); c.lineWidth = 3; c.strokeStyle = M.TINTA; c.stroke(); } else M.pon(c, junta, X, Y, 46); }
        }
        c.fillStyle = `rgba(43,33,64,${.22 - y * .0009})`; c.beginPath(); c.ellipse(cx, P + 16, 48 - y * .12, 8, 0, 0, TAU); c.fill();
        const inc = aire ? lim(-vy / 2600, -.2, .2) : golpe ? Math.sin(golpe * 24) * .08 : 0; if (golpe && Math.sin(golpe * 40) > .3) c.globalAlpha = .55;
        const rapido = v / 262;
        if (quien === 'camello') M.camello(c, { x: cx, y: P + 16, s: tam, t: llego > 1.5 ? 0 : t * (.35 + rapido * .65), alto: y, incl: inc, aire, carga: k => M.lanita(k, { x: cx - 6, y: P + 16 - y - 74 * tam - (aire ? 0 : Math.abs(Math.sin(t * (.35 + rapido * .65) * 13)) * 5 * tam), s: .56, t, pose: llego ? 'feliz' : aire ? 'salta' : 'quieta', ropa: J.ropa, incl: inc }) });
        else if (quien === 'lanita') M.lanita(c, { x: cx, y: P + 16, s: tam, t: t * (.4 + rapido * .6), alto: y, incl: inc, pose: llego > 1.4 ? 'feliz' : aire ? 'salta' : 'corre', ropa: J.ropa });
        else { M.pon(c, quien, cx, P + 20 - y - (aire ? 0 : Math.abs(Math.sin(t * 11)) * 7), 148, { pie: true, giro: inc + (aire ? 0 : Math.sin(t * 11) * .05), sx: 1 }); M.lanita(c, { x: cx - 8, y: P - 58 - y, s: .52, t, ropa: J.ropa, incl: inc }); }
        c.globalAlpha = 1; J.pp.pinta(c); if (!J.tocado) M.mano(c, W * .62, H * .62, (t * 1.4) % 1);
      },
    };
  }

  /* 7. Contar ovejitas: brincan la cerca y se duermen */
  function ovejitas(J, { n = 7 }) {
    const ov = Array.from({ length: n }, (_, i) => ({ i, e: 'fila', x: -60 - i * 92, y: 0, k: 0 })); let va = 0, cuenta = 0, brilla = 0, fin = 0;
    const cerca = L => L.W * .5, sitio = (i, L) => ({ x: L.W * (.6 + (i % 3) * .145) + (i / 3 | 0) * 9, y: 6 + (i / 3 | 0) * 44 });
    return {
      claves: ['luna'], ve: () => ({ ov, va }),
      baja(p, L) { const o = ov[va]; if (!o || o.e !== 'fila' || o.x < 60) return; if (fin) return; o.e = 'brinca'; o.k = 0; o.x0 = o.x; va++; fx.salto(); },
      mueve(dt, L) {
        brilla = Math.max(0, brilla - dt); const ce = cerca(L);
        ov.forEach((o, i) => {
          if (o.e === 'fila') { const m = ce - 74 - (i - va) * 74; o.anda = o.x < m - 2; if (o.anda) o.x = Math.min(m, o.x + dt * 150); }
          else if (o.e === 'brinca') { o.k = Math.min(1, o.k + dt / .85); o.x = entre(o.x0, ce + 58, o.k); o.y = -Math.sin(o.k * Math.PI) * 118; if (o.k >= .5 && !o.c) { o.c = true; cuenta++; brilla = .9; fx.estrella(cuenta - 1); J.di(cap(NUM[cuenta])); J.avance(cuenta, n); } if (o.k >= 1) { o.e = 'va'; o.y = 0; fx.paso(); J.pp.brota(o.x, L.H - 190, 5, { tam: 5 }); } }
          else if (o.e === 'va') { const s = sitio(i, L); const d = s.x - o.x, dy = s.y - o.y; o.x += Math.sign(d) * Math.min(Math.abs(d), dt * 90); o.y += Math.sign(dy) * Math.min(Math.abs(dy), dt * 60); if (Math.abs(d) < 2 && Math.abs(dy) < 2) { o.e = 'duerme'; o.z = 0; } }
          else { o.z += dt; if (o.z > 1.5 + i * .2) { o.z = 0; J.pp.echa(1, () => ({ x: o.x + 26, y: L.H - 196 + o.y - 56, vx: 8, vy: -24, vida: 2.2, tam: 17, tipo: 'letra', letra: 'z', color: '#fff6e3' })); } }
        });
        if (cuenta === n && !fin && ov.every(o => o.e === 'duerme')) { fin = 1; J.gana(J.cfg.fin || '¡Siete ovejitas! Ya descansan.'); }
      },
      pinta(c, L) {
        const { W, H, t } = L, P = H - 200, k = cuenta / n; M.cielo(c, W, H, 'tarde', 'noche', k, P); M.chispas(c, W, P, t, k); M.cuelga(c, 'luna', W * .74, entre(-60, 190, suave(k * 1.3)), 118, t);
        const A = Escena.SUELOS.campo, B = Escena.SUELOS.noche; campo(c, L, P, [0, 1, 2].map(i => M.css(M.tono(A[i], B[i], k * .85)))); const ce = cerca(L);
        const cercado = () => { c.lineCap = c.lineJoin = 'round'; for (const [g, col] of [[21, M.BLANCO], [13, M.TINTA], [6, '#c98d5b']]) { c.lineWidth = g; c.strokeStyle = col; c.beginPath(); for (const d of [-22, 0, 22]) { c.moveTo(ce + d, P + 46); c.lineTo(ce + d, P - 14); } c.moveTo(ce - 36, P + 4); c.lineTo(ce + 36, P + 4); c.moveTo(ce - 36, P + 28); c.lineTo(ce + 36, P + 28); c.stroke(); } };
        const una = o => M.lanita(c, { x: o.x, y: P + 42 + o.y, s: .78, t: t + o.i, pose: o.e === 'duerme' ? 'duerme' : o.e === 'brinca' ? 'salta' : o.anda || o.e === 'va' ? 'anda' : 'quieta', ropa: null, incl: o.e === 'brinca' ? (o.k - .5) * .5 : 0 });
        ov.filter(o => o.e === 'duerme' || o.e === 'va').sort((a, b) => a.y - b.y).forEach(una); cercado(); ov.filter(o => o.e === 'fila').reverse().forEach(una); ov.filter(o => o.e === 'brinca').forEach(una);
        if (brilla) M.texto(c, String(cuenta), ce, H * .36, 130 * (1 + Math.sin(brilla * 3) * .16), '#f6bd4b', M.TINTA, { grosor: .16 });
        M.lanita(c, { x: 58, y: H - 26, s: 1.02, t, pose: fin ? 'duerme' : 'quieta', ropa: J.ropa, habla: Voz.suena() && !fin }); J.pp.pinta(c); const o = ov[va]; if (!J.tocado && o && o.x > 80) M.mano(c, o.x + 20, P + 10, (t * 1.4) % 1);
      },
    };
  }

  /* 8. Atrapa: Lanita junta en su canasta lo que cae */
  function atrapa(J, { cae = 'pan', n = 10, clima = 'campo', nombre = '' }) {
    const cosas = []; let yo = { x: 195, dir: 1, v: 0 }, junto = 0, sig = .3, fin = 0;
    return {
      claves: [cae, 'canasta', 'nube'], ve: () => ({ cosas, yo }),
      mueve(dt, L) {
        const meta = L.toca ? L.dedo.x : J.tocado ? yo.x : L.W / 2 + Math.sin(L.t * 1.4) * 90, a = yo.x; yo.x = entre(yo.x, lim(meta, 46, L.W - 46), Math.min(1, dt * 10)); yo.v = (yo.x - a) / Math.max(dt, .001); if (Math.abs(yo.v) > 30) yo.dir = Math.sign(yo.v);
        sig -= dt; if (sig <= 0 && !fin) { cosas.push({ x: azar(50, L.W - 50), y: -40, v: azar(165, 215) + junto * 8, g: azar(-1, 1) }); sig = entre(1.1, .62, junto / n); }
        for (let i = cosas.length; i--;) { const q = cosas[i]; q.y += q.v * dt; const by = L.H - 240; if (J.tocado && !fin && q.y > by - 14 && q.y < by + 30 && Math.abs(q.x - yo.x) < 56) { cosas.splice(i, 1); junto++; fx.estrella(junto); J.pp.brota(q.x, by, 9); J.avance(junto, n); if (junto >= n) { fin = 1; J.gana(J.cfg.fin || '¡Canasta llena!'); } else if (junto % 3 === 0) J.di(NUM[junto] || String(junto)); } else if (q.y > L.H - 96) { cosas.splice(i, 1); J.pp.brota(q.x, L.H - 100, 4, { tipo: 'punto', color: '#fffdf7' }); } }
      },
      pinta(c, L) {
        const { W, H, t } = L, P = H - 150; M.cielo(c, W, H, clima === 'noche' ? 'noche' : 'dia', undefined, 0, P); M.cuelga(c, 'nube', W * .2, 150, 88, t); M.cuelga(c, 'nube', W * .8, 190, 74, t + 2); campo(c, L, P, Escena.SUELOS[clima] || Escena.SUELOS.campo);
        for (const q of cosas) M.pon(c, cae, q.x, q.y, 64, { giro: q.g * t * 1.2 });
        const anda = Math.abs(yo.v) > 30; M.lanita(c, { x: yo.x, y: H - 78, s: 1.12, dir: yo.dir, t, pose: fin ? 'feliz' : anda ? 'corre' : 'quieta' }); M.pon(c, 'canasta', yo.x + yo.dir * 4, H - 226 - (fin ? Math.abs(Math.sin(t * 6.5)) * 19 : 0), 92, { giro: lim(yo.v / 2400, -.2, .2) }); J.pp.pinta(c); if (!J.tocado) M.mano(c, yo.x + 10, H - 90);
      },
    };
  }

  /* 9. Rompecabezas del dibujo del día */
  function rompe(J, { d, cols = 2, filas = 2, fondo = '#a9d8e8' }) {
    const N = cols * filas; let pz = null, mini = 1, lado = 0, ox = 0, oy = 0, lleva = null, puestas = 0, listo = 0, img = null, dx = 0, dy = 0;
    const Vb = Array.from({ length: filas }, () => Array.from({ length: cols - 1 }, () => Math.random() < .5 ? 1 : -1)), Hb = Array.from({ length: filas - 1 }, () => Array.from({ length: cols }, () => Math.random() < .5 ? 1 : -1));
    const orilla = (c, x0, y0, x1, y1, s) => { if (!s) return c.lineTo(x1, y1); const ux = x1 - x0, uy = y1 - y0, nx = uy * s, ny = -ux * s, p = (a, b) => [x0 + ux * a + nx * b, y0 + uy * a + ny * b]; c.lineTo(...p(.38, 0)); c.bezierCurveTo(...p(.42, .06), ...p(.28, .24), ...p(.5, .24)); c.bezierCurveTo(...p(.72, .24), ...p(.58, .06), ...p(.62, 0)); c.lineTo(x1, y1); };
    const traza = (c, i, j, w, h) => { c.beginPath(); c.moveTo(0, 0); orilla(c, 0, 0, w, 0, i ? -Hb[i - 1][j] : 0); orilla(c, w, 0, w, h, j < cols - 1 ? Vb[i][j] : 0); orilla(c, w, h, 0, h, i < filas - 1 ? Hb[i][j] : 0); orilla(c, 0, h, 0, 0, j ? -Vb[i][j - 1] : 0); c.closePath(); };
    const pinta1 = (c, p, sombra) => { const w = lado / cols, h = lado / filas; c.save(); c.translate(p.x, p.y); c.scale(p.e, p.e); c.translate(-w / 2, -h / 2); if (sombra) { c.save(); c.translate(0, 6); traza(c, p.i, p.j, w, h); c.fillStyle = 'rgba(43,33,64,.25)'; c.fill(); c.restore(); } traza(c, p.i, p.j, w, h); c.save(); c.clip(); c.drawImage(img, -p.j * w, -p.i * h, lado, lado); c.restore(); c.lineWidth = 5; c.strokeStyle = M.BLANCO; c.lineJoin = 'round'; c.stroke(); c.restore(); };
    return {
      claves: [[d, 'color', 2.2]], ve: () => pz, alCargar(L) { const n = 640; img = document.createElement('canvas'); img.width = img.height = n; const c = img.getContext('2d'); c.scale(n / 200, n / 200); c.fillStyle = fondo; c.fillRect(0, 0, 200, 200); M.rayos(c, 100, 100, 180, 0, '#fffdf7', .35, 12); M.cerro(c, 200, 200, x => 158 + onda(x, 2, 5, 40), '#7fb87a', { sombra: .1 }); M.pon(c, d, 100, 100, 178, { q: 2.2 }); },
      mide(L) {
        lado = Math.min(L.W - 74, L.H * .4, 330); const nx = (L.W - lado) / 2, ny = TECHO + 74, w = lado / cols, h = lado / filas;
        if (!pz) { pz = []; for (let i = 0; i < filas; i++) for (let j = 0; j < cols; j++) pz.push({ i, j }); pz = mezcla(pz); }
        ox = nx; oy = ny; const abajo = oy + lado + 34, alto = L.H - abajo - 26, porF = cols === 2 ? 2 : Math.min(N, 3), fs = Math.ceil(N / porF); mini = Math.min(1, alto / fs / (h * 1.22), L.W / porF / (w * 1.22)); pz.forEach((p, k) => { p.mx = ox + (p.j + .5) * w; p.my = oy + (p.i + .5) * h; p.cx = L.W * ((k % porF) + .5) / porF; p.cy = abajo + alto * ((k / porF | 0) + .5) / fs; if (p.ya) { p.x = p.mx; p.y = p.my; } else if (p !== lleva) { p.x = p.cx; p.y = p.cy; } });
      },
      baja(p) { const l = pz.filter(q => !q.ya && Math.abs(q.x - p.x) < lado / cols * .62 && Math.abs(q.y - p.y) < lado / filas * .62).sort((a, b) => lejos(a, p) - lejos(b, p)); if (l[0]) { lleva = l[0]; dx = lleva.x - p.x; dy = lleva.y - p.y; pz.splice(pz.indexOf(lleva), 1); pz.push(lleva); fx.toque(); } },
      arrastra(p) { if (lleva) { lleva.x = p.x + dx; lleva.y = p.y + dy; } },
      sube() { if (!lleva) return; const q = lleva; lleva = null; if (Math.hypot(q.x - q.mx, q.y - q.my) < lado / cols * .42) { q.ya = 1; q.x = q.mx; q.y = q.my; puestas++; fx.pega(); J.pp.brota(q.x, q.y, 9); pz.splice(pz.indexOf(q), 1); pz.unshift(q); J.avance(puestas, N); if (puestas === N) { listo = .01; fx.brillo(); J.gana(J.cfg.fin || '¡Lo armaste!'); } } else { const enc = q.y < oy + lado; q.vuelve = 1; if (enc) fx.mal(); } },
      mueve(dt) { if (listo) listo += dt; for (const q of pz) q.e = entre(q.e ?? mini, q.ya ? 1 : q === lleva ? 1.05 : mini, Math.min(1, dt * 14)); for (const q of pz) if (q.vuelve && q !== lleva) { q.x = entre(q.x, q.cx, Math.min(1, dt * 10)); q.y = entre(q.y, q.cy, Math.min(1, dt * 10)); if (Math.hypot(q.x - q.cx, q.y - q.cy) < 1) q.vuelve = 0; } },
      pinta(c, L) {
        const { W, H, t } = L; M.cielo(c, W, H, 'tarde', 'dia', .8); M.rayos(c, W / 2, oy + lado / 2, H, t, '#fffdf7', .25); M.cerro(c, W, H, x => oy + lado + 18 + onda(x, 2, 6, 80), '#e9dcc5', { sombra: .1 });
        c.save(); c.translate(ox, oy); M.caja(c, -10, -10, lado + 20, lado + 20, 18); c.fillStyle = M.BLANCO; c.fill(); c.lineWidth = 4; c.strokeStyle = M.TINTA; c.stroke(); if (img) { c.globalAlpha = .2; c.drawImage(img, 0, 0, lado, lado); c.globalAlpha = 1; } c.restore();
        if (img && pz[0].e) { for (const q of pz) if (q !== lleva) pinta1(c, q, !q.ya); if (listo) { const e = Math.min(1, listo * 2); c.globalAlpha = e; c.save(); M.caja(c, ox, oy, lado, lado, 8); c.clip(); c.drawImage(img, ox, oy, lado, lado); c.restore(); c.globalAlpha = 1; } if (lleva) pinta1(c, lleva, true); }
        J.pp.pinta(c); if (!J.tocado && pz.length) { const q = pz[pz.length - 1], u = suave((t * .5) % 1.5); M.mano(c, entre(q.cx, q.mx, u), entre(q.cy, q.my, u)); }
      },
    };
  }

  return { farol, riego, puntos, lugares, escondidas, carrera, ovejitas, atrapa, rompe, FIG };
})();
