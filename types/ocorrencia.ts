export type CategoriaOcorrencia =
  | 'alagamento'
  | 'enxurrada'
  | 'acumulo_lama'
  | 'obstrucao_drenagem'
  | 'erosao'
  | 'movimento_massa'
  | 'infraestrutura_drenagem'
  | 'alteracao_ambiental'
  | 'outros';

export type StatusValidacao =
  | 'pendente_validacao'
  | 'validado'
  | 'requer_complementacao'
  | 'nao_confirmado';

export type GravidadeOcorrencia = 'baixa' | 'media' | 'alta' | 'critica';

export interface FotografiaOcorrencia {
  id: string;
  url: string;
  storage_path?: string;
  legenda?: string;
  aprovada?: boolean;
}

export interface OcorrenciaAmbiental {
  id: string;
  codigo_publico: string;
  categoria: CategoriaOcorrencia;
  descricao: string;
  data_ocorrencia: string; // YYYY-MM-DD
  horario_ocorrencia: string | null; // HH:MM
  latitude: number;
  longitude: number;
  gravidade: GravidadeOcorrencia | null;
  endereco: string | null;
  setor: string | null;
  informacoes_complementares?: string | null;
  fotografias: FotografiaOcorrencia[];
  status_validacao: StatusValidacao;
  observacao_moderacao?: string | null;
  data_registro: string; // ISO 8601
  atualizado_em: string; // ISO 8601
  is_demo?: boolean;
}

export interface HistoricoValidacao {
  id: string;
  ocorrencia_id: string;
  codigo_publico: string;
  status_anterior: StatusValidacao | null;
  status_novo: StatusValidacao;
  acao: string;
  observacao: string | null;
  moderador_email: string | null;
  criado_em: string;
}

export interface FiltroOcorrencias {
  categorias?: CategoriaOcorrencia[];
  status?: StatusValidacao[];
  gravidades?: GravidadeOcorrencia[];
  dataInicio?: string;
  dataFim?: string;
  setor?: string;
  busca?: string;
}

export interface IndicadoresObservatorio {
  totalRegistros: number;
  alagamentos: number;
  acumuloLama: number;
  problemasDrenagem: number;
  ultimos30Dias: number;
  modoDemonstracao: boolean;
}
