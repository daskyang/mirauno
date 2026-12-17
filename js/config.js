// Configuración de la tienda. Un solo lugar para lo que cambia al pasar de piloto a venta real.
window.MU = {
  whatsapp: "",            // Número con código de país, sin +. Vacío = "en activación".
  estado: "piloto",
  endpoint: "",            // URL de la base de datos (Apps Script, ver automatizacion/LEEME.md). Vacío = no se envía ningún dato.
  clave: "",               // La misma CLAVE de automatizacion/Code.gs. Solo filtra basura; no es un secreto.
  modo: "demo",            // "demo" = verificación simulada. "produccion" = el pago SOLO lo confirma el servidor (webhook firmado); sin secretos en este archivo.
  empresa: { razonSocial: "", nit: "", direccion: "", correo: "" } // Por completar antes de vender (se muestran en Quiénes somos cuando existan).
};
