import { assetUrl } from '../lib/assets'

// Catálogo de Impresión 3D, zonas de envío, catálogos PDF y testimonios
// integrados desde IngJuan73/Ingeniebros3D y adaptados al tema Obsidiana + Oro Láser.

export const FILAMENT_COLORS = [
  { id: 'negro', label: 'Negro', hex: '#18181b' },
  { id: 'blanco', label: 'Blanco', hex: '#f8fafc' },
  { id: 'gris', label: 'Gris Plata', hex: '#94a3b8' },
  { id: 'dorado', label: 'Dorado / Ámbar', hex: '#f59e0b' },
  { id: 'rojo', label: 'Rojo', hex: '#ef4444' },
  { id: 'azul', label: 'Azul', hex: '#3b82f6' },
  { id: 'verde', label: 'Verde', hex: '#22c55e' },
  { id: 'amarillo', label: 'Amarillo', hex: '#eab308' },
  { id: 'naranja', label: 'Naranja', hex: '#f97316' },
  { id: 'morado', label: 'Morado', hex: '#a855f7' },
  { id: 'rosa', label: 'Rosa', hex: '#ec4899' },
  { id: 'transparente', label: 'Transparente', hex: 'transparent' },
]

export const SIZES_LLAVERO = [
  { id: 'chico', label: 'Chico', desc: '3 × 2 cm — ideal para texto corto o ícono' },
  { id: 'mediano', label: 'Mediano', desc: '5 × 3 cm — equilibrio entre detalle y tamaño' },
  { id: 'grande', label: 'Grande', desc: '7 × 4 cm — mayor detalle y visibilidad' },
]

export const SIZES_NFC = [
  { id: 'tarjeta', label: 'Tarjeta estándar', desc: '8.5 × 5.5 cm — formato tarjeta de presentación' },
  { id: 'llavero', label: 'Llavero NFC', desc: '4 × 4 cm — compacto para llevar siempre' },
  { id: 'sticker', label: 'Sticker NFC', desc: '3.5 × 3.5 cm — adhesivo para cualquier superficie' },
]

export const CATEGORIES_3D = [
  { slug: 'all', name: 'Todos' },
  { slug: 'maquetas', name: 'Maquetas' },
  { slug: 'llaveros', name: 'Llaveros' },
  { slug: 'nfc', name: 'Productos NFC' },
  { slug: 'cosplay', name: 'Cosplay' },
  { slug: 'prototipos', name: 'Prototipos' },
  { slug: 'ingenieria', name: 'Ingeniería' },
  { slug: 'decoracion', name: 'Decoración' },
]

