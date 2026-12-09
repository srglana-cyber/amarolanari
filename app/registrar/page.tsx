import { Suspense } from 'react';
import { OcorrenciaForm } from '@/components/forms/OcorrenciaForm';

export default function RegistrarPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Registrar Ocorrência Socioambiental
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Colabore com o monitoramento territorial do bairro Amaro Lanari informando
          alagamentos, acúmulo de lama, obstruções na drenagem, erosões ou outros
          problemas observados.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            Carregando formulário de geocolaboração...
          </div>
        }
      >
        <OcorrenciaForm />
      </Suspense>
    </div>
  );
}
