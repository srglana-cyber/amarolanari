import { isSupabaseConfigured } from '@/lib/supabase/config';
import { AdminModerationClient } from '@/components/dashboard/AdminModerationClient';

export const dynamic = 'force-dynamic';

export default function AdminPage() {
  const configured = isSupabaseConfigured();

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Área Administrativa e Moderação
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Triagem técnica, validação de ocorrências comunitárias, moderação de imagens,
          histórico de alterações e exportação.
        </p>
      </div>

      <AdminModerationClient supabaseConfigured={configured} />
    </div>
  );
}
