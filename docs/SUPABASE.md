# Configuração do Supabase (PostgreSQL + PostGIS + Storage + Auth)

## 1. Criar o projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie um novo projeto (recomenda-se região `South America (São Paulo)` para menor latência em Minas Gerais).
2. Copie a **Project URL** e a **anon public key** em *Project Settings → API* para o `.env.local` (e para as variáveis do Vercel).
3. Nunca exponha a chave `service_role` no frontend.

## 2. Executar a migração espacial (PostGIS + RLS)

1. No painel do Supabase, abra **SQL Editor**.
2. Copie e execute integralmente o arquivo [`supabase/migrations/001_init_observatorio.sql`](../supabase/migrations/001_init_observatorio.sql).
3. O script cria:
   - Extensão `postgis` e tipos enumerados;
   - Tabela `ocorrencias_ambientais` com coluna espacial `geometria geometry(Point, 4326)` sincronizada por trigger;
   - Índice espacial `GIST`;
   - Tabelas `ocorrencia_imagens`, `perfis_moderadores` e `historico_validacao`;
   - Políticas de Row Level Security (RLS);
   - Bucket de Storage `ocorrencias-fotos` (máx. 5 MB por arquivo, apenas JPEG/PNG/WebP).

## 3. Cadastrar moderadores técnicos

1. Em **Authentication → Users**, crie o usuário institucional do moderador.
2. Copie o `User UID` gerado e execute no SQL Editor:
   ```sql
   INSERT INTO public.perfis_moderadores (user_id, email, nome_institucional, papel, ativo)
   VALUES (
     'UUID-DO-USUARIO-AQUI',
     'moderador@instituicao.br',
     'Prof. Dr. Sérgio Lana Morais',
     'administrador',
     true
   );
   ```
3. Acesse `/admin` na aplicação para autenticar e moderar os registros.
