import { fetchPublicOcorrencias } from '@/lib/supabase/ocorrencias';
import { DemoBanner } from '@/components/layout/DemoBanner';
import { CollaborativeMapWrapper } from '@/components/map/MapWrappers';

export const dynamic = 'force-dynamic';

export default async function MapaPage() {
  const { ocorrencias, modoDemonstracao } = await fetchPublicOcorrencias();

  return (
    <div className="flex flex-col">
      <DemoBanner visible={modoDemonstracao} />
      <CollaborativeMapWrapper
        ocorrencias={ocorrencias}
        modoDemonstracao={modoDemonstracao}
      />
    </div>
  );
}
