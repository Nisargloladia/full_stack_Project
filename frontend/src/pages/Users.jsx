import { useEffect, useState } from 'react';
import api, { errMsg, MOBILE_RE } from '../services/api.js';
import { useAuth } from '../components/AuthContext.jsx';
import { useNotify } from '../components/Notify.jsx';
import Loader from '../components/Loader.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';

const EMPTY = { name: '', email: '', password: '', mobile: '', role: 'staff', active: true };

export default function Users() {
  const { user: me } = useAuth();
  const notify = useNotify();
  const [list, setList] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [del, setDel] = useState(null);

  const load = () => api.get('/users').then((r) => setList(r.data)).catch((e) => notify.error(errMsg(e)));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return notify.error('Name and email are required');
    if (!editId && form.password.length < 6) return notify.error('Password must be at least 6 characters');
    if (form.mobile && !MOBILE_RE.test(form.mobile)) return notify.error('Enter a valid 10-digit mobile number');
    try {
      if (editId) await api.put(`/users/${editId}`, form); else await api.post('/users', form);
      notify.success(editId ? 'User updated' : 'User created');
      setForm(EMPTY); setEditId(null); load();
    } catch (err) { notify.error(errMsg(err)); }
  };
  const remove = async () => {
    try { await api.delete(`/users/${del._id}`); notify.success('User deleted'); load(); }
    catch (err) { notify.error(errMsg(err)); }
    setDel(null);
  };

  return (
    <>
      <PageHeader title="Users" subtitle="Admin and parking staff accounts" />
      <form className="panel mb-3" onSubmit={save}>
        <h5>{editId ? 'Edit user' : 'Add user'}</h5>
        <div className="row g-2">
          <div className="col-md-3"><label className="form-label">Name</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="col-md-3"><label className="form-label">Email</label><input className="form-control" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="col-md-2"><label className="form-label">{editId ? 'New password' : 'Password'}</label><input className="form-control" type="password" placeholder={editId ? 'Leave blank to keep' : ''} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div className="col-md-2"><label className="form-label">Mobile</label><input className="form-control" maxLength={10} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '') })} /></div>
          <div className="col-md-2"><label className="form-label">Role</label><select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="staff">Parking staff</option><option value="admin">Admin</option></select></div>
        </div>
        <div className="form-check mt-2"><input id="act" className="form-check-input" type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /><label htmlFor="act" className="form-check-label">Account active</label></div>
        <div className="mt-3 d-flex gap-2"><button className="btn btn-primary">{editId ? 'Save user' : 'Add user'}</button>
          {editId && <button type="button" className="btn btn-light" onClick={() => { setForm(EMPTY); setEditId(null); }}>Cancel</button>}</div>
      </form>
      <div className="panel">
        {!list ? <Loader /> : (
          <div className="table-responsive"><table className="table table-hover mb-0">
            <thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>Role</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
            <tbody>{list.map((u) => (
              <tr key={u._id}><td className="fw-semibold">{u.name}</td><td>{u.email}</td><td>{u.mobile || '-'}</td><td>{u.role === 'admin' ? 'Admin' : 'Parking staff'}</td>
                <td>{u.active ? 'Active' : 'Disabled'}</td>
                <td className="text-end text-nowrap"><button className="btn btn-sm btn-outline-primary me-1" onClick={() => { setForm({ name: u.name, email: u.email, password: '', mobile: u.mobile || '', role: u.role, active: u.active }); setEditId(u._id); window.scrollTo(0, 0); }}>Edit</button>
                  {u._id !== me._id && <button className="btn btn-sm btn-outline-danger" onClick={() => setDel(u)}>Delete</button>}</td></tr>))}</tbody></table></div>
        )}
      </div>
      <ConfirmModal show={!!del} danger confirmText="Delete user" title="Delete user" message={`Delete ${del?.name}'s account?`} onConfirm={remove} onCancel={() => setDel(null)} />
    </>
  );
}
