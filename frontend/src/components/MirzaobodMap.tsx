import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapMarkerItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  type: 'land' | 'building' | 'territory';
  lat: number;
  lng: number;
}

const MIRZAOBOD_CENTER: [number, number] = [40.4844, 68.7072];

export const MirzaobodMap: React.FC<{
  markers: MapMarkerItem[];
  onSelectMarker?: (item: MapMarkerItem) => void;
  heightClass?: string;
}> = ({ markers, onSelectMarker, heightClass = 'h-[430px]' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: MIRZAOBOD_CENTER,
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors | Mirzaobod District GIS',
      maxZoom: 18,
    }).addTo(map);

    // Subtle district reference circle centered on Mirzaobod District
    L.circle(MIRZAOBOD_CENTER, {
      radius: 8500,
      color: '#059669',
      weight: 1.5,
      dashArray: '6 6',
      fillColor: '#10b981',
      fillOpacity: 0.05,
    })
      .addTo(map)
      .bindPopup('<strong>Mirzaobod District, Sirdaryo Region</strong><br/>Dedicated Platform Jurisdiction');

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!layerRef.current || !mapRef.current) return;
    layerRef.current.clearLayers();

    const bounds: L.LatLngExpression[] = [];
    markers.forEach((m) => {
      const color = m.type === 'land' ? '#059669' : m.type === 'building' ? '#0284c7' : '#f59e0b';
      const typeLabel = m.type === 'land' ? 'Land Plot' : m.type === 'building' ? 'Vacant Building' : 'Territory / Zone';
      const circleMarker = L.circleMarker([m.lat, m.lng], {
        radius: 9,
        color: '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      });

      circleMarker.bindPopup(
        `<div style="font-family: Inter, sans-serif; min-width: 170px;">
          <div style="font-size:11px;font-weight:700;color:${color};text-transform:uppercase;">${typeLabel} • ${m.code}</div>
          <div style="font-weight:700;margin-top:2px;color:#0f172a;">${m.title}</div>
          <div style="font-size:12px;color:#475569;margin-top:2px;">${m.subtitle}</div>
        </div>`
      );
      if (onSelectMarker) {
        circleMarker.on('click', () => onSelectMarker(m));
      }
      circleMarker.addTo(layerRef.current!);
      bounds.push([m.lat, m.lng]);
    });

    if (bounds.length > 0) {
      mapRef.current.fitBounds(L.latLngBounds(bounds), { padding: [40, 40], maxZoom: 14 });
    } else {
      mapRef.current.setView(MIRZAOBOD_CENTER, 12);
    }
  }, [markers, onSelectMarker]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-emerald-200/70 shadow-glass bg-slate-100">
      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />
      <div className="absolute bottom-3 left-3 z-[400] rounded-xl bg-white/90 backdrop-blur px-3 py-1.5 text-xs font-medium text-forest-900 border border-emerald-200 shadow-sm">
        OpenStreetMap • Mirzaobod District (40.4844° N, 68.7072° E)
      </div>
    </div>
  );
};
