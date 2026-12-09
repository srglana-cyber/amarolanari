import { CATEGORIAS_MAP, STATUS_MAP, GRAVIDADE_MAP } from '@/lib/constants';
import type { OcorrenciaAmbiental } from '@/types/ocorrencia';

/**
 * Converte ocorrências validadas para GeoJSON (RFC 7946 / EPSG:4326),
 * respeitando a política de privacidade (sem dados pessoais do colaborador).
 */
export function ocorrenciasToGeoJSON(ocorrencias: OcorrenciaAmbiental[]) {
  return {
    type: 'FeatureCollection',
    name: 'ocorrencias_amaro_lanari',
    crs: {
      type: 'name',
      properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' },
    },
    metadata: {
      observatorio: 'Observatório Comunitário de Riscos Socioambientais - Amaro Lanari',
      municipio: 'Coronel Fabriciano - MG',
      exportado_em: new Date().toISOString(),
      total_registros: ocorrencias.length,
    },
    features: ocorrencias.map((o) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [o.longitude, o.latitude],
      },
      properties: {
        codigo_publico: o.codigo_publico,
        categoria_id: o.categoria,
        categoria: CATEGORIAS_MAP[o.categoria]?.label ?? o.categoria,
        data_ocorrencia: o.data_ocorrencia,
        horario_ocorrencia: o.horario_ocorrencia ?? '',
        gravidade: o.gravidade ? GRAVIDADE_MAP[o.gravidade]?.label : 'Não informada',
        status_validacao: STATUS_MAP[o.status_validacao]?.label ?? o.status_validacao,
        endereco_aproximado: o.endereco ?? '',
        setor: o.setor ?? '',
        descricao: o.descricao,
        qtd_fotografias: o.fotografias?.length ?? 0,
        data_registro: o.data_registro,
        registro_demonstracao: Boolean(o.is_demo),
      },
    })),
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

/**
 * Converte ocorrências para CSV compatível com QGIS, Excel e R (UTF-8 BOM).
 */
export function ocorrenciasToCSV(ocorrencias: OcorrenciaAmbiental[]): string {
  const headers = [
    'codigo_publico',
    'categoria_id',
    'categoria',
    'data_ocorrencia',
    'horario_ocorrencia',
    'latitude',
    'longitude',
    'gravidade',
    'status_validacao',
    'endereco_aproximado',
    'setor',
    'descricao',
    'qtd_fotografias',
    'data_registro',
    'registro_demonstracao',
  ];

  const rows = ocorrencias.map((o) =>
    [
      o.codigo_publico,
      o.categoria,
      CATEGORIAS_MAP[o.categoria]?.label ?? o.categoria,
      o.data_ocorrencia,
      o.horario_ocorrencia ?? '',
      o.latitude,
      o.longitude,
      o.gravidade ? GRAVIDADE_MAP[o.gravidade]?.label : '',
      STATUS_MAP[o.status_validacao]?.label ?? o.status_validacao,
      o.endereco ?? '',
      o.setor ?? '',
      o.descricao,
      o.fotografias?.length ?? 0,
      o.data_registro,
      o.is_demo ? 'SIM' : 'NAO',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Converte ocorrências para KML 2.2 (Google Earth / QGIS).
 */
export function ocorrenciasToKML(ocorrencias: OcorrenciaAmbiental[]): string {
  const placemarks = ocorrencias
    .map((o) => {
      const catLabel = CATEGORIAS_MAP[o.categoria]?.label ?? o.categoria;
      const statusLabel = STATUS_MAP[o.status_validacao]?.label ?? o.status_validacao;
      const gravLabel = o.gravidade ? GRAVIDADE_MAP[o.gravidade]?.label : 'Não informada';
      return `    <Placemark>
      <name>${escapeXml(`${o.codigo_publico} — ${catLabel}`)}</name>
      <description>${escapeXml(
        `Data: ${o.data_ocorrencia} ${o.horario_ocorrencia ?? ''}\nGravidade: ${gravLabel}\nSituação: ${statusLabel}\nLocalização: ${o.endereco ?? 'Não informada'}\nDescrição: ${o.descricao}`
      )}</description>
      <ExtendedData>
        <Data name="codigo_publico"><value>${escapeXml(o.codigo_publico)}</value></Data>
        <Data name="categoria"><value>${escapeXml(catLabel)}</value></Data>
        <Data name="data_ocorrencia"><value>${escapeXml(o.data_ocorrencia)}</value></Data>
        <Data name="status_validacao"><value>${escapeXml(statusLabel)}</value></Data>
        <Data name="gravidade"><value>${escapeXml(gravLabel)}</value></Data>
      </ExtendedData>
      <Point>
        <coordinates>${o.longitude},${o.latitude},0</coordinates>
      </Point>
    </Placemark>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Observatório Amaro Lanari — Ocorrências Socioambientais</name>
    <description>Coronel Fabriciano - MG | Exportação interoperável (WGS84)</description>
${placemarks}
  </Document>
</kml>`;
}

export function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
