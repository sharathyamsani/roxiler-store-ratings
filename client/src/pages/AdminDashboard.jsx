import React from 'react';
import { api } from '../api';
import { useAuth } from '../auth';

function Table({ columns, rows }) {
  const [sortKey, setSortKey] = React.useState(columns[0].key);
  const [dir, setDir] = React.useState('asc');

  const sorted = React.useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = a[sortKey] ?? '';
      const bv = b[sortKey] ?? '';
      if (av < bv) return dir === 'asc' ? -1 : 1;
      if (av > bv) return dir === 'asc' ? 1 : -1;
      return 0;
    });
    return copy;
  }, [rows, sortKey, dir]);

  function toggle(key) {
    if (key === sortKey) setDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setDir('asc'); }
  }

  return (
    <table border='1' cellPadding='8' style={{ borderCollapse: 'collapse', width: '100%' }}>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key} onClick={() => toggle(c.key)} style={{ cursor: 'pointer', textAlign: 'left' }}>
              {c.label} {sortKey === c.key ? (dir === 'asc' ? '↑' : '↓') : ''}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sorted.map((r, idx) => (
          <tr key={idx}>
            {columns.map((c) => (
              <td key={c.key}>{r[c.key]}</td>
            ))}
          </tr>
        ))}
        {sorted.length === 0 && (
          <tr>
            <td colSpan={columns.length} style={{ opacity: 0.7 }}>No rows</td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

export default function AdminDashboard() {
  const { token } = useAuth();
  const [stats, setStats] = React.useState(null);
  const [userQ, setUserQ] = React.useState('');
  const [role, setRole] = React.useState('');
  const [storeQ, setStoreQ] = React.useState('');
  const [users, setUsers] = React.useState([]);
  const [stores, setStores] = React.useState([]);
  const [error, setError] = React.useState('');

  const [newUser, setNewUser] = React.useState({
    name: 'New User With A Very Long Name',
    email: '',
    address: 'Some address',
    password: 'User@1234',
    role: 'USER'
  });
  const [newStore, setNewStore] = React.useState({
    name: 'New Store',
    email: '',
    address: 'Store address',
    ownerUserId: ''
  });

  async function load() {
    setError('');
    const s = await api('/admin/stats', { token });
    setStats(s);
    const u = await api(`/admin/users?q=${encodeURIComponent(userQ)}&role=${encodeURIComponent(role)}`, { token });
    setUsers(u.users);
    const st = await api(`/admin/stores?q=${encodeURIComponent(storeQ)}`, { token });
    setStores(st.stores);
  }

  React.useEffect(() => { load().catch((e) => setError(e.message)); }, []);

  async function createUser() {
    setError('');
    const payload = { ...newUser };
    await api('/admin/users', { method: 'POST', token, body: payload });
    setNewUser((p) => ({ ...p, email: '' }));
    await load();
  }

  async function createStore() {
    setError('');
    const payload = {
      name: newStore.name,
      email: newStore.email,
      address: newStore.address,
      ownerUserId: newStore.ownerUserId ? Number(newStore.ownerUserId) : undefined
    };
    await api('/admin/stores', { method: 'POST', token, body: payload });
    setNewStore((p) => ({ ...p, email: '' }));
    await load();
  }

  return (
    <div>
      <h2>Admin dashboard</h2>
      {error && <div style={{ color: 'crimson' }}>{error}</div>}

      {stats && (
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: '12px 0' }}>
          <div style={{ border: '1px solid #ddd', padding: 12, borderRadius: 8 }}><b>Total users:</b> {stats.totalUsers}</div>
          <div style={{ border: '1px solid #ddd', padding: 12, borderRadius: 8 }}><b>Total stores:</b> {stats.totalStores}</div>
          <div style={{ border: '1px solid #ddd', padding: 12, borderRadius: 8 }}><b>Total ratings:</b> {stats.totalRatings}</div>
        </div>
      )}

      <h3>Add user</h3>
      <div style={{ display: 'grid', gap: 8, gridTemplateColumns: '1fr 1fr' }}>
        <label>Name
          <input value={newUser.name} onChange={(e) => setNewUser((p) => ({ ...p, name: e.target.value }))} />
        </label>
        <label>Email
          <input value={newUser.email} onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))} type='email' />
        </label>
        <label>Address
          <input value={newUser.address} onChange={(e) => setNewUser((p) => ({ ...p, address: e.target.value }))} />
        </label>
        <label>Password
          <input value={newUser.password} onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))} type='password' />
        </label>
        <label>Role
          <select value={newUser.role} onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}>
            <option value='USER'>USER</option>
            <option value='OWNER'>OWNER</option>
            <option value='ADMIN'>ADMIN</option>
          </select>
        </label>
        <div style={{ display: 'flex', alignItems: 'end' }}>
          <button onClick={createUser} disabled={!newUser.email}>Create user</button>
        </div>
      </div>

      <h3 style={{ marginTop: 18 }}>Add store</h3>
      <div style={{ display: 'grid', gap: 8, gridTemplateColumns: '1fr 1fr' }}>
        <label>Name
          <input value={newStore.name} onChange={(e) => setNewStore((p) => ({ ...p, name: e.target.value }))} />
        </label>
        <label>Email
          <input value={newStore.email} onChange={(e) => setNewStore((p) => ({ ...p, email: e.target.value }))} type='email' />
        </label>
        <label>Address
          <input value={newStore.address} onChange={(e) => setNewStore((p) => ({ ...p, address: e.target.value }))} />
        </label>
        <label>Owner User ID (optional)
          <input value={newStore.ownerUserId} onChange={(e) => setNewStore((p) => ({ ...p, ownerUserId: e.target.value }))} />
        </label>
        <div>
          <button onClick={createStore} disabled={!newStore.email}>Create store</button>
        </div>
      </div>

      <h3 style={{ marginTop: 18 }}>Users</h3>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <input placeholder='Filter by name/email/address' value={userQ} onChange={(e) => setUserQ(e.target.value)} style={{ flex: 1 }} />
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value=''>All roles</option>
          <option value='USER'>USER</option>
          <option value='OWNER'>OWNER</option>
          <option value='ADMIN'>ADMIN</option>
        </select>
        <button onClick={load}>Apply</button>
      </div>
      <Table
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'address', label: 'Address' },
          { key: 'role', label: 'Role' }
        ]}
        rows={users}
      />

      <h3 style={{ marginTop: 18 }}>Stores</h3>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <input placeholder='Filter by name/email/address' value={storeQ} onChange={(e) => setStoreQ(e.target.value)} style={{ flex: 1 }} />
        <button onClick={load}>Apply</button>
      </div>
      <Table
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'address', label: 'Address' },
          { key: 'rating', label: 'Rating' }
        ]}
        rows={stores}
      />
    </div>
  );
}
