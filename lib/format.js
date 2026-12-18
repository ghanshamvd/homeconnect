// Change these two lines to switch the currency shown across the site.
export const CURRENCY = 'INR';
export const LOCALE = 'en-IN';

export function formatPrice(amount, listingType) {
  const text = new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(amount);
  return listingType === 'rent' ? `${text}/month` : text;
}

export function formatShort(amount) {
  return new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 }).format(amount);
}
