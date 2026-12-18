import Link from 'next/link';
import { formatPrice } from '@/lib/format';

export default function PropertyCard({ property }) {
  const image = property.property_images?.[0]?.image_url;
  return (
    <Link href={`/properties/${property.id}`} className="pcard">
      <div className="pcard-photo">
        {image ? <img src={image} alt={property.title} loading="lazy" /> : <span>No photo</span>}
      </div>
      <div className="pcard-body">
        <div className="pcard-top">
          <strong className="price">{formatPrice(property.price, property.listing_type)}</strong>
          <span className={`badge badge-${property.listing_type}`}>
            {property.listing_type === 'sale' ? 'For sale' : 'For rent'}
          </span>
        </div>
        <h3>{property.title}</h3>
        <p className="muted">{[property.address, property.city].filter(Boolean).join(', ')}</p>
        <p className="facts">
          {property.bedrooms != null && <span>{property.bedrooms} bed</span>}
          {property.bathrooms != null && <span>{property.bathrooms} bath</span>}
          {property.area_sqft != null && <span>{property.area_sqft} sq ft</span>}
        </p>
      </div>
    </Link>
  );
}
