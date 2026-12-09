'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import L from 'leaflet';
import 'leaflet.markercluster';
import {
  Layers,
  Filter,
  LocateFixed,
  Compass,
  MapPinPlus,
  Download,
  Upload,
  PenTool,
  X,
  Check,
  AlertCircle,
  Map as MapIcon,
  Satellite,
} from 'lucide-react';
import {
  AMARO_LANARI_BOUNDS,
  AMARO_LANARI_CENTER,
  CAMADAS_GEOGRAFICAS,
} from '@/lib/geospatial/constants';
import {
  CATEGORIAS_LIST,
  CATEGORIAS_MAP,
  GRAVIDADE_MAP,
  STATUS_MAP,
} from '@/lib/constants';
import { filterOcorrencias } from '@/lib/geospatial/spatial';
import {
  ocorrenciasToCSV,
  ocorrenciasToGeoJSON,
  ocorrenciasToKML,
  triggerDownload,
} from '@/lib/geospatial/export';
import { formatDateBR } from '@/lib/utils';
import type {
  CategoriaOcorrencia,
  FiltroOcorrencias,
  GravidadeOcorrencia,
  OcorrenciaAmbiental,
  StatusValidacao,
} from '@/types/ocorrencia';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface CollaborativeMapProps {
  ocorrencias: OcorrenciaAmbiental[];
  modoDemonstracao: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default function CollaborativeMap({
  ocorrencias,
  modoDemonstracao,
}: CollaborativeMapProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterGroupRef = useRef<L.MarkerClusterGroup | null>(null);
  const osmRef = useRef<L.TileLayer | null>(null);
  const satRef = useRef<L.TileLayer | null>(null);
  const geoLayersRef = useRef<Record<string, L.GeoJSON>>({});
  const userLocLayerRef = useRef<L.LayerGroup | null>(null);
  const aoiLayerRef = useRef<L.LayerGroup | null>(null);
  const pickMarkerRef = useRef<L.Marker | null>(null);

  const [basemap, setBasemap] = useState<'osm' | 'satelite'>('osm');
  const [showFilters, setShowFilters] = useState(true);
  const [showLayers, setShowLayers] = useState(false);
  const [showLegend, setShowLegend] = useState(true);

  // Estado das camadas geográficas ativas
  const [activeLayers, setActiveLayers] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const c of CAMADAS_GEOGRAFICAS) {
      initial[c.id] = c.disponivel && c.ativoPorPadrao;
    }
    return initial;
  });

  // Camada GeoJSON importada pelo usuário
  const [uploadedLayerName, setUploadedLayerName] = useState<string | null>(null);
  const uploadedGeoRef = useRef<L.GeoJSON | null>(null);

  // Filtros temáticos e espaciais
  const [filtros, setFiltros] = useState<FiltroOcorrencias>({
    categorias: [],
    status: [],
    gravidades: [],
    dataInicio: '',
    dataFim: '',
    setor: '',
    busca: '',
  });

  // Seleção de ponto para "Registrar neste local"
  const [pickMode, setPickMode] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState<[number, number] | null>(null);

  // Desenho de Área de Interesse (AOI)
  const [drawAoiMode, setDrawAoiMode] = useState(false);
  const [aoiVertices, setAoiVertices] = useState<[number, number][]>([]);
  const [aoiClosed, setAoiClosed] = useState(false);
  const [geoStatusMsg, setGeoStatusMsg] = useState<string | null>(null);

  const filteredOcorrencias = useMemo(() => {
    return filterOcorrencias(
      ocorrencias,
      filtros,
      aoiClosed && aoiVertices.length >= 3 ? aoiVertices : null
    );
  }, [ocorrencias, filtros, aoiClosed, aoiVertices]);

  // Inicialização do mapa Leaflet
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: AMARO_LANARI_CENTER,
      zoom: 16,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(map);

    map.fitBounds(AMARO_LANARI_BOUNDS, { padding: [28, 28] });

    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap e colaboradores',
      maxZoom: 19,
    });

    const sat = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Imagens &copy; Esri, Maxar, Earthstar Geographics',
        maxZoom: 19,
      }
    );

    osm.addTo(map);
    osmRef.current = osm;
    satRef.current = sat;

    const clusterGroup = L.markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius: 46,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
    });
    clusterGroup.addTo(map);
    clusterGroupRef.current = clusterGroup;

    userLocLayerRef.current = L.layerGroup().addTo(map);
    aoiLayerRef.current = L.layerGroup().addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      clusterGroupRef.current = null;
      geoLayersRef.current = {};
    };
  }, []);

  // Alternar mapa-base OSM / Satélite
  useEffect(() => {
    const map = mapRef.current;
    const osm = osmRef.current;
    const sat = satRef.current;
    if (!map || !osm || !sat) return;
    if (basemap === 'osm') {
      if (map.hasLayer(sat)) map.removeLayer(sat);
      if (!map.hasLayer(osm)) osm.addTo(map);
    } else {
      if (map.hasLayer(osm)) map.removeLayer(osm);
      if (!map.hasLayer(sat)) sat.addTo(map);
    }
  }, [basemap]);

  // Carregar e sincronizar camadas GeoJSON reais do repositório
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    CAMADAS_GEOGRAFICAS.filter((c) => c.disponivel && c.arquivo).forEach((camada) => {
      const shouldShow = Boolean(activeLayers[camada.id]);
      const existing = geoLayersRef.current[camada.id];

      if (shouldShow && !existing) {
        fetch(camada.arquivo!)
          .then((r) => r.json())
          .then((data) => {
            if (!mapRef.current) return;
            const layer = L.geoJSON(data, {
              style: () => {
                if (camada.id === 'limite_amaro_lanari') {
                  return {
                    color: '#0F766E',
                    weight: 3,
                    fillColor: '#14B8A6',
                    fillOpacity: 0.05,
                    dashArray: '6 4',
                  };
                }
                if (camada.id === 'limite_municipal') {
                  return {
                    color: '#1E293B',
                    weight: 2,
                    fillOpacity: 0,
                    dashArray: '4 4',
                  };
                }
                if (camada.id === 'br_381') {
                  return { color: '#B45309', weight: 3.5, opacity: 0.85 };
                }
                return { color: camada.cor, weight: 1.5, opacity: 0.75 };
              },
              pointToLayer: (_feature, latlng) =>
                L.circleMarker(latlng, {
                  radius: 6,
                  color: '#ffffff',
                  weight: 1.5,
                  fillColor: camada.cor,
                  fillOpacity: 0.9,
                }),
              onEachFeature: (feature, lyr) => {
                const props = feature.properties || {};
                const title =
                  props.name_school ||
                  props.no_fantasia ||
                  props.name ||
                  props.name_neigh ||
                  props.NM_MUN ||
                  props.sigla ||
                  camada.nome;
                const extra =
                  props.address ||
                  props.no_logradouro ||
                  props.highway ||
                  props.tipovia ||
                  '';
                lyr.bindPopup(
                  `<div class="text-xs"><strong>${escapeHtml(String(title))}</strong><br/><span class="text-slate-600">${escapeHtml(camada.nome)}</span>${extra ? `<br/><span>${escapeHtml(String(extra))}</span>` : ''}</div>`
                );
              },
            });
            layer.addTo(mapRef.current);
            geoLayersRef.current[camada.id] = layer;
            // Garantir que marcadores fiquem acima das camadas poligonais
            layer.bringToBack();
          })
          .catch(() => {});
      } else if (shouldShow && existing && !map.hasLayer(existing)) {
        existing.addTo(map);
        existing.bringToBack();
      } else if (!shouldShow && existing && map.hasLayer(existing)) {
        map.removeLayer(existing);
      }
    });
  }, [activeLayers]);

  // Atualizar marcadores clusterizados quando filtros ou ocorrências mudam
  useEffect(() => {
    const cluster = clusterGroupRef.current;
    if (!cluster) return;
    cluster.clearLayers();

    for (const o of filteredOcorrencias) {
      const cat = CATEGORIAS_MAP[o.categoria] ?? CATEGORIAS_MAP.outros;
      const statusMeta = STATUS_MAP[o.status_validacao];
      const gravMeta = o.gravidade ? GRAVIDADE_MAP[o.gravidade] : null;

      const icon = L.divIcon({
        className: 'custom-occ-marker',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:${cat.color};border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.45);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      const marker = L.marker([o.latitude, o.longitude], { icon });

      const firstPhoto = o.fotografias?.[0]?.url;
      const photoHtml = firstPhoto
        ? `<img src="${escapeHtml(firstPhoto)}" alt="Registro fotográfico" style="margin-top:8px;width:100%;max-height:140px;object-fit:cover;border-radius:6px;border:1px solid #e2e8f0;" />`
        : '';

      const demoBadge = o.is_demo
        ? `<span style="display:inline-block;margin-bottom:6px;background:#fef3c7;color:#78350f;border:1px solid #f59e0b;padding:1px 6px;border-radius:9999px;font-size:10px;font-weight:700;">DEMONSTRAÇÃO</span>`
        : '';

      const popupHtml = `
        <div style="min-width:230px;max-width:290px;font-size:12px;color:#1e293b;">
          ${demoBadge}
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
            <span style="width:10px;height:10px;border-radius:9999px;background:${cat.color};display:inline-block;"></span>
            <strong style="font-size:13px;">${escapeHtml(cat.label)}</strong>
          </div>
          <p style="margin:2px 0;color:#475569;"><strong>ID público:</strong> ${escapeHtml(o.codigo_publico)}</p>
          <p style="margin:2px 0;color:#475569;"><strong>Data/Hora:</strong> ${escapeHtml(formatDateBR(o.data_ocorrencia))}${o.horario_ocorrencia ? ` às ${escapeHtml(o.horario_ocorrencia)}` : ''}</p>
          <p style="margin:2px 0;color:#475569;"><strong>Situação:</strong> ${escapeHtml(statusMeta?.label ?? o.status_validacao)}</p>
          ${gravMeta ? `<p style="margin:2px 0;color:#475569;"><strong>Gravidade:</strong> ${escapeHtml(gravMeta.label)}</p>` : ''}
          ${o.endereco || o.setor ? `<p style="margin:2px 0;color:#475569;"><strong>Localização:</strong> ${escapeHtml(o.endereco || o.setor || '')}</p>` : ''}
          <p style="margin:6px 0 0;color:#0f172a;">${escapeHtml(o.descricao)}</p>
          ${photoHtml}
        </div>
      `;

      marker.bindPopup(popupHtml);
      cluster.addLayer(marker);
    }
  }, [filteredOcorrencias]);

  // Gerenciar cliques no mapa (Seleção de ponto ou Desenho de Área de Interesse)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));

      if (pickMode) {
        setSelectedCoords([lat, lng]);
        setPickMode(false);
        return;
      }

      if (drawAoiMode && !aoiClosed) {
        setAoiVertices((prev) => [...prev, [lat, lng]]);
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickMode, drawAoiMode, aoiClosed]);

  // Renderizar marcador de ponto selecionado ("Registrar neste local")
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (pickMarkerRef.current) {
      pickMarkerRef.current.remove();
      pickMarkerRef.current = null;
    }
    if (selectedCoords) {
      const icon = L.divIcon({
        className: 'selected-point-pin',
        html: `<div style="width:24px;height:24px;border-radius:9999px;background:#0284C7;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.4);"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      pickMarkerRef.current = L.marker(selectedCoords, { icon }).addTo(map);
    }
  }, [selectedCoords]);

  // Renderizar polígono / vértices de Área de Interesse (AOI)
  useEffect(() => {
    const group = aoiLayerRef.current;
    if (!group) return;
    group.clearLayers();

    if (aoiVertices.length === 0) return;

    aoiVertices.forEach((pt) => {
      L.circleMarker(pt, {
        radius: 5,
        color: '#0F766E',
        fillColor: '#ffffff',
        fillOpacity: 1,
        weight: 2,
      }).addTo(group);
    });

    if (aoiClosed && aoiVertices.length >= 3) {
      L.polygon(aoiVertices, {
        color: '#0F766E',
        weight: 2.5,
        fillColor: '#14B8A6',
        fillOpacity: 0.16,
      }).addTo(group);
    } else if (aoiVertices.length >= 2) {
      L.polyline(aoiVertices, {
        color: '#0F766E',
        weight: 2,
        dashArray: '5 4',
      }).addTo(group);
    }
  }, [aoiVertices, aoiClosed]);

  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      setGeoStatusMsg('Seu navegador não suporta geolocalização.');
      return;
    }
    setGeoStatusMsg('Obtendo sua localização...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const map = mapRef.current;
        const layerGroup = userLocLayerRef.current;
        if (map && layerGroup) {
          layerGroup.clearLayers();
          L.circle([latitude, longitude], {
            radius: accuracy,
            color: '#0284C7',
            fillColor: '#38BDF8',
            fillOpacity: 0.18,
            weight: 1,
          }).addTo(layerGroup);
          L.circleMarker([latitude, longitude], {
            radius: 7,
            color: '#ffffff',
            fillColor: '#0284C7',
            fillOpacity: 1,
            weight: 2.5,
          })
            .bindPopup('Sua localização atual aproximada')
            .addTo(layerGroup);
          map.setView([latitude, longitude], 17);
        }
        setGeoStatusMsg(null);
      },
      () => {
        setGeoStatusMsg('Permissão de localização negada ou indisponível.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCenterAmaroLanari = () => {
    mapRef.current?.fitBounds(AMARO_LANARI_BOUNDS, { padding: [28, 28] });
  };

  const handleGeoJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !mapRef.current) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (uploadedGeoRef.current) {
        uploadedGeoRef.current.remove();
      }
      const layer = L.geoJSON(parsed, {
        style: {
          color: '#7C3AED',
          weight: 2.5,
          fillColor: '#A78BFA',
          fillOpacity: 0.14,
        },
        pointToLayer: (_f, latlng) =>
          L.circleMarker(latlng, {
            radius: 6,
            color: '#ffffff',
            fillColor: '#7C3AED',
            fillOpacity: 0.9,
            weight: 1.5,
          }),
      }).addTo(mapRef.current);

      const bounds = layer.getBounds();
      if (bounds.isValid()) {
        mapRef.current.fitBounds(bounds, { padding: [32, 32] });
      }
      uploadedGeoRef.current = layer;
      setUploadedLayerName(file.name);
      setGeoStatusMsg(`Camada "${file.name}" carregada para visualização local.`);
    } catch {
      setGeoStatusMsg('Arquivo GeoJSON inválido. Verifique a estrutura RFC 7946.');
    } finally {
      e.target.value = '';
    }
  };

  const toggleCategoria = (cat: CategoriaOcorrencia) => {
    setFiltros((prev) => {
      const list = prev.categorias ?? [];
      return {
        ...prev,
        categorias: list.includes(cat)
          ? list.filter((c) => c !== cat)
          : [...list, cat],
      };
    });
  };

  const toggleGravidade = (g: GravidadeOcorrencia) => {
    setFiltros((prev) => {
      const list = prev.gravidades ?? [];
      return {
        ...prev,
        gravidades: list.includes(g) ? list.filter((x) => x !== g) : [...list, g],
      };
    });
  };

  const toggleStatus = (s: StatusValidacao) => {
    setFiltros((prev) => {
      const list = prev.status ?? [];
      return {
        ...prev,
        status: list.includes(s) ? list.filter((x) => x !== s) : [...list, s],
      };
    });
  };

  const handleRegisterAtPoint = () => {
    if (selectedCoords) {
      router.push(`/registrar?lat=${selectedCoords[0]}&lng=${selectedCoords[1]}`);
    } else {
      setPickMode(true);
      setGeoStatusMsg('Clique diretamente no mapa para escolher o local da ocorrência.');
    }
  };

  const handleExport = (formato: 'geojson' | 'csv' | 'kml') => {
    const validados = filteredOcorrencias.filter(
      (o) => o.status_validacao === 'validado'
    );
    const baseName = `ocorrencias-amaro-lanari-${new Date().toISOString().slice(0, 10)}`;
    if (formato === 'geojson') {
      triggerDownload(
        JSON.stringify(ocorrenciasToGeoJSON(validados), null, 2),
        `${baseName}.geojson`,
        'application/geo+json;charset=utf-8'
      );
    } else if (formato === 'csv') {
      triggerDownload(
        ocorrenciasToCSV(validados),
        `${baseName}.csv`,
        'text/csv;charset=utf-8'
      );
    } else {
      triggerDownload(
        ocorrenciasToKML(validados),
        `${baseName}.kml`,
        'application/vnd.google-earth.kml+xml;charset=utf-8'
      );
    }
  };

  return (
    <div className="relative flex flex-col lg:flex-row lg:h-[calc(100vh-72px)] min-h-[640px] w-full overflow-hidden bg-slate-100">
      {/* Barra lateral esquerda: Filtros */}
      {showFilters && (
        <aside className="z-20 w-full shrink-0 overflow-y-auto border-b border-slate-200 bg-white p-4 lg:w-80 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Filter className="h-4 w-4 text-emerald-700" />
              Filtros Espaciais e Temáticos
            </h2>
            <button
              type="button"
              onClick={() => setShowFilters(false)}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
              aria-label="Ocultar filtros"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            <span>
              Exibindo <strong>{filteredOcorrencias.length}</strong> de{' '}
              <strong>{ocorrencias.length}</strong> registros
            </span>
            {modoDemonstracao && <Badge variant="demo">DEMONSTRAÇÃO</Badge>}
          </div>

          <div className="mt-4 space-y-4 text-xs">
            {/* Busca textual */}
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Buscar por código, via ou palavra-chave
              </label>
              <input
                type="text"
                value={filtros.busca ?? ''}
                onChange={(e) => setFiltros((p) => ({ ...p, busca: e.target.value }))}
                placeholder="Ex.: AL-2026, Minas Gerais, bueiro..."
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {/* Categorias */}
            <div>
              <p className="mb-1.5 font-semibold text-slate-700">Categoria</p>
              <div className="space-y-1.5">
                {CATEGORIAS_LIST.map((cat) => {
                  const checked = filtros.categorias?.includes(cat.id) ?? false;
                  return (
                    <label
                      key={cat.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategoria(cat.id)}
                        className="rounded border-slate-300 text-emerald-700"
                      />
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="text-slate-700">{cat.shortLabel}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Período */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Data inicial
                </label>
                <input
                  type="date"
                  value={filtros.dataInicio ?? ''}
                  onChange={(e) =>
                    setFiltros((p) => ({ ...p, dataInicio: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Data final
                </label>
                <input
                  type="date"
                  value={filtros.dataFim ?? ''}
                  onChange={(e) =>
                    setFiltros((p) => ({ ...p, dataFim: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                />
              </div>
            </div>

            {/* Gravidade */}
            <div>
              <p className="mb-1.5 font-semibold text-slate-700">Gravidade percebida</p>
              <div className="flex flex-wrap gap-1.5">
                {(['baixa', 'media', 'alta', 'critica'] as GravidadeOcorrencia[]).map(
                  (g) => {
                    const active = filtros.gravidades?.includes(g) ?? false;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleGravidade(g)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {GRAVIDADE_MAP[g].label}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Situação */}
            <div>
              <p className="mb-1.5 font-semibold text-slate-700">Situação do registro</p>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    'validado',
                    'pendente_validacao',
                    'requer_complementacao',
                  ] as StatusValidacao[]
                ).map((st) => {
                  const active = filtros.status?.includes(st) ?? false;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => toggleStatus(st)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-sky-700 bg-sky-700 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {STATUS_MAP[st].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Setor / Localidade */}
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Setor ou logradouro
              </label>
              <input
                type="text"
                value={filtros.setor ?? ''}
                onChange={(e) => setFiltros((p) => ({ ...p, setor: e.target.value }))}
                placeholder="Ex.: Setor Sul, Rua Ceará..."
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>

            {/* Área de Interesse (AOI) */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="font-semibold text-slate-800">
                Seleção Espacial (Área de Interesse)
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Desenhe um polígono no mapa para filtrar ocorrências dentro de um recorte
                específico.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {!drawAoiMode ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setAoiVertices([]);
                      setAoiClosed(false);
                      setDrawAoiMode(true);
                      setPickMode(false);
                    }}
                  >
                    <PenTool className="h-3.5 w-3.5" />
                    Desenhar área
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      disabled={aoiVertices.length < 3}
                      onClick={() => {
                        setAoiClosed(true);
                        setDrawAoiMode(false);
                      }}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Concluir ({aoiVertices.length} pts)
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setDrawAoiMode(false);
                        setAoiVertices([]);
                        setAoiClosed(false);
                      }}
                    >
                      Cancelar
                    </Button>
                  </>
                )}
                {aoiClosed && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setAoiVertices([]);
                      setAoiClosed(false);
                    }}
                  >
                    Limpar polígono
                  </Button>
                )}
              </div>
            </div>

            {/* Exportação Interoperável */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                <Download className="h-3.5 w-3.5 text-emerald-700" />
                Exportar dados validados
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Compatível com QGIS, PostGIS e planilhas (respeita os filtros ativos).
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleExport('geojson')}
                >
                  GeoJSON
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleExport('csv')}
                >
                  CSV
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleExport('kml')}
                >
                  KML
                </Button>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full text-slate-600"
              onClick={() => {
                setFiltros({
                  categorias: [],
                  status: [],
                  gravidades: [],
                  dataInicio: '',
                  dataFim: '',
                  setor: '',
                  busca: '',
                });
                setAoiVertices([]);
                setAoiClosed(false);
              }}
            >
              Limpar todos os filtros
            </Button>
          </div>
        </aside>
      )}

      {/* Área central do mapa */}
      <div className="relative flex-1 min-h-[520px]">
        <div
          ref={containerRef}
          className={`h-full w-full min-h-[520px] ${
            pickMode || drawAoiMode ? 'cursor-crosshair' : ''
          }`}
        />

        {/* Controles superiores esquerdos */}
        <div className="absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-2">
          {!showFilters && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="bg-white shadow-md"
              onClick={() => setShowFilters(true)}
            >
              <Filter className="h-4 w-4" />
              Filtros
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="bg-white shadow-md"
            onClick={() => setShowLayers((p) => !p)}
          >
            <Layers className="h-4 w-4 text-emerald-700" />
            Camadas
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="bg-white shadow-md"
            onClick={handleCenterAmaroLanari}
            title="Centralizar no limite do bairro Amaro Lanari"
          >
            <Compass className="h-4 w-4 text-emerald-700" />
            Amaro Lanari
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="bg-white shadow-md"
            onClick={handleLocateUser}
            title="Mostrar minha localização atual"
          >
            <LocateFixed className="h-4 w-4 text-sky-700" />
            Minha posição
          </Button>
        </div>

        {/* Alternador de mapa-base (OSM / Satélite) */}
        <div className="absolute right-3 top-3 z-[400] flex overflow-hidden rounded-lg border border-slate-300 bg-white shadow-md text-xs">
          <button
            type="button"
            onClick={() => setBasemap('osm')}
            className={`flex items-center gap-1.5 px-3 py-2 font-medium ${
              basemap === 'osm'
                ? 'bg-emerald-700 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            OpenStreetMap
          </button>
          <button
            type="button"
            onClick={() => setBasemap('satelite')}
            className={`flex items-center gap-1.5 px-3 py-2 font-medium ${
              basemap === 'satelite'
                ? 'bg-emerald-700 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Satellite className="h-3.5 w-3.5" />
            Satélite
          </button>
        </div>

        {/* Painel flutuante de Controle de Camadas */}
        {showLayers && (
          <div className="absolute left-3 top-14 z-[400] max-h-[70vh] w-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <strong className="text-sm text-slate-900">Camadas Geográficas</strong>
              <button
                type="button"
                onClick={() => setShowLayers(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-3">
              <div>
                <p className="mb-1.5 font-semibold text-emerald-800">
                  Bases Territoriais e Viárias (Verificadas)
                </p>
                {CAMADAS_GEOGRAFICAS.filter((c) => c.grupo === 'base_territorial').map(
                  (c) => (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-start gap-2 rounded p-1 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(activeLayers[c.id])}
                        onChange={(e) =>
                          setActiveLayers((p) => ({ ...p, [c.id]: e.target.checked }))
                        }
                        className="mt-0.5 rounded border-slate-300"
                      />
                      <span>
                        <span className="block font-medium text-slate-800">{c.nome}</span>
                        <span className="block text-[10px] text-slate-500">
                          {c.fonte}
                        </span>
                      </span>
                    </label>
                  )
                )}
              </div>

              <div>
                <p className="mb-1.5 font-semibold text-sky-800">
                  Equipamentos Comunitários
                </p>
                {CAMADAS_GEOGRAFICAS.filter((c) => c.grupo === 'equipamentos').map(
                  (c) => (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-start gap-2 rounded p-1 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(activeLayers[c.id])}
                        onChange={(e) =>
                          setActiveLayers((p) => ({ ...p, [c.id]: e.target.checked }))
                        }
                        className="mt-0.5 rounded border-slate-300"
                      />
                      <span>
                        <span className="block font-medium text-slate-800">{c.nome}</span>
                        <span className="block text-[10px] text-slate-500">
                          {c.fonte}
                        </span>
                      </span>
                    </label>
                  )
                )}
              </div>

              {/* Importação local de GeoJSON */}
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2.5">
                <p className="font-semibold text-slate-800">
                  Importar arquivo GeoJSON externo
                </p>
                <p className="mt-0.5 text-[10px] text-slate-600">
                  Visualize camadas próprias no navegador (WGS84 / CRS84).
                </p>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  Selecionar .geojson
                  <input
                    type="file"
                    accept=".geojson,.json"
                    onChange={handleGeoJsonUpload}
                    className="hidden"
                  />
                </label>
                {uploadedLayerName && (
                  <p className="mt-1 text-[11px] font-medium text-violet-700">
                    Carregado: {uploadedLayerName}
                  </p>
                )}
              </div>

              {/* Arquitetura preparada para geoprocessamento futuro */}
              <div className="border-t border-slate-100 pt-2">
                <p className="mb-1 font-semibold text-slate-700">
                  Módulo Futuro de Geoprocessamento
                </p>
                <p className="mb-2 text-[10px] text-slate-500">
                  Camadas estruturadas na arquitetura para integração mediante base
                  cartográfica e metodologia validadas:
                </p>
                <ul className="space-y-1.5">
                  {CAMADAS_GEOGRAFICAS.filter(
                    (c) => c.grupo === 'geoprocessamento_futuro'
                  ).map((c) => (
                    <li
                      key={c.id}
                      className="rounded border border-slate-200 bg-slate-50/70 px-2 py-1.5 text-[11px] text-slate-500"
                    >
                      <span className="block font-medium text-slate-700">{c.nome}</span>
                      <span className="block text-[10px]">{c.fonte}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Legenda Cartográfica */}
        <div className="absolute bottom-8 left-3 z-[400]">
          {showLegend ? (
            <div className="w-60 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur text-xs">
              <div className="flex items-center justify-between pb-1.5">
                <strong className="text-slate-900">Legenda Cartográfica</strong>
                <button
                  type="button"
                  onClick={() => setShowLegend(false)}
                  className="text-[11px] text-slate-500 hover:text-slate-800"
                >
                  Ocultar
                </button>
              </div>
              <ul className="space-y-1">
                {CATEGORIAS_LIST.map((cat) => (
                  <li key={cat.id} className="flex items-center gap-2 text-[11px]">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-white shadow-sm"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate text-slate-700">{cat.shortLabel}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="bg-white shadow-md"
              onClick={() => setShowLegend(true)}
            >
              Legenda
            </Button>
          )}
        </div>

        {/* Mensagem de status de interação espacial */}
        {(geoStatusMsg || pickMode || drawAoiMode) && (
          <div className="absolute left-1/2 top-14 z-[400] -translate-x-1/2 rounded-full border border-sky-300 bg-sky-50 px-4 py-1.5 text-xs font-medium text-sky-900 shadow-md flex items-center gap-2">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>
              {pickMode
                ? 'Modo de marcação ativo: clique no mapa para definir as coordenadas do registro.'
                : drawAoiMode
                ? 'Desenhando área de interesse: clique nos vértices do polígono e depois em "Concluir".'
                : geoStatusMsg}
            </span>
          </div>
        )}

        {/* Botão flutuante: Registrar neste local */}
        <div className="absolute bottom-8 right-14 z-[400] flex flex-col items-end gap-2">
          {selectedCoords && (
            <div className="rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-xs shadow-md flex items-center gap-2">
              <span className="font-mono text-slate-700">
                {selectedCoords[0].toFixed(5)}, {selectedCoords[1].toFixed(5)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedCoords(null)}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Limpar ponto selecionado"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <Button
            type="button"
            size="lg"
            onClick={handleRegisterAtPoint}
            className="rounded-full bg-emerald-700 px-5 shadow-xl hover:bg-emerald-800"
          >
            <MapPinPlus className="h-5 w-5" />
            {selectedCoords ? 'Confirmar e registrar neste local' : 'Registrar neste local'}
          </Button>
        </div>
      </div>
    </div>
  );
}
