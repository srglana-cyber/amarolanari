/**
 * Configurações cartográficas e camadas geográficas do Bairro Amaro Lanari.
 * Coordenadas e limites extraídos diretamente dos arquivos GeoJSON verificados
 * no repositório (SIRGAS 2000 / CRS84 -> EPSG:4326).
 */

export const AMARO_LANARI_CENTER: [number, number] = [-19.526817, -42.57458];

export const AMARO_LANARI_BOUNDS: [[number, number], [number, number]] = [
  [-19.536636, -42.580867], // Sudoeste (lat min, lng min)
  [-19.516997, -42.568292], // Nordeste (lat max, lng max)
];

// Caixa envolvente ampliada para validação segura de registros no entorno imediato
export const AREA_ESTUDO_BBOX = {
  minLat: -19.56,
  maxLat: -19.34,
  minLng: -42.8,
  maxLng: -42.55,
};

export const CARTOGRAPHIC_METADATA = {
  codigoMunicipioIBGE: '3119401',
  municipio: 'Coronel Fabriciano',
  uf: 'MG',
  codigoBairroIBGE: '3119401002',
  bairro: 'Amaro Lanari',
  sridArmazenamento: 4326,
  datumOrigem: 'SIRGAS 2000 (EPSG:4674) / CRS84',
};

export interface CamadaGeograficaConfig {
  id: string;
  nome: string;
  grupo: 'base_territorial' | 'equipamentos' | 'geoprocessamento_futuro';
  arquivo?: string;
  disponivel: boolean;
  ativoPorPadrao: boolean;
  cor: string;
  fonte: string;
  descricao: string;
}

