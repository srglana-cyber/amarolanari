-- =============================================================================
-- Observatório Comunitário de Riscos Socioambientais do Bairro Amaro Lanari
-- Coronel Fabriciano - MG
-- Banco de Dados PostgreSQL + PostGIS (Supabase)
-- SRID: 4326 (WGS 84)
-- =============================================================================

-- 1. Extensão espacial PostGIS e UUID
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Tipos enumerados para integridade referencial
DO $$ BEGIN
  CREATE TYPE categoria_ocorrencia_enum AS ENUM (
    'alagamento',
    'enxurrada',
    'acumulo_lama',
    'obstrucao_drenagem',
    'erosao',
    'movimento_massa',
    'infraestrutura_drenagem',
    'alteracao_ambiental',
    'outros'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE status_validacao_enum AS ENUM (
    'pendente_validacao',
    'validado',
    'requer_complementacao',
    'nao_confirmado'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE gravidade_ocorrencia_enum AS ENUM (
    'baixa',
    'media',
    'alta',
    'critica'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. Tabela principal de ocorrências ambientais
CREATE TABLE IF NOT EXISTS public.ocorrencias_ambientais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_publico text NOT NULL UNIQUE,
  categoria categoria_ocorrencia_enum NOT NULL,
  descricao text NOT NULL CHECK (char_length(descricao) >= 15 AND char_length(descricao) <= 2000),
  data_ocorrencia date NOT NULL,
  horario_ocorrencia time,
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  geometria geometry(Point, 4326) NOT NULL,
  gravidade gravidade_ocorrencia_enum,
  endereco text,
  setor text,
  informacoes_complementares text,
  fotografias jsonb NOT NULL DEFAULT '[]'::jsonb,
  status_validacao status_validacao_enum NOT NULL DEFAULT 'pendente_validacao',
  observacao_moderacao text,
  data_registro timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

-- Índices espaciais e temáticos
CREATE INDEX IF NOT EXISTS idx_ocorrencias_geometria
  ON public.ocorrencias_ambientais USING GIST (geometria);
CREATE INDEX IF NOT EXISTS idx_ocorrencias_status
  ON public.ocorrencias_ambientais (status_validacao);
CREATE INDEX IF NOT EXISTS idx_ocorrencias_categoria
  ON public.ocorrencias_ambientais (categoria);
CREATE INDEX IF NOT EXISTS idx_ocorrencias_data
  ON public.ocorrencias_ambientais (data_ocorrencia DESC);

-- 4. Tabela complementar de fotografias (controle de moderação individual)
CREATE TABLE IF NOT EXISTS public.ocorrencia_imagens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ocorrencia_id uuid NOT NULL REFERENCES public.ocorrencias_ambientais(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  public_url text NOT NULL,
  mime_type text NOT NULL,
  tamanho_bytes integer NOT NULL CHECK (tamanho_bytes > 0 AND tamanho_bytes <= 5242880),
  aprovada boolean NOT NULL DEFAULT false,
  criado_em timestamptz NOT NULL DEFAULT now()
);

-- 5. Tabela de perfis de moderadores/pesquisadores autorizados
CREATE TABLE IF NOT EXISTS public.perfis_moderadores (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  nome_institucional text NOT NULL,
  papel text NOT NULL DEFAULT 'moderador' CHECK (papel IN ('moderador', 'administrador')),
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now()
);

-- 6. Tabela de histórico de validação e auditoria
CREATE TABLE IF NOT EXISTS public.historico_validacao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ocorrencia_id uuid NOT NULL REFERENCES public.ocorrencias_ambientais(id) ON DELETE CASCADE,
  codigo_publico text NOT NULL,
  status_anterior status_validacao_enum,
  status_novo status_validacao_enum NOT NULL,
  acao text NOT NULL,
  observacao text,
  moderador_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  moderador_email text,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_historico_ocorrencia
  ON public.historico_validacao (ocorrencia_id, criado_em DESC);

-- 7. Trigger: sincroniza geometria (SRID 4326) e atualizado_em automaticamente
CREATE OR REPLACE FUNCTION public.fn_sync_ocorrencia_geom_and_timestamp()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.geometria := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326);
  NEW.atualizado_em := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_ocorrencia_geom ON public.ocorrencias_ambientais;
CREATE TRIGGER trg_sync_ocorrencia_geom
BEFORE INSERT OR UPDATE OF latitude, longitude, categoria, descricao, gravidade, endereco, setor, fotografias, status_validacao, observacao_moderacao
ON public.ocorrencias_ambientais
FOR EACH ROW
EXECUTE FUNCTION public.fn_sync_ocorrencia_geom_and_timestamp();

-- 8. Função auxiliar para verificar se o usuário autenticado é moderador ativo
CREATE OR REPLACE FUNCTION public.is_active_moderator()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.perfis_moderadores
    WHERE user_id = auth.uid()
      AND ativo = true
  );
$$;

-- 9. Políticas de Row Level Security (RLS)
ALTER TABLE public.ocorrencias_ambientais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ocorrencia_imagens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfis_moderadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historico_validacao ENABLE ROW LEVEL SECURITY;

-- Leitura pública: SOMENTE ocorrências com status 'validado'
DROP POLICY IF EXISTS "Leitura publica apenas ocorrencias validadas" ON public.ocorrencias_ambientais;
CREATE POLICY "Leitura publica apenas ocorrencias validadas"
  ON public.ocorrencias_ambientais
  FOR SELECT
  TO anon, authenticated
  USING (status_validacao = 'validado' OR public.is_active_moderator());

-- Inserção pública controlada: status sempre nasce como 'pendente_validacao'
DROP POLICY IF EXISTS "Insercao publica como pendente" ON public.ocorrencias_ambientais;
CREATE POLICY "Insercao publica como pendente"
  ON public.ocorrencias_ambientais
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status_validacao = 'pendente_validacao');

