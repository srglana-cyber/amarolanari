import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Supabase não configurado neste ambiente.' },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Cliente indisponível.' }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }

  const { data: modProfile } = await supabase
    .from('perfis_moderadores')
    .select('user_id, email, nome_institucional, papel, ativo')
    .eq('user_id', user.id)
    .eq('ativo', true)
    .maybeSingle();

  if (!modProfile) {
    return NextResponse.json(
      { error: 'Usuário autenticado sem permissão de moderação.' },
      { status: 403 }
    );
  }

  const [{ data: ocorrencias, error: occErr }, { data: historico, error: histErr }] =
    await Promise.all([
      supabase
        .from('ocorrencias_ambientais')
        .select('*')
        .order('data_registro', { ascending: false }),
      supabase
        .from('historico_validacao')
        .select('*')
        .order('criado_em', { ascending: false })
        .limit(100),
    ]);

  if (occErr) {
    return NextResponse.json({ error: occErr.message }, { status: 500 });
  }
  if (histErr) {
    return NextResponse.json({ error: histErr.message }, { status: 500 });
  }

  return NextResponse.json({
    moderador: modProfile,
    ocorrencias: ocorrencias ?? [],
    historico: historico ?? [],
  });
}
