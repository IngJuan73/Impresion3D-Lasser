import { assetUrl } from '../lib/assets'

export const SHOWCASE_PROPOSALS = {
  'owala-32oz-vvd': {
    image: assetUrl('/images/propuestas/propuesta-360-owala-32oz.jpg'),
    title: 'Owala FreeSip 32oz — Grabado 360° Acero Plata',
    subtitle: '4 vistas reales (Frente · Izquierda · Reverso · Derecha) sobre recubrimiento Very Very Dark.',
  },
  'meway-20oz-gen': {
    image: assetUrl('/images/propuestas/propuesta-360-meway-20oz.jpg'),
    title: 'MEWAY 20oz — Grabado 360° Acero Plata',
    subtitle: 'Vaso térmico doble pared con tapa y pajita metálica, grabado permanente al acero.',
  },
}

export const PROMO_SERVICES = [
  {
    id: 'laser-termos',
    tag: 'Más vendido',
    title: 'Grabado Láser 360° en Termos',
    description:
      'Desgastamos con precisión láser el recubrimiento en polvo negro para exponer el acero inoxidable color plata. No es vinil ni calcomanía: jamás se despinta ni se cae al lavar.',
    highlights: ['Cobertura 360° continua', 'Nombre personalizado (+$20)', 'Propuesta 4 vistas previa'],
    cta: 'Personalizar termo',
    action: 'scroll-catalog',
  },
  {
    id: 'impresion-3d',
    tag: 'Bajo pedido',
    title: 'Impresión 3D a Medida',
    description:
      'Fabricamos prototipos funcionales, piezas de repuesto, soportes, accesorios de oficina, llaveros con relieve y figuras en PLA, PETG y materiales técnicos.',
    highlights: ['Cotización por archivo STL / idea', 'Alta precisión de capa', 'Pieza única o lotes'],
    cta: 'Cotizar Impresión 3D',
    action: 'whatsapp',
    whatsappTopic: 'Hola Ing. Juan Pablo, quiero cotizar un proyecto de *Impresión 3D a medida* con Ingeniebros 3D.',
  },
  {
    id: 'corporativo',
    tag: 'Mayoreo hasta -15%',
    title: 'Regalos Corporativos y Eventos',
    description:
      'Personalizamos lotes de termos MEWAY 20oz y Owala 32oz con el logotipo de tu empresa, equipo de trabajo, boda, graduación o congreso con precios de mayoreo automáticos.',
    highlights: ['5% desde 6 pzas · 10% desde 12 pzas', '15% desde 24+ piezas', 'Cotización formal PDF + IVA'],
    cta: 'Cotizar lote mayoreo',
    action: 'wholesale',
  },
  {
    id: 'otros-laser',
    tag: 'Personalización',
    title: 'Grabado Láser en Otros Artículos',
    description:
      'Personalizamos placas metálicas, llaveros, termos propios del cliente, madera, piel sintética y acrílico con tu logotipo o diseño especial.',
    highlights: ['Acabado limpio de alta definición', 'Vectorización de logotipos', 'Entregas rápidas'],
    cta: 'Consultar por WhatsApp',
    action: 'whatsapp',
    whatsappTopic: 'Hola Ing. Juan Pablo, quiero información sobre *grabado láser personalizado* en otros artículos.',
  },
]

export const WHY_LASER_POINTS = [
  {
    title: 'Acero inoxidable plata real, cero vinil',
    description:
      'El rayo láser remueve la pintura en polvo negra para descubrir el metal debajo. No se despega, no se decolora y resiste lavado diario.',
  },
  {
    title: 'Aprobación previa en 4 vistas 360°',
    description:
      'Antes de tocar tu termo revisas la propuesta completa (Frente, Izquierda, Reverso y Derecha) para asegurar que el diseño y ortografía sean perfectos.',
  },
  {
    title: 'Cotización PDF + atención directa',
    description:
      'Recibes documento formal con folio, desglose transparente y datos SPEI Scotiabank atendido directamente por el Ing. Juan Pablo Barajas.',
  },
]

export const FAQ_ITEMS = [
  {
    q: '¿El grabado láser en los termos se borra o se despega al lavar?',
    a: 'No. No usamos vinil ni calcomanías: el láser desgasta el recubrimiento en polvo negro dejando al descubierto el acero inoxidable color plata del propio termo, por lo que el diseño es permanente.',
  },
  {
    q: '¿Puedo ver cómo quedará mi termo 360° antes de que lo graben?',
    a: 'Sí. Puedes probar tu imagen en vivo con nuestro Simulador 360° en esta página y además te enviamos tu propuesta en 4 vistas (Frente, Izquierda, Reverso y Derecha) para tu visto bueno antes de producir.',
  },
  {
    q: '¿Cuánto cuesta agregar mi nombre o dedicatoria al termo?',
    a: 'El diseño envolvente 360° ya viene incluido en el precio base del termo Owala 32oz o MEWAY 20oz. Si deseas agregar un nombre, iniciales o frase adicional, el extra es de solo $20 MXN por pieza.',
  },
  {
    q: '¿Manejan precios de mayoreo para empresas, bodas o eventos?',
    a: 'Sí. Aplicamos descuentos automáticos por volumen desde 6 piezas (5%), 12 piezas (10%) y 24 o más piezas (15%), con cotización formal en PDF y opción de factura con IVA (16%).',
  },
  {
    q: '¿Cómo funciona el pago, tiempos de entrega y envíos?',
    a: 'Para iniciar producción solicitamos 50% de anticipo mediante transferencia SPEI (Scotiabank) y el 50% restante al entregar. Los termos y piezas estándar quedan listos en 24 a 72 horas, con entrega local en CDMX y envíos a todo México.',
  },
  {
    q: '¿Puedo cotizar una pieza de Impresión 3D aunque no tenga el archivo STL?',
    a: '¡Claro! Si tienes un archivo STL/OBJ lo cotizamos al momento, y si solo tienes una idea, foto o pieza rota, también ofrecemos modelado 3D y asesoría en materiales (PLA, PETG, ABS, Nylon y chips NFC).',
  },
]

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Elige tu termo y diseño',
    description:
      'Selecciona Owala 32oz o MEWAY 20oz, sube tu imagen o escribe el nombre que quieres grabar y agrégalo al carrito.',
  },
  {
    step: '02',
    title: 'Recibe tu propuesta y cotización PDF',
    description:
      'Al confirmar tu pedido obtienes tu cotización formal en PDF con folio, datos SPEI y confirmación directa por WhatsApp.',
  },
  {
    step: '03',
    title: 'Grabado en acero plata y entrega',
    description:
      'Con tu anticipo del 50% y aprobación del diseño, grabamos tu termo con precisión láser 360° y te avisamos al estar listo.',
  },
]
