// Panel del dueño. Aquí no hay claves: cada dato lo pide al servidor, que comprueba la clave.
(function () {
  'use strict';
  var M = window.MU || {}, $ = function (id) { return document.getElementById(id); };
  var SERVICIOS = ['Netflix', 'Disney+', 'HBO Max', 'Prime Video', 'Spotify Premium', 'Canva Pro', 'CapCut Pro', 'Claude Pro', 'ChatGPT Plus', 'Gemini Pro', 'Crunchyroll', 'Surfshark VPN', 'Nord VPN', 'Vix Premium', 'Spotify Cuenta Asignada', 'YouTube Premium', 'HBO Max Platino', 'Disney+ Premium', 'Canva Edu'];
  var token = '', datos = null, envio = '';
  try { token = sessionStorage.getItem('muAdm') || ''; } catch (e) {}
  var ERR = {
    'clave': 'Usuario o contraseña incorrectos.', 'bloqueado': 'Demasiados intentos. Espera 15 minutos.', 'sesion': 'Tu sesión venció. Entra otra vez.',
    'sin-clave': 'Falta crear ADMIN_CLAVE (mínimo 12 caracteres) en las Propiedades del script.', 'tel': 'Revisa el número: incluye el 591.',
    'total': 'Revisa el total.', 'correo': 'Revisa el correo.', 'cuentas': 'Agrega al menos un servicio.', 'servicio': 'Ese servicio no existe.',
    'falta-clave': 'Escribiste un usuario sin contraseña.', 'pin': 'La Clave MiraUno son 4 números.', 'vence': 'La fecha de vencimiento va como 31/01/2027.', 'sin-stock': 'No hay cuentas libres de ',
    'falta-datos': 'Falta el usuario o la contraseña.', 'fecha': 'Revisa la fecha.', 'perfiles': 'Escribe de 1 a 8 perfiles.', 'existe': 'Esa cuenta ya está registrada.',
    'estado': 'Ese pedido ya no está pendiente.', 'no-encontrado': 'No encontré ese pedido.', 'ocupado': 'El servidor está ocupado. Reintenta.'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function api(body) {
    body.accion = 'admin'; body.k = M.clave || '';
    if (token && body.op !== 'login') body.token = token;
    return fetch(M.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok) return j;
        var code = j && j.error, txt = ERR[code] ? ERR[code] + (code === 'sin-stock' ? j.servicio + '.' : '') : 'El servidor no respondió como panel. ¿Ya publicaste la versión nueva del Apps Script?';
        if (code === 'sesion') salir();
        throw new Error(txt);
      }, function () { throw new Error('No hay conexión con el servidor.'); });
  }
  function ver(dentro) { $('login').hidden = dentro; $('panel').hidden = !dentro; $('salir').hidden = !dentro; }
  function salir() { token = ''; datos = null; try { sessionStorage.removeItem('muAdm'); } catch (e) {} $('lista').innerHTML = $('clientes').innerHTML = $('clista').innerHTML = ''; ver(false); }
  function cargar() {
    $('msg').textContent = 'Cargando…';
    return api({ op: 'datos' }).then(function (j) { datos = j; $('msg').textContent = ''; pintar(); })
      .catch(function (e) { $('msg').textContent = $('lmsg').textContent = e.message; });
  }
  function color(estado) { return estado === 'Entregado' || estado === 'Pagado' ? ' ok' : estado === 'Verificando' || estado === 'Sin stock' || estado === 'Pendiente' ? ' warn' : ' bad'; }
  function wa(tel) { return 'https://wa.me/' + String(tel).replace(/\D/g, ''); }
  function pintar() {
    if (!datos) return;
    var r = datos.resumen;
    $('stats').innerHTML = [['Hoy', 'Bs ' + r.hoyBs + ' · ' + r.hoy], ['Este mes', 'Bs ' + r.mesBs + ' · ' + r.mes], ['Por verificar', r.porVerificar]]
      .map(function (x) { return '<div class="card"><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('');
    $('stock').innerHTML = Object.keys(datos.stock).map(function (s) { return '<span class="pill' + (datos.stock[s] ? '' : ' bad') + '">' + esc(s) + ': ' + datos.stock[s] + ' libres</span>'; }).join('');
    var q = $('buscar').value.trim().toLowerCase();
    var ped = datos.pedidos.filter(function (p) { return !q || (p.orden + ' ' + p.tel + ' ' + p.nombre + ' ' + p.correo + ' ' + p.servicios).toLowerCase().indexOf(q) >= 0; });
    $('lista').innerHTML = ped.map(function (p) {
      var porAprobar = p.estado === 'Verificando' || p.estado === 'Pendiente' || p.estado === 'Sin stock';
      return '<article class="card"><div class="row"><b>' + esc(p.orden) + ' · Bs ' + esc(p.total) + '</b><span class="pill' + color(p.estado) + '">' + esc(p.estado) + (p.prueba ? ' · prueba' : '') + '</span></div>' +
        '<p class="mut">Creado ' + esc(p.creado) + (p.pagado ? ' · Pagado ' + esc(p.pagado) : '') + '</p>' +
        '<p class="mut">' + esc(p.nombre || 'Sin nombre') + ' · ' + esc(p.tel) + (p.correo ? ' · ' + esc(p.correo) : '') + ' · ' + esc(p.canal) + '</p>' +
        '<p class="mut">' + esc(p.servicios) + (p.vence ? ' · vence ' + esc(p.vence) : '') + '</p>' +
        (p.cuentas.length ? '<p class="mut">Cuentas: ' + p.cuentas.map(esc).join(' | ') + '</p>' : '') +
        (p.entrega ? '<p class="mut">' + esc(p.entrega) + '</p>' : '') +
        '<div class="acts"><a class="btn" target="_blank" rel="noopener noreferrer" href="' + wa(p.tel) + '">WhatsApp</a>' +
        '<button type="button" data-op="enlace" data-ref="' + esc(p.ref) + '">Copiar enlace</button>' +
        (p.comprobante ? '<a class="btn" target="_blank" rel="noopener noreferrer" href="' + esc(p.comprobante) + '">Ver comprobante</a>' : '') +
        (String(p.entrega).indexOf('SIN VERIFICAR') >= 0 ? '<button type="button" class="pri" data-op="verificado" data-ref="' + esc(p.ref) + '">Pago verificado</button>' : '') +
        (['Pagado', 'Entregado', 'Sin stock'].indexOf(p.estado) >= 0 ? '<button type="button" data-op="revocar" data-ref="' + esc(p.ref) + '" data-orden="' + esc(p.orden) + '">Revocar</button>' : '') +
        (porAprobar ? '<button type="button" class="pri" data-op="aprobar" data-ref="' + esc(p.ref) + '" data-orden="' + esc(p.orden) + '" data-total="' + esc(p.total) + '">' + (p.estado === 'Sin stock' ? 'Entregar lo que falta' : 'Aprobar y entregar') + '</button>' : '') +
        '</div></article>';
    }).join('') || '<p class="mut">Sin compras para mostrar.</p>';
    $('clientes').innerHTML = datos.clientes.map(function (c) {
      return '<article class="card"><div class="row"><b>' + esc(c.nombre || c.tel) + '</b><span class="pill">' + c.compras + ' compra' + (c.compras === 1 ? '' : 's') + ' · Bs ' + esc(c.total) + '</span></div>' +
        '<p class="mut">' + esc(c.tel) + (c.correo ? ' · ' + esc(c.correo) : '') + '</p><p class="mut">Última ' + esc(c.ultima) + ' · vence ' + esc(c.vence) + '</p>' +
        '<div class="acts"><a class="btn" target="_blank" rel="noopener noreferrer" href="' + wa(c.tel) + '">WhatsApp</a><button type="button" data-op="clave" data-tel="' + esc(c.tel) + '">Cambiar clave</button><button type="button" data-vender="' + esc(c.tel) + '" data-nom="' + esc(c.nombre) + '" data-mail="' + esc(c.correo) + '">Enviar cuenta</button></div></article>';
    }).join('') || '<p class="mut">Todavía no hay clientes con compras pagadas.</p>';
    pintarCuentas();
  }
  function pintarCuentas() {
    if (!datos) return;
    var s = $('fserv').value, q = $('fcta').value.trim().toLowerCase();
    var lista = (datos.cuentas || []).filter(function (c) {
      return (!s || c.servicio === s) && (!q || (c.usuario + ' ' + c.clientes.map(function (x) { return x.tel + ' ' + x.nombre + ' ' + x.orden; }).join(' ')).toLowerCase().indexOf(q) >= 0);
    });
    $('clista').innerHTML = lista.map(function (c) {
      var i = datos.cuentas.indexOf(c);
      var aviso = c.dias === null ? '<span class="pill">sin fecha</span>' : c.dias < 0 ? '<span class="pill bad">vencida</span>' : '<span class="pill' + (c.dias <= 3 ? ' warn' : ' ok') + '">' + (c.dias === 0 ? 'renovar hoy' : 'quedan ' + c.dias + ' días') + '</span>';
      return '<article class="card"><div class="row"><b>' + esc(c.servicio) + '</b>' + aviso + '</div><p class="mut">' + esc(c.usuario) + '</p>' +
        '<p class="mut">Activada ' + esc(c.activada || '—') + ' · renovar el ' + esc(c.vence || '—') + '</p><p class="mut">Perfiles: ' + c.ocupados + ' vendidos · ' + c.libres + ' libres</p>' +
        '<details><summary>Clientes (' + c.clientes.length + ')</summary>' + (c.clientes.map(function (x) {
          return '<p class="mut"><a class="btn" target="_blank" rel="noopener noreferrer" href="' + wa(x.tel) + '">' + esc(x.nombre || x.tel) + '</a> ' + esc(x.tel) + ' · ' + esc(x.orden) + (x.perfil ? ' · ' + esc(x.perfil) : '') + ' · ' + (x.activo ? 'activo hasta ' : 'terminó ') + esc(x.hasta) + '</p>';
        }).join('') || '<p class="mut">Nadie todavía.</p>') + '</details>' +
        '<details><summary>Renovar</summary><label>Nueva fecha de activación<input type="date" data-r="activada" value="' + hoy() + '"></label><label>Contraseña nueva (solo si la cambiaste)<input data-r="clave" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100"></label>' +
        '<button type="button" class="pri full" data-renovar="' + i + '">Guardar renovación</button></details></article>';
    }).join('') || '<p class="mut">' + ((datos.cuentas || []).length ? 'Nada con ese filtro.' : 'Todavía no hay cuentas. Agrega la primera abajo.') + '</p>';
  }
  function hoy() { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function tab(t) {
    ['pedidos', 'clientes', 'enviar', 'cuentas'].forEach(function (id) { $(id === 'cuentas' ? 'cuentas-sec' : id).hidden = id !== t; });
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === t)); });
  }
  function bloque() {
    var n = $('cuentas').children.length + 1, d = document.createElement('fieldset');
    d.className = 'card'; d.style.marginTop = '12px';
    d.innerHTML = '<label>Servicio ' + n + '<select data-f="servicio">' + SERVICIOS.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select></label>' +
      '<p class="mut">Escribe los datos de la cuenta, o déjalos vacíos para tomar una libre de tu Inventario.</p>' +
      '<label>Usuario o correo de la cuenta<input data-f="usuario" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100"></label>' +
      '<label>Contraseña<input data-f="clave" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100"></label>' +
      '<div class="g2"><label>Perfil<input data-f="perfil" maxlength="40"></label><label>PIN del perfil<input data-f="pin" inputmode="numeric" maxlength="8"></label></div>' +
      '<label>La cuenta vence (opcional)<input data-f="vence" placeholder="31/01/2027" maxlength="10"></label>';
    $('cuentas').appendChild(d);
  }
  function copiar(texto) {
    var listo = function () { $('msg').textContent = 'Enlace copiado. Pégalo solo en el chat de ese cliente.'; };
    if (navigator.clipboard) navigator.clipboard.writeText(texto).then(listo, function () { prompt('Copia el enlace:', texto); });
    else prompt('Copia el enlace:', texto);
  }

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
  $('otra').onclick = function () { if ($('cuentas').children.length < 8) bloque(); };
  $('panel').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) return tab(b.dataset.tab);
    if (b.dataset.vender !== undefined) { $('vtel').value = b.dataset.vender.replace(/\D/g, ''); $('vnom').value = b.dataset.nom; $('vmail').value = b.dataset.mail; $('listo').hidden = true; $('venta').hidden = false; return tab('enviar'); }
    if (b.dataset.nueva !== undefined) { $('listo').hidden = true; $('venta').hidden = false; return; }
    if (b.dataset.copiar) return copiar(b.dataset.copiar);
    if (b.dataset.renovar !== undefined) {
      var c = datos.cuentas[+b.dataset.renovar], caja = b.parentNode;
      b.disabled = true;
      return api({ op: 'renovar', servicio: c.servicio, usuario: c.usuario, activada: caja.querySelector('[data-r=activada]').value, clave: caja.querySelector('[data-r=clave]').value })
        .then(function (j) { return cargar().then(function () { $('msg').textContent = 'Renovada: vence el ' + j.vence + '.'; }); })
        .catch(function (x) { b.disabled = false; $('msg').textContent = x.message; });
    }
    if (!b.dataset.op) return;
    if (b.dataset.op === 'revocar' && !confirm('¿Revocar el pedido ' + b.dataset.orden + '? El cliente deja de ver sus accesos y el perfil queda libre. Cambia antes la contraseña o el PIN en la plataforma.')) return;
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
      var o = {}; d.querySelectorAll('[data-f]').forEach(function (i) { o[i.dataset.f] = i.value.trim(); }); return o;
    });
    var tel = $('vtel').value.replace(/\D/g, ''); if (tel.length === 8) tel = '591' + tel;
    envio = envio || String(Date.now()) + Math.random().toString(36).slice(2);   // el mismo envío no se guarda dos veces
    $('crear').disabled = true; $('msg').textContent = 'Guardando…';
    api({ op: 'crear', envio: envio, tel: tel, nombre: $('vnom').value, correo: $('vmail').value, total: Number($('vtot').value), pinweb: $('vpinw').value.trim(), cuentas: cuentas }).then(function (j) {
      $('crear').disabled = false; $('msg').textContent = ''; envio = '';
      $('venta').reset(); $('cuentas').innerHTML = ''; bloque();
      $('venta').hidden = true; $('listo').hidden = false;
      $('listo').innerHTML = '<b>Venta guardada: ' + esc(j.orden) + '</b><p class="mut">' + esc(j.enlace) + '</p>' +
        (j.pinweb ? '<p class="mut">Clave MiraUno: <b>' + esc(j.pinweb) + '</b> (ya va incluida en el mensaje de WhatsApp).</p>' : (j.yaTeniaClave ? '<p class="mut">También quedó vinculada a la Clave MiraUno que el cliente ya tenía.</p>' : '')) +
        (j.correo ? '<p class="mut">Comprobante enviado a su correo.</p>' : '') +
        '<div class="acts"><a class="btn pri" target="_blank" rel="noopener noreferrer" href="' + esc(j.whatsapp) + '">Mandar por WhatsApp</a><button type="button" data-copiar="' + esc(j.enlace) + '">Copiar enlace</button></div><button type="button" class="full" data-nueva>Otra venta</button>';
      cargar();
    }).catch(function (x) { $('crear').disabled = false; $('msg').textContent = x.message; });
  };

  $('fserv').innerHTML = '<option value="">Todas</option>' + SERVICIOS.map(function (s) { return '<option>' + s + '</option>'; }).join('');
  $('aserv').innerHTML = SERVICIOS.map(function (s) { return '<option>' + s + '</option>'; }).join('');
  $('fserv').onchange = $('fcta').oninput = pintarCuentas;
  $('afec').value = hoy();
  $('alta').onsubmit = function (e) {
    e.preventDefault();
    var perfiles = $('apin').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { var p = l.split(','); return { perfil: p[0].trim(), pin: (p[1] || '').trim() }; });
    $('abtn').disabled = true; $('msg').textContent = 'Guardando…';
    api({ op: 'cuenta', servicio: $('aserv').value, usuario: $('ausu').value, clave: $('acla').value, activada: $('afec').value, perfiles: perfiles }).then(function () {
      $('abtn').disabled = false; $('alta').reset(); $('afec').value = hoy();
      return cargar().then(function () { $('msg').textContent = 'Cuenta guardada.'; });
    }).catch(function (x) { $('abtn').disabled = false; $('msg').textContent = x.message; });
  };
  bloque();
  ver(!!token);
  if (token) cargar();
})();
