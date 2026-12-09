import { z } from 'zod';
import { AREA_ESTUDO_BBOX } from '@/lib/geospatial/constants';

export const CATEGORIA_VALUES = [
  'alagamento',
  'enxurrada',
  'acumulo_lama',
  'obstrucao_drenagem',
  'erosao',
  'movimento_massa',
  'infraestrutura_drenagem',
  'alteracao_ambiental',
  'outros',
] as const;

export const GRAVIDADE_VALUES = ['baixa', 'media', 'alta', 'critica'] as const;

export const STATUS_VALUES = [
  'pendente_validacao',
  'validado',
  'requer_complementacao',
  'nao_confirmado',
] as const;

export const ocorrenciaSubmitSchema = z.object({
  categoria: z.enum(CATEGORIA_VALUES, {
    required_error: 'Selecione a categoria da ocorrência.',
  }),
  data_ocorrencia: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data válida (AAAA-MM-DD).')
    .refine((val) => {
      const parsed = Date.parse(val);
      return !Number.isNaN(parsed) && parsed <= Date.now() + 86_400_000;
    }, 'A data da ocorrência não pode ser futura.'),
  horario_ocorrencia: z
    .string()
    .regex(/^(\d{2}:\d{2})?$/, 'Use o formato HH:MM.')
    .optional()
    .or(z.literal('')),
  descricao: z
    .string()
    .trim()
    .min(15, 'Descreva o problema com pelo menos 15 caracteres.')
    .max(2000, 'A descrição deve ter no máximo 2000 caracteres.'),
  latitude: z
    .number({ invalid_type_error: 'Latitude inválida.' })
    .min(AREA_ESTUDO_BBOX.minLat, 'Latitude fora da área de estudo de Coronel Fabriciano.')
    .max(AREA_ESTUDO_BBOX.maxLat, 'Latitude fora da área de estudo de Coronel Fabriciano.'),
  longitude: z
    .number({ invalid_type_error: 'Longitude inválida.' })
    .min(AREA_ESTUDO_BBOX.minLng, 'Longitude fora da área de estudo de Coronel Fabriciano.')
    .max(AREA_ESTUDO_BBOX.maxLng, 'Longitude fora da área de estudo de Coronel Fabriciano.'),
  gravidade: z.enum(GRAVIDADE_VALUES).optional().nullable(),
  endereco: z
    .string()
    .trim()
    .max(200, 'Endereço ou referência muito longo (máx. 200 caracteres).')
    .optional()
    .or(z.literal('')),
  setor: z
    .string()
    .trim()
    .max(120, 'Setor muito longo (máx. 120 caracteres).')
    .optional()
    .or(z.literal('')),
  informacoes_complementares: z
    .string()
    .trim()
    .max(1000, 'Máximo de 1000 caracteres.')
    .optional()
    .or(z.literal('')),
  // Campo anti-spam (honeypot invisível para humanos)
  website_hp: z.string().max(0, 'Envio automatizado bloqueado.').optional(),
  // Tempo mínimo de preenchimento em ms
  form_started_at: z.number().optional(),
});

export type OcorrenciaSubmitInput = z.infer<typeof ocorrenciaSubmitSchema>;

export const moderacaoUpdateSchema = z.object({
  status_validacao: z.enum(STATUS_VALUES),
  categoria: z.enum(CATEGORIA_VALUES).optional(),
  gravidade: z.enum(GRAVIDADE_VALUES).nullable().optional(),
  descricao: z.string().trim().min(15).max(2000).optional(),
  endereco: z.string().trim().max(200).nullable().optional(),
  setor: z.string().trim().max(120).nullable().optional(),
  observacao_moderacao: z.string().trim().max(1000).nullable().optional(),
  fotografias: z
    .array(
      z.object({
        id: z.string(),
        url: z.string(),
        storage_path: z.string().optional(),
        legenda: z.string().optional(),
        aprovada: z.boolean().optional(),
      })
    )
    .optional(),
});
