import { useEffect, useState } from 'react';
import api, { errMsg, TYPES, MOBILE_RE } from '../services/api.js';
import { useAuth } from '../components/AuthContext.jsx';
import { useNotify } from '../components/Notify.jsx';
import Loader from '../components/Loader.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';

const EMPTY = { vehicleNumber: '', vehicleType: 'Car', ownerName: '', mobile: '' };

export default function VehicleRegistration() {
  const { isAdmin } = useAuth();
  const notify = useNotify();
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [del, setDel] = useState(null);

  const load = () => api.get('/vehicles', { params: { q, vehicleType: type } }).then((r) => setList(r.data)).catch((e) => notify.error(errMsg(e)));
  useEffect(() => { load(); }, [q, type]);

  const save = async (e) => {
    e.preventDefault();
    if (!form.vehicleNumber.trim()) return notify.error('Vehicle number cannot be empty');
    if (!form.ownerName.trim()) return notify.error('Owner name is required');
    if (!MOBILE_RE.test(form.mobile)) return notify.error('Enter a valid 10-digit mobile number');
    try {
      if (editId) await api.put(`/vehicles/${editId}`, form); else await api.post('/vehicles', form);
      notify.success(editId ? 'Vehicle updated' : 'Vehicle registered');
      setForm(EMPTY); setEditId(null); load();
    } catch (err) { notify.error(errMsg(err)); }
  };
  const remove = async () => {
    try { await api.delete(`/vehicles/${del._id}`); notify.success('Vehicle deleted'); load(); }
    catch (err) { notify.error(errMsg(err)); }
    setDel(null);
  };

  return (
    <>
      <PageHeader title="Vehicle Registration" subtitle="Register regular vehicles and their owners" />
      <form className="panel mb-3" onSubmit={save}>
        <h5>{editId ? 'Edit vehicle' : 'Register vehicle'}</h5>
        <div className="row g-2">
          <div className="col-md-3"><label className="form-label">Vehicle number</label><input className="form-control text-uppercase" placeholder="GJ18AB1234" value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} /></div>
          <div className="col-md-2"><label className="form-label">Type</label><select className="form-select" value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div className="col-md-4"><label className="form-label">Owner name</label><input className="form-control" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} /></div>
          <div className="col-md-3"><label className="form-label">Mobile number</label><input className="form-control" inputMode="numeric" maxLength={10} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '') })} /></div>
        </div>
        <div className="mt-3 d-flex gap-2"><button className="btn btn-primary">{editId ? 'Save changes' : 'Register vehicle'}</button>
          {editId && <button type="button" className="btn btn-light" onClick={() => { setForm(EMPTY); setEditId(null); }}>Cancel</button>}</div>
      </form>

      <div className="panel">
        <div className="row g-2 mb-3">
          <div className="col-md-8"><input className="form-control" placeholder="Search by vehicle number, owner or mobile" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="col-md-4"><select className="form-select" value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
        </div>
        {!list ? <Loader /> : (
          <div className="table-responsive"><table className="table table-hover mb-0">
            <thead><tr><th>Vehicle</th><th>Type</th><th>Owner</th><th>Mobile</th><th className="text-end">Actions</th></tr></thead>
            <tbody>
              {list.map((v) => (
                <tr key={v._id}><td className="fw-semibold">{v.vehicleNumber}</td><td>{v.vehicleType}</td><td>{v.ownerName}</td><td>{v.mobile}</td>
                  <td className="text-end text-nowrap">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => { setForm({ vehicleNumber: v.vehicleNumber, vehicleType: v.vehicleType, ownerName: v.ownerName, mobile: v.mobile }); setEditId(v._id); window.scrollTo(0, 0); }}>Edit</button>
                    {isAdmin && <button className="btn btn-sm btn-outline-danger" onClick={() => setDel(v)}>Delete</button>}</td></tr>
              ))}
              {!list.length && <tr><td colSpan="5" className="text-center text-secondary py-4">No vehicles found. Register the first one above.</td></tr>}
            </tbody></table></div>
        )}
      </div>
      <ConfirmModal show={!!del} danger confirmText="Delete vehicle" title="Delete vehicle" message={`Delete ${del?.vehicleNumber}? Its parking history is kept.`} onConfirm={remove} onCancel={() => setDel(null)} />
    </>
  );
}
