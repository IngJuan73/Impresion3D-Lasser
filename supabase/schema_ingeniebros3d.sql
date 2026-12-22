-- ============================================================================
-- Ingeniebros 3D (Impresion3D-Lasser) — Esquema Compartido en Supabase ChaMecanics
--
-- Seguro para ejecutarse EN LA MISMA BASE DE DATOS de ChaMecanics:
--   * Todas las tablas llevan prefijo exclusivo `ing3d_`
--   * NO modifica, renombra ni toca ninguna tabla ni política RLS de ChaMecanics
--
-- Instrucciones:
--   Supabase Dashboard (proyecto ChaMecanics) -> SQL Editor -> New Query -> Run
-- ============================================================================

CREATE OR REPLACE FUNCTION public.ing3d_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. Configuración de Negocio, Catálogo de Termos, Tarifas Láser y Mayoreo
CREATE TABLE IF NOT EXISTS public.ing3d_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  business_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  tumblers_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  engraving_types_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  volume_tiers_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Carpeta de Clientes y Prospectos Web
CREATE TABLE IF NOT EXISTS public.ing3d_clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Pedidos, Cotizaciones PDF y Propuestas 360°
CREATE TABLE IF NOT EXISTS public.ing3d_orders (
  id TEXT PRIMARY KEY,
  folio TEXT UNIQUE NOT NULL,
  section_id TEXT NOT NULL DEFAULT 'termo-laser',
  source TEXT NOT NULL DEFAULT 'admin',
  client_id TEXT NOT NULL REFERENCES public.ing3d_clients(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'cotizado',
  items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  apply_volume_discount BOOLEAN NOT NULL DEFAULT TRUE,
  extra_discount_percent DOUBLE PRECISION NOT NULL DEFAULT 0,
  include_iva BOOLEAN NOT NULL DEFAULT FALSE,
  deposit_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  delivery_date TEXT NOT NULL DEFAULT '',
  general_notes TEXT NOT NULL DEFAULT '',
  totals_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Triggers de updated_at
DROP TRIGGER IF EXISTS trg_ing3d_settings_updated_at ON public.ing3d_settings;
CREATE TRIGGER trg_ing3d_settings_updated_at
  BEFORE UPDATE ON public.ing3d_settings
  FOR EACH ROW EXECUTE FUNCTION public.ing3d_set_updated_at();

DROP TRIGGER IF EXISTS trg_ing3d_clients_updated_at ON public.ing3d_clients;
CREATE TRIGGER trg_ing3d_clients_updated_at
  BEFORE UPDATE ON public.ing3d_clients
  FOR EACH ROW EXECUTE FUNCTION public.ing3d_set_updated_at();

DROP TRIGGER IF EXISTS trg_ing3d_orders_updated_at ON public.ing3d_orders;
CREATE TRIGGER trg_ing3d_orders_updated_at
  BEFORE UPDATE ON public.ing3d_orders
  FOR EACH ROW EXECUTE FUNCTION public.ing3d_set_updated_at();

-- Índices de rendimiento
CREATE INDEX IF NOT EXISTS idx_ing3d_clients_phone ON public.ing3d_clients(phone);
CREATE INDEX IF NOT EXISTS idx_ing3d_clients_created_at ON public.ing3d_clients(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ing3d_orders_client_id ON public.ing3d_orders(client_id);
CREATE INDEX IF NOT EXISTS idx_ing3d_orders_status ON public.ing3d_orders(status);
CREATE INDEX IF NOT EXISTS idx_ing3d_orders_updated_at ON public.ing3d_orders(updated_at DESC);

-- RLS exclusivo para las tablas ing3d_* (las tablas de ChaMecanics permanecen 100% intactas)
ALTER TABLE public.ing3d_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ing3d_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ing3d_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ing3d_settings_public_all" ON public.ing3d_settings;
CREATE POLICY "ing3d_settings_public_all"
  ON public.ing3d_settings
  FOR ALL
  TO anon, authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "ing3d_clients_public_all" ON public.ing3d_clients;
CREATE POLICY "ing3d_clients_public_all"
  ON public.ing3d_clients
  FOR ALL
  TO anon, authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "ing3d_orders_public_all" ON public.ing3d_orders;
CREATE POLICY "ing3d_orders_public_all"
  ON public.ing3d_orders
  FOR ALL
  TO anon, authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

-- Bucket opcional para imágenes de diseños y propuestas 360° (aislado de chamecanics-media)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ingeniebros3d-media',
  'ingeniebros3d-media',
  TRUE,
  15728640,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
