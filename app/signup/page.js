'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { full_name: form.full_name, phone: form.phone } },
    });
    setBusy(false);
    if (error) return setError(error.message);
    if (data.session) router.push('/');
    else setInfo('Account created. Check your email and click the confirmation link, then log in.');
  }

  return (
    <div className="narrow">
      <h1>Create your account</h1>
      <form onSubmit={submit} className="form">
        <label>Full name
          <input required value={form.full_name} onChange={set('full_name')} autoComplete="name" />
        </label>
        <label>Phone
          <input type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" />
        </label>
        <label>Email
          <input type="email" required value={form.email} onChange={set('email')} autoComplete="email" />
        </label>
        <label>Password (at least 6 characters)
          <input type="password" required minLength={6} value={form.password} onChange={set('password')} autoComplete="new-password" />
        </label>
        {error && <p className="notice notice-error">{error}</p>}
        {info && <p className="notice notice-ok">{info}</p>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
      </form>
      <p className="muted">Already registered? <Link href="/login">Log in</Link></p>
    </div>
  );
}
