import Link from 'next/link';
import { ExternalLink, MapPin, Shield, Globe } from 'lucide-react';
import { SITE_METADATA } from '@/lib/constants';

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <p className="text-sm font-bold tracking-wider text-emerald-400">
              {SITE_METADATA.title}
            </p>
            <h2 className="mt-1 text-base font-semibold text-white">
              {SITE_METADATA.fullTitle}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {SITE_METADATA.subtitle} Plataforma de ciência cidadã, geocolaboração e
              educação ambiental para apoio à leitura territorial do bairro.
            </p>
          </div>

          <div className="space-y-2.5 text-xs text-slate-300">
            <p className="font-semibold text-white">Créditos e Localização</p>
            <p className="flex items-start gap-2">
              <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>
                Design e geocolaboração:{' '}
                <strong className="text-white">{SITE_METADATA.author}</strong> – Lattes:{' '}
                <a
                  href={SITE_METADATA.lattesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-300 underline hover:text-sky-200"
                >
                  lattes.cnpq.br/2773267607623633
                  <ExternalLink className="h-3 w-3" />
                </a>
              </span>
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>Localização: {SITE_METADATA.location}</span>
            </p>
            <p className="text-slate-400">
              Créditos cartográficos: {SITE_METADATA.cartographicCredits}.
            </p>
          </div>

          <div className="space-y-2.5 text-xs text-slate-300">
            <p className="flex items-center gap-1.5 font-semibold text-white">
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              Privacidade, LGPD e Uso dos Dados
            </p>
            <p className="leading-relaxed text-slate-400">
              Não coletamos nome, telefone, CPF ou endereço residencial do colaborador.
              Metadados EXIF das fotografias são removidos antes do envio. Registros
              públicos passam por moderação antes da publicação no mapa.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/privacidade"
                className="text-sky-300 underline hover:text-sky-200"
              >
                Política de Privacidade e LGPD
              </Link>
              <Link href="/sobre" className="text-sky-300 underline hover:text-sky-200">
                Sobre e Metodologia
              </Link>
              <Link href="/mapa" className="text-sky-300 underline hover:text-sky-200">
                Exportação Aberta
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-800 pt-5 text-center text-[11px] text-slate-400">
          {SITE_METADATA.emergencyDisclaimer}
        </div>
      </div>
    </footer>
  );
}