export const CAMADAS_GEOGRAFICAS: CamadaGeograficaConfig[] = [
  {
    id: 'limite_amaro_lanari',
    nome: 'Limite do Bairro Amaro Lanari',
    grupo: 'base_territorial',
    arquivo: '/geojson/limite_amaro_lanari.geojson',
    disponivel: true,
    ativoPorPadrao: true,
    cor: '#0F766E',
    fonte: 'IBGE (Malha de Bairros / SIRGAS 2000)',
    descricao: 'Delimitação cartográfica oficial do bairro Amaro Lanari (cód. 3119401002).',
  },
  {
    id: 'arruamento_certo',
    nome: 'Sistema Viário / Arruamento',
    grupo: 'base_territorial',
    arquivo: '/geojson/arruamento_certo.geojson',
    disponivel: true,
    ativoPorPadrao: true,
    cor: '#475569',
    fonte: 'OpenStreetMap / Tratamento QGIS',
    descricao: 'Malha de vias urbanas no interior e entorno imediato do bairro.',
  },
  {
    id: 'br_381',
    nome: 'Rodovia BR-381',
    grupo: 'base_territorial',
    arquivo: '/geojson/br_381.geojson',
    disponivel: true,
    ativoPorPadrao: true,
    cor: '#B45309',
    fonte: 'IBGE BC250 (2025)',
    descricao: 'Traçado do trecho rodoviário federal adjacente ao bairro.',
  },
  {
    id: 'limite_municipal',
    nome: 'Limite Municipal (Coronel Fabriciano)',
    grupo: 'base_territorial',
    arquivo: '/geojson/limite_municipal.geojson',
    disponivel: true,
    ativoPorPadrao: false,
    cor: '#1E293B',
    fonte: 'IBGE (Malha Municipal)',
    descricao: 'Delimitação territorial oficial do município de Coronel Fabriciano/MG.',
  },
  {
    id: 'escolas_amaro',
    nome: 'Escolas em Amaro Lanari',
    grupo: 'equipamentos',
    arquivo: '/geojson/escolas_amaro.geojson',
    disponivel: true,
    ativoPorPadrao: false,
    cor: '#0284C7',
    fonte: 'INEP / Censo Escolar (2024)',
    descricao: 'Estabelecimentos de ensino localizados no bairro Amaro Lanari.',
  },
  {
    id: 'unidade_de_saude',
    nome: 'Estabelecimento de Saúde (CNES)',
    grupo: 'equipamentos',
    arquivo: '/geojson/unidade_de_saude.geojson',
    disponivel: true,
    ativoPorPadrao: false,
    cor: '#DC2626',
    fonte: 'CNES / DataSUS (2023)',
    descricao: 'Estabelecimento cadastrado no Cadastro Nacional de Estabelecimentos de Saúde.',
  },
  {
    id: 'escolas',
    nome: 'Escolas do Município',
    grupo: 'equipamentos',
    arquivo: '/geojson/escolas.geojson',
    disponivel: true,
    ativoPorPadrao: false,
    cor: '#6366F1',
    fonte: 'INEP / Censo Escolar (2024)',
    descricao: 'Rede completa de escolas de Coronel Fabriciano.',
  },
  // Camadas preparadas na arquitetura para futura integração em geoprocessamento
  {
    id: 'rede_drenagem',
    nome: 'Rede de Drenagem Pluvial',
    grupo: 'geoprocessamento_futuro',
    disponivel: false,
    ativoPorPadrao: false,
    cor: '#0369A1',
    fonte: 'Integração futura (cadastro técnico municipal / levantamento de campo)',
    descricao: 'Estrutura preparada para galerias, bocas de lobo e canais de drenagem.',
  },
  {
    id: 'cursos_dagua',
    nome: "Cursos d'Água e Hidrografia",
    grupo: 'geoprocessamento_futuro',
    disponivel: false,
    ativoPorPadrao: false,
    cor: '#0EA5E9',
    fonte: 'Integração futura (ANA / IGAM / base hidrográfica)',
    descricao: 'Córregos, ribeirões e linhas de talvegue.',
  },
  {
    id: 'modelo_digital_elevacao',
    nome: 'Modelo Digital de Elevação (MDE) e Declividade',
    grupo: 'geoprocessamento_futuro',
    disponivel: false,
    ativoPorPadrao: false,
    cor: '#854D0E',
    fonte: 'Integração futura (SRTM / Alos Palsar / LiDAR / VANT)',
    descricao: 'Base altimétrica para derivação de declividade e direção de escoamento.',
  },
  {
    id: 'uso_cobertura_terra',
    nome: 'Uso e Cobertura da Terra',
    grupo: 'geoprocessamento_futuro',
    disponivel: false,
    ativoPorPadrao: false,
    cor: '#16A34A',
    fonte: 'Integração futura (MapBiomas / classificação orbital)',
    descricao: 'Classes de solo exposto, área impermeabilizada, vegetação e ocupação.',
  },
  {
    id: 'contribuicao_escoamento',
    nome: 'Áreas de Contribuição e Acumulação de Fluxo',
    grupo: 'geoprocessamento_futuro',
    disponivel: false,
    ativoPorPadrao: false,
    cor: '#1D4ED8',
    fonte: 'Módulo hidrológico futuro (Flow Direction / Flow Accumulation)',
    descricao: 'Sub-bacias de contribuição do escoamento superficial.',
  },
  {
    id: 'suscetibilidade_erosao',
    nome: 'Áreas Suscetíveis à Erosão e Produção de Sedimentos',
    grupo: 'geoprocessamento_futuro',
    disponivel: false,
    ativoPorPadrao: false,
    cor: '#CA8A04',
    fonte: 'Modelagem futura (EUPS/RUSLE integrada a registros validados)',
    descricao: 'Zonas potenciais de perda de solo e aporte de sedimentos.',
  },
  {
    id: 'concentracao_alagamentos',
    nome: 'Áreas de Concentração de Alagamentos',
    grupo: 'geoprocessamento_futuro',
    disponivel: false,
    ativoPorPadrao: false,
    cor: '#1E40AF',
    fonte: 'Análise espacial futura (densidade de ocorrências + topografia)',
    descricao: 'Manchas críticas identificadas mediante dados validados e metodologia explícita.',
  },
];
