import React from 'react';
import { api, getToken, setToken } from './api';

const AuthContext = React.createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = React.useState(getToken());
  const [user, setUser] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  async function refresh() {
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await api('/auth/me', { token });
      setUser(me.user);
    } catch {
      setToken(null);
      setTokenState(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => { refresh(); }, [token]);

  async function login(email, password) {
    const data = await api('/auth/login', { method: 'POST', body: { email, password }, token: null });
    setToken(data.token);
    setTokenState(data.token);
    setUser(data.user);
  }

  async function signup(payload) {
    const data = await api('/auth/signup', { method: 'POST', body: payload, token: null });
    setToken(data.token);
    setTokenState(data.token);
    setUser(data.user);
  }

  function logout() {
    setToken(null);
    setTokenState(null);
    setUser(null);
  }

  const value = { token, user, loading, login, signup, logout, refresh };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
