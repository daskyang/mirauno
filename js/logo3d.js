/*! MiraUno · Logo 3D animado (componente reutilizable, sin dependencias)
 *  Uso:  var logo = MiraUnoLogo.mount(elemento, { intro: true, interactive: true });
 *        logo.replay();  logo.destroy();
 *  El elemento define el tamaño (ancho); todo lo demás escala con él.
 *  Línea de tiempo y constantes: ver TIMELINE y REST más abajo.
 *  Geometría original (viewBox 0 0 380 350): barra izquierda, símbolo de reproducción y número 1.
 */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var PIECES = [
    { pts: '7,9 79,48 79,300 7,340', white: false },
    { pts: '119,80 275,175 119,270', white: false },
    { pts: '373,9 373,340 301,340 301,144 230,100', white: true }
  ];
  // Línea de tiempo de la entrada (segundos). Una sola acción continua de ~2 s.
  var TIMELINE = { glow: 0.3, pieceStart: 0, pieceStagger: 0.09, pieceDur: 0.7, extrudeStart: 0.3, extrudeDur: 0.6, spinStart: 0.9, shineStart: 1.05, shineDur: 1.0, restRamp: [1.0, 2.4], end: 2.0 };
  // Movimiento en reposo: suma de senos con periodos distintos → nunca se reinicia ni se nota el ciclo.
  var REST = { ryA: 5.2, ryB: 1.8, rxA: 2.8, rxB: 1.1, bob: 2.6, main: 9, depthVar: 0.16, cursorMax: 5, shineEvery: [12, 18] };
  var INTRO_ANGLE = { y: -28, x: 9 };

  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var eo = function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var mix = function (a, b, t) { var c = function (h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }, x = c(a), y = c(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(',') + ')'; };
  // Respuesta de un resorte ligeramente subamortiguado (pequeña inercia, sin rebote exagerado): 1 en t=0 → 0.
  var spring = function (t) { if (t <= 0) return 1; var z = 0.8, w = 6, wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * t); return e * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); };

  var defsDone = false;
  function ensureDefs() {
    if (defsDone || !root.document) return; defsDone = true;
    var d = document.createElementNS(NS, 'svg'); d.setAttribute('width', 0); d.setAttribute('height', 0); d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0';
    d.innerHTML = '<defs>' +
      '<linearGradient id="mu-gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a89ff"/><stop offset=".5" stop-color="#5468ff"/><stop offset="1" stop-color="#4254e0"/></linearGradient>' +
      '<linearGradient id="mu-gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f1f4ff"/><stop offset="1" stop-color="#d9e0f7"/></linearGradient>' +
      '<linearGradient id="mu-sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="mu-clip">' + PIECES.map(function (p) { return '<polygon points="' + p.pts + '"/>'; }).join('') + '</clipPath></defs>';
    document.body.appendChild(d);
  }
  function layerSvg(i, n) { // capa de extrusión i de n: más lejos = más oscura; el 1 usa un perlado azulado para no perder contraste
    var t = i / n;
    var blue = mix('#3d4fd0', '#1b2569', t), white = mix('#c4cdf0', '#6a77b4', t);
    return '<svg class="ly ext" style="transform:translateZ(calc(var(--d,2px) * -' + i + '))" viewBox="0 0 380 350" aria-hidden="true" focusable="false">' +
      PIECES.map(function (p, k) { return '<polygon class="pc pc' + k + '" fill="' + (p.white ? white : blue) + '" points="' + p.pts + '"/>'; }).join('') + '</svg>';
  }
  function frontSvg() {
    return '<svg class="ly front" viewBox="0 0 380 350" role="img" aria-label="MiraUno" focusable="false">' +
      PIECES.map(function (p, k) { return '<polygon class="pc pc' + k + '" fill="url(#' + (p.white ? 'mu-gw' : 'mu-gb') + ')" stroke="' + (p.white ? '#b7c3ee' : '#8f9bff') + '" stroke-opacity=".55" stroke-width="1.2" stroke-linejoin="round" points="' + p.pts + '"/>'; }).join('') +
      '<g clip-path="url(#mu-clip)"><rect class="shine" x="-90" y="-60" width="90" height="470" fill="url(#mu-sh)" transform="translate(-200 0) skewX(-18)" opacity="0"/></g></svg>';
  }

  var played = false; // la entrada completa solo se reproduce una vez por carga de página

  function mount(el, opts) {
    opts = opts || {};
    ensureDefs();
    var calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var fine = root.matchMedia && root.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var N = fine ? 12 : 8, ext = '';
    for (var i = N; i >= 1; i--) ext += layerSvg(i, N);
    el.classList.add('m3d'); el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span class="m3d-shadow"></span><div class="m3d-sway"><div class="m3d-in">' + ext + frontSvg() + '</div></div>';
    var sway = el.querySelector('.m3d-sway'), inn = el.querySelector('.m3d-in'), front = el.querySelector('.front'), shine = el.querySelector('.shine'), shadow = el.querySelector('.m3d-shadow');
    var doIntro = opts.intro !== false && !played && !calm;
    if (doIntro) played = true;
    var state = { raf: 0, visible: true, on: true, t0: performance.now(), introAt: doIntro ? performance.now() : -1e9, nextShine: 0, shineAt: -1e9, tx: 0, ty: 0, cx: 0, cy: 0, lastLit: 1, lastD: -1, dead: false, last: performance.now() };
    var hero = el.closest && el.closest('.hero'); if (doIntro && hero) hero.classList.add('logo-enter');
    state.nextShine = performance.now() / 1000 + (doIntro ? TIMELINE.shineStart : 6 + Math.random() * 6);

    function dPx() { return (el.clientWidth || 100) * 0.0105 * 12 / N; }
    function setStatic() {
      inn.style.setProperty('--d', dPx() + 'px'); inn.style.setProperty('--p0', 1); inn.style.setProperty('--p1', 1); inn.style.setProperty('--p2', 1);
      sway.style.transform = 'rotateX(3deg) rotateY(-8deg)';
    }
    if (calm) { setStatic(); return { replay: function () {}, destroy: function () {} }; }

    function frame(now) {
      if (state.dead || !el.isConnected) { cleanup(); return; }
      if (state.freeze == null && (!state.on || !state.visible)) { state.raf = 0; return; }
      var dt = Math.min(0.05, (now - state.last) / 1000); state.last = now; if (state.freeze == null) state.raf = requestAnimationFrame(frame);
      var T = (now - state.t0) / 1000, t = (now - state.introAt) / 1000, intro = t < 2.6;
      var ry = 0, rx = 0, bob = 0, amp = 1, d = dPx(), p = [1, 1, 1], glow = 1, ex = 1;
      // reposo orgánico (siempre calculado: la entrada se funde sobre él, sin saltos)
      var tau = 2 * Math.PI / REST.main;
      var rry = REST.ryA * Math.sin(tau * T) + REST.ryB * Math.sin(tau * T * 1.7 + 1), rrx = REST.rxA * Math.sin(tau * T * 1.17 + .6) + REST.rxB * Math.sin(tau * T * 2.2);
      var rbob = REST.bob * Math.sin(tau * T * 1.3 + 1.2), rd = 1 + REST.depthVar * Math.sin(tau * T * 0.8 + 2);
      if (intro) {
        var L = TIMELINE;
        glow = smooth(t / L.glow);
        for (var k = 0; k < 3; k++) p[k] = eo((t - L.pieceStart - k * L.pieceStagger) / L.pieceDur);
        ex = eo((t - L.extrudeStart) / L.extrudeDur);
        var s = spring(t - L.spinStart);
        amp = smooth((t - L.restRamp[0]) / (L.restRamp[1] - L.restRamp[0]));
        ry = INTRO_ANGLE.y * s; rx = INTRO_ANGLE.x * s;
        bob = (1 - eo(t / 1.1)) * 7; // emerge un poco más abajo y se eleva
      }
      var rry2 = ry + rry * amp, rrx2 = rx + rrx * amp, rbob2 = bob + rbob * amp;
      // cursor (solo escritorio): inclinación adicional ≤ 5° con inercia
      if (fine && opts.interactive !== false) { var k2 = 1 - Math.exp(-dt * 5); state.cx += (state.tx - state.cx) * k2; state.cy += (state.ty - state.cy) * k2; rry2 += state.cx * REST.cursorMax; rrx2 += -state.cy * REST.cursorMax; }
      sway.style.transform = 'translate3d(0,' + rbob2.toFixed(2) + 'px,0) rotateX(' + rrx2.toFixed(2) + 'deg) rotateY(' + rry2.toFixed(2) + 'deg)';
      var dd = d * ex * (intro ? 1 : 1) * (1 + (rd - 1) * amp); if (Math.abs(dd - state.lastD) > 0.01) { state.lastD = dd; inn.style.setProperty('--d', dd.toFixed(3) + 'px'); }
      if (intro || state.pLast !== 1) { inn.style.setProperty('--p0', p[0].toFixed(3)); inn.style.setProperty('--p1', p[1].toFixed(3)); inn.style.setProperty('--p2', p[2].toFixed(3)); state.pLast = intro ? 0 : 1; }
      el.style.setProperty('--glow', glow.toFixed(3));
      el.style.setProperty('--lift', (-(rbob2) / 8).toFixed(3));
      // luz direccional suave desde arriba: más brillo al inclinarse hacia atrás/derecha
      var lit = 1 + 0.045 * (rry2 / 12) + 0.04 * (rrx2 / 8); if (Math.abs(lit - state.lastLit) > 0.004) { state.lastLit = lit; front.style.filter = 'brightness(' + lit.toFixed(3) + ')'; }
      // reflejo especular: entrada y luego cada 12–18 s
      var now1 = now / 1000;
      if (now1 >= state.nextShine) { state.shineAt = now; state.nextShine = now1 + REST.shineEvery[0] + Math.random() * (REST.shineEvery[1] - REST.shineEvery[0]); }
      var sp = (now - state.shineAt) / 1000 / TIMELINE.shineDur;
      if (sp >= 0 && sp <= 1) { var e = smooth(sp); shine.setAttribute('transform', 'translate(' + (-100 + 520 * e).toFixed(1) + ' 0) skewX(-18)'); shine.setAttribute('opacity', (Math.sin(Math.PI * sp) * 0.9).toFixed(3)); state.sOn = true; }
      else if (state.sOn) { shine.setAttribute('opacity', 0); state.sOn = false; }
    }
    function start() { if (!state.raf && state.on && state.visible && !state.dead) { state.last = performance.now(); state.raf = requestAnimationFrame(frame); } }
    function stopRaf() { if (state.raf) cancelAnimationFrame(state.raf); state.raf = 0; }
    // Pausa fuera de pantalla y con la pestaña oculta
    var io = null; if ('IntersectionObserver' in root) { io = new IntersectionObserver(function (en) { state.visible = en[0].isIntersecting; if (state.visible) start(); else stopRaf(); }); io.observe(el); }
    var onVis = function () { state.on = !document.hidden; if (state.on) start(); else stopRaf(); };
    document.addEventListener('visibilitychange', onVis);
    // Cursor
    var onMove = function (e) { if (!el.isConnected) { cleanup(); return; } var r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; state.tx = clamp((e.clientX - cx) / 420, -1, 1); state.ty = clamp((e.clientY - cy) / 420, -1, 1); };
    var onOut = function (e) { if (!e.relatedTarget) { state.tx = 0; state.ty = 0; } };
    if (fine && opts.interactive !== false) { document.addEventListener('pointermove', onMove, { passive: true }); document.documentElement.addEventListener('mouseleave', function () { state.tx = 0; state.ty = 0; }); document.addEventListener('mouseout', onOut); }
    function cleanup() { state.dead = true; stopRaf(); if (io) io.disconnect(); document.removeEventListener('visibilitychange', onVis); document.removeEventListener('pointermove', onMove); document.removeEventListener('mouseout', onOut); }
    start();
    return {
      replay: function () { state.introAt = performance.now(); state.shineAt = -1e9; state.nextShine = performance.now() / 1000 + TIMELINE.shineStart; played = true; if (hero) { hero.classList.remove('logo-enter'); void hero.offsetWidth; hero.classList.add('logo-enter'); } start(); },
      // Para pruebas y capturas: congela la línea de tiempo en el segundo t (null = reanuda)
      seek: function (t) { stopRaf(); if (t == null) { state.freeze = null; start(); return; } state.freeze = t; var n = performance.now(); state.introAt = n - t * 1000; state.t0 = n - t * 1000; state.shineAt = n - (t - TIMELINE.shineStart) * 1000; frame(n); },
      destroy: cleanup
    };
  }
  root.MiraUnoLogo = { mount: mount, TIMELINE: TIMELINE, REST: REST };
})(window);
