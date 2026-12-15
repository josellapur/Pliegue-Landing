// Escala el lienzo de 1920px al ancho de la ventana
// y hace que cada sección ocupe exactamente una pantalla de alto.
(function () {
  // Al recargar la página, siempre arranca desde arriba de todo
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function arriba() { window.scrollTo(0, 0); }
  arriba();
  // antes de irse se sube, así el navegador no guarda la posición
  window.addEventListener('beforeunload', arriba);
  window.addEventListener('pagehide', arriba);
  // y al volver a cargar se fuerza arriba otra vez, por si el navegador la restauró
  window.addEventListener('pageshow', arriba);
  window.addEventListener('DOMContentLoaded', arriba);
  window.addEventListener('load', function () {
    arriba();
    requestAnimationFrame(function () { requestAnimationFrame(arriba); });
    setTimeout(arriba, 100);
  });

  // ---------- Frenos de scroll ----------
  // Cada freno devuelve hasta qué scrollY se puede bajar (Infinity = libre).
  // Sirve para no dejar pasar a la siguiente parte hasta que termine una animación.
  const frenos = [];
  function limiteScroll() {
    return frenos.reduce(function (m, f) {
      const l = f();
      return isNaN(l) ? m : Math.min(m, l);   // un cálculo fallido no apaga los demás frenos
    }, Infinity);
  }
  // Video de la portada: se puede scrollear siempre; apenas se scrollea
  // el video se pausa (y con él el sonido) y la columna vuelve a su lugar.
  // Al volver, el play lo sigue desde donde quedó.
  (function () {
    const portada = document.querySelector('.portada');
    const video = document.querySelector('.portada-video');
    const play = document.querySelector('.portada-play');
    if (!portada || !video || !play) return;
    function detener() {
      if (!video.paused) video.pause();
      portada.classList.remove('reproduciendo');
    }
    play.addEventListener('click', function () {
      portada.classList.add('reproduciendo');
      const p = video.play();
      if (p && p.catch) p.catch(detener);
      // si el equipo no tiene salida de audio el video queda clavado: sigue sin sonido
      const desde = video.currentTime;
      setTimeout(function () {
        if (!video.paused && video.currentTime - desde < 0.05) video.muted = true;
      }, 1500);
    });
    video.addEventListener('ended', detener);
    video.addEventListener('error', detener);
    // apenas se empieza a scrollear, el video y la música se cortan
    window.addEventListener('scroll', function () {
      if (window.scrollY > 2) detener();
    }, { passive: true });
    window.addEventListener('wheel', function (e) { if (e.deltaY > 0) detener(); }, { passive: true });
    window.addEventListener('touchmove', detener, { passive: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) detener(); });
  })();

  window.addEventListener('scroll', function () {
    const l = limiteScroll();
    if (window.scrollY > l) window.scrollTo(0, l);
  }, { passive: true });
  function bloquearGesto(e) {
    if (window.scrollY < limiteScroll() - 1) return;
    const haciaAbajo = e.type === 'wheel' ? e.deltaY > 0
      : e.type === 'keydown' ? ['ArrowDown', 'PageDown', 'End', ' ', 'Spacebar'].indexOf(e.key) !== -1
      : true;
    if (haciaAbajo) e.preventDefault();
  }
  window.addEventListener('wheel', bloquearGesto, { passive: false });
  window.addEventListener('keydown', bloquearGesto);
  let toqueY = 0;
  window.addEventListener('touchstart', function (e) { toqueY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (e.touches[0].clientY < toqueY) bloquearGesto(e); // dedo hacia arriba = bajar
  }, { passive: false });

  const stage = document.getElementById('stage');
  const recorrido = document.querySelector('.intro-recorrido');
  const resaltado = document.querySelector('.resaltado');
  let zoom = 1;

  function fit() {
    zoom = window.innerWidth / 1920;
    stage.style.setProperty('--zoom', zoom);
    stage.style.setProperty('--alto-pantalla', (window.innerHeight / zoom) + 'px');
    pintar();
  }

  // Resaltado. Una vez que la pantalla verde tapó la portada:
  //   - pausa de media pantalla de scroll sin resaltado
  //   - se pinta durante el 60% de una pantalla
  //   - queda pintado otro 40% antes de que llegue la pantalla negra
  const PAUSA = 0.5, PINTADO = 0.6;
  function pintar() {
    const alto = window.innerHeight;
    // px scrolleados desde que la pantalla verde tapó por completo la portada
    // (en ese momento el recorrido está justo debajo de la barra de 82px)
    const inicio = ALTO_BARRA * zoom - recorrido.getBoundingClientRect().top;
    const p = Math.min(1, Math.max(0, (inicio - alto * PAUSA) / (alto * PINTADO)));
    resaltado.style.setProperty('--pintado', p);
    actualizarBarra();
  }

  // Barra blanca: título, texto del medio y número según la sección que está debajo
  const ALTO_BARRA = 82;
  const barraTitulo = document.getElementById('barra-titulo');
  const barraSeccion = document.getElementById('barra-seccion');
  const barraNumero = document.getElementById('barra-numero');
  const seccionEstudio = document.querySelector('.estudio');
  const seccionCarrusel = document.querySelector('.carrusel');
  const espacioNegro = document.querySelector('.espacio-negro');
  const opRecorrido = document.querySelector('.op-recorrido');
  const seccionOportunidad = document.querySelector('.oportunidad');
  const destacado = document.querySelector('.op-destacado');
  const pzRecorrido = document.querySelector('.pz-recorrido');
  const seccionPliegue = document.querySelector('.pliegue-intro');
  const seccionSistema = document.querySelector('.sistema');
  const seccionPieza2 = document.querySelector('.pieza2');
  // el scroll del espacio se mide desde que la franja blanca terminó de pasar
  const p3Recorrido = document.querySelector('.p3-ancla');
  // Cambios entre secciones (web → Rastreo, Rastreo → Espacio, Espacio → cierre):
  // las dos quedan quietas y una línea sube de abajo hacia arriba; debajo de ella ya
  // está la sección nueva. La línea cruza en la pantalla de scroll antes del ancla.
  let cierreListo = false;
  function barridoEntre(seccion, ancla, tope, alTerminar) {
    let pend = false;
    function barrer() {
      pend = false;
      const v = (tope * zoom - ancla.getBoundingClientRect().top) / window.innerHeight;
      const c = Math.min(1, Math.max(0, v + 1));
      seccion.style.clipPath = c >= 1 ? '' : 'inset(' + ((1 - c) * seccion.offsetHeight) + 'px 0 0 0)';
      if (alTerminar) alTerminar(c >= 0.99);
    }
    window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(barrer); } }, { passive: true });
    window.addEventListener('resize', barrer);
    barrer();
  }
  barridoEntre(document.querySelector('.pieza2'), document.querySelector('.p2-ancla'), ALTO_BARRA);
  barridoEntre(document.querySelector('.pieza3'), p3Recorrido, ALTO_BARRA);
  // el cierre ocupa toda la pantalla: cuando la línea llegó arriba, la barra se va
  // al cierre no lo destapa una línea: sube desde abajo y empuja hacia arriba a la
  // editorial (y a la barra), que se van mientras la cita ocupa la pantalla
  (function () {
    const cierre = document.querySelector('.cierre'), ancla = document.querySelector('.ci-ancla');
    const p3 = document.querySelector('.pieza3'), barraFija = document.querySelector('.barra');
    let pend = false;
    function empujar() {
      pend = false;
      const v = (-ancla.getBoundingClientRect().top) / window.innerHeight;
      const c = Math.min(1, Math.max(0, v + 1));
      const Hc = cierre.offsetHeight, arriba = (1 - c) * Hc;           // borde de arriba del cierre (px del lienzo)
      cierre.style.transform = c >= 1 ? '' : 'translateY(' + arriba.toFixed(1) + 'px)';
      const fondoP3 = ALTO_BARRA + p3.offsetHeight;
      const e3 = Math.max(0, fondoP3 - arriba);
      p3.style.transform = e3 > 0 && c < 1 ? 'translateY(' + (-e3).toFixed(1) + 'px)' : (c >= 1 ? 'translateY(' + (-fondoP3) + 'px)' : '');
      const eb = Math.max(0, ALTO_BARRA - arriba);
      barraFija.style.transform = eb > 0 && c < 1 ? 'translateY(' + (-eb).toFixed(1) + 'px)' : '';
      const listo = c >= 0.99;
      if (listo !== cierreListo) { cierreListo = listo; window.dispatchEvent(new Event('scroll')); }
    }
    window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(empujar); } }, { passive: true });
    window.addEventListener('resize', empujar);
    empujar();
  })();
  const seccionCierre = document.querySelector('.cierre');
  const barra = document.querySelector('.barra');
  // Recuadro amarillo: se pinta con el scroll durante PINTA pantallas, después de
  // que llegó el escenario. Todo lo que sigue (cuadrado, grilla) arranca después.
  const PINTA = 0.1;
  // Del objeto de estudio al carrusel el scroll es libre. Cuando el carrusel llega
  // debajo de la barra (carrusel arriba, texto de la oportunidad abajo) la pantalla
  // queda quieta y el scroll va completando el resaltado; cuando está completo, sigue.
  const lineasOp = Array.from(document.querySelectorAll('.op-linea'));
  const largoOp = lineasOp.map(function (l) { return l.textContent.length; });
  const SCROLL_RESALTADO = 0.9;   // pantallas de scroll (ruedita / trackpad) para pintarlo
  const ANTES_RESALTADO = 0.15;   // al principio un poquito de scroll sin pintar
  let progOp = 0, progOpVisto = 0, opAnimando = false, opCompletoDesde = null;
  const PAUSA_OP = 900;   // ms quieto con el texto ya resaltado antes de seguir bajando
  function opLibre() { return progOp >= 1 && opCompletoDesde !== null && performance.now() - opCompletoDesde > PAUSA_OP; }
  function topeComposicion() {
    return seccionCarrusel.getBoundingClientRect().top + window.scrollY - ALTO_BARRA * zoom;
  }
  function pintarOp() {
    progOpVisto += (progOp - progOpVisto) * 0.25;
    if (Math.abs(progOp - progOpVisto) < 0.002) progOpVisto = progOp;
    const p = tramo(progOpVisto, ANTES_RESALTADO, 1 - ANTES_RESALTADO);
    const total = largoOp.reduce(function (a, b) { return a + b; }, 0);
    let antes = 0;
    lineasOp.forEach(function (l, i) {
      const k = Math.min(1, Math.max(0, (p * total - antes) / largoOp[i]));
      l.style.backgroundSize = (k * 100) + '% 100%';
      antes += largoOp[i];
    });
    if (progOpVisto >= 1) { if (opCompletoDesde === null) opCompletoDesde = performance.now(); } else opCompletoDesde = null;
    if (progOpVisto !== progOp) requestAnimationFrame(pintarOp); else opAnimando = false;
  }
  function moverResaltado(d) {   // d en pantallas (+ baja, − sube)
    progOp = Math.min(1, Math.max(0, progOp + d / SCROLL_RESALTADO));
    if (!opAnimando) { opAnimando = true; requestAnimationFrame(pintarOp); }
  }
  function enComposicion() { return Math.abs(window.scrollY - topeComposicion()) < 3; }
  function gestoResaltado(d, e) {
    if (!enComposicion()) return;
    if ((d > 0 && progOp < 1) || (d < 0 && progOp > 0)) {
      if (e.cancelable) e.preventDefault();
      moverResaltado(d);
    } else if (d > 0 && !opLibre()) {
      // ya resaltado: un ratito quieto antes de dejar bajar
      if (e.cancelable) e.preventDefault();
    }
  }
  window.addEventListener('wheel', function (e) {
    gestoResaltado((e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY) / window.innerHeight, e);
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    const d = { ArrowDown: 0.12, PageDown: 0.5, ' ': 0.5, ArrowUp: -0.12, PageUp: -0.5 }[e.key];
    if (d) gestoResaltado(d, e);
  });
  let toqueOp = null;
  window.addEventListener('touchstart', function (e) { toqueOp = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (toqueOp === null) return;
    const y = e.touches[0].clientY;
    gestoResaltado((toqueOp - y) / window.innerHeight, e);
    toqueOp = y;
  }, { passive: false });
  frenos.push(function () {
    const tope = topeComposicion();
    if (window.scrollY < tope - window.innerHeight * 0.5 && progOp > 0) {   // volvió bien arriba: se borra
      progOp = 0; if (!opAnimando) { opAnimando = true; requestAnimationFrame(pintarOp); }
    }
    return opLibre() ? Infinity : tope;
  });
  // Freno: cuando la pantalla negra de "El proyecto funciona como un espacio…" llega
  // debajo de la barra, el scroll se para un rato (PAUSA_PLIEGUE) y después sigue.
  const PAUSA_PLIEGUE = 900; // ms
  let pliegueListo = false, pliegueTimer = null;
  frenos.push(function () {
    const tope = seccionPliegue.getBoundingClientRect().top + window.scrollY - ALTO_BARRA * zoom;
    if (window.scrollY < tope - window.innerHeight * 0.5) {   // volvió bien arriba: se rearma
      clearTimeout(pliegueTimer); pliegueTimer = null; pliegueListo = false;
    }
    if (pliegueListo) return Infinity;
    if (window.scrollY >= tope - 2 && !pliegueTimer) {
      pliegueTimer = setTimeout(function () { pliegueListo = true; pliegueTimer = null; }, PAUSA_PLIEGUE);
    }
    return tope;
  });
  const BARRA = {
    tematica:    ['relevamiento', 'temática', '00'],
    estudio:     ['relevamiento', 'objeto de estudio', '00'],
    territorio:  ['relevamiento', 'territorio testigo', '01'],
    oportunidad: ['oportunidad de diseño', '', '02'],
    pliegue:     ['pliegue', '', '03'],
    sistema:     ['sistema', 'plataforma web', '03'],
    rastreo:     ['sistema', 'rastreo de piezas', '03'],
    despliegue:  ['sistema', 'espacio ‘des-pliegue’', '03'],
    propuesta:   ['propuesta', '', '02']
  };
  function poner(el, texto) { if (el.textContent !== texto) el.textContent = texto; }

  function actualizarBarra() {
    const linea = ALTO_BARRA * zoom; // borde de abajo de la barra, en px de pantalla
    const alto = window.innerHeight;
    const llegada = linea - opRecorrido.getBoundingClientRect().top; // px desde que la oportunidad llegó arriba

    let s = 'tematica';
    const llegaPliegue = seccionPliegue.getBoundingClientRect().top <= alto * 0.5;
    // cuando el texto de la oportunidad ya se fue para arriba
    if (opRecorrido.getBoundingClientRect().bottom <= alto * 0.4) s = 'propuesta';
    else if (llegada >= -2) s = 'oportunidad';
    // las fotos nunca llegan hasta la barra: cambia cuando ocupan más del 40% de abajo
    // la barra de Territorio testigo llegó arriba: pasa a ser el encabezado
    else if (document.querySelector('.barra-tt').getBoundingClientRect().top <= 1) s = 'territorio';
    else if (seccionEstudio.getBoundingClientRect().top <= linea) s = 'estudio';
    if (llegaPliegue) s = 'pliegue';
    if (seccionSistema.getBoundingClientRect().top <= alto * 0.5) s = 'sistema';
    if (document.querySelector('.p2-ancla').getBoundingClientRect().top <= alto * 0.5) s = 'rastreo';
    if (p3Recorrido.getBoundingClientRect().top <= alto * 0.5) s = 'despliegue';
    // en el cierre la barra se va para arriba: la cita ocupa toda la pantalla
    barra.classList.toggle('oculta', cierreListo);
    poner(barraTitulo, BARRA[s][0]);
    poner(barraSeccion, BARRA[s][1]);
    poner(barraNumero, BARRA[s][2]);

  }


  let pendiente = false;
  window.addEventListener('scroll', function () {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(function () {
      pendiente = false;
      pintar();
    });
  }, { passive: true });

  window.addEventListener('resize', fit);
  fit();

  // ---------- Sistema: plataforma digital ----------
  // Con la notebook fija debajo de la barra, cada opción se abre en orden con el
  // scroll (pantallas de scroll desde que la sección llega a la barra) y su
  // pantalla aparece en la notebook.
  const opcionesSistema = Array.from(document.querySelectorAll('.sistema .si-boton'));
  const pantallasSistema = Array.from(document.querySelectorAll('.si-pantalla > [data-pantalla]'));
  const siRecorrido = document.querySelector('.si-recorrido');
  const PASOS_SISTEMA = [1.5, 2.5, 3.5, 4.5];   // una pantalla de scroll entre cada una
  frenoEnPasos(siRecorrido, PASOS_SISTEMA);
  // cuántos pasos de la lista ya se alcanzaron (0 = ninguno)
  // Pantallas de scroll desde que un recorrido llega debajo de la barra
  function vDe(recorrido) { return (ALTO_BARRA * zoom - recorrido.getBoundingClientRect().top) / window.innerHeight; }
  // Las animaciones que siguen al scroll no saltan con cada ruedita: van detrás
  // del scroll y lo alcanzan de a poco (SEGUIR = cuánto se acercan por cuadro).
  const SEGUIR = 0.09;
  function seguirSuave(recorrido, pintar) {
    let vS = null, andando = false;
    function cuadro() {
      const v = vDe(recorrido);
      vS = vS === null ? v : vS + (v - vS) * SEGUIR;
      if (Math.abs(v - vS) < 0.0008) vS = v;
      pintar(vS);
      andando = vS !== v;
      if (andando) requestAnimationFrame(cuadro);
    }
    window.addEventListener('scroll', function () { if (!andando) { andando = true; requestAnimationFrame(cuadro); } }, { passive: true });
    window.addEventListener('resize', function () { vS = null; cuadro(); });
    cuadro();
  }
  // Curva "easy ease" que arranca más lento y termina más rápido
  function lentoRapido(t) {
    t = Math.pow(t, 1.35);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  // (con un margen chico: así en la pausa de cada paso ya se ve lo nuevo)
  function pasoDe(v, pasos) { let n = 0; while (n < pasos.length && v >= pasos[n] - 0.01) n++; return n; }
  // En cada paso el scroll se para un momento (PAUSA_PASO), así no pasa todo de golpe.
  // Al volver bien arriba de un paso, su pausa se rearma.
  const PAUSA_PASO = 900; // ms
  function frenoEnPasos(recorrido, pasos) {
    const listos = new Set();
    let timer = null;
    frenos.push(function () {
      const base = recorrido.getBoundingClientRect().top + window.scrollY - ALTO_BARRA * zoom;
      for (let i = 0; i < pasos.length; i++) {
        const y = base + pasos[i] * window.innerHeight;
        if (window.scrollY < y - window.innerHeight * 0.5) listos.delete(i);
        if (listos.has(i)) continue;
        if (window.scrollY >= y - 2 && timer === null) {
          timer = setTimeout(function () { listos.add(i); timer = null; }, PAUSA_PASO);
        }
        return y;
      }
      return Infinity;
    });
  }
  function pantallasDeSistema() {
    const v = (ALTO_BARRA * zoom - siRecorrido.getBoundingClientRect().top) / window.innerHeight;
    const n = pasoDe(v, PASOS_SISTEMA);
    opcionesSistema.forEach(function (o, i) { o.parentElement.classList.toggle('activo', i === n - 1); });
    const ver = String(n);   // 0: pantalla de inicio con el logo; la web recién en 1.1
    pantallasSistema.forEach(function (img) { img.classList.toggle('visible', img.dataset.pantalla === ver); });
  }
  window.addEventListener('scroll', function () { requestAnimationFrame(pantallasDeSistema); }, { passive: true });
  window.addEventListener('resize', pantallasDeSistema);
  pantallasDeSistema();

  // Entrada: la sección llega con la pantalla de la web llenando todo (zoom in) y,
  // con el scroll (ZOOM_OUT_DESDE → +ZOOM_OUT_LARGO pantallas), se aleja hasta
  // mostrar la notebook entera y la ficha negra de la izquierda.
  const siCompo = document.querySelector('.si-compo');
  const siPantalla = document.querySelector('.si-pantalla');
  const siPanel = document.querySelector('.sistema .si-panel');
  const ZOOM_OUT_DESDE = 0.15, ZOOM_OUT_LARGO = 0.95;
  function entradaSistema(v) {
    const t = tramo(v, ZOOM_OUT_DESDE, ZOOM_OUT_LARGO);
    const e = 1 - lentoRapido(t); // 1 = adentro de la pantalla
    // medidas sin zoom, en fracciones de la sección
    siCompo.style.transform = 'none';
    // el zoom encuadra solo la red de conexiones de la captura (sin las barras de la web)
    const sr = seccionSistema.getBoundingClientRect();
    const pr = siPantalla.getBoundingClientRect();
    const cx = (pr.left + pr.width / 2 - sr.left) / sr.width;
    const cy = (pr.top + pr.height / 2 - sr.top) / sr.height;
    const lleno = 1.02 * Math.max(sr.width / pr.width, sr.height / pr.height);
    const escala = 1 + (lleno - 1) * e;
    siCompo.style.transformOrigin = (cx * 100) + '% ' + (cy * 100) + '%';
    siCompo.style.transform = e > 0
      ? 'translate(' + ((0.5 - cx) * e * 100) + '%, ' + ((0.5 - cy) * e * 100) + '%) scale(' + escala + ')'
      : 'none';
    // la ficha negra entra sola cuando la compu terminó de alejarse
    siPanel.classList.toggle('fuera', t < 1);
  }
  seguirSuave(siRecorrido, entradaSistema);

  function tramo(v, desde, largo) { return Math.min(1, Math.max(0, (v - desde) / largo)); }

  // ---------- Pieza 3: espacio des-pliegue ----------
  // La explotada es 3D (three.js, espacio3d.js): la cámara hace el recorrido de la web
  // del zip con el scroll. Acá sólo se calcula el avance y se le pasa. Con la sección
  // fija, en pantallas de scroll:
  //   0 → 1        el render se va (la pantalla blanca lo empuja hacia arriba)
  //   1 → 1,45     aparece el edificio, de abajo hacia arriba, ya de frente
  //   1,45 → 5,95  el recorrido (avance 0,1 → 1; sin el giro del principio): explota, piso 1, pantalla,
  //                una silla, piso 0, señalética y termina en los exhibidores
  //   2,25         con la explotada entra la ficha negra y corre el dibujo a su lugar
  //   6,1          la editorial (más abajo)
  // En la ficha se marca el piso que se está mirando. Todo vuelve atrás al subir.
  const pieza3 = document.querySelector('.pieza3');
  const espacio3d = document.querySelector('.p3-3d');
  const RECORRIDO_P3 = [0.95, 5];            // desde, largo: en 1,45 está en la vista de frente (avance 0,1)
  // en la vista de frente a la pantalla del piso 1 el scroll se para mientras corre su video
  // (espacio3d.js avisa en window.videoPantalla); cuando termina, se puede seguir
  let topeVideo = null;
  frenos.push(function () {
    const vp = window.videoPantalla;
    if (!vp || !vp.corriendo) { topeVideo = null; return Infinity; }
    if (topeVideo === null) {
      const yAncla = p3Recorrido.getBoundingClientRect().top + window.scrollY;
      const v = RECORRIDO_P3[0] + RECORRIDO_P3[1] * (vp.freno != null ? vp.freno : (vp.desde + vp.hasta) / 2);
      topeVideo = Math.max(v * window.innerHeight - ALTO_BARRA * zoom + yAncla, window.scrollY);
    }
    return topeVideo;
  });
  function despliegue(v) {
    const p = window.avanceEspacio = tramo(v, RECORRIDO_P3[0], RECORRIDO_P3[1]);
    if (window.dibujarEspacio) window.dibujarEspacio(p);
    textosEspacio(p);
  }
  // textos del recorrido (como la web del zip): entran desde abajo del dibujo, se
  // quedan y después siguen hacia arriba hasta salir
  const areaP3 = document.querySelector('.p3-area');
  const textosP3 = Array.from(document.querySelectorAll('.p3-txt')).map(function (el) {
    return { el: el, t: el.dataset.t.split(',').map(Number) };
  });
  const suave = function (t) { return t * t * (3 - 2 * t); };
  function textosEspacio(p) {
    const H = areaP3.offsetHeight;
    textosP3.forEach(function (x) {
      const top = x.el.offsetTop, alto = x.el.offsetHeight;
      const ent = suave(tramo(p, x.t[0], x.t[1] - x.t[0])), sal = suave(tramo(p, x.t[2], x.t[3] - x.t[2]));
      const y = (1 - ent) * (H - top + 10) - sal * (top + alto + 10);
      x.el.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
      x.el.style.visibility = (ent <= 0 || sal >= 1) ? 'hidden' : 'visible';
    });
  }
  const opcionesPieza3 = Array.from(document.querySelectorAll('.p3-boton'));
  // piso que se mira en cada parte del recorrido: el piso 1 (botón data-piso 0) y
  // después el piso 0 (data-piso 1), que queda marcado hasta el final (exhibidores)
  const PISOS_P3 = [[0.29, '0'], [0.60, '1']];
  let pisoElegido = null;
  function elegirPiso(piso) {
    if (piso === pisoElegido) return;
    pisoElegido = piso;
    opcionesPieza3.forEach(function (o) { o.parentElement.classList.toggle('activo', o.dataset.piso === piso); });
  }
  function pisosConScroll() {
    const v = (ALTO_BARRA * zoom - p3Recorrido.getBoundingClientRect().top) / window.innerHeight;
    const p = (v - RECORRIDO_P3[0]) / RECORRIDO_P3[1];
    let piso = null;
    PISOS_P3.forEach(function (t) { if (p >= t[0]) piso = t[1]; });
    elegirPiso(piso);
  }
  window.addEventListener('scroll', function () { requestAnimationFrame(pisosConScroll); }, { passive: true });
  seguirSuave(p3Recorrido, despliegue);
  pisosConScroll();

  // Al final del recorrido del espacio la cámara se acerca a la editorial, que queda sola y
  // parada; ahí aparece el video de la editorial y con el scroll se van pasando sus páginas
  // (los cuadros del video, sacados a 10 por segundo, se dibujan según el avance del scroll).
  const hojas3 = document.querySelector('.p3-hojas');
  const lienzoVideo = hojas3.querySelector('canvas');
  const liEditorial3 = document.querySelector('.pieza3 .p3-ed:not(.p3-af)');   // Editorial 2 (la revista)
  const liAfiche3 = document.querySelector('.pieza3 .p3-af');                    // Editorial 3 (el afiche)
  const EDITORIAL_P3 = 6.1;                  // pantallas de scroll: aparece el video
  const VIDEO_P3 = 3;                        // pantallas de scroll que dura el video
  const FUNDIDO = 0.3;                       // pantallas de scroll en que aparece (sobre la tapa)
  // Después de las hojas (en pantallas de scroll):
  //   9,4 → 9,6    queda la contratapa (último cuadro)
  //   9,6 → 9,9    el video se va: abajo está el 3D igual, con la contratapa
  //   9,9 → 11,1   gira a la tapa mientras vuelve a colgarse (la cámara se aleja, vuelve todo)
  //   11,4 → 12,2  zoom al afiche plegado colgado al lado (Editorial 3)
  //   12,2 → 12,5  sobre el afiche aparece su video (el primer cuadro es igual)
  //   12,5 → 15    con el scroll el afiche se despliega; en 15,3 entra el cierre
  const FIN_HOJAS = EDITORIAL_P3 + FUNDIDO + VIDEO_P3 + 0.2;
  const VUELTA_P3 = [FIN_HOJAS + 0.3, 1.2], ZOOM_AF_P3 = [11.4, 0.8], AFICHE_P3 = { desde: 12.2, fundido: 0.3, largo: 2.5 };
  const VUELTA_AF_P3 = [15.15, 1.3];   // el afiche ya abierto se da vuelta (dorso); queda quieto hasta el cierre
  const CUADROS_VIDEO = 250;
  const cuadrosVideo = [];
  let videoPedido = false, enEditorial = false;
  function pedirVideo() {
    if (videoPedido) return;
    videoPedido = true;
    for (let i = 0; i < CUADROS_VIDEO; i++) {
      const im = new Image();
      im.decoding = 'async';
      im.onload = function () { if (Math.abs(i - fActual) < 3) { fDibujado = -1; if (!animVideo) animVideo = requestAnimationFrame(pasoVideo); } };
      im.src = 'img/despliegue/video/v' + String(i).padStart(3, '0') + '.jpg?v=3';   // cuadros estabilizados (sin el temblor de cámara)
      cuadrosVideo.push(im);
    }
  }
  // el cuadro del video sigue al scroll con suavidad (no salta de golpe) y entre dos
  // cuadros se mezclan, para que las páginas pasen quietas y sin temblar
  const listo = function (k) { const im = cuadrosVideo[k]; return im && im.complete && im.naturalWidth; };
  let fObjetivo = 0, fActual = -1, fDibujado = -1, animVideo = 0;
  function pintarVideo(f) {
    let k = Math.floor(f), m = f - k;
    if (k >= CUADROS_VIDEO - 1) { k = CUADROS_VIDEO - 1; m = 0; }
    while (k > 0 && !listo(k)) { k--; m = 0; }
    if (!listo(k)) return;
    const w = lienzoVideo.clientWidth, h = lienzoVideo.clientHeight, pr = Math.min(window.devicePixelRatio || 1, 2);
    if (lienzoVideo.width !== Math.round(w * pr) || lienzoVideo.height !== Math.round(h * pr)) { lienzoVideo.width = Math.round(w * pr); lienzoVideo.height = Math.round(h * pr); }
    const im = cuadrosVideo[k], c = lienzoVideo.getContext('2d');
    // siempre en la misma caja (redondeada), para que no se corra ni un pixel entre cuadros
    const esc = Math.min(lienzoVideo.width / im.naturalWidth, lienzoVideo.height / im.naturalHeight);
    const dw = Math.round(im.naturalWidth * esc), dh = Math.round(im.naturalHeight * esc);
    const x = Math.round((lienzoVideo.width - dw) / 2), y = Math.round((lienzoVideo.height - dh) / 2);
    c.globalAlpha = 1; c.fillStyle = '#fcfcfc'; c.fillRect(0, 0, lienzoVideo.width, lienzoVideo.height);
    c.drawImage(im, x, y, dw, dh);
    if (m > 0.02 && listo(k + 1)) { c.globalAlpha = m; c.drawImage(cuadrosVideo[k + 1], x, y, dw, dh); c.globalAlpha = 1; }
    fDibujado = f;
  }
  function pasoVideo() {
    animVideo = 0;
    if (fActual < 0) fActual = fObjetivo;
    const d = fObjetivo - fActual;
    fActual = Math.abs(d) < 0.02 ? fObjetivo : fActual + d * 0.18;
    if (fActual !== fDibujado) pintarVideo(fActual);
    if (fActual !== fObjetivo) animVideo = requestAnimationFrame(pasoVideo);
  }
  function videoEnEspacio() {
    const v = (ALTO_BARRA * zoom - p3Recorrido.getBoundingClientRect().top) / window.innerHeight;
    if (v > 3.5) pedirVideo();
    const dentro = v >= EDITORIAL_P3 - 0.01;
    if (dentro !== enEditorial) {
      enEditorial = dentro;
      pieza3.classList.toggle('con-editorial', dentro);
    }
    liEditorial3.classList.toggle('activo', dentro && v < ZOOM_AF_P3[0]);
    liAfiche3.classList.toggle('activo', v >= ZOOM_AF_P3[0]);
    // la tapa (3D) y el primer cuadro son iguales: el video aparece con el scroll (FUNDIDO)
    // y recién ahí empieza a pasar, arrancando despacio
    hojas3.style.opacity = Math.max(0, Math.min(1, (v - EDITORIAL_P3) / FUNDIDO)) * (1 - tramo(v, FIN_HOJAS, 0.3));
    // al terminar las hojas vuelve el 3D (con la contratapa, igual que el último cuadro)
    const fin = { tras: v >= FIN_HOJAS - 0.15 ? 1 : 0, vu: tramo(v, VUELTA_P3[0], VUELTA_P3[1]), za: tramo(v, ZOOM_AF_P3[0], ZOOM_AF_P3[1]) };
    if (window.dibujarEspacio) window.dibujarEspacio(window.avanceEspacio == null ? 1 : window.avanceEspacio, fin);
    else window.finalEspacio = fin;
    videoAfiche(v);
    if (!videoPedido) return;
    const t = Math.max(0, Math.min(1, (v - EDITORIAL_P3 - FUNDIDO) / VIDEO_P3));
    const suave = t < 0.12 ? t * t / 0.24 : t - 0.06;   // arranca de a poco, después parejo
    fObjetivo = Math.max(0, Math.min(CUADROS_VIDEO - 1, suave / 0.94 * (CUADROS_VIDEO - 1)));
    if (!enEditorial) fActual = fObjetivo;        // fuera de la vista: sin demora
    if (!animVideo) animVideo = requestAnimationFrame(pasoVideo);
  }
  // Video del afiche (Editorial 3): cuadros sacados de su video, dibujados según el scroll,
  // con suavidad y mezclando dos cuadros seguidos (como el de la revista)
  function videoAfiche(v) {
    const VA = videoAfiche;
    if (!VA.lienzo) {
      VA.capa = document.querySelector('.p3-afiche'); VA.lienzo = VA.capa.querySelector('canvas');
      VA.n = 150; VA.cuadros = []; VA.f = -1; VA.meta = 0; VA.dib = -1; VA.anim = 0;
      VA.listo = function (k) { const im = VA.cuadros[k]; return im && im.complete && im.naturalWidth; };
      // la vuelta del final: g de 0 a 1 (ya desplegado, se da vuelta y muestra el dorso)
      VA.g = 0; VA.gMeta = 0; VA.gDib = -1;
      VA.dorso = new Image(); VA.dorso.decoding = 'async';
      VA.dorso.onload = function () { VA.dib = -1; if (!VA.anim) VA.anim = requestAnimationFrame(VA.paso); };
      VA.pintar = function (f) {
        let k = Math.floor(f), m = f - k;
        if (k >= VA.n - 1) { k = VA.n - 1; m = 0; }
        while (k > 0 && !VA.listo(k)) { k--; m = 0; }
        if (!VA.listo(k)) return;
        const L = VA.lienzo, w = L.clientWidth, h = L.clientHeight, pr = Math.min(window.devicePixelRatio || 1, 2);
        if (L.width !== Math.round(w * pr) || L.height !== Math.round(h * pr)) { L.width = Math.round(w * pr); L.height = Math.round(h * pr); }
        const im = VA.cuadros[k], c = L.getContext('2d');
        const esc = Math.min(L.width / im.naturalWidth, L.height / im.naturalHeight);
        const dw = Math.round(im.naturalWidth * esc), dh = Math.round(im.naturalHeight * esc);
        const x = Math.round((L.width - dw) / 2), y = Math.round((L.height - dh) / 2);
        c.globalAlpha = 1; c.fillStyle = '#fcfcfc'; c.fillRect(0, 0, L.width, L.height);
        const g = k === VA.n - 1 && VA.dorso.complete && VA.dorso.naturalWidth ? VA.g : 0;
        if (g > 0) {
          // el afiche abierto (en el último cuadro: x 49 a 1232, y 40 a 681 de 1280x720) gira
          // sobre su eje vertical, se pone vertical y queda centrado, mostrando el dorso
          const sx0 = 49, sy0 = 40, sw = 1183, sh = 641, kx = dw / im.naturalWidth, ky = dh / im.naturalHeight;
          const fw = sw * kx, fh = sh * ky, cx0 = x + (sx0 + sw / 2) * kx, cy0 = y + (sy0 + sh / 2) * ky;
          const s = g * g * (3 - 2 * g), fin = 0.9 * L.height / fw, zoom = 1 + (fin - 1) * s, giro = Math.cos(Math.PI * s);
          c.save();
          c.translate(cx0 + (L.width / 2 - cx0) * s, cy0 + (L.height / 2 - cy0) * s);
          c.rotate(s * Math.PI / 2);
          c.scale(giro * zoom, zoom);
          c.shadowColor = 'rgba(0,0,0,0.16)'; c.shadowBlur = 18 * pr;
          if (giro >= 0) c.drawImage(im, sx0, sy0, sw, sh, -fw / 2, -fh / 2, fw, fh);
          else { c.scale(-1, 1); c.rotate(-Math.PI / 2); c.drawImage(VA.dorso, -fh / 2, -fw / 2, fh, fw); }
          c.restore();
          VA.dib = f; VA.gDib = VA.g;
          return;
        }
        c.drawImage(im, x, y, dw, dh);
        if (m > 0.02 && VA.listo(k + 1)) { c.globalAlpha = m; c.drawImage(VA.cuadros[k + 1], x, y, dw, dh); c.globalAlpha = 1; }
        VA.dib = f; VA.gDib = g;
      };
      VA.paso = function () {
        VA.anim = 0;
        if (VA.f < 0) VA.f = VA.meta;
        const d = VA.meta - VA.f;
        VA.f = Math.abs(d) < 0.02 ? VA.meta : VA.f + d * 0.18;
        const dg = VA.gMeta - VA.g;
        VA.g = Math.abs(dg) < 0.002 ? VA.gMeta : VA.g + dg * 0.18;
        if (VA.f !== VA.dib || VA.g !== VA.gDib) VA.pintar(VA.f);
        if (VA.f !== VA.meta || VA.g !== VA.gMeta) VA.anim = requestAnimationFrame(VA.paso);
      };
      window.addEventListener('resize', function () { VA.dib = -1; if (!VA.anim) VA.anim = requestAnimationFrame(VA.paso); });
    }
    if (v > FIN_HOJAS && !VA.cuadros.length) {
      for (let i = 0; i < VA.n; i++) {
        const im = new Image(); im.decoding = 'async';
        im.onload = function () { if (Math.abs(i - VA.f) < 3) { VA.dib = -1; if (!VA.anim) VA.anim = requestAnimationFrame(VA.paso); } };
        im.src = 'img/rastreo/afiche/a' + String(i).padStart(3, '0') + '.jpg';
        VA.cuadros.push(im);
      }
      VA.dorso.src = 'img/rastreo/afiche-dorso.jpg';
    }
    VA.capa.style.opacity = tramo(v, AFICHE_P3.desde, AFICHE_P3.fundido);
    if (!VA.cuadros.length) return;
    const t = tramo(v, AFICHE_P3.desde + AFICHE_P3.fundido, AFICHE_P3.largo);
    const suave = t < 0.12 ? t * t / 0.24 : t - 0.06;   // arranca de a poco, después parejo
    VA.meta = Math.max(0, Math.min(VA.n - 1, suave / 0.94 * (VA.n - 1)));
    // ya desplegado, se da vuelta y muestra el dorso
    VA.gMeta = tramo(v, VUELTA_AF_P3[0], VUELTA_AF_P3[1]);
    if (v < AFICHE_P3.desde) { VA.f = VA.meta; VA.g = VA.gMeta; }
    if (!VA.anim) VA.anim = requestAnimationFrame(VA.paso);
  }
  window.addEventListener('scroll', function () { requestAnimationFrame(videoEnEspacio); }, { passive: true });
  window.addEventListener('resize', function () { fDibujado = -1; videoEnEspacio(); });
  videoEnEspacio();

  // Con la pieza 2 fija, en pantallas de scroll:
  //   0 → 1        el blanco sube y empuja el render
  //   1 → 3,4      con el scroll se arma el exhibidor pieza por pieza y al final las
  //                editoriales (centrado en la pantalla; en 1,3 entra la ficha negra
  //                y lo empuja a la derecha, a su lugar)
  //   3,5          se abre Editorial
  //   3,55 → 4,15  zoom a una editorial (el exhibidor se va y queda ella sola)
  //   4,2 → 6,3    se despliega por sus tres pliegues (primero el último)
  //   6,3 → 7,1    se da vuelta y muestra el dorso
  // El dibujo es 3D (three.js, rastreo3d.js): acá sólo se calcula el estado y se le pasa.
  // (todo vuelve atrás al subir)
  // el scroll de la pieza 2 se mide desde que la web terminó de subir
  // Texto de cada render: se escribe letra por letra (como las preguntas del principio),
  // respetando las negritas y el corte de línea, a medida que se baja (al subir se borra).
  function rotuloQueSeEscribe(rotulo) {
    // escribir(f): f = cuánto del texto tiene que estar escrito (0 a 1), según el scroll;
    // las letras van llegando de a una (38 ms) hasta alcanzar lo que pide el scroll
    const tramos = [];   // nodos de texto en orden, con su texto completo
    (function juntar(n) { n.childNodes.forEach(function (h) {
      if (h.nodeType === 3) { if (h.textContent.trim() !== '' || tramos.length) tramos.push({ n: h, t: h.textContent }); }
      else juntar(h); }); })(rotulo);
    const total = tramos.reduce(function (s, o) { return s + o.t.length; }, 0);
    const cursor = document.createElement('span'); cursor.className = 'cursor-rotulo';
    let hay = -1, quiere = 0, timer = null;
    function pintar() {
      let r = hay, ultimo = null;
      tramos.forEach(function (o) { const k = Math.max(0, Math.min(o.t.length, r)); o.n.textContent = o.t.slice(0, k); r -= o.t.length; if (k > 0) ultimo = o; });
      if (hay > 0 && hay < total) { const o = ultimo || tramos[0]; o.n.parentNode.insertBefore(cursor, o.n.nextSibling); }
      else if (cursor.parentNode) cursor.remove();
    }
    function paso() {
      timer = null;
      if (hay === quiere) return;
      hay += hay < quiere ? 1 : -1;
      // al volver para atrás se borra más rápido
      pintar(); timer = setTimeout(paso, hay < quiere ? 38 : 12);
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return { escribir: function () {} };
    hay = 0; pintar();
    return { escribir: function (f) { quiere = Math.round(Math.max(0, Math.min(1, f)) * total); if (timer === null && hay !== quiere) paso(); } };
  }
  // el render de Rastreo (Malba): se escribe su texto y queda un poco quieto; desde ahí
  // cuenta el resto (el dibujo)
  const p2Recorrido = document.querySelector('.p2-ancla-dibujo');
  (function () {
    const render = seccionPieza2.querySelector('.si-render');
    const ancla = document.querySelector('.p2-ancla');
    const rot = rotuloQueSeEscribe(render.querySelector('.si-rotulo'));
    let pend = false;
    // en pantallas de scroll desde que la pieza terminó de entrar:
    //   0 → 0,7      se escribe el texto (y queda un poco quieto); en 1,1 sigue el dibujo
    const ESCRIBE = 0.7;
    function escribir() { pend = false; rot.escribir(vDe(ancla) / ESCRIBE); }
    window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(escribir); } }, { passive: true });
    window.addEventListener('resize', escribir);
    escribir();
  })();
  const botonesPieza2 = Array.from(document.querySelectorAll('.p2-boton'));
  const FICHA_P2 = 1.3;
  const PASOS_P2 = [FICHA_P2, 3.5];   // Exhibidores (con la ficha), Editorial
  frenoEnPasos(p2Recorrido, [3.5]);
  // estado para el dibujo 3D (rastreo3d.js lo lee al cargar y después se le pasa con dibujarRastreo)
  const estadoRastreo = window.estadoRastreo = { b: 0, z: 0, ab: [0, 0, 0], vu: 0 };
  function pintarRastreo() { if (window.dibujarRastreo) window.dibujarRastreo(estadoRastreo); }
  function despliegueEditorial(v, z) {
    estadoRastreo.z = z;
    // como en el zip, al revés que el paso a paso: primero el último pliegue (ab[2]),
    // después el segundo y el primero
    estadoRastreo.ab = [tramo(v, 5.6, 0.7), tramo(v, 4.9, 0.7), tramo(v, 4.2, 0.7)];
    // ya desplegada, se da vuelta sobre su eje largo
    estadoRastreo.vu = tramo(v, 6.3, 0.8);
    pintarRastreo();
  }
  let vEd = 0, zEd = 0, metaEd = 0, edAndando = false, edAntes = null;
  const panelP2 = document.querySelector('.pieza2 .si-panel');
  const areaP2 = document.querySelector('.p2-area');
  function rastreoConScroll(v) {
    const n = pasoDe(v, PASOS_P2);
    botonesPieza2.forEach(function (o, i) { o.parentElement.classList.toggle('activo', i === n - 1); });
    // sin la ficha, el exhibidor queda solo y centrado; cuando entra la ficha lo corre a la derecha
    panelP2.classList.toggle('fuera', v < FICHA_P2);
    areaP2.classList.toggle('centrada', v < FICHA_P2);
    // se arma con el scroll, pieza por pieza
    estadoRastreo.b = tramo(v, 1, 2.4);
    // zoom a una editorial: el exhibidor se va y queda la editorial sola
    zEd = tramo(v, 3.55, 0.6);
    despliegueEditorial(vEd, zEd);
  }
  seguirSuave(p2Recorrido, rastreoConScroll);
  rastreoConScroll(vDe(p2Recorrido));

  // El despliegue va por pasos: un scroll y la animación corre sola hasta la imagen
  // siguiente (nunca queda a mitad de camino). El scroll se frena en cada imagen.
  const PASOS_ED = [4.2, 4.9, 5.6, 6.3, 7.1];   // plegada, tres pliegues abiertos, dada vuelta
  const PASO_ED_MS = 1100;
  frenoEnPasos(p2Recorrido, PASOS_ED.slice(1));
  function metaDe(v) {
    if (v <= PASOS_ED[0]) return v;
    const ultimo = PASOS_ED[PASOS_ED.length - 1];
    if (v >= ultimo) return ultimo;
    let i = 0; while (PASOS_ED[i + 1] < v) i++;          // v entre PASOS_ED[i] y [i+1]
    // bajando completa hasta la imagen siguiente; subiendo, hasta la anterior
    return v >= vEd ? PASOS_ED[i + 1] : PASOS_ED[i];
  }
  function cuadroEd(t) {
    const dt = edAntes === null ? 16 : Math.min(1000, t - edAntes);
    edAntes = t;
    const vel = 0.6 / PASO_ED_MS;                          // pantallas por ms
    if (metaEd <= PASOS_ED[0] && vEd <= PASOS_ED[0]) vEd = metaEd;
    else if (vEd < metaEd) vEd = Math.min(metaEd, vEd + vel * dt);
    else vEd = Math.max(metaEd, vEd - vel * dt);
    despliegueEditorial(vEd, zEd);
    if (vEd !== metaEd) requestAnimationFrame(cuadroEd);
    else { edAndando = false; edAntes = null; }
  }
  function seguirEd() {
    metaEd = metaDe(vDe(p2Recorrido));
    if (!edAndando && vEd !== metaEd) { edAndando = true; requestAnimationFrame(cuadroEd); }
  }
  window.addEventListener('scroll', seguirEd, { passive: true });
  metaEd = vEd = Math.min(vDe(p2Recorrido), PASOS_ED[PASOS_ED.length - 1]);
  if (vEd > PASOS_ED[0]) vEd = metaEd = metaDe(vEd);
  despliegueEditorial(vEd, zEd);

  // Entrada de Rastreo y del Espacio: primero el render solo; con el scroll la
  // pantalla blanca de la animación sube desde abajo y empuja el render hacia
  // arriba hasta que se va. Después se arma el dibujo y entra la ficha negra.
  function entradaConRender(seccion, area, recortar, fichaDesde) {
    const render = seccion.querySelector('.si-render');
    const panel = seccion.querySelector('.si-panel');
    return function (v) {
      const e = tramo(v, 0, 1), alto = seccion.offsetHeight;
      render.style.transform = e > 0 ? 'translateY(' + (-e * alto) + 'px)' : '';
      area.style.translate = e < 1 ? '0 ' + ((1 - e) * alto) + 'px' : '';
      // en el Espacio la ficha entra durante la construcción; en Rastreo, durante
      // el armado (ver rastreoConScroll)
      if (fichaDesde !== null) {
        panel.classList.toggle('fuera', v < fichaDesde);
        // Espacio: mientras no está la ficha, el edificio queda solo y centrado en
        // la pantalla; cuando entra la ficha se corre a la derecha (su lugar)
        area.classList.toggle('centrada', v < fichaDesde);
      }
      recortar(lentoRapido(tramo(v, 1, 0.45)), v);
    };
  }
  seguirSuave(p2Recorrido, entradaConRender(seccionPieza2, areaP2, function () {}, null));
  // el edificio ya está armado (de frente): sube con la pantalla blanca, sin otra transición
  seguirSuave(p3Recorrido, entradaConRender(pieza3, document.querySelector('.p3-area'), function () {}, 2.25));   // la ficha entra cuando el edificio terminó de explotarse

  // ---------- Carrusel ----------
  // Duplica las tarjetas para que el movimiento sea continuo, sin salto.
  const tira = document.querySelector('.tira');
  const VELOCIDAD_CARRUSEL = 60; // px del lienzo por segundo
  const originales = Array.from(tira.children);
  originales.forEach(function (t) {
    const copia = t.cloneNode(true);
    copia.setAttribute('aria-hidden', 'true');
    tira.appendChild(copia);
  });
  tira.style.setProperty('--duracion', (originales.length * 640 / VELOCIDAD_CARRUSEL) + 's');

  // ---------- Preguntas con typewriter ----------
  const VELOCIDAD = 38; // milisegundos por letra
  const sinAnimacion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const preguntas = document.querySelectorAll('.pregunta');

  preguntas.forEach(function (q) {
    q.style.left = q.dataset.x + 'px';
    q.style.top = q.dataset.y + 'px';
    const p = q.querySelector('p');
    q.dataset.texto = p.textContent;
    if (!sinAnimacion) p.textContent = '';
  });

  // Cada pregunta guarda su propio temporizador para poder cortarlo.
  function frenar(q) {
    clearTimeout(q._timer);
    q.classList.remove('escribiendo');
  }

  // al terminar: función opcional que se llama cuando se escribió todo
  function escribir(q, alTerminar) {
    frenar(q);
    const p = q.querySelector('p');
    const texto = q.dataset.texto;
    let i = 0;
    q.dataset.estado = 'escrita';
    q.classList.add('escribiendo');
    (function siguiente() {
      i++;
      p.textContent = texto.slice(0, i);
      if (i < texto.length) {
        q._timer = setTimeout(siguiente, VELOCIDAD);
      } else {
        q._timer = setTimeout(function () {
          q.classList.remove('escribiendo');
          if (alTerminar) alTerminar();
        }, 400);
      }
    })();
  }

  function borrar(q) {
    frenar(q);
    q.querySelector('p').textContent = '';
    q.dataset.estado = 'vacia';
  }

  // Se escribe cuando la pregunta pasa el 85% del alto de la pantalla.
  // Una vez escrita queda escrita aunque subas un poco.
  // Se reinicia todo solo cuando volvés al principio de la pantalla negra.
  const estudio = document.querySelector('.estudio');
  const tabla = document.querySelector('.estudio-tabla');
  const queEs = tabla.querySelector('.tabla-izq');
  queEs.dataset.texto = queEs.querySelector('p').textContent;
  const TRAZO = 900;     // ms que tardan las líneas en dibujarse (igual que en style.css)
  const REVELADO = 1800; // ms que tarda la línea en deslizarse (igual que en style.css)
  let liberado = sinAnimacion; // false = no se puede bajar más allá de la pantalla negra

  if (sinAnimacion) {
    tabla.classList.add('trazar', 'revelar');
  } else {
    queEs.querySelector('p').textContent = '';

    const alEntrar = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting && e.target.dataset.estado !== 'escrita') escribir(e.target);
      });
    }, { rootMargin: '0px 0px -15% 0px' });

    // Fila "¿Qué es un archivo?":
    // 1) se escribe la pregunta  2) se trazan las líneas
    // 3) la línea vertical se desliza a la derecha y revela la definición
    //    (la divisoria original queda dibujada).
    const tablaEntra = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting || tabla.dataset.estado === 'animada') return;
        tabla.dataset.estado = 'animada';
        escribir(queEs, function () {
          tabla.classList.add('trazar');
          tabla._timer = setTimeout(function () {
            tabla.classList.add('revelar');
            // cuando termina de revelarse la definición, se puede seguir bajando
            tabla._timer = setTimeout(function () { liberado = true; }, REVELADO);
          }, TRAZO + 150);
        });
      });
    }, { rootMargin: '0px 0px -25% 0px' });

    function observarTodo() {
      preguntas.forEach(function (q) { alEntrar.observe(q); });
      tablaEntra.observe(tabla);
    }

    function reiniciarTodo() {
      alEntrar.disconnect();
      tablaEntra.disconnect();
      preguntas.forEach(borrar);
      clearTimeout(tabla._timer);
      borrar(queEs);
      tabla.classList.remove('trazar', 'revelar');
      tabla.dataset.estado = 'vacia';
      liberado = false;
      observarTodo(); // las que ya están a la vista se vuelven a escribir
    }

    // ---------- Freno antes de las fotos ----------
    // Hasta que no se revela la definición, el scroll no pasa del final
    // de la pantalla negra: las fichas de fotos quedan fuera de la vista.
    frenos.push(function () {
      return liberado ? Infinity
        : estudio.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
    });

    // "armado" = ya se bajó dentro de la pantalla negra, así que
    // volver a su principio la reinicia (una sola vez por pasada).
    let armado = false;
    let ultimoY = window.scrollY;
    window.addEventListener('scroll', function () {
      const y = window.scrollY;
      const arriba = estudio.getBoundingClientRect().top; // px de pantalla
      if (arriba < -window.innerHeight * 0.3) armado = true;
      if (armado && y < ultimoY && arriba >= 0) {
        armado = false;
        reiniciarTodo();
      }
      ultimoY = y;
    }, { passive: true });

    preguntas.forEach(function (q) { q.dataset.estado = 'vacia'; });
    observarTodo();
  }
})();
