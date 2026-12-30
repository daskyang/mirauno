// Panel del dueño: modo regalo con pago ya cargado (eliges qué cuenta mandar y el cliente pone su número + su PIN al abrir el link).
(function () {
  'use strict';
  var M = window.MU || {}, $ = function (id) { return document.getElementById(id); };
  var SERVICIOS = ['Netflix', 'Disney+', 'Disney+ Premium', 'HBO Max', 'HBO Max Platino', 'Prime Video', 'Spotify Cuenta Asignada', 'YouTube Premium', 'Crunchyroll', 'Vix Premium', 'Canva Pro', 'Canva Edu', 'CapCut Pro', 'Claude Pro', 'ChatGPT Plus', 'Gemini Pro', 'Surfshark VPN', 'Nord VPN', 'Spotify Premium'];
  var VIDEO_RE = /netflix|disney|hbo|prime|crunchyroll|vix/i;
  var PRECIOS = { 'Netflix': 30, 'Disney+': 20, 'Disney+ Premium': 35, 'HBO Max': 20, 'HBO Max Platino': 30, 'Prime Video': 20, 'Spotify Cuenta Asignada': 25, 'YouTube Premium': 25, 'Crunchyroll': 25, 'Vix Premium': 20, 'Canva Pro': 35, 'Canva Edu': 20, 'CapCut Pro': 25, 'Claude Pro': 178, 'ChatGPT Plus': 178, 'Gemini Pro': 30, 'Surfshark VPN': 20, 'Nord VPN': 20, 'Spotify Premium': 45 };
  var PRECIOS_COMBO = { 'Prime Video': 10 }, DTO = 5;
  var token = '', datos = null, envio = '', precioManual = false;
  try { token = sessionStorage.getItem('muAdm') || ''; } catch (e) {}
  var ERR = {
    'clave': 'Usuario o contraseña incorrectos.', 'bloqueado': 'Demasiados intentos. Espera 15 minutos.', 'sesion': 'Tu sesión venció. Entra otra vez.',
    'sin-clave': 'Falta crear ADMIN_CLAVE (mínimo 12 caracteres) en las Propiedades del script.', 'tel': 'Revisa el número de WhatsApp (o déjalo vacío para modo regalo).',
    'total': 'Revisa el monto.', 'correo': 'Revisa el correo.', 'cuentas': 'Elige al menos una cuenta para enviar.', 'servicio': 'Ese servicio no existe.',
    'falta-clave': 'Falta la contraseña de la cuenta.', 'pin': 'La clave son 4 números.', 'vence': 'La fecha de vencimiento va como 31/01/2027.',
    'vence-cliente': 'La fecha de corte debe ser futura.', 'sin-stock': 'No quedan perfiles libres en ',
    'falta-datos': 'Falta el usuario o la contraseña.', 'fecha': 'Revisa la fecha.', 'perfiles': 'Escribe de 1 a 8 perfiles.', 'existe': 'Esa cuenta ya está registrada en Inventario.',
    'estado': 'Ese pedido ya no está pendiente.', 'no-encontrado': 'No encontré ese registro.', 'ocupado': 'El servidor está ocupado. Reintenta.'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }
  function api(body) {
    body.accion = 'admin'; body.k = M.clave || '';
    if (token && body.op !== 'login') body.token = token;
    return fetch(M.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok) return j;
        var code = j && j.error, txt = ERR[code] ? ERR[code] + (code === 'sin-stock' ? (j.servicio || '') + '. Elige «Otro perfil en esta misma cuenta» o pega una cuenta nueva.' : '') : 'El servidor no respondió como panel. ¿Ya publicaste la versión nueva del Apps Script?';
        if (code === 'sesion') salir();
        throw new Error(txt);
      }, function () { throw new Error('No hay conexión con el servidor.'); });
  }
  function ver(dentro) { $('login').hidden = dentro; $('panel').hidden = !dentro; $('salir').hidden = !dentro; }
  function salir() { token = ''; datos = null; try { sessionStorage.removeItem('muAdm'); } catch (e) {} $('lista').innerHTML = $('clientes').innerHTML = $('clista').innerHTML = ''; ver(false); }
  function hoy() { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function limpiaTel(raw) { var d = String(raw || '').replace(/\D/g, ''); return d.length === 8 ? '591' + d : d; }
  function wa(tel) { var d = limpiaTel(tel); return d ? 'https://wa.me/' + d : 'https://wa.me/'; }

  function calcTotal(servs) {
    if (!servs.length) return 0;
    var sinCombo = ['Claude Pro', 'ChatGPT Plus', 'Gemini Pro'];
    if (servs.length === 1 || servs.some(function (s) { return sinCombo.indexOf(s) >= 0; })) {
      return servs.reduce(function (a, s) { return a + (PRECIOS[s] || 0); }, 0);
    }
    return servs.reduce(function (a, s, i) {
      return a + (PRECIOS_COMBO[s] && servs.indexOf(s) === i && servs.some(function (t) { return t !== s; }) ? PRECIOS_COMBO[s] : (PRECIOS[s] || 0));
    }, 0) - DTO * (servs.length - 1);
  }

  function cuentasCargadas() { return (datos && datos.cuentas) || []; }

  function detectarServicio(texto) {
    var t = norm(texto);
    var pares = [['disney+ premium', 'Disney+ Premium'], ['disney premium', 'Disney+ Premium'], ['disney', 'Disney+'], ['hbo max platino', 'HBO Max Platino'], ['hbo platino', 'HBO Max Platino'], ['hbo', 'HBO Max'], ['netflix', 'Netflix'], ['prime', 'Prime Video'], ['crunchyroll', 'Crunchyroll'], ['vix', 'Vix Premium'], ['spotify', 'Spotify Cuenta Asignada'], ['youtube', 'YouTube Premium'], ['canva edu', 'Canva Edu'], ['canva', 'Canva Pro'], ['capcut', 'CapCut Pro'], ['claude', 'Claude Pro'], ['chatgpt', 'ChatGPT Plus'], ['gemini', 'Gemini Pro'], ['surfshark', 'Surfshark VPN'], ['nord', 'Nord VPN']];
    for (var i = 0; i < pares.length; i++) if (t.indexOf(pares[i][0]) >= 0) return pares[i][1];
    return '';
  }
  function parsearBloqueCuenta(texto) {
    var lineas = String(texto || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    function tras(nombres) {
      var re = new RegExp('(^|[^a-z0-9@._+-])(' + nombres + ')\\s*\\*?\\s*[:=]', 'i');
      for (var i = 0; i < lineas.length; i++) {
        var m = re.exec(lineas[i]); if (!m) continue;
        var r = lineas[i].slice(m.index + m[0].length).replace(/^[\s*]+/, '').replace(/\*+$/, '').trim();
        return r || (lineas[i + 1] || '').replace(/^\*+|\*+$/g, '').trim();
      }
      return '';
    }
    var d = { servicio: detectarServicio(texto), usuario: tras('usuario|correo|e-?mail|cuenta'), clave: tras('contrase[nñ]a|password|clave|pass'), perfil: tras('perfil|pantalla'), pin: tras('pin'), vence: tras('fecha de corte|vence|vencimiento|expira') };
    if (!d.usuario && !d.clave) {
      var sinServ = lineas.filter(function (l) { return !(detectarServicio(l) && l.split(/\s+/).length <= 3); });
      d.usuario = sinServ[0] || ''; d.clave = sinServ[1] || ''; d.perfil = sinServ[2] || ''; d.pin = (sinServ[3] || '').replace(/\D/g, '');
    } else if (!d.usuario) {
      var em = lineas.filter(function (x) { return /^\S+@\S+\.\S+$/.test(x); })[0];
      if (em) d.usuario = em;
    }
    var f = /(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/.exec(d.vence || texto);
    d.vence = f ? ('0' + f[1]).slice(-2) + '/' + ('0' + f[2]).slice(-2) + '/' + f[3] : '';
    d.pin = String(d.pin || '').replace(/\D/g, '').slice(0, 8);
    return d;
  }

  function cargar() {
    $('msg').textContent = 'Cargando tus cuentas…';
    return api({ op: 'datos' }).then(function (j) {
      datos = j;
      if (j.catalogo && j.catalogo.precios) PRECIOS = j.catalogo.precios;
      if (j.catalogo && j.catalogo.preciosCombo) PRECIOS_COMBO = j.catalogo.preciosCombo;
      if (j.catalogo && j.catalogo.dto) DTO = j.catalogo.dto;
      $('msg').textContent = '';
      pintar();
      pintarSelectorRapidoCuentas();
      if (!$('cuentas').children.length) inicializarEnvioPorDefecto();
      else [].forEach.call($('cuentas').children, function (d) { poblarOpcionesCuenta(d); });
    }).catch(function (e) { $('msg').textContent = $('lmsg').textContent = e.message; });
  }

  function color(estado) { return estado === 'Entregado' || estado === 'Pagado' ? ' ok' : estado === 'Verificando' || estado === 'Sin stock' || estado === 'Pendiente' ? ' warn' : ' bad'; }

  // Muestra arriba las cuentas que tienes cargadas en Inventario (ej. youtubediciembre69@gmail.com) para elegir con 1 toque
  function pintarSelectorRapidoCuentas() {
    var ctas = cuentasCargadas(), box = $('cargadas-box');
    if (!ctas.length) {
      box.innerHTML = '<p class="mut">Aún no tienes cuentas cargadas en Inventario: pega los datos abajo o agrégala en la pestaña <b>Cuentas</b>.</p>';
      return;
    }
    box.innerHTML = '<label style="margin-top:4px">Tus cuentas cargadas (toca cuál vas a enviar):</label>' +
      ctas.map(function (c, idx) {
        return '<button type="button" class="ctabtn" data-pick-cta="' + idx + '">' +
          '<span><b>' + esc(c.servicio) + '</b> · <span class="mut">' + esc(c.usuario) + '</span></span>' +
          '<span class="pill' + (c.libres > 0 ? ' ok' : ' warn') + '">' + (c.libres > 0 ? c.libres + ' libre' + (c.libres === 1 ? '' : 's') : c.ocupados + ' en uso') + '</span>' +
        '</button>';
      }).join('');
    marcarCuentaActivaUI();
  }

  function marcarCuentaActivaUI() {
    var primero = $('cuentas').children[0];
    var val = primero ? primero.querySelector('[data-f=origen]').value : '';
    document.querySelectorAll('[data-pick-cta]').forEach(function (b) {
      var c = cuentasCargadas()[+b.dataset.pickCta];
      b.classList.toggle('on', !!c && val === 'cta:' + c.servicio + '|' + c.usuario);
    });
  }

  function actualizarPrecioAuto() {
    if (precioManual) return;
    var servs = [].map.call($('cuentas').children, function (d) { return servicioDeBloque(d); });
    $('vtot').value = calcTotal(servs);
  }

  function servicioDeBloque(d) {
    var orig = d.querySelector('[data-f=origen]').value;
    if (orig.indexOf('cta:') === 0) return orig.slice(4).split('|')[0];
    return d.querySelector('[data-f=servicio]').value;
  }

  function poblarOpcionesCuenta(d, preferirCtaIdx, preferirFila) {
    var ctas = cuentasCargadas(), selOrig = d.querySelector('[data-f=origen]'), prev = selOrig.value;
    var opts = ctas.map(function (c) {
      var val = 'cta:' + c.servicio + '|' + c.usuario;
      return '<option value="' + esc(val) + '">📦 ' + esc(c.servicio) + ' · ' + esc(c.usuario) + ' (' + (c.libres > 0 ? c.libres + ' libres' : 'crear/usar perfil') + ')</option>';
    });
    opts.push('<option value="nueva">➕ Otra cuenta nueva (pegar o escribir datos)</option>');
    selOrig.innerHTML = opts.join('');
    if (preferirCtaIdx !== undefined && ctas[preferirCtaIdx]) {
      selOrig.value = 'cta:' + ctas[preferirCtaIdx].servicio + '|' + ctas[preferirCtaIdx].usuario;
    } else if (prev && [].some.call(selOrig.options, function (o) { return o.value === prev; })) {
      selOrig.value = prev;
    } else if (ctas.length) {
      selOrig.value = 'cta:' + ctas[0].servicio + '|' + ctas[0].usuario;
    } else {
      selOrig.value = 'nueva';
    }
    actualizarSubOpcionesBloque(d, preferirFila);
  }

  function actualizarSubOpcionesBloque(d, preferirFila) {
    var orig = d.querySelector('[data-f=origen]').value;
    var boxCta = d.querySelector('[data-box=cta]'), boxNueva = d.querySelector('[data-box=nueva]'), boxNuevoPf = d.querySelector('[data-box=nuevopf]');
    var selPf = d.querySelector('[data-f=perfilSel]');
    if (orig.indexOf('cta:') === 0) {
      boxCta.hidden = false; boxNueva.hidden = true;
      var partes = orig.slice(4).split('|'), serv = partes[0], usu = partes.slice(1).join('|');
      var cta = cuentasCargadas().filter(function (c) { return c.servicio === serv && c.usuario === usu; })[0];
      var libres = (cta && cta.perfilesLibres) || [];
      var pfHtml = '';
      if (libres.length) {
        pfHtml += '<option value="auto">⚡ Siguiente perfil libre (' + esc(libres[0].perfil || 'Perfil libre') + (libres[0].pin ? ' · PIN ' + esc(libres[0].pin) : '') + ')</option>';
        libres.forEach(function (pf) {
          pfHtml += '<option value="fila:' + pf.fila + '">🎯 ' + esc(pf.perfil || 'Perfil') + (pf.pin ? ' (PIN ' + esc(pf.pin) + ')' : '') + '</option>';
        });
      }
      pfHtml += '<option value="extra">➕ Asignar otro perfil en esta misma cuenta (' + esc(usu) + ')</option>';
      selPf.innerHTML = pfHtml;
      if (preferirFila) selPf.value = 'fila:' + preferirFila;
      else if (!libres.length) selPf.value = 'extra';
      boxNuevoPf.hidden = selPf.value !== 'extra';
    } else {
      boxCta.hidden = true; boxNueva.hidden = false;
      var servManual = d.querySelector('[data-f=servicio]').value;
      d.querySelector('[data-box=resto]').hidden = !VIDEO_RE.test(servManual);
    }
    marcarCuentaActivaUI();
    actualizarPrecioAuto();
  }

  function bloque(preferirCtaIdx, preferirFila) {
    var n = $('cuentas').children.length + 1, d = document.createElement('fieldset');
    d.className = 'subcard';
    d.innerHTML =
      '<div class="row"><label style="margin:0;flex:1">Cuenta a enviar' + (n > 1 ? ' (' + n + ')' : '') + '<select data-f="origen"></select></label>' +
      (n > 1 ? '<button type="button" class="sm" data-quitar style="margin-top:18px">Quitar</button>' : '') + '</div>' +
      '<div data-box="cta">' +
        '<label>Qué perfil enviar<select data-f="perfilSel"></select></label>' +
        '<div class="g2" data-box="nuevopf" hidden>' +
          '<label>Nombre del perfil (opc.)<input data-f="extraPerfil" maxlength="40" placeholder="Ej. Perfil 2"></label>' +
          '<label>PIN del perfil (opc.)<input data-f="extraPin" inputmode="numeric" maxlength="8" placeholder="Ej. 1234"></label>' +
        '</div>' +
      '</div>' +
      '<div data-box="nueva" hidden>' +
        '<label>Plataforma<select data-f="servicio">' + SERVICIOS.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></label>' +
        '<label>📋 Pegado rápido (pega todo el mensaje y se llena solo)<textarea rows="2" data-f="pegar" placeholder="Correo, contraseña, perfil, PIN…"></textarea></label>' +
        '<div class="g2"><label>Usuario / correo<input data-f="usuario" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100"></label>' +
        '<label>Contraseña<input data-f="clave" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100"></label></div>' +
        '<div class="g2"><label>Perfil<input data-f="perfil" maxlength="40" placeholder="Ej. Perfil 1"></label><label>PIN perfil<input data-f="pin" inputmode="numeric" maxlength="8"></label></div>' +
        '<label>Vence la cuenta maestra (opc.)<input data-f="vence" placeholder="31/01/2027" maxlength="10"></label>' +
        '<label class="chk" data-box="resto"><input type="checkbox" data-f="guardarResto" checked> <span>Guardar también los otros 4 perfiles libres en Inventario</span></label>' +
      '</div>';
    $('cuentas').appendChild(d);
    var selOrig = d.querySelector('[data-f=origen]'), selPf = d.querySelector('[data-f=perfilSel]'), selServ = d.querySelector('[data-f=servicio]'), txtPegar = d.querySelector('[data-f=pegar]');
    selOrig.onchange = function () { actualizarSubOpcionesBloque(d); };
    selPf.onchange = function () { d.querySelector('[data-box=nuevopf]').hidden = selPf.value !== 'extra'; };
    selServ.onchange = function () { d.querySelector('[data-box=resto]').hidden = !VIDEO_RE.test(selServ.value); actualizarPrecioAuto(); };
    txtPegar.oninput = function () {
      var p = parsearBloqueCuenta(txtPegar.value);
      if (p.servicio) { selServ.value = p.servicio; actualizarPrecioAuto(); }
      if (p.usuario) d.querySelector('[data-f=usuario]').value = p.usuario;
      if (p.clave) d.querySelector('[data-f=clave]').value = p.clave;
      if (p.perfil) d.querySelector('[data-f=perfil]').value = p.perfil;
      if (p.pin) d.querySelector('[data-f=pin]').value = p.pin;
      if (p.vence) d.querySelector('[data-f=vence]').value = p.vence;
    };
    var btnQ = d.querySelector('[data-quitar]');
    if (btnQ) btnQ.onclick = function () { d.remove(); marcarCuentaActivaUI(); actualizarPrecioAuto(); };
    poblarOpcionesCuenta(d, preferirCtaIdx, preferirFila);
  }

  function inicializarEnvioPorDefecto(ctaIdx, filaFija) {
    precioManual = false;
    $('cuentas').innerHTML = '';
    bloque(ctaIdx !== undefined ? ctaIdx : 0, filaFija);
  }

  function pintar() {
    if (!datos) return;
    var r = datos.resumen;
    $('stats').innerHTML = [['Hoy', 'Bs ' + r.hoyBs + ' · ' + r.hoy], ['Este mes', 'Bs ' + r.mesBs + ' · ' + r.mes], ['Por verificar', r.porVerificar]]
      .map(function (x) { return '<div class="card"><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('');
    $('stock').innerHTML = Object.keys(datos.stock).filter(function (s) { return datos.stock[s] > 0 || ['Netflix', 'Disney+', 'HBO Max', 'Prime Video'].indexOf(s) >= 0; })
      .map(function (s) { return '<span class="pill' + (datos.stock[s] ? ' ok' : ' bad') + '">' + esc(s) + ': ' + datos.stock[s] + '</span>'; }).join('');
    var q = $('buscar').value.trim().toLowerCase();
    var ped = datos.pedidos.filter(function (p) { return !q || (p.orden + ' ' + p.tel + ' ' + p.nombre + ' ' + p.correo + ' ' + p.servicios).toLowerCase().indexOf(q) >= 0; });
    $('lista').innerHTML = ped.map(function (p) {
      var porAprobar = !p.porActivar && (p.estado === 'Verificando' || p.estado === 'Pendiente' || p.estado === 'Sin stock' || p.estado === 'Vencido' || p.estado === 'Cancelado');
      var etqEstado = p.porActivar ? '🎁 Esperando al cliente' : p.estado;
      var colEstado = p.porActivar ? ' warn' : color(p.estado);
      return '<article class="card"><div class="row"><b>' + esc(p.orden) + ' · Bs ' + esc(p.total) + '</b><span class="pill' + colEstado + '">' + esc(etqEstado) + (p.prueba ? ' · prueba' : '') + '</span></div>' +
        '<p class="mut">Creado ' + esc(p.creado) + (p.pagado ? ' · Pagado ' + esc(p.pagado) : '') + '</p>' +
        '<p class="mut">' + (p.porActivar ? '<b>Regalo con pago cargado</b> (el cliente aún no puso su número y PIN)' : esc(p.nombre || 'Sin nombre') + ' · ' + esc(p.tel) + (p.correo ? ' · ' + esc(p.correo) : '')) + ' · ' + esc(p.canal) + '</p>' +
        '<p class="mut">' + esc(p.servicios) + (p.vence ? ' · vence ' + esc(p.vence) : '') + '</p>' +
        (p.cuentas.length ? '<p class="mut">Cuentas: ' + p.cuentas.map(esc).join(' | ') + '</p>' : '') +
        (p.entrega ? '<p class="mut">' + esc(p.entrega) + '</p>' : '') +
        '<div class="acts">' +
        (p.tel ? '<a class="btn" target="_blank" rel="noopener noreferrer" href="' + wa(p.tel) + '">WhatsApp</a>' : '') +
        '<button type="button" class="' + (p.porActivar ? 'pri' : '') + '" data-op="enlace" data-ref="' + esc(p.ref) + '">' + (p.porActivar ? '🎁 Copiar link regalo' : 'Copiar enlace') + '</button>' +
        (p.comprobante ? '<a class="btn" target="_blank" rel="noopener noreferrer" href="' + esc(p.comprobante) + '">Ver comprobante</a>' : '') +
        (String(p.entrega).indexOf('SIN VERIFICAR') >= 0 ? '<button type="button" class="pri" data-op="verificado" data-ref="' + esc(p.ref) + '">Pago verificado</button>' : '') +
        (['Pagado', 'Entregado', 'Sin stock'].indexOf(p.estado) >= 0 ? '<button type="button" data-op="revocar" data-ref="' + esc(p.ref) + '" data-orden="' + esc(p.orden) + '">Revocar</button>' : '') +
        (porAprobar ? '<button type="button" class="pri" data-op="aprobar" data-ref="' + esc(p.ref) + '" data-orden="' + esc(p.orden) + '" data-total="' + esc(p.total) + '">' + (p.estado === 'Sin stock' ? 'Entregar lo que falta' : 'Aprobar y entregar') + '</button>' : '') +
        '</div></article>';
    }).join('') || '<p class="mut">Sin compras para mostrar.</p>';
    $('clientes').innerHTML = datos.clientes.map(function (c) {
      return '<article class="card"><div class="row"><b>' + esc(c.nombre || c.tel) + '</b><span class="pill">' + c.compras + ' compra' + (c.compras === 1 ? '' : 's') + ' · Bs ' + esc(c.total) + '</span></div>' +
        '<p class="mut">' + esc(c.tel) + (c.correo ? ' · ' + esc(c.correo) : '') + '</p><p class="mut">Última ' + esc(c.ultima) + ' · vence ' + esc(c.vence) + '</p>' +
        '<div class="acts"><a class="btn" target="_blank" rel="noopener noreferrer" href="' + wa(c.tel) + '">WhatsApp</a><button type="button" data-op="clave" data-tel="' + esc(c.tel) + '">Cambiar clave</button></div></article>';
    }).join('') || '<p class="mut">Todavía no hay clientes activados.</p>';
    pintarCuentas();
    pintarAuto();
  }

  function pintarAuto() {
    var box = $('autolist'), pausados = (datos.catalogo && datos.catalogo.pausados) || [];
    box.innerHTML = Object.keys(PRECIOS).filter(function (s) { return pausados.indexOf(s) < 0; }).map(function (s) {
      return '<label class="pill' + ((datos.auto || []).indexOf(s) >= 0 ? ' ok' : '') + '" style="display:inline-flex;gap:6px;align-items:center;cursor:pointer;margin:0"><input type="checkbox" data-auto="' + esc(s) + '"' + ((datos.auto || []).indexOf(s) >= 0 ? ' checked' : '') + '>' + esc(s) + '</label>';
    }).join('');
    [].forEach.call(box.querySelectorAll('[data-auto]'), function (c) {
      c.onchange = function () {
        var s = c.dataset.auto, on = c.checked; c.disabled = true;
        api({ op: 'auto', servicio: s, activo: on }).then(function (j) { datos.auto = j.auto; pintarAuto(); $('msg').textContent = s + (on ? ': ahora se entrega solo.' : ': ahora espera tu aprobación.'); })
          .catch(function (e) { c.checked = !on; c.disabled = false; $('msg').textContent = e.message; });
      };
    });
  }

  function pintarCuentas() {
    if (!datos) return;
    var s = $('fserv').value, q = $('fcta').value.trim().toLowerCase();
    var lista = cuentasCargadas().filter(function (c) {
      return (!s || c.servicio === s) && (!q || (c.usuario + ' ' + c.clientes.map(function (x) { return x.tel + ' ' + x.nombre + ' ' + x.orden; }).join(' ')).toLowerCase().indexOf(q) >= 0);
    });
    $('clista').innerHTML = lista.map(function (c) {
      var i = datos.cuentas.indexOf(c);
      var aviso = c.dias === null ? '<span class="pill">sin fecha</span>' : c.dias < 0 ? '<span class="pill bad">vencida</span>' : '<span class="pill' + (c.dias <= 3 ? ' warn' : ' ok') + '">' + (c.dias === 0 ? 'renovar hoy' : 'quedan ' + c.dias + ' días') + '</span>';
      var libresBtns = (c.perfilesLibres || []).length
        ? '<div class="chips" style="margin-top:8px">' + c.perfilesLibres.map(function (pf) {
            return '<button type="button" class="sm pri" data-regalar-cta="' + i + '" data-regalar-fila="' + pf.fila + '">🎁 Enviar ' + esc(pf.perfil || 'perfil') + (pf.pin ? ' (' + esc(pf.pin) + ')' : '') + '</button>';
          }).join('') + '</div>'
        : '<div class="chips" style="margin-top:8px"><button type="button" class="sm pri" data-regalar-cta="' + i + '">🎁 Enviar otro perfil de esta cuenta</button></div>';
      return '<article class="card"><div class="row"><b>' + esc(c.servicio) + '</b>' + aviso + '</div><p class="mut">' + esc(c.usuario) + '</p>' +
        '<p class="mut">Activada ' + esc(c.activada || '—') + ' · renovar el ' + esc(c.vence || '—') + ' · <b>' + c.ocupados + ' en uso · ' + c.libres + ' libres</b></p>' +
        libresBtns +
        '<details style="margin-top:6px"><summary>Clientes en esta cuenta (' + c.clientes.length + ')</summary>' + (c.clientes.map(function (x) {
          return '<p class="mut">' + (x.tel ? '<a class="btn sm" target="_blank" rel="noopener noreferrer" href="' + wa(x.tel) + '">' + esc(x.nombre || x.tel) + '</a> ' + esc(x.tel) : '<b>' + esc(x.nombre) + '</b>') + ' · ' + esc(x.orden) + (x.perfil ? ' · ' + esc(x.perfil) : '') + ' · ' + (x.activo ? 'activo hasta ' : 'terminó ') + esc(x.hasta) + '</p>';
        }).join('') || '<p class="mut">Nadie todavía.</p>') + '</details>' +
        '<details><summary>Renovar cuenta maestra</summary><label>Nueva fecha de activación<input type="date" data-r="activada" value="' + hoy() + '"></label><label>Contraseña nueva (solo si la cambiaste)<input data-r="clave" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100"></label>' +
        '<button type="button" class="pri full" data-renovar="' + i + '">Guardar renovación</button></details></article>';
    }).join('') || '<p class="mut">' + (cuentasCargadas().length ? 'Nada con ese filtro.' : 'Todavía no hay cuentas en Inventario. Agrega la primera abajo.') + '</p>';
  }

  function tab(t) {
    ['pedidos', 'clientes', 'enviar', 'cuentas'].forEach(function (id) { $(id === 'cuentas' ? 'cuentas-sec' : id).hidden = id !== t; });
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === t)); });
  }

  function copiar(texto, silencio) {
    var listo = function () { if (!silencio) $('msg').textContent = 'Copiado. Pégalo en el chat del cliente.'; };
    if (navigator.clipboard) navigator.clipboard.writeText(texto).then(listo, function () { if (!silencio) prompt('Copia el enlace:', texto); });
    else if (!silencio) prompt('Copia el enlace:', texto);
  }

  $('vtel').oninput = function () {
    var t = limpiaTel($('vtel').value), info = $('vcli');
    if (!t) { info.hidden = true; return; }
    var c = ((datos && datos.clientes) || []).filter(function (x) { return limpiaTel(x.tel) === t; })[0];
    if (c) {
      if (!$('vnom').value) $('vnom').value = c.nombre || '';
      if (!$('vmail').value) $('vmail').value = c.correo || '';
      info.textContent = '✓ Cliente conocido (' + c.compras + ' compra' + (c.compras === 1 ? '' : 's') + ').';
      info.hidden = false;
    } else info.hidden = true;
  };
  $('vtot').oninput = function () { precioManual = true; };
  $('vgratis').onclick = function () { precioManual = true; $('vtot').value = '0'; };

  $('login').onsubmit = function (e) {
    e.preventDefault(); $('lmsg').textContent = 'Entrando…';
    api({ op: 'login', usuario: $('usuario').value, clave: $('clave').value }).then(function (j) {
      token = j.token; try { sessionStorage.setItem('muAdm', token); } catch (x) {}
      $('clave').value = ''; $('lmsg').textContent = ''; ver(true); return cargar();
    }).catch(function (x) { $('lmsg').textContent = x.message; });
  };
  $('salir').onclick = salir;
  $('recargar').onclick = cargar;
  $('buscar').oninput = pintar;
  $('otra').onclick = function () { if ($('cuentas').children.length < 8) bloque(0); };

  $('panel').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) return tab(b.dataset.tab);
    if (b.dataset.pickCta !== undefined) {
      $('listo').hidden = true; $('venta').hidden = false;
      inicializarEnvioPorDefecto(Number(b.dataset.pickCta));
      return;
    }
    if (b.dataset.regalarCta !== undefined) {
      $('listo').hidden = true; $('venta').hidden = false;
      inicializarEnvioPorDefecto(Number(b.dataset.regalarCta), b.dataset.regalarFila ? Number(b.dataset.regalarFila) : undefined);
      tab('enviar');
      return;
    }
    if (b.dataset.nueva !== undefined) { $('listo').hidden = true; $('venta').hidden = false; inicializarEnvioPorDefecto(0); return; }
    if (b.dataset.copiar) return copiar(b.dataset.copiar);
    if (b.dataset.renovar !== undefined) {
      var c = datos.cuentas[+b.dataset.renovar], caja = b.parentNode;
      b.disabled = true;
      return api({ op: 'renovar', servicio: c.servicio, usuario: c.usuario, activada: caja.querySelector('[data-r=activada]').value, clave: caja.querySelector('[data-r=clave]').value })
        .then(function (j) { return cargar().then(function () { $('msg').textContent = 'Renovada: vence el ' + j.vence + '.'; }); })
        .catch(function (x) { b.disabled = false; $('msg').textContent = x.message; });
    }
    if (!b.dataset.op) return;
    if (b.dataset.op === 'revocar' && !confirm('¿Revocar ' + b.dataset.orden + '? El enlace deja de funcionar y el perfil queda en Baja hasta que cambies la clave y lo pongas en Libre.')) return;
    if (b.dataset.op === 'clave') {
      var nueva = prompt('Nueva Clave MiraUno (4 números) para ' + b.dataset.tel);
      if (nueva === null) return;
      b.disabled = true;
      return api({ op: 'clave', tel: b.dataset.tel, pinweb: nueva.trim() }).then(function (j) { b.disabled = false; $('msg').textContent = 'Clave cambiada en ' + j.compras + ' compra(s).'; }).catch(function (x) { b.disabled = false; $('msg').textContent = x.message; });
    }
    if (b.dataset.op === 'aprobar' && !confirm('¿Ya viste en tu banco Bs ' + b.dataset.total + ' del pedido ' + b.dataset.orden + '? Se entregarán las cuentas.')) return;
    b.disabled = true;
    api({ op: b.dataset.op, ref: b.dataset.ref }).then(function (j) {
      b.disabled = false;
      if (j.enlace) return copiar(j.enlace);
      return cargar().then(function () { $('msg').textContent = 'Pedido: ' + j.estado + '.'; });
    }).catch(function (x) { b.disabled = false; $('msg').textContent = x.message; });
  });

  $('venta').onsubmit = function (e) {
    e.preventDefault();
    var cuentas = [].map.call($('cuentas').children, function (d) {
      var orig = d.querySelector('[data-f=origen]').value;
      if (orig.indexOf('cta:') === 0) {
        var partes = orig.slice(4).split('|'), serv = partes[0], usu = partes.slice(1).join('|');
        var pfSel = d.querySelector('[data-f=perfilSel]').value;
        if (pfSel.indexOf('fila:') === 0) return { servicio: serv, fila: Number(pfSel.slice(5)) };
        if (pfSel === 'extra') {
          return { servicio: serv, cuentaUsuario: usu, nuevoPerfil: true, perfil: d.querySelector('[data-f=extraPerfil]').value.trim(), pin: d.querySelector('[data-f=extraPin]').value.trim() };
        }
        return { servicio: serv, cuentaUsuario: usu };
      }
      return {
        servicio: d.querySelector('[data-f=servicio]').value,
        usuario: d.querySelector('[data-f=usuario]').value.trim(),
        clave: d.querySelector('[data-f=clave]').value.trim(),
        perfil: d.querySelector('[data-f=perfil]').value.trim(),
        pin: d.querySelector('[data-f=pin]').value.trim(),
        vence: d.querySelector('[data-f=vence]').value.trim(),
        guardarResto: d.querySelector('[data-f=guardarResto]').checked
      };
    });
    var tel = $('vtel').value.trim() ? limpiaTel($('vtel').value) : '';
    envio = envio || String(Date.now()) + Math.random().toString(36).slice(2);
    $('crear').disabled = true; $('msg').textContent = 'Creando enlace con pago cargado…';
    api({
      op: 'crear', envio: envio, tel: tel, nombre: $('vnom').value.trim(), correo: $('vmail').value.trim(),
      total: Number($('vtot').value), venceCliente: $('vvence').value, cuentas: cuentas
    }).then(function (j) {
      $('crear').disabled = false; $('msg').textContent = ''; envio = '';
      copiar(j.mensaje || j.enlace, true);
      $('venta').reset(); $('vcli').hidden = true; inicializarEnvioPorDefecto(0);
      $('venta').hidden = true; $('listo').hidden = false;
      $('listo').innerHTML =
        '<div class="row"><b>🎁 ' + esc(j.orden) + ' listo para enviar</b><span class="pill ok">Vence ' + esc(j.vence || '') + '</span></div>' +
        (j.resumenCuentas && j.resumenCuentas.length ? '<p class="mut"><b>Cuenta cargada:</b> ' + esc(j.resumenCuentas.join(' | ')) + '</p>' : '') +
        '<label>Mensaje para tu cliente <b>(ya copiado: pégalo en el chat)</b><textarea rows="9" readonly>' + esc(j.mensaje || j.enlace) + '</textarea></label>' +
        (j.esRegalo
          ? '<p class="mut">El pago ya va cargado. Al abrirlo, <b>el cliente solo pondrá su número y elegirá su PIN de 4 números</b> para ver su cuenta y pedir códigos de Netflix 24/7.</p>'
          : (j.pinweb ? '<p class="mut">Clave MiraUno: <b>' + esc(j.pinweb) + '</b>.</p>' : '')) +
        '<div class="acts"><a class="btn pri" target="_blank" rel="noopener noreferrer" href="' + esc(j.whatsapp) + '">📲 Mandar a chat de WhatsApp</a><button type="button" data-copiar="' + esc(j.mensaje || j.enlace) + '">📋 Copiar mensaje</button></div>' +
        '<button type="button" class="full" data-nueva>+ Crear otro enlace</button>';
      cargar();
    }).catch(function (x) { $('crear').disabled = false; $('msg').textContent = x.message; });
  };

  $('fserv').innerHTML = '<option value="">Todas</option>' + SERVICIOS.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('');
  $('aserv').innerHTML = SERVICIOS.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('');
  $('fserv').onchange = $('fcta').oninput = pintarCuentas;
  $('afec').value = hoy();
  function plantillaPerfiles(n) {
    $('apin').value = n === 1 ? 'Cuenta completa' : [1, 2, 3, 4, 5].map(function (k) { return 'Perfil ' + k; }).join('\n');
  }
  $('p5').onclick = function () { plantillaPerfiles(5); };
  $('p1').onclick = function () { plantillaPerfiles(1); };
  $('aserv').onchange = function () { plantillaPerfiles(VIDEO_RE.test($('aserv').value) ? 5 : 1); };
  plantillaPerfiles(5);

  $('apaste').oninput = function () {
    var txt = $('apaste').value, p = parsearBloqueCuenta(txt);
    if (p.servicio) $('aserv').value = p.servicio;
    if (p.usuario) $('ausu').value = p.usuario;
    if (p.clave) $('acla').value = p.clave;
    var perfs = [];
    txt.split(/\r?\n/).forEach(function (l) {
      var m = /(perfil\s*\d+|pantalla\s*\d+)[^\d\n]*(?:pin\s*[:=]?\s*)?(\d{4,8})?/i.exec(l);
      if (m) perfs.push(m[1].replace(/\s+/g, ' ').trim() + (m[2] ? ', ' + m[2] : ''));
    });
    if (perfs.length) $('apin').value = perfs.join('\n');
    else if (p.perfil) $('apin').value = p.perfil + (p.pin ? ', ' + p.pin : '');
  };

  $('alta').onsubmit = function (e) {
    e.preventDefault();
    var perfiles = $('apin').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { var p = l.split(/[,;|\t]+/); return { perfil: p[0].trim(), pin: (p[1] || '').trim() }; });
    $('abtn').disabled = true; $('msg').textContent = 'Guardando cuenta en Inventario…';
    api({ op: 'cuenta', servicio: $('aserv').value, usuario: $('ausu').value, clave: $('acla').value, activada: $('afec').value, perfiles: perfiles }).then(function () {
      $('abtn').disabled = false; $('alta').reset(); $('afec').value = hoy(); plantillaPerfiles(VIDEO_RE.test($('aserv').value) ? 5 : 1);
      return cargar().then(function () { $('msg').textContent = 'Cuenta guardada y lista para enviar.'; });
    }).catch(function (x) { $('abtn').disabled = false; $('msg').textContent = x.message; });
  };

  ver(!!token);
  if (token) cargar();
})();
