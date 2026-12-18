'use client';
import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Map,
  List,
  Search,
  SlidersHorizontal,
  RotateCcw,
  Home,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PROPERTY_TYPES, PROPERTY_TYPE_FILTER_ALIASES } from '@/lib/constants';
import PropertyCard from '@/components/PropertyCard';

// Leaflet requires window/document, so load client-side only
const MapView = dynamic(() => import('@/components/MapView'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[300px] items-center justify-center bg-slate-100 text-sm font-medium text-slate-500">
      Loading interactive map…
    </div>
  ),
});

export default function BrowsePage() {
  const [listingType, setListingType] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [beds, setBeds] = useState('');

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [showMapMobile, setShowMapMobile] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const activeExtraFilterCount = [minPrice, maxPrice, beds].filter(Boolean).length;
  const hasFilters = Boolean(
    listingType || locationQuery.trim() || propertyType || minPrice || maxPrice || beds
  );

  function resetFilters() {
    setListingType('');
    setLocationQuery('');
    setPropertyType('');
    setMinPrice('');
    setMaxPrice('');
    setBeds('');
  }

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      let q = supabase
        .from('properties')
        .select('*, property_images(image_url)')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (listingType) q = q.eq('listing_type', listingType);

      if (locationQuery.trim()) {
        const clean = locationQuery.trim().replace(/[,()]/g, ' ');
        q = q.or(`city.ilike.%${clean}%,address.ilike.%${clean}%`);
      }

      if (propertyType) {
        const aliases = PROPERTY_TYPE_FILTER_ALIASES[propertyType];
        if (aliases) q = q.in('property_type', aliases);
        else q = q.eq('property_type', propertyType);
      }

      if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
        q = q.gte('price', Number(minPrice));
      }
      if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
        q = q.lte('price', Number(maxPrice));
      }
      if (beds !== '') {
        q = q.gte('bedrooms', Number(beds));
      }

      const { data, error: fetchError } = await q;
      if (cancelled) return;
      if (fetchError) {
        setError(fetchError.message);
      } else {
        setError('');
        setProperties(data || []);
      }
      setLoading(false);
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [listingType, locationQuery, propertyType, minPrice, maxPrice, beds]);

  function handleSelectFromPin(id) {
    setSelectedId(id);
    if (showMapMobile) setShowMapMobile(false);
    setTimeout(() => {
      const card = document.getElementById(`property-card-${id}`);
      card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  }

  const countLabel = useMemo(() => {
    if (loading) return 'Searching…';
    return `${properties.length} ${properties.length === 1 ? 'property' : 'properties'}`;
  }, [loading, properties.length]);

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

  return (
    <div className="relative flex flex-col lg:grid lg:grid-cols-12 lg:h-[calc(100vh-4rem)] lg:overflow-hidden">
      {/* Left pane: Filters + Scrollable property cards */}
      <section className="flex flex-col bg-slate-50 lg:col-span-6 xl:col-span-5 lg:h-full lg:overflow-y-auto">
        {/* Sticky search & filter bar */}
        <div className="sticky top-16 lg:top-0 z-20 border-b border-slate-200 bg-white/95 px-3.5 py-3 sm:px-4 backdrop-blur-md shadow-sm lg:shadow-none">
          {/* Row 1: Buy/Rent Segmented + Count + Mobile View Switcher */}
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div
              className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1"
              role="group"
              aria-label="Listing type"
            >
              {[
                ['', 'All'],
                ['sale', 'Buy'],
                ['rent', 'Rent'],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setListingType(val)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    listingType === val
                      ? 'bg-brand-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">{countLabel}</span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Row 2: City Search + Mobile Filters Toggle */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="Search city, locality, or address…"
                aria-label="City or location"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowMobileFilters((v) => !v)}
              aria-expanded={showMobileFilters}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold lg:hidden ${
                showMobileFilters || activeExtraFilterCount > 0
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
              {activeExtraFilterCount > 0 && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[10px] text-white">
                  {activeExtraFilterCount}
                </span>
              )}
              {showMobileFilters ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Row 3: Quick Property Type Pills (touch-scrollable on mobile) */}
          <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setPropertyType('')}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                propertyType === ''
                  ? 'border-brand-900 bg-brand-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              All Types
            </button>
            {PROPERTY_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPropertyType(propertyType === t ? '' : t)}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  propertyType === t
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Row 4: Price + Bedrooms (always visible on desktop, collapsible on mobile) */}
          <div
            className={`mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 ${
              showMobileFilters ? 'grid' : 'hidden lg:grid'
            }`}
          >
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min price"
              aria-label="Minimum price"
              className={inputClass}
            />

            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max price"
              aria-label="Maximum price"
              className={inputClass}
            />

            <select
              value={beds}
              onChange={(e) => setBeds(e.target.value)}
              aria-label="Minimum bedrooms"
              className={`col-span-2 sm:col-span-1 ${inputClass}`}
            >
              <option value="">Any Beds</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}+ Beds
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Property list (hidden on mobile when map view is active) */}
        <div
          className={`flex-1 space-y-3.5 p-3.5 sm:p-4 pb-24 lg:pb-6 ${
            showMapMobile ? 'hidden lg:block' : 'block'
          }`}
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

          {loading && (
            <div className="space-y-3.5">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 animate-pulse"
                >
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="h-40 sm:h-28 w-full sm:w-44 rounded-xl bg-slate-200" />
                    <div className="flex-1 space-y-3 py-1">
                      <div className="h-5 w-1/3 rounded bg-slate-200" />
                      <div className="h-4 w-3/4 rounded bg-slate-200" />
                      <div className="h-3 w-1/2 rounded bg-slate-100" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && !error && properties.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-500">
                <Home className="h-6 w-6" />
              </div>
              <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">
                No matching properties found
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Try clearing a filter, broadening your city search, or adjusting your price range.
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
                >
                  Clear all filters
                </button>
              )}
            </div>
          )}

          {!loading &&
            properties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                selected={selectedId === property.id}
                onHover={setSelectedId}
              />
            ))}
        </div>
      </section>

      {/* Right pane: Sticky interactive Leaflet map */}
      <section
        className={`relative border-t lg:border-t-0 lg:border-l border-slate-200 bg-slate-100 lg:col-span-6 xl:col-span-7 lg:block lg:h-full ${
          showMapMobile ? 'block h-[calc(100dvh-13.5rem)] min-h-[420px]' : 'hidden lg:block'
        }`}
      >
        <MapView
          properties={properties}
          selectedId={selectedId}
          onSelectProperty={handleSelectFromPin}
        />
      </section>

      {/* Mobile floating List / Map toggle */}
      <button
        type="button"
        onClick={() => setShowMapMobile((v) => !v)}
        className="fixed bottom-5 left-1/2 z-[900] inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-brand-900 px-5 py-3 text-sm font-semibold text-white shadow-xl ring-1 ring-white/25 hover:bg-slate-800 active:scale-95 transition-transform lg:hidden"
      >
        {showMapMobile ? (
          <>
            <List className="h-4 w-4 text-teal-300" />
            Show List ({properties.length})
          </>
        ) : (
          <>
            <Map className="h-4 w-4 text-teal-300" />
            Map View
          </>
        )}
      </button>
    </div>
  );
}
