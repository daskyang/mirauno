// Catálogo = packs/mirauno/negocio.yaml (precios en Bs, 30 días). Si cambias precios o combos aquí, actualízalos también en automatizacion/Code.gs (PRECIOS_BASE / COMBOS).
// Precios de CapCut Pro y descuento de combos (DTO = Bs 5 por servicio extra) son PROVISIONALES: confirmar antes de vender.
// Para pausar cualquier servicio sin borrarlo del catálogo, agrégale `disponible: false` (también desactiva los combos que lo incluyan).
// 'inc' solo dice lo que la tienda ya afirma en sus términos y FAQ; no inventar características de cada plataforma.
window.DTO = 5;
window.PRODUCTS = [
  { id: 'netflix', sku: 'netflix-30d', n: 'Netflix', cat: 'Streaming', p: 30, c: '#e50914', bg: ['#3a0509', '#0b0c0f'], logo: 'netflix', tag: 'Series, películas y documentales', inc: ['Acceso a un perfil por 30 días', '1 pantalla a la vez (puedes entrar en varios dispositivos)', 'Entrega directa en tu Bóveda Web · no es una cuenta a tu nombre'] },
  { id: 'disney', sku: 'disney-30d', n: 'Disney+', cat: 'Streaming', p: 20, c: '#2a5cff', bg: ['#0f2a8f', '#0b0c0f'], logo: 'disney', tag: 'Disney, Pixar, Marvel y Star Wars', inc: ['Acceso a un perfil por 30 días', '1 pantalla a la vez (puedes entrar en varios dispositivos)', 'Entrega directa en tu Bóveda Web · no es una cuenta a tu nombre'] },
  { id: 'hbo', sku: 'hbo-30d', n: 'HBO Max', cat: 'Streaming', p: 39, c: '#7a3cff', bg: ['#2a1480', '#0b0c0f'], logo: 'hbo', tag: 'Series y estrenos de HBO', inc: ['Acceso a un perfil por 30 días', '1 pantalla a la vez (puedes entrar en varios dispositivos)', 'Entrega directa en tu Bóveda Web · no es una cuenta a tu nombre'] },
  { id: 'prime', sku: 'prime-30d', n: 'Prime Video', cat: 'Streaming', p: 55, c: '#00a8e1', bg: ['#04516d', '#0b0c0f'], logo: 'prime', tag: 'Películas, series y originales', inc: ['Acceso a un perfil por 30 días', '1 pantalla a la vez (puedes entrar en varios dispositivos)', 'Entrega directa en tu Bóveda Web · no es una cuenta a tu nombre'] },
  { id: 'spotify', sku: 'spotify-30d', n: 'Spotify Premium', cat: 'Música', p: 45, c: '#1ed760', bg: ['#0c4a24', '#0b0c0f'], logo: 'spotify', tag: 'Música sin anuncios', inc: ['Acceso por 30 días', 'Entrega directa en tu Bóveda Web al confirmar el pago', 'No es una cuenta a tu nombre'] },
  { id: 'canva', sku: 'canva-30d', n: 'Canva Pro', cat: 'Diseño', p: 35, c: '#00c4cc', bg: ['#0a4a4e', '#0b0c0f'], logo: 'canva', tag: 'Diseño sin límites', inc: ['Acceso por 30 días', 'Entrega directa en tu Bóveda Web al confirmar el pago', 'No es una cuenta a tu nombre'] },
  { id: 'capcut', sku: 'capcut-30d', n: 'CapCut Pro', cat: 'Diseño', p: 25, c: '#e8e8ee', bg: ['#2a2a33', '#0b0c0f'], logo: 'capcut', tag: 'Edita videos como profesional', inc: ['Cuenta compartida', 'Se renueva cada mes', 'Entrega directa en tu Bóveda Web al confirmar el pago', 'No es una cuenta a tu nombre'] },
];
window.COMBOS = [
  { id: 'combo-cine', n: 'Combo Cine', items: ['netflix', 'disney'], tag: 'Netflix + Disney+' },
  { id: 'combo-noche', n: 'Combo Maratón', items: ['netflix', 'hbo', 'prime'], tag: 'Netflix + HBO Max + Prime Video' },
  { id: 'combo-ocio', n: 'Combo Ocio', items: ['netflix', 'spotify'], tag: 'Netflix + Spotify' },
  { id: 'combo-todo', n: 'Combo Todo', items: ['netflix', 'disney', 'spotify'], tag: 'Netflix + Disney+ + Spotify' },
];
