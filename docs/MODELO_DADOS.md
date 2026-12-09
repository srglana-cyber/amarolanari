# Modelo de Dados Espacial (PostgreSQL + PostGIS)

## Tabela principal: `public.ocorrencias_ambientais`

| Coluna | Tipo | Descrição |
|---|---|---|
| `id` | `uuid` (PK) | Identificador interno único |
| `codigo_publico` | `text` (UNIQUE) | Identificador público (ex.: `AL-2026-A1B2C3`) |
| `categoria` | `categoria_ocorrencia_enum` | Categoria socioambiental |
| `descricao` | `text` | Relato técnico/comunitário (15 a 2000 caracteres) |
| `data_ocorrencia` | `date` | Data observada do evento |
| `horario_ocorrencia` | `time` | Horário aproximado (opcional) |
| `latitude` | `double precision` | Latitude decimal (WGS 84) |
| `longitude` | `double precision` | Longitude decimal (WGS 84) |
| `geometria` | `geometry(Point, 4326)` | Geometria PostGIS sincronizada via trigger |
| `gravidade` | `gravidade_ocorrencia_enum` | `baixa`, `media`, `alta` ou `critica` |
| `endereco` | `text` | Logradouro aproximado ou referência pública |
| `setor` | `text` | Setor ou trecho do bairro |
| `informacoes_complementares` | `text` | Detalhes adicionais opcionais |
| `fotografias` | `jsonb` | Lista de URLs e status de aprovação das imagens |
| `status_validacao` | `status_validacao_enum` | `pendente_validacao`, `validado`, `requer_complementacao`, `nao_confirmado` |
| `observacao_moderacao` | `text` | Parecer interno/técnico da moderação |
| `data_registro` | `timestamptz` | Data/hora de criação do registro |
| `atualizado_em` | `timestamptz` | Última atualização (via trigger) |

## Tabelas complementares

- `public.ocorrencia_imagens`: rastreamento de tamanho, MIME e aprovação individual de cada fotografia.
- `public.perfis_moderadores`: lista de usuários autenticados autorizados a moderar.
- `public.historico_validacao`: trilha de auditoria das alterações de status e conteúdo.

## Regras de Segurança (RLS)

- Usuários anônimos (`anon`) só consultam registros com `status_validacao = 'validado'`.
- Novos registros enviados pelo público só podem ser inseridos com `status_validacao = 'pendente_validacao'`.
- Edições, aprovações, exclusões e leitura de histórico são restritas a usuários presentes em `perfis_moderadores` (`ativo = true`).
