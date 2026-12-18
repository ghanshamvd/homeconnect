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
