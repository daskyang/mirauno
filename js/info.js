// Páginas de confianza. TODO es BORRADOR: no hay datos de empresa inventados.
// Los campos marcados "por completar" se llenan en js/config.js (window.MU.empresa) antes de vender de verdad.
window.INFO = {
  order: ['seguimiento', 'garantia', 'nosotros', 'terminos'],
  // Enlaces antiguos: '' = la portada (ahí está «Cómo funciona»).
  alias: { 'como-funciona': '', 'ayuda': 'garantia', 'devoluciones': 'garantia', 'renovaciones': 'garantia', 'privacidad': 'terminos' },
  pages: {
    'seguimiento': { t: 'Mi acceso y pedidos', track: true },
    'garantia': { t: 'Garantía y devoluciones', body: [
      ['Qué cubre', 'El acceso que te entregamos durante los 30 días contratados. Si deja de funcionar, lo reponemos o, si no podemos, te devolvemos tu dinero.'],
      ['Entrega', 'Tu pedido queda pendiente hasta que revisamos tu pago; después te activamos en máximo 12 horas de atención (lunes a sábado, 8:00 a 21:00). Si en 24 horas de atención no lo recibes, te devolvemos el dinero de lo que falte. Cualquier cosa, escríbenos por WhatsApp.'],
      ['Qué no cubre', 'Cambios que haga la plataforma en sus condiciones, y el uso que no respete las reglas del acceso entregado, como ver en más de una pantalla a la vez en los servicios de video (en ese caso el acceso se retira sin reembolso).'],
      ['Cómo pedir una devolución', 'Escríbenos con tu número de orden. El plazo y el medio de devolución están por completar.'],
      ['Dónde veo mis cuentas y códigos de TV', 'En la sección «Mi acceso» de esta misma web ingresando tu número de WhatsApp y la clave MiraUno de 4 números que creaste al comprar (si agregaste tu correo, te enviamos el comprobante con tu enlace privado).'],
      ['Me equivoqué de número o olvidé mi clave MiraUno', 'Escríbenos desde la sección de contacto con tu comprobante y número de orden y lo actualizamos manualmente.'],
      ['Mi orden venció', 'Pasados 30 minutos el QR deja de valer. No se cobra nada: genera una orden nueva con los mismos productos.'],
      ['Reglas de tu acceso', 'No cambies el correo, la contraseña ni el método de pago; no agregues números de teléfono ni canceles la membresía; usa solo los dispositivos o pantallas que indica tu servicio.'],
      ['Envía tu comprobante al momento', 'Súbelo apenas pagues, así tu pedido no se atrasa.'],
      ['Si tu cuenta falla', 'Avísanos el mismo día por WhatsApp. Revisamos la cuenta y, si no se puede arreglar, te damos otra o te devolvemos los días que falten.'],
      ['Renueva a tiempo', 'Pide tu renovación 1 o 2 días antes de que venza. Después no podemos asegurarte la misma cuenta. Las cuentas marcadas «no se renueva» no se pueden renovar.'],
      ['Renovación', 'Cada compra dura 30 días y nada se renueva solo. Guardamos tu fecha de compra y número para recordarte antes de que venza tu período.'],
      ['Estado', 'Borrador del piloto: las condiciones definitivas se publican antes de vender.']] },
    'nosotros': { t: 'Quiénes somos', body: [
      ['MiraUno', 'Tienda piloto en Bolivia de accesos a servicios de streaming, música y diseño, con pago por QR y entrega directa en tu Bóveda Web.'],
      ['No somos distribuidor oficial', 'MiraUno no está afiliada a Netflix, Disney+, Prime Video, HBO Max, Spotify, Canva, CapCut, Claude, ChatGPT, Gemini, Crunchyroll, ViX, YouTube, Surfshark ni NordVPN. Los nombres y logotipos pertenecen a sus dueños.'],
      ['Datos de la empresa', 'Por completar antes de vender: razón social, NIT, dirección y correo.']] },
    'terminos': { t: 'Términos y privacidad (borrador)', body: [
      ['Piloto', 'Este sitio está en pruebas: los pagos son de prueba y no se entregan accesos reales todavía.'],
      ['Qué compras', 'Acceso por 30 días a un perfil de un servicio, no una cuenta a tu nombre. No puedes cambiar el correo ni la contraseña.'],
      ['Una pantalla a la vez (video)', 'En Netflix, Disney+, HBO Max, Prime Video, Crunchyroll y ViX puedes iniciar sesión en los dispositivos que quieras, pero solo puedes ver en una pantalla a la vez. Si detectamos uso en más de una pantalla al mismo tiempo, el acceso se retira automáticamente y sin derecho a reembolso.'],
      ['Pago', 'Solo por QR, en bolivianos, con el monto exacto de la orden. El pago se considera confirmado cuando lo verifica el servidor, no al tocar «Ya pagué».'],
      ['Qué guardamos', 'Tu nombre, número de WhatsApp, correo electrónico opcional, una clave MiraUno cifrada de 4 números, la fecha exacta de tu compra y el comprobante de pago, únicamente para verificar el pago, darte acceso 24/7 en tu Bóveda Web, cubrir la garantía de 30 días y enviarte recordatorio cuando esté por vencer tu mes.'],
      ['Qué no hacemos', 'No pedimos contraseñas bancarias ni datos de tarjetas en el sitio. El pago ocurre en la app de tu banco.'],
      ['Texto legal definitivo', 'Por completar con asesoría legal.']] }
  }
};

// Textos que dependen de config.js: fuera del piloto (MU.modo = "produccion") desaparecen las frases de prueba,
// y si MU.empresa tiene datos se muestran en «Quiénes somos» (sin datos queda el aviso honesto de "por completar").
(function () {
  var M = window.MU || {}, I = window.INFO, P = I && I.pages; if (!P) return;
  var e = M.empresa || {}, datos = [['Razón social', e.razonSocial], ['NIT', e.nit], ['Dirección', e.direccion], ['Correo', e.correo]].filter(function (x) { return x[1]; });
  if (M.modo === 'produccion') {
    P.terminos.t = 'Términos y privacidad';
    P.garantia.body = P.garantia.body.filter(function (b) { return b[0] !== 'Estado'; }).map(function (b) {
      if (b[0] === 'Cómo pedir una devolución') return [b[0], 'Escríbenos por WhatsApp con tu número de orden para revisar el caso y coordinar la reposición o devolución correspondiente.'];
      if (b[0] === 'Renovación') return [b[0], 'Cada compra dura 30 días y nada se renueva solo. Guardamos tu fecha de compra y número para recordarte cuando esté por vencer tu período.'];
      return b;
    });
    P.terminos.body = P.terminos.body.filter(function (b) { return b[0] !== 'Piloto' && b[0] !== 'Texto legal definitivo'; });
    P.nosotros.body[0][1] = 'Tienda en línea de accesos a servicios de streaming, música y diseño en bolivianos, con pago por QR y entrega directa en tu Bóveda Web.';
    if (!datos.length) P.nosotros.body = P.nosotros.body.filter(function (b) { return b[0] !== 'Datos de la empresa'; }).concat([['Atención', 'Bóveda Web disponible 24/7 y soporte humano por WhatsApp.']]);
  }
  if (datos.length) P.nosotros.body = P.nosotros.body.filter(function (b) { return b[0] !== 'Datos de la empresa'; }).concat(datos);
})();
