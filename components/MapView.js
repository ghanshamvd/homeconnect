'use client';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { formatShort, formatPrice } from '@/lib/format';

// Shows properties as price pins on an OpenStreetMap map (free, no API key).
export default function MapView({ properties }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);

  useEffect(() => {
    if (map.current) return;
    map.current = L.map(el.current).setView([20.59, 78.96], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    setTimeout(() => map.current && map.current.invalidateSize(), 100);
    return () => {
      map.current.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current) return;
    layer.current.clearLayers();
    const points = [];

    properties.forEach((p) => {
      if (p.latitude == null || p.longitude == null) return;
      const point = [p.latitude, p.longitude];
      points.push(point);

      const icon = L.divIcon({
        className: '',
        html: `<div class="pin pin-${p.listing_type}">${formatShort(p.price)}</div>`,
        iconSize: [64, 28],
        iconAnchor: [32, 28],
        popupAnchor: [0, -28],
      });

      // Built with DOM nodes (not HTML strings) so listing text can never inject markup
      const box = document.createElement('div');
      const link = document.createElement('a');
      link.href = `/properties/${p.id}`;
      link.className = 'popup-title';
      link.textContent = p.title;
      const meta = document.createElement('div');
      meta.textContent = `${formatPrice(p.price, p.listing_type)}${p.city ? ', ' + p.city : ''}`;
      box.append(link, meta);

      L.marker(point, { icon }).bindPopup(box).addTo(layer.current);
    });

    if (points.length === 1) map.current.setView(points[0], 15);
    else if (points.length > 1) map.current.fitBounds(points, { padding: [40, 40], maxZoom: 15 });
  }, [properties]);

  return <div ref={el} style={{ height: '100%', width: '100%' }} />;
}
