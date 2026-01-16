import React from 'react';
import { api } from '../api';
import { useAuth } from '../auth';

export default function OwnerDashboard() {
  const { token } = useAuth();
  const [store, setStore] = React.useState(null);
  const [ratings, setRatings] = React.useState([]);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const s = await api('/owner/store', { token });
      setStore(s.store);
      const r = await api('/owner/store/ratings', { token });
      setRatings(r.ratings);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => { load(); }, []);

  return (
    <div>
      <h2>Store owner dashboard</h2>
      {error && <div style={{ color: 'crimson' }}>{error}</div>}
      {loading ? (
        <div>Loading...</div>
      ) : store ? (
        <>
          <div style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12, marginBottom: 12 }}>
            <div style={{ fontWeight: 700 }}>{store.name}</div>
            <div style={{ fontSize: 13, opacity: 0.8 }}>{store.address}</div>
            <div style={{ marginTop: 6 }}><b>Average rating:</b> {Number(store.avgRating).toFixed(2)}</div>
          </div>

          <h3>Users who rated</h3>
          <table border='1' cellPadding='8' style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Address</th>
                <th>Rating</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {ratings.map((r) => (
                <tr key={r.userId}>
                  <td>{r.name}</td>
                  <td>{r.email}</td>
                  <td>{r.address}</td>
                  <td>{r.rating}</td>
                  <td>{r.updatedAt}</td>
                </tr>
              ))}
              {ratings.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ opacity: 0.7 }}>No ratings yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      ) : (
        <div>No store linked to this owner.</div>
      )}
    </div>
  );
}
