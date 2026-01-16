import React from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';

export default function ChangePassword() {
  const { token, logout } = useAuth();
  const nav = useNavigate();
  const [oldPassword, setOldPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    setBusy(true);
    try {
      await api('/auth/password', { method: 'POST', token, body: { oldPassword, newPassword } });
      setMsg('Password updated. Please login again.');
      logout();
      nav('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: 520 }}>
      <h2>Change password</h2>
      <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 8 }}>
        Password 8-16 with 1 uppercase + 1 special
      </div>
      <form onSubmit={onSubmit} style={{ display: 'grid', gap: 10 }}>
        <label>
          Old password
          <input value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} type='password' required />
        </label>
        <label>
          New password
          <input value={newPassword} onChange={(e) => setNewPassword(e.target.value)} type='password' required />
        </label>
        {msg && <div style={{ color: 'green' }}>{msg}</div>}
        {error && <div style={{ color: 'crimson' }}>{error}</div>}
        <button disabled={busy}>{busy ? 'Saving...' : 'Update password'}</button>
      </form>
    </div>
  );
}
