'use client';

import dynamic from 'next/dynamic';
import type { OcorrenciaAmbiental } from '@/types/ocorrencia';

const CollaborativeMap = dynamic(
  () => import('@/components/map/CollaborativeMap'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[560px] w-full items-center justify-center bg-slate-100 text-sm text-slate-600">
        Carregando mapa colaborativo e camadas de Amaro Lanari...
      </div>
    ),
  }
);

const LocationPickerMap = dynamic(
  () => import('@/components/map/LocationPickerMap'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-600">
        Carregando seletor cartográfico...
      </div>
    ),
  }
);

export function CollaborativeMapWrapper({
  ocorrencias,
  modoDemonstracao,
}: {
  ocorrencias: OcorrenciaAmbiental[];
  modoDemonstracao: boolean;
}) {
  return (
    <CollaborativeMap
      ocorrencias={ocorrencias}
      modoDemonstracao={modoDemonstracao}
    />
  );
}

export function LocationPickerWrapper({
  latitude,
  longitude,
  onSelectLocation,
}: {
  latitude: number | null;
  longitude: number | null;
  onSelectLocation: (lat: number, lng: number) => void;
}) {
  return (
    <LocationPickerMap
      latitude={latitude}
      longitude={longitude}
      onSelectLocation={onSelectLocation}
    />
  );
}
