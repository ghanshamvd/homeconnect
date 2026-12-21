'use client';
import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Map,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  RotateCcw,
  Home,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PROPERTY_TYPES, PROPERTY_TYPE_FILTER_ALIASES } from '@/lib/constants';
import PropertyCard from '@/components/PropertyCard';

// Leaflet requires window/document, so load client-side only
const MapView = dynamic(() => import('@/components/MapView'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[420px] items-center justify-center bg-slate-100 text-sm font-medium text-slate-500">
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

  const [allApproved, setAllApproved] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'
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

  // Load approved listings with structural filters, then apply smart case-insensitive multi-field search
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      let q = supabase
        .from('properties')
        .select('*, property_images(image_url)')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (listingType) q = q.eq('listing_type', listingType);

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
        setAllApproved(data || []);
      }
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [listingType, propertyType, minPrice, maxPrice, beds]);

  // Smart case-insensitive & multi-word keyword match across city, address, area, village, title, description & type
  const properties = useMemo(() => {
    const raw = locationQuery.trim().toLowerCase();
    if (!raw) return allApproved;

    const tokens = raw.split(/\s+/).filter(Boolean);
    return allApproved.filter((p) => {
      const searchable = [
        p.title,
        p.city,
        p.address,
        p.description,
        p.property_type,
        p.listing_type,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return tokens.every((token) => searchable.includes(token));
    });
  }, [allApproved, locationQuery]);

  function handleSelectFromPin(id) {
    setSelectedId(id);
    setTimeout(() => {
      const card = document.getElementById(`property-card-${id}`);
      card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Futuristic Hero + Glassmorphic Search Console */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-brand-900 to-teal-950 text-white">
        <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-semibold text-teal-200 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Verified Properties · Zero Commission
              </div>
              <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight sm:text-4xl">
                Discover Your Next Space
              </h1>
              <p className="mt-1 max-w-xl text-xs sm:text-sm text-slate-300">
                Search any city, village, area, or landmark — browse spacious listings or explore live price pins on the map.
              </p>
            </div>

            {/* Futuristic Grid vs Map View Switcher */}
            <div className="flex items-center gap-2 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
                  viewMode === 'grid'
                    ? 'bg-white text-slate-950 shadow-lg'
                    : 'border border-white/20 bg-white/10 text-white hover:bg-white/15'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
                Grid View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
                  viewMode === 'map'
                    ? 'bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 shadow-lg shadow-teal-500/25'
                    : 'border border-teal-400/40 bg-teal-500/20 text-teal-100 hover:bg-teal-500/30'
                }`}
              >
                <Map className="h-4 w-4" />
                View Properties on Map
              </button>
            </div>
          </div>

          {/* Search & Filter Dock */}
          <div className="mt-6 rounded-2xl border border-white/15 bg-white/95 p-3.5 sm:p-4 text-slate-900 shadow-2xl backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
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
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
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
                <span className="text-xs font-semibold text-slate-600">
                  {loading
                    ? 'Loading…'
                    : `${properties.length} ${properties.length === 1 ? 'property' : 'properties'} found`}
                </span>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Smart Search Bar + Mobile Filter Toggle */}
            <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
              <div className="flex gap-2 lg:col-span-6">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder="Search any city, village, area, title, or keyword (e.g. deola, pune, plot)…"
                    aria-label="Search properties"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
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

              {/* Price & Bedrooms */}
              <div
                className={`grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:col-span-6 ${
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

            {/* Property Type Pills */}
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setPropertyType('')}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  propertyType === ''
                    ? 'border-brand-900 bg-brand-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                All Types
              </button>
              {PROPERTY_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPropertyType(propertyType === t ? '' : t)}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    propertyType === t
                      ? 'border-brand-500 bg-brand-500 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 pb-24">
        {error && (
          <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        {/* MAP MODE: Interactive Map + Highlighted Cards */}
        {viewMode === 'map' && (
          <div className="space-y-6">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Map className="h-4 w-4 text-teal-300" />
                  Interactive Map Explorer ({properties.length} pinned)
                </div>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Back to Large Cards
                </button>
              </div>
              <div className="h-[58vh] min-h-[380px] max-h-[600px] w-full">
                <MapView
                  properties={properties}
                  selectedId={selectedId}
                  onSelectProperty={handleSelectFromPin}
                />
              </div>
            </div>

            {!loading && properties.length > 0 && (
              <div>
                <h2 className="mb-3 font-display text-lg font-bold text-slate-900">
                  Matching Properties ({properties.length})
                </h2>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {properties.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                      selected={selectedId === property.id}
                      onHover={setSelectedId}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* GRID MODE (Default): Large, spacious cards */}
        {viewMode === 'grid' && (
          <>
            {loading && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white animate-pulse"
                  >
                    <div className="aspect-[16/10] bg-slate-200" />
                    <div className="p-5 space-y-3">
                      <div className="h-5 w-2/3 rounded bg-slate-200" />
                      <div className="h-4 w-1/2 rounded bg-slate-100" />
                      <div className="h-3 w-full rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && !error && properties.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                  <Home className="h-7 w-7" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
                  No matching properties found
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-slate-500">
                  Try another city, village, or keyword, or reset your price and bedroom filters.
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
                  >
                    Reset all filters
                  </button>
                )}
              </div>
            )}

            {!loading && properties.length > 0 && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {properties.map((property) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    selected={selectedId === property.id}
                    onHover={setSelectedId}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
