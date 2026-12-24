(() => {
  'use strict';
  const app = document.getElementById('app'), aviso = document.getElementById('aviso'), telar = document.getElementById('telon');
  const M = Motor, fx = Sonido.fx, H = DATOS.historias, POR = new Map(H.map(x => [x.n, x])), MESES = DATOS.mundos;
  const espera = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- utilidades ---------- */
  function h(tag, attrs = {}, ...hijos) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'html') el.innerHTML = v; // solo dibujos propios
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...hijos.flat().filter(x => x != null && x !== false)); return el;
  }
  const dibujo = (k, clase = 'dib') => h('span', { class: clase, 'aria-hidden': 'true', html: `<svg viewBox="-12 -12 224 224">${DATOS.dibujos[k]}</svg>` });
  const ICO = {
    voz: '<path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M16 8.5q3 3.5 0 7M18.6 6q5 6 0 12" fill="none"/>', alto: '<rect x="6" y="6" width="12" height="12" rx="2"/>', cerrar: '<path d="M6 6l12 12M18 6L6 18" fill="none"/>',
    atras: '<path d="M15 5l-7 7 7 7" fill="none"/>', sigue: '<path d="M9 5l7 7-7 7" fill="none"/>', bien: '<path d="M5 12.5l4.5 4.5L19 7" fill="none"/>', juega: '<path d="M8 5.5v13l11-6.5Z"/>', otra: '<path d="M19 12a7 7 0 1 1-2.2-5.1M19 3.5V8h-4.5" fill="none"/>', candado: '<rect x="5.5" y="11" width="13" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" fill="none"/>',
  };
  const icono = k => h('span', { class: 'ico', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24">${ICO[k]}</svg>` });
  const redondo = (ic, nombre, onclick, clase = '') => h('button', { class: 'redondo ' + clase, 'aria-label': nombre, onclick: e => { fx.toque(); onclick(e); } }, icono(ic));
  const boton = (txt, onclick, { clase = '', ic, icFin } = {}) => h('button', { class: 'boton ' + clase, onclick: e => { fx.toque(); onclick(e); } }, ic ? icono(ic) : null, h('span', {}, txt), icFin ? icono(icFin) : null);
  const estrellas = (k, n = 3) => h('span', { class: 'estrellas', role: 'img', 'aria-label': `${k} de ${n} estrellas` }, Array.from({ length: n }, (_, i) => h('i', { class: i < k ? 'on' : '', html: '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9Z"/></svg>' })));
  const di = t => { aviso.textContent = ''; setTimeout(() => aviso.textContent = t, 60); };
  const parte = t => t.match(/[^.!?…]+[.!?…]+[”»]?\s*|[^.!?…]+$/g).map(x => x.trim());

  /* ---------- avance: se queda en este teléfono ---------- */
  const LLAVE = 'historias365', vacio = () => ({ hechas: [], voz: true, efectos: true, musica: true, todas: false, estrellas: {}, ropa: null, dias: [], records: {} });
  let datos = vacio();
  try { const g = JSON.parse(localStorage.getItem(LLAVE) || '{}'); if (g.voz === false && !('efectos' in g)) g.efectos = g.musica = false; datos = { ...datos, ...g }; } catch { }
  if (!Array.isArray(datos.hechas)) datos.hechas = []; if (!Array.isArray(datos.dias)) datos.dias = []; for (const k of ['estrellas', 'records']) if (!datos[k] || typeof datos[k] !== 'object') datos[k] = {};
  datos.hechas = datos.hechas.filter(n => POR.has(n)); for (const n of datos.hechas) datos.estrellas[n] ??= 3;
  const PRUEBA = new URLSearchParams(location.search).has('prueba'); // en modo de prueba no se guarda nada en el teléfono
  const guarda = () => { if (PRUEBA) return; try { localStorage.setItem(LLAVE, JSON.stringify(datos)); } catch { } };
  const hechas = () => new Set(datos.hechas), siguiente = () => H.find(x => !datos.hechas.includes(x.n)), abierta = n => datos.todas || datos.hechas.includes(n) || siguiente()?.n === n;
  const cuantas = () => Object.values(datos.estrellas).reduce((a, b) => a + b, 0);
  const fecha = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const racha = () => { const s = new Set(datos.dias), d = new Date(); if (!s.has(fecha(d))) d.setDate(d.getDate() - 1); let k = 0; while (s.has(fecha(d))) { k++; d.setDate(d.getDate() - 1); } return k; };
  const ajustaSonido = () => { Sonido.ajusta({ musica: datos.musica, efectos: datos.efectos }); Voz.activa(datos.voz); }; ajustaSonido();
  const ROPA = DATOS.ropa.map(([id, nombre, pide]) => ({ id, nombre, pide })), ganada = r => cuantas() >= r.pide;

  /* ---------- pantallas ---------- */
  let limpia = [];
  function pantalla(el) { Voz.callar(); limpia.forEach(f => f()); limpia = []; app.replaceChildren(el); scrollTo(0, 0); el.querySelector('[data-foco]')?.focus({ preventScroll: true }); }
  function entra(el) { if (!history.state?.dentro) history.pushState({ dentro: 1 }, ''); pantalla(el); }
  let alVolver = null, ocupado = false;
  const sale = () => history.state?.dentro ? history.back() : telon(() => verMundo());
  addEventListener('popstate', () => telon(() => verMundo()));
  async function telon(hacer) {
    if (ocupado) return; ocupado = true; Voz.callar(); fx.telon(); telar.classList.add('cerrado'); await espera(M.calma ? 60 : 460);
    try { hacer(); } finally { await espera(M.calma ? 30 : 160); telar.classList.remove('cerrado'); ocupado = false; }
  }
  // Lanita en cualquier pantalla: devuelve el elemento y cómo cambiarle la pose.
  // lo que mide Lanita de los pies a la punta cuando brinca, según lo que trae puesto: así nunca se corta
  const ALTA = { mono: 138, sombrero: 144, corona: 148 };
  function muneca({ alto = 150, s = 1.1, clase = '', luz = false, dir = 1, mide = 0 } = {}) {
    const el = h('div', { class: 'muneca ' + clase, style: `height:${alto}px`, 'aria-hidden': 'true' }), pp = M.polvo(40); let pose = 'quieta', hasta = 0, L = null, ropa = () => datos.ropa;
    const pon = (p, seg = 1.6) => { pose = p; hasta = (L?.t || 0) + seg; };
    const arranca = () => { L = M.lienzo(el, { baja: () => { pon('feliz'); fx.beee(); pp.brota(L.W / 2, L.H * .4, 6, { tipo: 'corazon', color: '#e8705a', tam: 7 }); }, mueve: dt => { pp.mueve(dt); if (hasta && L.t > hasta) { pose = 'quieta'; hasta = 0; } }, pinta: (c, L) => { const r = ropa(), alas = r === 'alas', k = Math.min(s, (L.H - 17) / (mide || ALTA[r] || 133), (L.W - 4) / (alas ? 150 : 134)); c.clearRect(0, 0, L.W, L.H); if (luz) { const g = c.createRadialGradient(L.W / 2, L.H - 12, 10, L.W / 2, L.H - 12, Math.min(L.W * .42, L.H * .94)); g.addColorStop(0, 'rgba(255,244,205,.55)'); g.addColorStop(1, 'rgba(255,244,205,0)'); c.fillStyle = g; c.save(); c.scale(1, 1); c.fillRect(0, 0, L.W, L.H); c.restore(); } c.fillStyle = 'rgba(43,33,64,.18)'; c.beginPath(); c.ellipse(L.W / 2 + (alas ? 8 : 0) * k, L.H - 14, 46 * k, 8 * k, 0, 0, M.TAU); c.fill(); M.lanita(c, { x: L.W / 2 + (alas ? 7 : -1) * k, y: L.H - 14, s: k, dir, t: L.t, pose, ropa: r, habla: Voz.suena() && pose === 'quieta' }); pp.pinta(c); } }, { minAlto: alto, minAncho: 90 }); limpia.push(() => L.fin()); };
    return { el, arranca, pon, viste: f => ropa = f, pp, get L() { return L; } };
  }

  /* ---------- portada: el teatro cerrado ---------- */
  function portada() {
    const banda = [['a', '★'], ['g', '3'], ['b', '6'], ['e', '5'], ['u', '♥']], lani = muneca({ alto: 284, s: 2, luz: true });
    const sec = h('section', { class: 'portada' },
      h('div', { class: 'picado', 'aria-hidden': 'true' }, banda.map(([k, s], i) => h('i', { class: 'p-' + k, style: `--i:${i}` }, h('b', {}, s)))),
      h('h1', { 'aria-label': '365 Historias de la Biblia para niños' }, h('span', {}, 'Historias'), h('span', {}, 'de la Biblia')), lani.el,
      h('div', { class: 'tablado' }, boton(datos.hechas.length ? 'Seguir' : 'Jugar', async () => { Sonido.abre(); if (ocupado) return; ocupado = true; fx.telon(); sec.classList.add('sale'); await espera(M.calma ? 40 : 300); verMundo(); await espera(260); telar.classList.remove('cerrado'); ocupado = false; }, { clase: 'enorme', ic: 'juega' }), DATOS.completa ? null : h('p', {}, `Versión de prueba con ${H.length} historias`)));
    pantalla(sec); lani.arranca(); setTimeout(() => lani.pon('feliz', 1.5), 500);
  }

  /* ---------- el mundo ---------- */
  let elegido = null;
  function verMundo() {
    const nuevo = alVolver; alVolver = null; const prox = siguiente();
    if (!elegido || !abierta(elegido)) elegido = prox?.n ?? H[H.length - 1].n; if (nuevo) elegido = nuevo;
    const mes = MESES.find(m => elegido >= m.de && elegido <= m.a), lista = H.filter(x => x.n >= mes.de && x.n <= mes.a), mi = MESES.indexOf(mes);
    const teatro = h('div', { class: 'teatro' }), boleto = h('div', { class: 'boleto' }), cinta = h('p', { class: 'cinta', hidden: true }), hora = new Date().getHours(); let W = null, reloj = 0;
    const avisa = (t, seg = 3.4) => { cinta.hidden = false; cinta.replaceChildren(h('span', {}, t)); cinta.classList.remove('sale'); void cinta.offsetWidth; cinta.classList.add('sale'); di(t); clearTimeout(reloj); reloj = setTimeout(() => cinta.hidden = true, seg * 1000); };
    limpia.forEach(f => f()); limpia = [];
    const rac = racha(), casilla = (k, txt, f) => h('button', { class: 'casilla', onclick: () => { fx.toque(); f(); } }, dibujo(k), h('span', {}, txt));
    const ir = d => { fx.toque(); W?.va(d); };
    const sec = h('section', { class: 'mundo' }, teatro,
      h('header', { class: 'barra' },
        h('div', { class: 'cuentas' }, h('span', { class: 'cuenta', role: 'img', 'aria-label': `${cuantas()} estrellas` }, dibujo('chispa'), String(cuantas())), rac > 1 ? h('span', { class: 'cuenta', role: 'img', 'aria-label': `${rac} días seguidos` }, dibujo('lampara'), `${rac} días`) : null, MESES.length > 1 ? h('button', { class: 'cuenta mes', onclick: () => { fx.toque(); meses(); } }, mes.nombre) : null),
        h('nav', { 'aria-label': 'Menú' }, casilla('album', 'Álbum', () => album()), casilla('ropero', 'Ropero', () => ropero()), casilla('papas', 'Papás', papas))),
      cinta, redondo('atras', 'Historia anterior', () => ir(-1), 'flecha izq'), redondo('sigue', 'Historia siguiente', () => ir(1), 'flecha der'), h('div', { class: 'abajo' }, boleto));
    function pintaBoleto() {
      const x = POR.get(elegido), ya = datos.hechas.includes(x.n);
      boleto.replaceChildren(h('div', { class: 'talon', 'aria-hidden': 'true' }, h('span', {}, 'Historia'), h('b', { class: x.n > 99 ? 'largo' : '' }, String(x.n))),
        h('div', { class: 'cuerpo' }, h('h2', {}, h('span', { class: 'solo-lector' }, `Historia ${x.n}. `), x.t), h('p', { class: 'ref' }, x.ref), h('div', { class: 'fila' }, estrellas(datos.estrellas[x.n] || 0), boton(ya ? 'Otra vez' : 'Jugar', () => telon(() => cuento(x)), { ic: ya ? 'otra' : 'juega' }))));
      sec.querySelector('.izq').disabled = x.n === lista[0].n; sec.querySelector('.der').disabled = x.n === lista[lista.length - 1].n;
    }
    app.replaceChildren(sec); pintaBoleto(); Sonido.musica('mundo');
    W = Mundo.abre(teatro, {
      historias: lista, hechas: hechas(), nuevo, sel: elegido, noche: datos.hechas.includes(DATOS.sol) && nuevo == null && (hora >= 19 || hora < 6), ropa: () => datos.ropa, bajo: () => boleto.offsetHeight + 22, abierta,
      alElegir: n => { elegido = n; pintaBoleto(); }, alCerrada: n => { const t = `Primero termina la historia ${siguiente().n}.`; avisa(t); fx.mal(); Voz.sola(t); }, alEntrar: n => { fx.toque(); telon(() => cuento(POR.get(n))); }, alTocar: t => Voz.sola(t),
      letrero: DATOS.completa ? null : ['Continuará…'],
      alPintar: () => { if (prox && lista.includes(prox)) W.ir(prox.n); else if (!prox) avisa(DATOS.completa ? '¡Terminaste todas las historias!' : `¡Terminaste las ${H.length} historias!`, 6); else pintaBoleto(); },
    });
    limpia.push(() => W.fin(), () => clearTimeout(reloj));
    if (nuevo) { const l = POR.get(nuevo).logro; setTimeout(() => { if (sec.isConnected) { avisa(l, 5); Voz.sola(l); } }, M.calma ? 200 : 1500); }
    else if (!datos.hechas.length) setTimeout(() => { if (sec.isConnected) { avisa('Al principio, todo estaba oscuro…', 5); Voz.sola('Al principio, todo estaba oscuro.'); } }, 900);
  }
  function meses() {
    entra(h('section', { class: 'pagina' }, cabeza('Los meses'), h('div', { class: 'meses' }, MESES.map(m => { const t = H.filter(x => x.n >= m.de && x.n <= m.a), k = t.filter(x => datos.hechas.includes(x.n)).length, ab = datos.todas || t.some(x => abierta(x.n)); return h('button', { class: 'mesote' + (ab ? '' : ' cerrado'), onclick: () => { if (!ab) { fx.mal(); Voz.sola(`Primero termina la historia ${siguiente().n}.`); return; } fx.toque(); elegido = (t.find(x => abierta(x.n) && !datos.hechas.includes(x.n)) || t[0]).n; sale(); } }, h('b', {}, m.nombre), h('span', {}, `${k} de ${t.length}`)); }))));
  }
  const cabeza = (txt, extra) => h('header', { class: 'cabeza' }, redondo('cerrar', 'Volver a tu mundo', sale), h('h2', { tabindex: '-1', 'data-foco': true }, txt), extra);

  /* ---------- el cuento ---------- */
  function cuento(x, pag = 0, dir = 1) {
    Sonido.musica(x.escenas[pag].c === 'noche' || x.escenas[pag].c === 'oscuro' ? 'cuna' : 'mundo');
    const frases = parte(x.H[pag]), sp = frases.map(f => { const w = []; let k = 0; for (const p of f.split(' ')) { w.push(Object.assign(h('i', {}, p), { de: k })); k += p.length + 1; } const s = h('span', { class: 'frase' }, w.flatMap(e => [e, ' '])); s.w = w; return s; });
    const cab = pag ? 0 : 1, bt = h('button', { class: 'redondo grande', 'aria-pressed': 'false' }), ultima = pag + 1 >= x.H.length;
    const sig = boton(ultima ? 'Jugar' : 'Seguir', () => { if (ultima) telon(() => jugar(x, 0)); else { fx.pagina(); cuento(x, pag + 1, 1); } }, { icFin: 'sigue' });
    let leyendo = false; const quita = () => sp.forEach(s => { s.classList.remove('lee'); s.w.forEach(e => e.classList.remove('va')); });
    const pon = v => { leyendo = v; bt.setAttribute('aria-pressed', String(v)); bt.setAttribute('aria-label', v ? 'Parar la lectura' : 'Escuchar la historia'); bt.replaceChildren(icono(v ? 'alto' : 'voz')); if (!v) quita(); };
    const lee = () => {
      sig.classList.remove('llama');
      pon(Voz.decir([...(pag ? [] : [x.t + '.']), ...frases], {
        alLeer: i => { quita(); const s = sp[i - cab]; if (!s) return; s.classList.add('lee'); const r = s.getBoundingClientRect(), q = hoja.getBoundingClientRect(); if (r.bottom > q.bottom - 8 || r.top < q.top) s.scrollIntoView({ block: 'center', behavior: M.calma ? 'auto' : 'smooth' }); },
        alPalabra: (i, k) => { const s = sp[i - cab]; if (!s) return; s.classList.add('fino'); let e = s.w[0]; for (const q of s.w) if (q.de <= k) e = q; s.w.forEach(q => q.classList.toggle('va', q === e)); },
        alFin: ok => { pon(false); if (ok) sig.classList.add('llama'); },
      }));
    };
    bt.addEventListener('click', () => { fx.toque(); leyendo ? (Voz.callar(), pon(false)) : lee(); }); pon(false);
    const teatro = h('div', { class: 'escenario' }), hoja = h('div', { class: 'hoja' + (dir > 0 ? ' entra' : ' regresa') },
      pag ? null : h('h2', { tabindex: '-1', 'data-foco': true }, x.t), h('p', { class: 'texto', tabindex: pag ? '-1' : false, 'data-foco': !!pag }, sp), Voz.hay() ? null : h('p', { class: 'ayuda' }, 'Este teléfono no tiene voz en español. Léele la historia en voz alta.'));
    entra(h('section', { class: 'cuento' }, teatro, redondo('cerrar', 'Volver a tu mundo', sale, 'esquina'), h('div', { class: 'papel' }, h('div', { class: 'puntos', role: 'img', 'aria-label': `Página ${pag + 1} de ${x.H.length}` }, x.H.map((_, i) => h('i', { class: i === pag ? 'on' : i < pag ? 'ya' : '' }))), hoja,
      h('footer', { class: 'pie' }, pag ? redondo('atras', 'Página anterior', () => { fx.pagina(); cuento(x, pag - 1, -1); }, 'grande') : null, Voz.hay() ? bt : null, sig))));
    const L = Escena.abre(teatro, x.escenas[pag], { ropa: datos.ropa, alTocar: t => { if (!leyendo) Voz.sola(t); } }); limpia.push(() => L.fin());
    if (datos.voz && Voz.hay()) setTimeout(() => { if (teatro.isConnected && !leyendo) lee(); }, pag ? 250 : 750);
    M.carga([...new Set(x.escenas.flatMap(e => e.k.map(q => q[0])))]);
  }

  /* ---------- los juegos ---------- */
  const ACCION = new Set(Object.keys(Juegos));
  function jugar(x, i) { const j = x.juegos[i]; ACCION.has(j.tipo) ? accion(x, i, j) : mesa(x, i, j); }
  function mando(x, i, j) {
    const progreso = h('div', { class: 'progreso', role: 'img', 'aria-label': `Juego ${i + 1} de ${x.juegos.length}` }, h('b')), marca = h('span', { class: 'marca', hidden: true });
    return { el: h('header', { class: 'mando' }, redondo('cerrar', 'Volver a tu mundo', sale), progreso, marca, Voz.hay() ? redondo('voz', 'Escuchar otra vez', () => Voz.decir([j.q])) : null), barra: p => progreso.firstChild.style.width = `${Math.round(p * 100)}%`, marca };
  }
  function gano(x, i, sec, { texto, puntos } = {}) {
    const antes = datos.estrellas[x.n] || 0; datos.estrellas[x.n] = Math.max(antes, i + 1); if (!datos.dias.includes(fecha())) datos.dias = [...datos.dias, fecha()].slice(-400);
    let rec = false; if (puntos) { const k = x.juegos[i].tipo; rec = (datos.records[k] || 0) < puntos; if (rec) datos.records[k] = puntos; } guarda();
    fx.premio(); M.fiesta(); Voz.sola(texto);
    setTimeout(() => {
      if (!sec.isConnected) return; const fin = i + 1 >= x.juegos.length, st = estrellas(i); st.children[i].classList.add('nueva'); setTimeout(() => { st.children[i].classList.add('on'); fx.estrella(4 + i); }, 420);
      const lani = muneca({ alto: 150, s: 1.12 });
      const c = h('div', { class: 'cartel', role: 'dialog', 'aria-label': texto }, h('div', { class: 'tarjeta' }, st, lani.el, h('h2', { tabindex: '-1' }, texto), puntos ? h('p', {}, `Juntaste ${puntos} estrellitas.${rec && puntos ? ' ¡Tu mejor marca!' : ` Tu mejor marca: ${datos.records[x.juegos[i].tipo]}.`}`) : null,
        h('div', { class: 'fila' }, redondo('otra', 'Jugar otra vez', () => jugar(x, i), 'grande'), boton('Seguir', () => { if (!fin) jugar(x, i + 1); else telon(() => platicar(x)); }, { icFin: 'sigue', clase: 'llama' }))));
      sec.append(c); lani.arranca(); lani.pon('feliz', 60); c.querySelector('h2').focus({ preventScroll: true });
    }, 1250);
  }
  async function accion(x, i, j) {
    Sonido.musica(j.tipo === 'carrera' ? 'carrera' : j.tipo === 'ovejitas' || j.tipo === 'puntos' ? 'cuna' : 'mundo');
    const campo = h('div', { class: 'campo' }), m = mando(x, i, j), orden = h('p', { class: 'consigna' }, h('span', {}, j.q)); let ganado = false;
    const sec = h('section', { class: 'juego' }, campo, m.el, orden, h('button', { class: 'saltar', onclick: () => { fx.toque(); i + 1 < x.juegos.length ? jugar(x, i + 1) : telon(() => platicar(x)); } }, 'Saltar juego'));
    entra(sec); di(j.q);
    const J = {
      cfg: j, ropa: datos.ropa, tocado: false, pp: M.polvo(200), vivo: () => sec.isConnected && !ganado, di: t => { if (!ganado) Voz.sola(t); }, barra: m.barra, avance: (k, n) => m.barra(k / n), puntos: p => { m.marca.hidden = false; m.marca.textContent = `★ ${p}`; },
      gana: t => { if (ganado) return; ganado = true; m.barra(1); sec.classList.add('listo'); setTimeout(() => sec.isConnected && gano(x, i, sec, { texto: t, puntos: esc.puntaje?.() }), 700); },
    };
    const esc = Juegos[j.tipo](J, j); await M.carga(esc.claves || []); if (!sec.isConnected) return;
    const L = M.lienzo(campo, { ...esc, baja: (p, L) => { if (!J.tocado) { J.tocado = true; sec.classList.add('jugando'); } if (!ganado) esc.baja?.(p, L); }, mueve: (dt, L) => { J.pp.mueve(dt); esc.mueve?.(dt, L); } }, { minAlto: 600 }); esc.alCargar?.(L);
    J.L = L; if (PRUEBA) window.__J = { J, L, esc }; limpia.push(() => L.fin()); setTimeout(() => sec.isConnected && !ganado && Voz.sola(j.q), 350);
  }
  // El fondo de las cartas: el mismo mundo de papel, con el color de la historia.
  function paisaje(caja, x) {
    const e = x.escenas[2], cielo = e.c === 'mitad' || e.c === 'oscuro' ? 'luz' : e.c2 || e.c, S = Escena.SUELOS[e.s] || Escena.SUELOS.campo, noche = cielo === 'noche' ? 1 : 0;
    const L = M.lienzo(caja, { pinta: (c, L) => { const { W, H, t } = L, y = Math.min(214, H * .27); M.cielo(c, W, H, cielo, cielo, 0, y + 30); M.chispas(c, W, y, t, noche); if (!noche) M.rayos(c, W * .3, y, W, t, '#fffdf7', .2); M.cerro(c, W, H, u => y - 52 + M.onda(u, 3, 20, 90), S[0], { sombra: .07 }); M.cerro(c, W, H, u => y - 18 + M.onda(u, 1, 9, 80), S[1], { sombra: .09 }); M.cerro(c, W, H, u => y + 26 + M.onda(u, 4, 7, 70), S[2]); } }, { minAlto: 600 }); limpia.push(() => L.fin());
  }
  function mesa(x, i, j) {
    Sonido.musica('mundo'); const m = mando(x, i, j), campo = h('div', { class: 'mesa ' + j.tipo }), lani = muneca({ alto: 140, s: .98 }), globo = h('p', { class: 'globo', 'aria-live': 'polite' }, j.q); let ganado = false;
    const fondo = h('div', { class: 'campo' }), sec = h('section', { class: 'juego de-mesa' }, fondo, m.el, h('div', { class: 'charla' }, lani.el, globo), campo);
    const cara = o => o.num ? h('span', { class: 'dib numero', 'aria-hidden': 'true' }, String(o.num)) : dibujo(o.d);
    const gana = (t = '¡Muy bien!') => { if (ganado) return; ganado = true; m.barra(1); lani.pon('feliz', 9); campo.classList.add('listo'); setTimeout(() => sec.isConnected && gano(x, i, sec, { texto: t }), 650); };
    const pista = () => { fx.mal(); globo.textContent = 'Casi. ' + j.pista; Voz.sola(['Casi.', j.pista]); };
    const tiembla = b => { b.classList.remove('tiembla'); void b.offsetWidth; b.classList.add('tiembla'); }, palomita = (b, t) => b.append(h('span', { class: 'palomita' }, t ? String(t) : icono('bien')));
    const chispa = b => { b.classList.remove('salto'); void b.offsetWidth; b.classList.add('salto'); };
    if (j.tipo === 'elige' || j.tipo === 'toca') {
      const n = j.ops.filter(o => o.ok).length; let faltan = n;
      campo.append(...M.mezcla(j.ops).map((o, k) => { const b = h('button', { class: 'carta', style: `--k:${k}`, onclick: () => { if (b.dataset.ya || !faltan) return; if (o.ok) { b.dataset.ya = 1; b.classList.add('si'); chispa(b); palomita(b); faltan--; m.barra((n - faltan) / n); if (faltan) { fx.estrella(n - faltan); Voz.sola(o.t); lani.pon('feliz', .9); } else { fx.bien(); gana(j.tipo === 'elige' ? `¡Muy bien! ${o.t}.` : `¡Muy bien! ${j.listo}`); } } else { tiembla(b); b.classList.add('no'); pista(); } } }, cara(o), h('span', { class: 'rotulo' }, o.t)); return b; }));
    }
    if (j.tipo === 'orden') {
      let va = 0, orden; do orden = M.mezcla(j.ops.map((_, k) => k)); while (orden[0] === 0);
      campo.append(...orden.map((k, z) => { const o = j.ops[k], b = h('button', { class: 'carta', style: `--k:${z}`, onclick: () => { if (b.dataset.ya) return; if (k !== va) { tiembla(b); pista(); return; } b.dataset.ya = 1; b.classList.add('si'); chispa(b); va++; palomita(b, va); m.barra(va / j.ops.length); fx.estrella(va); if (va < j.ops.length) { Voz.sola(o.t); lani.pon('feliz', .9); } else gana('¡Así fue la historia!'); } }, cara(o), h('span', { class: 'rotulo' }, o.t)); return b; }));
    }
    if (j.tipo === 'parejas') {
      let ab = null, quieto = false, faltan = j.ops.length; const n = faltan;
      campo.append(...M.mezcla([...j.ops, ...j.ops]).map((o, k) => { const b = h('button', { class: 'carta tapa', style: `--k:${k}`, 'aria-label': `Carta ${k + 1}, tapada`, onclick: () => {
        if (quieto || b.dataset.ya || b === ab?.b) return; b.classList.add('volteada'); b.setAttribute('aria-label', o.t); fx.pagina(); if (!ab) { ab = { b, o }; Voz.sola(o.t); return; } const a = ab; ab = null;
        if (a.o.d === o.d) { faltan--; m.barra((n - faltan) / n); setTimeout(() => [a.b, b].forEach(c => { c.dataset.ya = 1; c.classList.add('si'); chispa(c); }), 260); fx.bien(); if (faltan) { Voz.sola('¡Una pareja!'); lani.pon('feliz', 1); globo.textContent = faltan === 1 ? 'Falta 1 pareja.' : `Faltan ${faltan} parejas.`; } else gana('¡Encontraste todas las parejas!'); }
        else { quieto = true; setTimeout(() => { [a.b, b].forEach(c => { c.classList.remove('volteada'); c.setAttribute('aria-label', 'Carta tapada'); }); quieto = false; }, 950); }
      } }, h('span', { class: 'giro' }, h('span', { class: 'frente' }, dibujo(o.d)), h('span', { class: 'dorso', 'aria-hidden': 'true' }))); return b; }));
    }
    if (j.tipo === 'frase') {
      let va = 0; const linea = h('div', { class: 'linea', 'aria-live': 'polite' }, j.partes.map(() => h('i'))); const fichas = h('div', { class: 'fichas' }); campo.append(linea, fichas);
      fichas.append(...M.mezcla(j.partes.map((t, k) => ({ t, k }))).map(({ t, k }, z) => { const b = h('button', { class: 'ficha', style: `--k:${z}`, onclick: () => { if (b.dataset.ya) return; if (j.partes[va] !== t) { tiembla(b); fx.mal(); Voz.sola(['Casi.', `Sigue: ${j.partes[va]}`]); globo.textContent = `Casi. Busca “${j.partes[va]}”.`; return; } b.dataset.ya = 1; b.classList.add('usada'); linea.children[va].textContent = t; linea.children[va].classList.add('on'); va++; m.barra(va / j.partes.length); fx.estrella(va); if (va < j.partes.length) Voz.sola(t); else { Voz.sola(j.partes.join(' ')); gana('¡Armaste la frase!'); } } }, t); return b; }));
    }
    entra(sec); paisaje(fondo, x); lani.arranca(); Voz.sola(j.q);
  }

  /* ---------- final: platicar, sobre y álbum ---------- */
  function platicar(x) {
    Sonido.musica('cuna'); const primera = !datos.hechas.includes(x.n), lani = muneca({ alto: 176, s: 1.2 });
    entra(h('section', { class: 'pagina platica' }, h('header', { class: 'cabeza' }, redondo('cerrar', 'Volver a tu mundo', sale), h('h2', { tabindex: '-1', 'data-foco': true }, 'Para platicar juntos')), h('p', { class: 'recuerda' }, x.R), lani.el,
      h('div', { class: 'cuadro' }, h('h3', {}, 'Pregunta'), h('p', {}, x.P)), h('div', { class: 'cuadro' }, h('h3', {}, 'Oración'), h('p', {}, x.O)),
      h('footer', { class: 'pie' }, Voz.hay() ? redondo('voz', 'Escuchar', () => Voz.decir([x.R, x.P, ...parte(x.O)]), 'grande') : null, primera ? boton('Abrir mi sobre', () => sobre(x), { clase: 'sol' }) : boton('Ver mi mundo', sale, { icFin: 'sigue' }))));
    lani.arranca(); setTimeout(() => lani.el.isConnected && Voz.sola([x.R, x.P]), 600);
  }
  function sobre(x) {
    const [k, nombre] = x.estampa, col = x.color, caja = h('div', { class: 'campo' }), sigue = h('footer', { class: 'pie', hidden: true }, boton('Pegar en mi álbum', () => { const antes = new Set(ROPA.filter(ganada).map(r => r.id)); if (!datos.hechas.includes(x.n)) datos.hechas.push(x.n); guarda(); alVolver = x.n; const nueva = ROPA.filter(r => ganada(r) && !(datos.avisadas || []).includes(r.id)); album(x.n, nueva[0]); }, { clase: 'sol' })), txt = h('p', { class: 'consigna fija' }, h('span', {}, 'Toca el sobre'));
    entra(h('section', { class: 'juego sobre' }, caja, txt, sigue)); Sonido.musica('mundo'); const pp = M.polvo(160); let e = 0, k0 = 0;
    M.carga([k, 'chispa']).then(() => {
      if (!caja.isConnected) return;
      const L = M.lienzo(caja, {
        baja: () => { if (e) return; e = .001; fx.rasga(); setTimeout(() => { fx.premio(); pp.brota(L.W / 2, L.H * .45, 40, { vida: 1.3 }); M.fiesta(60); }, 620); setTimeout(() => { txt.firstChild.textContent = `¡Nueva estampa! ${nombre}`; Voz.sola(txt.textContent); sigue.hidden = false; }, 1350); },
        mueve: dt => { pp.mueve(dt); if (e) e = Math.min(9, e + dt); k0 += dt; if (!e && Math.random() < dt * 5) pp.echa(1, () => ({ x: L.W / 2 + M.azar(-110, 110), y: L.H * .45 + M.azar(-130, 130), vida: .8, tam: M.azar(4, 9), tipo: 'estrella', color: '#fde7a6', vg: 2 })); },
        pinta: (c, L) => {
          const { W, H, t } = L, cy = H * .46; M.cielo(c, W, H, 'noche'); M.chispas(c, W, H, t, .8); M.rayos(c, W / 2, cy, H, t * 2, '#fde7a6', e > .5 ? .34 : .14, 14); const sale = M.suave((e - .35) / .5), crece = M.rebote((e - .7) / .8);
          const esta = () => { const s = .62 + .5 * crece, y = cy + 20 - sale * 110 + crece * 96; c.save(); c.translate(W / 2, y); c.rotate(e > .9 && !M.calma ? Math.sin(t * 1.6) * .035 : 0); c.scale(s, s); estampa(c, k, nombre, x.n, col, t); c.restore(); };
          const tiembla = !e && !M.calma ? Math.sin(t * 22) * (Math.sin(t * 1.7) > .55 ? .035 : 0) : 0, baja = M.suave((e - .75) / .5);
          if (e && crece <= 0) esta();
          c.save(); c.translate(W / 2, cy + baja * H * .8); c.rotate(tiembla); const w = 200, a = 256; c.shadowColor = 'rgba(20,14,42,.5)'; c.shadowBlur = 26; c.shadowOffsetY = 12; M.caja(c, -w / 2, -a / 2 + (e ? 34 : 0), w, a - (e ? 34 : 0), 10); c.fillStyle = '#9b77b8'; c.fill(); c.shadowColor = 'transparent'; c.lineWidth = 5; c.strokeStyle = M.BLANCO; c.stroke();
          c.save(); M.caja(c, -w / 2, -a / 2 + 34, w, a - 34, 10); c.clip(); M.rayos(c, 0, 18, 220, 0, '#ffffff', .13, 12); c.restore(); M.pon(c, 'chispa', 0, 6, 104, { giro: Math.sin(t * 2) * .1 }); M.texto(c, '1 estampa', 0, 88, 24, '#fffdf7'); c.restore();
          if (e < .8) { const u = e / .8; c.save(); c.translate(W / 2 + u * 170, cy - 128 + 17 - Math.sin(u * 2.4) * 90); c.rotate(u * 2.2 + tiembla); c.globalAlpha = 1 - u; M.caja(c, -100, -17, 200, 34, 8); c.fillStyle = '#7f5c9e'; c.fill(); c.lineWidth = 5; c.strokeStyle = M.BLANCO; c.stroke(); c.restore(); }
          if (crece > 0) esta(); pp.pinta(c); if (!e && k0 > 1.2) M.mano(c, W / 2 + 40, cy + 60, (t * 1.3) % 1);
        },
      }, { minAlto: 600 }); limpia.push(() => L.fin()); Voz.sola('Ganaste un sobre. ¡Tócalo!');
    });
  }
  function estampa(c, k, nombre, n, col, t) {
    const w = 210, a = 270; M.caja(c, -w / 2, -a / 2, w, a, 16); c.shadowColor = 'rgba(20,14,42,.45)'; c.shadowBlur = 22; c.shadowOffsetY = 10; c.fillStyle = M.BLANCO; c.fill(); c.shadowColor = 'transparent';
    c.save(); M.caja(c, -w / 2 + 12, -a / 2 + 12, w - 24, a - 72, 9); c.clip(); c.fillStyle = col; c.fillRect(-w, -a, w * 2, a * 2); M.rayos(c, 0, -24, 220, t, '#fffdf7', .34, 12); M.pon(c, k, 0, -26, 158); if (!M.calma) { const u = ((t * .42) % 1.6 - .3) * 420 - 160; c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(u, -160); c.lineTo(u + 40, -160); c.lineTo(u - 40, 160); c.lineTo(u - 80, 160); c.fill(); } c.restore();
    M.texto(c, nombre, 0, a / 2 - 32, nombre.length > 14 ? 19 : 23); c.beginPath(); c.arc(-w / 2 + 28, -a / 2 + 28, 19, 0, M.TAU); c.fillStyle = '#f6bd4b'; c.fill(); c.lineWidth = 4; c.strokeStyle = M.BLANCO; c.stroke(); M.texto(c, String(n), -w / 2 + 28, -a / 2 + 29, n > 99 ? 14 : 19);
  }
  function album(nueva, prenda) {
    const ya = hechas(), mes = MESES.find(m => (nueva ?? elegido ?? 1) >= m.de && (nueva ?? elegido ?? 1) <= m.a) || MESES[0]; let ver = MESES.indexOf(mes);
    const hoja = h('div', { class: 'estampas' }), sec = h('section', { class: 'pagina album' }, cabeza('Mi álbum', h('span', { class: 'cuenta' }, `${ya.size} de ${H.length}`)), MESES.length > 1 ? h('div', { class: 'cambia' }, redondo('atras', 'Mes anterior', () => { ver = Math.max(0, ver - 1); pinta(); }), h('h3', {}), redondo('sigue', 'Mes siguiente', () => { ver = Math.min(MESES.length - 1, ver + 1); pinta(); })) : null, hoja);
    function pinta() {
      const m = MESES[ver]; if (MESES.length > 1) sec.querySelector('.cambia h3').textContent = m.nombre;
      hoja.replaceChildren(...H.filter(x => x.n >= m.de && x.n <= m.a).map((x, i) => { const t = ya.has(x.n); return h('button', { class: 'estampa' + (t ? '' : ' falta') + (x.n === nueva ? ' llega' : ''), style: `--c:${x.color};--r:${((x.n * 37) % 7 - 3) * .7}deg`, 'aria-label': t ? `${x.estampa[1]}, estampa ${x.n}` : `Estampa ${x.n}, te falta`, onclick: e => { if (!t) { fx.mal(); return; } fx.salto(); const b = e.currentTarget; b.classList.remove('brilla'); void b.offsetWidth; b.classList.add('brilla'); Voz.sola([x.estampa[1] + '.', x.R]); } }, t ? [h('span', { class: 'lamina' }, dibujo(x.estampa[0])), h('span', { class: 'nombre' }, x.estampa[1])] : h('b', {}, String(x.n))); }));
    }
    pinta(); if (nueva) sec.append(h('footer', { class: 'pie' }, boton('Ver mi mundo', () => { if (prenda) { datos.avisadas = [...new Set([...(datos.avisadas || []), ...ROPA.filter(ganada).map(r => r.id)])]; guarda(); ropero(prenda); } else sale(); }, { icFin: 'sigue' }))); if (nueva && prenda) sec.querySelector('.pie .boton span').textContent = 'Hay algo más…';
    entra(sec); if (nueva) { setTimeout(() => { hoja.querySelector('.llega')?.scrollIntoView({ block: 'center' }); }, 30); setTimeout(() => { if (sec.isConnected) { fx.pega(); M.fiesta(50); } }, M.calma ? 50 : 720); setTimeout(() => sec.isConnected && Voz.sola(ya.size === H.length ? '¡Llenaste tu álbum!' : `Ya tienes ${ya.size === 1 ? 'una estampa' : ya.size + ' estampas'}.`), 1300); }
  }
  function ropero(nueva) {
    const lani = muneca({ alto: 276, s: 2.05, clase: 'espejo', mide: 148 }), lista = h('div', { class: 'prendas' });
    const pinta = () => lista.replaceChildren(...[{ id: null, nombre: 'Sin nada', pide: 0 }, ...ROPA].map(r => { const ok = ganada(r), cv = h('span', { class: 'mini' }); const b = h('button', { class: 'prenda' + (ok ? '' : ' falta') + (datos.ropa === r.id ? ' puesta' : '') + (nueva && r.id === nueva.id ? ' nueva' : ''), 'aria-pressed': String(datos.ropa === r.id), 'aria-label': ok ? r.nombre : `${r.nombre}. Se abre con ${r.pide} estrellas`, onclick: () => { if (!ok) { fx.mal(); const f = r.pide - cuantas(); Voz.sola(`Te ${f === 1 ? 'falta una estrella' : `faltan ${f} estrellas`}.`); return; } fx.pega(); datos.ropa = r.id; guarda(); lani.pon('feliz', 1.2); lani.L && lani.pp.brota(lani.L.W / 2, lani.L.H * .45, 14); pinta(); if (r.id) Voz.sola(r.nombre); } }, cv, h('span', { class: 'nombre' }, ok ? r.nombre : [icono('candado'), `${r.pide} ★`]));
      requestAnimationFrame(() => { const c0 = document.createElement('canvas'); c0.width = c0.height = 150; const c = c0.getContext('2d'); const alas = r.id === 'alas', k = Math.min(1.16, 136 / ((ALTA[r.id] || 133) - 19), 146 / (alas ? 150 : 134)); M.lanita(c, { x: 75 + (alas ? 7 : -1) * k, y: 141, s: k, t: 1, ropa: r.id }); if (!ok) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(214,201,176,.86)'; c.fillRect(0, 0, 150, 150); } cv.append(c0); }); return b; }));
    if (nueva) { datos.ropa = nueva.id; guarda(); }
    entra(h('section', { class: 'pagina guardarropa' }, cabeza(nueva ? `¡Ganaste: ${nueva.nombre.toLowerCase()}!` : 'El ropero de Lanita', h('span', { class: 'cuenta' }, dibujo('chispa'), String(cuantas()))), lani.el, lista, nueva ? h('footer', { class: 'pie' }, boton('Ver mi mundo', sale, { icFin: 'sigue' })) : null)); pinta(); lani.arranca(); lani.pon('feliz', 1.6); if (nueva) { fx.premio(); Voz.sola(`Lanita ganó ${nueva.nombre.toLowerCase()}.`); }
  }

  /* ---------- para papás ---------- */
  let instalar = null; const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; });
  function papas() {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (!/android/i.test(navigator.userAgent) && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const cambia = (id, txt, llave) => h('label', { class: 'cambio', for: id }, h('span', {}, txt), h('input', { type: 'checkbox', id, role: 'switch', checked: datos[llave], onchange: e => { datos[llave] = e.target.checked; guarda(); ajustaSonido(); fx.toque(); } }));
    const poner = h('div', { class: 'cuadro' }, h('h3', {}, 'Ponerla en la pantalla de inicio'));
    if (instalada()) poner.append(h('p', {}, 'Ya está instalada en este teléfono.'));
    else {
      if (instalar) poner.append(boton('Instalar la app', async e => { const b = e.currentTarget; instalar.prompt(); const r = await instalar.userChoice; if (r.outcome === 'accepted') { b.replaceWith(h('p', {}, 'Listo. Búscala junto a tus otras apps.')); instalar = null; } }));
      else poner.append(h('ol', {}, (ios ? ['Abre esta página en Safari.', 'Toca el botón Compartir (un cuadro con una flecha hacia arriba).', 'Elige “Agregar a inicio” y toca “Agregar”.'] : ['Abre esta página en Chrome.', 'Toca los tres puntos de arriba a la derecha.', 'Elige “Agregar a la pantalla principal” o “Instalar app”.']).map(t => h('li', {}, t))));
      poner.append(h('p', {}, 'Después de abrirla una vez, funciona también sin internet.'));
    }
    const borrar = boton('Empezar de nuevo', () => { if (!borrar.dataset.seguro) { borrar.dataset.seguro = 1; borrar.lastChild.textContent = 'Toca otra vez para borrar todo'; return; } datos = { ...vacio(), voz: datos.voz, efectos: datos.efectos, musica: datos.musica }; guarda(); elegido = null; sale(); }, { clase: 'claro' });
    entra(h('section', { class: 'pagina papas' }, cabeza('Para papás'),
      h('div', { class: 'cuadro' }, h('p', {}, 'Cada historia se escucha, se juega y se platica. Al terminar, tu niño gana una estampa y su mundo de papel se pinta de color.'), h('p', {}, `Lleva ${datos.hechas.length} de ${H.length} historias y ${cuantas()} estrellas.`), DATOS.completa ? null : h('p', {}, `Esta es una versión de prueba con ${H.length} historias.`)), poner,
      h('div', { class: 'cuadro' }, h('h3', {}, 'Ajustes'), cambia('a-voz', 'Voz que lee', 'voz'), cambia('a-efectos', 'Sonidos', 'efectos'), cambia('a-musica', 'Música', 'musica'), cambia('a-todas', DATOS.completa ? 'Abrir todas las historias' : `Abrir las ${H.length} historias`, 'todas')),
      h('div', { class: 'cuadro' }, h('h3', {}, 'Privacidad'), h('p', {}, 'No pedimos nombre, foto ni edad. No hay anuncios ni compras. El avance se guarda solo en este teléfono.')),
      h('div', { class: 'cuadro' }, h('p', {}, 'Las historias están contadas con palabras sencillas para niños de 4 a 9 años. El pasaje de cada una aparece en su boleto, para leerlo completo en su Biblia.')), borrar));
  }

  if (history.state?.dentro) history.replaceState(null, '');
  // Con ?prueba la app abre muda, no guarda avance y deja sus pantallas a la mano para probarlas.
  if (PRUEBA) { Object.assign(datos, { voz: false, efectos: false, musica: false }); ajustaSonido(); window.__app = { cuento, jugar, platicar, sobre, album, ropero, papas, verMundo, POR, get datos() { return datos; }, set datos(v) { datos = v; }, abre: () => { telar.classList.remove('cerrado'); }, vuelve: n => { alVolver = n; elegido = n; verMundo(); }, guarda }; }
  (document.fonts?.load ? document.fonts.load('20px Lanita') : Promise.resolve()).catch(() => { }).then(portada);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
})();
