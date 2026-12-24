(() => {
  'use strict';
  const app = document.getElementById('app'), aviso = document.getElementById('aviso');
  const H = DATOS.historias, dib = k => DATOS.dibujos[k];

  /* ---------- utilidades ---------- */
  function h(tag, attrs = {}, ...hijos) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;            // solo dibujos propios, nunca texto de fuera
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...hijos.flat().filter(x => x != null && x !== false));
    return el;
  }
  const dibujo = (k, clase = 'dib') => h('span', { class: clase, 'aria-hidden': 'true', html: `<svg viewBox="0 0 200 200">${dib(k)}</svg>` });
  const ICO = {
    voz: '<path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M16 8.5q3 3.5 0 7M18.6 6q5 6 0 12" fill="none"/>',
    alto: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    cerrar: '<path d="M6 6l12 12M18 6L6 18" fill="none"/>',
    atras: '<path d="M15 5l-7 7 7 7" fill="none"/>',
    bien: '<path d="M5 12.5l4.5 4.5L19 7" fill="none"/>',
  };
  const icono = k => h('span', { class: 'ico', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24">${ICO[k]}</svg>` });
  const mezcla = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const di = t => { aviso.textContent = ''; setTimeout(() => aviso.textContent = t, 60); };

  /* ---------- avance: se queda en este teléfono ---------- */
  const LLAVE = 'historias365';
  const vacio = () => ({ hechas: [], voz: true, todas: false });
  let datos = vacio();
  try { datos = { ...datos, ...JSON.parse(localStorage.getItem(LLAVE) || '{}') }; } catch { }
  if (!Array.isArray(datos.hechas)) datos.hechas = [];
  const guarda = () => { try { localStorage.setItem(LLAVE, JSON.stringify(datos)); } catch { } };
  const hechas = () => new Set(datos.hechas);
  const siguiente = () => H.find(x => !datos.hechas.includes(x.n));
  const abierta = n => datos.todas || datos.hechas.includes(n) || siguiente()?.n === n;

  /* ---------- voz del teléfono ---------- */
  const voz = (() => {
    const s = window.speechSynthesis; let elegida = null, turno = 0;
    const busca = () => {
      const es = s ? s.getVoices().filter(v => /^es([-_]|$)/i.test(v.lang)) : [];
      const nota = v => (/^es[-_]MX/i.test(v.lang) ? 40 : /^es[-_](US|419)/i.test(v.lang) ? 30 : /^es[-_]ES/i.test(v.lang) ? 5 : 15)
        + (/paulina|google|natural|premium|enhanced|mejorada/i.test(v.name) ? 6 : 0) + (v.localService ? 2 : 0)
        - (/eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i.test(v.name) ? 12 : 0);
      elegida = es.sort((a, b) => nota(b) - nota(a))[0] || null;
    };
    if (s) { busca(); s.addEventListener?.('voiceschanged', busca); }
    const callar = () => { turno++; s?.cancel(); };
    // frases: lista de textos. paso(i) avisa cuál se está leyendo. fin(true) si llegó al final.
    function decir(frases, paso, fin) {
      callar(); if (!elegida) busca();
      if (!s || !elegida) { fin?.(false); return false; }
      const mio = turno; let i = 0;
      const sigue = () => {
        if (mio !== turno) return;
        if (i >= frases.length) { fin?.(true); return; }
        const u = new SpeechSynthesisUtterance(frases[i]);
        u.voice = elegida; u.lang = elegida.lang; u.rate = .9; u.pitch = 1.05;
        u.onstart = () => mio === turno && paso?.(i);
        u.onend = () => { if (mio === turno) { i++; sigue(); } };
        u.onerror = () => { if (mio === turno) { turno++; fin?.(false); } };
        s.speak(u);
      };
      sigue(); return true;
    }
    return { decir, callar, hay: () => { if (!elegida) busca(); return !!elegida; }, sola: t => datos.voz && decir([].concat(t)) };
  })();
  document.addEventListener('visibilitychange', () => { if (document.hidden) voz.callar(); });

  /* ---------- sonidos cortos ---------- */
  let ac;
  function suena(notas) {
    if (!datos.voz) return;
    try {
      ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      notas.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .11;
        o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .32);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .34);
      });
    } catch { }
  }
  const bien = () => suena([523, 659, 784]), casi = () => suena([330, 294]), premio = () => suena([523, 659, 784, 1047, 1319]);

  /* ---------- navegación ---------- */
  let alVolver = null;
  function muestra(pantalla) { voz.callar(); app.replaceChildren(pantalla); scrollTo(0, 0); pantalla.querySelector('[data-foco]')?.focus({ preventScroll: true }); }
  function entra(pantalla) { if (!history.state?.dentro) history.pushState({ dentro: 1 }, ''); muestra(pantalla); }
  const sale = () => history.state?.dentro ? history.back() : verMundo();
  addEventListener('popstate', () => verMundo());

  /* ---------- instalar ---------- */
  let instalar = null;
  const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; });

  /* ---------- portada: el mundo ---------- */
  let elegido = null;
  function verMundo() {
    const nuevo = alVolver; alVolver = null;
    const ya = hechas(), prox = siguiente();
    let sel = nuevo ? (prox?.n ?? nuevo) : (elegido && abierta(elegido) ? elegido : prox?.n ?? H[0].n);
    const cielo = h('div', { class: 'cielo' });
    const mundo = Mundo.pinta(cielo, ya, nuevo);
    const hora = new Date().getHours();
    if (ya.has(3) && nuevo !== 3 && (hora >= 19 || hora < 6)) mundo.classList.add('noche');
    const toca = p => {
      if (!p) return;
      if (p.classList.contains('astro')) mundo.classList.toggle('noche');
      const s = p.querySelector('.salta'); s.classList.remove('brinca'); void s.getBoundingClientRect(); s.classList.add('brinca');
      voz.sola(p.classList.contains('astro') ? (mundo.classList.contains('noche') ? 'Es de noche' : 'Es de día') : p.dataset.nombre);
    };
    mundo.addEventListener('click', e => toca(e.target.closest('[data-nombre]')));
    mundo.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toca(e.target.closest('[data-nombre]')); } });

    const panel = h('div', { class: 'panel' });
    const dias = h('div', { class: 'dias', role: 'group', 'aria-label': 'Historias' });
    const ficha = h('div', { class: 'ficha' });
    function pintaPanel() {
      elegido = sel; const x = H.find(y => y.n === sel);
      dias.replaceChildren(...H.map(y => {
        const lista = ya.has(y.n), ab = abierta(y.n);
        return h('button', {
          class: 'dia' + (lista ? ' lista' : '') + (y.n === sel ? ' sel' : ''), 'aria-pressed': String(y.n === sel), 'aria-disabled': ab ? false : 'true',
          'aria-label': `Historia ${y.n}${lista ? ', terminada' : ab ? '' : ', cerrada'}`,
          onclick: () => { if (ab) { sel = y.n; pintaPanel(); dias.querySelector('.sel').focus(); } else { const t = `Primero termina la historia ${prox.n}.`; nota.textContent = t; di(t); voz.sola(t); } }
        }, lista ? h('span', { 'aria-hidden': 'true', html: `<svg viewBox="0 0 200 200">${dib('estrella')}</svg>` }) : String(y.n));
      }));
      const vacia = !ya.size;
      ficha.replaceChildren(
        h('h2', {}, x.t), nota,
        h('button', { class: 'boton grande', onclick: () => historia(x) }, ya.has(x.n) ? 'Escuchar otra vez' : 'Escuchar la historia'));
      nota.textContent = nuevo ? H.find(y => y.n === nuevo).logro + (nuevo === 3 ? ' Toca el sol para que sea de noche.' : '')
        : vacia ? 'Escucha la primera historia y enciende tu mundo.' : !prox ? 'Terminaste las 7 historias. Puedes escucharlas otra vez.' : `Historia ${x.n}. ${x.ref}`;
    }
    const nota = h('p', { class: 'nota' });
    panel.append(dias, ficha);
    muestra(h('section', { class: 'mundo' },
      h('header', { class: 'barra' },
        h('h1', {}, '365 Historias'),
        h('button', { class: 'chico', onclick: familia }, 'Para papás')),
      ya.size ? null : h('p', { class: 'apagado' }, 'Al principio, todo estaba oscuro.'), cielo, panel));
    pintaPanel();
    if (nuevo) { di(nota.textContent); premio(); setTimeout(() => { if (app.contains(panel)) voz.sola(nota.textContent); }, 900); }
  }

  /* ---------- la historia ---------- */
  const parte = t => t.match(/[^.!?…]+[.!?…]+[”»]?\s*|[^.!?…]+$/g).map(x => x.trim());
  function cabeza(texto, avance) {
    return h('header', { class: 'cabeza' },
      h('button', { class: 'redondo', 'aria-label': 'Volver a tu mundo', onclick: sale }, icono('cerrar')),
      h('div', { class: 'puntos', role: 'img', 'aria-label': texto }, avance.map(a => h('i', { class: a }))));
  }
  function historia(x, pag = 0) {
    const frases = parte(x.H[pag]), sp = frases.map(f => h('span', {}, f + ' '));
    const bt = h('button', { class: 'boton claro', 'aria-pressed': 'false' });
    const sig = h('button', { class: 'boton', onclick: () => pag + 1 < x.H.length ? historia(x, pag + 1) : juego(x, 0) }, pag + 1 < x.H.length ? 'Seguir' : 'Jugar');
    let leyendo = false;
    const pon = v => { leyendo = v; bt.setAttribute('aria-pressed', String(v)); bt.replaceChildren(icono(v ? 'alto' : 'voz'), v ? 'Parar' : 'Escuchar'); if (!v) sp.forEach(s => s.classList.remove('lee')); };
    const lee = () => {
      sig.classList.remove('llama');
      pon(voz.decir([...(pag ? [] : [x.t + '.']), ...frases], i => { const k = i - (pag ? 0 : 1); sp.forEach((s, j) => s.classList.toggle('lee', j === k)); }, ok => { pon(false); if (ok) sig.classList.add('llama'); }));
    };
    bt.addEventListener('click', () => leyendo ? (voz.callar(), pon(false)) : lee());
    pon(false);
    entra(h('section', { class: 'hoja' },
      cabeza(`Página ${pag + 1} de ${x.H.length}`, x.H.map((_, i) => i <= pag ? 'on' : '')),
      h('div', { class: 'lamina' }, dibujo(x.laminas[pag])),
      h('div', { class: 'texto' },
        pag ? null : h('h2', { tabindex: '-1', 'data-foco': true }, x.t),
        h('p', { class: 'cuento', tabindex: pag ? '-1' : false, 'data-foco': !!pag }, sp),
        voz.hay() ? null : h('p', { class: 'ayuda' }, 'Este teléfono no tiene voz en español. Léele la historia en voz alta.')),
      h('footer', { class: 'pie' },
        pag ? h('button', { class: 'redondo', 'aria-label': 'Página anterior', onclick: () => historia(x, pag - 1) }, icono('atras')) : null,
        voz.hay() ? bt : null, sig)));
    if (datos.voz && voz.hay()) lee();
  }

  /* ---------- los juegos ---------- */
  function juego(x, i) {
    const j = x.juegos[i];
    const globo = h('p', { class: 'globo', 'aria-live': 'polite' });
    const seguir = h('button', { class: 'boton grande', disabled: true, onclick: () => i + 1 < x.juegos.length ? juego(x, i + 1) : fin(x) }, 'Seguir');
    const campo = h('div', { class: 'campo ' + j.tipo });
    const cara = o => o.num ? h('span', { class: 'dib numero', 'aria-hidden': 'true' }, String(o.num)) : dibujo(o.d);
    const gana = (t = '¡Muy bien!') => { bien(); globo.className = 'globo bien'; globo.textContent = t; seguir.disabled = false; seguir.classList.add('llama'); voz.sola(t); campo.classList.add('listo'); };
    const pista = () => { casi(); globo.className = 'globo pista'; globo.textContent = 'Casi. ' + j.pista; voz.sola(['Casi.', j.pista]); };
    const tiembla = b => { b.classList.remove('tiembla'); void b.offsetWidth; b.classList.add('tiembla'); };
    const marca = b => b.append(h('span', { class: 'palomita' }, icono('bien')));

    if (j.tipo === 'elige' || j.tipo === 'toca') {
      let faltan = j.ops.filter(o => o.ok).length;
      campo.append(...mezcla(j.ops).map(o => {
        const b = h('button', { class: 'carta', onclick: () => {
          if (b.dataset.ya || !faltan) return;
          if (o.ok) { b.dataset.ya = 1; b.classList.add('si'); marca(b); if (--faltan) { suena([659]); voz.sola(o.t); } else gana(`¡Muy bien! ${j.tipo === 'elige' ? o.t + '.' : j.listo}`); }
          else { tiembla(b); b.classList.add('no'); pista(); }
        } }, cara(o), h('span', { class: 'rotulo' }, o.t));
        return b;
      }));
    }
    if (j.tipo === 'orden') {
      let va = 0, orden; do orden = mezcla(j.ops.map((_, k) => k)); while (orden[0] === 0);
      campo.append(...orden.map(k => {
        const o = j.ops[k], b = h('button', { class: 'carta', onclick: () => {
          if (b.dataset.ya) return;
          if (k !== va) { tiembla(b); pista(); return; }
          b.dataset.ya = 1; b.classList.add('si'); va++; b.append(h('span', { class: 'palomita turno' }, String(va)));
          if (va < 3) { suena([523 + va * 90]); voz.sola(o.t); } else gana();
        } }, cara(o), h('span', { class: 'rotulo' }, o.t));
        return b;
      }));
    }
    if (j.tipo === 'parejas') {
      let abierta = null, quieto = false, faltan = 3;
      campo.append(...mezcla([...j.ops, ...j.ops]).map((o, k) => {
        const b = h('button', { class: 'carta tapa', 'aria-label': `Carta ${k + 1}, tapada`, onclick: () => {
          if (quieto || b.dataset.ya || b === abierta?.b) return;
          b.classList.add('volteada'); b.setAttribute('aria-label', o.t);
          if (!abierta) { abierta = { b, o }; suena([523]); voz.sola(o.t); return; }
          const a = abierta; abierta = null;
          if (a.o.d === o.d) { [a.b, b].forEach(c => { c.dataset.ya = 1; c.classList.add('si'); }); if (--faltan) { bien(); voz.sola('¡Una pareja!'); globo.textContent = `Faltan ${faltan}.`.replace('Faltan 1', 'Falta 1'); } else gana('¡Muy bien! Encontraste las tres parejas.'); }
          else { quieto = true; setTimeout(() => { [a.b, b].forEach(c => { c.classList.remove('volteada'); c.setAttribute('aria-label', 'Carta tapada'); }); quieto = false; }, 900); }
        } }, h('span', { class: 'frente' }, dibujo(o.d)), h('span', { class: 'dorso', 'aria-hidden': 'true' }));
        return b;
      }));
    }
    entra(h('section', { class: 'hoja jugar' },
      cabeza(`Juego ${i + 1} de ${x.juegos.length}`, x.juegos.map((_, k) => k <= i ? 'on' : '')),
      h('div', { class: 'pregunta' },
        h('h2', { tabindex: '-1', 'data-foco': true }, j.q),
        voz.hay() ? h('button', { class: 'redondo', 'aria-label': 'Escuchar la pregunta', onclick: () => voz.decir([j.q]) }, icono('voz')) : null),
      campo, globo, h('footer', { class: 'pie' }, seguir)));
    voz.sola(j.q);
  }

  /* ---------- final: frase, plática y oración ---------- */
  function fin(x) {
    const primera = !datos.hechas.includes(x.n);
    if (primera) { datos.hechas.push(x.n); guarda(); }
    premio();
    entra(h('section', { class: 'hoja final' },
      cabeza('Historia terminada', x.juegos.map(() => 'on')),
      h('div', { class: 'gana' }, dibujo('estrella'), h('h2', { tabindex: '-1', 'data-foco': true }, '¡Ganaste una estrella!')),
      h('p', { class: 'recuerda' }, x.R),
      h('div', { class: 'juntos' },
        h('h3', {}, 'Para platicar'), h('p', {}, x.P),
        h('h3', {}, 'Oración'), h('p', {}, x.O)),
      h('footer', { class: 'pie' },
        voz.hay() ? h('button', { class: 'boton claro', onclick: () => voz.decir([x.R, x.P, ...parte(x.O)]) }, icono('voz'), 'Escuchar') : null,
        h('button', { class: 'boton', onclick: () => { alVolver = primera ? x.n : null; sale(); } }, 'Ver mi mundo'))));
    setTimeout(() => voz.sola(['¡Ganaste una estrella!', x.R]), 700);
  }

  /* ---------- para papás ---------- */
  function familia() {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (!/android/i.test(navigator.userAgent) && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const cambia = (id, txt, llave, extra) => h('label', { class: 'cambio', for: id }, h('span', {}, txt), h('input', { type: 'checkbox', id, role: 'switch', checked: datos[llave], onchange: e => { datos[llave] = e.target.checked; guarda(); if (!datos.voz) voz.callar(); extra?.(); } }));
    const poner = h('div', { class: 'bloque' }, h('h3', {}, 'Ponerla en la pantalla de inicio'));
    if (instalada()) poner.append(h('p', {}, 'Ya está instalada en este teléfono.'));
    else {
      if (instalar) poner.append(h('button', { class: 'boton', onclick: async e => { const b = e.currentTarget; instalar.prompt(); const r = await instalar.userChoice; if (r.outcome === 'accepted') { b.replaceWith(h('p', {}, 'Listo. Búscala junto a tus otras apps.')); instalar = null; } } }, 'Instalar la app'));
      else poner.append(h('ol', {}, ...(ios
        ? ['Abre esta página en Safari.', 'Toca el botón Compartir (un cuadro con una flecha hacia arriba).', 'Elige “Agregar a inicio” y toca “Agregar”.']
        : ['Abre esta página en Chrome.', 'Toca los tres puntos de arriba a la derecha.', 'Elige “Agregar a la pantalla principal” o “Instalar app”.']).map(t => h('li', {}, t))));
      poner.append(h('p', {}, 'Después de abrirla una vez, funciona también sin internet.'));
    }
    const borrar = h('button', { class: 'boton claro', onclick: () => {
      if (!borrar.dataset.seguro) { borrar.dataset.seguro = 1; borrar.textContent = 'Toca otra vez para borrar las estrellas'; return; }
      datos = { ...vacio(), voz: datos.voz }; guarda(); elegido = null; sale();
    } }, 'Empezar de nuevo');
    entra(h('section', { class: 'hoja familia' },
      h('header', { class: 'cabeza' }, h('button', { class: 'redondo', 'aria-label': 'Volver a tu mundo', onclick: sale }, icono('cerrar')), h('h2', { tabindex: '-1', 'data-foco': true }, 'Para papás')),
      h('div', { class: 'bloque' }, h('p', {}, 'Cada día trae una historia corta, tres juegos y una pregunta para platicar juntos. Con cada historia, el mundo de tu niño se va llenando.'), h('p', {}, 'Esta es una versión de prueba con 7 historias.')),
      poner,
      h('div', { class: 'bloque' }, h('h3', {}, 'Ajustes'),
        cambia('a-voz', 'Leer en voz alta y sonidos', 'voz'),
        cambia('a-todas', 'Abrir las 7 historias', 'todas')),
      h('div', { class: 'bloque' }, h('h3', {}, 'Privacidad'), h('p', {}, 'No pedimos nombre, foto ni edad. No hay anuncios. Las estrellas se guardan solo en este teléfono.')),
      h('div', { class: 'bloque' }, h('p', {}, 'Las historias están contadas con palabras sencillas para niños de 4 a 9 años. El pasaje de cada una aparece en la portada, para leerlo completo en su Biblia.')),
      borrar));
  }

  if (history.state?.dentro) history.replaceState(null, '');
  verMundo();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
})();
