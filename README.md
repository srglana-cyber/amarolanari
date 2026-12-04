# AMARO LANARI — Observatório Comunitário de Riscos Socioambientais

**Subtítulo:** Monitoramento ambiental colaborativo e participação cidadã.  
**Localização:** Bairro Amaro Lanari, Coronel Fabriciano – MG, Brasil.  
**Repositório oficial:** `https://github.com/srglana-cyber/amarolanari`  
**Conta Vercel:** `https://vercel.com/ifnmg2`  
**Executor local (Windows):** [`Executar_Observatorio.bat`](Executar_Observatorio.bat)

Plataforma WebGIS de ciência cidadã, geocolaboração, educação ambiental e gestão participativa desenvolvida com tecnologias abertas para o registro georreferenciado, consulta espacial, análise temporal e compartilhamento de informações socioambientais no bairro Amaro Lanari.

---

## Principais Funcionalidades

- **Página Inicial (`/`):** Apresentação institucional, indicadores dinâmicos (total de ocorrências, alagamentos, acúmulo de lama, drenagem, últimos 30 dias), seção *"O que está acontecendo no nosso bairro?"* e chamada de ação para novos registros.
- **Mapa Colaborativo (`/mapa`):**
  - Base cartográfica com limites oficiais de Amaro Lanari (`IBGE`), arruamento (`OSM/QGIS`), `BR-381`, escolas (`INEP`) e estabelecimento de saúde (`CNES`);
  - Alternância entre **OpenStreetMap** e **Imagem de Satélite**;
  - Simbologia diferenciada por categoria + **Marker Clustering**;
  - Controle de camadas, legenda cartográfica, geolocalização do navegador, importação local de `.geojson` e desenho de Área de Interesse (polígono);
  - Botão flutuante **"Registrar neste local"** que preenche automaticamente as coordenadas no formulário;
  - Exportação interoperável em **GeoJSON**, **CSV** e **KML**.
- **Formulário de Geocolaboração (`/registrar`):**
  - 3 modos de localização (clique no mapa, GPS do dispositivo, seleção de logradouro oficial de Amaro Lanari ou coordenadas manuais);
  - Upload de até 5 fotografias com **remoção automática de metadados EXIF** no navegador antes do envio (LGPD);
  - Proteções anti-spam (honeypot, tempo mínimo e limite de taxa) e aviso legal de emergências.
- **Painel de Análise Ambiental (`/painel`):**
  - Gráficos interativos com Recharts (por categoria, evolução temporal, mensal, período do dia, gravidade e alagamentos × lama);
  - Distinção metodológica explícita entre quantidade de registros e eventos independentes.
- **Moderação Técnica (`/admin`):**
  - Área autenticada via Supabase Auth + RLS para validar, solicitar complementação, editar, moderar fotos, excluir e auditar histórico.

---

## Stack Tecnológica

- **Frontend:** Next.js (App Router) + TypeScript
- **Interface:** Tailwind CSS + componentes estilo shadcn/ui + Lucide React
- **WebGIS:** Leaflet + `leaflet.markercluster` + GeoJSON + OpenStreetMap
- **Gráficos:** Recharts
- **Formulários e Validação:** React Hook Form + Zod
- **Banco de Dados:** Supabase (PostgreSQL + PostGIS SRID 4326 + Storage + RLS)
- **Deploy e CI/CD:** GitHub + Vercel

---

## Modo Demonstração vs. Produção

Quando `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` não estão configurados no ambiente, a plataforma opera em **MODO DEMONSTRAÇÃO** com registros explicitamente identificados pelo selo `DEMONSTRAÇÃO`. Nenhum dado ilustrativo é tratado como ocorrência real.

---

## Documentação Complementar

- [Instalação e Execução Local](docs/INSTALACAO.md)
- [Configuração do Supabase e PostGIS](docs/SUPABASE.md)
- [Publicação e Deploy Contínuo no Vercel](docs/DEPLOY_VERCEL.md)
- [Modelo de Dados e Segurança (RLS)](docs/MODELO_DADOS.md)
- [Atualização das Camadas Geográficas e Geoprocessamento](docs/CAMADAS_GEOGRAFICAS.md)

---

**Design e geocolaboração:** Prof. Dr. Sérgio Lana Morais – [Lattes](http://lattes.cnpq.br/2773267607623633)
