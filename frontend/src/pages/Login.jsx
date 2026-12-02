import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../components/AuthContext.jsx';
import { useNotify } from '../components/Notify.jsx';
import { errMsg } from '../services/api.js';

export default function Login() {
  const { user, login } = useAuth();
  const notify = useNotify();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return notify.error('Enter your email and password');
    setBusy(true);
    try { await login(form.email, form.password); notify.success('Welcome back!'); navigate('/'); }
    catch (err) { notify.error(errMsg(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <h1 className="page-title mb-1">ParkWise</h1>
        <p className="text-secondary">Sign in to manage parking</p>
        <label className="form-label">Email</label>
        <input className="form-control mb-3" type="email" autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <label className="form-label">Password</label>
        <input className="form-control mb-3" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
        <div className="small text-secondary mt-3">Demo: admin@parking.com / admin123 &nbsp;|&nbsp; staff@parking.com / staff123</div>
      </form>
    </div>
  );
}
