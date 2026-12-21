'use client';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers } from 'lucide-react';
import { formatShort, formatPrice } from '@/lib/format';
import { INDIA_BOUNDS, INDIA_CENTER, MAP_TILE_LAYERS } from '@/lib/constants';

// India-only interactive Leaflet map defaulting to free Esri Satellite imagery + place labels.
export default function MapView({ properties, selectedId = null, onSelectProperty = null, zoom = 15 }) {
  const el = useRef(null);
  const map = useRef(null);
  const tileGroup = useRef(null);
  const markerLayer = useRef(null);
  const markersRef = useRef({});
  const onSelectRef = useRef(onSelectProperty);
  const [mapStyle, setMapStyle] = useState('satellite'); // 'satellite' | 'street'

  useEffect(() => {
    onSelectRef.current = onSelectProperty;
  }, [onSelectProperty]);

  function applyBaseTiles(style) {
    if (!map.current || !tileGroup.current) return;
    tileGroup.current.clearLayers();
    if (style === 'satellite') {
      L.tileLayer(MAP_TILE_LAYERS.satellite.imagery, {
        maxZoom: 19,
        attribution: MAP_TILE_LAYERS.satellite.attribution,
      }).addTo(tileGroup.current);
      L.tileLayer(MAP_TILE_LAYERS.satellite.labels, {
        maxZoom: 19,
        pane: 'overlayPane',
      }).addTo(tileGroup.current);
    } else {
      L.tileLayer(MAP_TILE_LAYERS.street.url, {
        maxZoom: 19,
        attribution: MAP_TILE_LAYERS.street.attribution,
      }).addTo(tileGroup.current);
    }
  }

  useEffect(() => {
    if (map.current) return;
    map.current = L.map(el.current, {
      center: INDIA_CENTER,
      zoom: 5,
      minZoom: 4,
      maxZoom: 19,
      maxBounds: INDIA_BOUNDS,
      maxBoundsViscosity: 1.0,
    });

    tileGroup.current = L.layerGroup().addTo(map.current);
    markerLayer.current = L.layerGroup().addTo(map.current);
    applyBaseTiles(mapStyle);

    setTimeout(() => map.current && map.current.invalidateSize(), 150);
    return () => {
      map.current?.remove();
      map.current = null;
      tileGroup.current = null;
      markerLayer.current = null;
      markersRef.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    applyBaseTiles(mapStyle);
  }, [mapStyle]);

  // Rebuild markers when properties list changes
  useEffect(() => {
    if (!map.current || !markerLayer.current) return;
    markerLayer.current.clearLayers();
    markersRef.current = {};
    const points = [];

    properties.forEach((p) => {
      if (p.latitude == null || p.longitude == null) return;
      const point = [p.latitude, p.longitude];
      points.push(point);

      const isActive = selectedId === p.id;
      const icon = L.divIcon({
        className: '',
        html: `<div class="pin pin-${p.listing_type} ${isActive ? 'pin-active' : ''}">${formatShort(p.price)}</div>`,
        iconSize: [72, 28],
        iconAnchor: [36, 28],
        popupAnchor: [0, -28],
      });

      const box = document.createElement('div');
      box.style.minWidth = '160px';
      const link = document.createElement('a');
      link.href = `/properties/${p.id}`;
      link.className = 'popup-title';
      link.textContent = p.title;
      const meta = document.createElement('div');
      meta.style.fontSize = '12px';
      meta.style.color = '#475569';
      meta.textContent = `${formatPrice(p.price, p.listing_type)}${p.city ? ' · ' + p.city : ''}`;
      box.append(link, meta);

      const marker = L.marker(point, { icon, zIndexOffset: isActive ? 500 : 0 })
        .bindPopup(box)
        .on('click', () => {
          onSelectRef.current?.(p.id);
        })
        .addTo(markerLayer.current);

      markersRef.current[p.id] = { marker, property: p };
    });

    if (points.length === 1) {
      map.current.setView(points[0], zoom);
    } else if (points.length > 1) {
      map.current.fitBounds(points, { padding: [45, 45], maxZoom: 15 });
    } else {
      map.current.fitBounds(INDIA_BOUNDS);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [properties]);

  // Update active pin styles without resetting user's map zoom/pan
  useEffect(() => {
    Object.entries(markersRef.current).forEach(([id, entry]) => {
      const p = entry.property;
      const isActive = String(selectedId) === String(id);
      const icon = L.divIcon({
        className: '',
        html: `<div class="pin pin-${p.listing_type} ${isActive ? 'pin-active' : ''}">${formatShort(p.price)}</div>`,
        iconSize: [72, 28],
        iconAnchor: [36, 28],
        popupAnchor: [0, -28],
      });
      entry.marker.setIcon(icon);
      entry.marker.setZIndexOffset(isActive ? 500 : 0);
    });
  }, [selectedId]);

  return (
    <div className="relative h-full w-full">
      <div ref={el} className="h-full w-full" />
      <div className="absolute right-3 top-3 z-[450] flex items-center gap-1 rounded-xl border border-white/20 bg-slate-950/80 p-1 text-xs font-semibold text-white shadow-lg backdrop-blur-md">
        <Layers className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-teal-300" />
        <button
          type="button"
          onClick={() => setMapStyle('satellite')}
          className={`rounded-lg px-2.5 py-1 transition-colors ${
            mapStyle === 'satellite' ? 'bg-teal-500 text-slate-950' : 'text-slate-200 hover:bg-white/10'
          }`}
        >
          Satellite
        </button>
        <button
          type="button"
          onClick={() => setMapStyle('street')}
          className={`rounded-lg px-2.5 py-1 transition-colors ${
            mapStyle === 'street' ? 'bg-teal-500 text-slate-950' : 'text-slate-200 hover:bg-white/10'
          }`}
        >
          Street
        </button>
      </div>
    </div>
  );
}
