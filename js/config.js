// Configuración de la tienda. Un solo lugar para lo que cambia al pasar de piloto a venta real.
window.MU = {
  whatsapp: "59176625647",          // Número con código de país, sin +. Vacío = "en activación".
  estado: "produccion",
  endpoint: "https://script.google.com/macros/s/AKfycbw30mpTz_-FfeKPSLr7uUG-5gt3qluQoigJQ9sCpZRv0J6NLLCZ7wBjGewbrBON4UaUvA/exec",            // URL de la base de datos (Apps Script, ver automatizacion/LEEME.md). Vacío = no se envía ningún dato.
  // QR Yape de MiraUno, válidos hasta el 26/12/2028. Con monto fijo si el total coincide; si no, `generico` (sin monto).
  qr: { 20: "img/qr/qr-20.jpg", 25: "img/qr/qr-25.jpg", 30: "img/qr/qr-30.jpg", 35: "img/qr/qr-35.jpg", 45: "img/qr/qr-45.jpg", 85: "img/qr/qr-85.jpg", 178: "img/qr/qr-178.jpg", generico: "img/qr/qr-libre.jpg" },
  clave: "mu-7Mwo3E54_MDx8B-tae9ksYMq",               // La misma CLAVE de automatizacion/Code.gs. Solo filtra basura; no es un secreto.
  // Sin simulación: la tienda nunca inventa cuentas ni marca pagos; solo muestra lo que dice el servidor.
  // ensayo: true = los pedidos quedan marcados «prueba» en la hoja. false = ventas reales (QR puesto el 26/12/2026).
  ensayo: false,
  modo: "produccion",
  empresa: { razonSocial: "", nit: "", direccion: "", correo: "" } // Por completar antes de vender (se muestran en Quiénes somos cuando existan).
};
