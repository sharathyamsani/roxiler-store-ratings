import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../auth';

export default function Signup() {
  const { signup } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = React.useState({ name: '', email: '', address: '', password: '' });
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signup(form);
      nav('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: 520 }}>
      <h2>Create account</h2>
      <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 8 }}>
        Name 20-60 chars • Password 8-16 with 1 uppercase + 1 special • Address max 400
      </div>
      <form onSubmit={onSubmit} style={{ display: 'grid', gap: 10 }}>
        <label>
          Name
          <input value={form.name} onChange={(e) => update('name', e.target.value)} required />
        </label>
        <label>
          Email
          <input value={form.email} onChange={(e) => update('email', e.target.value)} type='email' required />
        </label>
        <label>
          Address
          <textarea value={form.address} onChange={(e) => update('address', e.target.value)} required rows={3} />
        </label>
        <label>
          Password
          <input value={form.password} onChange={(e) => update('password', e.target.value)} type='password' required />
        </label>
        {error && <div style={{ color: 'crimson' }}>{error}</div>}
        <button disabled={busy}>{busy ? 'Creating...' : 'Signup'}</button>
      </form>
      <p style={{ marginTop: 12 }}>
        Already have an account? <Link to='/login'>Login</Link>
      </p>
    </div>
  );
}
