# Atualização das Camadas Geográficas e Módulo de Geoprocessamento

## Camadas atuais servidas em `/public/geojson/`

Todas as camadas abaixo foram derivadas dos arquivos cartográficos verificados no projeto (QGIS / IBGE / OSM / INEP / CNES, em CRS84 / SIRGAS 2000):

- `limite_amaro_lanari.geojson` — Limite oficial do bairro Amaro Lanari (código IBGE `3119401002`).
- `limite_municipal.geojson` — Limite municipal de Coronel Fabriciano (`3119401`).
- `arruamento_certo.geojson` — Malha viária local (239 segmentos).
- `br_381.geojson` — Trecho rodoviário federal BR-381 (`IBGE BC250`).
- `escolas_amaro.geojson` e `escolas.geojson` — Estabelecimentos de ensino (`INEP`).
- `unidade_de_saude.geojson` — Estabelecimento de saúde (`CNES`).

## Como atualizar ou adicionar uma camada GeoJSON

1. No QGIS, reprojete a camada para **WGS 84 (`EPSG:4326`)** ou **SIRGAS 2000 geográfico (`EPSG:4674` / `CRS84`)**.
2. Exporte como **GeoJSON** com precisão de 6 casas decimais para reduzir tamanho de arquivo.
3. Salve o arquivo em `public/geojson/nome_da_camada.geojson`.
4. Registre a camada em `CAMADAS_GEOGRAFICAS` no arquivo `lib/geospatial/constants.ts`, definindo `disponivel: true` e `arquivo: '/geojson/nome_da_camada.geojson'`.

## Arquitetura para Geoprocessamento Futuro

A constante `CAMADAS_GEOGRAFICAS` já contempla os slots para integração futura de:
- Rede de drenagem pluvial e cursos d'água;
- Modelo Digital de Elevação (MDE) e declividade;
- Uso e cobertura da terra;
- Direção de fluxo, acumulação de fluxo e áreas de contribuição do escoamento superficial;
- Áreas suscetíveis à erosão, produção de sedimentos e concentração de alagamentos.

Para análises raster ou hidrológicas pesadas, recomenda-se pré-processamento no QGIS / GRASS / TauDEM / WhiteboxTools e publicação como GeoJSON simplificado ou tiles XYZ/COG (Cloud Optimized GeoTIFF), mantendo total rigor metodológico.
