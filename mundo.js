// El mundo de la portada: empieza a oscuras y cada historia terminada le agrega una parte.
const Mundo = (() => {
  const dib = (k, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${DATOS.dibujos[k]}</g>`;
  const pieza = (dia, nombre, dentro, clase = '') =>
    `<g class="pieza ${clase}" data-dia="${dia}" ${nombre ? `data-nombre="${nombre}" role="button" tabindex="0" aria-label="${nombre}"` : ''}><g class="salta">${dentro}</g></g>`;
  const chispas = Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 83 + 17) % 390}" cy="${(i * 47 + 9) % 340 - 120}" r="${1.2 + i % 3 * .7}"/>`).join('');
  const ola = y => { let d = `M-420 ${y}q20 -12 40 0`; for (let i = 0; i < 30; i++) d += 't40 0'; return d + 'V500H-420Z'; };

  const svg = `
  <svg class="escena" viewBox="0 -130 390 600" role="group" aria-label="Tu mundo">
    <rect class="cielo-oscuro" x="-400" y="-700" width="1200" height="1200"/>
    <g class="pieza luz" data-dia="1"><rect class="cielo-dia" x="-400" y="-700" width="1200" height="1200"/></g>
    <g class="noche-cielo"><rect class="cielo-noche" x="-400" y="-700" width="1200" height="1200"/><g class="chispas">${chispas}</g></g>
    ${pieza(2, 'La nube', dib('nube', 136, 6, .42), 'de-dia')}
    ${pieza(2, 'La nube', dib('nube', 6, 118, .3), 'de-dia')}
    ${pieza(3, 'El sol', dib('sol', 240, 44, .54), 'de-dia astro')}
    <g class="pieza" data-dia="2"><path class="g" d="M-420 262H-20Q70 190 170 246T410 214H820V500H-420Z"/></g>
    ${pieza(6, 'La casa', dib('casa', 34, 160, .42))}
    ${pieza(2, 'El árbol', dib('arbol', 112, 176, .4))}
    ${pieza(2, 'El árbol', dib('arbol', 236, 150, .46), 'arbol-chico')}
    <g class="pieza" data-dia="2"><path class="colina" d="M-420 318H-20Q110 258 240 304T410 290H820V500H-420Z"/></g>
    ${pieza(7, 'El árbol grande', dib('arbol', 212, 132, 1), 'arbol-grande')}
    ${pieza(5, 'Adán y Eva', dib('pareja', 112, 236, .62) + '<path class="g" d="M118 358C102 358 102 336 120 336C124 322 146 322 152 332C160 320 184 320 190 332C198 320 222 324 224 336C242 336 242 358 228 358Z"/>')}
    ${pieza(4, 'El león', dib('leon', 14, 262, .46))}
    ${pieza(4, 'La oveja', dib('oveja', 244, 268, .5), 'oveja-despierta')}
    ${pieza(7, 'La oveja dormida', dib('ovejadormida', 238, 286, .52))}
    ${pieza(2, 'La flor', dib('flor', 70, 334, .25))}
    ${pieza(2, 'La flor', dib('flor', 238, 338, .2))}
    ${pieza(2, 'La flor', dib('flor', 334, 326, .25))}
    ${pieza(4, 'La paloma', dib('paloma', 150, 98, .34), 'vuela')}
    <g class="pieza agua" data-dia="1"><path class="mar-atras" d="${ola(382)}"/><path class="mar-frente" d="${ola(414)}"/></g>
    ${pieza(4, 'El pez', dib('pez', 34, 386, .38), 'nada')}
    ${pieza(4, 'El pez', dib('pez', 252, 398, .3), 'nada lento')}
    <rect class="sombra-noche" x="-400" y="-700" width="1200" height="1200"/>
    ${pieza(3, 'La luna', dib('luna', 240, 44, .54), 'de-noche astro')}
    ${pieza(6, 'La estrella de Belén', dib('estrella', 30, 34, .46), 'belen')}
    <g class="destello"><circle cx="195" cy="290" r="6"/></g>
  </svg>`;

  // Encuadre: el suelo siempre abajo y el sol debajo de la barra, en cualquier tamaño de pantalla.
  function encuadra(caja, mundo) {
    const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return;
    const s = Math.min(w / 390, (h - 62) / 434), vw = w / s, vh = h / s;
    mundo.setAttribute('viewBox', `${195 - vw / 2} ${470 - vh} ${vw} ${vh}`);
  }

  // hechas: Set con los días terminados. nuevo: día que se acaba de ganar (se anima).
  function pinta(caja, hechas, nuevo) {
    caja.innerHTML = svg;
    const mundo = caja.firstElementChild;
    mundo.querySelectorAll('.pieza').forEach(p => {
      const dia = +p.dataset.dia;
      if (!hechas.has(dia)) return p.remove();
      if (dia === nuevo) p.classList.add('llega');
    });
    if (hechas.has(7)) mundo.querySelectorAll('.oveja-despierta,.arbol-chico').forEach(p => p.remove());
    if (hechas.has(1)) mundo.querySelector('.destello').remove();
    if ('ResizeObserver' in window) new ResizeObserver(() => encuadra(caja, mundo)).observe(caja);
    else requestAnimationFrame(() => encuadra(caja, mundo));
    return mundo;
  }
  return { pinta };
})();
