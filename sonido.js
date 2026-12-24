// Música, efectos y voz. Todo se genera en el teléfono: no hay archivos de audio que descargar.
const Sonido = (() => {
  'use strict';
  let ac, gm, gf, soplo, hablando = false; const on = { musica: true, efectos: true };
  function abre() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
        ac = new AC(); const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
        gm = ac.createGain(); gf = ac.createGain(); gm.gain.value = .55; gf.gain.value = 1; gm.connect(comp); gf.connect(comp);
        const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; soplo = b;
      }
      if (ac.state === 'suspended') ac.resume(); return ac;
    } catch { return null; }
  }
  function nota(f, en = 0, dur = .3, { tipo = 'triangle', v = .15, a = .008, hasta, sal = gf, vib = 0 } = {}) {
    const t = ac.currentTime + en, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 22; lg.gain.value = f * vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur); }
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(sal); o.start(t); o.stop(t + dur + .02);
  }
  function aire(en, dur, { f = 1200, hasta, q = 1, v = .2, tipo = 'bandpass' } = {}) {
    const t = ac.currentTime + en, s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = soplo; s.loop = true; k.type = tipo; k.frequency.setValueAtTime(f, t); if (hasta) k.frequency.exponentialRampToValueAtTime(hasta, t + dur); k.Q.value = q;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur * .25); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(k).connect(g).connect(gf); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  }
  const ESC = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
  const FX = {
    toque: () => nota(620, 0, .09, { tipo: 'sine', v: .16, hasta: 900 }),
    bien: () => [659, 784, 1047].forEach((f, i) => nota(f, i * .08, .3)),
    mal: () => { nota(233, 0, .16, { tipo: 'sine', v: .22, hasta: 175 }); nota(196, .13, .2, { tipo: 'sine', v: .2, hasta: 147 }); },
    estrella: (i = 0) => { const f = ESC[i % ESC.length]; nota(f, 0, .32, { v: .17 }); nota(f * 2, .05, .3, { tipo: 'sine', v: .07 }); },
    premio: () => { [523, 523, 523, 659, 784].forEach((f, i) => nota(f, [0, .13, .26, .39, .56][i], .24, { v: .16 }));[1047, 1319, 1568].forEach(f => nota(f, .76, .9, { v: .1 })); },
    pagina: () => aire(0, .24, { f: 900, hasta: 3600, v: .16, q: .8 }),
    salto: () => nota(290, 0, .2, { tipo: 'sine', v: .2, hasta: 640 }),
    golpe: () => { nota(150, 0, .18, { tipo: 'sine', v: .34, hasta: 58 }); aire(0, .09, { f: 420, v: .16 }); },
    beee: () => { nota(392, 0, .55, { tipo: 'sawtooth', v: .055, hasta: 340, vib: .035, a: .05 }); nota(784, 0, .5, { tipo: 'square', v: .012, hasta: 690, vib: .035, a: .05 }); },
    gota: () => nota(1300 + Math.random() * 500, 0, .06, { tipo: 'sine', v: .035, hasta: 700 }),
    brota: (i = 0) => nota(330 * Math.pow(1.122, i), 0, .3, { tipo: 'sine', v: .2, hasta: 700 * Math.pow(1.122, i) }),
    brillo: () => { for (let i = 0; i < 7; i++) nota(1200 + Math.random() * 1700, i * .055, .28, { tipo: 'sine', v: .045 }); },
    telon: () => aire(0, .6, { f: 260, hasta: 900, v: .26, q: .6 }),
    rasga: () => { for (let i = 0; i < 6; i++) aire(i * .05, .07, { f: 2400 + i * 420, v: .26, q: 1.4 }); },
    pega: () => { FX.golpe(); nota(1047, .07, .22, { tipo: 'sine', v: .08 }); },
    paso: () => nota(180, 0, .05, { tipo: 'sine', v: .06, hasta: 110 }),
  };
  const fx = new Proxy({}, { get: (_, k) => (...a) => { if (!on.efectos || !FX[k]) return; if (!abre()) return; try { FX[k](...a); } catch { } } });

  /* música: cajita musical con bajo suave */
  const AC = { C: [48, 52, 55], Am: [45, 48, 52], F: [41, 45, 48], G: [43, 47, 50], Dm: [38, 41, 45], Em: [40, 43, 47] };
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, lee = s => s.trim().split(/\s+/).map(x => x === '.' ? 0 : N[x[0]] + 12 * (+x[1] + 1));
  const TEMAS = {
    mundo: { bpm: 98, ac: 'C Am F G C Am Dm G Em Am F C Dm G C C', mel: lee(`E5 . G5 . E5 . C5 . A4 . C5 . E5 . . . F5 . E5 . D5 . C5 . D5 . . . G4 . . . E5 . G5 . A5 . G5 . E5 . C5 . A4 . . . D5 . F5 . E5 . D5 . G5 . . . . . . . G5 . E5 . B4 . E5 . C5 . . . E5 . . . A5 . G5 . F5 . A5 . G5 . . . E5 . . . F5 . A5 . F5 . D5 . B4 . D5 . G5 . . . C5 . . . E5 . G5 . C6 . . . . . . .`) },
    cuna: { bpm: 66, ac: 'C F C G Am F G C', mel: lee(`G5 . . E5 . . G5 . A5 . . F5 . . . . G5 . . E5 . . C5 . D5 . . . . . . . E5 . . C5 . . E5 . F5 . . A4 . . . . B4 . . D5 . . G4 . C5 . . . . . . .`) },
    carrera: { bpm: 148, ac: 'Am Am F G Am Am F G C G Am Em F C Dm G', tambor: true, mel: lee(`A4 . C5 . E5 . C5 . A4 . C5 . E5 . . . F5 . E5 . D5 . C5 . B4 . D5 . G4 . . . A4 . C5 . E5 . C5 . A4 . C5 . E5 . A5 . F5 . E5 . F5 . A5 . G5 . . . D5 . . . E5 . E5 . G5 . E5 . D5 . D5 . G5 . D5 . C5 . C5 . E5 . C5 . B4 . . . E5 . . . F5 . F5 . A5 . F5 . E5 . E5 . G5 . E5 . D5 . F5 . A5 . F5 . G5 . . . B4 . . .`) },
  };
  let tema = null, reloj = 0, paso = 0, prox = 0;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function campana(m, en, v, d) { nota(hz(m), en, d, { tipo: 'sine', v, sal: gm }); nota(hz(m) * 2, en, d * .5, { tipo: 'sine', v: v * .3, sal: gm }); }
  function tic() {
    if (!ac || !tema || document.hidden) return; const T = TEMAS[tema], ocho = 30 / T.bpm, ac8 = T.ac8 ||= T.ac.split(' ');
    if (prox < ac.currentTime) prox = ac.currentTime + .05;
    while (prox < ac.currentTime + .3) {
      const en = prox - ac.currentTime, p = paso % 8, ch = AC[ac8[(paso >> 3) % ac8.length]], m = T.mel[paso % T.mel.length];
      if (p % 4 === 0) nota(hz(ch[0]), en, ocho * 3.4, { tipo: 'triangle', v: .1, sal: gm });
      campana(ch[[0, 1, 2, 1, 0, 2, 1, 2][p]] + 24, en, .028, .5); if (m) campana(m, en, .085, 1);
      if (T.tambor) { if (p % 4 === 0) nota(120, en, .12, { tipo: 'sine', v: .2, hasta: 52, sal: gm }); if (p % 4 === 2) nota(1900, en, .03, { tipo: 'square', v: .012, sal: gm }); }
      paso++; prox += ocho;
    }
  }
  function musica(k) { if (tema === k) return; tema = k; paso = 0; prox = 0; clearInterval(reloj); if (k && on.musica && abre()) reloj = setInterval(tic, 100); }
  const volumen = () => { if (ac) gm.gain.setTargetAtTime(!on.musica ? 0 : hablando ? .16 : .55, ac.currentTime, .15); };
  document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend() : ac.resume(); });
  return {
    fx, abre, musica, habla: v => { hablando = v; volumen(); },
    ajusta(a) { Object.assign(on, a); volumen(); const k = tema; tema = null; clearInterval(reloj); if (k) musica(k); },
  };
})();