-- Atualização e exclusão: somente moderadores ativos
DROP POLICY IF EXISTS "Moderadores atualizam ocorrencias" ON public.ocorrencias_ambientais;
CREATE POLICY "Moderadores atualizam ocorrencias"
  ON public.ocorrencias_ambientais
  FOR UPDATE
  TO authenticated
  USING (public.is_active_moderator())
  WITH CHECK (public.is_active_moderator());

DROP POLICY IF EXISTS "Moderadores excluem ocorrencias" ON public.ocorrencias_ambientais;
CREATE POLICY "Moderadores excluem ocorrencias"
  ON public.ocorrencias_ambientais
  FOR DELETE
  TO authenticated
  USING (public.is_active_moderator());

-- Imagens: leitura pública apenas se aprovada (ou moderador)
DROP POLICY IF EXISTS "Leitura de imagens aprovadas" ON public.ocorrencia_imagens;
CREATE POLICY "Leitura de imagens aprovadas"
  ON public.ocorrencia_imagens
  FOR SELECT
  TO anon, authenticated
  USING (aprovada = true OR public.is_active_moderator());

DROP POLICY IF EXISTS "Insercao publica de metadados de imagem" ON public.ocorrencia_imagens;
CREATE POLICY "Insercao publica de metadados de imagem"
  ON public.ocorrencia_imagens
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (aprovada = false);

DROP POLICY IF EXISTS "Moderadores gerenciam imagens" ON public.ocorrencia_imagens;
CREATE POLICY "Moderadores gerenciam imagens"
  ON public.ocorrencia_imagens
  FOR ALL
  TO authenticated
  USING (public.is_active_moderator())
  WITH CHECK (public.is_active_moderator());

-- Perfis de moderadores: leitura apenas pelo próprio usuário ou admin
DROP POLICY IF EXISTS "Moderador ve proprio perfil" ON public.perfis_moderadores;
CREATE POLICY "Moderador ve proprio perfil"
  ON public.perfis_moderadores
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_active_moderator());

-- Histórico de validação: leitura e escrita apenas para moderadores ativos
DROP POLICY IF EXISTS "Moderadores acessam historico" ON public.historico_validacao;
CREATE POLICY "Moderadores acessam historico"
  ON public.historico_validacao
  FOR SELECT
  TO authenticated
  USING (public.is_active_moderator());

DROP POLICY IF EXISTS "Moderadores registram historico" ON public.historico_validacao;
CREATE POLICY "Moderadores registram historico"
  ON public.historico_validacao
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_moderator());

-- 10. Storage Bucket para fotografias (público apenas para leitura de URLs moderadas)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ocorrencias-fotos',
  'ocorrencias-fotos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Upload controlado de fotos comunitarias" ON storage.objects;
CREATE POLICY "Upload controlado de fotos comunitarias"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'ocorrencias-fotos');

DROP POLICY IF EXISTS "Leitura publica de fotos no bucket" ON storage.objects;
CREATE POLICY "Leitura publica de fotos no bucket"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'ocorrencias-fotos');

DROP POLICY IF EXISTS "Moderadores removem fotos" ON storage.objects;
CREATE POLICY "Moderadores removem fotos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'ocorrencias-fotos' AND public.is_active_moderator());
