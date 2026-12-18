'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import { formatPrice } from '@/lib/format';

const MapView = dynamic(() => import('@/components/MapView'), {
  ssr: false,
  loading: () => <div className="map-loading">Loading map…</div>,
});

export default function PropertyPage() {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const [property, setProperty] = useState(null);
  const [state, setState] = useState('loading');
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState('');
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('properties')
        .select('*, property_images(image_url)')
        .eq('id', id)
        .maybeSingle();
      if (!data) return setState('missing');
      setProperty(data);
      setState('ready');
    }
    load();
  }, [id]);

  useEffect(() => {
    if (profile?.phone) setPhone(profile.phone);
  }, [profile]);

  async function sendInquiry(e) {
    e.preventDefault();
    setError('');
    const { data: inquiry, error } = await supabase
      .from('inquiries')
      .insert({
        property_id: property.id,
        sender_id: user.id,
        sender_name: profile?.full_name || user.email,
        sender_phone: phone,
        message,
      })
      .select('id')
      .single();
    if (error) return setError(error.message);

    // Ask the server to email the owner/admin. The message is already saved,
    // so a failed email never loses it.
    const { data: sessionData } = await supabase.auth.getSession();
    fetch('/api/notify-inquiry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionData.session?.access_token}`,
      },
      body: JSON.stringify({ inquiryId: inquiry.id }),
    }).catch(() => {});
    setSent(true);
    setMessage('');
  }

  if (state === 'loading') return <div className="narrow"><p className="muted">Loading…</p></div>;
  if (state === 'missing') {
    return (
      <div className="narrow">
        <h1>Property not found</h1>
        <p>This listing may have been removed or is still waiting for approval. <Link href="/">Back to browse</Link></p>
      </div>
    );
  }

  const images = property.property_images || [];
  const isOwner = user && user.id === property.owner_id;

  return (
    <div className="page detail">
      <div className="detail-main">
        <div className="gallery">
          <div className="gallery-main">
            {images.length ? <img src={images[active]?.image_url} alt={property.title} /> : <span>No photos added</span>}
          </div>
          {images.length > 1 && (
            <div className="thumbs">
              {images.map((img, i) => (
                <button key={img.image_url} className={i === active ? 'on' : ''} onClick={() => setActive(i)} aria-label={`Photo ${i + 1}`}>
                  <img src={img.image_url} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="detail-head">
          <div>
            <h1>{property.title}</h1>
            <p className="muted">{[property.address, property.city].filter(Boolean).join(', ')}</p>
          </div>
          <div className="detail-price">
            <strong className="price">{formatPrice(property.price, property.listing_type)}</strong>
            <span className={`badge badge-${property.listing_type}`}>
              {property.status === 'sold' ? 'Sold' : property.status === 'rented' ? 'Rented' : property.listing_type === 'sale' ? 'For sale' : 'For rent'}
            </span>
          </div>
        </div>

        {property.status === 'pending' && <p className="notice">This listing is waiting for admin approval and is only visible to you and admins.</p>}

        <dl className="specs">
          {property.property_type && <div><dt>Type</dt><dd>{property.property_type}</dd></div>}
          {property.bedrooms != null && <div><dt>Bedrooms</dt><dd>{property.bedrooms}</dd></div>}
          {property.bathrooms != null && <div><dt>Bathrooms</dt><dd>{property.bathrooms}</dd></div>}
          {property.area_sqft != null && <div><dt>Area</dt><dd>{property.area_sqft} sq ft</dd></div>}
        </dl>

        {property.description && <p className="desc">{property.description}</p>}

        <h2>Location</h2>
        <div className="detail-map"><MapView properties={[property]} /></div>
      </div>

      <aside className="detail-side">
        <h2>Ask about this property</h2>
        {isOwner ? (
          <p className="muted">This is your listing. Messages from interested people appear under <Link href="/my-listings">My listings</Link>.</p>
        ) : !user ? (
          <p><Link href="/login">Log in</Link> or <Link href="/signup">sign up</Link> to message the owner.</p>
        ) : sent ? (
          <p className="notice notice-ok">Message sent. The owner will contact you on the phone number you gave.</p>
        ) : (
          <form onSubmit={sendInquiry} className="form">
            <label>Your phone
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </label>
            <label>Message
              <textarea rows="4" required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Hi, is this still available? When can I visit?" />
            </label>
            {error && <p className="notice notice-error">{error}</p>}
            <button className="btn btn-primary">Send message</button>
          </form>
        )}
      </aside>
    </div>
  );
}
