import type { FiltroOcorrencias, OcorrenciaAmbiental } from '@/types/ocorrencia';

/**
 * Verifica se um ponto [lng, lat] está dentro de um polígono usando ray-casting.
 */
export function pointInRing(point: [number, number], ring: number[][]): boolean {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Filtra ocorrências por critérios temáticos, temporais e área de interesse (polígono).
 */
export function filterOcorrencias(
  ocorrencias: OcorrenciaAmbiental[],
  filtros: FiltroOcorrencias,
  aoiPolygon?: [number, number][] | null
): OcorrenciaAmbiental[] {
  return ocorrencias.filter((o) => {
    if (filtros.categorias && filtros.categorias.length > 0) {
      if (!filtros.categorias.includes(o.categoria)) return false;
    }
    if (filtros.status && filtros.status.length > 0) {
      if (!filtros.status.includes(o.status_validacao)) return false;
    }
    if (filtros.gravidades && filtros.gravidades.length > 0) {
      if (!o.gravidade || !filtros.gravidades.includes(o.gravidade)) return false;
    }
    if (filtros.dataInicio && o.data_ocorrencia < filtros.dataInicio) {
      return false;
    }
    if (filtros.dataFim && o.data_ocorrencia > filtros.dataFim) {
      return false;
    }
    if (filtros.setor && filtros.setor.trim() !== '') {
      const term = filtros.setor.trim().toLowerCase();
      const setorMatch = (o.setor ?? '').toLowerCase().includes(term);
      const endMatch = (o.endereco ?? '').toLowerCase().includes(term);
      if (!setorMatch && !endMatch) return false;
    }
    if (filtros.busca && filtros.busca.trim() !== '') {
      const q = filtros.busca.trim().toLowerCase();
      const hay = `${o.codigo_publico} ${o.descricao} ${o.endereco ?? ''} ${o.setor ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (aoiPolygon && aoiPolygon.length >= 3) {
      // aoiPolygon vem como [lat, lng] do Leaflet; converter para [lng, lat]
      const ring = aoiPolygon.map(([lat, lng]) => [lng, lat]);
      if (!pointInRing([o.longitude, o.latitude], ring)) return false;
    }
    return true;
  });
}

/**
 * Remove metadados EXIF de imagens no navegador re-renderizando via Canvas,
 * protegendo a privacidade de moradores (LGPD) antes do envio.
 */
export async function stripImageExifAndCompress(
  file: File,
  maxDimension = 1600,
  quality = 0.85
): Promise<File> {
  if (typeof window === 'undefined') return file;
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Falha ao ler imagem'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Arquivo de imagem inválido'));
    el.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    const ratio = Math.min(maxDimension / width, maxDimension / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(img, 0, 0, width, height);

  const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, outputMime, quality)
  );
  if (!blob) return file;

  const baseName = file.name.replace(/\.[^.]+$/, '');
  const ext = outputMime === 'image/png' ? 'png' : 'jpg';
  return new File([blob], `${baseName}.${ext}`, { type: outputMime });
}
