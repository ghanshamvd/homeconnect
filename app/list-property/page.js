'use client';
import { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';

const MapPicker = dynamic(() => import('@/components/MapPicker'), {
  ssr: false,
  loading: () => <div className="map-loading">Loading map…</div>,
});

const MAX_IMAGES = 6;
const MAX_MB = 5;

export default function ListPropertyPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    title: '', listing_type: 'sale', property_type: 'Flat', price: '',
    bedrooms: '', bathrooms: '', area_sqft: '', city: '', address: '', description: '',
  });
  const [pin, setPin] = useState(null);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const num = (v) => (v === '' ? null : Number(v));

  function pickFiles(e) {
    const chosen = Array.from(e.target.files);
    if (chosen.length > MAX_IMAGES) return setError(`Choose at most ${MAX_IMAGES} photos.`);
    if (chosen.some((f) => f.size > MAX_MB * 1024 * 1024)) return setError(`Each photo must be under ${MAX_MB} MB.`);
    setError('');
    setFiles(chosen);
  }

  async function submit(e) {
    e.preventDefault();
    if (!pin) return setError('Place the property pin on the map before submitting.');
    setBusy(true);
    setError('');

    const { data: property, error: insertError } = await supabase
      .from('properties')
      .insert({
        owner_id: user.id,
        title: form.title,
        description: form.description,
        listing_type: form.listing_type,
        property_type: form.property_type,
        price: Number(form.price),
        bedrooms: num(form.bedrooms),
        bathrooms: num(form.bathrooms),
        area_sqft: num(form.area_sqft),
        city: form.city,
        address: form.address,
        latitude: pin.lat,
        longitude: pin.lng,
      })
      .select()
      .single();

    if (insertError) {
      setBusy(false);
      return setError(insertError.message);
    }

    const rows = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = file.name.split('.').pop().toLowerCase();
      const path = `${user.id}/${property.id}-${Date.now()}-${i}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('property-images').upload(path, file);
      if (uploadError) {
        setBusy(false);
        return setError(`Listing saved, but photo ${i + 1} failed to upload: ${uploadError.message}`);
      }
      const { data } = supabase.storage.from('property-images').getPublicUrl(path);
      rows.push({ property_id: property.id, image_url: data.publicUrl });
    }
    if (rows.length) await supabase.from('property_images').insert(rows);

    router.push('/my-listings');
  }

  if (loading) return <div className="narrow"><p className="muted">Loading…</p></div>;
  if (!user) {
    return (
      <div className="narrow">
        <h1>List your property</h1>
        <p>You need an account to list a property. <Link href="/login">Log in</Link> or <Link href="/signup">sign up</Link>.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>List your property</h1>
      <p className="muted">An admin reviews every listing before it appears on the site.</p>
      <form onSubmit={submit} className="form wide">
        <label className="span2">Title
          <input required value={form.title} onChange={set('title')} placeholder="2 BHK flat near the lake" />
        </label>

        <label>I want to
          <select value={form.listing_type} onChange={set('listing_type')}>
            <option value="sale">Sell</option>
            <option value="rent">Rent out</option>
          </select>
        </label>
        <label>Property type
          <select value={form.property_type} onChange={set('property_type')}>
            {['Flat', 'House', 'Villa', 'Plot', 'Shop', 'Office'].map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>

        <label>{form.listing_type === 'rent' ? 'Monthly rent' : 'Price'}
          <input type="number" required min="0" value={form.price} onChange={set('price')} />
        </label>
        <label>Area (sq ft)
          <input type="number" min="0" value={form.area_sqft} onChange={set('area_sqft')} />
        </label>
        <label>Bedrooms
          <input type="number" min="0" value={form.bedrooms} onChange={set('bedrooms')} />
        </label>
        <label>Bathrooms
          <input type="number" min="0" value={form.bathrooms} onChange={set('bathrooms')} />
        </label>

        <label>City
          <input required value={form.city} onChange={set('city')} />
        </label>
        <label>Address
          <input value={form.address} onChange={set('address')} />
        </label>

        <label className="span2">Description
          <textarea rows="5" value={form.description} onChange={set('description')} />
        </label>

        <label className="span2">Photos (up to {MAX_IMAGES}, {MAX_MB} MB each)
          <input type="file" accept="image/*" multiple onChange={pickFiles} />
        </label>

        <div className="span2">
          <strong>Location on the map</strong>
          <MapPicker value={pin} onChange={setPin} />
        </div>

        {error && <p className="notice notice-error span2">{error}</p>}
        <div className="span2">
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit for review'}</button>
        </div>
      </form>
    </div>
  );
}
