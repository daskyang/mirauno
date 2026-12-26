// Configuración de la tienda. Un solo lugar para lo que cambia al pasar de piloto a venta real.
window.MU = {
  whatsapp: "59176625647",          // Número con código de país, sin +. Vacío = "en activación".
  estado: "piloto",
  endpoint: "https://script.google.com/macros/s/AKfycbw30mpTz_-FfeKPSLr7uUG-5gt3qluQoigJQ9sCpZRv0J6NLLCZ7wBjGewbrBON4UaUvA/exec",            // URL de la base de datos (Apps Script, ver automatizacion/LEEME.md). Vacío = no se envía ningún dato.
  qr: {},                  // Pon siempre generico: "img/qr/qr.png" (QR bancario sin monto fijo para cualquier suma del carrito) y opcionalmente montos fijos, ej. 35: "img/qr/qr-35.png".
  clave: "mu-7Mwo3E54_MDx8B-tae9ksYMq",               // La misma CLAVE de automatizacion/Code.gs. Solo filtra basura; no es un secreto.
  // Sin simulación: la tienda nunca inventa cuentas ni marca pagos; solo muestra lo que dice el servidor.
  // ensayo: true = los pedidos quedan marcados «prueba» en la hoja. Poner false cuando esté el QR del banco.
  ensayo: true,
  modo: "produccion",
  empresa: { razonSocial: "", nit: "", direccion: "", correo: "" } // Por completar antes de vender (se muestran en Quiénes somos cuando existan).
};
