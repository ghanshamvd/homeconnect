'use client';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { formatShort, formatPrice } from '@/lib/format';

// Displays properties as price pins on a free OpenStreetMap map via Leaflet.
export default function MapView({ properties, selectedId = null, onSelectProperty = null, zoom = 15 }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const markersRef = useRef({});
  const onSelectRef = useRef(onSelectProperty);

  useEffect(() => {
    onSelectRef.current = onSelectProperty;
  }, [onSelectProperty]);

  useEffect(() => {
    if (map.current) return;
    map.current = L.map(el.current).setView([20.59, 78.96], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    setTimeout(() => map.current && map.current.invalidateSize(), 150);
    return () => {
      map.current?.remove();
      map.current = null;
      layer.current = null;
      markersRef.current = {};
    };
  }, []);

  // Rebuild markers when properties list changes
  useEffect(() => {
    if (!map.current || !layer.current) return;
    layer.current.clearLayers();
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

      // Built safely with DOM nodes to prevent HTML injection from listing text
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
        .addTo(layer.current);

      markersRef.current[p.id] = { marker, property: p };
    });

    if (points.length === 1) {
      map.current.setView(points[0], zoom);
    } else if (points.length > 1) {
      map.current.fitBounds(points, { padding: [45, 45], maxZoom: 15 });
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

  return <div ref={el} className="h-full w-full" />;
}
