import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function onLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Arial', maxWidth: 1100, margin: '0 auto', padding: 16 }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
        <div>
          <Link to='/' style={{ textDecoration: 'none', fontWeight: 700 }}>Store Ratings</Link>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Roxiler coding challenge demo</div>
        </div>
        <nav style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {user ? (
            <>
              <span style={{ fontSize: 13, opacity: 0.8 }}>{user.email} • {user.role}</span>
              <Link to='/password'>Change password</Link>
              {user.role === 'ADMIN' && <Link to='/admin'>Admin</Link>}
              {user.role === 'OWNER' && <Link to='/owner'>Owner</Link>}
              {(user.role === 'USER' || user.role === 'ADMIN' || user.role === 'OWNER') && <Link to='/stores'>Stores</Link>}
              <button onClick={onLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link to='/login'>Login</Link>
              <Link to='/signup'>Signup</Link>
            </>
          )}
        </nav>
      </header>
      <main>{children}</main>
      <footer style={{ marginTop: 24, fontSize: 12, opacity: 0.6 }}>
        Note: Seeded demo accounts are shown in server console after running <code>npm run seed</code>.
      </footer>
    </div>
  );
}
