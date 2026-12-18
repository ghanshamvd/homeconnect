'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Upload, X, Loader2, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PROPERTY_TYPES } from '@/lib/constants';
import { useToast } from '@/components/ToastProvider';

const MapPicker = dynamic(() => import('@/components/MapPicker'), {
  ssr: false,
  loading: () => (
    <div className="flex h-80 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-sm text-slate-500">
      Loading interactive map…
    </div>
  ),
});

const MAX_IMAGES = 8;
const MAX_MB = 5;

export default function PropertyForm({ user, initialProperty = null }) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = Boolean(initialProperty);

  const [form, setForm] = useState({
    title: initialProperty?.title || '',
    listing_type: initialProperty?.listing_type || 'sale',
    property_type: PROPERTY_TYPES.includes(initialProperty?.property_type)
      ? initialProperty.property_type
      : 'House',
    price: initialProperty?.price ?? '',
    bedrooms: initialProperty?.bedrooms ?? '',
    bathrooms: initialProperty?.bathrooms ?? '',
    area_sqft: initialProperty?.area_sqft ?? '',
    city: initialProperty?.city || '',
    address: initialProperty?.address || '',
    description: initialProperty?.description || '',
  });

  const [pin, setPin] = useState(
    initialProperty?.latitude != null && initialProperty?.longitude != null
      ? { lat: initialProperty.latitude, lng: initialProperty.longitude }
      : null
  );

  const [existingImages, setExistingImages] = useState(initialProperty?.property_images || []);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const urls = files.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u.url));
  }, [files]);

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const numOrNull = (v) => (v === '' || v == null ? null : Number(v));

  function handleFilePick(e) {
    const chosen = Array.from(e.target.files || []);
    if (!chosen.length) return;
    const totalCount = existingImages.length + files.length + chosen.length;
    if (totalCount > MAX_IMAGES) {
      const msg = `You can attach at most ${MAX_IMAGES} photos per property.`;
      setError(msg);
      toast(msg, 'error');
      return;
    }
    if (chosen.some((f) => f.size > MAX_MB * 1024 * 1024)) {
      const msg = `Each photo must be under ${MAX_MB} MB.`;
      setError(msg);
      toast(msg, 'error');
      return;
    }
    setError('');
    setFiles((prev) => [...prev, ...chosen]);
    e.target.value = '';
  }

  function removeNewFile(index) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function removeExistingImage(img) {
    if (!img.id) return;
    const { error: delError } = await supabase
      .from('property_images')
      .delete()
      .eq('id', img.id);
    if (delError) {
      toast(delError.message, 'error');
      return;
    }
    setExistingImages((prev) => prev.filter((item) => item.id !== img.id));
    toast('Photo removed.', 'info');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.title.trim() || !form.city.trim() || form.price === '' || Number(form.price) < 0) {
      const msg = 'Please fill in a valid title, price, and city.';
      setError(msg);
      toast(msg, 'error');
      return;
    }
    if (!pin) {
      const msg = 'Please search an address or click the map to place the property pin.';
      setError(msg);
      toast(msg, 'error');
      return;
    }

    setBusy(true);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      listing_type: form.listing_type,
      property_type: form.property_type,
      price: Number(form.price),
      bedrooms: numOrNull(form.bedrooms),
      bathrooms: numOrNull(form.bathrooms),
      area_sqft: numOrNull(form.area_sqft),
      city: form.city.trim(),
      address: form.address.trim(),
      latitude: pin.lat,
      longitude: pin.lng,
    };

    let propertyId = initialProperty?.id;

    if (isEdit) {
      const { error: updateError } = await supabase
        .from('properties')
        .update({ ...payload, status: 'pending' })
        .eq('id', propertyId)
        .eq('owner_id', user.id);

      if (updateError) {
        setBusy(false);
        setError(updateError.message);
        toast(updateError.message, 'error');
        return;
      }
    } else {
      const { data: created, error: insertError } = await supabase
        .from('properties')
        .insert({
          ...payload,
          owner_id: user.id,
          status: 'pending',
        })
        .select('id')
        .single();

      if (insertError) {
        setBusy(false);
        setError(insertError.message);
        toast(insertError.message, 'error');
        return;
      }
      propertyId = created.id;
    }

    if (files.length > 0) {
      const rows = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
        const path = `${user.id}/${propertyId}-${Date.now()}-${i}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('property-images')
          .upload(path, file);

        if (uploadError) {
          setBusy(false);
          const msg = `Listing saved, but photo ${i + 1} failed to upload: ${uploadError.message}`;
          setError(msg);
          toast(msg, 'error');
          return;
        }
        const { data: urlData } = supabase.storage.from('property-images').getPublicUrl(path);
        rows.push({ property_id: propertyId, image_url: urlData.publicUrl });
      }
      const { error: imgInsertError } = await supabase.from('property_images').insert(rows);
      if (imgInsertError) {
        setBusy(false);
        setError(imgInsertError.message);
        toast(imgInsertError.message, 'error');
        return;
      }
    }

    toast(
      isEdit
        ? 'Listing updated and sent for admin review.'
        : 'Property submitted! Waiting for admin approval.',
      'success'
    );
    router.push('/my-listings');
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-5">
        <h2 className="font-display text-lg font-semibold text-slate-900">Property Details</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2 block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">Title *</span>
            <input
              required
              value={form.title}
              onChange={setField('title')}
              placeholder="e.g. Sunlit 3 BHK Apartment near Central Park"
              className={inputClass}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">Listing Type *</span>
            <select value={form.listing_type} onChange={setField('listing_type')} className={inputClass}>
              <option value="sale">For Sale</option>
              <option value="rent">For Rent</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">Property Type *</span>
            <select value={form.property_type} onChange={setField('property_type')} className={inputClass}>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">
              {form.listing_type === 'rent' ? 'Monthly Rent *' : 'Asking Price *'}
            </span>
            <input
              type="number"
              required
              min="0"
              value={form.price}
              onChange={setField('price')}
              placeholder={form.listing_type === 'rent' ? '25000' : '7500000'}
              className={inputClass}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">Area (sq. ft.)</span>
            <input
              type="number"
              min="0"
              value={form.area_sqft}
              onChange={setField('area_sqft')}
              placeholder="1450"
              className={inputClass}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">Bedrooms</span>
            <input
              type="number"
              min="0"
              value={form.bedrooms}
              onChange={setField('bedrooms')}
              placeholder="3"
              className={inputClass}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">Bathrooms</span>
            <input
              type="number"
              min="0"
              value={form.bathrooms}
              onChange={setField('bathrooms')}
              placeholder="2"
              className={inputClass}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">City *</span>
            <input
              required
              value={form.city}
              onChange={setField('city')}
              placeholder="e.g. Pune"
              className={inputClass}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">Street Address / Locality</span>
            <input
              value={form.address}
              onChange={setField('address')}
              placeholder="e.g. Kalyani Nagar, Lane 5"
              className={inputClass}
            />
          </label>

          <label className="sm:col-span-2 block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">Description</span>
            <textarea
              rows={4}
              value={form.description}
              onChange={setField('description')}
              placeholder="Describe key highlights, furnishing, parking, nearby transit, and amenities..."
              className={inputClass}
            />
          </label>
        </div>
      </div>

      {/* Photos */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">Property Photos</h2>
          <p className="text-sm text-slate-500">
            Upload up to {MAX_IMAGES} images ({MAX_MB} MB max each) directly to Supabase Storage.
          </p>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-brand-500 hover:bg-brand-50/40 transition-colors">
          <Upload className="h-7 w-7 text-brand-500" />
          <span className="mt-2 text-sm font-semibold text-slate-800">Click to select property photos</span>
          <span className="mt-0.5 text-xs text-slate-500">PNG, JPG, WebP supported</span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleFilePick}
            className="hidden"
          />
        </label>

        {(existingImages.length > 0 || previews.length > 0) && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {existingImages.map((img) => (
              <div key={img.id || img.image_url} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <img src={img.image_url} alt="" className="h-full w-full object-cover" />
                {img.id && (
                  <button
                    type="button"
                    onClick={() => removeExistingImage(img)}
                    aria-label="Delete photo"
                    className="absolute right-1.5 top-1.5 rounded-lg bg-rose-600 p-1.5 text-white shadow hover:bg-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
            {previews.map((p, i) => (
              <div key={p.url} className="relative aspect-[4/3] overflow-hidden rounded-xl border border-brand-200 bg-slate-100">
                <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeNewFile(i)}
                  aria-label="Remove selected photo"
                  className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/80 p-1 text-white hover:bg-slate-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Map Picker */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">Pin Location on Map *</h2>
          <p className="text-sm text-slate-500">
            Search using Nominatim or click/drag the pin directly on OpenStreetMap.
          </p>
        </div>
        <MapPicker value={pin} onChange={setPin} />
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-600 disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {busy
            ? isEdit
              ? 'Saving changes…'
              : 'Submitting listing…'
            : isEdit
            ? 'Save & Submit for Review'
            : 'Submit Property for Review'}
        </button>
      </div>
    </form>
  );
}
