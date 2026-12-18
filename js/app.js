(function () {
  'use strict';
  var P = window.PRODUCTS, C = window.COMBOS, L = window.LOGOS, DTO = window.DTO;
  var app = document.getElementById('app');
  var sheet = document.getElementById('sheet');
  // Una sola bandera: config.js → MU.modo. Fuera de "produccion" se muestran los avisos de piloto.
  var PILOTO = !(window.MU && window.MU.modo === 'produccion');
  if (!PILOTO) { var dbn = document.querySelector('.demo-banner'); if (dbn) dbn.remove(); var fpl = document.querySelector('.foot .flogo .muted'); if (fpl) fpl.textContent = ''; }
  var byId = {}; P.forEach(function (x) { byId[x.id] = x; });

  // Un combo se trata como un producto más (misma ficha y mismo pago).
  C.forEach(function (c) {
    var its = c.items.map(function (i) { return byId[i]; });
    var sum = its.reduce(function (a, x) { return a + x.p; }, 0);
    c.combo = true; c.cat = 'Combos'; c.sum = sum; c.p = sum - DTO * (its.length - 1); c.save = sum - c.p; c.its = its;
    c.c = its[0].c; c.bg = [its[0].bg[0], '#0b0c0f']; c.sku = c.id + '-30d';
    c.inc = its.map(function (x) { return x.n + ' · 30 días'; });
    byId[c.id] = c;
  });

  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };
  var bs = function (n) { return 'Bs ' + n; };

  /* ---------- Cálculos centralizados (precio, ahorro, combos) ---------- */
  // Una línea = un producto o combo × cantidad. El ahorro del combo es proporcional a la cantidad.
  function lineCalc(x, q) { var sum = (x.combo ? x.sum : x.p) * q, total = x.p * q; return { sum: sum, total: total, save: sum - total }; }
  function cartCalc(lines) {
    var r = { sum: 0, total: 0, save: 0, n: 0 };
    lines.forEach(function (l) { var c = lineCalc(byId[l.id], l.q); r.sum += c.sum; r.total += c.total; r.save += c.save; r.n += l.q; });
    return r;
  }

  /* ---------- Búsqueda: sin tildes ni mayúsculas, tolera errores, entiende categorías ---------- */
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim(); };
  var SYN = { musica: 'spotify musica', edicion: 'capcut canva diseno edicion', editar: 'capcut canva edicion', video: 'capcut netflix hbo prime disney', peliculas: 'netflix disney hbo prime', series: 'netflix hbo prime disney', cine: 'combo cine', diseno: 'canva capcut diseno', maraton: 'combo maraton', max: 'hbo' };
  function lev(a, b) {
    if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { var prev = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } }
    return p[b.length];
  }
  function hay(x) {
    var parts = [x.n, x.tag, x.cat]; if (x.combo) x.its.forEach(function (i) { parts.push(i.n, i.cat); });
    return norm(parts.join(' '));
  }
  // Devuelve [{x, score}] ordenado; 0 = sin coincidencia.
  function searchAll(q) {
    var nq = norm(q); if (!nq) return null;
    var words = norm((SYN[nq] ? SYN[nq] + ' ' : '') + nq).split(' ');
    var out = [];
    P.concat(C).forEach(function (x) {
      var h = hay(x), toks = h.split(' '), sc = 0;
      words.forEach(function (w) {
        if (!w) return;
        if (h.indexOf(w) > -1) sc += norm(x.n).indexOf(w) === 0 ? 5 : 3;
        else if (w.length >= 4) { var best = 9; toks.forEach(function (t) { if (t.length >= 3) best = Math.min(best, lev(w, t.slice(0, Math.max(w.length, 3)))); }); if (best <= (w.length >= 6 ? 2 : 1)) sc += 2; }
      });
      if (sc) out.push({ x: x, score: sc });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    var top = out.length ? out[0].score : 0;
    return out.filter(function (r) { return r.score >= top * 0.5; });
  }
  var logo = function (x, cls) { return '<span class="lg ' + (cls || '') + '"><img src="logos/' + x.logo + '.svg?v=2" alt="" width="128" height="128" decoding="async"></span>'; };
  var art = function (x, big) {
    var inner = x.combo
      ? '<span class="stack">' + x.its.map(function (i) { return '<span class="lgbox" style="background:' + i.bg[0] + '">' + logo(i) + '</span>'; }).join('') + '</span>'
      : logo(x, big ? 'xl' : 'lgc');
    var bgc = x.combo
      ? 'radial-gradient(90% 80% at 15% 0%,' + x.its[0].c + 'cc,transparent 60%),radial-gradient(90% 80% at 95% 100%,' + x.its[x.its.length - 1].c + 'cc,transparent 60%),linear-gradient(160deg,' + x.its[0].bg[0] + ',' + x.its[x.its.length - 1].bg[0] + ')'
      : 'radial-gradient(110% 90% at 85% -5%,' + x.c + 'cc,transparent 60%),radial-gradient(80% 70% at 5% 105%,' + x.c + '55,transparent 65%),linear-gradient(160deg,' + x.bg[0] + ',' + x.bg[1] + ')';
    return '<div class="art" style="--c:' + x.c + ';background:' + bgc + '">' + inner + '</div>';
  };
  // Qué recibe el comprador. Solo lo que ya dice el sitio: perfil compartido en video; el resto, acceso por 30 días (detalle por confirmar).
  function recibe(x) { return x.combo ? 'Todos los servicios del combo' : (x.cat === 'Streaming' ? 'Perfil compartido' : 'Acceso por 30 días'); }
  var card = function (x) {
    return '<div class="pcw' + (qtyOf(x.id) ? ' sel' : '') + '" style="--c:' + x.c + '"><a class="pc" href="#/p/' + x.id + '" style="--c:' + x.c + '">' + art(x) +
      '<div class="pb"><h3>' + esc(x.n) + '</h3><p class="sub">' + esc(x.tag) + '</p>' +
      (x.combo ? '<p class="save">Ahorras Bs ' + x.save + '</p>' : '<p class="cat">' + x.cat + '</p>') +
      '<p class="recv">' + esc(recibe(x)) + '</p><p class="price">' + bs(x.p) + (x.combo ? ' <s class="was" aria-label="antes ' + bs(x.sum) + '">' + bs(x.sum) + '</s>' : '') + ' <small>/ 30 días</small></p></div></a>' +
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
  function cartTotal() { return cartCalc(cart).total; }
  function paintCount() {
    var b = document.getElementById('cartCnt'), btn = document.getElementById('cartBtn'), n = cartCount();
    if (b) { b.textContent = n; b.hidden = !n; }
    if (btn) {
      var prev = +btn.dataset.n || 0; btn.dataset.n = n; btn.classList.toggle('has', n > 0);
      if (n > prev) { btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); }
    }
    paintBar();
    if (btn) btn.setAttribute('aria-label', n ? 'Carrito, ' + n + (n === 1 ? ' producto' : ' productos') : 'Carrito vacío');
  }
  /* Barra inferior del carrito (solo móvil, solo en el catálogo): ir a pagar sin subir al icono */
  function paintBar() {
    var n = cartCount(), onHome = !!document.getElementById('catalogo'), bar = document.getElementById('cbar');
    var show = n > 0 && onHome;
    if (!bar) {
      if (!show) return;
      bar = document.createElement('div'); bar.id = 'cbar'; bar.className = 'cbar off'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Tu carrito');
      bar.innerHTML = '<button type="button" class="cbl" id="cbl"><b></b><span></span></button><button type="button" class="btn primary" id="cbp">Pagar</button>';
      document.body.appendChild(bar);
      document.getElementById('cbl').onclick = function () { openCart(); };
      document.getElementById('cbp').onclick = function () {
        openSheet({ n: 'Tu pedido', p: cartTotal(), save: cartCalc(cart).save, c: '#5468ff', fromCart: true, lines: cart.map(function (l) { return { n: byId[l.id].n, q: l.q, p: byId[l.id].p }; }) });
      };
    }
    if (show) { bar.querySelector('b').textContent = n + (n === 1 ? ' producto' : ' productos'); bar.querySelector('span').textContent = 'Ver carrito · ' + bs(cartTotal()); document.getElementById('cbp').textContent = 'Pagar ' + bs(cartTotal()); }
    bar.classList.toggle('off', !show); if (show) bar.removeAttribute('inert'); else bar.setAttribute('inert', '');
    document.body.classList.toggle('hasbar', show);
  }
  function saveCart() { try { localStorage.setItem('muCart', JSON.stringify(cart)); } catch (e) {} paintCount(); paintCards(); }
  var toastT;
  window.addEventListener('storage', function (e) {
    if (e.key !== 'muCart') return;
    try { cart = JSON.parse(e.newValue || '[]').filter(function (l) { return byId[l.id] && l.q > 0; }); } catch (x) { cart = []; }
    paintCount(); paintCards(); if (sheet.open && sheet.querySelector('.cl, #cgo')) openCart();
  });
  function toast(msg, label, fn) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.innerHTML = '<span>' + msg + '</span><button type="button" id="toastGo">' + (label || 'Ver carrito') + '</button>';
    t.classList.add('on'); document.getElementById('toastGo').onclick = function () { t.classList.remove('on'); (fn || openCart)(); };
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, fn ? 7000 : 4000);
  }
  // Duplicados: un combo y un servicio suelto que ya está dentro del combo.
  function dupInfo(id) {
    var x = byId[id], hits = [];
    if (x.combo) cart.forEach(function (l) { var y = byId[l.id]; if (!y.combo && x.items.indexOf(y.id) > -1) hits.push({ line: l, y: y, kind: 'sueltoEnCombo' }); });
    else cart.forEach(function (l) { var c = byId[l.id]; if (c.combo && c.items.indexOf(x.id) > -1) hits.push({ line: l, y: c, kind: 'comboYaLoTiene' }); });
    return hits;
  }
  var dupDlg;
  function askDup(id, hits, ok, no) {
    var x = byId[id], h = hits[0], isComboInCart = h.kind === 'comboYaLoTiene';
    if (!dupDlg) { dupDlg = document.createElement('dialog'); dupDlg.className = 'sheet dup'; dupDlg.setAttribute('aria-labelledby', 'dupT'); document.body.appendChild(dupDlg); dupDlg.addEventListener('click', function (e) { if (e.target === dupDlg) dupDlg.close(); }); }
    var msg = isComboInCart ? 'El ' + esc(h.y.n) + ' que ya tienes en el carrito incluye ' + esc(x.n) + '.' : 'Este combo incluye ' + hits.map(function (k) { return esc(k.y.n); }).join(' y ') + ', que ya tienes en el carrito.';
    var hasMulti = !isComboInCart && hits.some(function (k) { return k.line.q > 1; });
    dupDlg.innerHTML = '<div class="shin still"><p class="eyebrow">Revisa antes de añadir</p><h3 id="dupT">' + msg + '</h3><p class="muted">' + (isComboInCart ? '¿Quieres añadir también un acceso individual extra?' : '¿Quieres conservar ambos o reemplazar por el combo?') + '</p>' +
      '<button class="btn primary xl" type="button" data-r="both">Conservar ambos</button>' +
      (isComboInCart
        ? '<button class="btn ghost xl" type="button" data-r="cancel">No añadir, quedarme con el combo</button>'
        : '<button class="btn ghost xl" type="button" data-r="one">' + (hasMulti ? 'Restar 1 de los sueltos y añadir combo' : 'Quitar los sueltos y dejar el combo') + '</button><button class="btn ghost xl" type="button" data-r="cancel">Cancelar</button>') +
      '</div>';
    var done = false;
    dupDlg.onclose = function () { if (!done) no && no(); };
    dupDlg.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () {
      done = true; var r = b.dataset.r; dupDlg.close();
      if (r === 'both') ok();
      else if (r === 'one' && !isComboInCart) {
        snap();
        hits.forEach(function (k) { k.line.q--; });
        cart = cart.filter(function (l) { return l.q > 0; });
        ok();
      } else no && no();
    }; });
    dupDlg.showModal(); dupDlg.querySelector('[data-r=both]').focus();
  }
  function guardAdd(id, go, no) { var hits = qtyOf(id) ? [] : dupInfo(id); if (hits.length) askDup(id, hits, go, no); else go(); }
  function addToCart(id, q, quiet) {
    var x = byId[id], l = null; if (!x) return;
    if (!qtyOf(id)) { var hits = dupInfo(id); if (hits.length) { askDup(id, hits, function () { addToCart2(id, q, quiet); }); return; } }
    addToCart2(id, q, quiet);
  }
  function addToCart2(id, q, quiet) {
    var x = byId[id], l = null; if (!x) return;
    cart.forEach(function (c) { if (c.id === id) l = c; });
    if (l) l.q = Math.min(MAXQ, l.q + q); else cart.push({ id: id, q: Math.min(MAXQ, q) });
    saveCart(); if (!quiet) toast(esc(x.n) + ' añadido al carrito');
  }
  var prevCart = null;
  function snap() { prevCart = JSON.stringify(cart); }
  function undo() { if (!prevCart) return; try { cart = JSON.parse(prevCart); } catch (e) { return; } prevCart = null; saveCart(); openCart(); }
  // Combo más barato: si el carrito ya tiene todos los servicios de un combo, se sugiere cambiarlos por el combo.
  function bestSwap() {
    var best = null;
    C.forEach(function (c) { var ok = c.items.every(function (id) { return qtyOf(id) > 0; }); if (ok && (!best || c.save > best.save)) best = c; });
    return best && best.save > 0 ? best : null;
  }
  function sugHtml() { var c = bestSwap(); return c ? '<div class="csug" role="note"><span>Puedes ahorrar <b>' + bs(c.save) + '</b> eligiendo el ' + esc(c.n) + '.</span><button type="button" id="csw" class="btn ghost">Cambiar al combo</button></div>' : ''; }
  function openCart() {
    var first = true;
    function draw() {
      if (!cart.length) {
        sheet.innerHTML = '<div class="shin"><button class="x" type="button" aria-label="Cerrar" id="sx">×</button><p class="eyebrow">Tu carrito</p><h3 id="shTitle">Tu carrito está vacío</h3><p class="muted">Añade servicios o combos y págalos juntos.</p><button class="btn primary xl" type="button" id="cgo">Ver el catálogo</button></div>';
        document.getElementById('cgo').onclick = function () { sheet.close(); location.hash = '#/'; };
      } else {
        sheet.innerHTML = '<div class="shin"><button class="x" type="button" aria-label="Cerrar" id="sx">×</button><p class="eyebrow">Tu carrito</p><div class="chead"><h3 id="shTitle">' + cartCount() + (cartCount() === 1 ? ' producto' : ' productos') + '</h3><button class="clr" type="button" id="cclear">'+TRASH+'<span>Vaciar carrito</span></button></div>' +
          '<ul class="cl">' + cart.map(function (l, i) {
            var x = byId[l.id];
            return '<li><span class="cli' + (x.combo ? ' combo' : '') + '">' + (x.combo ? x.its.slice(0, 3).map(function (it) { return logo(it, 'lgc'); }).join('') : logo(x, 'lgc')) + '</span><div class="clt"><b>' + esc(x.n) + '</b><span>' + (x.combo ? '<i class="ctag">Combo</i> ' : '') + bs(x.p) + ' · <span class="nw">30 días</span></span></div>' +
              '<div class="qty" role="group" aria-label="Cantidad de ' + esc(x.n) + '"><button type="button" data-i="' + i + '" data-d="-1" aria-label="' + (l.q === 1 ? 'Quitar ' + esc(x.n) : 'Quitar uno') + '">' + '−</button><output>' + l.q + '</output><button type="button" data-i="' + i + '" data-d="1" aria-label="Añadir uno"' + (l.q >= MAXQ ? ' disabled' : '') + '>+</button></div>' +
              '<b class="clp">' + bs(x.p * l.q) + '</b><button type="button" class="rm" data-rm="' + i + '" aria-label="Eliminar ' + esc(x.n) + ' del carrito"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg></button></li>';
          }).join('') + '</ul>' +
          sugHtml() +
          '<div class="buyc cpayc" style="--c:#5468ff">' + (cartCalc(cart).save ? '<div class="csave"><span>Sin combo: <s>' + bs(cartCalc(cart).sum) + '</s></span><b>Ahorras ' + bs(cartCalc(cart).save) + '</b></div>' : '') + '<div class="ctot"><span>Total</span><b>' + bs(cartTotal()) + '</b></div>' +
          '<button class="btn primary xl" type="button" id="cpay">Pagar ' + bs(cartTotal()) + '</button><p class="note cnote">Pagas con QR desde tu banco · Acceso por WhatsApp, sin registro</p></div><button class="btn ghost xl" type="button" id="cmore">Seguir comprando</button>';
        sheet.querySelectorAll('[data-d]').forEach(function (b) {
          b.onclick = function () { var i = +b.dataset.i, nm = byId[cart[i].id].n; snap(); cart[i].q = Math.min(MAXQ, cart[i].q + (+b.dataset.d)); var gone = cart[i].q <= 0; if (gone) cart.splice(i, 1); saveCart(); draw(); if (gone) toast(esc(nm) + ' quitado', 'Deshacer', undo); };
        });
        var sw = document.getElementById('csw'); if (sw) sw.onclick = function () { var c = bestSwap(); if (!c) return; snap(); c.items.forEach(function (id) { cart.forEach(function (l) { if (l.id === id) l.q--; }); }); cart = cart.filter(function (l) { return l.q > 0; }); var cl2 = null; cart.forEach(function (l) { if (l.id === c.id) cl2 = l; }); if (cl2) cl2.q = Math.min(MAXQ, cl2.q + 1); else cart.push({ id: c.id, q: 1 }); saveCart(); draw(); toast('Cambiado al ' + esc(c.n), 'Deshacer', undo); };
        sheet.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { snap(); var nm = byId[cart[+b.dataset.rm].id].n; cart.splice(+b.dataset.rm, 1); saveCart(); draw(); toast(esc(nm) + ' quitado', 'Deshacer', undo); var f = sheet.querySelector('[data-rm]') || document.getElementById('cgo') || document.getElementById('sx'); if (f) f.focus(); }; });
        var cl = document.getElementById('cclear');
        cl.onclick = function () {
          if (!cl.dataset.ask) { cl.dataset.ask = 1; cl.lastChild.textContent = '¿Seguro?'; cl.setAttribute('aria-label', 'Toca otra vez para vaciar el carrito'); cl.classList.add('ask'); setTimeout(function () { if (cl.isConnected) { delete cl.dataset.ask; cl.lastChild.textContent = 'Vaciar carrito'; cl.removeAttribute('aria-label'); cl.classList.remove('ask'); } }, 3000); return; }
          snap(); cart = []; saveCart(); draw(); toast('Carrito vaciado', 'Deshacer', undo); var f = document.getElementById('cgo'); if (f) f.focus();
        };
        document.getElementById('cmore').onclick = function () { sheet.close(); };
        document.getElementById('cpay').onclick = function () {
          openSheet({ n: 'Tu pedido', p: cartTotal(), save: cartCalc(cart).save, c: '#5468ff', fromCart: true, lines: cart.map(function (l) { return { n: byId[l.id].n, q: l.q, p: byId[l.id].p }; }) });
        };
      }
      document.getElementById('sx').onclick = function () { sheet.close(); };
      if (!first) { var sh = sheet.querySelector('.shin'); if (sh) sh.classList.add('still'); }
      first = false;
    }
    draw(); if (!sheet.open) sheet.showModal();
  }

  /* Marca 3D: componente js/logo3d.js (MiraUnoLogo) */
  function mark3d() { return '<div class="m3d" id="m3d" aria-hidden="true"></div>'; }
  var logoInst = null;
  function mountLogo() { var el = document.getElementById('m3d'); if (!el || !window.MiraUnoLogo) return; if (logoInst) logoInst.destroy(); logoInst = window.MiraUnoLogo.mount(el, { intro: true }); }

  /* ---------- Inicio ---------- */
  var cats = ['Todo', 'Streaming', 'Música', 'Diseño', 'Combos'];
  function home(state) {
    var cat = state.cat || 'Todo', q = (state.q || '').trim(), sort = state.sort || 'rel';
    var all = cat === 'Todo' && !q;
    var found = q ? searchAll(q) : null;
    var upd = !!state.partial && !!app.querySelector('.hero') && !!document.getElementById('catalogo'); state.partial = false;
    var list = q ? found.map(function (r) { return r.x; }).filter(function (x) { return cat === 'Todo' || x.cat === cat; }) : (all ? P : P.concat(C)).filter(function (x) { return cat === 'Todo' || x.cat === cat; });
    if (sort === 'asc') list.sort(function (a, b) { return a.p - b.p; });
    if (sort === 'desc') list.sort(function (a, b) { return b.p - a.p; });
    document.body.dataset.page = 'home';
    var hero = byId.netflix;
    var railHtml = all ? '<section class="wrap sec tight" id="combos"><h2>Combos <small>Ahorra comprando juntos</small></h2><div class="rail">' + C.map(card).join('') + '</div></section>' : '';
    var catHtml =
      '<section class="wrap sec" id="catalogo"><div class="bar"><div class="chips" role="tablist" aria-label="Categorías">' +
      cats.map(function (c) { return '<button type="button" role="tab" tabindex="' + (c === cat ? 0 : -1) + '" aria-selected="' + (c === cat) + '" data-cat="' + c + '">' + c + '</button>'; }).join('') +
      '</div></div>' +
      (q ? '<p class="count" role="status" aria-live="polite">' + list.length + ' resultado' + (list.length === 1 ? '' : 's') + '</p>' : '') +
      (list.length ? '<div class="grid">' + list.map(card).join('') + '</div>' : '<div class="empty"><p>No encontramos "' + esc(state.q) + '".</p><p class="muted small">Prueba con Netflix, música, edición o combos.</p><button class="btn ghost" type="button" id="clrq">Ver todo el catálogo</button></div>') +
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
      '<div class="hgrid"><div class="htext"><p class="eyebrow">MiraUno</p>' +
      '<h1>Todo lo que disfrutas.<br><em>En un solo lugar.</em></h1>' +
      '<p class="lead">Elige tus servicios, paga con QR y recibe tu acceso por WhatsApp. Sin registro.</p>' +
      '<div class="hcta"><a class="btn primary" href="#catalogo" data-go="catalogo">Explorar servicios</a><a class="btn ghost" href="#combos" data-go="combos">Ver combos</a></div>' +
      '</div>' +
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
      '<li><i>2</i><b>Paga con QR</b><span>Escaneas desde tu banco. La orden dura 30 minutos.</span></li>' +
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
      ['¿Cómo pago?', PILOTO ? 'Con QR desde la app de tu banco. Por ahora no hay otros medios, y en el piloto los pagos son de prueba.' : 'Con QR desde la app de tu banco. Subes la captura de tu comprobante y listo. Por ahora no hay otros medios.'],
      ['¿Y si deja de funcionar?', 'Escríbenos por WhatsApp y lo resolvemos: reponemos el acceso o, si no podemos, te devolvemos tu dinero.'],
      ['¿Las plataformas lo permiten?', 'Cada plataforma tiene sus condiciones y pueden cambiar. La garantía cubre el acceso que te entregamos, no cambios de la plataforma.']
    ];
    return '<section class="wrap sec" id="faq"><h2>Preguntas</h2><div class="faq">' + q.map(function (x) { return '<details><summary>' + x[0] + '</summary><p>' + x[1] + '</p></details>'; }).join('') + '</div></section>';
  }

  /* ---------- Producto ---------- */
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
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
            '<div class="buyc"><p class="pp"><span id="ppv">' + bs(x.p) + '</span>' + (x.combo ? ' <s id="pps">' + bs(x.sum) + '</s>' : '') + '</p>' +
      '<p class="note" id="pnote">Precio final en bolivianos, sin comisiones.</p>' +
      '<div class="qrow"><span class="k" id="qlbl">Cantidad</span><div class="qty" role="group" aria-labelledby="qlbl"><button type="button" id="qm" aria-label="Quitar uno" disabled>−</button><output id="qv" aria-live="polite">0</output><button type="button" id="qp" aria-label="Añadir uno">+</button></div></div>' +
      '<button class="btn primary xl" type="button" id="buy">Comprar ahora</button>' +
      '<ul class="ticks"><li>Pagas con QR desde tu banco</li><li>Acceso por WhatsApp, sin registro</li><li>Atención por WhatsApp</li></ul></div>' +
      parts + '</div></div>' +
      '<section class="sec"><h2>Qué recibes</h2><ul class="inc">' + x.inc.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '<p class="muted small">' + (x.combo || x.cat === 'Streaming' ? 'Es acceso a un perfil durante 30 días. ' : 'Es acceso durante 30 días. ') + 'No es una cuenta a tu nombre: no puedes cambiar el correo ni la contraseña.</p></section>' +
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
      document.querySelector('.qrow').hidden = q === 0; document.getElementById('qv').textContent = q; document.getElementById('qm').disabled = q <= 0; document.getElementById('qp').disabled = q >= MAXQ;
      document.getElementById('qm').innerHTML = q === 1 ? TRASH : '−'; document.getElementById('qm').setAttribute('aria-label', q === 1 ? 'Quitar del carrito' : 'Quitar uno');
      document.getElementById('ppv').textContent = bs(x.p * m);
      var ps = document.getElementById('pps'); if (ps) ps.textContent = bs(x.sum * m);
      document.getElementById('pnote').textContent = m > 1 ? bs(x.p) + ' cada uno · precio final en bolivianos.' : 'Precio final en bolivianos, sin comisiones.';
      var sp = document.querySelector('.stickbuy span'); if (sp) sp.textContent = (m > 1 ? m + '× · ' : '') + bs(x.p * m) + ' · 30 días';
    }
    setQ(q, false);
    document.getElementById('qm').onclick = function () { setQ(q - 1, true); };
    document.getElementById('qp').onclick = function () { if (q === 0) guardAdd(x.id, function () { setQ(1, true); }); else setQ(q + 1, true); };
    document.getElementById('buy').onclick = document.getElementById('buy2').onclick = function () {
      var m = Math.max(1, q);
      openSheet(m > 1 ? { n: x.n, p: x.p * m, save: lineCalc(x, m).save, c: x.c, lines: [{ n: x.n, q: m, p: x.p }], removeId: x.id } : { n: x.n, p: x.p, save: x.save || 0, c: x.c, removeId: x.id });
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
  var timer, vTimer, PEND = 'muPending', LAST = 'muLast', HIST = 'muHistory';
  var DEMO = !(window.MU && window.MU.modo === 'produccion'); // en producción el pago SOLO lo confirma el servidor (webhook firmado)
  function readLS(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function saveHist(o) {
    if (!o || !o.id) return;
    var h = (readLS(HIST) || []).filter(function (x) { return x && x.id !== o.id; });
    h.unshift({ id: o.id, created: o.created, total: o.total, state: o.state });
    writeLS2(HIST, h.slice(0, 15));
  }
  function writeLS(k, o) { try { if (o) localStorage.setItem(k, JSON.stringify(o)); else localStorage.removeItem(k); } catch (e) {} if (o && (k === PEND || k === LAST)) { saveHist(o); sync(o); } }
  // Envío del pedido a la base de datos (hoja + calendario). Solo si config.js trae "endpoint"; vacío = no se envía nada.
  var OUTBOX = 'muOutbox', sent = {}, flushChain = Promise.resolve();
  function sync(o) {
    var M = window.MU || {}; if (!M.endpoint || !o || !o.d || sent[o.id + o.state]) return;
    if (!DEMO && o.state === 'confirmed') return; // el pago real lo confirma el servidor, nunca la página
    sent[o.id + o.state] = 1;
    var q = readLS(OUTBOX) || [];
    q.push({ k: M.clave || '', id: o.id, creado: o.created, estado: o.state, tel: '+' + o.cc + o.d, total: o.total, ahorro: o.save || 0, lineas: o.lines.map(function (l) { return { n: l.n, q: l.q, p: l.p }; }), demo: DEMO, enviado: Date.now() });
    writeLS2(OUTBOX, q.slice(-20)); flush();
  }
  function writeLS2(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function flush() {
    var M = window.MU || {}, q = readLS(OUTBOX) || []; if (!M.endpoint || !q.length || flush.busy) return flushChain;
    flush.busy = 1; var it = q[0];
    flushChain = fetch(M.endpoint, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(it), keepalive: true })
      .then(function () { var cur = readLS(OUTBOX) || []; cur.shift(); writeLS2(OUTBOX, cur); flush.busy = 0; if (cur.length) return flush(); })
      .catch(function () { flush.busy = 0; });
    return flushChain;
  }
  window.addEventListener('online', flush); setTimeout(flush, 1500);
  function setPend(o) { writeLS(PEND, o); paintPend(); }
  function getPend() {
    var o = readLS(PEND); if (!o) return null;
    if (o.state === 'pending' && Date.now() > o.expires) { o.state = 'expired'; writeLS(LAST, o); writeLS(PEND, null); return null; }
    return o;
  }
  function mask(cc, d) { return '+' + cc + ' ' + d.charAt(0) + new Array(Math.max(0, d.length - 3)).join('•') + d.slice(-2); }
  function paintPend() {
    var el = document.getElementById('pend'), o = getPend();
    if (!el) { el = document.createElement('div'); el.id = 'pend'; el.className = 'pend'; el.setAttribute('role', 'status'); var m = document.getElementById('app'); m.parentNode.insertBefore(el, m); }
    if (!o) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '<span>' + (o.state === 'verifying' ? 'Estamos verificando tu pago de <b>' + bs(o.total) + '</b>.' : 'Tienes un pedido pendiente de <b>' + bs(o.total) + '</b>.') + '</span>' +
      '<span class="pa"><button type="button" class="btn primary" id="pgo">' + (o.state === 'verifying' ? 'Ver estado' : 'Continuar pago') + '</button>' + (o.state === 'pending' ? '<button type="button" class="linkb" id="pno">Cancelar pedido</button>' : '') + '</span>';
    document.getElementById('pgo').onclick = function () { openSheet({ resume: true }); };
    var pn = document.getElementById('pno'); if (pn) pn.onclick = function () { if (confirm('¿Cancelar el pedido ' + o.id + '?')) { o.state = 'cancelled'; writeLS(LAST, o); setPend(null); } };
  }
  function qrFile(o) {
    var svg = qrSvg(o.qs).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('shape-rendering', 'style="background:#fff" shape-rendering');
    svg = svg.replace('viewBox="0 0 25 25"', 'viewBox="-2 -2 29 29"').replace(/(<svg[^>]*>)/, '$1<rect x="-2" y="-2" width="29" height="29" fill="#fff"/>');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); a.download = 'qr-ejemplo-' + o.id + '.svg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  // Guardar el QR real: en móvil abre el menú de compartir (Guardar imagen); si no existe, descarga y explica cómo guardarlo a mano.
  function saveQr(src, o, hint) {
    var name = 'qr-mirauno-' + o.id + '.png';
    function manual() { hint.textContent = 'Si no se guardó, mantén presionado el QR y elige «Guardar imagen».'; hint.hidden = false; }
    fetch(src).then(function (r) { return r.blob(); }).then(function (b) {
      var f = new File([b], name, { type: b.type || 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(function (e) { if (!e || e.name !== 'AbortError') manual(); });
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); manual();
    }).catch(manual);
  }
  var paises = [['591', '🇧🇴', 'Bolivia'], ['54', '🇦🇷', 'Argentina'], ['55', '🇧🇷', 'Brasil'], ['56', '🇨🇱', 'Chile'], ['57', '🇨🇴', 'Colombia'], ['593', '🇪🇨', 'Ecuador'], ['34', '🇪🇸', 'España'], ['1', '🇺🇸', 'Estados Unidos / Canadá'], ['52', '🇲🇽', 'México'], ['595', '🇵🇾', 'Paraguay'], ['51', '🇵🇪', 'Perú'], ['598', '🇺🇾', 'Uruguay'], ['58', '🇻🇪', 'Venezuela']];
  function cpyBtn(id) { return ' <button type="button" class="cpy" data-copy="' + id + '" aria-label="Copiar número de orden ' + id + '">Copiar</button>'; }
  function copyText(t, done) {
    function fb() { var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); done(ok); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { done(true); }, fb); else fb();
  }
  sheet.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.cpy'); if (!b) return;
    copyText(b.dataset.copy, function (ok) { b.textContent = ok ? 'Copiado ✓' : 'Mantén para copiar'; setTimeout(function () { if (b.isConnected) b.textContent = 'Copiar'; }, 1800); });
  });
  function openSheet(x) {
    var wa = (window.MU && window.MU.whatsapp) || '', o = null, cc = '591', dig = '';
    var pend = getPend();
    var lines = x.lines || [{ n: x.n, q: 1, p: x.p }], sig = JSON.stringify(lines) + '|' + x.p;
    function dots(i) { return '<div class="dots" aria-hidden="true">' + [0, 1, 2].map(function (k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('') + '</div>'; }
    function shell(i, body) { return '<div class="shin"><button class="x" type="button" aria-label="Cerrar" id="sx">×</button>' + dots(i) + body + '</div>'; }
    function pais(c) { for (var i = 0; i < paises.length; i++) if (paises[i][0] === c) return paises[i]; return paises[0]; }
    function fmt(c, d) { return '+' + c + ' ' + (c === '591' && d.length === 8 ? d.slice(0, 4) + ' ' + d.slice(4) : d); }
    function limpia(v) { var d = v.replace(/\D/g, ''); if (d.indexOf(cc) === 0 && d.length >= cc.length + (cc === '591' ? 8 : 7)) d = d.slice(cc.length); return d; }
    function okNum(d) { return cc === '591' ? /^[67]\d{7}$/.test(d) : d.length >= 6 && d.length <= 12; }
    function olines(L) { return '<ul class="olines">' + L.map(function (l) { return '<li><span>' + l.q + '× ' + esc(l.n) + '</span><b>' + bs(l.p * l.q) + '</b></li>'; }).join('') + '</ul>'; }
    function bind() { var b = document.getElementById('sx'); if (b) b.onclick = function () { sheet.close(); }; }
    function stop() { clearInterval(timer); clearTimeout(vTimer); }
    // Paso 1 · Tus datos
    // Los datos del Paso 1 se guardan al escribir: si el navegador interno de TikTok/Instagram se recarga o se abre una pestaña nueva, no se pierden.
    function readDraft() { var r = null; [sessionStorage, localStorage].forEach(function (st) { try { if (!r) r = JSON.parse(st.getItem('muDraft') || 'null'); } catch (e) {} }); return r; }
    function saveDraft(dr) { var j = dr ? JSON.stringify(dr) : null; [sessionStorage, localStorage].forEach(function (st) { try { if (j) st.setItem('muDraft', j); else st.removeItem('muDraft'); } catch (e) {} }); }
    function s1(prev) {
      stop();
      var dr = (!o && !prev) ? readDraft() : null; if (dr && dr.cc) cc = dr.cc;
      var total = o ? o.total : x.p, save = o ? o.save : (x.save || 0);
      sheet.innerHTML = shell(0, '<p class="eyebrow">Paso 1 de 3 · Tus datos</p><h3 id="shTitle">¿A dónde te enviamos el acceso?</h3>' +
        '<label for="num" class="lbl">Número de WhatsApp</label><div class="numrow"><div class="cc"><span class="ccv" id="ccv" aria-hidden="true"></span><select id="ccsel" aria-label="País del número">' + paises.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === cc ? ' selected' : '') + '>' + p[1] + ' ' + p[2] + ' (+' + p[0] + ')</option>'; }).join('') + '</select></div><input id="num" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="7XXXXXXX" aria-describedby="numErr"></div><p class="err" id="numErr" role="alert" hidden></p>' +
        '<div class="osum"><p class="k">Tu pedido</p>' + olines(o ? o.lines : lines) + '<p class="ototal"><span>Total</span><b>' + bs(total) + '</b></p>' + (save ? '<p class="osave">Ahorras ' + bs(save) + '</p>' : '') + '</div>' +
        '<label class="terms"><input type="checkbox" id="terms"' + (o ? ' checked' : '') + '> <span>Acepto los <a href="#/info/terminos" target="_blank" rel="noopener">términos y la privacidad</a>' + (PILOTO ? ' (borrador)' : '') + '.</span></label><p class="err" id="tErr" role="alert" hidden>Acepta los términos para continuar.</p>' +
        '<button class="btn primary xl" type="button" id="send">Continuar al pago</button>');
      bind(); var n = document.getElementById('num'); if (typeof prev === 'string' && prev) n.value = prev; else if (dr) { n.value = dr.d || ''; if (dr.t) document.getElementById('terms').checked = true; }
      var sel = document.getElementById('ccsel'), cv = document.getElementById('ccv');
      var upd = function () { cc = sel.value; var p = pais(cc); cv.textContent = p[1] + ' +' + p[0]; n.placeholder = cc === '591' ? '7XXXXXXX' : 'Tu número'; n.setAttribute('aria-invalid', 'false'); document.getElementById('numErr').hidden = true; };
      sel.onchange = function () { upd(); n.focus(); }; upd(); n.focus();
      var keep = function () { saveDraft({ cc: cc, d: n.value, t: document.getElementById('terms').checked }); };
      n.addEventListener('input', keep); document.getElementById('terms').addEventListener('change', keep); sel.addEventListener('change', keep);
      var go = function () {
        var d = limpia(n.value), er = document.getElementById('numErr'), te = document.getElementById('tErr');
        if (!okNum(d)) { er.textContent = cc === '591' ? 'Escribe los 8 dígitos de tu número boliviano (empieza con 6 o 7).' : 'Revisa tu número: escríbelo sin el código de país.'; er.hidden = false; n.setAttribute('aria-invalid', 'true'); n.focus(); return; }
        if (!document.getElementById('terms').checked) { te.hidden = false; document.getElementById('terms').focus(); return; }
        s1c(d);
      };
      document.getElementById('send').onclick = go; n.onkeydown = function (e) { if (e.key === 'Enter') go(); };
    }
    function s1c(d) {
      sheet.innerHTML = shell(0, '<p class="eyebrow">Paso 1 de 3 · Confirma tu número</p><h3 id="shTitle">¿Es correcto este número?</h3>' +
        '<p class="bignum mono">' + fmt(cc, d) + '</p><p class="muted small">Te enviaremos el acceso a este WhatsApp. Revisa bien cada dígito.</p>' +
        '<button class="btn primary xl" type="button" id="yes">Sí, es mi número</button><button class="btn ghost xl" type="button" id="no">Corregir</button>');
      bind(); document.getElementById('no').onclick = function () { s1(d); };
      document.getElementById('yes').onclick = function () {
        if (!o) { // un solo pedido por compra: se crea aquí y se guarda para poder retomarlo
          var save = x.save || 0, id = 'MU-' + (1000 + Math.floor(Math.random() * 9000));
          o = { id: id, lines: lines, total: x.p, save: save, sig: sig, fromCart: !!x.fromCart, removeId: x.removeId || '', created: Date.now(), expires: Date.now() + 1800000, state: 'pending', qs: id.charCodeAt(3) * 131 + x.p * 17 + id.charCodeAt(5) };
        }
        o.cc = cc; o.d = d; saveDraft(null); setPend(o); s0();
      };
      document.getElementById('yes').focus();
    }
    // Comprobante: se reduce en el navegador (JPEG ~100 KB) y solo se envía en producción.
    var proof = null;
    function shrink(file, cb) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var r = Math.min(1, 1100 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        var cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        try { cb(c.toDataURL('image/jpeg', 0.72)); } catch (e) { cb(null); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); cb(null); };
      img.src = url;
    }
    function sendProof(ord, data) {
      var M = window.MU || {}; if (DEMO || !M.endpoint) return;
      var body = JSON.stringify({ accion: 'comprobante', k: M.clave, id: ord.id, creado: ord.created, img: data });
      var n = 0; (function go() { n++; fetch(M.endpoint, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, keepalive: false }).catch(function () { if (n < 4) setTimeout(go, 5000 * n); }); })();
    }
    // Paso 2 · Pago con QR
    function s0() {
      stop(); if (!o) return s1('');
      var QR = (window.MU && window.MU.qr) || {}, realQr = QR[o.total] || QR.generico || '';
      var touch = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 700;
      var tm = function () { var l = Math.max(0, Math.round((o.expires - Date.now()) / 1000)); return ('0' + Math.floor(l / 60)).slice(-2) + ':' + ('0' + l % 60).slice(-2); };
      sheet.innerHTML = shell(1, '<p class="eyebrow">Paso 2 de 3 · Pago con QR</p><h3 id="shTitle">Paga ' + bs(o.total) + '</h3>' + olines(o.lines) +
        '<div class="qrwrap"><div class="qrcol"><div class="qr"' + (realQr ? '>' + '<img src="' + esc(realQr) + '" alt="Código QR para pagar ' + bs(o.total) + '" width="220" height="220">' : ' role="img" aria-label="Código QR de ejemplo para pagar ' + bs(o.total) + '. Es de prueba y no cobra nada.">' + qrSvg(o.qs)) + '</div><button type="button" class="btn ghost" id="dlqr">Guardar QR</button><p class="qhint" id="qhint" role="status" hidden></p></div><div><p class="k">Monto exacto</p><p class="pamt">' + bs(o.total) + '</p><p class="k">Orden <span class="mono">' + o.id + '</span>' + cpyBtn(o.id) + '</p><p class="k">Vence en <b class="mono" id="tm" role="timer" aria-live="off">' + tm() + '</b></p></div></div>' +
        '<p class="k" style="margin:10px 0 0">Acceso a: <b class="mono">' + mask(o.cc, o.d) + '</b> <button type="button" class="linkb" id="editn">Editar número</button></p>' +
        '<ol class="howpay">' + (touch ? '<li>Toca «Guardar QR» para tenerlo en tu galería.</li><li>En tu banco elige pagar con QR, sube esa imagen y revisa que el monto sea ' + bs(o.total) + '.</li>' : '<li>Abre la app de tu banco y elige pagar con QR.</li><li>Escanea el código y revisa que el monto sea ' + bs(o.total) + '.</li>') + '<li>Sube la captura de tu comprobante y toca «Ya pagué».</li></ol>' +
        (realQr ? '' : '<p class="demo">Piloto: este QR es de ejemplo y no cobra nada.</p>') +
        '<div class="proof"><p class="k"><b>Comprobante de pago</b> (captura de pantalla)</p><label class="pfile" for="pfile"><input id="pfile" type="file" accept="image/*,.heic,.heif"><span id="pname">Elegir imagen…</span></label><img id="pprev" alt="Vista previa del comprobante" width="120" hidden><p class="perr" id="perr" role="alert"></p></div>' +
        '<button class="btn primary xl" type="button" id="paid" disabled>Ya pagué</button>');
      bind();
      timer = setInterval(function () { var t = document.getElementById('tm'); if (!t) return clearInterval(timer); if (Date.now() >= o.expires) { stop(); sExp(); return; } t.textContent = tm(); }, 1000);
      var pf = document.getElementById('pfile'), pb = document.getElementById('paid'), pv = document.getElementById('pprev'), pe = document.getElementById('perr'), pn = document.getElementById('pname');
      function showProof() { if (proof && proof.id === o.id) { pv.src = proof.data; pv.hidden = false; pn.textContent = 'Cambiar imagen'; pb.disabled = false; } }
      showProof();
      pf.onchange = function () {
        var f = pf.files && pf.files[0]; pe.textContent = ''; if (!f) return;
        var kind = f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? 'pdf' : (/^image\//.test(f.type) || (!f.type && /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name))) ? 'img' : '';
        if (kind === 'pdf') { pe.textContent = 'Eso es un PDF. Sube una captura de pantalla de tu comprobante (imagen), no el PDF.'; return; }
        if (!kind) { pe.textContent = 'Elige una imagen (captura o foto).'; return; }
        if (f.size > 15 * 1024 * 1024) { pe.textContent = 'La imagen pesa demasiado. Prueba con una captura de pantalla.'; return; }
        pn.textContent = 'Procesando…';
        shrink(f, function (d) {
          if (!d) { pn.textContent = 'Elegir imagen…'; pe.textContent = 'No pudimos leer esa imagen. Toma una captura de pantalla de tu comprobante y súbela.'; return; }
          proof = { id: o.id, data: d }; showProof();
        });
      };
      pb.onclick = function () {
        if (!(proof && proof.id === o.id)) return;
        var imgData = proof.data;
        o.state = 'verifying';
        setPend(o);
        flushChain.then(function () { sendProof(o, imgData); });
        s3();
      };
      document.getElementById('dlqr').onclick = function () { if (realQr) saveQr(realQr, o, document.getElementById('qhint')); else qrFile(o); };
      document.getElementById('editn').onclick = function () { cc = o.cc; s1(o.d); };
    }
    function sExp() {
      var old = o; old.state = 'expired'; writeLS(LAST, old); setPend(null);
      sheet.innerHTML = shell(1, '<p class="eyebrow">Orden vencida</p><h3 id="shTitle">Esta orden venció</h3><p class="muted">Pasaron 30 minutos y el QR ya no vale. No se cobró nada. Genera una orden nueva con los mismos productos.</p>' +
        '<button class="btn primary xl" type="button" id="renew">Generar orden nueva</button><button class="btn ghost xl" type="button" id="expx">Cerrar</button>');
      bind(); document.getElementById('expx').onclick = function () { sheet.close(); };
      document.getElementById('renew').onclick = function () { var c0 = old.cc, d0 = old.d; x = { p: old.total, save: old.save, lines: old.lines, fromCart: old.fromCart, removeId: old.removeId }; lines = old.lines; sig = old.sig; o = null; cc = c0; s1(d0); };
    }
    // Paso 3 · Verificación y entrega. En producción solo el servidor confirma; aquí es una simulación marcada.
    function s3() {
      stop();
      sheet.innerHTML = shell(2, '<p class="eyebrow">Paso 3 de 3 · Verificación</p><h3 id="shTitle">Verificando tu pago…</h3><div class="spin" aria-hidden="true"></div><p class="muted">Orden <b class="mono">' + o.id + '</b>' + cpyBtn(o.id) + ' · ' + bs(o.total) + '.</p>' +
        (DEMO ? '<p class="demo">Piloto: la verificación es una simulación. No se cobró nada.</p>' : '<p class="muted small">Esperamos la confirmación del banco. Puedes cerrar esta ventana: te avisamos por WhatsApp.</p>'));
      bind();
      if (!DEMO) { poll(); return; }
      var sim = /[?&]sim=(\w+)/.exec(location.search); sim = sim ? sim[1] : 'confirmado';
      vTimer = setTimeout(function () { if (!sheet.open) return; if (sim === 'rechazado') sRej(); else s2(); }, 2600);
    }
    // Producción: pregunta al servidor cada 4 s si el pedido ya cambió de estado.
    function poll() {
      var M = window.MU || {}; if (!M.endpoint) return;
      vTimer = setTimeout(function () {
        if (!sheet.open) return;
        if (Date.now() > o.expires + 600000) return sExp();
        fetch(M.endpoint + '?id=' + encodeURIComponent(o.id) + '&t=' + o.created).then(function (r) { return r.json(); }).then(function (j) {
          var st = j && j.estado;
          if (st === 'Entregado') s2(false);
          else if (st === 'Pagado' || st === 'Sin stock') s2(true);   // sin entrega automática confirmada: el comprador puede abrir WhatsApp con su orden
          else if (st === 'Rechazado') sRej();
          else if (st === 'Vencido') sExp();
          else if (st === 'Cancelado') sCan();
          else poll();
        }).catch(poll);
      }, 4000);
    }
    function sCan() {
      var old = o; old.state = 'cancelled'; writeLS(LAST, old); setPend(null);
      sheet.innerHTML = shell(2, '<p class="eyebrow">Orden cancelada</p><h3 id="shTitle">Esta orden fue cancelada</h3><p class="muted">Orden <b class="mono">' + old.id + '</b>. Si ya habías realizado el pago, escríbenos desde la sección de contacto con tu número de orden.</p>' +
        '<button class="btn primary xl" type="button" id="cagn">Crear orden nueva</button><button class="btn ghost xl" type="button" id="canx">Cerrar</button>');
      bind(); document.getElementById('canx').onclick = function () { sheet.close(); };
      document.getElementById('cagn').onclick = function () { var c0 = old.cc, d0 = old.d; x = { p: old.total, save: old.save, lines: old.lines, fromCart: old.fromCart, removeId: old.removeId }; lines = old.lines; sig = old.sig; o = null; cc = c0; s1(d0); };
    }
    function sRej() {
      o.state = 'rejected'; setPend(o);
      sheet.innerHTML = shell(2, '<p class="eyebrow">Pago no confirmado</p><h3 id="shTitle">No pudimos confirmar tu pago</h3><p class="muted">Orden <b class="mono">' + o.id + '</b>. Si ya pagaste, escríbenos con este número de orden desde la sección de contacto. Si no, puedes volver al QR.</p>' +
        '<button class="btn primary xl" type="button" id="retry">Volver al QR</button>');
      bind(); document.getElementById('retry').onclick = function () { o.state = 'pending'; setPend(o); s0(); };
    }
    function s2(manualDelay) {
      var auto = !DEMO && !!(window.MU && window.MU.endpoint);
      var href = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent('Hola, pagué mi orden ' + o.id + ': ' + o.lines.map(function (l) { return l.q + '× ' + l.n; }).join(', ') + ' (' + bs(o.total) + '). Mi número: +' + o.cc + o.d) : '';
      var copy = auto
        ? (manualDelay
          ? 'Recibimos tu pago (orden ' + o.id + '). Te enviamos el acceso por WhatsApp en unos minutos.' + (wa ? ' Si quieres, escríbenos tú primero con el botón: ya lleva tu número de orden.' : ' Si tienes dudas, escríbenos con tu número de orden.')
          : 'Recibimos tu pago. Orden ' + o.id + '. Te enviamos el acceso por WhatsApp a tu número; si en unos minutos no llega, escríbenos con tu número de orden.')
        : (wa
          ? 'Orden ' + o.id + '. Abre WhatsApp para enviarnos tu comprobante y recibir el acceso.'
          : 'Orden ' + o.id + ' de práctica. El WhatsApp de la tienda está en activación, así que todavía no se envía ningún acceso ni se cobra nada.');
      sheet.innerHTML = shell(2, '<div class="okb" aria-hidden="true"><i class="okr"></i><i class="okr r2"></i><svg viewBox="0 0 52 52"><circle class="okf" cx="26" cy="26" r="26"/><path d="M15 27.5l8 8 15-17"/></svg></div><p class="eyebrow">Paso 3 de 3 · Listo</p><h3 id="shTitle">' + (auto ? '¡Pago recibido!' : '¡Pedido recibido!') + '</h3><p class="muted">' + copy + '</p>' +
        (wa && (!auto || manualDelay) ? '<a class="btn primary xl" href="' + href + '" target="_blank" rel="noopener">Abrir WhatsApp</a>' : '') +
        '<p class="muted small" style="margin:12px 0 0">Número para el acceso: <b class="mono">' + fmt(o.cc, o.d) + '</b></p>' +
        '<p class="muted small" style="margin:10px 0 0">Seguimiento: <b class="mono">' + o.id + '</b>' + cpyBtn(o.id) + '. Si el número quedó mal, escríbenos desde la sección de contacto con tu orden y lo cambiamos manualmente.</p>' +
        '<a class="btn ghost xl" href="#/" id="again">Comprar otro servicio</a>');
      bind(); document.getElementById('again').onclick = function () { sheet.close(); };
      o.state = 'confirmed'; writeLS(LAST, o); setPend(null);
      if (o.fromCart) { cart = []; saveCart(); } else if (o.removeId) { cart = cart.filter(function (c) { return c.id !== o.removeId; }); saveCart(); }
      var sh = sheet.querySelector('.shin'); if (sh) { sh.classList.add('done'); if (navigator.vibrate && !calm.matches) navigator.vibrate(14); }
    }
    function sConf() {
      sheet.innerHTML = shell(0, '<p class="eyebrow">Ya tienes un pedido</p><h3 id="shTitle">Tienes un pedido pendiente de ' + bs(pend.total) + '</h3><p class="muted">Para no duplicar pedidos, continúa el que ya empezaste o cancélalo para crear uno nuevo.</p>' +
        '<button class="btn primary xl" type="button" id="cont">Continuar el pedido pendiente</button><button class="btn ghost xl" type="button" id="cnew">Cancelar ese y crear uno nuevo</button>');
      bind(); document.getElementById('cont').onclick = function () { o = pend; cc = o.cc; (o.state === 'verifying' ? s3 : s0)(); };
      document.getElementById('cnew').onclick = function () { pend.state = 'cancelled'; writeLS(LAST, pend); setPend(null); pend = null; s1(''); };
    }
    if (x.resume) { if (!pend) { return; } o = pend; cc = o.cc; if (o.state === 'verifying') s3(); else s0(); }
    else if (pend) { if (pend.sig === sig) { o = pend; cc = o.cc; if (o.state === 'verifying') s3(); else s0(); } else sConf(); }
    else s1('');
    if (!sheet.open) sheet.showModal();
  }
  sheet.addEventListener('close', function () { clearInterval(timer); clearTimeout(vTimer); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });


  /* ---------- Interacción: tarjetas con inclinación (solo puntero fino) ---------- */
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine && !calm.matches) {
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
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#m3d') && logoInst) logoInst.replay(); });
  /* Páginas de confianza e información */
  var STATES = { pending: 'Pendiente de pago', verifying: 'Verificando el pago', confirmed: PILOTO ? 'Confirmado (simulado en el piloto)' : 'Pago confirmado', rejected: 'Pago no confirmado', expired: 'Vencida', cancelled: 'Cancelada' };
  function info(slug) {
    var I = window.INFO, al = I && I.alias && I.alias[slug]; if (al !== undefined) { location.replace(al ? '#/info/' + al : '#/'); return; }
    var pg = I && I.pages[slug]; document.body.dataset.page = 'info';
    if (!pg) { app.innerHTML = '<div class="wrap sec"><h1 class="h1s">No encontramos esa página</h1><p><a class="btn" href="#/">Volver a la tienda</a></p></div>'; return; }
    var nav = I.order.map(function (k) { return '<a href="#/info/' + k + '"' + (k === slug ? ' aria-current="page"' : '') + '>' + esc(I.pages[k].t.replace(' (borrador)', '')) + '</a>'; }).join('');
    var body = pg.track
      ? '<form id="trk" class="trk"><label for="trkid" class="lbl">Número de orden</label><div class="trkrow"><input id="trkid" placeholder="MU-1234" autocomplete="off" autocapitalize="characters"><button class="btn primary" type="submit">Consultar</button></div></form><div id="trkout" role="status" aria-live="polite"></div><p class="muted small">Consulta desde el mismo navegador donde hiciste el pedido; si el servidor está conectado, actualiza el estado en tiempo real.</p>'
      : pg.body.map(function (b) { return '<h2 class="ih">' + esc(b[0]) + '</h2><p>' + esc(b[1]) + '</p>'; }).join('');
    app.innerHTML = '<div class="wrap pg info"><nav class="crumb" aria-label="Ruta"><a href="#/">Tienda</a> <span>›</span> <b>' + esc(pg.t) + '</b></nav><div class="igrid"><nav class="inav" aria-label="Información">' + nav + '</nav><article><h1 class="h1s">' + esc(pg.t) + '</h1>' + body + '<p><a class="btn ghost" href="#contacto" data-go="contacto">Contactar por WhatsApp</a></p></article></div></div>' + contacto();
    document.title = pg.t.replace(' (borrador)', '') + ' · MiraUno';
    var f = document.getElementById('trk'); if (f) f.onsubmit = function (e) {
      e.preventDefault(); var id = document.getElementById('trkid').value.trim().toUpperCase(), out = document.getElementById('trkout'), found = null;
      [readLS(PEND), readLS(LAST)].concat(readLS(HIST) || []).forEach(function (o) { if (!found && o && o.id === id) found = o; });
      if (!found) { out.innerHTML = '<p class="muted">No encontramos ese pedido en este dispositivo. Si pagaste, escríbenos con tu número de orden.</p>'; return; }
      var renderTrk = function (label) { out.innerHTML = '<p class="trkok"><b class="mono">' + esc(found.id) + '</b> · ' + bs(found.total) + ' · <b>' + esc(label) + '</b></p>'; };
      renderTrk(STATES[found.state] || found.state);
      var M = window.MU || {};
      if (M.endpoint && found.created) {
        fetch(M.endpoint + '?id=' + encodeURIComponent(found.id) + '&t=' + found.created).then(function (r) { return r.json(); }).then(function (j) {
          if (j && j.estado) renderTrk(j.estado === 'Sin stock' ? 'Pago recibido (preparando entrega manual)' : j.estado);
        }).catch(function () {});
      }
    };
  }
  /* Código de Netflix: el cliente da su número + el PIN de su perfil; el servidor lee el correo y devuelve solo 4 dígitos */
  function codigo() {
    var M = window.MU || {}, cc = '591', timer = null, run = 0, shown = null;
    try { cc = localStorage.getItem('muCC') || '591'; } catch (e) {}
    function pais(c) { for (var i = 0; i < paises.length; i++) if (paises[i][0] === c) return paises[i]; return paises[0]; }
    app.innerHTML = '<div class="wrap pg info"><nav class="crumb" aria-label="Ruta"><a href="#/">Tienda</a> <span>›</span> <b>Código de Netflix</b></nav><article class="cod">' +
      '<h1 class="h1s">Código de Netflix</h1><p class="muted">Si Netflix te pide un código de 4 dígitos para entrar, sácalo aquí. Funciona las 24 horas.</p>' +
      '<form id="cform" novalidate><label for="cnum" class="lbl">Tu número de WhatsApp (el de tu compra)</label><div class="numrow"><div class="cc"><span class="ccv" id="cccv" aria-hidden="true"></span><select id="ccsel2" aria-label="País del número">' + paises.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === cc ? ' selected' : '') + '>' + p[1] + ' ' + p[2] + ' (+' + p[0] + ')</option>'; }).join('') + '</select></div><input id="cnum" type="tel" inputmode="tel" autocomplete="tel-national"></div>' +
      '<label for="cpin" class="lbl cpl">PIN de tu perfil (4 dígitos, está en tu mensaje de acceso)</label><input id="cpin" class="cpin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="0000">' +
      '<p class="err" id="cerr" role="alert" hidden></p><button class="btn primary xl" type="submit" id="cgo">Obtener mi código</button></form>' +
      '<div id="cout" role="status" aria-live="polite"></div></article></div>' + contacto();
    document.title = 'Código de Netflix · MiraUno';
    var num = document.getElementById('cnum'), pin = document.getElementById('cpin'), sel = document.getElementById('ccsel2'), cv = document.getElementById('cccv'), out = document.getElementById('cout'), err = document.getElementById('cerr'), go = document.getElementById('cgo');
    function upd() { cc = sel.value; var p = pais(cc); cv.textContent = p[1] + ' +' + p[0]; num.placeholder = cc === '591' ? '7XXXXXXX' : 'Tu número'; try { localStorage.setItem('muCC', cc); } catch (e) {} }
    sel.onchange = function () { upd(); num.focus(); }; upd();
    pin.addEventListener('input', function () { pin.value = pin.value.replace(/\D/g, '').slice(0, 4); });
    function alive() { return !!document.getElementById('cout'); }
    function say(h) { out.innerHTML = h; }
    function bad(m) { err.textContent = m; err.hidden = false; }
    function digits() { var d = num.value.replace(/\D/g, ''); if (d.indexOf(cc) === 0 && d.length >= cc.length + (cc === '591' ? 8 : 7)) d = d.slice(cc.length); return d; }
    function ask(desde) {
      return fetch(M.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ accion: 'codigo', k: M.clave, tel: cc + digits(), pin: pin.value, desde: desde || 0 }) }).then(function (r) { return r.json(); });
    }
    function wa(txt) { return M.whatsapp ? ' <a href="https://wa.me/' + M.whatsapp + '?text=' + encodeURIComponent(txt) + '" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>.' : ''; }
    function fail(m) {
      var t = {
        'no-encontrado': 'No encontramos ese número con ese PIN. Revisa que sea el número con el que compraste y el PIN de tu mensaje de acceso.',
        'vencido': 'Tu acceso de 30 días ya terminó, por eso no podemos darte el código. <a href="#/">Renueva tu plan en la tienda</a>.' + wa('Hola, quiero renovar mi acceso'),
        'limite': 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
        'datos': 'Revisa tu número y tu PIN de 4 dígitos.'
      }[m] || ('No pudimos revisar ahora. Prueba otra vez en un momento.' + wa('Hola, no me sale mi código de Netflix'));
      say('<p class="err" role="alert">' + t + '</p>');
    }
    function showCode(r) {
      var t0 = Date.now(); shown = r;
      function paint() {
        if (!alive()) return;
        var mins = r.min + Math.floor((Date.now() - t0) / 60000);
        say('<div class="codres"><p class="muted small">Tu código de Netflix</p><p class="codnum" aria-label="Código ' + r.codigo.split('').join(' ') + '">' + r.codigo + '</p>' +
          '<p class="muted small">' + (mins >= 15 ? 'Este código ya venció. Pide uno nuevo en Netflix y búscalo otra vez.' : 'Recibido hace ' + (mins < 1 ? 'menos de 1' : mins) + ' min (dura 15 min)') + '</p>' +
          '<div class="codbt"><button class="btn primary" type="button" id="ccopy">Copiar código</button><button class="btn ghost" type="button" id="cnew">Pedí otro código, buscar nuevo</button></div></div>');
        document.getElementById('ccopy').onclick = function () { var b = this; copyText(r.codigo, function () { b.textContent = 'Copiado ✓'; setTimeout(function () { if (b.isConnected) b.textContent = 'Copiar código'; }, 1800); }); };
        document.getElementById('cnew').onclick = function () { start(r.t ? r.t + 1000 : Date.now()); };
      }
      paint(); clearInterval(timer); timer = setInterval(function () { if (!alive()) clearInterval(timer); else paint(); }, 30000);
    }
    function start(desde) {
      var me = ++run, n = 0; clearInterval(timer); err.hidden = true; go.disabled = true;
      (function step() {
        if (!alive() || me !== run) return;
        n++;
        say('<p class="cwait"><span class="spin" aria-hidden="true"></span> Esperando el correo de Netflix…' + (n > 1 ? ' <small>(intento ' + n + ' de 8)</small>' : '') + '</p>');
        ask(desde).then(function (r) {
          if (!alive() || me !== run) return;
          if (r && r.ok && r.estado === 'listo') { go.disabled = false; showCode(r); }
          else if (r && r.ok && r.estado === 'esperando') {
            if (n >= 8) { go.disabled = false; say('<p class="muted">Todavía no llegó el correo de Netflix. Asegúrate de haber pedido el código en Netflix y <button type="button" class="lnk" id="cagain">buscar de nuevo</button>.</p>'); document.getElementById('cagain').onclick = function () { start(desde); }; }
            else setTimeout(step, 4000);
          } else { go.disabled = false; fail(r && r.motivo); }
        }).catch(function () { if (alive() && me === run) { go.disabled = false; fail('fallo'); } });
      })();
    }
    document.getElementById('cform').onsubmit = function (e) {
      e.preventDefault(); err.hidden = true;
      var d = digits();
      if (!(cc === '591' ? /^[67]\d{7}$/.test(d) : d.length >= 6 && d.length <= 12)) { bad(cc === '591' ? 'Escribe los 8 dígitos de tu número boliviano (empieza con 6 o 7).' : 'Revisa tu número: escríbelo sin el código de país.'); num.focus(); return; }
      if (!/^\d{4}$/.test(pin.value)) { bad('El PIN tiene 4 dígitos.'); pin.focus(); return; }
      if (!M.endpoint) { fail('fallo'); return; }
      start(0);
    };
  }
  function footLinks() { var el = document.getElementById('flinks'), I = window.INFO; if (el && I) el.innerHTML = I.order.map(function (k) { return '<a href="#/info/' + k + '">' + esc(I.pages[k].t.replace(' (borrador)', '')) + '</a>'; }).join('') + '<a href="#/codigo">Código de Netflix</a>'; }
  function route() {
    var h = location.hash || '#/', m = h.match(/^#\/p\/([\w-]+)/), im = h.match(/^#\/info\/([\w-]+)/);
    document.title = 'MiraUno · Elige. Paga. Disfruta.';
    if (h.indexOf('#/codigo') === 0) codigo();
    else if (im) info(im[1]);
    else if (m) product(m[1]);
    else {
      var cm = h.match(/c=([^&]+)/); if (cm) state.cat = decodeURIComponent(cm[1]);
      home(state);
      if (!state.partial && !document.querySelector('#m3d .m3d-in')) mountLogo();
      if (h === '#faq') document.getElementById('faq').scrollIntoView();
    }
    if (h !== '#faq' && h.indexOf('#contacto') !== 0) window.scrollTo(0, 0);
    paintBar();
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.qs .qa'); if (!b) return; e.preventDefault(); var id = b.parentNode.dataset.id, a = b.dataset.a, f = b.parentNode.querySelector('[data-a=' + a + ']') === b;
    if (a === 'add') addToCart(id, 1, true);
    else { cart.forEach(function (l) { if (l.id === id) l.q--; }); cart = cart.filter(function (l) { return l.q > 0; }); saveCart(); }
    var nb = document.querySelector('.qs[data-id="' + id + '"] [data-a="' + a + '"]'); if (nb && !nb.disabled) nb.focus(); else { var any = document.querySelector('.qs[data-id="' + id + '"] .qa'); if (any) any.focus(); } });
  var cb = document.getElementById('cartBtn'); if (cb) cb.onclick = openCart; paintCount(); paintPend();
  var sk = document.querySelector('.skip');
  if (sk) sk.addEventListener('click', function (e) { e.preventDefault(); app.setAttribute('tabindex', '-1'); app.focus(); app.scrollIntoView(); });
  /* Buscador en vivo: espera 250 ms, sugerencias con teclado, botón de borrar */
  (function () {
    var q = document.getElementById('q'), form = document.getElementById('searchForm'), sg = document.getElementById('sugg'), clr = document.getElementById('qclr'), t, act = -1, items = [];
    function apply(v) {
      state.q = v; state.cat = 'Todo'; state.partial = true;
      if ((location.hash || '#/') === '#/' || location.hash === '' || location.hash === '#faq') { var hasHome = !!app.querySelector('.hero') && !!document.getElementById('catalogo'); if (hasHome) home(state); else { state.partial = false; route(); } }
      else { state.partial = false; location.hash = '#/'; }
    }
    function closeS() { sg.hidden = true; act = -1; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); }
    function openS() {
      var r = q.value.trim() ? searchAll(q.value) : null; items = r ? r.slice(0, 5) : [];
      if (!items.length) { closeS(); return; }
      sg.innerHTML = items.map(function (r, i) { return '<li role="option" id="sg' + i + '" data-id="' + r.x.id + '"><span>' + esc(r.x.n) + '</span><small>' + (r.x.combo ? 'Combo' : esc(r.x.cat)) + ' · ' + bs(r.x.p) + '</small></li>'; }).join('');
      sg.hidden = false; act = -1; q.setAttribute('aria-expanded', 'true');
    }
    function mark(i) { act = i; [].forEach.call(sg.children, function (li, k) { li.setAttribute('aria-selected', k === i); }); if (i > -1) q.setAttribute('aria-activedescendant', 'sg' + i); else q.removeAttribute('aria-activedescendant'); }
    q.addEventListener('input', function () { clr.hidden = !q.value; clearTimeout(t); t = setTimeout(function () { apply(q.value.trim()); openS(); }, 250); });
    q.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); if (sg.hidden) openS(); mark((act + 1) % items.length); }
      else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); mark((act - 1 + items.length) % items.length); }
      else if (e.key === 'Escape') { if (!sg.hidden) closeS(); else if (q.value) { q.value = ''; clr.hidden = true; apply(''); } }
      else if (e.key === 'Enter' && act > -1 && items[act]) { e.preventDefault(); var id = items[act].x.id; closeS(); location.hash = '#/p/' + id; }
    });
    sg.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    sg.addEventListener('click', function (e) { var li = e.target.closest('li'); if (li) { closeS(); location.hash = '#/p/' + li.dataset.id; } });
    q.addEventListener('blur', function () { setTimeout(closeS, 120); });
    form.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(t); closeS(); apply(q.value.trim()); var c = document.getElementById('catalogo'); if (c) c.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); q.blur(); });
    clr.addEventListener('click', function () { q.value = ''; clr.hidden = true; closeS(); apply(''); q.focus(); });
    document.addEventListener('click', function (e) { if (e.target.id === 'clrq') { q.value = ''; clr.hidden = true; apply(''); } });
  })();
  /* Botones del hero y enlaces internos: desplazamiento suave (si filtraste y tocas Ver combos, abre la pestaña Combos) */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-go]'); if (!a) return; e.preventDefault();
    var target = a.dataset.go, el = document.getElementById(target);
    if (!el && target === 'combos') {
      var qEl = document.getElementById('q'), clrEl = document.getElementById('qclr');
      if (qEl && qEl.value) { qEl.value = ''; if (clrEl) clrEl.hidden = true; }
      state.q = ''; state.cat = 'Combos'; state.partial = !!app.querySelector('.hero') && !!document.getElementById('catalogo');
      home(state);
      el = document.getElementById('catalogo');
    }
    if (el) el.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
  });
  footLinks(); route();
})();
