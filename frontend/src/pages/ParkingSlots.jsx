import { useEffect, useState } from 'react';
import api, { errMsg, TYPES } from '../services/api.js';
import { useAuth } from '../components/AuthContext.jsx';
import { useNotify } from '../components/Notify.jsx';
import Loader from '../components/Loader.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';

const EMPTY = { slotNumber: '', vehicleType: 'Car', floor: 'Ground Floor', status: 'Available' };

export default function ParkingSlots() {
  const { isAdmin } = useAuth();
  const notify = useNotify();
  const [slots, setSlots] = useState(null);
  const [filters, setFilters] = useState({ q: '', status: '', vehicleType: '' });
  const [form, setForm] = useState(null); // null = hidden
  const [editId, setEditId] = useState(null);
  const [del, setDel] = useState(null);

  const load = () => api.get('/slots', { params: filters }).then((r) => setSlots(r.data)).catch((e) => notify.error(errMsg(e)));
  useEffect(() => { load(); }, [filters]);

  const save = async (e) => {
    e.preventDefault();
    if (!form.slotNumber.trim() || !form.floor.trim()) return notify.error('Slot number and floor/area are required');
    try {
      if (editId) await api.put(`/slots/${editId}`, form); else await api.post('/slots', form);
      notify.success(editId ? 'Slot updated' : 'Slot added');
      setForm(null); setEditId(null); load();
    } catch (err) { notify.error(errMsg(err)); }
  };
  const setStatus = async (s, status) => {
    try { await api.put(`/slots/${s._id}`, { status }); notify.success(`Slot ${s.slotNumber} marked ${status}`); load(); }
    catch (err) { notify.error(errMsg(err)); }
  };
  const remove = async () => {
    try { await api.delete(`/slots/${del._id}`); notify.success('Slot deleted'); load(); }
    catch (err) { notify.error(errMsg(err)); }
    setDel(null);
  };

  return (
    <>
      <PageHeader title="Parking Slots" subtitle="Bays by floor, type and status">
        {isAdmin && <button className="btn btn-primary" onClick={() => { setForm(EMPTY); setEditId(null); }}>Add slot</button>}
      </PageHeader>

      {form && (
        <form className="panel mb-3" onSubmit={save}>
          <h5>{editId ? 'Edit slot' : 'Add slot'}</h5>
          <div className="row g-2">
            <div className="col-md-3"><label className="form-label">Slot number</label><input className="form-control" value={form.slotNumber} onChange={(e) => setForm({ ...form, slotNumber: e.target.value })} placeholder="C-09" /></div>
            <div className="col-md-3"><label className="form-label">Vehicle type</label>
              <select className="form-select" value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div className="col-md-3"><label className="form-label">Floor / area</label><input className="form-control" value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} /></div>
            <div className="col-md-3"><label className="form-label">Status</label>
              <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option>Available</option><option>Reserved</option>{editId && form.status === 'Occupied' && <option>Occupied</option>}</select></div>
          </div>
          <div className="mt-3 d-flex gap-2"><button className="btn btn-primary">Save slot</button><button type="button" className="btn btn-light" onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}

      <div className="panel mb-3">
        <div className="row g-2">
          <div className="col-md-5"><input className="form-control" placeholder="Search slot number" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} /></div>
          <div className="col-6 col-md-3"><select className="form-select" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All statuses</option><option>Available</option><option>Occupied</option><option>Reserved</option></select></div>
          <div className="col-6 col-md-3"><select className="form-select" value={filters.vehicleType} onChange={(e) => setFilters({ ...filters, vehicleType: e.target.value })}>
            <option value="">All vehicle types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div className="col-md-1"><button className="btn btn-light w-100" onClick={() => setFilters({ q: '', status: '', vehicleType: '' })}>Clear</button></div>
        </div>
      </div>

      <div className="panel">
        {!slots ? <Loader /> : (
          <div className="table-responsive"><table className="table table-hover mb-0">
            <thead><tr><th>Slot</th><th>Vehicle type</th><th>Floor / area</th><th>Status</th>{isAdmin && <th className="text-end">Actions</th>}</tr></thead>
            <tbody>
              {slots.map((s) => (
                <tr key={s._id}><td className="fw-semibold">{s.slotNumber}</td><td>{s.vehicleType}</td><td>{s.floor}</td><td><StatusBadge status={s.status} /></td>
                  {isAdmin && <td className="text-end text-nowrap">
                    {s.status !== 'Occupied' && <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => setStatus(s, s.status === 'Reserved' ? 'Available' : 'Reserved')}>{s.status === 'Reserved' ? 'Release' : 'Reserve'}</button>}
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => { setForm({ slotNumber: s.slotNumber, vehicleType: s.vehicleType, floor: s.floor, status: s.status }); setEditId(s._id); window.scrollTo(0, 0); }}>Edit</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => setDel(s)}>Delete</button></td>}
                </tr>
              ))}
              {!slots.length && <tr><td colSpan="5" className="text-center text-secondary py-4">No slots match these filters.</td></tr>}
            </tbody></table></div>
        )}
      </div>
      <ConfirmModal show={!!del} danger confirmText="Delete slot" title="Delete slot" message={`Delete slot ${del?.slotNumber}? This cannot be undone.`} onConfirm={remove} onCancel={() => setDel(null)} />
    </>
  );
}
