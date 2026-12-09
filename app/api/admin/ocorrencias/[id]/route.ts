import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { moderacaoUpdateSchema } from '@/lib/validation/ocorrencia';

async function getAuthenticatedModerator() {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase não configurado.', status: 503 as const };
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { error: 'Cliente Supabase indisponível.', status: 500 as const };
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Não autenticado.', status: 401 as const };
  }

  const { data: modProfile } = await supabase
    .from('perfis_moderadores')
    .select('user_id, email, papel, ativo')
    .eq('user_id', user.id)
    .eq('ativo', true)
    .maybeSingle();

  if (!modProfile) {
    return { error: 'Acesso restrito a moderadores autorizados.', status: 403 as const };
  }

  return { supabase, user, modProfile };
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedModerator();
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { supabase, user } = auth;
    const { id } = await context.params;

    const body = await request.json();
    const parsed = moderacaoUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados de moderação inválidos.', issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { data: atual, error: fetchErr } = await supabase
      .from('ocorrencias_ambientais')
      .select('id, codigo_publico, status_validacao')
      .eq('id', id)
      .single();

    if (fetchErr || !atual) {
      return NextResponse.json({ error: 'Ocorrência não encontrada.' }, { status: 404 });
    }

    const updatePayload = parsed.data;
    const { data: updated, error: updateErr } = await supabase
      .from('ocorrencias_ambientais')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    // Atualiza moderação individual de fotografias, se enviada
    if (updatePayload.fotografias) {
      for (const foto of updatePayload.fotografias) {
        await supabase
          .from('ocorrencia_imagens')
          .update({ aprovada: Boolean(foto.aprovada) })
          .eq('id', foto.id)
          .eq('ocorrencia_id', id);
      }
    }

    await supabase.from('historico_validacao').insert({
      ocorrencia_id: id,
      codigo_publico: atual.codigo_publico,
      status_anterior: atual.status_validacao,
      status_novo: updatePayload.status_validacao,
      acao: `Alteração de status/conteúdo (${atual.status_validacao} → ${updatePayload.status_validacao})`,
      observacao: updatePayload.observacao_moderacao ?? null,
      moderador_id: user.id,
      moderador_email: user.email ?? null,
    });

    return NextResponse.json({ ok: true, ocorrencia: updated });
  } catch (err) {
    console.error('Erro em PATCH /api/admin/ocorrencias/[id]:', err);
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedModerator();
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { supabase } = auth;
    const { id } = await context.params;

    const { data: atual } = await supabase
      .from('ocorrencias_ambientais')
      .select('id, fotografias')
      .eq('id', id)
      .maybeSingle();

    if (!atual) {
      return NextResponse.json({ error: 'Ocorrência não encontrada.' }, { status: 404 });
    }

    const fotos = Array.isArray(atual.fotografias) ? atual.fotografias : [];
    const paths = fotos
      .map((f: { storage_path?: string }) => f.storage_path)
      .filter((p): p is string => Boolean(p));

    if (paths.length > 0) {
      await supabase.storage.from('ocorrencias-fotos').remove(paths);
    }

    const { error: deleteErr } = await supabase
      .from('ocorrencias_ambientais')
      .delete()
      .eq('id', id);

    if (deleteErr) {
      return NextResponse.json({ error: deleteErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Erro em DELETE /api/admin/ocorrencias/[id]:', err);
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}
