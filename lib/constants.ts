import type {
  CategoriaOcorrencia,
  GravidadeOcorrencia,
  StatusValidacao,
} from '@/types/ocorrencia';

export interface CategoriaMeta {
  id: CategoriaOcorrencia;
  label: string;
  shortLabel: string;
  color: string;
  badgeBg: string;
  badgeText: string;
  description: string;
}

export const CATEGORIAS_MAP: Record<CategoriaOcorrencia, CategoriaMeta> = {
  alagamento: {
    id: 'alagamento',
    label: 'Alagamentos e inundações',
    shortLabel: 'Alagamento',
    color: '#2563EB',
    badgeBg: 'bg-blue-100',
    badgeText: 'text-blue-800',
    description: 'Acúmulo de água em vias, lotes ou áreas baixas e transbordamentos.',
  },
  enxurrada: {
    id: 'enxurrada',
    label: 'Enxurradas',
    shortLabel: 'Enxurrada',
    color: '#1E3A8A',
    badgeBg: 'bg-indigo-100',
    badgeText: 'text-indigo-900',
    description: 'Escoamento superficial concentrado e de alta velocidade em vias e encostas.',
  },
  acumulo_lama: {
    id: 'acumulo_lama',
    label: 'Acúmulo de lama e sedimentos',
    shortLabel: 'Lama / Sedimentos',
    color: '#78350F',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-900',
    description: 'Deposição de solo, areia, argila ou detritos após chuvas.',
  },
  obstrucao_drenagem: {
    id: 'obstrucao_drenagem',
    label: 'Obstrução de bueiros e drenagem',
    shortLabel: 'Obstrução de drenagem',
    color: '#EA580C',
    badgeBg: 'bg-orange-100',
    badgeText: 'text-orange-900',
    description: 'Bocas de lobo, bueiros ou canaletas entupidos por resíduos ou sedimentos.',
  },
  infraestrutura_drenagem: {
    id: 'infraestrutura_drenagem',
    label: 'Problemas na infraestrutura de drenagem',
    shortLabel: 'Infraestrutura de drenagem',
    color: '#F97316',
    badgeBg: 'bg-orange-50',
    badgeText: 'text-orange-800',
    description: 'Danos em galerias, sarjetas, dissipadores ou redes pluviais urbanas.',
  },
  erosao: {
    id: 'erosao',
    label: 'Erosão do solo',
    shortLabel: 'Erosão',
    color: '#EAB308',
    badgeBg: 'bg-yellow-100',
    badgeText: 'text-yellow-900',
    description: 'Sulcos, ravinas, voçorocas ou perda acelerada de solo exposto.',
  },
  movimento_massa: {
    id: 'movimento_massa',
    label: 'Movimentos de massa',
    shortLabel: 'Movimento de massa',
    color: '#DC2626',
    badgeBg: 'bg-red-100',
    badgeText: 'text-red-900',
    description: 'Deslizamentos, escorregamentos de taludes, quedas de barreiras ou trincas.',
  },
  alteracao_ambiental: {
    id: 'alteracao_ambiental',
    label: 'Alterações ambientais e uso do solo',
    shortLabel: 'Uso do solo',
    color: '#15803D',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-900',
    description: 'Supressão vegetal, terraplenagem irregular, aterros ou impermeabilização.',
  },
  outros: {
    id: 'outros',
    label: 'Outros problemas socioambientais',
    shortLabel: 'Outros problemas',
    color: '#6B7280',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-800',
    description: 'Outras situações de risco ou degradação ambiental identificadas pela comunidade.',
  },
};

export const CATEGORIAS_LIST: CategoriaMeta[] = Object.values(CATEGORIAS_MAP);

export const STATUS_MAP: Record<
  StatusValidacao,
  { label: string; badgeClass: string; description: string }
> = {
  pendente_validacao: {
    label: 'Pendente de validação',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    description: 'Registro recebido e aguardando análise pela equipe moderadora.',
  },
  validado: {
    label: 'Validado',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    description: 'Ocorrência verificada quanto à consistência espacial e temática.',
  },
  requer_complementacao: {
    label: 'Requer complementação',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300',
    description: 'Necessita de mais detalhes ou verificação complementar em campo.',
  },
  nao_confirmado: {
    label: 'Não confirmado',
    badgeClass: 'bg-slate-200 text-slate-700 border-slate-300',
    description: 'Registro não confirmado após triagem técnica ou duplicidade.',
  },
};

export const GRAVIDADE_MAP: Record<
  GravidadeOcorrencia,
  { label: string; badgeClass: string; color: string }
> = {
  baixa: {
    label: 'Baixa',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    color: '#10B981',
  },
  media: {
    label: 'Média',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    color: '#F59E0B',
  },
  alta: {
    label: 'Alta',
    badgeClass: 'bg-orange-100 text-orange-900 border-orange-300',
    color: '#EA580C',
  },
  critica: {
    label: 'Crítica',
    badgeClass: 'bg-red-100 text-red-900 border-red-300',
    color: '#DC2626',
  },
};

export const SITE_METADATA = {
  title: 'AMARO LANARI',
  fullTitle: 'Observatório Comunitário de Riscos Socioambientais',
  subtitle: 'Monitoramento ambiental colaborativo e participação cidadã.',
  location: 'Amaro Lanari, Coronel Fabriciano – MG',
  author: 'Prof. Dr. Sérgio Lana Morais',
  lattesUrl: 'http://lattes.cnpq.br/2773267607623633',
  cartographicCredits: 'OpenStreetMap e colaboradores; IBGE / INEP / CNES (camadas locais)',
  emergencyDisclaimer:
    'As informações registradas nesta plataforma colaboram com o monitoramento ambiental comunitário. O registro não substitui a comunicação de emergências à Defesa Civil (199) ou aos órgãos competentes (Corpo de Bombeiros 193 / SAMU 192).',
  photoSafetyTip:
    'Fotografe o problema somente em condições seguras, sem se aproximar de enxurradas, áreas inundadas, redes elétricas caídas ou encostas e estruturas instáveis.',
};
