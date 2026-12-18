'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  BedDouble,
  Bath,
  Maximize2,
  Building,
  MapPin,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Send,
  CheckCircle2,
  ImageIcon,
  Loader2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import { formatPrice } from '@/lib/format';
import { buildWhatsAppUrl, STATUS_META } from '@/lib/constants';
import { useToast } from '@/components/ToastProvider';

const MapView = dynamic(() => import('@/components/MapView'), {
  ssr: false,
  loading: () => (
    <div className="flex h-80 items-center justify-center rounded-2xl bg-slate-100 text-sm text-slate-500">
      Loading map…
    </div>
  ),
});

export default function PropertyDetailPage() {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [property, setProperty] = useState(null);
  const [ownerContact, setOwnerContact] = useState(null);
  const [state, setState] = useState('loading');
  const [activeImage, setActiveImage] = useState(0);

  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error: fetchErr } = await supabase
        .from('properties')
        .select('*, property_images(id, image_url)')
        .eq('id', id)
        .maybeSingle();

      if (!active) return;
      if (fetchErr || !data) {
        setState('missing');
        return;
      }
      setProperty(data);
      setState('ready');

      const { data: contactRows } = await supabase.rpc('get_property_contact', {
        prop_id: Number(id),
      });
      if (active && Array.isArray(contactRows) && contactRows.length > 0) {
        setOwnerContact(contactRows[0]);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (profile?.full_name && !buyerName) setBuyerName(profile.full_name);
    if (profile?.phone && !buyerPhone) setBuyerPhone(profile.phone);
    if (user?.email && !buyerEmail) setBuyerEmail(user.email);
  }, [profile, user, buyerName, buyerPhone, buyerEmail]);

  async function sendInquiry(e) {
    e.preventDefault();
    setError('');
    if (!buyerName.trim() || !buyerEmail.trim() || !buyerPhone.trim() || !message.trim()) {
      setError('Please fill in your name, email, phone number, and message.');
      return;
    }

    setSubmitting(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const headers = { 'Content-Type': 'application/json' };
      if (sessionData.session?.access_token) {
        headers.Authorization = `Bearer ${sessionData.session.access_token}`;
      }

      const createRes = await fetch('/api/inquiries', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          propertyId: property.id,
          buyerName: buyerName.trim(),
          buyerPhone: buyerPhone.trim(),
          buyerEmail: buyerEmail.trim(),
          message: message.trim(),
        }),
      });
      const createJson = await createRes.json().catch(() => ({}));

      if (!createRes.ok || !createJson.id) {
        const msg = createJson.error || 'Could not save inquiry.';
        setSubmitting(false);
        setError(msg);
        toast(msg, 'error');
        return;
      }

      const notifyRes = await fetch('/api/notify-inquiry', {
        method: 'POST',
        headers,
        body: JSON.stringify({ inquiryId: createJson.id }),
      });
      if (!notifyRes.ok) {
        toast('Inquiry saved! Email alert could not be sent right now.', 'info');
      } else {
        toast('Inquiry sent! Owner and admin have been notified.', 'success');
      }

      setSubmitting(false);
      setSent(true);
      setMessage('');
    } catch {
      setSubmitting(false);
      setError('Network error while sending inquiry.');
      toast('Network error while sending inquiry.', 'error');
    }
  }

  if (state === 'loading') {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (state === 'missing') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Property not found</h1>
        <p className="mt-2 text-slate-600">
          This listing may have been removed, sold/rented, or is still awaiting admin approval.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse
        </Link>
      </div>
    );
  }

  const images = property.property_images || [];
  const isOwner = user && user.id === property.owner_id;
  const pageUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `${process.env.NEXT_PUBLIC_SITE_URL || ''}/properties/${property.id}`;
  const whatsappUrl = buildWhatsAppUrl(ownerContact?.owner_phone, property.title, pageUrl);
  const statusMeta = STATUS_META[property.status];

  const prevImage = () => setActiveImage((i) => (i === 0 ? images.length - 1 : i - 1));
  const nextImage = () => setActiveImage((i) => (i === images.length - 1 ? 0 : i + 1));

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

  const showMobileBar = !isOwner && property.status === 'approved';

  return (
    <div className={`mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:py-8 ${showMobileBar ? 'pb-24 lg:pb-8' : ''}`}>
      <Link
        href="/"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all properties
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Carousel, specs, description, embedded map */}
        <div className="space-y-6 lg:col-span-8">
          {/* Gallery Carousel */}
          <div className="space-y-3">
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              {images.length > 0 ? (
                <>
                  <img
                    src={images[activeImage]?.image_url}
                    alt={`${property.title} photo ${activeImage + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={prevImage}
                        aria-label="Previous photo"
                        className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/70 p-2 text-white backdrop-blur hover:bg-slate-900"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={nextImage}
                        aria-label="Next photo"
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/70 p-2 text-white backdrop-blur hover:bg-slate-900"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                      <span className="absolute bottom-3 right-3 rounded-full bg-slate-900/75 px-3 py-1 text-xs font-semibold text-white">
                        {activeImage + 1} / {images.length}
                      </span>
                    </>
                  )}
                </>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400">
                  <ImageIcon className="h-10 w-10" />
                  <span className="text-sm">No photos uploaded for this property</span>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button
                    key={img.id || img.image_url}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    aria-label={`View photo ${i + 1}`}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      i === activeImage
                        ? 'border-brand-500 ring-2 ring-brand-500/30'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img.image_url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Header */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                      property.listing_type === 'sale'
                        ? 'bg-brand-900 text-white'
                        : 'bg-brand-500 text-white'
                    }`}
                  >
                    {property.listing_type === 'sale' ? 'For Sale' : 'For Rent'}
                  </span>
                  {property.status !== 'approved' && statusMeta && (
                    <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}>
                      {statusMeta.label}
                    </span>
                  )}
                </div>
                <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                  {property.title}
                </h1>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
                  <MapPin className="h-4 w-4 shrink-0 text-brand-500" />
                  {[property.address, property.city].filter(Boolean).join(', ')}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <div className="font-display text-2xl font-bold text-brand-600 sm:text-3xl">
                  {formatPrice(property.price, property.listing_type)}
                </div>
                {ownerContact?.owner_name && (
                  <p className="mt-1 text-xs text-slate-500">Listed by {ownerContact.owner_name}</p>
                )}
              </div>
            </div>

            {property.status === 'pending' && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                This listing is pending admin approval and is only visible to you and administrators.
              </div>
            )}

            {/* Key Specs */}
            <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-slate-100 py-5 sm:grid-cols-4">
              {property.property_type && (
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-brand-600">
                    <Building className="h-4 w-4" />
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Type</dt>
                    <dd className="text-sm font-semibold text-slate-900">{property.property_type}</dd>
                  </div>
                </div>
              )}
              {property.bedrooms != null && (
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-brand-600">
                    <BedDouble className="h-4 w-4" />
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Bedrooms</dt>
                    <dd className="text-sm font-semibold text-slate-900">{property.bedrooms}</dd>
                  </div>
                </div>
              )}
              {property.bathrooms != null && (
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-brand-600">
                    <Bath className="h-4 w-4" />
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Bathrooms</dt>
                    <dd className="text-sm font-semibold text-slate-900">{property.bathrooms}</dd>
                  </div>
                </div>
              )}
              {property.area_sqft != null && (
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-brand-600">
                    <Maximize2 className="h-4 w-4" />
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Area</dt>
                    <dd className="text-sm font-semibold text-slate-900">
                      {Number(property.area_sqft).toLocaleString()} sq. ft.
                    </dd>
                  </div>
                </div>
              )}
            </dl>

            {property.description && (
              <div className="mt-5">
                <h2 className="font-display text-lg font-semibold text-slate-900">About this property</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {property.description}
                </p>
              </div>
            )}
          </div>

          {/* Embedded Location Map */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">Exact Location</h2>
            <div className="h-64 sm:h-80 overflow-hidden rounded-xl border border-slate-200">
              <MapView properties={[property]} zoom={15} />
            </div>
          </div>
        </div>

        {/* Right: Inquiry Form + WhatsApp Button */}
        <aside id="contact-seller" className="lg:col-span-4 scroll-mt-20">
          <div className="sticky top-24 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">Contact Seller</h2>
              <p className="mt-1 text-xs text-slate-500">
                Send an inquiry directly to the property owner and HomeConnect team.
              </p>
            </div>

            {isOwner ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                This is your listing. View buyer inquiries in{' '}
                <Link href="/my-listings" className="font-semibold text-brand-600 hover:underline">
                  My Listings
                </Link>
                .
              </div>
            ) : property.status !== 'approved' ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                Inquiries are enabled once this listing is approved and live.
              </div>
            ) : (
              <>
                {/* Chat on WhatsApp button */}
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#1ebe5a] transition-colors"
                  >
                    <MessageCircle className="h-5 w-5" />
                    Chat on WhatsApp
                  </a>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-center text-xs text-slate-500">
                    WhatsApp unavailable (owner phone not listed). Use the inquiry form below.
                  </div>
                )}

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="mx-3 shrink text-xs font-medium uppercase tracking-wider text-slate-400">
                    or send inquiry
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                {sent ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 space-y-2">
                    <div className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      Inquiry sent!
                    </div>
                    <p className="text-xs text-emerald-800">
                      Your message has been saved and an email notification was sent with your email as the reply-to address.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSent(false)}
                      className="text-xs font-semibold text-emerald-700 underline"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={sendInquiry} className="space-y-3.5">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700">Your Name *</span>
                      <input
                        type="text"
                        required
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        placeholder="Full name"
                        className={inputClass}
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700">Email Address *</span>
                      <input
                        type="email"
                        required
                        value={buyerEmail}
                        onChange={(e) => setBuyerEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={inputClass}
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700">Phone Number *</span>
                      <input
                        type="tel"
                        required
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className={inputClass}
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700">Message *</span>
                      <textarea
                        rows={4}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Hi, I'm interested in this property. Is it still available for a visit?"
                        className={inputClass}
                      />
                    </label>

                    {error && (
                      <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-600 disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Sending…
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          Send Inquiry
                        </>
                      )}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Sticky mobile bottom CTA bar */}
      {showMobileBar && (
        <div className="fixed inset-x-0 bottom-0 z-[900] flex items-center justify-between gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-md lg:hidden">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">
              {property.listing_type === 'sale' ? 'Asking Price' : 'Monthly Rent'}
            </p>
            <p className="truncate font-display text-base font-bold text-slate-900">
              {formatPrice(property.price, property.listing_type)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3.5 py-2.5 text-xs font-bold text-white shadow-sm"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            )}
            <a
              href="#contact-seller"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm"
            >
              <Send className="h-3.5 w-3.5" />
              Inquire
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