export const PRODUCTS_3D = [
  {
    id: 'maqueta-arquitectonica',
    slug: 'maqueta-arquitectonica',
    name: 'Maquetas 3D',
    category: 'maquetas',
    image: assetUrl('/Productos/Maquetas.jpg'),
    short: 'Maquetas arquitectónicas, urbanas e industriales en escala milimétrica.',
    description:
      'Creamos maquetas arquitectónicas, urbanas e industriales a escala personalizada para presentaciones, concursos y exposiciones.',
    basePrice: 500,
    priceLabel: 'Desde $500 MXN',
    material: 'PLA Alta Precisión',
    time: '5–7 días',
    badge: 'Popular',
    specs: [
      { label: 'Escala', value: 'Personalizada' },
      { label: 'Acabado', value: 'Profesional' },
      { label: 'Uso', value: 'Arquitectónico / Industrial' },
    ],
    subLabel: 'Tipo de maqueta',
    subOptions: [
      { id: 'arquitectonica', label: 'Arquitectónica', desc: 'Edificios, casas y desarrollos residenciales' },
      { id: 'urbana', label: 'Urbana', desc: 'Colonias, calles y espacios públicos' },
      { id: 'industrial', label: 'Industrial', desc: 'Plantas, fábricas y complejos industriales' },
    ],
    hasColors: false,
    hasSizes: false,
  },
  {
    id: 'llavero-personalizado',
    slug: 'llavero-personalizado',
    name: 'Llaveros Personalizados',
    category: 'llaveros',
    image: assetUrl('/Productos/Llaveros.jpg'),
    short: 'Llaveros únicos con tu nombre, logo de negocio o figura en relieve.',
    description:
      'Llaveros impresos en 3D con acabados limpios en múltiples colores, ideales para marcas, regalos, eventos y souvenirs.',
    basePrice: 80,
    priceLabel: 'Desde $80 MXN',
    material: 'PLA / PETG',
    time: '1–2 días',
    badge: 'Mayoreo',
    specs: [
      { label: 'Personalización', value: 'Nombre, logo o figura' },
      { label: 'Colores', value: '12+ disponibles' },
      { label: 'Acabado', value: 'Mate o brillante' },
    ],
    subLabel: 'Tipo de personalización',
    subOptions: [
      { id: 'nombre', label: 'Con nombre', desc: 'Tu nombre o texto personalizado' },
      { id: 'logo', label: 'Con logo', desc: 'Logo de tu negocio o marca personal' },
      { id: 'figura', label: 'Con figura', desc: 'Personaje, animal u objeto de tu elección' },
    ],
    hasColors: true,
    colorLabel: 'Color principal del llavero',
    colors: FILAMENT_COLORS,
    hasSizes: true,
    sizeLabel: 'Tamaño del llavero',
    sizes: SIZES_LLAVERO,
  },
  {
    id: 'tarjeta-nfc',
    slug: 'tarjeta-nfc',
    name: 'Productos NFC Inteligentes',
    category: 'nfc',
    image: assetUrl('/Productos/NFC.jpg'),
    short: 'Tarjetas y llaveros inteligentes con chip NFC programado incluido.',
    description:
      'Conecta lo físico con lo digital: acerca cualquier celular Android o iPhone para abrir tu menú, red social, sitio web o playlist.',
    basePrice: 150,
    priceLabel: 'Desde $150 MXN',
    material: 'PLA + Chip NTAG',
    time: '2–3 días',
    badge: 'Nuevo',
    specs: [
      { label: 'Chip', value: 'NTAG incluido' },
      { label: 'Programación', value: 'Lista para usar' },
      { label: 'Compatibilidad', value: 'Android e iPhone' },
    ],
    subLabel: '¿A dónde redirige tu NFC?',
    subOptions: [
      { id: 'web', label: 'Sitio web / Menú', desc: 'Tu página, portafolio, tienda o menú digital' },
      { id: 'red-social', label: 'Red social / WhatsApp', desc: 'Instagram, TikTok, Facebook o contacto directo' },
      { id: 'playlist', label: 'Playlist de música', desc: 'Spotify, Apple Music o YouTube Music' },
    ],
    hasColors: true,
    colorLabel: 'Color de la carcasa',
    colors: FILAMENT_COLORS,
    hasSizes: true,
    sizeLabel: 'Formato NFC',
    sizes: SIZES_NFC,
  },
  {
    id: 'pieza-cosplay',
    slug: 'pieza-cosplay',
    name: 'Cosplay y Props',
    category: 'cosplay',
    image: assetUrl('/Productos/Cosplay.jpg'),
    short: 'Armaduras, máscaras, cascos y accesorios impresos en alta resolución.',
    description:
      'Piezas impresas en 3D para cosplay con resolución de hasta 0.1 mm y opción de postprocesado para convenciones y colección.',
    basePrice: 300,
    priceLabel: 'Desde $300 MXN',
    material: 'PLA / Resina',
    time: '7–14 días',
    specs: [
      { label: 'Resolución', value: 'Hasta 0.1 mm' },
      { label: 'Acabado', value: 'Crudo o postprocesado' },
      { label: 'Tamaño', value: 'A tu medida' },
    ],
    subLabel: 'Tipo de pieza',
    subOptions: [
      { id: 'armadura', label: 'Armadura', desc: 'Piezas de cuerpo completas' },
      { id: 'mascara', label: 'Máscara / Casco', desc: 'Cascos y cubiertas faciales' },
      { id: 'accesorio', label: 'Accesorio / Prop', desc: 'Props, armas de exhibición y escudos' },
    ],
    hasColors: false,
    hasSizes: false,
  },
  {
    id: 'prototipo-funcional',
    slug: 'prototipo-funcional',
    name: 'Prototipos Funcionales',
    category: 'prototipos',
    image: assetUrl('/Productos/Prototipos.jpg'),
    short: 'Valida tus ideas y ensambles rápidamente con tolerancias precisas.',
    description:
      'Prototipado rápido en PLA, PETG o ABS para pruebas de ergonomía, ensamble mecánico y presentaciones ante clientes.',
    basePrice: 200,
    priceLabel: 'Desde $200 MXN',
    material: 'PLA / PETG / ABS',
    time: '3–5 días',
    specs: [
      { label: 'Tolerancia', value: '±0.2 mm' },
      { label: 'Capa', value: 'Desde 0.1 mm' },
      { label: 'Uso', value: 'Validación funcional' },
    ],
    subLabel: 'Tipo de prototipo',
    subOptions: [
      { id: 'concepto', label: 'Concepto', desc: 'Validar forma, volumen y ergonomía' },
      { id: 'funcional', label: 'Funcional', desc: 'Con piezas móviles o ensambles' },
      { id: 'presentacion', label: 'Presentación', desc: 'Acabado fino para exhibición' },
    ],
    hasColors: false,
    hasSizes: false,
  },
  {
    id: 'pieza-ingenieria',
    slug: 'pieza-ingenieria',
    name: 'Ingeniería y Refacciones',
    category: 'ingenieria',
    image: assetUrl('/Productos/Ingenieria.jpg'),
    short: 'Engranes, soportes, brackets y repuestos técnicos de alta resistencia.',
    description:
      'Diseño CAD y fabricación de mecanismos, soportes y refacciones difíciles de conseguir en materiales de grado técnico.',
    basePrice: 400,
    priceLabel: 'Desde $400 MXN',
    material: 'PETG / ABS / Nylon',
    time: '4–6 días',
    specs: [
      { label: 'Resistencia', value: 'Grado técnico' },
      { label: 'Tolerancia', value: '±0.15 mm' },
      { label: 'Relleno', value: 'Hasta 100%' },
    ],
    subLabel: 'Tipo de solución',
    subOptions: [
      { id: 'mecanismo', label: 'Mecanismo', desc: 'Engranes, poleas y piezas móviles' },
      { id: 'soporte', label: 'Soporte / Bracket', desc: 'Montajes y estructuras a medida' },
      { id: 'repuesto', label: 'Refacción', desc: 'Reemplazo de piezas rotas o descontinuadas' },
    ],
    hasColors: false,
    hasSizes: false,
  },
  {
    id: 'decoracion-hogar',
    slug: 'decoracion-hogar',
    name: 'Decoración 3D',
    category: 'decoracion',
    image: assetUrl('/Productos/Decoracion.jpg'),
    short: 'Esculturas geométricas, macetas modernas y lámparas de diseño.',
    description:
      'Piezas decorativas únicas impresas en 3D con estética minimalista para hogar, escritorio u oficina.',
    basePrice: 120,
    priceLabel: 'Desde $120 MXN',
    material: 'PLA Mate / Silk',
    time: '2–3 días',
    specs: [
      { label: 'Uso', value: 'Interior / Escritorio' },
      { label: 'Acabado', value: 'Mate o metálico' },
      { label: 'Personalización', value: 'Color y tamaño' },
    ],
    subLabel: 'Tipo de decoración',
    subOptions: [
      { id: 'figura', label: 'Figura decorativa', desc: 'Esculturas y piezas de arte' },
      { id: 'maceta', label: 'Maceta geométrica', desc: 'Diseños modernos para suculentas' },
      { id: 'lampara', label: 'Lámpara', desc: 'Pantallas litofanías y bases' },
    ],
    hasColors: true,
    colorLabel: 'Color preferido',
    colors: FILAMENT_COLORS,
    hasSizes: false,
  },
]

