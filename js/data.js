// Catálogo = packs/mirauno/negocio.yaml (precios en Bs, 30 días).
// Los COMBOS son un ejemplo: el precio sale de la suma menos un descuento de prueba (DTO).
// Definir los combos y su descuento reales antes de publicar.
window.DTO = 5;
window.PRODUCTS = [
  { id: 'netflix', sku: 'netflix-30d', n: 'Netflix', cat: 'Streaming', p: 35, c: '#e50914', bg: ['#3a0509', '#0b0c0f'], logo: 'netflix', tag: 'Series, películas y documentales', inc: ['1 perfil con su PIN', 'Hasta 1 pantalla a la vez', 'Contenido en español'] },
  { id: 'disney', sku: 'disney-30d', n: 'Disney+', cat: 'Streaming', p: 21, c: '#2a5cff', bg: ['#0f2a8f', '#0b0c0f'], logo: 'disney', tag: 'Disney, Pixar, Marvel y Star Wars', inc: ['1 perfil con su PIN', 'Contenido para toda la familia', 'Contenido en español'] },
  { id: 'hbo', sku: 'hbo-30d', n: 'HBO Max', cat: 'Streaming', p: 39, c: '#7a3cff', bg: ['#2a1480', '#0b0c0f'], logo: 'hbo', tag: 'Series y estrenos de HBO', inc: ['1 perfil con su PIN', 'Series y películas de HBO', 'Contenido en español'] },
  { id: 'prime', sku: 'prime-30d', n: 'Prime Video', cat: 'Streaming', p: 55, c: '#00a8e1', bg: ['#04516d', '#0b0c0f'], logo: 'prime', tag: 'Películas, series y originales', inc: ['1 perfil con su PIN', 'Originales de Prime', 'Contenido en español'] },
  { id: 'spotify', sku: 'spotify-30d', n: 'Spotify Premium', cat: 'Música', p: 45, c: '#1ed760', bg: ['#0c4a24', '#0b0c0f'], logo: 'spotify', tag: 'Música sin anuncios', inc: ['Sin anuncios', 'Escucha sin conexión', 'Salta canciones sin límite'] },
  { id: 'canva', sku: 'canva-30d', n: 'Canva Pro', cat: 'Diseño', p: 35, c: '#00c4cc', bg: ['#0a4a4e', '#0b0c0f'], logo: 'canva', tag: 'Diseño sin límites', inc: ['Plantillas y fotos premium', 'Quitar fondos con un clic', 'Kit de marca'] },
  { id: 'capcut', sku: 'capcut-30d', n: 'CapCut Pro', cat: 'Diseño', p: 30, c: '#e8e8ee', bg: ['#2a2a33', '#0b0c0f'], logo: 'capcut', tag: 'Edita videos como profesional', inc: ['Plantillas y efectos premium', 'Quitar fondo de video', 'Exportar sin marca de agua'] },
];
window.COMBOS = [
  { id: 'combo-cine', n: 'Combo Cine', items: ['netflix', 'disney'], tag: 'Netflix + Disney+' },
  { id: 'combo-noche', n: 'Combo Maratón', items: ['netflix', 'hbo', 'prime'], tag: 'Netflix + HBO Max + Prime Video' },
  { id: 'combo-ocio', n: 'Combo Ocio', items: ['netflix', 'spotify'], tag: 'Netflix + Spotify' },
  { id: 'combo-todo', n: 'Combo Todo', items: ['netflix', 'disney', 'spotify'], tag: 'Netflix + Disney+ + Spotify' },
];
