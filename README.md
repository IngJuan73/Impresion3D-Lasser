# Ingeniebros 3D — Carpeta de Clientes y Cotizador de Termos Láser

Aplicación web construida con **Vite + React + Tailwind CSS v4** para **Ingeniebros 3D**, enfocada en gestionar la **Carpeta de Clientes**, levantar pedidos, generar propuestas 360° en acero plata y emitir cotizaciones con datos bancarios listos para pago.

## Apartado 1 (Activo): Cotización de Termo Grabado Láser

Incluye los 2 modelos de termos configurados con sus fotografías reales y precios editables:

1. **Owala FreeSip 32oz (946 ml)** — Termo de acero inoxidable vaso térmico color *Very Very Dark*.
2. **MEWAY Genérico 20oz (597 ml)** — Vaso de café de acero inoxidable de doble pared a granel, aislado al vacío con tapa, pajita metálica y recubrimiento en polvo.

### Funciones incluidas
- **Carpeta de Clientes**: expediente individual por cliente con datos de contacto, notas, KPIs e historial completo de pedidos/grabados.
- **Levantar Pedido y Cotización en vivo**:
  - Selección de cliente (o alta rápida sin salir del pedido).
  - Elección de termo (Owala 32oz / MEWAY 20oz), cantidad y precio ajustable.
  - Indicador claro de **¿Lleva grabado en láser? (Sí / No)** y detalle exacto de **qué grabado va a ser**: tipo de grabado (Texto, Logo/Vector, Combinado, 360°), texto exacto, tipografía, posición, medidas, imagen/logo de referencia y notas técnicas.
  - **Vista previa visual del grabado láser** directamente sobre la foto del termo.
  - Cálculo automático en MXN con descuentos por volumen/mayoreo, IVA 16% opcional, anticipo y saldo pendiente.
- **Cotización imprimible / PDF y WhatsApp**: hoja lista para imprimir o guardar en PDF y copiado en 1 clic formateado para WhatsApp.
- **Catálogo y Respaldo**: precios editables en cualquier momento, datos del negocio y exportación/importación de respaldo JSON.
- **Guardado local inmediato (`localStorage`)**: listo para usar sin servidor y estructurado en `src/lib/storage.js` para migrar fácilmente a Supabase más adelante.

## Arranque en local

> Requiere [Node.js](https://nodejs.org/) (v18 o superior).

```bash
cd Impresion3D-Lasser
npm install
npm run dev
```

Abre `http://localhost:5174` en tu navegador.