const Voz = (() => {
  'use strict';
  const s = window.speechSynthesis; let elegida = null, turno = 0, activa = true, sonando = false;
  const busca = () => {
    const es = s ? s.getVoices().filter(v => /^es([-_]|$)/i.test(v.lang)) : [];
    const nota = v => (/^es[-_]MX/i.test(v.lang) ? 40 : /^es[-_](US|419)/i.test(v.lang) ? 30 : /^es[-_]ES/i.test(v.lang) ? 5 : 15)
      + (/paulina|google|natural|premium|enhanced|mejorada/i.test(v.name) ? 6 : 0) + (v.localService ? 2 : 0) - (/eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i.test(v.name) ? 12 : 0);
    elegida = es.sort((a, b) => nota(b) - nota(a))[0] || null;
  };
  if (s) { busca(); s.addEventListener?.('voiceschanged', busca); }
  const marca = v => { if (sonando !== v) { sonando = v; Sonido.habla(v); } };
  const callar = () => { turno++; s?.cancel(); marca(false); };
  // frases: lista de textos. alLeer(i) dice cuál va; alPalabra(i, desde) en qué letra; alFin(true) si llegó al final.
  function decir(frases, { alLeer, alPalabra, alFin } = {}) {
    frases = [].concat(frases); callar(); if (!elegida) busca(); if (!s || !elegida) { alFin?.(false); return false; }
    const mio = turno; let i = 0;
    const sigue = () => {
      if (mio !== turno) return; if (i >= frases.length) { marca(false); alFin?.(true); return; }
      const u = new SpeechSynthesisUtterance(frases[i]); u.voice = elegida; u.lang = elegida.lang; u.rate = .94; u.pitch = 1;
      u.onstart = () => { if (mio === turno) { marca(true); alLeer?.(i); } };
      u.onboundary = e => { if (mio === turno && e.name !== 'sentence') alPalabra?.(i, e.charIndex); };
      u.onend = () => { if (mio === turno) { i++; sigue(); } }; u.onerror = () => { if (mio === turno) { turno++; marca(false); alFin?.(false); } };
      s.speak(u);
    };
    sigue(); return true;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) callar(); });
  return { decir, callar, hay: () => { if (!elegida) busca(); return !!elegida; }, sola: (t, o) => activa && decir(t, o), activa: v => { activa = v; if (!v) callar(); }, suena: () => sonando };
})();
