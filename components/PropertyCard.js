import Link from 'next/link';
import { BedDouble, Bath, Maximize2, MapPin, ImageIcon, ArrowUpRight } from 'lucide-react';
import { formatPrice } from '@/lib/format';

export default function PropertyCard({ property, selected = false, onHover }) {
  const image = property.property_images?.[0]?.image_url;
  const location = [property.address, property.city].filter(Boolean).join(', ');
  const photoCount = property.property_images?.length || 0;

  return (
    <Link
      id={`property-card-${property.id}`}
      href={`/properties/${property.id}`}
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group flex flex-col sm:flex-row overflow-hidden rounded-2xl border bg-white transition-all duration-200 ${
        selected
          ? 'border-brand-500 ring-2 ring-brand-500/30 shadow-lg'
          : 'border-slate-200/90 shadow-sm hover:-translate-y-0.5 hover:border-brand-500/60 hover:shadow-md'
      }`}
    >
      {/* Photo */}
      <div className="relative aspect-[16/10] w-full shrink-0 bg-slate-100 sm:aspect-auto sm:w-44 md:w-48 overflow-hidden">
        {image ? (
          <img
            src={image}
            alt={property.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400">
            <ImageIcon className="h-7 w-7" />
            <span className="text-xs font-medium">No photo</span>
          </div>
        )}

        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-2.5">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide uppercase shadow-sm ${
              property.listing_type === 'sale'
                ? 'bg-brand-900/95 text-white'
                : 'bg-brand-500/95 text-white'
            }`}
          >
            {property.listing_type === 'sale' ? 'For Sale' : 'For Rent'}
          </span>

          {photoCount > 1 && (
            <span className="rounded-full bg-slate-900/70 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
              {photoCount} photos
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <strong className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900">
              {formatPrice(property.price, property.listing_type)}
            </strong>
            {property.property_type && (
              <span className="shrink-0 rounded-lg bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 border border-teal-100">
                {property.property_type}
              </span>
            )}
          </div>

          <h3 className="mt-1.5 flex items-center gap-1 font-display text-base font-semibold text-slate-900 group-hover:text-brand-600">
            <span className="truncate">{property.title}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 text-brand-500" />
          </h3>

          {location && (
            <p className="mt-1 flex items-center gap-1.5 truncate text-xs sm:text-sm text-slate-500">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-500" />
              <span className="truncate">{location}</span>
            </p>
          )}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3 text-xs font-medium text-slate-600">
          {property.bedrooms != null && (
            <span className="inline-flex items-center gap-1.5">
              <BedDouble className="h-4 w-4 text-slate-400" />
              <span>{property.bedrooms} Bed</span>
            </span>
          )}
          {property.bathrooms != null && (
            <span className="inline-flex items-center gap-1.5">
              <Bath className="h-4 w-4 text-slate-400" />
              <span>{property.bathrooms} Bath</span>
            </span>
          )}
          {property.area_sqft != null && (
            <span className="inline-flex items-center gap-1.5">
              <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
              <span>{Number(property.area_sqft).toLocaleString()} sq ft</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
