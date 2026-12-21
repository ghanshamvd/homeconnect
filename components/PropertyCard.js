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
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition-all duration-200 ${
        selected
          ? 'border-brand-500 ring-2 ring-brand-500/35 shadow-xl -translate-y-0.5'
          : 'border-slate-200/90 shadow-sm hover:-translate-y-1 hover:border-teal-400/70 hover:shadow-xl'
      }`}
    >
      {/* Large Hero Photo */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {image ? (
          <img
            src={image}
            alt={property.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400">
            <ImageIcon className="h-8 w-8" />
            <span className="text-xs font-medium">No photo uploaded</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-slate-950/20" />

        {/* Top badges */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider shadow-md backdrop-blur-sm ${
              property.listing_type === 'sale'
                ? 'bg-slate-950/85 text-white ring-1 ring-white/15'
                : 'bg-teal-500/95 text-white ring-1 ring-white/20'
            }`}
          >
            {property.listing_type === 'sale' ? 'For Sale' : 'For Rent'}
          </span>

          {property.property_type && (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm backdrop-blur-sm">
              {property.property_type}
            </span>
          )}
        </div>

        {/* Bottom price overlay */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-3.5 text-white">
          <strong className="font-display text-xl sm:text-2xl font-bold tracking-tight drop-shadow">
            {formatPrice(property.price, property.listing_type)}
          </strong>
          {photoCount > 1 && (
            <span className="rounded-full bg-slate-950/70 px-2.5 py-0.5 text-[11px] font-semibold text-slate-100 backdrop-blur-sm">
              {photoCount} photos
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <h3 className="flex items-start justify-between gap-2 font-display text-lg font-bold text-slate-900 group-hover:text-brand-600">
            <span className="line-clamp-1">{property.title}</span>
            <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-500" />
          </h3>

          {location && (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-500">
              <MapPin className="h-4 w-4 shrink-0 text-brand-500" />
              <span className="truncate">{location}</span>
            </p>
          )}

          {property.description && (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
              {property.description}
            </p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-600">
          {property.bedrooms != null && (
            <span className="inline-flex items-center gap-1.5">
              <BedDouble className="h-4 w-4 text-brand-500" />
              <span>{property.bedrooms} Bed</span>
            </span>
          )}
          {property.bathrooms != null && (
            <span className="inline-flex items-center gap-1.5">
              <Bath className="h-4 w-4 text-brand-500" />
              <span>{property.bathrooms} Bath</span>
            </span>
          )}
          {property.area_sqft != null && (
            <span className="inline-flex items-center gap-1.5">
              <Maximize2 className="h-3.5 w-3.5 text-brand-500" />
              <span>{Number(property.area_sqft).toLocaleString()} sq ft</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