export const DOWNLOADABLE_CATALOGS = [
  {
    id: 'cat-llaveros',
    title: 'Catálogo de Llaveros 3D',
    description: 'Modelos personalizados con nombres, logos, personajes y ediciones especiales.',
    file: assetUrl('/catalogos/Llaveros.pdf'),
    badge: 'PDF · Llaveros',
    coverImage: assetUrl('/Productos/Llaveros.jpg'),
  },
  {
    id: 'cat-pokemon',
    title: 'Catálogo Cards Pokémon 3D',
    description: 'Diseños coleccionables en relieve, soportes y accesorios temáticos Pokémon.',
    file: assetUrl('/catalogos/Cards Pokemon.pdf'),
    badge: 'PDF · Colección',
    coverImage: assetUrl('/Productos/Cosplay.jpg'),
  },
  {
    id: 'cat-juegos',
    title: 'Catálogo Juegos de Mesa',
    description: 'Organizadores, fichas, dados, torres y accesorios impresos en 3D para juegos de mesa.',
    file: assetUrl('/catalogos/Juegos de Mesa.pdf'),
    badge: 'PDF · Gaming',
    coverImage: assetUrl('/Productos/Decoracion.jpg'),
  },
]

export const DELIVERY_ZONES = [
  {
    id: 'local',
    name: 'Entrega local',
    detail: 'Ciudad de México · Gratis en pedidos +$400',
    time: '24 – 48 h',
    cost: 'Gratis o $40',
  },
  {
    id: 'metro',
    name: 'Zona metropolitana',
    detail: 'Municipios y área urbana cercana',
    time: '2 – 3 días',
    cost: '$60',
  },
  {
    id: 'nacional',
    name: 'Envío Nacional',
    detail: 'Toda la República Mexicana por paquetería',
    time: '3 – 5 días',
    cost: '$120 – $180',
  },
  {
    id: 'pickup',
    name: 'Recoger en taller',
    detail: 'Sin costo adicional · Con cita previa',
    time: 'Sin espera',
    cost: 'Gratis',
  },
]

