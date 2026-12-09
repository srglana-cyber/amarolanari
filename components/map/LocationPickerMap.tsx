'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { AMARO_LANARI_BOUNDS, AMARO_LANARI_CENTER } from '@/lib/geospatial/constants';

interface LocationPickerMapProps {
  latitude: number | null;
  longitude: number | null;
  onSelectLocation: (lat: number, lng: number) => void;
}

export default function LocationPickerMap({
  latitude,
  longitude,
  onSelectLocation,
}: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [basemap, setBasemap] = useState<'osm' | 'satelite'>('osm');
  const osmLayerRef = useRef<L.TileLayer | null>(null);
  const satLayerRef = useRef<L.TileLayer | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center:
        latitude !== null && longitude !== null
          ? [latitude, longitude]
          : AMARO_LANARI_CENTER,
      zoom: 16,
    });

    if (latitude === null || longitude === null) {
      map.fitBounds(AMARO_LANARI_BOUNDS, { padding: [24, 24] });
    }

    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap e colaboradores',
      maxZoom: 19,
    });

    const sat = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri — Esri, Maxar, Earthstar Geographics',
        maxZoom: 19,
      }
    );

    osm.addTo(map);
    osmLayerRef.current = osm;
    satLayerRef.current = sat;

    // Carregar limite oficial do bairro Amaro Lanari
    fetch('/geojson/limite_amaro_lanari.geojson')
      .then((res) => res.json())
      .then((geojson) => {
        L.geoJSON(geojson, {
          style: {
            color: '#0F766E',
            weight: 2.5,
            fillColor: '#14B8A6',
            fillOpacity: 0.06,
            dashArray: '6 4',
          },
          interactive: false,
        }).addTo(map);
      })
      .catch(() => {});

    map.on('click', (e: L.LeafletMouseEvent) => {
      onSelectLocation(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6))
      );
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Alternar basemap
  useEffect(() => {
    const map = mapRef.current;
    const osm = osmLayerRef.current;
    const sat = satLayerRef.current;
    if (!map || !osm || !sat) return;
    if (basemap === 'osm') {
      if (map.hasLayer(sat)) map.removeLayer(sat);
      if (!map.hasLayer(osm)) osm.addTo(map);
    } else {
      if (map.hasLayer(osm)) map.removeLayer(osm);
      if (!map.hasLayer(sat)) sat.addTo(map);
    }
  }, [basemap]);

  // Atualizar marcador selecionado
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (latitude === null || longitude === null) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const pinIcon = L.divIcon({
      className: 'custom-pin-picker',
      html: `<div style="width:24px;height:24px;border-radius:9999px;background:#0F766E;border:3px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.35);"></div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    if (!markerRef.current) {
      const m = L.marker([latitude, longitude], {
        icon: pinIcon,
        draggable: true,
      }).addTo(map);
      m.on('dragend', () => {
        const pos = m.getLatLng();
        onSelectLocation(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });
      markerRef.current = m;
    } else {
      markerRef.current.setLatLng([latitude, longitude]);
    }
    map.panTo([latitude, longitude]);
  }, [latitude, longitude, onSelectLocation]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-300 bg-slate-100">
      <div ref={containerRef} className="h-[320px] w-full sm:h-[360px]" />
      <div className="absolute right-3 top-3 z-[400] flex overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm text-xs">
        <button
          type="button"
          onClick={() => setBasemap('osm')}
          className={`px-2.5 py-1.5 font-medium ${
            basemap === 'osm'
              ? 'bg-emerald-700 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          Ruas (OSM)
        </button>
        <button
          type="button"
          onClick={() => setBasemap('satelite')}
          className={`px-2.5 py-1.5 font-medium ${
            basemap === 'satelite'
              ? 'bg-emerald-700 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          Satélite
        </button>
      </div>
      <div className="border-t border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
        Clique no mapa para marcar o local exato ou arraste o marcador verde.
      </div>
    </div>
  );
}
