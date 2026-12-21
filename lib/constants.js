export const PROPERTY_TYPES = [
  'House',
  'Apartment/Flat',
  'Villa',
  'Plot',
  'Commercial',
];

// Maps filter selections to legacy values in case older rows exist in the DB
export const PROPERTY_TYPE_FILTER_ALIASES = {
  'Apartment/Flat': ['Apartment/Flat', 'Flat', 'Apartment'],
  Commercial: ['Commercial', 'Shop', 'Office'],
};

export const STATUS_META = {
  pending: {
    label: 'Pending',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  approved: {
    label: 'Approved',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  sold: {
    label: 'Sold',
    badgeClass: 'bg-slate-200 text-slate-800 border-slate-300',
  },
  rented: {
    label: 'Rented',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
};

export function buildWhatsAppUrl(phone, propertyTitle, propertyUrl) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  // Prepend default country code (91) if user entered a standard 10-digit local number
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const text = `Hi, I'm interested in your property "${propertyTitle}" listed on HomeConnect: ${propertyUrl}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

// Restrict map panning/zooming to India
export const INDIA_CENTER = [21.1458, 79.0882];
export const INDIA_BOUNDS = [
  [6.4, 67.8],   // South-West
  [37.6, 97.6],  // North-East
];

export const MAP_TILE_LAYERS = {
  satellite: {
    imagery:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    labels:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
  },
  street: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
};