export const GUARANTEES = [
  {
    title: 'Fabricación ágil',
    description: 'Termos y piezas estándar listos en 24–72 h. Proyectos grandes en 4–7 días hábiles.',
  },
  {
    title: 'Pago transparente SPEI',
    description: 'Transferencia Scotiabank, efectivo o tarjeta. 50% de anticipo al aprobar diseño.',
  },
  {
    title: 'Embalaje seguro',
    description: 'Protección en burbuja y caja rígida para que tu termo o pieza 3D llegue impecable.',
  },
  {
    title: 'Garantía Ingeniebros 3D',
    description: 'Aprobación previa del diseño y garantía total contra defectos de grabado o impresión.',
  },
]

export const TESTIMONIALS = [
  {
    name: 'María González',
    role: 'Arquitecta',
    content: 'La maqueta superó nuestras expectativas. Excelente precisión, acabados y puntualidad.',
  },
  {
    name: 'Carlos Hernández',
    role: 'Emprendedor',
    content: 'Los termos grabados y llaveros personalizados quedaron increíbles para promocionar mi marca.',
  },
  {
    name: 'Andrea López',
    role: 'Cosplayer',
    content: 'Las piezas llegaron con gran nivel de detalle y fueron perfectas para mi traje.',
  },
]

export const BRAND_STATS = [
  { label: 'Proyectos entregados', value: '500+' },
  { label: 'Líneas de producto', value: '9' },
  { label: 'Cotización rápida', value: '24 h' },
]
