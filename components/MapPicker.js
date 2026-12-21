'use client';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Search, LocateFixed, MapPin, Layers } from 'lucide-react';
import { INDIA_BOUNDS, INDIA_CENTER, MAP_TILE_LAYERS } from '@/lib/constants';

// India-only interactive Leaflet map picker defaulting to Satellite view + Nominatim (India) search.
export default function MapPicker({ value, onChange }) {
  const el = useRef(null);
  const map = useRef(null);
  const tileGroup = useRef(null);
  const marker = useRef(null);
  const onChangeRef = useRef(onChange);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState('');
  const [mapStyle, setMapStyle] = useState('satellite');

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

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
    const initialCenter = value ? [value.lat, value.lng] : INDIA_CENTER;
    const initialZoom = value ? 16 : 5;
    map.current = L.map(el.current, {
      center: initialCenter,
      zoom: initialZoom,
      minZoom: 4,
      maxZoom: 19,
      maxBounds: INDIA_BOUNDS,
      maxBoundsViscosity: 1.0,
    });

    tileGroup.current = L.layerGroup().addTo(map.current);
    applyBaseTiles(mapStyle);

    map.current.on('click', (e) => {
      place(e.latlng.lat, e.latlng.lng);
      setMessage(`Pin placed at ${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`);
    });

    if (value) place(value.lat, value.lng, 16);
    setTimeout(() => map.current && map.current.invalidateSize(), 150);

    return () => {
      map.current?.remove();
      map.current = null;
      tileGroup.current = null;
      marker.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    applyBaseTiles(mapStyle);
  }, [mapStyle]);

  async function search() {
    if (!query.trim()) return;
    setSearching(true);
    setMessage('Searching location in India…');
    setResults([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=5&q=${encodeURIComponent(query)}`
      );
      const data = await res.json();
      if (!data.length) {
        setMessage('No match found in India. Try a nearby town/city or click the map directly.');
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
            placeholder="Search village, area, city, or landmark in India"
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

      <div className="relative h-64 sm:h-80 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-inner">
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

      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <MapPin className="h-3.5 w-3.5 text-brand-500 shrink-0" />
        <span>
          {message ||
            (value
              ? `Pin set at ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)} (click or drag to adjust)`
              : 'Click anywhere on the India satellite map or search a location to drop the pin.')}
        </span>
      </p>
    </div>
  );
}
