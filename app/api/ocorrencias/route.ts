import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { fetchPublicOcorrencias } from '@/lib/supabase/ocorrencias';
import { ocorrenciaSubmitSchema } from '@/lib/validation/ocorrencia';
import type { FotografiaOcorrencia } from '@/types/ocorrencia';

const MAX_FILES = 5;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// Limitador simples em memória por IP (complementado por RLS no Supabase)
const ipSubmissionTracker = new Map<string, number[]>();

function checkRateLimit(ip: string): boolean {
  const maxPerHour = Number(process.env.RATE_LIMIT_MAX_SUBMISSIONS_PER_HOUR ?? 15);
  const now = Date.now();
  const oneHourAgo = now - 3_600_000;
  const timestamps = (ipSubmissionTracker.get(ip) ?? []).filter((t) => t > oneHourAgo);
  if (timestamps.length >= maxPerHour) {
    ipSubmissionTracker.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  ipSubmissionTracker.set(ip, timestamps);
  return true;
}

function detectSafeImageExtension(bytes: Uint8Array): 'jpg' | 'png' | 'webp' | null {
  if (bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'png';
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'webp';
  }
  return null;
}

function generatePublicCode(prefix: string): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${rand}`;
}

export async function GET() {
  const result = await fetchPublicOcorrencias();
  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        {
          error:
            'Limite temporário de envios atingido. Aguarde alguns minutos antes de enviar uma nova ocorrência.',
        },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const rawPayload = formData.get('payload');
    if (typeof rawPayload !== 'string') {
      return NextResponse.json(
        { error: 'Dados da ocorrência ausentes ou inválidos.' },
        { status: 400 }
      );
    }

    const jsonPayload = JSON.parse(rawPayload);
    const parsed = ocorrenciaSubmitSchema.safeParse(jsonPayload);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Verifique os campos obrigatórios do formulário.',
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Verificação anti-spam de tempo mínimo de preenchimento
    if (
      typeof data.form_started_at === 'number' &&
      Date.now() - data.form_started_at < 1500
    ) {
      return NextResponse.json(
        { error: 'Envio muito rápido detectado. Tente novamente.' },
        { status: 400 }
      );
    }

    // Validação das fotografias enviadas
    const files = formData
      .getAll('fotos')
      .filter((item): item is File => item instanceof File && item.size > 0);

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { error: `São permitidas no máximo ${MAX_FILES} fotografias por ocorrência.` },
        { status: 400 }
      );
    }

    const validatedFiles: Array<{
      file: File;
      buffer: Buffer;
      ext: 'jpg' | 'png' | 'webp';
      mime: string;
    }> = [];

    for (const file of files) {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: `A imagem "${file.name}" excede o limite de 5 MB.` },
          { status: 400 }
        );
      }
      const arrayBuf = await file.arrayBuffer();
      const uint8 = new Uint8Array(arrayBuf);
      const ext = detectSafeImageExtension(uint8);
      if (!ext) {
        return NextResponse.json(
          {
            error: `O arquivo "${file.name}" não corresponde a uma imagem JPEG, PNG ou WebP válida.`,
          },
          { status: 400 }
        );
      }
      const mime =
        ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      validatedFiles.push({
        file,
        buffer: Buffer.from(arrayBuf),
        ext,
        mime,
      });
    }

    // Modo Demonstração quando Supabase ainda não foi configurado
    if (!isSupabaseConfigured()) {
      const codigoDemo = generatePublicCode('DEMO-AL');
      return NextResponse.json(
        {
          ok: true,
          modoDemonstracao: true,
          codigo_publico: codigoDemo,
          status_validacao: 'pendente_validacao',
          mensagem:
            'Registro validado em MODO DEMONSTRAÇÃO. Conecte o Supabase para gravação definitiva no banco PostgreSQL/PostGIS.',
        },
        { status: 201 }
      );
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: 'Cliente Supabase indisponível.' },
        { status: 500 }
      );
    }

    const codigoPublico = generatePublicCode('AL');
    const ocorrenciaId = crypto.randomUUID();
    const uploadedFotos: FotografiaOcorrencia[] = [];

    for (const item of validatedFiles) {
      const fileId = crypto.randomUUID();
      const storagePath = `ocorrencias/${codigoPublico}/${fileId}.${item.ext}`;
      const { error: uploadError } = await supabase.storage
        .from('ocorrencias-fotos')
        .upload(storagePath, item.buffer, {
          contentType: item.mime,
          upsert: false,
        });

      if (uploadError) {
        console.error('Erro ao enviar imagem para Storage:', uploadError.message);
        return NextResponse.json(
          { error: 'Falha ao armazenar fotografia com segurança.' },
          { status: 500 }
        );
      }

      const { data: urlData } = supabase.storage
        .from('ocorrencias-fotos')
        .getPublicUrl(storagePath);

      uploadedFotos.push({
        id: fileId,
        url: urlData.publicUrl,
        storage_path: storagePath,
        aprovada: false,
      });
    }

    // Inserção na tabela ocorrencias_ambientais (status sempre pendente_validacao)
    const { error: insertError } = await supabase
      .from('ocorrencias_ambientais')
      .insert({
        id: ocorrenciaId,
        codigo_publico: codigoPublico,
        categoria: data.categoria,
        descricao: data.descricao,
        data_ocorrencia: data.data_ocorrencia,
        horario_ocorrencia: data.horario_ocorrencia || null,
        latitude: data.latitude,
        longitude: data.longitude,
        gravidade: data.gravidade ?? null,
        endereco: data.endereco || null,
        setor: data.setor || null,
        informacoes_complementares: data.informacoes_complementares || null,
        fotografias: uploadedFotos,
        status_validacao: 'pendente_validacao',
      });

    if (insertError) {
      console.error('Erro ao inserir ocorrencia_ambientais:', insertError.message);
      return NextResponse.json(
        { error: 'Não foi possível gravar a ocorrência no banco de dados.' },
        { status: 500 }
      );
    }

    if (uploadedFotos.length > 0) {
      await supabase.from('ocorrencia_imagens').insert(
        uploadedFotos.map((f, idx) => ({
          id: f.id,
          ocorrencia_id: ocorrenciaId,
          storage_path: f.storage_path ?? '',
          public_url: f.url,
          mime_type: validatedFiles[idx].mime,
          tamanho_bytes: validatedFiles[idx].buffer.length,
          aprovada: false,
        }))
      );
    }

    return NextResponse.json(
      {
        ok: true,
        modoDemonstracao: false,
        codigo_publico: codigoPublico,
        status_validacao: 'pendente_validacao',
        mensagem:
          'Ocorrência registrada com sucesso e encaminhada para triagem e validação técnica.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Erro inesperado em POST /api/ocorrencias:', err);
    return NextResponse.json(
      { error: 'Erro interno ao processar a solicitação.' },
      { status: 500 }
    );
  }
}
