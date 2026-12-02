import { useEffect, useState } from 'react';
import api, { errMsg, TYPES, MOBILE_RE } from '../services/api.js';
import { useNotify } from '../components/Notify.jsx';
import PageHeader from '../components/PageHeader.jsx';

const EMPTY = { vehicleNumber: '', vehicleType: 'Car', ownerName: '', mobile: '', slotId: '' };

export default function ParkingEntry() {
  const notify = useNotify();
  const [form, setForm] = useState(EMPTY);
  const [slots, setSlots] = useState([]);
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState(null);

  const loadSlots = () => api.get('/slots', { params: { status: 'Available', vehicleType: form.vehicleType } })
    .then((r) => setSlots(r.data)).catch((e) => notify.error(errMsg(e)));
  useEffect(() => { loadSlots(); setForm((f) => ({ ...f, slotId: '' })); }, [form.vehicleType]);

  // pre-fill customer details for a registered vehicle
  const lookup = async () => {
    const no = form.vehicleNumber.replace(/[\s-]/g, '').toUpperCase();
    if (!no) return;
    try {
      const { data } = await api.get('/vehicles', { params: { q: no } });
      const v = data.find((x) => x.vehicleNumber === no);
      if (v) { setForm((f) => ({ ...f, vehicleType: v.vehicleType, ownerName: v.ownerName, mobile: v.mobile })); notify.success('Registered vehicle found. Details filled in'); }
    } catch { /* silent */ }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.vehicleNumber.trim()) return notify.error('Vehicle number cannot be empty');
    if (!form.ownerName.trim()) return notify.error('Customer name is required');
    if (!MOBILE_RE.test(form.mobile)) return notify.error('Enter a valid 10-digit mobile number');
    if (!form.slotId) return notify.error('Select a parking slot');
    setBusy(true);
    try {
      const { data } = await api.post('/records/entry', form);
      notify.success(data.message);
      setTicket(data.record);
      setForm(EMPTY); loadSlots();
    } catch (err) { notify.error(errMsg(err)); loadSlots(); }
    finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Parking Entry" subtitle="Record a vehicle coming in and assign a slot" />
      <div className="row g-3">
        <div className="col-lg-8">
          <form className="panel" onSubmit={submit}>
            <div className="row g-2">
              <div className="col-md-6"><label className="form-label">Vehicle number</label>
                <input className="form-control text-uppercase" placeholder="GJ18AB1234" value={form.vehicleNumber} onBlur={lookup} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label">Vehicle type</label>
                <select className="form-select" value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
              <div className="col-md-6"><label className="form-label">Customer name</label><input className="form-control" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label">Mobile number</label><input className="form-control" inputMode="numeric" maxLength={10} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '') })} /></div>
            </div>
            <label className="form-label mt-3">Available {form.vehicleType} slots ({slots.length})</label>
            {slots.length === 0 ? <div className="alert alert-warning py-2">No {form.vehicleType} slots are free right now.</div> : (
              <div className="bay-grid mb-3">
                {slots.map((s) => (
                  <div key={s._id} role="button" className={`bay pick Available ${form.slotId === s._id ? 'selected' : ''}`} onClick={() => setForm({ ...form, slotId: s._id })}>
                    {s.slotNumber}<small>{s.floor}</small></div>
                ))}
              </div>
            )}
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Record entry'}</button>
          </form>
        </div>
        <div className="col-lg-4">
          {ticket ? (
            <div className="receipt">
              <h5>Parking ticket</h5>
              <div><b>{ticket.vehicleNumber}</b> ({ticket.vehicleType})</div>
              <div>Slot: <b>{ticket.slotNumber}</b></div>
              <div>{ticket.ownerName} - {ticket.mobile}</div>
              <div className="text-secondary">Entry: {new Date(ticket.entryTime).toLocaleString('en-IN')}</div>
            </div>
          ) : <div className="panel text-secondary">After you record an entry, the ticket appears here.</div>}
        </div>
      </div>
    </>
  );
}
