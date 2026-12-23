# Despliegue a Producción — `https://inventa-sys.com/Ingeniebros3D`

**Ingeniebros 3D** está configurado para correr en **Cloudflare Pages** bajo **`https://inventa-sys.com/Ingeniebros3D/`** (misma arquitectura que `Dulceria-Rex`) y **compartir la misma base de datos PostgreSQL de Supabase que `ChaMecanics`**, usando tablas aisladas con prefijo `ing3d_` sin tocar ninguna tabla ni política de ChaMecanics.

---

## Paso 1: Crear las tablas `ing3d_*` en el Supabase de ChaMecanics (1 minuto)
1. Abre tu proyecto actual de **ChaMecanics** en [supabase.com](https://supabase.com).
2. En el menú izquierdo entra a **SQL Editor → New Query**.
3. Copia y pega todo el archivo [`supabase/schema_ingeniebros3d.sql`](./supabase/schema_ingeniebros3d.sql) y presiona **Run**.
   - Crea únicamente:
     - `public.ing3d_settings` (catálogo Owala/MEWAY, tarifas láser, descuentos mayoreo y datos bancarios)
     - `public.ing3d_clients` (Carpeta de Clientes y prospectos de la web)
     - `public.ing3d_orders` (Pedidos, cotizaciones PDF, anticipos y propuestas 360°)
     - Bucket opcional `ingeniebros3d-media`
   - **No modifica** ninguna tabla ni política RLS de ChaMecanics.
4. Ve a **Project Settings → API** y copia:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon / public** key

---

## Paso 2: Desplegar en Cloudflare Pages desde `IngJuan73/Impresion3D-Lasser` (2 minutos)
1. Entra a **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Selecciona el repositorio **`IngJuan73/Impresion3D-Lasser`** (rama `main`).
3. Configuración de Build:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. En **Environment variables (Production & Preview)** agrega estas 3 variables:
   - `VITE_BASE_PATH` = `/Ingeniebros3D/`
   - `VITE_SUPABASE_URL` = *(tu Project URL del Supabase de ChaMecanics)*
   - `VITE_SUPABASE_ANON_KEY` = *(tu `anon` public key del Supabase de ChaMecanics)*
5. Haz clic en **Save and Deploy**.
6. Al terminar, Cloudflare te asignará una URL como `https://impresion3d-lasser.pages.dev`.

---

## Paso 3: Activar el subpath `https://inventa-sys.com/Ingeniebros3D`
En tu repositorio **`IngJuan73/Sistemas`** ya quedaron creadas las Cloudflare Pages Functions (mismo patrón exacto que `/dulceria-rex`):
- `Sistemas/functions/Ingeniebros3D.js` *(redirige `/Ingeniebros3D` → `/Ingeniebros3D/`)*
- `Sistemas/functions/Ingeniebros3D/[[path]].js` *(hace proxy transparente a `https://impresion3d-lasser.pages.dev` y habilita `Service-Worker-Allowed: /Ingeniebros3D/` para la PWA)*

1. Haz `git push` de esos 2 archivos en `Sistemas` para que se publique el enrutador en `inventa-sys.com`.
2. Si tu proyecto en Cloudflare Pages recibió una URL diferente a `https://impresion3d-lasser.pages.dev`, solo agrega la variable `INGENIEBROS3D_PAGES_ORIGIN` en **Cloudflare Pages → proyecto `Sistemas` → Settings → Environment variables** apuntando a esa URL y redespliega.

---

## Paso 4: Activar Pasarela Oficial de Mercado Pago Checkout Pro (2 minutos)
Para que tus clientes puedan pagar **con Tarjeta de Débito/Crédito, MSI u OXXO** directamente desde el QR de cualquier cotización (con el monto exacto del Anticipo o Total y registro automático del pago en tu panel):
1. Entra a [Mercado Pago Developers](https://www.mercadopago.com.mx/developers/panel/app) → **Crear aplicación** → selecciona **Pagos online → Checkout Pro**.
2. Entra a **Credenciales de producción** y copia tu **Access Token** (`APP_USR-...`).
3. En **Cloudflare Dashboard → Workers & Pages → `impresion3d-lasser` → Settings → Variables and Secrets**, agrega un **Secret** llamado:
   - `MP_ACCESS_TOKEN` = *(tu Access Token `APP_USR-...`)*
4. *(Opcional)* En Mercado Pago → **Webhooks**, configura la URL de notificaciones:
   - `https://inventa-sys.com/Ingeniebros3D/api/mp/webhook` (evento: **Pagos / `payment`**).
   *(El Worker también envía `notification_url` automáticamente en cada preferencia y verifica el pago al regresar del checkout.)*

---

## Verificación final en Producción
1. Abre **`https://inventa-sys.com/Ingeniebros3D/`** — tienda online + buscador + simulador 360° + PWA instalable.
2. Abre **`https://inventa-sys.com/Ingeniebros3D/?admin=1`** — Panel Admin; verifica que el botón superior indique **`Supabase`** en verde.
3. Prueba generar un pedido desde la tienda y verifica que aparece en `public.ing3d_clients` y `public.ing3d_orders` dentro de tu Supabase de ChaMecanics.
