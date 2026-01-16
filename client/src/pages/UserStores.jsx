import React from 'react';
import { api } from '../api';
import { useAuth } from '../auth';

function RatingSelect({ value, onChange, disabled }) {
  return (
    <select value={value ?? ''} onChange={(e) => onChange(Number(e.target.value))} disabled={disabled}>
      <option value=''>--</option>
      {[1,2,3,4,5].map((n) => (
        <option key={n} value={n}>{n}</option>
      ))}
    </select>
  );
}

export default function UserStores() {
  const { token, user } = useAuth();
  const [q, setQ] = React.useState('');
  const [stores, setStores] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await api(`/stores?q=${encodeURIComponent(q)}`, { token });
      setStores(data.stores);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => { load(); }, []);

  async function submitRating(storeId, rating) {
    const data = await api(`/stores/${storeId}/rating`, { method: 'PUT', token, body: { rating } });
    setStores((prev) => prev.map((s) => (s.id === storeId ? { ...s, ...data.store } : s)));
  }

  return (
    <div>
      <h2>Stores</h2>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
        <input placeholder='Search by name or address' value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1 }} />
        <button onClick={load}>Search</button>
      </div>
      {error && <div style={{ color: 'crimson' }}>{error}</div>}
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {stores.map((s) => (
            <div key={s.id} style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{s.name}</div>
                  <div style={{ fontSize: 13, opacity: 0.8 }}>{s.address}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div><b>Overall:</b> {Number(s.overallRating).toFixed(2)}</div>
                  <div style={{ marginTop: 6 }}>
                    <b>My rating:</b>{' '}
                    <RatingSelect
                      value={s.myRating}
                      disabled={user?.role !== 'USER'}
                      onChange={(r) => submitRating(s.id, r)}
                    />
                  </div>
                  {user?.role !== 'USER' && <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>Login as USER to rate</div>}
                </div>
              </div>
            </div>
          ))}
          {stores.length === 0 && <div style={{ opacity: 0.7 }}>No stores found.</div>}
        </div>
      )}
    </div>
  );
}
