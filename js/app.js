(function () {
  'use strict';
  var P = window.PRODUCTS.filter(function (x) { return !x.oculto; }), C = window.COMBOS, L = window.LOGOS, DTO = window.DTO;
  var app = document.getElementById('app');
  var sheet = document.getElementById('sheet');
  // Una sola bandera: config.js → MU.modo. Fuera de "produccion" se muestran los avisos de piloto.
  var PILOTO = !(window.MU && window.MU.modo === 'produccion');
  var dbn = document.querySelector('.demo-banner'), fpl = document.getElementById('fpl') || document.querySelector('.foot .flogo .muted');
  if (PILOTO) { if (dbn) dbn.hidden = false; if (fpl) fpl.hidden = false; } else { if (dbn) dbn.remove(); if (fpl) fpl.remove(); }
  var byId = {}; P.forEach(function (x) { x.off = x.disponible === false; byId[x.id] = x; });

  // `pc` cuenta una sola vez y solo si va mezclado con otro servicio (2 Prime sueltos no bajan a Bs 10).
  function enCombo(its) { return its.reduce(function (a, x, i) { return a + (x.pc && its.indexOf(x) === i && its.some(function (y) { return y !== x; }) ? x.pc : x.p); }, 0) - DTO * (its.length - 1); }

  // Un combo se trata como un producto más (misma ficha y mismo pago). Si incluye un servicio no disponible, el combo también queda pausado.
  C.forEach(function (c) {
    var its = c.items.map(function (i) { return byId[i]; });
    var sum = its.reduce(function (a, x) { return a + x.p; }, 0);
    c.combo = true; c.cat = 'Combos'; c.sum = sum; c.p = enCombo(its); c.save = sum - c.p; c.its = its;
    c.off = c.disponible === false || its.some(function (i) { return i.off; });
    c.c = its[0].c; c.bg = [its[0].bg[0], '#0b0c0f']; c.sku = c.id + '-30d';
    c.inc = its.map(function (x) { return x.n + ' · 30 días' + (x.cat === 'Streaming' ? ' (1 pantalla a la vez)' : ''); });
    byId[c.id] = c;
  });

  // «Arma tu combo»: Bs DTO menos por cada servicio extra. El id guarda la selección (mc-netflix.disney) para que el carrito la recupere.
  function miCombo(ids) {
    var all = [], its = [], partes = [];   // all: una entrada por cuenta (máx. 5 de cada una y 10 en total)
    P.forEach(function (x) {
      var n = Math.min(5, ids.filter(function (i) { return i === x.id; }).length);
      if (!n || x.cat === 'IA' || x.off) return;
      its.push(x); partes.push((n > 1 ? n + '× ' : '') + x.n); while (n--) all.push(x);
    });
    if (all.length < 2 || all.length > 10) return null;
    var items = all.map(function (x) { return x.id; }), id = 'mc-' + items.join('.');
    if (byId[id]) return byId[id];
    var sum = all.reduce(function (a, x) { return a + x.p; }, 0), p = enCombo(all);
    var nombres = all.map(function (x) { return x.n; });
    return (byId[id] = { id: id, n: 'Mi combo (' + nombres.join(', ') + ')', items: items, combo: true, custom: true, cat: 'Combos', sum: sum, p: p, save: sum - p, its: its, off: false,
      c: its[0].c, bg: [its[0].bg[0], '#0b0c0f'], sku: id + '-30d', tag: partes.join(' + '), inc: all.map(function (x, i) { return x.n + (all[i - 1] === x || all[i + 1] === x ? ' (cuenta aparte)' : '') + ' · 30 días' + (x.cat === 'Streaming' ? ' (1 pantalla a la vez)' : ''); }) });
  }
  function revivir(l) { if (l && typeof l.id === 'string' && l.id.indexOf('mc-') === 0) miCombo(l.id.slice(3).split('.')); return l; }

  var esc = function (s) { return String(s).replace(/[&<>'"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[m]; }); };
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
  var SYN = { anime: 'crunchyroll', musica: 'spotify musica', edicion: 'capcut canva diseno edicion', editar: 'capcut canva edicion', video: 'capcut netflix hbo prime disney crunchyroll', peliculas: 'netflix disney hbo prime', series: 'netflix hbo prime disney', cine: 'combo cine', diseno: 'canva capcut diseno', maraton: 'combo maraton', max: 'hbo' };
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
  function recibe(x) { return x.recv ? x.recv : x.combo ? 'Todos los servicios del combo' : (x.cat === 'Streaming' ? 'Perfil compartido' : 'Acceso por 30 días'); }
  // Un servicio con varios planes es una sola tarjeta; el plan se elige en su ficha.
  function planesDe(x) { var b = x.de ? byId[x.de] : x; var v = b ? P.filter(function (p) { return p.de === b.id; }) : []; return v.length ? [b].concat(v).sort(function (a, c) { return a.p - c.p; }) : []; }
  var card = function (x) {
    var plan = !x.combo && planesDe(x).length ? x.plan : '';   // cada plan es su propia tarjeta, con etiqueta
    return '<div class="pcw' + (qtyOf(x.id) ? ' sel' : '') + (x.off ? ' is-soon' : '') + '" style="--c:' + x.c + '"><a class="pc" href="#/p/' + x.id + '" style="--c:' + x.c + '">' + art(x) +
      '<div class="pb"><h3>' + esc(x.n) + '</h3><p class="sub">' + esc(x.tag) + '</p>' +
      (x.off ? '<p class="soon">Agotado</p>' : (x.combo ? '<p class="save">Ahorras Bs ' + x.save + '</p>' : '<p class="cat">' + x.cat + '</p>')) +
      '<p class="recv">' + esc(recibe(x)) + '</p><p class="price">' + bs(x.p) + (x.combo ? ' <s class="was" aria-label="antes ' + bs(x.sum) + '">' + bs(x.sum) + '</s>' : '') + ' <small>/ 30 días</small></p></div></a>' +
      (plan ? '<span class="planb">' + plan + '</span>' : '') + (x.combo && !x.off && x.save > 0 ? '<span class="offb" aria-hidden="true">' + Math.floor(x.save * 100 / x.sum) + '% OFF</span>' : '') + qsHtml(x.id) + '</div>';
  };

  var TRASH = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg>';
  function qtyOf(id) { for (var i = 0; i < cart.length; i++) if (cart[i].id === id) return cart[i].q; return 0; }
  function qsHtml(id) {
    var n = qtyOf(id), x = byId[id];
    if (x.off) return '<div class="qs soonb" data-id="' + id + '" aria-hidden="true"><span>Agotado</span></div>';
    if (!n) return '<div class="qs" data-id="' + id + '"><button class="qa" type="button" data-a="add" aria-label="Añadir ' + esc(x.n) + ' al carrito"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg></button></div>';
    var mv = qsMv[id] ? ' mv' : '';
    if (!qsOpen.hasOwnProperty(id)) return '<div class="qs mini' + mv + '" data-id="' + id + '"><button class="qa" type="button" data-a="open" aria-label="' + esc(x.n) + ': ' + n + ' en el carrito. Cambiar cantidad" aria-expanded="false">' + n + '</button></div>';
    return '<div class="qs on' + mv + '" data-id="' + id + '" role="group" aria-label="' + esc(x.n) + ' en el carrito"><button class="qa" type="button" data-a="sub" aria-label="' + (n === 1 ? 'Quitar ' : 'Quitar uno de ') + esc(x.n) + '">' + (n === 1 ? TRASH : '−') + '</button><output aria-live="polite">' + n + '</output><button class="qa" type="button" data-a="add" aria-label="Añadir otro ' + esc(x.n) + '"' + (n >= MAXQ ? ' disabled' : '') + '>+</button></div>';
  }
  function paintCards() { document.querySelectorAll('.qs').forEach(function (el) { var id = el.dataset.id, t = document.createElement('div'); t.innerHTML = qsHtml(id); var w = el.closest('.pcw'); if (w) { w.classList.toggle('sel', !!qtyOf(id)); w.classList.toggle('qopen', !!qtyOf(id) && qsOpen.hasOwnProperty(id)); } el.replaceWith(t.firstChild); }); qsMv = {}; }
  /* El control se despliega al usarlo y al segundo vuelve a ser un círculo con la cantidad */
  var qsOpen = {}, qsMv = {};
  function qsCerrar(id) { if (!qsOpen.hasOwnProperty(id)) return; clearTimeout(qsOpen[id]);
    document.querySelectorAll('.qs.on[data-id="' + id + '"]').forEach(function (el) { el.classList.add('out'); var w = el.closest('.pcw'); if (w) w.classList.remove('qopen'); });
    qsOpen[id] = setTimeout(function () { delete qsOpen[id]; qsMv[id] = true; paintCards(); }, 180); }
  function qsAbrir(id, teclado) { if (!qsOpen.hasOwnProperty(id)) qsMv[id] = true; clearTimeout(qsOpen[id]); qsOpen[id] = teclado ? 0 : setTimeout(function () { qsCerrar(id); }, 1100); }
  /* La esquina inferior de la imagen cambia según la tarjeta: se mide */
  if (window.ResizeObserver && window.MutationObserver) {
    var qsRO = new ResizeObserver(function (es) { es.forEach(function (e) { var w = e.target.closest('.pcw'); if (w && e.target.offsetHeight) w.style.setProperty('--ah', (e.target.offsetTop + e.target.offsetHeight) + 'px'); }); });
    var qsVistos = new WeakSet(), qsMirar = function () { document.querySelectorAll('.pcw .art').forEach(function (a) { if (!qsVistos.has(a)) { qsVistos.add(a); qsRO.observe(a); } }); };
    new MutationObserver(qsMirar).observe(document.body, { childList: true, subtree: true });
  }
  /* Carrito */
  var MAXQ = 5, cart = [], onCartSync = null;
  try { cart = JSON.parse(localStorage.getItem('muCart') || '[]').map(revivir).filter(function (l) { return byId[l.id] && !byId[l.id].off && l.q > 0; }); } catch (e) { cart = []; }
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
  function saveCart() { try { localStorage.setItem('muCart', JSON.stringify(cart)); } catch (e) {} paintCount(); paintCards(); if (onCartSync) onCartSync(); }
  var toastT;
  window.addEventListener('storage', function (e) {
    if (e.key !== 'muCart') return;
    try { cart = JSON.parse(e.newValue || '[]').map(revivir).filter(function (l) { return byId[l.id] && !byId[l.id].off && l.q > 0; }); } catch (x) { cart = []; }
    paintCount(); paintCards(); if (onCartSync) onCartSync(); if (sheet.open && sheet.querySelector('.cl, #cgo')) openCart();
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
    var x = byId[id], l = null; if (!x || x.off) return;
    if (!qtyOf(id)) { var hits = dupInfo(id); if (hits.length) { askDup(id, hits, function () { addToCart2(id, q, quiet); }); return; } }
    addToCart2(id, q, quiet);
  }
  function addToCart2(id, q, quiet) {
    var x = byId[id], l = null; if (!x || x.off) return;
    cart.forEach(function (c) { if (c.id === id) l = c; });
    if (l) l.q = Math.min(MAXQ, l.q + q); else cart.push({ id: id, q: Math.min(MAXQ, q) });
    saveCart(); if (!quiet) toast(esc(x.n) + ' añadido al carrito');
  }
  var prevCart = null;
  function snap() { prevCart = JSON.stringify(cart); }
  function undo() { if (!prevCart) return; try { cart = JSON.parse(prevCart); } catch (e) { return; } prevCart = null; saveCart(); openCart(); }
  // Combo más barato: si el carrito ya tiene todos los servicios de un combo disponible, se sugiere cambiarlos por el combo.
  function bestSwap() {
    var best = null, sueltos = miCombo(cart.map(function (l) { return l.id; }).filter(function (i) { return byId[i] && !byId[i].combo; }));
    C.concat(sueltos ? [sueltos] : []).forEach(function (c) { if (c.off) return; var ok = c.items.every(function (id) { return qtyOf(id) > 0; }); if (ok && (!best || c.save > best.save)) best = c; });
    return best && best.save > 0 ? best : null;
  }
  function sugHtml() { var c = bestSwap(); return c ? '<div class="csug" role="note"><span>Puedes ahorrar <b>' + bs(c.save) + '</b> ' + (c.custom ? 'juntándolos en un combo' : 'eligiendo el ' + esc(c.n)) + '.</span><button type="button" id="csw" class="btn ghost">Cambiar al combo</button></div>' : ''; }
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
            return '<li><span class="cli' + (x.combo ? ' combo' : '') + '">' + (x.combo ? x.its.slice(0, 3).map(function (it) { return logo(it, 'lgc'); }).join('') : logo(x, 'lgc')) + '</span><div class="clt"><b>' + esc(x.n) + '</b><span>' + (x.combo ? '<i class="ctag">Combo</i> ' : '') + '<span class="nw">' + bs(x.p) + ' · 30 días</span></span></div>' +
              '<div class="qty" role="group" aria-label="Cantidad de ' + esc(x.n) + '"><button type="button" data-i="' + i + '" data-d="-1" aria-label="' + (l.q === 1 ? 'Quitar ' + esc(x.n) : 'Quitar uno') + '">' + '−</button><output>' + l.q + '</output><button type="button" data-i="' + i + '" data-d="1" aria-label="Añadir uno"' + (l.q >= MAXQ ? ' disabled' : '') + '>+</button></div>' +
              '<b class="clp">' + bs(x.p * l.q) + '</b><button type="button" class="rm" data-rm="' + i + '" aria-label="Eliminar ' + esc(x.n) + ' del carrito"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg></button></li>';
          }).join('') + '</ul>' +
          sugHtml() +
          '<div class="buyc cpayc" style="--c:#5468ff">' + (cartCalc(cart).save ? '<div class="csave"><span>Sin combo: <s>' + bs(cartCalc(cart).sum) + '</s></span><b>Ahorras ' + bs(cartCalc(cart).save) + '</b></div>' : '') + '<div class="ctot"><span>Total</span><b>' + bs(cartTotal()) + '</b></div>' +
          '<button class="btn primary xl" type="button" id="cpay">Pagar ' + bs(cartTotal()) + '</button><p class="note cnote">Pago con QR bancario</p></div><button class="btn ghost xl" type="button" id="cmore">Seguir comprando</button>';
        sheet.querySelectorAll('[data-d]').forEach(function (b) {
          b.onclick = function () { var i = +b.dataset.i, nm = byId[cart[i].id].n; snap(); cart[i].q = Math.min(MAXQ, cart[i].q + (+b.dataset.d)); var gone = cart[i].q <= 0; if (gone) cart.splice(i, 1); saveCart(); draw(); };
        });
        var sw = document.getElementById('csw'); if (sw) sw.onclick = function () { var c = bestSwap(); if (!c) return; snap(); c.items.forEach(function (id) { cart.forEach(function (l) { if (l.id === id) l.q--; }); }); cart = cart.filter(function (l) { return l.q > 0; }); var cl2 = null; cart.forEach(function (l) { if (l.id === c.id) cl2 = l; }); if (cl2) cl2.q = Math.min(MAXQ, cl2.q + 1); else cart.push({ id: c.id, q: 1 }); saveCart(); draw(); };
        sheet.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { snap(); var nm = byId[cart[+b.dataset.rm].id].n; cart.splice(+b.dataset.rm, 1); saveCart(); draw(); var f = sheet.querySelector('[data-rm]') || document.getElementById('cgo') || document.getElementById('sx'); if (f) f.focus(); }; });
        var cl = document.getElementById('cclear');
        cl.onclick = function () {
          if (!cl.dataset.ask) { cl.dataset.ask = 1; cl.lastChild.textContent = '¿Seguro?'; cl.setAttribute('aria-label', 'Toca otra vez para vaciar el carrito'); cl.classList.add('ask'); setTimeout(function () { if (cl.isConnected) { delete cl.dataset.ask; cl.lastChild.textContent = 'Vaciar carrito'; cl.removeAttribute('aria-label'); cl.classList.remove('ask'); } }, 3000); return; }
          snap(); cart = []; saveCart(); draw(); var f = document.getElementById('cgo'); if (f) f.focus();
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
  var cats = ['Todo', 'Streaming', 'IA', 'Música', 'Diseño', 'VPN', 'Combos'];
  var IA_NOMBRES = P.filter(function (x) { return x.cat === 'IA' || x.manual; }).map(function (x) { return x.n; });
  function esIA(s) { return IA_NOMBRES.some(function (n) { return String(s).indexOf(n) >= 0; }); }
  var armados = {};   // selección actual de «Arma tu combo»
  function armaHtml() {
    return '<section class="wrap sec tight" id="arma" hidden><div class="armad"><p class="armah">Elige tus servicios</p><div class="armal">' +
      P.filter(function (x) { return x.cat !== 'IA' && !x.off; }).sort(function (a, b) { return cats.indexOf(a.cat) - cats.indexOf(b.cat); }).map(function (x) {
        var n = armados[x.id] || 0;
        return '<div class="armab' + (n ? ' on' : '') + '" data-arma="' + x.id + '">' + logo(x, 'sm') + '<span>' + esc(x.n) + '</span><b>' + bs(x.p) + '</b><div class="qty" role="group" aria-label="Cuentas de ' + esc(x.n) + '"><button type="button" data-d="-1" aria-label="Quitar ' + esc(x.n) + '"' + (n ? '' : ' disabled') + '>−</button><output>' + n + '</output><button type="button" data-d="1" aria-label="Añadir ' + esc(x.n) + '"' + (n < 5 ? '' : ' disabled') + '>+</button></div></div>';
      }).join('') + '</div><div class="armat"><p role="status" aria-live="polite" id="armatxt"></p><button type="button" class="btn primary xl" id="armaok"></button></div></div></section>';
  }
  function armaIds() { var out = []; Object.keys(armados).forEach(function (k) { for (var i = 0; i < armados[k]; i++) out.push(k); }); return out; }
  function armaPinta() {
    var ids = armaIds(), lleno = ids.length >= 10;
    document.querySelectorAll('#arma [data-arma]').forEach(function (el) {
      var n = armados[el.dataset.arma] || 0, bt = el.querySelectorAll('button');
      el.classList.toggle('on', n > 0); el.querySelector('output').textContent = n; bt[0].disabled = !n; bt[1].disabled = n >= 5 || lleno;
    });
    var c = miCombo(ids), t = document.getElementById('armatxt'), b = document.getElementById('armaok');
    if (!t || !b) return;
    t.innerHTML = c ? '<s>' + bs(c.sum) + '</s> <strong>' + bs(c.p) + '</strong> <span>Ahorras ' + bs(c.save) + '</span>' : (ids.length ? 'Añade una cuenta más para tener descuento' : 'Elige 2 o más cuentas');
    b.textContent = c ? 'Añadir mi combo · ' + bs(c.p) : 'Añadir mi combo';
    b.disabled = !c;
  }
  function armaActiva() {
    var sec = document.getElementById('arma'); if (!sec) return;
    sec.querySelectorAll('[data-arma] button').forEach(function (b) { b.onclick = function () { var k = b.closest('[data-arma]').dataset.arma; armados[k] = Math.max(0, Math.min(5, (armados[k] || 0) + Number(b.dataset.d))); armaPinta(); }; });
    document.getElementById('armaok').onclick = function () {
      var c = miCombo(armaIds()); if (!c) return;
      addToCart(c.id, 1);
      armados = {}; armaPinta();
    };
    armaPinta();
  }
  // «Todo» agrupado por categoría; lo agotado va al final de su grupo.
  function porCategoria(list) {
    return ['Streaming', 'IA', 'Música', 'Diseño', 'VPN'].map(function (c) {
      var g = list.filter(function (x) { return x.cat === c; }).sort(function (a, b) { return (a.off ? 1 : 0) - (b.off ? 1 : 0); });
      return g.length ? '<h3 class="cath">' + c + '</h3><div class="grid">' + g.map(card).join('') + '</div>' : '';
    }).join('');
  }
  function home(state) {
    var cat = state.cat || 'Todo', q = (state.q || '').trim(), sort = state.sort || 'rel';
    var all = cat === 'Todo' && !q;
    var found = q ? searchAll(q) : null;
    var upd = !!state.partial && !!app.querySelector('.hero') && !!document.getElementById('catalogo'); state.partial = false;
    var list = q ? found.map(function (r) { return r.x; }).filter(function (x) { return (cat === 'Todo' || x.cat === cat); }) : (all ? P : P.concat(C)).filter(function (x) { return (cat === 'Todo' || x.cat === cat); });
    if (sort === 'asc') list.sort(function (a, b) { return a.p - b.p; });
    if (sort === 'desc') list.sort(function (a, b) { return b.p - a.p; });
    document.body.dataset.page = 'home';
    var hero = byId.netflix;
    var railHtml = all ? '<section class="wrap sec tight" id="combos"><h2>Combos</h2><div class="rail">' + C.map(card).join('') + '<div class="pcw armacard"><button type="button" class="pc" data-go="arma" aria-controls="arma"><i aria-hidden="true">+</i><b>Arma tu combo</b><span>Bs ' + DTO + ' menos por cada servicio extra</span></button></div></div></section>' : '';
    var catHtml =
      '<section class="wrap sec" id="catalogo"><div class="bar"><div class="chips" role="tablist" aria-label="Categorías">' +
      cats.map(function (c) { return '<button type="button" role="tab" tabindex="' + (c === cat ? 0 : -1) + '" aria-selected="' + (c === cat) + '" data-cat="' + c + '">' + c + '</button>'; }).join('') +
      '</div></div>' +
      (q ? '<p class="count" role="status" aria-live="polite">' + list.length + ' resultado' + (list.length === 1 ? '' : 's') + '</p>' : '') +
      (list.length ? (cat === 'Todo' && !q && sort === 'rel' ? porCategoria(list) : '<div class="grid">' + list.map(card).join('') + '</div>') : '<div class="empty"><p>No encontramos "' + esc(state.q) + '".</p><p class="muted small">Prueba con Netflix, música, edición o combos.</p><button class="btn ghost" type="button" id="clrq">Ver todo el catálogo</button></div>') +
      '</section>';
    if (upd) {
      // Solo se cambia el catálogo: el resto de la página y el scroll se quedan donde están.
      var oldBar = document.querySelector('#catalogo .chips'), oldTop = oldBar.getBoundingClientRect().top, oldLeft = oldBar.scrollLeft;
      var oldRail = document.getElementById('combos'); if (oldRail) oldRail.remove();
      var armaEl = document.getElementById('arma'); if (armaEl && !all) armaEl.hidden = true;
      var cur = document.getElementById('catalogo');
      if (railHtml) (armaEl || cur).insertAdjacentHTML('beforebegin', railHtml);
      cur.insertAdjacentHTML('beforebegin', catHtml); cur.remove();
      var nb = document.querySelector('#catalogo .chips');
      nb.scrollLeft = oldLeft;
      var d = nb.getBoundingClientRect().top - oldTop; if (d) window.scrollTo({ top: window.scrollY + d, behavior: 'instant' });
      var sl = nb.querySelector('[aria-selected=true]');
      if (sl) { var l = sl.offsetLeft - 16, r = sl.offsetLeft + sl.offsetWidth + 16; if (l < nb.scrollLeft) nb.scrollTo({ left: l, behavior: 'smooth' }); else if (r > nb.scrollLeft + nb.clientWidth) nb.scrollTo({ left: r - nb.clientWidth, behavior: 'smooth' }); }
    } else app.innerHTML =
      '<section class="hero" style="--c:' + hero.c + '"><div class="wrap">' +
      '<div class="hgrid"><div class="htext"><p class="eyebrow">MiraUno</p>' +
      '<h1>Todo lo que disfrutas.<br><em>En un solo lugar.</em></h1>' +
      '<p class="lead">Elige tus servicios, paga con QR y recibe tu acceso aquí mismo en tu Bóveda Web.</p>' +
      '<div class="hcta"><a class="btn primary" href="#catalogo" data-go="catalogo">Explorar servicios</a><a class="btn ghost" href="#/info/seguimiento">Mi acceso</a></div>' +
      '</div>' +
      mark3d() + '</div></div></section>' +
      railHtml + armaHtml() + catHtml + how() + faq() + contacto();
    if (!upd) armaActiva();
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
      '<li><i>2</i><b>Paga con QR</b><span>Escaneas desde tu banco y subes tu comprobante.</span></li>' +
      '<li><i>3</i><b>Sigue tu pedido aquí</b><span>Tus cuentas aparecen en pantalla y quedan guardadas 30 días en «Mi acceso».</span></li></ol></section>';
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
      ['¿Qué recibo exactamente?', 'Acceso por 30 días (en video, a un perfil del servicio), entregado directamente en tu Bóveda Web («Mi acceso») y, si dejas tu correo, te enviamos el comprobante. En Netflix, Disney+, HBO Max y Prime Video puedes iniciar sesión en los dispositivos que quieras, pero solo ver en una pantalla a la vez, y no puedes cambiar el correo ni la contraseña. Ningún acceso es una cuenta a tu nombre.'],
      ['¿Cómo vuelvo a ver mis cuentas o códigos de TV?', 'Entras a «Mi acceso» arriba en esta misma web desde cualquier celular o computadora, pones tu número y la clave MiraUno de 4 números que creaste al comprar, y ahí ves tus cuentas, cuándo vencen y el botón para pedir tu código de TV de Netflix.'],
      ['¿Cómo pago?', PILOTO ? 'Con QR desde la app de tu banco. Por ahora no hay otros medios, y en el piloto los pagos son de prueba.' : 'Con QR desde la app de tu banco. Subes la captura de tu comprobante y tu acceso se habilita en pantalla apenas se confirma.'],
      ['¿Para qué piden mi número de WhatsApp?', 'Para darte soporte rápido si algún día tienes una duda y para enviarte tu recordatorio de renovación antes de que termine tu mes.'],
      ['¿Y si deja de funcionar?', 'Escríbenos desde la sección de contacto y lo resolvemos: reponemos el acceso o, si no podemos, te devolvemos tu dinero.']
    ];
    return '<section class="wrap sec" id="faq"><h2>Preguntas</h2><div class="faq">' + q.map(function (x) { return '<details><summary>' + x[0] + '</summary><p>' + x[1] + '</p></details>'; }).join('') + '</div></section>';
  }

  /* ---------- Producto ---------- */
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function product(id) {
    onCartSync = null;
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
    var buyActions = x.off
      ? '<button class="btn ghost xl" type="button" id="buy" disabled>Agotado</button>'
      : '<div class="qrow" hidden><span class="k" id="qlbl">En tu carrito</span><div class="qty" role="group" aria-labelledby="qlbl"><button type="button" id="qm" aria-label="Quitar uno" disabled>−</button><output id="qv" aria-live="polite">0</output><button type="button" id="qp" aria-label="Añadir uno">+</button></div></div>' +
        '<button class="btn primary xl" type="button" id="buy">Comprar ahora</button>' +
        '<button class="btn ghost xl" type="button" id="addc">Añadir al carrito</button>';
    app.innerHTML =
      '<div class="wrap pg" style="--c:' + x.c + '">' +
      '<nav class="crumb" aria-label="Ruta"><a href="#/">Tienda</a> <span>›</span> <a href="#/?c=' + encodeURIComponent(x.cat) + '">' + x.cat + '</a> <span>›</span> <b>' + esc(x.n) + '</b></nav>' +
      '<div class="pgrid"><div class="pleft">' + art(x, true) + '</div><div class="pright">' +
      (x.off ? '<p class="badge">Agotado</p>' : (x.combo ? '<p class="badge">Combo · Ahorras ' + bs(x.save) + '</p>' : '<p class="badge">' + x.cat + '</p>')) +
      '<div class="phead">' + (x.combo ? '<span class="stack">' + x.its.map(function (i) { return '<span class="lgbox">' + logo(i) + '</span>'; }).join('') + '</span>' : logo(x, 'pi')) + '<div><h1 class="h1s">' + esc(x.n) + '</h1><p class="sub">' + esc(x.tag) + ' · 30 días</p></div></div>' +
      (planesDe(x).length ? '<nav class="planes" aria-label="Elige tu plan">' + planesDe(x).map(function (o) { return '<a href="#/p/' + o.id + '"' + (o.id === x.id ? ' aria-current="true"' : '') + '><span>' + o.plan + '</span><b>' + bs(o.p) + '</b></a>'; }).join('') + '</nav>' : '') +
      '<div class="buyc"><p class="pp"><span id="ppv">' + bs(x.p) + '</span>' + (x.combo ? ' <s id="pps">' + bs(x.sum) + '</s>' : '') + '</p>' +
      '<p class="note" id="pnote">' + (x.off ? 'Agotado por ahora. Escríbenos por WhatsApp para saber cuándo vuelve.' : 'Precio final en bolivianos, sin comisiones.') + '</p>' +
      buyActions +
      '<ul class="ticks"><li>Pagas con QR desde tu banco</li>' + (x.cat === 'IA' || x.manual ? '<li>Coordinamos por WhatsApp</li>' : '<li>Tus datos quedan en tu Bóveda Web</li>' + (x.combo || x.cat === 'Streaming' ? '<li>Códigos de TV y soporte incluidos</li>' : '<li>Soporte por WhatsApp</li>') + '') + '</ul></div>' +
      parts + '</div></div>' +
      '<section class="sec"><h2>Qué recibes</h2><ul class="inc">' + x.inc.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      (x.cat === 'IA' || x.manual ? '' : '<p class="muted small">' + (x.combo || x.cat === 'Streaming' ? 'Es acceso a un perfil durante 30 días (puedes iniciar sesión en varios dispositivos, pero ver en 1 pantalla a la vez). ' : 'Es acceso durante 30 días. ') + 'No es una cuenta a tu nombre' + (x.combo || x.cat === 'Streaming' ? ': no puedes cambiar el correo ni la contraseña.' : '.') + '</p>') + '</section>' +
      (x.cat === 'IA' ? '' : '<section class="sec"><h2>Condiciones</h2><ul class="inc"><li>No cambies el correo, la contraseña ni el método de pago, y no canceles la membresía</li><li>Usa solo los dispositivos o pantallas que indica tu servicio</li><li>Los 30 días cuentan desde la entrega</li><li>Si la cuenta falla, escríbenos el mismo día por WhatsApp</li></ul><p class="muted small"><a href="#/info/garantia">Garantía y devoluciones</a></p></section>') +
      '<section class="sec"><h2>' + (x.combo ? 'Los servicios del combo' : 'Otros también vieron') + '</h2><div class="rail">' + sim.map(card).join('') + '</div></section>' +
      '</div>' + how() + faq() + contacto();
    if (x.off) { document.title = x.n + ' · MiraUno'; return; }
    app.insertAdjacentHTML('beforeend', '<div class="stickbuy"><div><b>' + esc(x.n) + '</b><span>' + bs(x.p) + ' · 30 días</span></div><button class="btn primary" type="button" id="buy2">Comprar</button></div>');
    var bc = app.querySelector('.buyc');
    if (bc) bc.addEventListener('pointermove', function (e) { var r = bc.getBoundingClientRect(); bc.style.setProperty('--mx', (e.clientX - r.left) + 'px'); bc.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    var q = qtyOf(x.id), syncing = false;
    function setQ(n, sync) {
      q = Math.max(0, Math.min(MAXQ, n)); var m = Math.max(1, q);
      if (sync) {
        syncing = true;
        var l = null; cart.forEach(function (c) { if (c.id === x.id) l = c; });
        if (q === 0) cart = cart.filter(function (c) { return c.id !== x.id; }); else if (l) l.q = q; else cart.push({ id: x.id, q: q });
        saveCart();
        syncing = false;
      }
      var qrEl = document.querySelector('.qrow'), acEl = document.getElementById('addc');
      if (qrEl) qrEl.hidden = q === 0;
      if (acEl) acEl.textContent = q > 0 ? 'Ver carrito (' + cartCount() + ')' : 'Añadir al carrito';
      document.getElementById('qv').textContent = q; document.getElementById('qm').disabled = q <= 0; document.getElementById('qp').disabled = q >= MAXQ;
      document.getElementById('qm').innerHTML = q === 1 ? TRASH : '−'; document.getElementById('qm').setAttribute('aria-label', q === 1 ? 'Quitar del carrito' : 'Quitar uno');
      document.getElementById('ppv').textContent = bs(x.p * m);
      var ps = document.getElementById('pps'); if (ps) ps.textContent = bs(x.sum * m);
      document.getElementById('pnote').textContent = m > 1 ? bs(x.p) + ' cada uno · precio final en bolivianos.' : 'Precio final en bolivianos, sin comisiones.';
      var sp = document.querySelector('.stickbuy span'); if (sp) sp.textContent = (m > 1 ? m + '× · ' : '') + bs(x.p * m) + ' · 30 días';
    }
    onCartSync = function () { if (!syncing && document.getElementById('qv')) setQ(qtyOf(x.id), false); };
    setQ(q, false);
    document.getElementById('qm').onclick = function () { setQ(q - 1, true); };
    document.getElementById('qp').onclick = function () { if (q === 0) guardAdd(x.id, function () { setQ(1, true); }); else setQ(q + 1, true); };
    document.getElementById('addc').onclick = function () {
      if (q > 0) { openCart(); return; }
      guardAdd(x.id, function () { setQ(1, true); });
    };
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
  var timer, vTimer, PEND = 'muPending', LAST = 'muLast', HIST = 'muHistory', PROF = 'muProfile';
  var DEMO = !(window.MU && window.MU.modo === 'produccion'); // en producción el pago SOLO lo confirma el servidor (webhook firmado)
  function readLS(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function fmtDate(ms, withTime) {
    if (!ms) return '';
    var d = new Date(ms), p2 = function (n) { return ('0' + n).slice(-2); };
    var s = p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear();
    return withTime ? s + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) : s;
  }
  // Huella unidireccional solo para validar «Mi acceso» en modo demo sin guardar jamás la clave MiraUno en texto plano.
  function demoPinSig(cc, d, pin) {
    var s = 'mu-demo|' + cc + '|' + d + '|' + pin, h1 = 0x811c9dc5, h2 = 0x01000193;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 ^= c; h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (c + i); h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8);
  }
  function saveHist(o) {
    if (!o || !o.id) return;
    var prev = ((readLS(HIST) || []).filter(function (x) { return x && x.id === o.id; })[0]) || {};
    var h = (readLS(HIST) || []).filter(function (x) { return x && x.id !== o.id; });
    var item = {
      id: o.id, created: o.created, sk: o.sk, total: o.total, state: o.state,
      nom: o.nom || '', cc: o.cc || '591', d: o.d || '', mail: o.mail || '',
      servicios: o.servicios || '', lines: o.lines || []
    };
    if (DEMO && (o.ph || prev.ph)) item.ph = o.ph || prev.ph;
    h.unshift(item);
    writeLS2(HIST, h.slice(0, 20));
  }
  function stripPin(o) {
    if (!o) return o;
    var c = {}; Object.keys(o).forEach(function (k) { if (k !== 'pin') c[k] = o[k]; });
    return c;
  }
  function writeLS(k, o, transientPin) {
    var clean = stripPin(o);
    try { if (clean) localStorage.setItem(k, JSON.stringify(clean)); else localStorage.removeItem(k); } catch (e) {}
    if (clean && (k === PEND || k === LAST)) { saveHist(clean); sync(clean, transientPin); }
  }
  // Envío del pedido a la base de datos. La clave MiraUno jamás se escribe en localStorage (ni siquiera en muOutbox): vive solo en pinMem durante el envío.
  var OUTBOX = 'muOutbox', sent = {}, pinMem = {}, flushChain = Promise.resolve();
  function sync(o, transientPin) {
    var M = window.MU || {}, pinSend = transientPin || pinMem[o && o.id] || '';
    if (o && o.id && transientPin) { pinMem[o.id] = transientPin; try { sessionStorage.setItem('muP:' + o.id, transientPin); } catch (e) {} }
    var pinTag = pinSend ? demoPinSig(o.cc || '591', o.d || '', pinSend) : '0';
    var sigSync = o ? (o.state + '|' + o.cc + o.d + '|' + (o.nom || '') + '|' + (o.mail || '') + '|' + pinTag) : '';
    if (!M.endpoint || !o || !o.d || sent[o.id] === sigSync) return;
    if (!DEMO && o.state === 'confirmed') return; // el pago real lo confirma el servidor, nunca la página
    sent[o.id] = sigSync;
    var q = leerCola();
    q.push({
      k: M.clave || '', sk: o.sk || '', id: o.id, creado: o.created, estado: o.state,
      tel: '+' + o.cc + o.d, nombre: o.nom || '', email: o.mail || '',
      total: o.total, ahorro: o.save || 0,
      lineas: o.lines.map(function (l) { return { n: l.n, q: l.q, p: l.p }; }),
      demo: DEMO || !!M.ensayo, enviado: Date.now()
    });
    guardarCola(q.slice(-20)); flush();
  }
  // Si el celular bloquea o llena el almacenamiento (navegadores dentro de redes sociales), la cola vive en memoria: el pedido sale igual.
  var colaMem = null;
  function leerCola() { return colaMem ? colaMem.slice() : (readLS(OUTBOX) || []); }
  function guardarCola(q) { try { localStorage.setItem(OUTBOX, JSON.stringify(q)); colaMem = null; } catch (e) { colaMem = q.slice(); } }
  function writeLS2(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function flush() {
    var M = window.MU || {}, q = leerCola(); if (!M.endpoint || !q.length || flush.busy) return flushChain;
    flush.busy = 1; var it = q[0];
    if (!pinMem[it.id]) { try { var guardada = sessionStorage.getItem('muP:' + it.id); if (guardada) pinMem[it.id] = guardada; } catch (e) {} }
    var wire = pinMem[it.id] ? Object.assign({}, it, { pin: pinMem[it.id] }) : it;
    flushChain = fetch(M.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(wire), keepalive: true })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.error === 'fallo') throw new Error('ocupado');   // servidor ocupado: se queda en la cola
        if (j && !j.ok && j.error) { try { sessionStorage.setItem('muNo:' + it.id, j.error); } catch (e) {} alert('No pudimos registrar tu pedido ' + it.id + '. No pagues todavía: recarga la página y vuelve a pedirlo. Si ya pagaste, escríbenos por WhatsApp con tu comprobante.'); }
        var cur = leerCola(); cur.shift(); guardarCola(cur);
        if (it.estado === 'verifying' && !cur.some(function (x) { return x && x.id === it.id; })) { delete pinMem[it.id]; try { sessionStorage.removeItem('muP:' + it.id); } catch (e) {} }
        flush.busy = 0; flush.tries = 0; if (cur.length) return flush();
      })
      .catch(function () { flush.busy = 0; flush.tries = (flush.tries || 0) + 1; if (flush.tries <= 5) setTimeout(flush, 5000 * flush.tries); });
    return flushChain;
  }
  window.addEventListener('online', flush); setTimeout(flush, 1500);
  function setPend(o, transientPin) { writeLS(PEND, o, transientPin); paintPend(); }
  function getPend() {
    var o = readLS(PEND); if (!o) return null;
    if (o.state === 'pending' && Date.now() > o.created + 86400000) { o.state = 'expired'; writeLS(LAST, o); writeLS(PEND, null); return null; }
    return o;
  }
  function mask(cc, d) { return '+' + cc + ' ' + d.charAt(0) + new Array(Math.max(0, d.length - 3)).join('•') + d.slice(-2); }
  function paintPend() {
    var el = document.getElementById('pend'), o = getPend();
    if (!el) { el = document.createElement('div'); el.id = 'pend'; el.className = 'pend'; el.setAttribute('role', 'status'); var m = document.getElementById('app'); m.parentNode.insertBefore(el, m); }
    if (!o) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '<span>' + (o.state === 'verifying' ? 'Estamos verificando tu pago de <b>' + bs(o.total) + '</b>.' : 'Tienes un pedido pendiente de <b>' + bs(o.total) + '</b>. ¿Ya pagaste? Sube tu comprobante.') + '</span>' +
      '<span class="pa"><button type="button" class="btn primary" id="pgo">' + (o.state === 'verifying' ? 'Ver estado' : 'Continuar pago') + '</button>' + (o.state === 'pending' || o.state === 'rejected' ? '<button type="button" class="linkb" id="pno">Cancelar pedido</button>' : '') + '</span>';
    document.getElementById('pgo').onclick = function () { openSheet({ resume: true }); };
    var pn = document.getElementById('pno'); if (pn) pn.onclick = function () { if (confirm('¿Cancelar el pedido ' + o.id + '? Si ya pagaste, NO lo canceles: sube tu comprobante.')) { o.state = 'cancelled'; writeLS(LAST, o); setPend(null); } };
  }
  function qrFile(o) {
    var svg = qrSvg(o.qs).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('shape-rendering', 'style="background:#fff" shape-rendering');
    svg = svg.replace('viewBox="0 0 25 25"', 'viewBox="-2 -2 29 29"').replace(/(<svg[^>]*>)/, '$1<rect x="-2" y="-2" width="29" height="29" fill="#fff"/>');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); a.download = 'qr-ejemplo-' + o.id + '.svg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  // Guardar el QR real: en móvil abre el menú de compartir (Guardar imagen); si no existe, descarga y explica cómo guardarlo a mano.
  function saveQr(src, o, hint) {
    var name = 'qr-mirauno-' + o.id + (/\.jpe?g$/i.test(src) ? '.jpg' : '.png');
    function manual() { hint.textContent = 'Si no se guardó, mantén presionado el QR y elige «Guardar imagen».'; hint.hidden = false; }
    fetch(src).then(function (r) { return r.blob(); }).then(function (b) {
      var f = new File([b], name, { type: b.type || 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(function (e) { if (!e || e.name !== 'AbortError') manual(); });
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); manual();
    }).catch(manual);
  }
  var paises = [['591', '🇧🇴', 'Bolivia'], ['54', '🇦🇷', 'Argentina'], ['55', '🇧🇷', 'Brasil'], ['56', '🇨🇱', 'Chile'], ['57', '🇨🇴', 'Colombia'], ['593', '🇪🇨', 'Ecuador'], ['34', '🇪🇸', 'España'], ['1', '🇺🇸', 'Estados Unidos / Canadá'], ['52', '🇲🇽', 'México'], ['595', '🇵🇾', 'Paraguay'], ['51', '🇵🇪', 'Perú'], ['598', '🇺🇾', 'Uruguay'], ['58', '🇻🇪', 'Venezuela']];
  var paisesPref = paises.slice().sort(function (a, b) { return b[0].length - a[0].length; });
  function parseTelInput(raw, curCc) {
    var s = String(raw || '').trim(), d = s.replace(/\D/g, ''), cc = curCc || '591';
    if (/^\+/.test(s)) {
      for (var i = 0; i < paisesPref.length; i++) {
        var pref = paisesPref[i][0];
        if (d.indexOf(pref) === 0 && d.length >= pref.length + (pref === '591' ? 8 : 6)) { cc = pref; d = d.slice(pref.length); return { cc: cc, d: d }; }
      }
    }
    if (d.indexOf(cc) === 0 && d.length >= cc.length + (cc === '591' ? 8 : 7)) d = d.slice(cc.length);
    return { cc: cc, d: d };
  }
  function okTel(cc, d) { return cc === '591' ? /^[67]\d{7}$/.test(d) : d.length >= 6 && d.length <= 12 && (cc + d).length >= 8; }
  function cpyBtn(id) { return ' <button type="button" class="cpy" data-copy="' + id + '" aria-label="Copiar número de orden ' + id + '">Copiar</button>'; }
  function copyText(t, done) {
    function fb() { var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); done(ok); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { done(true); }, fb); else fb();
  }
  function onCopy(e) {
    var b = e.target.closest && e.target.closest('.cpy'); if (!b) return;
    copyText(b.dataset.copy, function (ok) { b.textContent = ok ? 'Copiado ✓' : 'Mantén para copiar'; setTimeout(function () { if (b.isConnected) b.textContent = 'Copiar'; }, 1800); });
  }
  sheet.addEventListener('click', onCopy);
  app.addEventListener('click', onCopy);
  // Clave secreta del pedido: sin ella el servidor nunca devuelve las cuentas (la hora y el número de orden no bastan).
  function newKey() { try { return Array.prototype.map.call(window.crypto.getRandomValues(new Uint8Array(16)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); } catch (e) { return ''; } }
  function estadoUrl(o) { return window.MU.endpoint + '?id=' + encodeURIComponent(o.id) + '&t=' + o.created + (o.sk ? '&s=' + encodeURIComponent(o.sk) : ''); }
  function fmtTel(c, d) { return '+' + c + ' ' + (c === '591' && String(d).length === 8 ? d.slice(0, 4) + ' ' + d.slice(4) : d); }
  function demoAccesos(lines, created) {
    var vence = fmtDate((created || Date.now()) + 30 * 86400000, false), out = [];
    (lines || []).forEach(function (l) {
      var names = [l.n];
      C.forEach(function (cb) { if (cb.n === l.n) names = cb.its.map(function (it) { return it.n; }); });
      names.forEach(function (nm) {
        out.push({ servicio: nm, usuario: 'demo+' + norm(nm).replace(/\s+/g, '') + '@example.com', clave: 'Demo•' + (1000 + out.length * 137), perfil: 'Perfil 1', pin: nm === 'Netflix' ? '2486' : '', vence: vence, pideCodigo: nm === 'Netflix', demo: true });
      });
    });
    return out;
  }
  // Descarga en galería un Ticket PNG oscuro con los datos de compra, fechas y accesos.
  function descargarTicketPNG(meta, list) {
    var W = 900, pad = 48, rowH = 34;
    var accH = list.reduce(function (a, it) {
      var rows = 2 + (it.perfil ? 1 : 0) + (it.pin ? 1 : 0) + (it.vence ? 1 : 0);
      return a + 54 + rows * rowH + 22;
    }, 0);
    var H = 290 + accH + 110;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var cx = cv.getContext('2d');
    cx.fillStyle = '#0a0d14'; cx.fillRect(0, 0, W, H);
    cx.strokeStyle = '#232c44'; cx.lineWidth = 3; cx.strokeRect(18, 18, W - 36, H - 36);
    cx.fillStyle = '#ffffff'; cx.font = 'bold 36px system-ui,-apple-system,sans-serif'; cx.fillText('Mira', pad, 76);
    var mw = cx.measureText('Mira').width; cx.fillStyle = '#5468ff'; cx.fillText('Uno', pad + mw, 76);
    cx.fillStyle = '#9aa6c4'; cx.font = '20px system-ui,-apple-system,sans-serif';
    cx.fillText('Ticket de Acceso Digital · Orden ' + (meta.id || ''), pad, 112);
    cx.fillStyle = '#121726'; cx.fillRect(pad, 134, W - pad * 2, 112);
    cx.strokeStyle = '#232c44'; cx.lineWidth = 1.5; cx.strokeRect(pad, 134, W - pad * 2, 112);
    var maxTxtW = W - pad * 2 - 190;
    cx.font = '19px system-ui,-apple-system,sans-serif';
    cx.fillStyle = '#9aa6c4'; cx.fillText('Cliente:', pad + 20, 168);
    cx.fillStyle = '#ffffff'; cx.fillText((meta.nom ? meta.nom + ' · ' : '') + (meta.tel || ''), pad + 150, 168, maxTxtW);
    cx.fillStyle = '#9aa6c4'; cx.fillText('Comprado:', pad + 20, 198);
    cx.fillStyle = '#ffffff'; cx.fillText(meta.comprado || fmtDate(meta.created || Date.now(), true), pad + 150, 198, maxTxtW);
    cx.fillStyle = '#9aa6c4'; cx.fillText('Vigente hasta:', pad + 20, 228);
    cx.fillStyle = '#7ce38b'; cx.font = 'bold 19px system-ui,-apple-system,sans-serif';
    cx.fillText((meta.vence || fmtDate((meta.created || Date.now()) + 30 * 86400000, false)) + ' (30 días)', pad + 150, 228, maxTxtW);
    var y = 272;
    list.forEach(function (it) {
      var rows = [['Correo', it.usuario], ['Contraseña', it.clave]];
      if (it.perfil) rows.push(['Perfil', it.perfil]);
      if (it.pin) rows.push(['PIN del perfil', it.pin]);
      if (it.vence) rows.push(['Vence', it.vence]);
      var bh = 50 + rows.length * rowH + 12;
      cx.fillStyle = '#141a2b'; cx.fillRect(pad, y, W - pad * 2, bh);
      cx.strokeStyle = '#2a3554'; cx.strokeRect(pad, y, W - pad * 2, bh);
      cx.fillStyle = '#ffffff'; cx.font = 'bold 23px system-ui,-apple-system,sans-serif';
      cx.fillText(String(it.servicio || ''), pad + 20, y + 34, W - pad * 2 - 40);
      rows.forEach(function (r, idx) {
        var ry = y + 66 + idx * rowH;
        cx.fillStyle = '#9aa6c4'; cx.font = '18px system-ui,-apple-system,sans-serif'; cx.fillText(r[0] + ':', pad + 20, ry);
        cx.fillStyle = '#eef2ff'; cx.font = 'bold 19px ui-monospace,Menlo,monospace'; cx.fillText(String(r[1] || ''), pad + 170, ry, maxTxtW);
      });
      y += bh + 16;
    });
    cx.fillStyle = '#f5c97b'; cx.font = 'bold 18px system-ui,-apple-system,sans-serif';
    var aviso = avisoPantalla(list);
    if (aviso) cx.fillText('Importante: ' + aviso + ' No cambies el correo ni la contraseña.', pad, y + 26, W - pad * 2);
    cx.fillStyle = '#8b98b8'; cx.font = '17px system-ui,-apple-system,sans-serif';
    cx.fillText('Consulta tus cuentas y códigos de TV 24/7 en: daskyang.github.io/mirauno («Mi acceso»)', pad, y + 58, W - pad * 2);
    cv.toBlob(function (b) {
      if (!b) return;
      var name = 'ticket-mirauno-' + (meta.id || 'acceso') + '.png';
      function dlDirect() {
        var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2500);
      }
      var f = null; try { f = new File([b], name, { type: 'image/png' }); } catch (e) {}
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f] }).catch(function (e) { if (!e || e.name !== 'AbortError') dlDirect(); });
        return;
      }
      dlDirect();
    }, 'image/png');
  }
  var lastVaultCtx = {};
  // Pide el código de 4 dígitos de Netflix directo desde la web (conectado a Lector.gs).
  function pedirCodigoTV(btn) {
    var uid = btn.dataset.uid, box = btn.parentNode.querySelector('.tvout'), ctx = lastVaultCtx[btn.dataset.oid] || {};
    if (!box) return;
    btn.disabled = true;
    box.innerHTML = '<p class="muted small">Buscando correo de Netflix… (asegúrate de haber tocado «Enviar código» en tu TV, celular o PC)</p>';
    if (/^demo\+/.test(uid)) {   // solo las cuentas de ejemplo: un cliente real siempre consulta al servidor
      setTimeout(function () {
        btn.disabled = false;
        box.innerHTML = '<div class="tvcode"><div><span class="muted small">Código (demo piloto):</span><br><b>4829</b></div><button type="button" class="cpy" data-copy="4829">Copiar</button></div>';
      }, 1200);
      return;
    }
    var M = window.MU || {}, tries = 0;
    (function ask() {
      if (!box.isConnected) return;
      tries++;
      fetch(M.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ accion: 'codigoWeb', k: M.clave || '', id: ctx.id, creado: ctx.created, s: ctx.s, usuario: uid })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.ok && j.estado === 'listo' && j.codigo) {
          btn.disabled = false; btn.textContent = 'Pedir otro código de Netflix';
          box.innerHTML = '<div class="tvcode"><div><span class="muted small">Código de Netflix (hace ' + (j.min < 1 ? '<1' : j.min) + ' min):</span><br><b>' + esc(j.codigo) + '</b></div><button type="button" class="cpy" data-copy="' + esc(j.codigo) + '">Copiar</button></div>';
        } else if (j && j.ok && j.estado === 'esperando' && tries < 12) {
          box.innerHTML = '<p class="muted small">Esperando el correo de Netflix… intento ' + tries + '/12</p>';
          setTimeout(ask, 5000);
        } else {
          btn.disabled = false;
          box.innerHTML = '<p class="muted small">' + esc((j && j.msg) || 'Aún no llegó el correo de Netflix. Toca «Enviar código» en Netflix y vuelve a pulsar el botón.') + '</p>';
        }
      }).catch(function () {
        btn.disabled = false;
        box.innerHTML = '<p class="muted small">Error de conexión al consultar el código. Intenta de nuevo en unos segundos.</p>';
      });
    })();
  }
  function onVaultAction(e) {
    var tb = e.target.closest && e.target.closest('[data-tvbtn]');
    if (tb) { e.preventDefault(); pedirCodigoTV(tb); return; }
    var db = e.target.closest && e.target.closest('[data-dlticket]');
    if (db) {
      e.preventDefault();
      var ctx = lastVaultCtx[db.dataset.oid];
      if (ctx && ctx.list) descargarTicketPNG(ctx.meta, ctx.list);
    }
  }
  sheet.addEventListener('click', onVaultAction);
  app.addEventListener('click', onVaultAction);

  // Accesos entregados + Ficha de cliente y botones de Ticket PNG / Código TV.
  // La regla de una pantalla solo aplica a video. Música y diseño todavía no tienen reglas propias: no se inventan.
  function avisoPantalla(list) {
    var v = list.map(function (a) { return String(a.servicio || ''); }).filter(function (n) { return /netflix|disney|hbo|prime|crunchyroll|vix/i.test(n); });
    if (!v.length) return '';
    return (v.length < list.length ? v.join(' y ') + ': solo' : 'Solo') + ' 1 pantalla a la vez.';
  }
  function accesosHTML(list, meta) {
    meta = meta || {};
    // En video, un perfil sin PIN se dice claramente para que el cliente no lo busque.
    list = list.map(function (a) { return a.perfil && !a.pin && /netflix|disney|hbo|prime|crunchyroll|vix/i.test(String(a.servicio)) ? Object.assign({}, a, { pin: 'Sin PIN' }) : a; });
    var oid = (meta.id || 'ord') + '_' + (meta.created || Date.now()) + (meta.idx != null ? '_' + meta.idx : '');
    lastVaultCtx[oid] = { id: meta.id || '', created: meta.created || '', s: meta.s || meta.sk || '', meta: meta, list: list };
    var campos = [['usuario', 'Correo'], ['clave', 'Contraseña'], ['perfil', 'Perfil'], ['pin', 'PIN del perfil'], ['vence', 'Vence']], wa = (window.MU && window.MU.whatsapp) || '';
    var comprado = meta.comprado || (meta.created ? fmtDate(meta.created, true) : '');
    var vence = meta.vence || (list[0] && list[0].vence) || (meta.created ? fmtDate(meta.created + 30 * 86400000, false) : '');
    var ficha = !meta.solo && (meta.nom || meta.tel || comprado)
      ? '<div class="ometa">' +
        (meta.nom ? '<div><span>Cliente</span><b>' + esc(meta.nom) + '</b></div>' : '') +
        (meta.tel ? '<div><span>WhatsApp registrado</span><b class="mono">' + esc(meta.tel) + '</b></div>' : '') +
        (comprado ? '<div><span>Fecha de compra</span><b>' + esc(comprado) + '</b></div>' : '') +
        (vence ? '<div><span>Vigente hasta</span><b>' + esc(vence) + (meta.diasRestantes ? ' (' + meta.diasRestantes + ' días)' : '') + '</b></div>' : '') +
        '</div>'
      : '';
    return '<div class="accs">' + ficha + list.map(function (a) {
      var esNf = a.servicio === 'Netflix' || a.pideCodigo;
      return '<section class="acc">' + (meta.solo ? '' : '<h4><span>' + esc(a.servicio) + '</span>' + (a.demo ? '<span class="vpill">Vista demo</span>' : '<span class="vpill ok">Activo</span>') + '</h4>') + '<dl>' + campos.filter(function (c) { return a[c[0]]; }).map(function (c) {
        var v = esc(String(a[c[0]]));
        return '<div><dt>' + c[1] + '</dt><dd><span class="mono">' + v + '</span>' + (c[0] === 'usuario' || c[0] === 'clave' ? '<button type="button" class="cpy" data-copy="' + v + '" aria-label="Copiar ' + c[1] + ' de ' + esc(a.servicio) + '">Copiar</button>' : '') + '</dd></div>';
      }).join('') + '</dl>' +
      (esNf && (meta.s || meta.sk || DEMO) ? '<div class="tvbox"><button type="button" class="btn ghost" data-tvbtn="1" data-oid="' + esc(oid) + '" data-uid="' + esc(a.usuario) + '">🔑 Pedir código de Netflix (4 dígitos)</button><div class="tvout" role="status" aria-live="polite"></div></div>' : '') +
      '</section>';
    }).join('') +
      (avisoPantalla(list) ? '<p class="accw"><b>' + esc(avisoPantalla(list)) + '</b> No cambies el correo ni la contraseña.</p>' : '') +
      '<button type="button" class="btn primary xl" data-dlticket="1" data-oid="' + esc(oid) + '">Guardar mi Ticket en imagen</button>' +
      (wa ? '<a class="btn ghost xl" href="https://wa.me/' + wa + '?text=' + encodeURIComponent('Hola MiraUno, tengo una consulta sobre mi orden ' + (meta.id || '') + '.') + '" target="_blank" rel="noopener">Soporte por WhatsApp</a>' : '') +
      '</div>';
  }
  function openSheet(x) {
    var wa = (window.MU && window.MU.whatsapp) || '', o = null, cc = '591', dig = '', sessionPin = '';
    var pend = getPend();
    var lines = x.lines || [{ n: x.n, q: 1, p: x.p }], sig = JSON.stringify(lines) + '|' + x.p;
    function dots(i) { return '<div class="dots" aria-hidden="true">' + [0, 1, 2].map(function (k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('') + '</div>'; }
    function shell(i, body) { return '<div class="shin"><button class="x" type="button" aria-label="Cerrar" id="sx">×</button>' + dots(i) + body + '</div>'; }
    function pais(c) { for (var i = 0; i < paises.length; i++) if (paises[i][0] === c) return paises[i]; return paises[0]; }
    function fmt(c, d) { return '+' + c + ' ' + (c === '591' && d.length === 8 ? d.slice(0, 4) + ' ' + d.slice(4) : d); }
    function limpia(v) { var p = parseTelInput(v, cc); if (p.cc !== cc) { cc = p.cc; var s = document.getElementById('ccsel'); if (s) { s.value = cc; var cv2 = document.getElementById('ccv'), pr = pais(cc); if (cv2) cv2.textContent = pr[1] + ' +' + pr[0]; } } return p.d; }
    function okNum(d) { return okTel(cc, d); }
    function olines(L) { return '<ul class="olines">' + L.map(function (l) { return '<li><span>' + l.q + '× ' + esc(l.n) + '</span><b>' + bs(l.p * l.q) + '</b></li>'; }).join('') + '</ul>'; }
    function bind() { var b = document.getElementById('sx'); if (b) b.onclick = function () { sheet.close(); }; }
    function stop() { clearInterval(timer); clearTimeout(vTimer); }
    // Paso 1 · Tus datos
    // Los datos del Paso 1 se guardan al escribir: si el navegador interno de TikTok/Instagram se recarga o se abre una pestaña nueva, no se pierden.
    function readDraft() { var r = null; [sessionStorage, localStorage].forEach(function (st) { try { if (!r) r = JSON.parse(st.getItem('muDraft') || 'null'); } catch (e) {} }); return r; }
    function saveDraft(dr) { var j = dr ? JSON.stringify(dr) : null; [sessionStorage, localStorage].forEach(function (st) { try { if (j) st.setItem('muDraft', j); else st.removeItem('muDraft'); } catch (e) {} }); }
    function s1(prev) {
      stop();
      var prof = readLS(PROF) || {};
      var dr = (!o && !prev) ? readDraft() : null;
      if (dr && dr.cc) cc = dr.cc; else if (!o && prof.cc) cc = prof.cc;
      var total = o ? o.total : x.p, save = o ? o.save : (x.save || 0);
      sheet.innerHTML = shell(0, '<p class="eyebrow">Paso 1 de 3 · Tus datos</p><h3 id="shTitle">Tus datos para tu Bóveda de Acceso</h3>' +
        '<label for="cname" class="lbl">Tu nombre <small class="muted">(opcional)</small></label><input id="cname" class="finp" type="text" autocomplete="name" maxlength="70" placeholder="Ej. Carlos Méndez" aria-describedby="nomErr"><p class="err" id="nomErr" role="alert" hidden></p>' +
        '<label for="num" class="lbl" style="margin-top:10px">Número de WhatsApp <small class="muted">(para soporte y recordatorio de renovación)</small></label><div class="numrow"><div class="cc"><span class="ccv" id="ccv" aria-hidden="true"></span><select id="ccsel" aria-label="País del número">' + paises.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === cc ? ' selected' : '') + '>' + p[1] + ' ' + p[2] + ' (+' + p[0] + ')</option>'; }).join('') + '</select></div><input id="num" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="7XXXXXXX" aria-describedby="numErr"></div><p class="err" id="numErr" role="alert" hidden></p>' +
        '<div class="frow2"><div><label for="cpin" class="lbl">Clave MiraUno (4 números)</label><input id="cpin" class="finp mono" type="tel" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="Ej. 2580" aria-describedby="pinErr"></div>' +
        '<div><label for="cmail" class="lbl">Correo <small class="muted">(opcional)</small></label><input id="cmail" class="finp" type="email" autocomplete="email" maxlength="120" placeholder="nombre@ejemplo.com"></div></div>' +
        '<p class="fhint">Tú la creas. Es tu llave para entrar a «Mi acceso» en MiraUno y ver todo lo que compres. <b>No es</b> la contraseña ni el PIN de ninguna plataforma (streaming, música o diseño).</p><p class="err" id="pinErr" role="alert" hidden></p>' +
        '<div class="osum"><p class="k">Tu pedido</p>' + olines(o ? o.lines : lines) + '<p class="ototal"><span>Total</span><b>' + bs(total) + '</b></p>' + (save ? '<p class="osave">Ahorras ' + bs(save) + '</p>' : '') + '</div>' +
        '<label class="terms"><input type="checkbox" id="terms"' + (o ? ' checked' : '') + '> <span>Acepto los <a href="#/info/terminos" target="_blank" rel="noopener">términos y la privacidad</a>' + (PILOTO ? ' (borrador)' : '') + '.</span></label><p class="err" id="tErr" role="alert" hidden>Acepta los términos para continuar.</p>' +
        '<button class="btn primary xl" type="button" id="send">Continuar al pago</button>');
      bind();
      var nm = document.getElementById('cname'), n = document.getElementById('num'), pn = document.getElementById('cpin'), ml = document.getElementById('cmail');
      // La clave MiraUno nunca se guarda ni autocompleta desde localStorage: solo se conserva en memoria mientras editas este diálogo.
      if (o) { nm.value = o.nom || ''; n.value = typeof prev === 'string' && prev ? prev : (o.d || ''); pn.value = sessionPin || ''; ml.value = o.mail || ''; }
      else if (typeof prev === 'object' && prev) { nm.value = prev.nom || ''; n.value = prev.d || ''; pn.value = prev.pin || sessionPin || ''; ml.value = prev.mail || ''; document.getElementById('terms').checked = true; }
      else if (dr) { nm.value = dr.nom || prof.nom || ''; n.value = dr.d || prof.d || ''; pn.value = sessionPin || ''; ml.value = dr.mail || prof.mail || ''; if (dr.t) document.getElementById('terms').checked = true; }
      else { nm.value = prof.nom || ''; n.value = prof.d || ''; pn.value = sessionPin || ''; ml.value = prof.mail || ''; }
      var sel = document.getElementById('ccsel'), cv = document.getElementById('ccv');
      var upd = function () { cc = sel.value; var p = pais(cc); cv.textContent = p[1] + ' +' + p[0]; n.placeholder = cc === '591' ? '7XXXXXXX' : 'Tu número'; n.setAttribute('aria-invalid', 'false'); document.getElementById('numErr').hidden = true; };
      sel.onchange = function () { upd(); n.focus(); }; upd(); (nm.value ? (n.value ? pn : n) : nm).focus();
      pn.addEventListener('input', function () { pn.value = pn.value.replace(/\D/g, '').slice(0, 4); sessionPin = pn.value; document.getElementById('pinErr').hidden = true; });
      nm.addEventListener('input', function () { document.getElementById('nomErr').hidden = true; });
      var keep = function () { saveDraft({ cc: cc, d: n.value, nom: nm.value, mail: ml.value, t: document.getElementById('terms').checked }); };
      [nm, n, ml].forEach(function (el) { el.addEventListener('input', keep); });
      document.getElementById('terms').addEventListener('change', keep); sel.addEventListener('change', keep);
      var go = function () {
        var nomVal = nm.value.trim(), d = limpia(n.value), pinVal = pn.value.replace(/\D/g, ''), mailVal = ml.value.trim().toLowerCase();
        var ne = document.getElementById('nomErr'), er = document.getElementById('numErr'), pe = document.getElementById('pinErr'), te = document.getElementById('tErr');
        ne.hidden = er.hidden = pe.hidden = te.hidden = true;
        if (!okNum(d)) { er.textContent = cc === '591' ? 'Escribe los 8 dígitos de tu número boliviano (empieza con 6 o 7).' : 'Revisa tu número: escríbelo sin el código de país.'; er.hidden = false; n.setAttribute('aria-invalid', 'true'); n.focus(); return; }
        if (!/^\d{4}$/.test(pinVal)) { pe.textContent = 'Crea una clave MiraUno de 4 números (ej. 2580) para abrir «Mi acceso» en esta página.'; pe.hidden = false; pn.focus(); return; }
        if (mailVal && (/^[=+\-@]/.test(mailVal) || !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(mailVal))) { pe.textContent = 'Revisa tu correo electrónico o déjalo vacío.'; pe.hidden = false; ml.focus(); return; }
        if (!document.getElementById('terms').checked) { te.hidden = false; document.getElementById('terms').focus(); return; }
        s1c({ nom: nomVal, d: d, pin: pinVal, mail: mailVal });
      };
      document.getElementById('send').onclick = go;
      [nm, n, pn, ml].forEach(function (el) { el.onkeydown = function (e) { if (e.key === 'Enter') go(); }; });
    }
    function s1c(dat) {
      sheet.innerHTML = shell(0, '<p class="eyebrow">Paso 1 de 3 · Confirma tus datos</p><h3 id="shTitle">¿Están bien tus datos?</h3>' +
        '<div class="ometa">' +
        (dat.nom ? '<div><span>Nombre</span><b>' + esc(dat.nom) + '</b></div>' : '') +
        '<div><span>WhatsApp</span><b class="mono">' + fmt(cc, dat.d) + '</b></div>' +
        '<div><span>Clave MiraUno</span><b class="mono">' + esc(dat.pin) + '</b></div>' +
        (dat.mail ? '<div><span>Comprobante por correo</span><b>' + esc(dat.mail) + '</b></div>' : '') +
        '</div>' +
        '<p class="muted small">Con tu número y esta clave MiraUno verás tus cuentas aquí en «Mi acceso» apenas se confirme el pago (no cambia la contraseña ni el PIN de ninguna plataforma).</p>' +
        '<button class="btn primary xl" type="button" id="yes">Sí, continuar al QR</button><button class="btn ghost xl" type="button" id="no">Corregir datos</button>');
      bind(); document.getElementById('no').onclick = function () { s1(dat); };
      document.getElementById('yes').onclick = function () { crear(dat); };
      document.getElementById('yes').focus();
    }
    function crear(dat) {
      if (!o) {
        var save = x.save || 0, id = 'MU-' + (1000 + Math.floor(Math.random() * 9000));
        o = { id: id, lines: lines, total: x.p, save: save, sig: sig, fromCart: !!x.fromCart, removeId: x.removeId || '', created: Date.now(), sk: newKey(), expires: Date.now() + 1800000, state: 'pending', qs: id.charCodeAt(3) * 131 + x.p * 17 + id.charCodeAt(5) };
      }
      o.cc = cc; o.d = dat.d; o.nom = dat.nom; o.mail = dat.mail;
      if (DEMO) o.ph = demoPinSig(cc, dat.d, dat.pin);
      sessionPin = dat.pin;
      writeLS2(PROF, { nom: dat.nom, cc: cc, d: dat.d, mail: dat.mail });
      saveDraft(null); setPend(o, dat.pin); anotar(o, dat); s0();
    }
    // La compra queda en el perfil. Quien compra sin haber entrado queda con su sesión abierta en esta pestaña.
    function anotar(ord, dat) {
      var tel = fmtTel(ord.cc, ord.d), x0 = getSes();
      if (!x0 || x0.tel !== tel) x0 = { t: Date.now(), nom: dat.nom, tel: tel, ordenes: [] };
      x0.cc = ord.cc; x0.d = ord.d; x0.pin = dat.pin; x0.mail = dat.mail; x0.nom = dat.nom || x0.nom;
      x0.ordenes = [{ id: ord.id, creado: ord.created, sk: ord.sk, estado: DEMO ? 'pending' : 'Pendiente', total: ord.total, lines: ord.lines, nom: dat.nom }].concat(x0.ordenes.filter(function (q) { return q.id !== ord.id; }));
      setSes(x0); paintUser();
    }
    // Con la sesión abierta no se vuelve a pedir nada: directo al pago.
    function directo() {
      var x0 = getSes();
      if (o || !x0 || !x0.pin) return false;
      cc = x0.cc; crear({ nom: x0.nom || '', d: x0.d, pin: x0.pin, mail: x0.mail || '' });
      return true;
    }
    // Comprobante: se reduce en el navegador (JPEG ~100 KB) y solo se envía en producción.
    var proof = null, envios = {};   // envíos de comprobante de esta visita, por orden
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
    // Registro de hasta dónde llega cada cliente (hoja «Pasos»). Nunca bloquea la compra.
    var pasos = {};
    function paso(ord, nombre) {
      var M = window.MU || {}; if (DEMO || !M.endpoint || !ord || !ord.id || pasos[ord.id + nombre]) return;
      pasos[ord.id + nombre] = 1;
      try { fetch(M.endpoint, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ accion: 'paso', k: M.clave, id: ord.id, creado: ord.created, paso: nombre }) }).catch(function () {}); } catch (e) {}
    }
    // Devuelve una promesa: true solo si el servidor confirma que guardó el comprobante.
    function sendProof(ord, data) {
      var M = window.MU || {}; if (DEMO || !M.endpoint) return Promise.resolve(true);
      var body = JSON.stringify({ accion: 'comprobante', k: M.clave, id: ord.id, creado: ord.created, img: data });
      return new Promise(function (done) {
        var n = 0; (function go() {
          n++;
          var corte = window.AbortController ? new AbortController() : null, reloj = corte && setTimeout(function () { corte.abort(); }, 45000);
          fetch(M.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, signal: corte ? corte.signal : undefined })
            .then(function (r) { return r.json(); })
            .then(function (j) { clearTimeout(reloj); if (j && j.ok) return done(true); throw new Error((j && j.error) || 'fallo'); })
            .catch(function () { clearTimeout(reloj); if (n < 3) setTimeout(go, 4000 * n); else { paso(ord, 'envio-fallo'); done(false); } });
        })();
      });
    }
    // Paso 2 · Pago con QR
    function s0() {
      stop(); if (!o) return s1('');
      var QR = (window.MU && window.MU.qr) || {}, exactQr = QR[o.total] || '', genQr = QR.generico || '', realQr = exactQr || genQr, isGen = !exactQr && !!genQr;
      var touch = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 700;
      var tm = function () { var l = Math.max(0, Math.round((o.expires - Date.now()) / 1000)); return ('0' + Math.floor(l / 60)).slice(-2) + ':' + ('0' + l % 60).slice(-2); };
      var amtTxt = isGen ? 'ingresa el monto exacto: <b>' + bs(o.total) + '</b>' : 'revisa que el monto sea <b>' + bs(o.total) + '</b>';
      var qrAskHref = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent('Hola, quiero el QR para pagar mi orden ' + o.id + ' (' + bs(o.total) + ').') : '';
      var qrBlock = realQr
        ? '<div class="qrcol"><div class="qr"><img src="' + esc(realQr) + '" alt="Código QR para pagar ' + bs(o.total) + '" width="220" height="220"></div><button type="button" class="btn ghost" id="dlqr">Guardar QR</button><p class="qhint" id="qhint" role="status" hidden></p></div>'
        : (PILOTO
          ? '<div class="qrcol"><div class="qr" role="img" aria-label="Código QR de ejemplo para pagar ' + bs(o.total) + '. Es de prueba y no cobra nada.">' + qrSvg(o.qs) + '</div><button type="button" class="btn ghost" id="dlqr">Guardar QR</button><p class="qhint" id="qhint" role="status" hidden></p></div>'
          : '<div class="qrcol"><p class="qhint" style="max-width:220px">QR en actualización para este monto.' + (qrAskHref ? ' Pídelo por WhatsApp:' : '') + '</p>' + (qrAskHref ? '<a class="btn ghost" href="' + qrAskHref + '" target="_blank" rel="noopener">Pedir QR por WhatsApp</a>' : '') + '</div>');
      sheet.innerHTML = shell(1, '<p class="eyebrow">Paso 2 de 3 · Pago con QR</p><h3 id="shTitle">Paga ' + bs(o.total) + '</h3>' + olines(o.lines) +
        '<div class="qrwrap">' + qrBlock + '<div><p class="k">Monto exacto</p><p class="pamt">' + bs(o.total) + '</p><p class="k">Orden <span class="mono">' + o.id + '</span>' + cpyBtn(o.id) + '</p><p class="k">Vence en <b class="mono" id="tm" role="timer" aria-live="off">' + tm() + '</b></p></div></div>' +
        '<p class="k" style="margin:10px 0 0">Cliente: ' + (o.nom ? '<b>' + esc(o.nom) + '</b> · ' : '') + '<b class="mono">' + (getSes() ? fmt(o.cc, o.d) : mask(o.cc, o.d)) + '</b> <button type="button" class="linkb" id="editn">' + (getSes() ? 'Usar otros datos' : 'Editar datos') + '</button></p>' +
        '<p class="muted small" style="margin:4px 0 0">Al pagar aceptas los <a href="#/info/terminos" target="_blank" rel="noopener">términos y la privacidad</a>.</p>' +
        '<ol class="howpay">' + (touch ? '<li>Toca «Guardar QR» para tenerlo en tu galería.</li><li>En tu banco elige pagar con QR, sube esa imagen y ' + amtTxt + '.</li>' : '<li>Abre la app de tu banco y elige pagar con QR.</li><li>Escanea el código y ' + amtTxt + '.</li>') + '<li>Sube la captura de tu comprobante y toca «Ya pagué».</li></ol>' +
        (!realQr && PILOTO ? '<p class="demo">Piloto: este QR es de ejemplo y no cobra nada.</p>' : '') +
        '<div class="proof"><p class="k"><b>Comprobante de pago</b> (captura de pantalla)</p><label class="pfile" for="pfile"><input id="pfile" type="file" accept="image/*,.heic,.heif"><span id="pname">Elegir imagen…</span></label><img id="pprev" alt="Vista previa del comprobante" width="120" hidden><p class="perr" id="perr" role="alert"></p></div>' +
        '<button class="btn primary xl" type="button" id="paid" disabled>Ya pagué</button>' +
        '<p class="muted small">Sin el comprobante no podemos activarte.' + (wa ? ' <a href="https://wa.me/' + wa + '?text=' + encodeURIComponent('Hola MiraUno, ya pagué mi orden ' + o.id + ' (' + bs(o.total) + ') y no puedo subir el comprobante. Aquí te lo envío.') + '" target="_blank" rel="noopener">¿No puedes subirlo? Envíalo por WhatsApp</a>' : '') + '</p>');
      bind();
      timer = setInterval(function () { var t = document.getElementById('tm'); if (!t) return clearInterval(timer); if (Date.now() >= o.expires) { stop(); sExp(); return; } t.textContent = tm(); }, 1000);
      paso(o, 'vio-qr');
      var pf = document.getElementById('pfile'), pb = document.getElementById('paid'), pv = document.getElementById('pprev'), pe = document.getElementById('perr'), pn = document.getElementById('pname');
      function showProof() { if (proof && proof.id === o.id) { pv.src = proof.data; pv.hidden = false; pn.textContent = 'Cambiar imagen'; pb.disabled = false; } }
      showProof();
      pf.onchange = function () {
        var f = pf.files && pf.files[0]; pe.textContent = ''; if (!f) return;
        var kind = f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? 'pdf' : (/^image\//.test(f.type) || (!f.type && /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name))) ? 'img' : '';
        if (kind === 'pdf') { paso(o, 'imagen-error'); pe.textContent = 'Eso es un PDF. Sube una captura de pantalla de tu comprobante (imagen), no el PDF.'; return; }
        if (!kind) { paso(o, 'imagen-error'); pe.textContent = 'Elige una imagen (captura o foto).'; return; }
        if (f.size > 15 * 1024 * 1024) { paso(o, 'imagen-error'); pe.textContent = 'La imagen pesa demasiado. Prueba con una captura de pantalla.'; return; }
        pn.textContent = 'Procesando…';
        shrink(f, function (d) {
          if (!d) { pn.textContent = 'Elegir imagen…'; paso(o, 'imagen-error'); pe.textContent = 'No pudimos leer esa imagen. Toma una captura de pantalla de tu comprobante y súbela.'; return; }
          proof = { id: o.id, data: d }; paso(o, 'imagen-lista'); showProof();
        });
      };
      pb.onclick = function () {
        if (!(proof && proof.id === o.id)) return;
        var imgData = proof.data;
        o.state = 'verifying';
        setPend(o, sessionPin);
        var xs = getSes(); if (xs && xs.ordenes) { xs.ordenes.forEach(function (q) { if (q.id === o.id) q.estado = DEMO ? 'verifying' : 'Verificando'; }); setSes(xs); }
        paso(o, 'ya-pague');
        var previo = Promise.race([flushChain, new Promise(function (r) { setTimeout(r, 6000); })]), enviar = function () { return sendProof(o, imgData); };
        var envio = previo.then(enviar, enviar);
        s3(envio, imgData);
      };
      var dlBtn = document.getElementById('dlqr');
      if (dlBtn) dlBtn.onclick = function () { if (realQr) saveQr(realQr, o, document.getElementById('qhint')); else qrFile(o); };
      document.getElementById('editn').onclick = function () { cc = o.cc; s1({ nom: o.nom, d: o.d, pin: sessionPin, mail: o.mail }); };
    }
    function sExp() {
      var old = o;
      sheet.innerHTML = shell(1, '<p class="eyebrow">El tiempo del QR terminó</p><h3 id="shTitle">¿Ya pagaste?</h3><p class="muted">Si ya pagaste, <b>no pagues de nuevo</b>: sube tu comprobante. Si no pagaste, no se cobró nada.</p>' +
        '<button class="btn primary xl" type="button" id="yapague">Ya pagué: subir comprobante</button><button class="btn ghost xl" type="button" id="renew">No pagué: generar orden nueva</button><button class="btn ghost xl" type="button" id="expx">Cerrar</button>');
      document.getElementById('yapague').onclick = function () { o = old; o.state = 'pending'; o.expires = Date.now() + 1800000; setPend(o); s0(); };
      bind(); document.getElementById('expx').onclick = function () { sheet.close(); };
      document.getElementById('renew').onclick = function () { old.state = 'expired'; writeLS(LAST, old); setPend(null); var c0 = old.cc; x = { p: old.total, save: old.save, lines: old.lines, fromCart: old.fromCart, removeId: old.removeId }; lines = old.lines; sig = old.sig; o = null; cc = c0; s1({ nom: old.nom, d: old.d, mail: old.mail }); };
    }
    // Paso 3 · Verificación y entrega en Bóveda Web.
    function s3(envio, imgData) {
      stop();
      if (envio) envios[o.id] = envio; else envio = envios[o.id] || (DEMO ? Promise.resolve(false) : fetch(estadoUrl(o)).then(function (r) { return r.json(); }).then(function (j) { return !!(j && (j.conComprobante || j.estado === 'Pagado' || j.estado === 'Entregado' || j.estado === 'Sin stock')); }).catch(function () { return false; }));   // sin envío conocido (se recargó la página): no se da por recibido
      var waHref = (!DEMO && wa) ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent('Hola MiraUno, consulta sobre mi orden ' + o.id + ' (' + bs(o.total) + ').') : '';
      sheet.innerHTML = shell(2, '<p class="eyebrow">Paso 3 de 3 · Verificación</p><h3 id="shTitle">Verificando tu pago…</h3><div class="spin" aria-hidden="true"></div><p class="muted">Orden <b class="mono">' + o.id + '</b>' + cpyBtn(o.id) + ' · ' + bs(o.total) + '.</p>' +
        (DEMO ? '<p class="demo">Piloto: la verificación es una simulación. En 2 segundos verás cómo se entrega tu Bóveda Web.</p>'
          : '<p class="muted small">Esto toma unos segundos. <b>Tus accesos aparecerán aquí mismo</b>' + (o.mail ? '. Te enviaremos el comprobante a <b>' + esc(o.mail) + '</b>' : '') + '. Si cierras la ventana, podrás abrirlas siempre en «Mi acceso» con tu número y tu clave MiraUno.</p>' +
            (waHref ? '<a class="btn ghost xl" href="' + waHref + '" target="_blank" rel="noopener">¿Necesitas ayuda? Escríbenos</a>' : '')));
      bind();
      if (!DEMO) {
        poll();
        var id = o.id;
        (envio || Promise.resolve(true)).then(function (llego) {   // solo se dice «recibido» si el servidor lo confirmó
          var sp = sheet.querySelector('.spin'); if (!sp || !sheet.open || !o || o.id !== id) return;
          if (!llego) {
            document.getElementById('shTitle').textContent = 'No pudimos confirmar tu comprobante'; sp.remove();
            var sobra = sheet.querySelector('.shin > p.muted.small'); if (sobra) sobra.remove();
            var aviso = document.createElement('div'); aviso.innerHTML = '<p class="muted">Revisa tu internet y vuelve a enviarlo. Si ya pagaste, no pagues de nuevo.</p><button class="btn primary xl" type="button" id="reenviar">Enviar comprobante otra vez</button>' + waBtn();
            var ay = sheet.querySelector('.shin > a.ghost'); if (ay) ay.remove();
            sheet.querySelector('.shin').appendChild(aviso);
            document.getElementById('reenviar').onclick = function () { if (imgData) s3(sendProof(o, imgData), imgData); else s0(); };
            return;
          }
          // Productos en entrega automática: el servidor ya entregó, así que se muestran las cuentas aquí mismo.
          var sigue = function () { return sp.isConnected && sheet.open && o && o.id === id; };
          var recibido = function () { if (!sigue()) return;
          var viejo = sp.nextElementSibling; while (viejo && viejo.tagName === 'P') { if (viejo.classList.contains('small')) { viejo.remove(); break; } viejo = viejo.nextElementSibling; }
          var ey = sheet.querySelector('.shin .eyebrow'); if (ey) ey.textContent = 'Paso 3 de 3 · Listo';
          sp.remove(); document.getElementById('shTitle').textContent = '¡Pago recibido!';
          var box = document.createElement('div'); box.innerHTML = '<p><span class="vpill pend">Pendiente de revisión</span></p><p class="muted">Te entregamos apenas lo revisemos. No hace falta que esperes aquí: lo verás en «Mi acceso».</p>' + tiempoHtml() + waBtn();
          sheet.querySelector('.shin').appendChild(box);
          var h = sheet.querySelector('.shin > a.ghost'); if (h) h.remove();
          sessionPin = ''; setPend(null); pend = null;   // pedido aceptado: puede seguir comprando
          if (o.fromCart) { cart = []; saveCart(); } else if (o.removeId) { cart = cart.filter(function (c) { return c.id !== o.removeId; }); saveCart(); }
          };
          fetch(estadoUrl(o)).then(function (r) { return r.json(); }).then(function (j) {
            if (!sigue()) return;
            var st = j && j.estado;
            if (st === 'Entregado') { stop(); s2(false, j.accesos, j); }
            else if (st === 'Pagado' || st === 'Sin stock') { stop(); s2(true, j.accesos, j); }
            else recibido();
          }).catch(recibido);
        });
        return;
      }
      var sim = /[?&]sim=(\w+)/.exec(location.search); sim = sim ? sim[1] : 'confirmado';
      vTimer = setTimeout(function () { if (!sheet.open) return; if (sim === 'rechazado') sRej(); else s2(false, demoAccesos(o.lines, o.created)); }, 2400);
    }
    // Producción: pregunta al servidor cada 4 s si el pedido ya cambió de estado.
    function poll() {
      var M = window.MU || {}; if (!M.endpoint) return;
      vTimer = setTimeout(function () {
        if (!sheet.open) return;
        if (Date.now() > o.expires + 600000) return;   // ya envió comprobante: no «vence», solo deja de preguntar
        fetch(estadoUrl(o)).then(function (r) { return r.json(); }).then(function (j) {
          var st = j && j.estado;
          if (st === 'Entregado') s2(false, j.accesos, j);
          else if (st === 'Pagado' || st === 'Sin stock') s2(true, j.accesos, j);
          else if (st === 'Rechazado') sRej();
          else if (st === 'Vencido') sExp();
          else if (st === 'Cancelado') sCan();
          else poll();
        }).catch(poll);
      }, Date.now() - o.created < 120000 ? 2500 : 5000);
    }
    function sCan() {
      var old = o; old.state = 'cancelled'; writeLS(LAST, old); setPend(null);
      sheet.innerHTML = shell(2, '<p class="eyebrow">Orden cancelada</p><h3 id="shTitle">Esta orden fue cancelada</h3><p class="muted">Orden <b class="mono">' + old.id + '</b>. Si ya habías realizado el pago, escríbenos desde la sección de contacto con tu número de orden.</p>' +
        '<button class="btn primary xl" type="button" id="cagn">Crear orden nueva</button><button class="btn ghost xl" type="button" id="canx">Cerrar</button>');
      bind(); document.getElementById('canx').onclick = function () { sheet.close(); };
      document.getElementById('cagn').onclick = function () { var c0 = old.cc; x = { p: old.total, save: old.save, lines: old.lines, fromCart: old.fromCart, removeId: old.removeId }; lines = old.lines; sig = old.sig; o = null; cc = c0; s1({ nom: old.nom, d: old.d, mail: old.mail }); };
    }
    function sRej() {
      o.state = 'rejected'; setPend(o);
      sheet.innerHTML = shell(2, '<p class="eyebrow">Pago no confirmado</p><h3 id="shTitle">No pudimos confirmar tu pago</h3><p class="muted">Orden <b class="mono">' + o.id + '</b>. Si ya pagaste, escríbenos con este número de orden desde la sección de contacto. Si no, puedes volver al QR.</p>' +
        '<button class="btn primary xl" type="button" id="retry">Volver al QR</button>');
      bind(); document.getElementById('retry').onclick = function () { o.state = 'pending'; setPend(o); s0(); };
    }
    // El pago puede confirmarse un instante antes de asignar la cuenta: se vuelve a preguntar unas veces.
    function buscarAccesos(n) {
      if (!n || !o.sk || DEMO || !(window.MU && window.MU.endpoint)) return;
      vTimer = setTimeout(function () {
        if (!sheet.open) return;
        fetch(estadoUrl(o)).then(function (r) { return r.json(); }).then(function (j) {
          if (j && j.accesos && j.accesos.length) pintarAccesos(j.accesos, j); else buscarAccesos(n - 1);
        }).catch(function () { buscarAccesos(n - 1); });
      }, 5000);
    }
    function pintarAccesos(list, extraMeta) {
      var box = document.getElementById('accbox'); if (!box || !list || !list.length) return;
      var meta = { id: o.id, created: o.created, sk: o.sk, nom: o.nom, tel: fmt(o.cc, o.d), mail: o.mail, comprado: extraMeta && extraMeta.comprado, vence: extraMeta && extraMeta.vence, diasRestantes: extraMeta && extraMeta.diasRestantes };
      box.innerHTML = accesosHTML(list, meta);
      var t = document.getElementById('shTitle'); if (t) t.textContent = '¡Tu acceso está listo!';
      var c = document.getElementById('okcopy'); if (c) c.textContent = 'Orden ' + o.id + '. Copia tus datos o guarda tu Ticket en imagen. Podrás volver a verlos 24/7 en «Mi acceso» con tu número y tu clave MiraUno.';
    }
    function tiempoHtml() { return '<p class="eta"><span>Tiempo estimado de activación</span><b>' + estimado() + '</b><small>Atendemos de lunes a sábado, 8:00 a 21:00.</small></p>'; }
    function waBtn() {
      if (!wa) return '';
      var m = 'Hola MiraUno, ya pagué mi orden ' + o.id + ': ' + o.lines.map(function (l) { return l.q + '× ' + l.n; }).join(', ') + ' (' + bs(o.total) + '). Mi número: +' + o.cc + o.d;
      return '<a class="btn primary xl" href="https://wa.me/' + wa + '?text=' + encodeURIComponent(m) + '" target="_blank" rel="noopener">Escribir por WhatsApp</a>';
    }
    function s2(manualDelay, accesos, extraMeta) {
      var auto = !DEMO && !!(window.MU && window.MU.endpoint);
      var copy = auto
        ? (manualDelay
          ? 'Tu pago quedó registrado (orden ' + o.id + '). ' + (accesos && accesos.length ? 'Ya tienes lo disponible. Falta activar: ' + ((extraMeta && extraMeta.falta) || []).join(', ') + '.' : 'Nos comunicaremos contigo por WhatsApp para activarlo.')
          : 'Recibimos tu pago. Orden ' + o.id + '. Aquí tienes tus cuentas listas para usar.')
        : 'Vista previa del piloto (orden ' + o.id + '). Así verá el cliente sus credenciales, su Ticket descargable y el botón de código de TV.';
      sheet.innerHTML = shell(2, '<div class="okb" aria-hidden="true"><i class="okr"></i><i class="okr r2"></i><svg viewBox="0 0 52 52"><circle class="okf" cx="26" cy="26" r="26"/><path d="M15 27.5l8 8 15-17"/></svg></div><p class="eyebrow">Paso 3 de 3 · Listo</p><h3 id="shTitle">' + (accesos && accesos.length ? '¡Tu acceso está listo!' : '¡Pago recibido!') + '</h3>' + (auto && manualDelay ? '<p><span class="vpill pend">Pendiente de activación</span></p>' : '') + '<p class="muted" id="okcopy">' + copy + '</p><div id="accbox"></div>' +
        (auto && manualDelay ? tiempoHtml() + waBtn() : '') +
        '<p class="muted small" style="margin:10px 0 0">Guardado en «Mi acceso» para <b class="mono">' + fmt(o.cc, o.d) + '</b> · Orden <b class="mono">' + o.id + '</b>' + cpyBtn(o.id) + '</p>' +
        '<a class="btn ghost xl" href="#/" id="again">Seguir viendo el catálogo</a>');
      bind(); document.getElementById('again').onclick = function () { sheet.close(); };
      if (accesos && accesos.length) pintarAccesos(accesos, extraMeta); else buscarAccesos(6);
      sessionPin = ''; delete pinMem[o.id];
      o.state = 'confirmed'; writeLS(LAST, o); setPend(null);
      var x1 = DEMO && getSes(); if (x1) { x1.ordenes.forEach(function (q) { if (q.id === o.id) q.estado = 'Verificando'; }); setSes(x1); }
      if (o.fromCart) { cart = []; saveCart(); } else if (o.removeId) { cart = cart.filter(function (c) { return c.id !== o.removeId; }); saveCart(); }
      var sh = sheet.querySelector('.shin'); if (sh) { sh.classList.add('done'); if (navigator.vibrate && !calm.matches) navigator.vibrate(14); }
    }
    function sConf() {
      sheet.innerHTML = shell(0, '<p class="eyebrow">Ya tienes un pedido</p><h3 id="shTitle">Tienes un pedido pendiente de ' + bs(pend.total) + '</h3><p class="muted">Para no duplicar pedidos, continúa el que ya empezaste. Si ya pagaste, no lo canceles: sube tu comprobante.</p>' +
        '<button class="btn primary xl" type="button" id="cont">Continuar el pedido pendiente</button><button class="btn ghost xl" type="button" id="cnew">Cancelar ese y crear uno nuevo</button>');
      bind(); document.getElementById('cont').onclick = function () { o = pend; cc = o.cc; (o.state === 'verifying' ? s3 : s0)(); };
      document.getElementById('cnew').onclick = function () { pend.state = 'cancelled'; writeLS(LAST, pend); setPend(null); pend = null; if (!directo()) s1(''); };
    }
    if (x.resume) { if (!pend) { return; } o = pend; cc = o.cc; if (o.state === 'verifying') s3(); else s0(); }
    else if (pend) { if (pend.sig === sig) { o = pend; cc = o.cc; if (o.state === 'verifying') s3(); else s0(); } else sConf(); }
    else if (!directo()) s1('');
    if (!sheet.open) sheet.showModal();
  }
  sheet.addEventListener('close', function () { clearInterval(timer); clearTimeout(vTimer); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });


  /* ---------- Interacción: foco especular sutil sobre tarjetas (solo puntero fino) ---------- */
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine && !calm.matches) {
    app.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest('.pc'); if (!c) return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--gx', (x * 100).toFixed(0) + '%'); c.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
    });
  }

  /* ---------- Rutas ---------- */
  var state = {};
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#m3d') && logoInst) logoInst.replay(); });
  /* Sesión de «Mi acceso»: vive solo en esta pestaña (sessionStorage) y dura lo mismo que el permiso del servidor (1 hora). */
  var SES = 'muSesion', MIGA = '<nav class="crumb" aria-label="Ruta"><a href="#/">Tienda</a> <span>›</span> <b>Mi acceso y pedidos</b></nav>';
  function getSes() { try { var x = JSON.parse(sessionStorage.getItem(SES) || 'null'); if (x && Date.now() - x.t < 55 * 60000) return x; sessionStorage.removeItem(SES); } catch (e) {} return null; }
  function setSes(x) { try { if (x) sessionStorage.setItem(SES, JSON.stringify(x)); else sessionStorage.removeItem(SES); return true; } catch (e) { return false; } }
  var PERSONA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4.500-6 8-6s7 1.500 8 6" stroke-linecap="round"/></svg>';
  function inicial(n) { var c = String(n || '').trim().charAt(0); return c ? esc(c.toUpperCase()) : PERSONA; }
  function paintUser() {
    var x = getSes(), a = document.querySelector('.vaultb');
    if (a) { a.classList.toggle('isuser', !!x); if (x) { a.innerHTML = '<span aria-hidden="true">' + inicial(x.nom) + '</span>'; a.setAttribute('aria-label', 'Mi perfil'); } else { a.textContent = 'Mi acceso'; a.removeAttribute('aria-label'); } }
    var h = document.querySelector('.hcta a[href="#/info/seguimiento"]'); if (h) h.textContent = x ? 'Mis compras' : 'Mi acceso';
  }
  function logoDe(n) { var m = /netflix|disney|hbo|prime|spotify|canva|capcut|crunchyroll|vix|youtube|surfshark|nord|claude|chatgpt|gemini/i.exec(String(n || '')); return m ? '<img src="logos/' + (m[0].toLowerCase() === 'nord' ? 'nordvpn' : m[0].toLowerCase()) + '.svg?v=2" alt="" width="40" height="40">' : '<span aria-hidden="true">' + inicial(String(n || '').replace(/^\d+×\s*/, '')) + '</span>'; }
  function vencido(f) { var m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(f || ''); return !!m && new Date(+m[3], +m[2] - 1, +m[1], 23, 59, 59).getTime() < Date.now(); }
  // Atención: lunes a sábado, 8:00 a 21:00 (hora de Bolivia).
  function estimado() {
    var t = new Date(Date.now() - 4 * 3600000), d = t.getUTCDay(), h = t.getUTCHours();   // Bolivia = UTC−4, sin horario de verano
    if (d === 0 || (d === 6 && h >= 21)) return 'el lunes por la mañana';
    if (h >= 21) return 'mañana por la mañana';
    return h < 8 ? 'hoy por la mañana, desde las 8:00' : 'alrededor de 1 hora';
  }
  var PLAZO = 'Te lo enviamos en máximo 12 horas de atención (lunes a sábado, 8:00 a 21:00). Si en 24 horas de atención no lo recibes, te devolvemos el dinero de lo que falte.';
  function waAyuda(texto) {
    var w = (window.MU || {}).whatsapp;
    return w ? '<a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/' + w + '?text=' + encodeURIComponent(texto) + '">Escribir por WhatsApp</a>' : '';
  }
  function perfilHTML(x) {
    var filas = [], viejas = [], n = 0;
    function fila(nombre, sub, estado, ok, cuerpo, off) {
      (off ? viejas : filas).push('<details class="mia' + (off ? ' off' : '') + '"><summary><span class="mialg">' + logoDe(nombre) + '</span><span class="miat"><b>' + esc(nombre) + '</b><small>' + esc(sub) + '</small></span><span class="vpill' + (ok ? ' ok' : '') + '">' + esc(estado) + '</span></summary><div class="miab">' + cuerpo + '</div></details>');
    }
    x.ordenes.forEach(function (o) {
      var st = o.estado, pagado = st === 'Entregado' || st === 'Pagado' || st === 'confirmed';
      // Tienda en prueba: un pedido con «Ya pagué» muestra datos de ejemplo (marcados «Demo») hasta que se apruebe de verdad.
      var simulado = DEMO && (st === 'confirmed' || st === 'Verificando') && !(o.accesos && o.accesos.length);
      var lineas = o.lines || String(o.servicios || '').split(' + ').filter(Boolean).map(function (t) { return { n: t.replace(/^\d+×\s*/, '') }; });
      var accs = o.accesos && o.accesos.length ? o.accesos : (simulado ? demoAccesos(lineas, o.creado || o.created) : []);
      var detalle = 'Pedido ' + o.id + ' · ' + bs(o.total || 0), creado = o.creado || o.created;
      var caducado = o.activa === false || vencido(o.vence);
      if (!caducado && accs.length) (o.falta || []).forEach(function (s) {   // entrega parcial
        fila(s, detalle, 'Pendiente', false, '<p class="muted small">' + PLAZO + '</p>' + waAyuda(esIA(s) ? 'Hola MiraUno, quiero activar ' + s + ' de mi ' + detalle + '.' : 'Hola MiraUno, me falta ' + s + ' de mi ' + detalle + '.'));
      });
      if (accs.length) accs.forEach(function (a) {
        var vence = a.vence || o.vence || '';
        if (vencido(vence)) { fila(a.servicio, 'Venció ' + vence, 'Inactiva', false, '<p class="muted small">Este acceso ya venció. ' + esc(detalle) + '.</p>', true); return; }
        fila(a.servicio, vence ? 'Vence ' + vence : detalle, a.demo ? 'Demo' : 'Activo', !a.demo,
          accesosHTML([a], { id: o.id, created: o.creado || o.created, s: o.vt || o.sk || '', nom: o.nombre || o.nom || x.nom || '', tel: x.tel, comprado: o.comprado || fmtDate(o.creado || o.created, true), vence: vence, solo: true, idx: n++ }) +
          '<p class="muted small miaref">' + esc(detalle) + '</p>');
      });
      else {
        var nombre = o.servicios || (o.lines || []).map(function (l) { return l.q + '× ' + l.n; }).join(' + ') || o.id;
        var enRevision = st === 'Verificando' || st === 'verifying';
        var etq = enRevision ? 'Pendiente de revisión' : st === 'Sin stock' ? 'Pendiente de activación' : STATES[st] || st;
        if (st === 'Rechazado') { fila(nombre, detalle, 'Anulada', false, '<p class="muted small">El pago de este pedido no se confirmó. Si ya pagaste, escríbenos por WhatsApp.</p>', true); return; }
        if (caducado && (pagado || st === 'Sin stock')) { fila(nombre, o.vence ? 'Venció ' + o.vence : detalle, 'Inactiva', false, '<p class="muted small">Este acceso ya venció. ' + esc(detalle) + '.</p>', true); return; }
        if (st === 'Pendiente' && creado && Date.now() - creado > 86400000) { fila(nombre, detalle, 'Sin pagar', false, '<p class="muted small">Este pedido no se pagó.</p>', true); return; }
        fila(nombre, detalle, etq, pagado, '<p class="muted small">' + (pagado || st === 'Sin stock' ? 'Tu pago está registrado. Tiempo estimado: <b>' + estimado() + '</b>. ' + PLAZO : enRevision ? 'Recibimos tu pago y está pendiente de revisión. Tiempo estimado: <b>' + estimado() + '</b>.' : 'Comprado: ' + esc(o.comprado || fmtDate(o.creado || o.created, true)) + '. Aquí verás tus datos cuando se confirme el pago.') + '</p>' +
          waAyuda(esIA(detalle) ? 'Hola MiraUno, quiero activar mi ' + detalle + '.' : 'Hola MiraUno, no veo los datos de mi ' + detalle + '.'));
      }
    });
    return '<div class="perfil"><span class="avatar" aria-hidden="true">' + inicial(x.nom) + '</span><div><h1>' + esc(x.nom ? x.nom.split(' ')[0] : 'Mi perfil') + '</h1><p class="muted small">' + esc(x.tel) + '</p></div><button type="button" class="btn ghost" id="salir">Salir</button></div>' +
      '<h2 class="ih">Mis compras</h2><div class="mias">' + (filas.concat(viejas).join('') || '<p class="muted">Todavía no tienes compras.</p>') + '</div>';
  }
  function perfil(x) {
    app.innerHTML = '<div class="wrap pg info mip">' + MIGA + perfilHTML(x) + '</div>';
    document.title = 'Mi perfil · MiraUno';
    document.getElementById('salir').onclick = function () { setSes(null); route(); window.scrollTo(0, 0); };
    var M = window.MU || {};   // los pedidos que aún no tienen acceso se vuelven a consultar
    var faltan = x.ordenes.filter(function (o) { return (!(o.accesos && o.accesos.length) || (o.falta || []).length) && o.activa !== false && /^[A-ZÁ]/.test(o.estado) && (o.vt || o.sk); });
    if (!M.endpoint || !faltan.length) return;
    Promise.all(faltan.map(function (o) {
      return fetch(estadoUrl({ id: o.id, created: o.creado || o.created, sk: o.vt || o.sk })).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.estado || (j.estado === o.estado && !j.accesos)) return false;
        o.estado = j.estado; o.falta = j.falta || []; if (j.accesos) o.accesos = j.accesos; if (j.vence) o.vence = j.vence; return true;
      }).catch(function () { return false; });
    })).then(function (cambios) { if (cambios.indexOf(true) < 0 || !document.getElementById('salir')) return; setSes(x); perfil(x); });
  }
  /* Páginas de confianza e información */
  var STATES = { pending: 'Pendiente de pago', verifying: 'Pendiente de revisión', Verificando: 'Pendiente de revisión', confirmed: PILOTO ? 'Confirmado (simulado en el piloto)' : 'Pago confirmado', rejected: 'Pago no confirmado', expired: 'Vencida', cancelled: 'Cancelada' };
  function info(slug) {
    var I = window.INFO, al = I && I.alias && I.alias[slug]; if (al !== undefined) { location.replace(al ? '#/info/' + al : '#/'); return; }
    var pg = I && I.pages[slug]; document.body.dataset.page = 'info';
    if (!pg) { app.innerHTML = '<div class="wrap sec"><h1 class="h1s">No encontramos esa página</h1><p><a class="btn" href="#/">Volver a la tienda</a></p></div>'; return; }
    var ses = pg.track && location.hash.indexOf('?') < 0 ? getSes() : null;
    if (ses) { perfil(ses); return; }
    var nav = I.order.map(function (k) { return '<a href="#/info/' + k + '"' + (k === slug ? ' aria-current="page"' : '') + '>' + esc(I.pages[k].t.replace(' (borrador)', '')) + '</a>'; }).join('');
    var prof = readLS(PROF) || {}, vcc = prof.cc || '591';
    var body = pg.track
      ? '<div class="vcard"><h3>Entra con tu número y tu clave</h3><p class="muted small">Ingresa tu número de WhatsApp y la <b>clave MiraUno de 4 números</b> que creaste al comprar en MiraUno (no es la contraseña ni el PIN de ninguna plataforma).</p>' +
        '<form id="vform" style="margin-top:10px"><label for="vnum" class="lbl">Número de WhatsApp</label><div class="numrow"><div class="cc"><span class="ccv" id="vccv" aria-hidden="true"></span><select id="vccsel" aria-label="País del número">' + paises.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === vcc ? ' selected' : '') + '>' + p[1] + ' ' + p[2] + ' (+' + p[0] + ')</option>'; }).join('') + '</select></div><input id="vnum" class="finp" type="tel" inputmode="tel" placeholder="7XXXXXXX" value="' + esc(prof.d || '') + '"></div>' +
        '<div class="frow2"><div><label for="vpin" class="lbl">Clave MiraUno (4 números)</label><input id="vpin" class="finp mono" type="tel" inputmode="numeric" maxlength="4" placeholder="••••"></div><div style="display:flex;align-items:flex-end"><button class="btn primary xl" type="submit" id="vbtn" style="margin:0;width:100%">Abrir mi acceso</button></div></div></form>' +
        ((window.MU || {}).whatsapp ? '<a class="btn ghost xl" style="width:100%;margin-top:10px" target="_blank" rel="noopener" href="https://wa.me/' + window.MU.whatsapp + '?text=' + encodeURIComponent('Hola MiraUno, olvidé mi clave. Te escribo desde el número con el que compré.') + '">Olvidé mi clave</a>' : '') +
        '<div id="vout" role="status" aria-live="polite" style="margin-top:12px"></div></div>' +
        '<details class="otros"><summary>Buscar un pedido de este dispositivo</summary><div id="localHist"></div><form id="trk" class="trk" style="margin-top:10px"><div class="trkrow"><input id="trkid" placeholder="MU-1234" autocomplete="off" autocapitalize="characters"><button class="btn ghost" type="submit">Consultar</button></div></form><div id="trkout" role="status" aria-live="polite"></div></details>'
      : pg.body.map(function (b) { return '<h2 class="ih">' + esc(b[0]) + '</h2><p>' + esc(b[1]) + '</p>'; }).join('');
    app.innerHTML = pg.track ? '<div class="wrap pg info mip">' + MIGA + body + '</div>' : '<div class="wrap pg info"><nav class="crumb" aria-label="Ruta"><a href="#/">Tienda</a> <span>›</span> <b>' + esc(pg.t) + '</b></nav><div class="igrid"><nav class="inav" aria-label="Información">' + nav + '</nav><article><h1 class="h1s">' + esc(pg.t) + '</h1>' + body + '</article></div></div>' + contacto();
    document.title = pg.t.replace(' (borrador)', '') + ' · MiraUno';
    if (!pg.track) return;

    function renderOrdenBoveda(ord) {
      var stLabel = STATES[ord.estado] || (ord.estado === 'Sin stock' ? 'Pendiente de activación' : ord.estado);
      var meta = { id: ord.id, created: ord.creado || ord.created, s: ord.vt || ord.sk || '', nom: ord.nombre || ord.nom || '', tel: ord.tel || (ord.cc && ord.d ? fmtTel(ord.cc, ord.d) : ''), comprado: ord.comprado || fmtDate(ord.creado || ord.created, true), vence: ord.vence || '', diasRestantes: ord.diasRestantes };
      var accs = ord.accesos && ord.accesos.length ? ord.accesos : (DEMO && ord.estado === 'confirmed' ? demoAccesos(ord.lines, ord.created) : []);
      return '<div class="vitem"><div class="vhead"><b><span class="mono">' + esc(ord.id) + '</span> · ' + bs(ord.total || 0) + '</b><span class="vpill' + ((ord.estado === 'Entregado' || ord.estado === 'Pagado' || ord.estado === 'confirmed') ? ' ok' : '') + '">' + esc(stLabel) + '</span></div>' +
        (ord.servicios ? '<p class="muted small" style="margin:0 0 6px">' + esc(ord.servicios) + '</p>' : '') +
        (accs.length ? accesosHTML(accs, meta) : '<p class="muted small" style="margin:6px 0 0">Comprado: ' + esc(meta.comprado) + (ord.estado === 'Verificando' || ord.estado === 'verifying' ? ' · Estamos verificando tu comprobante.' : '') + '</p>') +
        '</div>';
    }

    // 1. Si viene desde Link Mágico del correo (#/info/seguimiento?id=MU-XXXX&t=...&s=...)
    var qm = /\?(.+)$/.exec(location.hash || ''), vout = document.getElementById('vout');
    if (qm && window.MU && window.MU.endpoint) {
      var sp = new URLSearchParams(qm[1]), mid = sp.get('id'), mt = sp.get('t'), ms = sp.get('s');
      if (mid && mt) {
        vout.innerHTML = '<p class="muted small">Cargando tu acceso…</p>';
        fetch(window.MU.endpoint + '?id=' + encodeURIComponent(mid) + '&t=' + encodeURIComponent(mt) + (ms ? '&s=' + encodeURIComponent(ms) : ''))
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (j && j.estado) {
              var pendCur = readLS(PEND);
              if (pendCur && pendCur.id === mid && ['Entregado', 'Pagado', 'Sin stock', 'Cancelado', 'Vencido'].indexOf(j.estado) >= 0) setPend(null);
              if (ms && j.porActivar) {
                var vcard = app.querySelector('.vcard'), rcc = prof.cc || '591';
                var servLim = String(j.servicios || 'Tu cuenta').replace(/^\d+×\s*/, '');
                if (vcard) {
                  vcard.innerHTML =
                    '<p><span class="vpill ok">🎁 Pago ya registrado · Orden ' + esc(mid) + '</span></p>' +
                    '<h3 style="margin-top:8px">¡Tu acceso de ' + esc(servLim) + ' está listo!</h3>' +
                    '<p class="muted small">Solo ingresa tu número de WhatsApp y elige tu clave de 4 números para guardar y abrir tu cuenta' + (j.vence ? ' (vigente hasta el <b>' + esc(j.vence) + '</b>)' : '') + '.</p>' +
                    '<form id="rform" style="margin-top:12px">' +
                    '<label for="rnum" class="lbl">Tu número de WhatsApp</label>' +
                    '<div class="numrow"><div class="cc"><span class="ccv" id="rccv" aria-hidden="true"></span><select id="rccsel" aria-label="País del número">' + paises.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === rcc ? ' selected' : '') + '>' + p[1] + ' ' + p[2] + ' (+' + p[0] + ')</option>'; }).join('') + '</select></div><input id="rnum" class="finp" type="tel" inputmode="tel" placeholder="7XXXXXXX" value="' + esc(prof.d || '') + '" required></div>' +
                    '<div class="frow2" style="margin-top:10px"><div><label for="rpin" class="lbl">Crea tu clave (4 números)</label><input id="rpin" class="finp mono" type="tel" inputmode="numeric" maxlength="4" placeholder="Ej. 2580" autocomplete="off" required></div>' +
                    '<div><label for="rnom" class="lbl">Tu nombre <small class="muted">(opcional)</small></label><input id="rnom" class="finp" type="text" maxlength="70" placeholder="Ej. Carlos" value="' + esc(prof.nom || '') + '"></div></div>' +
                    '<p class="fhint">Tú eliges estos 4 números. Con tu número y esta clave verás tu cuenta y pedirás tus códigos de Netflix 24/7 desde cualquier dispositivo.</p>' +
                    '<button class="btn primary xl" type="submit" id="rbtn" style="width:100%;margin-top:10px">Activar y ver mi cuenta</button>' +
                    '<div id="rout" role="alert" style="margin-top:10px"></div></form>';
                  var rsel = document.getElementById('rccsel'), rcv = document.getElementById('rccv'), rnum = document.getElementById('rnum'), rpin = document.getElementById('rpin'), rnom = document.getElementById('rnom'), rf = document.getElementById('rform'), rout = document.getElementById('rout');
                  var updR = function () { rcc = rsel.value; var p0 = paises.filter(function (x) { return x[0] === rcc; })[0] || paises[0]; rcv.textContent = p0[1] + ' +' + p0[0]; };
                  rsel.onchange = updR; updR();
                  rpin.addEventListener('input', function () { rpin.value = rpin.value.replace(/\D/g, '').slice(0, 4); });
                  (rnum.value ? rpin : rnum).focus();
                  rf.onsubmit = function (ev) {
                    ev.preventDefault();
                    var pr = parseTelInput(rnum.value, rcc);
                    if (pr.cc !== rcc) { rcc = pr.cc; rsel.value = rcc; updR(); }
                    var rd = pr.d, rp = rpin.value.replace(/\D/g, ''), rn = rnom.value.trim(), rb = document.getElementById('rbtn');
                    if (!okTel(rcc, rd)) { rout.innerHTML = '<p class="err">' + (rcc === '591' ? 'Escribe los 8 dígitos de tu WhatsApp boliviano (empieza con 6 o 7).' : 'Revisa tu número de WhatsApp.') + '</p>'; rnum.focus(); return; }
                    if (!/^\d{4}$/.test(rp)) { rout.innerHTML = '<p class="err">Elige una clave de 4 números (ej. 2580).</p>'; rpin.focus(); return; }
                    rb.disabled = true; rb.textContent = 'Activando tu cuenta…'; rout.innerHTML = '';
                    fetch(window.MU.endpoint, {
                      method: 'POST',
                      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                      body: JSON.stringify({ accion: 'reclamarAcceso', k: (window.MU && window.MU.clave) || '', id: mid, creado: mt, s: ms, tel: '+' + rcc + rd, pin: rp, nombre: rn })
                    }).then(function (r2) { return r2.json(); }).then(function (j2) {
                      if (!j2 || !j2.ok || !j2.orden) {
                        rb.disabled = false; rb.textContent = 'Activar y ver mi cuenta';
                        rout.innerHTML = '<p class="err">' + (j2 && j2.error === 'ya-activado' ? 'Este enlace ya fue activado. Entra en «Mi acceso» con el número y la clave que elegiste.' : 'No pudimos activar el enlace. Intenta de nuevo.') + '</p>';
                        return;
                      }
                      writeLS2(PROF, { nom: rn || prof.nom || '', cc: rcc, d: rd, mail: prof.mail || '' });
                      saveHist({ id: mid, created: Number(mt), sk: ms, total: j2.orden.total || 0, state: 'Entregado', nom: rn, cc: rcc, d: rd, servicios: j2.orden.servicios || '' });
                      try { history.replaceState(null, '', '#/info/seguimiento'); } catch (e) {}
                      var curS = getSes(), ordR = Object.assign({ sk: ms }, j2.orden), lstR = [ordR];
                      if (curS && curS.d === rd) (curS.ordenes || []).forEach(function (q) { if (q.id !== mid) lstR.push(q); });
                      var sesR = { t: Date.now(), nom: rn || (curS && curS.nom) || '', tel: fmtTel(rcc, rd), cc: rcc, d: rd, pin: rp, mail: (curS && curS.mail) || '', ordenes: lstR };
                      setSes(sesR); paintUser(); perfil(sesR); window.scrollTo(0, 0);
                    }).catch(function () {
                      rb.disabled = false; rb.textContent = 'Activar y ver mi cuenta';
                      rout.innerHTML = '<p class="err">Error de conexión. Intenta otra vez.</p>';
                    });
                  };
                  return;
                }
              }
              if (ms) {
                var pTel = parseTelInput(j.tel || '', '591');
                saveHist({ id: mid, created: Number(mt), sk: ms, total: j.total || 0, state: j.estado, nom: j.nombre || '', cc: pTel.cc, d: pTel.d, mail: j.email || '', servicios: j.servicios || '' });
                try { history.replaceState(null, '', '#/info/seguimiento'); } catch (e) {}
                if (j.tel && pTel.d) {
                  var curSes = getSes(), ordObj = { id: mid, creado: Number(mt), sk: ms, estado: j.estado, nombre: j.nombre, email: j.email, tel: j.tel, servicios: j.servicios, total: j.total, comprado: j.comprado, vence: j.vence, diasRestantes: j.diasRestantes, accesos: j.accesos, falta: j.falta };
                  var listaSes = [ordObj];
                  if (curSes && curSes.d === pTel.d) (curSes.ordenes || []).forEach(function (q) { if (q.id !== mid) listaSes.push(q); });
                  var sesNueva = { t: Date.now(), nom: j.nombre || (curSes && curSes.nom) || '', tel: fmtTel(pTel.cc, pTel.d), cc: pTel.cc, d: pTel.d, mail: j.email || (curSes && curSes.mail) || '', ordenes: listaSes };
                  setSes(sesNueva); paintUser(); perfil(sesNueva); return;
                }
              }
              vout.innerHTML = '<div class="vlist">' + renderOrdenBoveda({ id: mid, creado: Number(mt), sk: ms, estado: j.estado, nombre: j.nombre, tel: j.tel, servicios: j.servicios, total: j.total, comprado: j.comprado, vence: j.vence, diasRestantes: j.diasRestantes, accesos: j.accesos }) + '</div>';
            } else vout.innerHTML = '<p class="muted">No encontramos esa orden. Verifica tu enlace o consulta con tu número y clave MiraUno.</p>';
          }).catch(function () { vout.innerHTML = '<p class="muted">No pudimos conectar con el servidor en este momento.</p>'; });
      }
    }

    // 2. Pedidos guardados en este dispositivo (carga automática si es el mismo navegador)
    var histBox = document.getElementById('localHist'), localList = [];
    [readLS(PEND), readLS(LAST)].concat(readLS(HIST) || []).forEach(function (o) {
      if (o && o.id && !localList.some(function (x) { return x.id === o.id; })) localList.push(o);
    });
    if (localList.length && histBox) {
      histBox.innerHTML = '<div class="vlist" id="lhlist">' + localList.slice(0, 5).map(function (o, idx) {
        var servTxt = o.servicios || (o.lines || []).map(function (l) { return l.q + '× ' + l.n; }).join(' + ');
        return '<div class="vitem" data-lidx="' + idx + '"><div class="vhead"><b><span class="mono">' + esc(o.id) + '</span> · ' + bs(o.total) + '</b><span class="vpill">' + esc(STATES[o.state] || o.state) + '</span></div>' +
          '<p class="muted small" style="margin:0 0 8px">' + (o.nom ? '<b>' + esc(o.nom) + '</b> · ' : '') + 'Comprado: ' + fmtDate(o.created, true) + (servTxt ? ' · ' + esc(servTxt) : '') + '</p>' +
          '<button type="button" class="btn ghost" data-openlocal="' + idx + '">Ver mis cuentas / estado</button><div class="lout"></div></div>';
      }).join('') + '</div>';
      histBox.addEventListener('click', function (ev) {
        var b = ev.target.closest && ev.target.closest('[data-openlocal]'); if (!b) return;
        var ord = localList[+b.dataset.openlocal], out = b.parentNode.querySelector('.lout'), M = window.MU || {};
        if (!ord || !out) return;
        if (DEMO && !(ord.sk && /^[A-ZÁ]/.test(ord.state))) { out.innerHTML = renderOrdenBoveda(   /* estados en mayúscula = vienen del servidor (venta real) */{ id: ord.id, created: ord.created, sk: ord.sk, estado: ord.state, nom: ord.nom, cc: ord.cc, d: ord.d, total: ord.total, lines: ord.lines }); b.hidden = true; return; }
        if (!M.endpoint) return;
        b.disabled = true; b.textContent = 'Consultando…';
        fetch(estadoUrl(ord)).then(function (r) { return r.json(); }).then(function (j) {
          b.hidden = true;
          if (j && j.estado) {
            var pendCur2 = readLS(PEND);
            if (pendCur2 && pendCur2.id === ord.id && ['Entregado', 'Pagado', 'Sin stock', 'Cancelado', 'Vencido'].indexOf(j.estado) >= 0) setPend(null);
            saveHist({ id: ord.id, created: ord.created, sk: ord.sk, total: j.total || ord.total, state: j.estado, nom: j.nombre || ord.nom, cc: ord.cc, d: ord.d, mail: j.email || ord.mail, lines: ord.lines, servicios: j.servicios || ord.servicios });
          }
          out.innerHTML = renderOrdenBoveda({ id: ord.id, creado: ord.created, sk: ord.sk, estado: (j && j.estado) || ord.state, nombre: (j && j.nombre) || ord.nom, tel: (j && j.tel) || (ord.cc ? fmtTel(ord.cc, ord.d) : ''), servicios: j && j.servicios, total: (j && j.total) || ord.total, comprado: j && j.comprado, vence: j && j.vence, diasRestantes: j && j.diasRestantes, accesos: j && j.accesos });
        }).catch(function () { b.disabled = false; b.textContent = 'Reintentar'; });
      });
    }

    // 3. Formulario universal (Teléfono + PIN 4 dígitos) para entrar desde cualquier otro celular/navegador
    var vsel = document.getElementById('vccsel'), vcv = document.getElementById('vccv'), vnum = document.getElementById('vnum'), vpin = document.getElementById('vpin'), vf = document.getElementById('vform');
    if (vsel && vcv) {
      var updV = function () { vcc = vsel.value; var p = paises.filter(function (x) { return x[0] === vcc; })[0] || paises[0]; vcv.textContent = p[1] + ' +' + p[0]; };
      vsel.onchange = updV; updV();
    }
    if (vpin) vpin.addEventListener('input', function () { vpin.value = vpin.value.replace(/\D/g, '').slice(0, 4); });
    if (vf) vf.onsubmit = function (e) {
      e.preventDefault();
      var parsed = parseTelInput(vnum.value, vcc);
      if (parsed.cc !== vcc && vsel) { vcc = parsed.cc; vsel.value = vcc; if (vcv) { var pr = paises.filter(function (x) { return x[0] === vcc; })[0] || paises[0]; vcv.textContent = pr[1] + ' +' + pr[0]; } }
      var d = parsed.d;
      var pin = vpin.value.replace(/\D/g, ''), vb = document.getElementById('vbtn'), M = window.MU || {};
      if (!okTel(vcc, d) || !/^\d{4}$/.test(pin)) { vout.innerHTML = '<p class="err">' + (vcc === '591' && !/^[67]\d{7}$/.test(d) ? 'Ingresa los 8 dígitos de tu WhatsApp boliviano y tu clave MiraUno de 4 números.' : 'Ingresa tu número de WhatsApp válido y tu clave MiraUno de 4 números.') + '</p>'; return; }
      var sigPin = DEMO ? demoPinSig(vcc, d, pin) : '';
      var locales = DEMO ? localList.filter(function (o) { return (o.cc || '591') === vcc && o.d === d && (!o.ph || o.ph === sigPin); }) : [];
      function boton(t, off) { vb.disabled = off; vb.textContent = t; }
      function entrar(ordenes) {
        var lista = ordenes.slice();
        locales.forEach(function (o) {   // compras simuladas en este navegador (solo en la demo)
          var i = -1; lista.forEach(function (x, k) { if (x.id === o.id) i = k; });
          var sim = { id: o.id, created: o.created, sk: o.sk, estado: o.state, nom: o.nom, total: o.total, lines: o.lines };
          if (i < 0) lista.push(sim); else if (o.state === 'confirmed' && !(lista[i].accesos && lista[i].accesos.length)) lista[i] = sim;
        });
        if (!lista.length) return false;
        var nom = ''; lista.forEach(function (o) { nom = nom || o.nombre || o.nom || ''; });
        var mail = ''; lista.forEach(function (o) { mail = mail || o.email || ''; });
        var x = { t: Date.now(), nom: nom, tel: fmtTel(vcc, d), cc: vcc, d: d, pin: pin, mail: mail, ordenes: lista };
        if (setSes(x)) { route(); window.scrollTo(0, 0); } else { paintUser(); perfil(x); }
        return true;
      }
      var sinCompras = '<p class="muted">No encontramos compras con ese número y esa clave. Revisa los dos.</p>';
      if (!M.endpoint) { if (!entrar([])) vout.innerHTML = sinCompras; return; }
      boton('Buscando…', true);
      fetch(M.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ accion: 'miAcceso', k: M.clave || '', tel: '+' + vcc + d, pin: pin })
      }).then(function (r) { return r.json(); }).then(function (j) {
        boton('Abrir mi acceso', false);
        if (entrar((j && j.ok && j.ordenes) || [])) return;
        vout.innerHTML = j && j.error === 'bloqueado' ? '<p class="err">' + esc(j.msg || 'Demasiados intentos. Intenta más tarde.') + '</p>'
          : j && j.error === 'no-coincide' ? '<p class="err">El número o la clave MiraUno no coinciden. Revisa los dos.</p>' : sinCompras;
      }).catch(function () { boton('Abrir mi acceso', false); if (!entrar([])) vout.innerHTML = '<p class="err">Error de conexión. Intenta nuevamente.</p>'; });
    };

    // 4. Búsqueda clásica por MU-XXXX en este navegador
    var f = document.getElementById('trk'); if (f) f.onsubmit = function (e) {
      e.preventDefault(); var id = document.getElementById('trkid').value.trim().toUpperCase(), out = document.getElementById('trkout'), found = null;
      localList.forEach(function (o) { if (!found && o && o.id === id) found = o; });
      if (!found) { out.innerHTML = '<p class="muted">Esa orden no se creó en este navegador. Usa arriba tu número + clave MiraUno de 4 números para recuperarla desde el servidor.</p>'; return; }
      out.innerHTML = renderOrdenBoveda({ id: found.id, created: found.created, sk: found.sk, estado: found.state, nom: found.nom, cc: found.cc, d: found.d, total: found.total, lines: found.lines });
      var M = window.MU || {};
      if (!DEMO && M.endpoint && found.created) {
        fetch(estadoUrl(found)).then(function (r) { return r.json(); }).then(function (j) {
          if (j && j.estado) out.innerHTML = renderOrdenBoveda({ id: found.id, creado: found.created, sk: found.sk, estado: j.estado, nombre: j.nombre || found.nom, tel: j.tel, servicios: j.servicios, total: j.total || found.total, comprado: j.comprado, vence: j.vence, diasRestantes: j.diasRestantes, accesos: j.accesos });
        }).catch(function () {});
      }
    };
  }
  function footLinks() { var el = document.getElementById('flinks'), I = window.INFO; if (el && I) el.innerHTML = I.order.map(function (k) { return '<a href="#/info/' + k + '">' + esc(I.pages[k].t.replace(' (borrador)', '')) + '</a>'; }).join(''); }
  function route() {
    onCartSync = null;
    var h = location.hash || '#/', m = h.match(/^#\/p\/([\w-]+)/), im = h.match(/^#\/info\/([\w-]+)/);
    document.title = 'MiraUno · Elige. Paga. Disfruta.';
    if (im) info(im[1]);
    else if (m) product(m[1]);
    else {
      var cm = h.match(/c=([^&]+)/); if (cm) state.cat = decodeURIComponent(cm[1]);
      home(state);
      if (!state.partial && !document.querySelector('#m3d .m3d-in')) mountLogo();
      if (h === '#faq') document.getElementById('faq').scrollIntoView();
    }
    if (h !== '#faq' && h.indexOf('#contacto') !== 0) window.scrollTo(0, 0);
    paintBar(); paintUser();
    if (volverY != null) { window.scrollTo({ top: volverY, behavior: 'instant' }); volverY = null; }
  }
  window.addEventListener('hashchange', route);
  // El botón del perfil abre «Mi acceso» y, al tocarlo otra vez, vuelve a donde estabas.
  var antes = null, volverY = null;
  var vb0 = document.querySelector('.vaultb');
  if (vb0) vb0.addEventListener('click', function (e) {
    e.preventDefault();
    if (/^#\/info\/seguimiento/.test(location.hash)) { volverY = antes ? antes.y : 0; location.hash = antes ? antes.h : '#/'; }
    else { antes = { h: location.hash || '#/', y: window.scrollY }; location.hash = '#/info/seguimiento'; }
  });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.qs .qa'); if (!b) return; e.preventDefault(); var id = b.parentNode.dataset.id, a = b.dataset.a, tec = e.detail === 0;
    if (a === 'open') { qsAbrir(id, tec); paintCards(); a = 'add'; }
    else if (a === 'add') { qsAbrir(id, tec); addToCart(id, 1, true); }
    else { qsAbrir(id, tec); cart.forEach(function (l) { if (l.id === id) l.q--; }); cart = cart.filter(function (l) { return l.q > 0; }); if (!qtyOf(id)) { clearTimeout(qsOpen[id]); delete qsOpen[id]; } saveCart(); }
    var nb = document.querySelector('.qs[data-id="' + id + '"] [data-a="' + a + '"]'); if (nb && !nb.disabled) nb.focus({ preventScroll: true }); else { var any = document.querySelector('.qs[data-id="' + id + '"] .qa'); if (any) any.focus({ preventScroll: true }); } });
  document.addEventListener('focusout', function (e) { var q = e.target.closest && e.target.closest('.qs.on'); if (!q) return; var id = q.dataset.id; if (qsOpen[id] !== 0) return; setTimeout(function () { var f = document.activeElement; if (!(f && f.closest && f.closest('.qs[data-id="' + id + '"]'))) qsCerrar(id); }, 0); });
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
    if (el && target === 'arma') el.hidden = false;
    if (el) el.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
  });
  footLinks(); route();
})();
