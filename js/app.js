(function () {
  'use strict';
  var P = window.PRODUCTS, C = window.COMBOS, L = window.LOGOS, DTO = window.DTO;
  var app = document.getElementById('app');
  var sheet = document.getElementById('sheet');
  var byId = {}; P.forEach(function (x) { byId[x.id] = x; });

  // Un combo se trata como un producto más (misma ficha y mismo pago).
  C.forEach(function (c) {
    var its = c.items.map(function (i) { return byId[i]; });
    var sum = its.reduce(function (a, x) { return a + x.p; }, 0);
    c.combo = true; c.cat = 'Combos'; c.sum = sum; c.p = sum - DTO * (its.length - 1); c.save = sum - c.p; c.its = its;
    c.c = its[0].c; c.bg = [its[0].bg[0], '#0b0c0f']; c.sku = c.id + '-30d';
    c.inc = its.map(function (x) { return x.n + ' · 1 perfil'; });
    byId[c.id] = c;
  });

  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };
  var bs = function (n) { return 'Bs ' + n; };
  var logo = function (x, cls) { return '<span class="lg ' + (cls || '') + '"><img src="logos/' + x.logo + '.svg" alt="" width="128" height="128" decoding="async"></span>'; };
  var art = function (x, big) {
    var inner = x.combo
      ? '<span class="stack">' + x.its.map(function (i) { return '<span class="lgbox" style="background:' + i.bg[0] + '">' + logo(i) + '</span>'; }).join('') + '</span>'
      : logo(x, big ? 'xl' : 'lgc');
    var bgc = x.combo
      ? 'radial-gradient(90% 80% at 15% 0%,' + x.its[0].c + 'cc,transparent 60%),radial-gradient(90% 80% at 95% 100%,' + x.its[x.its.length - 1].c + 'cc,transparent 60%),linear-gradient(160deg,' + x.its[0].bg[0] + ',' + x.its[x.its.length - 1].bg[0] + ')'
      : 'radial-gradient(110% 90% at 85% -5%,' + x.c + 'cc,transparent 60%),radial-gradient(80% 70% at 5% 105%,' + x.c + '55,transparent 65%),linear-gradient(160deg,' + x.bg[0] + ',' + x.bg[1] + ')';
    return '<div class="art" style="--c:' + x.c + ';background:' + bgc + '">' + inner + '</div>';
  };
  var card = function (x) {
    return '<div class="pcw' + (qtyOf(x.id) ? ' sel' : '') + '" style="--c:' + x.c + '"><a class="pc" href="#/p/' + x.id + '" style="--c:' + x.c + '">' + art(x) +
      '<div class="pb"><h3>' + esc(x.n) + '</h3><p class="sub">' + esc(x.tag) + '</p>' +
      (x.combo ? '<p class="save">Ahorras Bs ' + x.save + '</p>' : '<p class="cat">' + x.cat + '</p>') +
      '<p class="from">Desde</p><p class="price">' + bs(x.p) + ' <small>/ 30 días</small></p></div></a>' +
      qsHtml(x.id) + '</div>';
  };

  var TRASH = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg>';
  function qtyOf(id) { for (var i = 0; i < cart.length; i++) if (cart[i].id === id) return cart[i].q; return 0; }
  function qsHtml(id) {
    var n = qtyOf(id), x = byId[id];
    if (!n) return '<div class="qs" data-id="' + id + '"><button class="qa" type="button" data-a="add" aria-label="Añadir ' + esc(x.n) + ' al carrito"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg></button></div>';
    return '<div class="qs on" data-id="' + id + '" role="group" aria-label="' + esc(x.n) + ' en el carrito"><button class="qa" type="button" data-a="sub" aria-label="' + (n === 1 ? 'Quitar ' : 'Quitar uno de ') + esc(x.n) + '">' + (n === 1 ? TRASH : '−') + '</button><output aria-live="polite">' + n + '</output><button class="qa" type="button" data-a="add" aria-label="Añadir otro ' + esc(x.n) + '"' + (n >= MAXQ ? ' disabled' : '') + '>+</button></div>';
  }
  function paintCards() { document.querySelectorAll('.qs').forEach(function (el) { var t = document.createElement('div'); t.innerHTML = qsHtml(el.dataset.id); var w = el.closest('.pcw'); if (w) w.classList.toggle('sel', !!qtyOf(el.dataset.id)); el.replaceWith(t.firstChild); }); }
  /* Carrito */
  var MAXQ = 5, cart = [];
  try { cart = JSON.parse(localStorage.getItem('muCart') || '[]').filter(function (l) { return byId[l.id] && l.q > 0; }); } catch (e) { cart = []; }
  function cartCount() { return cart.reduce(function (a, l) { return a + l.q; }, 0); }
  function cartTotal() { return cart.reduce(function (a, l) { return a + byId[l.id].p * l.q; }, 0); }
  function paintCount() {
    var b = document.getElementById('cartCnt'), btn = document.getElementById('cartBtn'), n = cartCount();
    if (b) { b.textContent = n; b.hidden = !n; }
    if (btn) {
      var prev = +btn.dataset.n || 0; btn.dataset.n = n; btn.classList.toggle('has', n > 0);
      if (n > prev) { btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); }
    }
    if (btn) btn.setAttribute('aria-label', n ? 'Carrito, ' + n + (n === 1 ? ' producto' : ' productos') : 'Carrito vacío');
  }
  function saveCart() { try { localStorage.setItem('muCart', JSON.stringify(cart)); } catch (e) {} paintCount(); paintCards(); }
  var toastT;
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.innerHTML = '<span>' + msg + '</span><button type="button" id="toastGo">Ver carrito</button>';
    t.classList.add('on'); document.getElementById('toastGo').onclick = function () { t.classList.remove('on'); openCart(); };
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 4000);
  }
  function addToCart(id, q, quiet) {
    var x = byId[id], l = null; if (!x) return;
    cart.forEach(function (c) { if (c.id === id) l = c; });
    if (l) l.q = Math.min(MAXQ, l.q + q); else cart.push({ id: id, q: Math.min(MAXQ, q) });
    saveCart(); if (!quiet) toast(esc(x.n) + ' añadido al carrito');
  }
  function openCart() {
    var first = true;
    function draw() {
      if (!cart.length) {
        sheet.innerHTML = '<div class="shin"><button class="x" type="button" aria-label="Cerrar" id="sx">×</button><p class="eyebrow">Tu carrito</p><h3 id="shTitle">Tu carrito está vacío</h3><p class="muted">Añade servicios o combos y págalos juntos.</p><button class="btn primary xl" type="button" id="cgo">Ver el catálogo</button></div>';
        document.getElementById('cgo').onclick = function () { sheet.close(); location.hash = '#/'; };
      } else {
        sheet.innerHTML = '<div class="shin"><button class="x" type="button" aria-label="Cerrar" id="sx">×</button><p class="eyebrow">Tu carrito</p><div class="chead"><h3 id="shTitle">' + cartCount() + (cartCount() === 1 ? ' producto' : ' productos') + '</h3><button class="linkb" type="button" id="cclear">Vaciar carrito</button></div>' +
          '<ul class="cl">' + cart.map(function (l, i) {
            var x = byId[l.id];
            return '<li><span class="cli">' + (x.combo ? logo(x.its[0], 'lgc') : logo(x, 'lgc')) + '</span><div class="clt"><b>' + esc(x.n) + '</b><span>' + bs(x.p) + ' c/u · 30 días</span></div>' +
              '<div class="qty" role="group" aria-label="Cantidad de ' + esc(x.n) + '"><button type="button" data-i="' + i + '" data-d="-1" aria-label="' + (l.q === 1 ? 'Quitar ' + esc(x.n) : 'Quitar uno') + '">' + (l.q === 1 ? TRASH : '−') + '</button><output>' + l.q + '</output><button type="button" data-i="' + i + '" data-d="1" aria-label="Añadir uno"' + (l.q >= MAXQ ? ' disabled' : '') + '>+</button></div>' +
              '<b class="clp">' + bs(x.p * l.q) + '</b><button type="button" class="rm" data-rm="' + i + '" aria-label="Eliminar ' + esc(x.n) + ' del carrito"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg></button></li>';
          }).join('') + '</ul>' +
          '<div class="buyc cpayc" style="--c:#5468ff"><div class="ctot"><span>Total</span><b>' + bs(cartTotal()) + '</b></div>' +
          '<button class="btn primary xl" type="button" id="cpay">Pagar ' + bs(cartTotal()) + '</button><p class="note cnote">Pagas con QR desde tu banco · Acceso por WhatsApp, sin registro</p></div><button class="btn ghost xl" type="button" id="cmore">Seguir comprando</button>';
        sheet.querySelectorAll('[data-d]').forEach(function (b) {
          b.onclick = function () { var i = +b.dataset.i; cart[i].q = Math.min(MAXQ, cart[i].q + (+b.dataset.d)); if (cart[i].q <= 0) cart.splice(i, 1); saveCart(); draw(); };
        });
        sheet.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { cart.splice(+b.dataset.rm, 1); saveCart(); draw(); var f = sheet.querySelector('[data-rm]') || document.getElementById('cgo') || document.getElementById('sx'); if (f) f.focus(); }; });
        var cl = document.getElementById('cclear');
        cl.onclick = function () {
          if (!cl.dataset.ask) { cl.dataset.ask = 1; cl.textContent = '¿Seguro? Toca otra vez'; cl.setAttribute('aria-label', 'Toca otra vez para vaciar el carrito'); cl.classList.add('ask'); setTimeout(function () { if (cl.isConnected) { delete cl.dataset.ask; cl.textContent = 'Vaciar carrito'; cl.removeAttribute('aria-label'); cl.classList.remove('ask'); } }, 3000); return; }
          cart = []; saveCart(); draw(); var f = document.getElementById('cgo'); if (f) f.focus();
        };
        document.getElementById('cmore').onclick = function () { sheet.close(); };
        document.getElementById('cpay').onclick = function () {
          openSheet({ n: 'Tu pedido', p: cartTotal(), c: '#5468ff', fromCart: true, lines: cart.map(function (l) { return { n: byId[l.id].n, q: l.q, p: byId[l.id].p }; }) });
        };
      }
      document.getElementById('sx').onclick = function () { sheet.close(); };
      if (!first) { var sh = sheet.querySelector('.shin'); if (sh) sh.classList.add('still'); }
      first = false;
    }
    draw(); if (!sheet.open) sheet.showModal();
  }

  /* Marca 3D: capas apiladas en profundidad que siguen al puntero o al dedo */
  function mark3d() {
    var l = '';
    for (var i = 11; i >= 1; i--) l += '<svg class="ly ext" style="transform:translateZ(calc(var(--d,4px) * -' + i + '))" viewBox="0 0 380 350" aria-hidden="true"><use href="#mk"/></svg>';
    return '<div class="m3d" id="m3d" aria-hidden="true"><div class="m3d-sway"><div class="m3d-in" id="m3in">' + l + '<svg class="ly front" viewBox="0 0 380 350"><use href="#mk"/></svg></div></div><span class="m3d-shadow"></span></div>';
  }
  /* ---------- Inicio ---------- */
  var cats = ['Todo', 'Streaming', 'Música', 'Diseño', 'Combos'];
  function home(state) {
    var cat = state.cat || 'Todo', q = (state.q || '').toLowerCase().trim(), sort = state.sort || 'rel';
    var all = cat === 'Todo' && !q;
    var upd = !!state.partial && !!app.querySelector('.hero') && !!document.getElementById('catalogo'); state.partial = false;
    var list = (all ? P : P.concat(C)).filter(function (x) { return (cat === 'Todo' || x.cat === cat) && (!q || (x.n + ' ' + x.tag).toLowerCase().indexOf(q) > -1); });
    if (sort === 'asc') list.sort(function (a, b) { return a.p - b.p; });
    if (sort === 'desc') list.sort(function (a, b) { return b.p - a.p; });
    document.body.dataset.page = 'home';
    var hero = byId.netflix;
    var railHtml = all ? '<section class="wrap sec tight"><h2>Combos <small>Ahorra comprando juntos</small></h2><div class="rail">' + C.map(card).join('') + '</div></section>' : '';
    var catHtml =
      '<section class="wrap sec" id="catalogo"><div class="bar"><div class="chips" role="tablist" aria-label="Categorías">' +
      cats.map(function (c) { return '<button type="button" role="tab" tabindex="' + (c === cat ? 0 : -1) + '" aria-selected="' + (c === cat) + '" data-cat="' + c + '">' + c + '</button>'; }).join('') +
      '</div><label class="sort"><span class="sr">Ordenar</span><select id="sort" aria-label="Ordenar por">' +
      [['rel', 'Más populares'], ['asc', 'Precio: menor a mayor'], ['desc', 'Precio: mayor a menor']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sort ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
      '</select></label></div>' +
      '<p class="count" role="status" aria-live="polite">' + list.length + ' resultado' + (list.length === 1 ? '' : 's') + '</p>' +
      (list.length ? '<div class="grid">' + list.map(card).join('') + '</div>' : '<p class="empty">No encontramos "' + esc(state.q) + '". Prueba con otro nombre.</p>') +
      '</section>';
    if (upd) {
      // Solo se cambia el catálogo: el resto de la página y el scroll se quedan donde están.
      var oldBar = document.querySelector('#catalogo .chips'), oldTop = oldBar.getBoundingClientRect().top, oldLeft = oldBar.scrollLeft;
      var oldRail = app.querySelector('.sec.tight'); if (oldRail) oldRail.remove();
      var cur = document.getElementById('catalogo');
      cur.insertAdjacentHTML('beforebegin', railHtml + catHtml); cur.remove();
      var nb = document.querySelector('#catalogo .chips');
      nb.scrollLeft = oldLeft;
      var d = nb.getBoundingClientRect().top - oldTop; if (d) window.scrollTo({ top: window.scrollY + d, behavior: 'instant' });
      var sl = nb.querySelector('[aria-selected=true]');
      if (sl) { var l = sl.offsetLeft - 16, r = sl.offsetLeft + sl.offsetWidth + 16; if (l < nb.scrollLeft) nb.scrollTo({ left: l, behavior: 'smooth' }); else if (r > nb.scrollLeft + nb.clientWidth) nb.scrollTo({ left: r - nb.clientWidth, behavior: 'smooth' }); }
    } else app.innerHTML =
      '<section class="hero" style="--c:' + hero.c + '"><div class="wrap">' +
      '<div class="hgrid"><div class="htext"><p class="eyebrow">Elige. Paga. Disfruta.</p>' +
      '<h1>Tu streaming,<br><em>en un minuto.</em></h1>' +
      '<p class="lead">Elige, paga con QR y recibe el acceso por WhatsApp. Sin registro.</p>' +
      '<ul class="trust"><li><b>Sin</b> registro</li><li><b>QR</b> pago en Bs</li><li><b>Acceso</b> por WhatsApp</li></ul></div>' +
      mark3d() + '</div></div></section>' +
      railHtml + catHtml + how() + faq() + contacto();
    app.querySelectorAll('[data-cat]').forEach(function (b) { b.onclick = function () { state.cat = b.dataset.cat; state.focusTab = true; state.partial = true; home(state); }; });
    var tl = app.querySelector('[role=tablist]');
    if (tl) {
      tl.onkeydown = function (e) {
        var t = [].slice.call(tl.querySelectorAll('[role=tab]')), i = t.indexOf(document.activeElement), n = -1;
        if (e.key === 'ArrowRight') n = (i + 1) % t.length; else if (e.key === 'ArrowLeft') n = (i - 1 + t.length) % t.length; else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = t.length - 1;
        if (n > -1) { e.preventDefault(); t[n].click(); }
      };
      if (state.focusTab) { state.focusTab = false; var sel = tl.querySelector('[aria-selected=true]'); if (sel) sel.focus({ preventScroll: true }); }
    }
    var s = document.getElementById('sort'); if (s && state.focusSort) { state.focusSort = false; s.focus({ preventScroll: true }); } if (s) s.onchange = function () { state.sort = s.value; state.partial = true; state.focusSort = true; home(state); };
  }
  function how() {
    return '<section class="wrap sec" id="how"><h2>Cómo comprar</h2><ol class="steps">' +
      '<li><i>1</i><b>Elige</b><span>Toca el servicio o combo que quieres.</span></li>' +
      '<li><i>2</i><b>Paga con QR</b><span>Escaneas desde tu banco. La orden dura 15 minutos.</span></li>' +
      '<li><i>3</i><b>Recibe por WhatsApp</b><span>Te llega el acceso con los pasos para empezar a mirar.</span></li></ol></section>';
  }
  function contacto() {
    var wa = (window.MU && window.MU.whatsapp) || '';
    var temas = [['Tengo una duda', 'Hola, tengo una duda antes de comprar.'], ['Quiero un combo a mi medida', 'Hola, quiero consultar por un combo a mi medida.'], ['Pregunta sobre pagos', 'Hola, tengo una pregunta sobre cómo pagar.']];
    var ico = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.700 6.700 0 0 1-3.300-2.900c-.2-.4.2-.4.7-1.300a.5.5 0 0 0 0-.5c-.1-.1-.6-1.400-.8-1.900s-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.200 5.200 5.200 0 0 0 1.100 2.800 11.900 11.900 0 0 0 4.600 4.100c1.700.7 2.400.8 3.200.7a2.700 2.700 0 0 0 1.800-1.300 2.200 2.200 0 0 0 .2-1.300c-.1-.1-.3-.2-.5-.3z"/></svg>';
    return '<section class="wrap sec" id="contacto"><div class="ctc"><div><h2>¿Tienes dudas? Escríbenos</h2>' +
      '<p class="muted">No necesitas comprar nada para preguntar. Te respondemos por WhatsApp.</p></div>' +
      '<div class="ctc-act">' +
      (wa ? temas.map(function (t, i) { return '<a class="btn ' + (i ? 'ghost' : 'primary') + ' xl" href="https://wa.me/' + wa + '?text=' + encodeURIComponent(t[1]) + '" target="_blank" rel="noopener">' + (i ? '' : ico) + t[0] + '</a>'; }).join('')
        : '<span class="btn ghost xl is-off" role="note">' + ico + 'WhatsApp en activación</span><p class="muted small">Muy pronto podrás escribirnos desde aquí. Mientras tanto, revisa las preguntas de arriba.</p>') +
      '</div></div></section>';
  }
  function faq() {
    var q = [
      ['¿Qué recibo exactamente?', 'Acceso a un perfil del servicio por 30 días, con los datos por WhatsApp. No es una cuenta a tu nombre: no puedes cambiar el correo ni la contraseña.'],
      ['¿Necesito registrarme?', 'No. Solo dejas tu número de WhatsApp para enviarte el acceso.'],
      ['¿Cómo pago?', 'Con QR desde la app de tu banco. Por ahora no hay otros medios, y en el piloto los pagos son de prueba.'],
      ['¿Y si deja de funcionar?', 'Escríbenos por WhatsApp y lo resolvemos: reponemos el acceso o, si no podemos, te devolvemos tu dinero.'],
      ['¿Las plataformas lo permiten?', 'Cada plataforma tiene sus condiciones y pueden cambiar. La garantía cubre el acceso que te entregamos, no cambios de la plataforma.']
    ];
    return '<section class="wrap sec" id="faq"><h2>Preguntas</h2><div class="faq">' + q.map(function (x) { return '<details><summary>' + x[0] + '</summary><p>' + x[1] + '</p></details>'; }).join('') + '</div></section>';
  }

  /* ---------- Producto ---------- */
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Destello: pequeñas estrellas que salen de un punto. host = elemento con position y overflow oculto.
  function burst(host, x, y, color, n) {
    if (calm.matches || !host.animate) return;
    var cols = [color || '#8a9bff', '#ffffff', '#ffd27a', '#8a9bff'];
    for (var i = 0; i < (n || 16); i++) {
      var e = document.createElement('i'); e.className = 'fxs';
      var a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 90, sz = 8 + Math.random() * 10;
      e.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + sz + 'px;height:' + sz + 'px;background:' + cols[i % cols.length];
      host.appendChild(e);
      var an = e.animate([
        { transform: 'translate(-50%,-50%) scale(.2) rotate(0deg)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + Math.cos(a) * d + 'px),calc(-50% + ' + (Math.sin(a) * d - 20) + 'px)) scale(1) rotate(' + (Math.random() * 180 - 90) + 'deg)', opacity: 1, offset: .55 },
        { transform: 'translate(calc(-50% + ' + Math.cos(a) * d * 1.15 + 'px),calc(-50% + ' + (Math.sin(a) * d + 18) + 'px)) scale(0) rotate(200deg)', opacity: 0 }
      ], { duration: 650 + Math.random() * 350, easing: 'cubic-bezier(.23,1,.32,1)' });
      an.onfinish = (function (el) { return function () { el.remove(); }; })(e);
    }
  }
  function fxLayer() { var l = document.createElement('div'); l.className = 'fxl'; document.body.appendChild(l); setTimeout(function () { l.remove(); }, 1400); return l; }
  function product(id) {
    var x = byId[id]; document.body.dataset.page = 'product';
    if (!x) { app.innerHTML = '<div class="wrap sec"><h1 class="h1s">No encontramos ese producto</h1><p><a class="btn" href="#/">Volver a la tienda</a></p></div>'; return; }
    // "Otros también vieron": primero combos que lo incluyen, luego el resto de la misma categoría y el resto.
    var sim = [];
    if (!x.combo) sim = sim.concat(C.filter(function (c) { return c.items.indexOf(x.id) > -1; }));
    else sim = sim.concat(P.filter(function (p) { return x.items.indexOf(p.id) > -1; }));
    var rest = P.concat(C).filter(function (p) { return p.id !== x.id && sim.indexOf(p) < 0; });
    rest.sort(function (a, b) { return (b.cat === x.cat) - (a.cat === x.cat); });
    sim = sim.concat(rest).slice(0, 8);
    var parts = x.combo
      ? '<div class="parts"><p class="k">Incluye</p>' + x.its.map(function (i) { return '<p><s>' + bs(i.p) + '</s>' + logo(i, 'sm') + esc(i.n) + '</p>'; }).join('') + '<p class="tot"><span>Sumados: <s>' + bs(x.sum) + '</s></span><b>Ahorras ' + bs(x.save) + '</b></p></div>' : '';
    app.innerHTML =
      '<div class="wrap pg" style="--c:' + x.c + '">' +
      '<nav class="crumb" aria-label="Ruta"><a href="#/">Tienda</a> <span>›</span> <a href="#/?c=' + encodeURIComponent(x.cat) + '">' + x.cat + '</a> <span>›</span> <b>' + esc(x.n) + '</b></nav>' +
      '<div class="pgrid"><div class="pleft">' + art(x, true) + '</div><div class="pright">' +
      (x.combo ? '<p class="badge">Combo · Ahorras ' + bs(x.save) + '</p>' : '<p class="badge">' + x.cat + '</p>') +
      '<div class="phead">' + (x.combo ? '<span class="stack">' + x.its.map(function (i) { return '<span class="lgbox">' + logo(i) + '</span>'; }).join('') + '</span>' : logo(x, 'pi')) + '<div><h1 class="h1s">' + esc(x.n) + '</h1><p class="sub">' + esc(x.tag) + ' · 30 días</p></div></div>' +
      '<p class="k">Duración</p><div class="vals"><span class="val on">30 días<small>' + bs(x.p) + '</small></span></div>' +
      '<div class="buyc"><p class="pp"><span id="ppv">' + bs(x.p) + '</span>' + (x.combo ? ' <s id="pps">' + bs(x.sum) + '</s>' : '') + '</p>' +
      '<p class="note" id="pnote">Precio final en bolivianos, sin comisiones.</p>' +
      '<div class="qrow"><span class="k" id="qlbl">Cantidad</span><div class="qty" role="group" aria-labelledby="qlbl"><button type="button" id="qm" aria-label="Quitar uno" disabled>−</button><output id="qv" aria-live="polite">0</output><button type="button" id="qp" aria-label="Añadir uno">+</button></div></div>' +
      '<button class="btn primary xl" type="button" id="buy">Comprar ahora</button>' +
      '<ul class="ticks"><li>Pagas con QR desde tu banco</li><li>Acceso por WhatsApp, sin registro</li><li>Atención por WhatsApp</li></ul></div>' +
      parts + '</div></div>' +
      '<section class="sec"><h2>Qué recibes</h2><ul class="inc">' + x.inc.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '<p class="muted small">Es acceso a un perfil compartido durante 30 días. No puedes cambiar el correo ni la contraseña de la cuenta.</p></section>' +
      '<section class="sec"><h2>' + (x.combo ? 'Los servicios del combo' : 'Otros también vieron') + '</h2><div class="rail">' + sim.map(card).join('') + '</div></section>' +
      '</div>' + how().replace('wrap sec', 'wrap sec') + faq() + contacto();
    app.insertAdjacentHTML('beforeend', '<div class="stickbuy"><div><b>' + esc(x.n) + '</b><span>' + bs(x.p) + ' · 30 días</span></div><button class="btn primary" type="button" id="buy2">Comprar</button></div>');
    var artEl = app.querySelector('.pleft .art');
    var bc = app.querySelector('.buyc');
    if (bc) bc.addEventListener('pointermove', function (e) { var r = bc.getBoundingClientRect(); bc.style.setProperty('--mx', (e.clientX - r.left) + 'px'); bc.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    var q = qtyOf(x.id);
    function setQ(n, sync) {
      q = Math.max(0, Math.min(MAXQ, n)); var m = Math.max(1, q);
      if (sync) {
        var l = null; cart.forEach(function (c) { if (c.id === x.id) l = c; });
        if (q === 0) cart = cart.filter(function (c) { return c.id !== x.id; }); else if (l) l.q = q; else cart.push({ id: x.id, q: q });
        saveCart();
      }
      document.getElementById('qv').textContent = q; document.getElementById('qm').disabled = q <= 0; document.getElementById('qp').disabled = q >= MAXQ;
      document.getElementById('qm').innerHTML = q === 1 ? TRASH : '−'; document.getElementById('qm').setAttribute('aria-label', q === 1 ? 'Quitar del carrito' : 'Quitar uno');
      document.getElementById('ppv').textContent = bs(x.p * m);
      var ps = document.getElementById('pps'); if (ps) ps.textContent = bs(x.sum * m);
      document.getElementById('pnote').textContent = m > 1 ? bs(x.p) + ' cada uno · precio final en bolivianos.' : 'Precio final en bolivianos, sin comisiones.';
      var sp = document.querySelector('.stickbuy span'); if (sp) sp.textContent = (m > 1 ? m + '× · ' : '') + bs(x.p * m) + ' · 30 días';
    }
    setQ(q, false);
    document.getElementById('qm').onclick = function () { setQ(q - 1, true); };
    document.getElementById('qp').onclick = function () { setQ(q + 1, true); };
    document.getElementById('buy').onclick = document.getElementById('buy2').onclick = function () {
      var m = Math.max(1, q);
      openSheet(m > 1 ? { n: x.n, p: x.p * m, c: x.c, lines: [{ n: x.n, q: m, p: x.p }], removeId: x.id } : Object.assign({}, x, { removeId: x.id }));
    };
    // La barra fija solo aparece cuando el botón grande ya no se ve.
    var sb = app.querySelector('.stickbuy'), big = document.getElementById('buy');
    var b2 = document.getElementById('buy2');
    sb.classList.add('off');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (!b2.isConnected) { io.disconnect(); return; } sb.classList.toggle('off', en[0].isIntersecting); sb.setAttribute('aria-hidden', en[0].isIntersecting); b2.tabIndex = en[0].isIntersecting ? -1 : 0; }, { rootMargin: '0px 0px -70px 0px' });
      io.observe(big);
    } else sb.classList.remove('off');
    document.title = x.n + ' · MiraUno';
  }

  /* ---------- Hoja de compra: QR → WhatsApp → confirmación ---------- */
  function qrSvg(seed) {
    var N = 25, r = '', s = seed | 0;
    var rnd = function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var a = x < 7 && y < 7, b = x >= N - 7 && y < 7, c = x < 7 && y >= N - 7, on;
      if (a || b || c) { var lx = x < 7 ? x : x - (N - 7), ly = y < 7 ? y : y - (N - 7); on = lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4); }
      else on = rnd() > 0.52;
      if (on) r += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02"/>';
    }
    return '<svg viewBox="0 0 ' + N + ' ' + N + '" shape-rendering="crispEdges" fill="#0b0b0b" aria-hidden="true">' + r + '</svg>';
  }
  var timer;
  function openSheet(x) {
    var order = 'MU-' + (1000 + Math.floor(Math.random() * 9000)), left = 900, wa = (window.MU && window.MU.whatsapp) || '';
    function dots(i) { return '<div class="dots">' + [0, 1, 2].map(function (k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('') + '</div>'; }
    function shell(i, body) { return '<div class="shin"><button class="x" type="button" aria-label="Cerrar" id="sx">×</button>' + dots(i) + body + '</div>'; }
    var cc = '591';
    var paises = [['591', '🇧🇴', 'Bolivia'], ['54', '🇦🇷', 'Argentina'], ['55', '🇧🇷', 'Brasil'], ['56', '🇨🇱', 'Chile'], ['57', '🇨🇴', 'Colombia'], ['593', '🇪🇨', 'Ecuador'], ['34', '🇪🇸', 'España'], ['1', '🇺🇸', 'Estados Unidos / Canadá'], ['52', '🇲🇽', 'México'], ['595', '🇵🇾', 'Paraguay'], ['51', '🇵🇪', 'Perú'], ['598', '🇺🇾', 'Uruguay'], ['58', '🇻🇪', 'Venezuela']];
    function pais(c) { for (var i = 0; i < paises.length; i++) if (paises[i][0] === c) return paises[i]; return paises[0]; }
    function fmt(d) { return '+' + cc + ' ' + (cc === '591' && d.length === 8 ? d.slice(0, 4) + ' ' + d.slice(4) : d); }
    function limpia(v) { var d = v.replace(/\D/g, ''); if (d.indexOf(cc) === 0 && d.length >= cc.length + (cc === '591' ? 8 : 7)) d = d.slice(cc.length); return d; }
    function okNum(d) { return cc === '591' ? /^[67]\d{7}$/.test(d) : d.length >= 6 && d.length <= 12; }
    var label = x.lines ? x.lines.map(function (l) { return l.q + '× ' + l.n; }).join(', ') + ' por 30 días' : x.n + ' por 30 días';
    var olines = x.lines ? '<ul class="olines">' + x.lines.map(function (l) { return '<li><span>' + l.q + '× ' + esc(l.n) + '</span><b>' + bs(l.p * l.q) + '</b></li>'; }).join('') + '</ul>' : '';
    function s0() {
      sheet.innerHTML = shell(0, '<p class="eyebrow">Paso 1 de 3 · Pagar</p><h3 id="shTitle">' + esc(x.lines ? 'Tu pedido' : x.n + ' · 30 días') + '</h3>' + olines +
        '<div class="qrwrap"><div class="qr" role="img" aria-label="Código QR de ejemplo para pagar ' + bs(x.p) + '. Es de prueba y no cobra nada.">' + qrSvg(order.charCodeAt(3) * 131 + x.p * 17 + order.charCodeAt(5)) + '</div><div><p class="k">Total</p><p class="pamt">' + bs(x.p) + '</p><p class="k">Orden <span class="mono">' + order + '</span></p><p class="k">Vence en <b class="mono" id="tm" role="timer" aria-live="off">' + ('0' + Math.floor(left / 60)).slice(-2) + ':' + ('0' + left % 60).slice(-2) + '</b></p></div></div>' +
        '<p class="demo">Piloto: este QR es de ejemplo y no cobra nada.</p><button class="btn primary xl" type="button" id="paid">Ya pagué</button>');
      bind(); clearInterval(timer);
      timer = setInterval(function () { left = Math.max(0, left - 1); var t = document.getElementById('tm'); if (t) t.textContent = ('0' + Math.floor(left / 60)).slice(-2) + ':' + ('0' + left % 60).slice(-2); }, 1000);
      document.getElementById('paid').onclick = function () { s1(''); };
    }
    function s1(prev) {
      clearInterval(timer);
      sheet.innerHTML = shell(1, '<p class="eyebrow">Paso 2 de 3 · Tu WhatsApp</p><h3 id="shTitle">¿A dónde te enviamos el acceso?</h3>' +
        '<label for="num" class="lbl">Número de WhatsApp</label><div class="numrow"><div class="cc"><span class="ccv" id="ccv" aria-hidden="true"></span><select id="ccsel" aria-label="País del número">' + paises.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === cc ? ' selected' : '') + '>' + p[1] + ' ' + p[2] + ' (+' + p[0] + ')</option>'; }).join('') + '</select></div><input id="num" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="7XXXXXXX" aria-describedby="numErr"></div><p class="err" id="numErr" role="alert" hidden></p>' +
        '<button class="btn primary xl" type="button" id="send">Recibir mi acceso</button>' +
        '<p class="muted small" style="margin:10px 0 0">¿Tocaste "Ya pagué" por error? Aún puedes volver al QR.</p><button class="btn ghost xl" type="button" id="back1">← Volver al QR</button>');
      bind(); var n = document.getElementById('num'); if (typeof prev === 'string' && prev) n.value = prev;
      var sel = document.getElementById('ccsel'), cv = document.getElementById('ccv');
      var upd = function () { cc = sel.value; var p = pais(cc); cv.textContent = p[1] + ' +' + p[0]; n.placeholder = cc === '591' ? '7XXXXXXX' : 'Tu número'; n.setAttribute('aria-invalid', 'false'); document.getElementById('numErr').hidden = true; };
      sel.onchange = function () { upd(); n.focus(); }; upd(); n.focus();
      document.getElementById('back1').onclick = function () { s0(); };
      var go = function () { var d = limpia(n.value); if (!okNum(d)) { var er = document.getElementById('numErr'); er.textContent = cc === '591' ? 'Escribe los 8 dígitos de tu número boliviano (empieza con 6 o 7).' : 'Revisa tu número: escríbelo sin el código de país.'; er.hidden = false; n.setAttribute('aria-invalid', 'true'); return; } s1c(d); };
      document.getElementById('send').onclick = go; n.onkeydown = function (e) { if (e.key === 'Enter') go(); };
    }
    function s1c(d) {
      sheet.innerHTML = shell(1, '<p class="eyebrow">Paso 2 de 3 · Confirma tu número</p><h3 id="shTitle">¿Es correcto este número?</h3>' +
        '<p class="bignum mono">' + fmt(d) + '</p><p class="muted small">Te enviaremos el acceso a este WhatsApp. Revisa bien cada dígito.</p>' +
        '<button class="btn primary xl" type="button" id="yes">Sí, es mi número</button><button class="btn ghost xl" type="button" id="no">Corregir</button>');
      bind(); document.getElementById('yes').onclick = function () { s2(d); }; document.getElementById('no').onclick = function () { s1(d); };
      document.getElementById('yes').focus();
    }
    function s2(d) {
      var href = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent('Hola, pagué mi orden ' + order + ': ' + label + ' (' + bs(x.p) + '). Mi número: +' + cc + d) : '';
      sheet.innerHTML = shell(2, '<div class="okb" aria-hidden="true"><i class="okr"></i><i class="okr r2"></i><svg viewBox="0 0 52 52"><circle class="okf" cx="26" cy="26" r="26"/><path d="M15 27.5l8 8 15-17"/></svg></div><p class="eyebrow">Paso 3 de 3 · Listo</p><h3 id="shTitle">¡Pedido recibido!</h3><p class="muted">' +
        (wa ? 'Orden ' + order + '. Abre WhatsApp para enviarnos tu comprobante y recibir el acceso.' : 'Orden ' + order + ' de práctica. El WhatsApp de la tienda está en activación, así que todavía no se envía ningún acceso ni se cobra nada.') + '</p>' +
        (wa ? '<a class="btn primary xl" href="' + href + '" target="_blank" rel="noopener">Abrir WhatsApp</a>' : '') +
        '<p class="muted small" style="margin:12px 0 0">Número para el acceso: <b class="mono">' + fmt(d) + '</b></p>' +
        '<p class="muted small" style="margin:10px 0 0">Guarda tu número de orden: <b class="mono">' + order + '</b>. Si el número quedó mal, escríbenos desde la sección de contacto con tu orden y lo cambiamos manualmente.</p>' +
        '<a class="btn ghost xl" href="#/" id="again">Comprar otro servicio</a>');
      bind(); document.getElementById('again').onclick = function () { sheet.close(); };
      if (x.fromCart) { cart = []; saveCart(); } else if (x.removeId) { cart = cart.filter(function (c) { return c.id !== x.removeId; }); saveCart(); }
      var sh = sheet.querySelector('.shin'); if (sh) { sh.classList.add('done'); if (navigator.vibrate && !calm.matches) navigator.vibrate(14); }
    }
    function bind() { document.getElementById('sx').onclick = function () { sheet.close(); }; }
    s0(); if (!sheet.open) sheet.showModal();
  }
  sheet.addEventListener('close', function () { clearInterval(timer); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });


  /* ---------- Interacción: marca 3D y tarjetas con inclinación ---------- */
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function tiltMark(e) {
    var m = document.getElementById('m3in'); if (!m || calm) return;
    var r = m.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var dx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth / 2))), dy = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight / 2)));
    m.style.setProperty('--ry', (dx * 28).toFixed(1) + 'deg'); m.style.setProperty('--rx', (-dy * 18).toFixed(1) + 'deg');
    var sw = m.parentNode; sw.style.animationPlayState = 'paused';
    clearTimeout(tiltMark.t); tiltMark.t = setTimeout(function () { sw.style.animationPlayState = ''; m.style.setProperty('--ry', '0deg'); m.style.setProperty('--rx', '0deg'); }, 2200);
  }
  /* El logo se mueve solo (CSS); ya no sigue el puntero ni el dedo, para que no se trabe al hacer scroll. */
  if (fine && !calm) {
    app.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest('.pc'); if (!c) return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transform = 'perspective(700px) rotateY(' + (x * 9).toFixed(2) + 'deg) rotateX(' + (-y * 9).toFixed(2) + 'deg) translateY(-3px)';
      c.style.setProperty('--gx', ((x + .5) * 100).toFixed(0) + '%'); c.style.setProperty('--gy', ((y + .5) * 100).toFixed(0) + '%');
    });
    app.addEventListener('pointerout', function (e) { var c = e.target.closest && e.target.closest('.pc'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
  }

  /* ---------- Rutas ---------- */
  var state = {};
  /* Intro del logo: punto de luz → anillo que gira → chispas → las 3 piezas se arman → pasa al logo 3D */
  var introPlayed = false;
  function introMark() {
    var box = document.getElementById('m3d'), inn = document.getElementById('m3in');
    if (!box || !inn || calm || !box.animate || box.dataset.busy) return;
    box.dataset.busy = '1'; box.classList.add('intro');
    var old = box.querySelector('.m3i'); if (old) old.remove();
    var NS = 'http://www.w3.org/2000/svg', COL = '#5468ff', W = '#f4f6ff';
    var ov = document.createElement('div'); ov.className = 'm3i'; ov.setAttribute('aria-hidden', 'true');
    ov.innerHTML = '<svg viewBox="-190 -175 760 700" width="100%" height="100%" overflow="visible">' +
      '<defs><linearGradient id="m3g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9aa8ff"/><stop offset=".55" stop-color="#5468ff"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs>' +
      '<g transform="translate(0 0)">' +
      '<circle id="m3ring" cx="190" cy="175" r="70" fill="none" stroke="url(#m3g)" stroke-width="9" stroke-linecap="round" stroke-dasharray="260 180" opacity="0"/>' +
      '<g id="m3sp"></g>' +
      '<polygon class="m3p" fill="' + COL + '" points="7,9 79,48 79,300 7,340"/>' +
      '<polygon class="m3p" fill="' + COL + '" points="119,80 275,175 119,270"/>' +
      '<polygon class="m3p" fill="' + W + '" points="373,9 373,340 301,340 301,144 230,100"/>' +
      '<circle id="m3dot" cx="190" cy="175" r="16" fill="#fff" opacity="0"/></g></svg>';
    box.appendChild(ov);
    var sp = ov.querySelector('#m3sp'), ring = ov.querySelector('#m3ring'), dot = ov.querySelector('#m3dot'), ps = ov.querySelectorAll('.m3p');
    var EO = 'cubic-bezier(.23,1,.32,1)', BACK = 'cubic-bezier(.34,1.56,.64,1)';
    [].forEach.call([ring, dot], function (e) { e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center'; });
    inn.style.opacity = '0';
    // 1. punto de luz
    dot.animate([{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1)', offset: .35 }, { opacity: 1, transform: 'scale(1.5)', offset: .7 }, { opacity: 0, transform: 'scale(.4)' }], { duration: 1500, easing: EO, fill: 'both' });
    // 2. anillo que gira y se abre
    ring.animate([{ opacity: 0, transform: 'rotate(-120deg) scale(.2)' }, { opacity: 1, transform: 'rotate(120deg) scale(1)', offset: .4 }, { opacity: 1, transform: 'rotate(420deg) scale(1.55)', offset: .8 }, { opacity: 0, transform: 'rotate(540deg) scale(2)' }], { duration: 1500, delay: 350, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'both' });
    // 3. chispas
    for (var i = 0; i < 16; i++) {
      var ang = (i / 16) * Math.PI * 2 + (i % 2 ? .12 : -.08), r = 150 + (i % 3) * 55, c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', 190); c.setAttribute('cy', 175); c.setAttribute('r', i % 3 === 0 ? 11 : 7); c.setAttribute('fill', i % 2 ? '#9aa8ff' : '#fff'); c.style.opacity = '0'; sp.appendChild(c);
      c.animate([{ opacity: 1, transform: 'translate(0,0) scale(1)' }, { opacity: 1, transform: 'translate(' + (Math.cos(ang) * r * .75) + 'px,' + (Math.sin(ang) * r * .75) + 'px) scale(.9)', offset: .55 }, { opacity: 0, transform: 'translate(' + (Math.cos(ang) * r) + 'px,' + (Math.sin(ang) * r) + 'px) scale(0)' }], { duration: 1250 + (i % 4) * 110, delay: 1150 + (i % 5) * 30, easing: 'cubic-bezier(.2,.65,.35,1)', fill: 'both' });
    }
    // 4. las tres piezas salen del centro y se arman
    var cx = [43, 197, 301], cy = [175, 175, 175];
    [].forEach.call(ps, function (pe, k) {
      pe.style.transformBox = 'fill-box'; pe.style.transformOrigin = 'center';
      var tx = 190 - cx[k], ty = 175 - cy[k];
      pe.animate([{ opacity: 0, transform: 'translate(' + tx + 'px,' + ty + 'px) scale(.05) rotate(' + (k ? 120 : -120) + 'deg)' }, { opacity: 1, offset: .25 }, { opacity: 1, transform: 'none' }], { duration: 850, delay: 1550 + k * 130, easing: BACK, fill: 'both' });
      pe.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 2750, easing: 'ease-in-out', fill: 'both' });
    });
    // 5. destello y paso al logo 3D
    box.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.45)', offset: .4 }, { filter: 'brightness(1)' }], { duration: 600, delay: 2300, easing: 'ease-out' });
    var show = inn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 2750, easing: 'ease-in-out', fill: 'forwards' });
    show.onfinish = function () { inn.style.opacity = ''; show.cancel(); ov.remove(); delete box.dataset.busy; box.classList.remove('intro'); };
    show.oncancel = function () { inn.style.opacity = ''; };
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#m3d')) introMark(); });

  function route() {
    var h = location.hash || '#/', m = h.match(/^#\/p\/([\w-]+)/);
    document.title = 'MiraUno · Elige. Paga. Disfruta.';
    if (m) product(m[1]);
    else {
      var cm = h.match(/c=([^&]+)/); if (cm) state.cat = decodeURIComponent(cm[1]);
      home(state);
      if (!introPlayed && !state.partial) { introPlayed = true; introMark(); }
      if (h === '#faq') document.getElementById('faq').scrollIntoView();
    }
    if (h !== '#faq') window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.qs .qa'); if (!b) return; e.preventDefault(); var id = b.parentNode.dataset.id, a = b.dataset.a, f = b.parentNode.querySelector('[data-a=' + a + ']') === b;
    if (a === 'add') addToCart(id, 1, true);
    else { cart.forEach(function (l) { if (l.id === id) l.q--; }); cart = cart.filter(function (l) { return l.q > 0; }); saveCart(); }
    var nb = document.querySelector('.qs[data-id="' + id + '"] [data-a="' + a + '"]'); if (nb && !nb.disabled) nb.focus(); else { var any = document.querySelector('.qs[data-id="' + id + '"] .qa'); if (any) any.focus(); } });
  var cb = document.getElementById('cartBtn'); if (cb) cb.onclick = openCart; paintCount();
  var sk = document.querySelector('.skip');
  if (sk) sk.addEventListener('click', function (e) { e.preventDefault(); app.setAttribute('tabindex', '-1'); app.focus(); app.scrollIntoView(); });
  document.getElementById('searchForm').addEventListener('submit', function (e) { e.preventDefault(); state.q = document.getElementById('q').value; state.cat = 'Todo'; if (location.hash !== '#/') location.hash = '#/'; else route(); });
  document.getElementById('q').addEventListener('input', function (e) { if (!e.target.value && state.q) { state.q = ''; if ((location.hash || '#/') === '#/') route(); } });
  route();
})();
