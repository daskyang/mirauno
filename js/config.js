// Configuración de la tienda. Un solo lugar para lo que cambia al pasar de piloto a venta real.
window.MU = {
  whatsapp: "59176625647",          // Número con código de país, sin +. Vacío = "en activación".
  estado: "piloto",
  endpoint: "https://script.google.com/macros/s/AKfycbw30mpTz_-FfeKPSLr7uUG-5gt3qluQoigJQ9sCpZRv0J6NLLCZ7wBjGewbrBON4UaUvA/exec",            // URL de la base de datos (Apps Script, ver automatizacion/LEEME.md). Vacío = no se envía ningún dato.
  qr: {},                  // Pon siempre generico: "img/qr/qr.png" (QR bancario sin monto fijo para cualquier suma del carrito) y opcionalmente montos fijos, ej. 35: "img/qr/qr-35.png".
  clave: "mu-7Mwo3E54_MDx8B-tae9ksYMq",               // La misma CLAVE de automatizacion/Code.gs. Solo filtra basura; no es un secreto.
  // Ensayo: abrir la tienda con ?ensayo=1 no simula la confirmación; espera tu aprobación real (el pedido sigue marcado como prueba).
  ensayo: /[?&]ensayo=1/.test(location.search),
  modo: /[?&]ensayo=1/.test(location.search) ? "produccion" : "demo",            // "demo" = verificación simulada. "produccion" = el pago SOLO lo confirma el servidor (webhook firmado); sin secretos en este archivo.
  empresa: { razonSocial: "", nit: "", direccion: "", correo: "" } // Por completar antes de vender (se muestran en Quiénes somos cuando existan).
};
