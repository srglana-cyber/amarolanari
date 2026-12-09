import { createServerSupabaseClient } from './server';
import { isSupabaseConfigured } from './config';
import { DEMO_OCORRENCIAS } from '@/lib/demo-data';
import type {
  IndicadoresObservatorio,
  OcorrenciaAmbiental,
  StatusValidacao,
} from '@/types/ocorrencia';

function normalizeRow(row: Record<string, unknown>): OcorrenciaAmbiental {
  return {
    id: String(row.id),
    codigo_publico: String(row.codigo_publico),
    categoria: row.categoria as OcorrenciaAmbiental['categoria'],
    descricao: String(row.descricao),
    data_ocorrencia: String(row.data_ocorrencia),
    horario_ocorrencia: row.horario_ocorrencia ? String(row.horario_ocorrencia) : null,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    gravidade: (row.gravidade as OcorrenciaAmbiental['gravidade']) ?? null,
    endereco: row.endereco ? String(row.endereco) : null,
    setor: row.setor ? String(row.setor) : null,
    informacoes_complementares: row.informacoes_complementares
      ? String(row.informacoes_complementares)
      : null,
    fotografias: Array.isArray(row.fotografias) ? row.fotografias : [],
    status_validacao: row.status_validacao as StatusValidacao,
    observacao_moderacao: row.observacao_moderacao
      ? String(row.observacao_moderacao)
      : null,
    data_registro: String(row.data_registro),
    atualizado_em: String(row.atualizado_em),
    is_demo: false,
  };
}

export interface ConsultaOcorrenciasResult {
  ocorrencias: OcorrenciaAmbiental[];
  modoDemonstracao: boolean;
}

/**
 * Busca ocorrências públicas (apenas status = 'validado') no Supabase,
 * ou retorna os registros explicitamente marcados como DEMONSTRAÇÃO quando
 * o banco ainda não está configurado.
 */
export async function fetchPublicOcorrencias(): Promise<ConsultaOcorrenciasResult> {
  if (!isSupabaseConfigured()) {
    return {
      ocorrencias: DEMO_OCORRENCIAS,
      modoDemonstracao: true,
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      ocorrencias: DEMO_OCORRENCIAS,
      modoDemonstracao: true,
    };
  }

  const { data, error } = await supabase
    .from('ocorrencias_ambientais')
    .select(
      'id, codigo_publico, categoria, descricao, data_ocorrencia, horario_ocorrencia, latitude, longitude, gravidade, endereco, setor, informacoes_complementares, fotografias, status_validacao, data_registro, atualizado_em'
    )
    .eq('status_validacao', 'validado')
    .order('data_ocorrencia', { ascending: false })
    .order('data_registro', { ascending: false });

  if (error) {
    console.error('Erro ao consultar ocorrencias_ambientais:', error.message);
    return {
      ocorrencias: [],
      modoDemonstracao: false,
    };
  }

  return {
    ocorrencias: (data ?? []).map((r) => normalizeRow(r as Record<string, unknown>)),
    modoDemonstracao: false,
  };
}

export function calcularIndicadores(
  ocorrencias: OcorrenciaAmbiental[],
  modoDemonstracao: boolean
): IndicadoresObservatorio {
  const agora = Date.now();
  const trintaDiasMs = 30 * 24 * 60 * 60 * 1000;

  let alagamentos = 0;
  let acumuloLama = 0;
  let problemasDrenagem = 0;
  let ultimos30Dias = 0;

  for (const o of ocorrencias) {
    if (o.categoria === 'alagamento' || o.categoria === 'enxurrada') {
      alagamentos += 1;
    }
    if (o.categoria === 'acumulo_lama') {
      acumuloLama += 1;
    }
    if (
      o.categoria === 'obstrucao_drenagem' ||
      o.categoria === 'infraestrutura_drenagem'
    ) {
      problemasDrenagem += 1;
    }
    const ts = Date.parse(o.data_ocorrencia);
    if (!Number.isNaN(ts) && agora - ts <= trintaDiasMs) {
      ultimos30Dias += 1;
    }
  }

  return {
    totalRegistros: ocorrencias.length,
    alagamentos,
    acumuloLama,
    problemasDrenagem,
    ultimos30Dias,
    modoDemonstracao,
  };
}
