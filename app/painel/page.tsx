import { fetchPublicOcorrencias, calcularIndicadores } from '@/lib/supabase/ocorrencias';
import { DemoBanner } from '@/components/layout/DemoBanner';
import { IndicadoresCards } from '@/components/dashboard/IndicadoresCards';
import { PainelAnaliseClient } from '@/components/dashboard/PainelAnaliseClient';

export const dynamic = 'force-dynamic';

export default async function PainelPage() {
  const { ocorrencias, modoDemonstracao } = await fetchPublicOcorrencias();
  const indicadores = calcularIndicadores(ocorrencias, modoDemonstracao);

  return (
    <div>
      <DemoBanner visible={modoDemonstracao} />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Painel de Análise Ambiental
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Visualizações estatísticas e temporais dos registros comunitários validados no
            bairro Amaro Lanari.
          </p>
        </div>

        <IndicadoresCards indicadores={indicadores} />

        <PainelAnaliseClient
          ocorrencias={ocorrencias}
          modoDemonstracao={modoDemonstracao}
        />
      </div>
    </div>
  );
}
