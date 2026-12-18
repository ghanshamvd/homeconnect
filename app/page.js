'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { supabase } from '@/lib/supabase';
import PropertyCard from '@/components/PropertyCard';

// Leaflet needs the browser, so the map is loaded client-side only
const MapView = dynamic(() => import('@/components/MapView'), {
  ssr: false,
  loading: () => <div className="map-loading">Loading map…</div>,
});

export default function BrowsePage() {
  const [type, setType] = useState('');
  const [city, setCity] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [beds, setBeds] = useState('');
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      let q = supabase
        .from('properties')
        .select('*, property_images(image_url)')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });
      if (type) q = q.eq('listing_type', type);
      if (city.trim()) q = q.ilike('city', `%${city.trim()}%`);
      if (maxPrice) q = q.lte('price', Number(maxPrice));
      if (beds) q = q.gte('bedrooms', Number(beds));
      const { data, error } = await q;
      if (cancelled) return;
      if (error) setError(error.message);
      else {
        setError('');
        setProperties(data);
      }
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [type, city, maxPrice, beds]);

  return (
    <div className={`search ${showMap ? 'show-map' : ''}`}>
      <section className="results">
        <div className="filters">
          <div className="seg" role="group" aria-label="Listing type">
            {[['', 'All'], ['sale', 'Buy'], ['rent', 'Rent']].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={type === value ? 'on' : ''}
                onClick={() => setType(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <input type="text" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
          <input type="number" min="0" placeholder="Max price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
          <select value={beds} onChange={(e) => setBeds(e.target.value)} aria-label="Minimum bedrooms">
            <option value="">Any bedrooms</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n}+ bedrooms</option>
            ))}
          </select>
        </div>

        {error && <p className="notice notice-error">{error}</p>}
        {loading && <p className="muted pad">Loading properties…</p>}
        {!loading && !error && properties.length === 0 && (
          <p className="muted pad">No properties match these filters yet. Try a different city or raise the price limit.</p>
        )}
        <div className="plist">
          {properties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </section>

      <section className="mapwrap">
        <MapView properties={properties} />
      </section>

      <button className="btn btn-primary map-toggle" onClick={() => setShowMap(!showMap)}>
        {showMap ? 'Show list' : 'Show map'}
      </button>
    </div>
  );
}
