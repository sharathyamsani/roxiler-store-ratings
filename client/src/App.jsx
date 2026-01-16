import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Signup from './pages/Signup';
import UserStores from './pages/UserStores';
import AdminDashboard from './pages/AdminDashboard';
import OwnerDashboard from './pages/OwnerDashboard';
import ChangePassword from './pages/ChangePassword';
import { useAuth } from './auth';

function RequireAuth({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <Layout><div>Loading...</div></Layout>;
  if (!user) return <Navigate to='/login' replace />;
  if (roles && !roles.includes(user.role)) return <Layout><div>Forbidden</div></Layout>;
  return children;
}

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <Layout><div>Loading...</div></Layout>;
  if (!user) return <Navigate to='/login' replace />;
  if (user.role === 'ADMIN') return <Navigate to='/admin' replace />;
  if (user.role === 'OWNER') return <Navigate to='/owner' replace />;
  return <Navigate to='/stores' replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path='/' element={<Home />} />
      <Route path='/login' element={<Layout><Login /></Layout>} />
      <Route path='/signup' element={<Layout><Signup /></Layout>} />
      <Route path='/password' element={
        <RequireAuth>
          <Layout><ChangePassword /></Layout>
        </RequireAuth>
      } />
      <Route path='/stores' element={
        <RequireAuth roles={['USER','ADMIN','OWNER']}>
          <Layout><UserStores /></Layout>
        </RequireAuth>
      } />
      <Route path='/admin' element={
        <RequireAuth roles={['ADMIN']}>
          <Layout><AdminDashboard /></Layout>
        </RequireAuth>
      } />
      <Route path='/owner' element={
        <RequireAuth roles={['OWNER']}>
          <Layout><OwnerDashboard /></Layout>
        </RequireAuth>
      } />
      <Route path='*' element={<Layout><div>Not found</div></Layout>} />
    </Routes>
  );
}
