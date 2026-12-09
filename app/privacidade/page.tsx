import Link from 'next/link';
import { ShieldCheck, Lock, EyeOff, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function PrivacidadePage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
          <ShieldCheck className="h-3.5 w-3.5" />
          LGPD • Lei nº 13.709/2018
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Política de Privacidade e Termo de Participação Voluntária
        </h1>
        <p className="text-sm text-slate-600">
          Diretrizes de proteção de dados pessoais, minimização da coleta e uso público
          das informações ambientais no Observatório Comunitário de Amaro Lanari.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <EyeOff className="h-5 w-5 text-emerald-700" />
            1. Minimização de Dados e Anonimato do Colaborador
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-600 leading-relaxed">
          <p>
            A plataforma adota o princípio da minimização previsto na LGPD: não exige
            nome, CPF, telefone, e-mail ou endereço residencial do cidadão para o envio
            de ocorrências socioambientais.
          </p>
          <p>
            O campo de localização refere-se exclusivamente ao ponto geográfico do
            problema ambiental observado (via pública, bueiro, talude ou área afetada).
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-sky-700" />
            2. Remoção de Metadados e Moderação de Fotografias
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-600 leading-relaxed">
          <p>
            Todas as fotografias enviadas passam por reprocessamento no navegador antes da
            transmissão para remoção automática de metadados EXIF (como modelo de
            aparelho, data interna da câmera e coordenadas GPS embutidas).
          </p>
          <p>
            Além disso, as imagens e os textos submetidos permanecem como{' '}
            <strong>Pendente de validação</strong> até revisão pela equipe moderadora,
            evitando a publicação de rostos, placas de veículos ou informações sensíveis.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-700" />
            3. Termo de Participação Voluntária e Dados Abertos
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-600 leading-relaxed">
          <p>
            Ao registrar uma ocorrência voluntariamente, o colaborador autoriza sua
            disponibilização pública após validação técnica nos formatos interativos e
            interoperáveis (GeoJSON, CSV e KML), para fins de ciência cidadã, pesquisa
            acadêmica, educação ambiental e gestão participativa.
          </p>
          <p>
            Esta plataforma possui caráter informativo e científico, não substituindo o
            acionamento de órgãos de emergência (Defesa Civil 199, Bombeiros 193).
          </p>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button asChild>
          <Link href="/registrar">Registrar Ocorrência</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/mapa">Voltar ao Mapa</Link>
        </Button>
      </div>
    </div>
  );
}
