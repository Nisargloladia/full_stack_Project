import { useState } from 'react';
import api, { errMsg, MOBILE_RE } from '../services/api.js';
import { useAuth } from '../components/AuthContext.jsx';
import { useNotify } from '../components/Notify.jsx';
import PageHeader from '../components/PageHeader.jsx';

export default function Profile() {
  const { user, saveUser, isAdmin } = useAuth();
  const notify = useNotify();
  const [form, setForm] = useState({ name: user.name, mobile: user.mobile || '', currentPassword: '', newPassword: '' });

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return notify.error('Name cannot be empty');
    if (form.mobile && !MOBILE_RE.test(form.mobile)) return notify.error('Enter a valid 10-digit mobile number');
    if (form.newPassword && form.newPassword.length < 6) return notify.error('New password must be at least 6 characters');
    try {
      const { data } = await api.put('/auth/profile', form);
      saveUser(data.user);
      setForm({ ...form, currentPassword: '', newPassword: '' });
      notify.success(data.message);
    } catch (err) { notify.error(errMsg(err)); }
  };

  return (
    <>
      <PageHeader title="Profile" subtitle={`${user.email} - ${isAdmin ? 'Admin' : 'Parking staff'}`} />
      <form className="panel" style={{ maxWidth: 560 }} onSubmit={save}>
        <label className="form-label">Name</label><input className="form-control mb-3" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <label className="form-label">Mobile</label><input className="form-control mb-3" maxLength={10} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '') })} />
        <h6 className="mt-4">Change password</h6>
        <label className="form-label">Current password</label><input className="form-control mb-3" type="password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
        <label className="form-label">New password</label><input className="form-control mb-3" type="password" placeholder="Leave blank to keep the current one" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
        <button className="btn btn-primary">Save profile</button>
      </form>
    </>
  );
}
