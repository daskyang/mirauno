// Páginas de confianza. TODO es BORRADOR: no hay datos de empresa inventados.
// Los campos marcados "por completar" se llenan en js/config.js (window.MU.empresa) antes de vender de verdad.
window.INFO = {
  order: ['como-funciona', 'ayuda', 'garantia', 'devoluciones', 'renovaciones', 'seguimiento', 'nosotros', 'terminos', 'privacidad'],
  pages: {
    'como-funciona': { t: 'Cómo funciona', body: [
      ['1. Elige', 'Escoge uno o varios servicios o combos. Puedes cambiar las cantidades en el carrito.'],
      ['2. Tus datos', 'Escribes tu número de WhatsApp con su país y lo confirmas. No hay registro ni contraseña.'],
      ['3. Pagas con QR', 'Escaneas el QR desde la app de tu banco, subes la captura de tu comprobante y tocas «Ya pagué». La orden dura 30 minutos y muestra el monto exacto.'],
      ['4. Recibes tu acceso', 'Cuando el pago se confirma, te enviamos el acceso por WhatsApp. Hoy el sitio está en piloto: los pagos son de prueba y no se entrega ningún acceso.']] },
    'ayuda': { t: 'Centro de ayuda', body: [
      ['Me equivoqué de número', 'Escríbenos desde la sección de contacto con tu número de orden y lo corregimos manualmente.'],
      ['Mi orden venció', 'Pasados 30 minutos el QR deja de valer. No se cobra nada: genera una orden nueva con los mismos productos.'],
      ['Pagué y no llega mi acceso', 'Guarda tu número de orden (empieza con MU-) y escríbenos por WhatsApp para revisarlo.'],
      ['¿Dónde veo mi pedido?', 'En «Consultar mi pedido» desde el mismo navegador donde hiciste la compra, o escribiéndonos por WhatsApp con tu código MU-.']] },
    'garantia': { t: 'Garantía', body: [
      ['Qué cubre', 'El acceso que te entregamos durante los 30 días contratados. Si deja de funcionar, lo reponemos o, si no podemos, te devolvemos tu dinero.'],
      ['Qué no cubre', 'Cambios que haga la plataforma en sus condiciones, y el uso que no respete las reglas del acceso entregado.'],
      ['Estado', 'Borrador del piloto: las condiciones definitivas se publican antes de vender.']] },
    'devoluciones': { t: 'Devoluciones', body: [
      ['Cuándo', 'Si no podemos reponer un acceso que dejó de funcionar dentro de los 30 días, te devolvemos el dinero.'],
      ['Cómo', 'Escríbenos con tu número de orden. El plazo y el medio de devolución están por completar.'],
      ['Estado', 'Borrador del piloto.']] },
    'renovaciones': { t: 'Renovaciones', body: [
      ['Cada compra dura 30 días', 'No hay cobros automáticos: nada se renueva solo.'],
      ['Para seguir', 'Haz una compra nueva antes de que termine tu período. El proceso de aviso previo está por definir.']] },
    'seguimiento': { t: 'Consultar mi pedido', track: true },
    'nosotros': { t: 'Quiénes somos', body: [
      ['MiraUno', 'Tienda piloto en Bolivia de accesos a servicios de streaming, música y diseño, con pago por QR y entrega por WhatsApp.'],
      ['No somos distribuidor oficial', 'MiraUno no está afiliada a Netflix, Disney+, Prime Video, HBO Max, Spotify, Canva ni CapCut. Los nombres y logotipos pertenecen a sus dueños.'],
      ['Datos de la empresa', 'Por completar antes de vender: razón social, NIT, dirección y correo.']] },
    'terminos': { t: 'Términos de uso (borrador)', body: [
      ['Piloto', 'Este sitio está en pruebas: los pagos son de prueba y no se entregan accesos reales todavía.'],
      ['Qué compras', 'Acceso por 30 días a un perfil de un servicio, no una cuenta a tu nombre. No puedes cambiar el correo ni la contraseña.'],
      ['Pago', 'Solo por QR, en bolivianos, con el monto exacto de la orden. El pago se considera confirmado cuando lo verifica el servidor, no al tocar «Ya pagué».'],
      ['Texto legal definitivo', 'Por completar con asesoría legal.']] },
    'privacidad': { t: 'Privacidad (borrador)', body: [
      ['Qué guardamos', 'Tu número de WhatsApp, el detalle de tu pedido (y la captura del comprobante en compras reales), únicamente para verificar el pago, entregarte el acceso y cubrir la garantía de 30 días. Se guarda una referencia en tu navegador y en el registro interno de pedidos de MiraUno.'],
      ['Qué no hacemos', 'No pedimos contraseñas ni datos bancarios en el sitio. El pago ocurre en la app de tu banco.'],
      ['Texto legal definitivo', 'Por completar con asesoría legal.']] }
  }
};

// Textos que dependen de config.js: fuera del piloto (MU.modo = "produccion") desaparecen las frases de prueba,
// y si MU.empresa tiene datos se muestran en «Quiénes somos» (sin datos queda el aviso honesto de "por completar").
(function () {
  var M = window.MU || {}, I = window.INFO, P = I && I.pages; if (!P) return;
  if (M.modo === 'produccion') {
    P['como-funciona'].body[3][1] = 'Cuando el pago se confirma, te enviamos el acceso por WhatsApp.';
    ['garantia', 'devoluciones'].forEach(function (k) { P[k].body = P[k].body.filter(function (b) { return b[0] !== 'Estado'; }); });
    P.terminos.body = P.terminos.body.filter(function (b) { return b[0] !== 'Piloto'; });
    P.nosotros.body[0][1] = 'Tienda en Bolivia de accesos a servicios de streaming, música y diseño, con pago por QR y entrega por WhatsApp.';
  }
  var e = M.empresa || {}, datos = [['Razón social', e.razonSocial], ['NIT', e.nit], ['Dirección', e.direccion], ['Correo', e.correo]].filter(function (x) { return x[1]; });
  if (datos.length) P.nosotros.body = P.nosotros.body.filter(function (b) { return b[0] !== 'Datos de la empresa'; }).concat(datos);
})();
