'use client';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Search, LocateFixed, MapPin } from 'lucide-react';

// Interactive Leaflet map picker with free Nominatim address search and click/drag pin placement.
export default function MapPicker({ value, onChange }) {
  const el = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const onChangeRef = useRef(onChange);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  function place(lat, lng, zoom) {
    if (!map.current) return;
    const icon = L.divIcon({
      className: '',
      html: '<div class="drop"></div>',
      iconSize: [24, 24],
      iconAnchor: [12, 24],
    });
    if (marker.current) {
      marker.current.setLatLng([lat, lng]);
    } else {
      marker.current = L.marker([lat, lng], { icon, draggable: true }).addTo(map.current);
      marker.current.on('dragend', (ev) => {
        const pos = ev.target.getLatLng();
        onChangeRef.current({ lat: pos.lat, lng: pos.lng });
        setMessage(`Pin moved to ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`);
      });
    }
    if (zoom) map.current.setView([lat, lng], zoom);
    onChangeRef.current({ lat, lng });
  }

  useEffect(() => {
    if (map.current) return;
    const initialCenter = value ? [value.lat, value.lng] : [20.59, 78.96];
    const initialZoom = value ? 15 : 5;
    map.current = L.map(el.current).setView(initialCenter, initialZoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map.current);

    map.current.on('click', (e) => {
      place(e.latlng.lat, e.latlng.lng);
      setMessage(`Pin placed at ${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`);
    });

    if (value) place(value.lat, value.lng, 15);
    setTimeout(() => map.current && map.current.invalidateSize(), 150);

    return () => {
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function search() {
    if (!query.trim()) return;
    setSearching(true);
    setMessage('Searching address…');
    setResults([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`
      );
      const data = await res.json();
      if (!data.length) {
        setMessage('No match found. Try a broader city/landmark or click the map directly.');
      } else if (data.length === 1) {
        place(parseFloat(data[0].lat), parseFloat(data[0].lon), 16);
        setMessage('Pin placed! Drag the marker or click the map to fine-tune.');
      } else {
        setResults(data);
        place(parseFloat(data[0].lat), parseFloat(data[0].lon), 15);
        setMessage('Select a match below or click/drag the pin on the map.');
      }
    } catch {
      setMessage('Address search failed. Click directly on the map to drop the pin.');
    } finally {
      setSearching(false);
    }
  }

  function pickResult(item) {
    place(parseFloat(item.lat), parseFloat(item.lon), 16);
    setResults([]);
    setMessage(`Pin placed near ${item.display_name.split(',').slice(0, 2).join(',')}`);
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setMessage('Your browser does not support geolocation.');
      return;
    }
    setMessage('Detecting your location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        place(pos.coords.latitude, pos.coords.longitude, 16);
        setMessage('Pin placed at your current location. Drag to fine-tune.');
      },
      () => setMessage('Could not read your location. Click the map instead.')
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            placeholder="Search address, neighborhood, or landmark (Nominatim)"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                search();
              }
            }}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            onClick={search}
            disabled={searching}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {searching ? 'Searching…' : 'Search'}
          </button>
          <button
            type="button"
            onClick={useMyLocation}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LocateFixed className="h-4 w-4 text-brand-500" />
            My Location
          </button>
        </div>
      </div>

      {results.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
          {results.map((r) => (
            <li key={r.place_id}>
              <button
                type="button"
                onClick={() => pickResult(r)}
                className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs text-slate-700 hover:bg-brand-50"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
                <span>{r.display_name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="h-64 sm:h-80 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-inner">
        <div ref={el} className="h-full w-full" />
      </div>

      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <MapPin className="h-3.5 w-3.5 text-brand-500 shrink-0" />
        <span>
          {message ||
            (value
              ? `Pin set at ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)} (click or drag to adjust)`
              : 'Click anywhere on the map or search an address to drop the property pin.')}
        </span>
      </p>
    </div>
  );
}
