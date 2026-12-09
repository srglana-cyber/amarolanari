import { AlertTriangle } from 'lucide-react';
import Link from 'next/link';

export function DemoBanner({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <div
      role="status"
      className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 sm:px-6"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>MODO DEMONSTRAÇÃO:</strong> O banco de dados Supabase ainda não está
            configurado neste ambiente. Os registros marcados como{' '}
            <span className="rounded bg-amber-200 px-1.5 py-0.5 font-semibold">
              DEMONSTRAÇÃO
            </span>{' '}
            são apenas ilustrativos e não representam ocorrências reais monitoradas.
          </p>
        </div>
        <Link
          href="/sobre#configuracao"
          className="font-semibold text-amber-900 underline hover:text-amber-700"
        >
          Como conectar ao Supabase
        </Link>
      </div>
    </div>
  );
}
