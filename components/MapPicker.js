'use client';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';

// Lets an owner click the map (or search an address) to drop the property pin.
export default function MapPicker({ value, onChange }) {
  const el = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const onChangeRef = useRef(onChange);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  function place(lat, lng, zoom) {
    const icon = L.divIcon({ className: '', html: '<div class="drop"></div>', iconSize: [22, 22], iconAnchor: [11, 22] });
    if (marker.current) marker.current.setLatLng([lat, lng]);
    else marker.current = L.marker([lat, lng], { icon }).addTo(map.current);
    if (zoom) map.current.setView([lat, lng], zoom);
    onChangeRef.current({ lat, lng });
  }

  useEffect(() => {
    if (map.current) return;
    map.current = L.map(el.current).setView([20.59, 78.96], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map.current);
    map.current.on('click', (e) => place(e.latlng.lat, e.latlng.lng));
    if (value) place(value.lat, value.lng, 15);
    setTimeout(() => map.current && map.current.invalidateSize(), 100);
    return () => {
      map.current.remove();
      map.current = null;
      marker.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function search() {
    if (!query.trim()) return;
    setMessage('Searching…');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
      );
      const results = await res.json();
      if (!results.length) {
        setMessage('No match found. Try a nearby landmark or click the map directly.');
        return;
      }
      place(parseFloat(results[0].lat), parseFloat(results[0].lon), 16);
      setMessage('Pin placed. Click the map to fine-tune it.');
    } catch {
      setMessage('Search failed. Click the map to place the pin instead.');
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) return setMessage('Your browser does not support location.');
    navigator.geolocation.getCurrentPosition(
      (pos) => place(pos.coords.latitude, pos.coords.longitude, 16),
      () => setMessage('Could not read your location. Click the map instead.')
    );
  }

  return (
    <div className="picker">
      <div className="picker-bar">
        <input
          type="text"
          value={query}
          placeholder="Search an address or landmark"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              search();
            }
          }}
        />
        <button type="button" className="btn btn-ghost" onClick={search}>Find</button>
        <button type="button" className="btn btn-ghost" onClick={useMyLocation}>Use my location</button>
      </div>
      <div className="picker-map" ref={el} />
      <p className="muted small">
        {message || (value ? `Pin set at ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}` : 'Click the map to place the pin on your property.')}
      </p>
    </div>
  );
}
