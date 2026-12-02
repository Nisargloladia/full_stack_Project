import { useEffect, useState } from 'react';
import api, { errMsg, fmtDate, fmtDur, money, TYPES } from '../services/api.js';
import { useNotify } from '../components/Notify.jsx';
import Loader from '../components/Loader.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';

const EMPTY = { q: '', vehicleType: '', status: '', date: '' };

export default function ParkingHistory() {
  const notify = useNotify();
  const [list, setList] = useState(null);
  const [f, setF] = useState(EMPTY);
  const [del, setDel] = useState(null);

  const load = () => api.get('/records', { params: f }).then((r) => setList(r.data)).catch((e) => notify.error(errMsg(e)));
  useEffect(() => { load(); }, [f]);

  const remove = async () => {
    try { await api.delete(`/records/${del._id}`); notify.success('Record deleted'); load(); }
    catch (err) { notify.error(errMsg(err)); }
    setDel(null);
  };

  return (
    <>
      <PageHeader title="Parking History" subtitle="Every entry and exit on record" />
      <div className="panel">
        <div className="row g-2 mb-3">
          <div className="col-md-4"><input className="form-control" placeholder="Vehicle, customer, mobile or slot" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
          <div className="col-6 col-md-2"><select className="form-select" value={f.vehicleType} onChange={(e) => setF({ ...f, vehicleType: e.target.value })}><option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div className="col-6 col-md-2"><select className="form-select" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="">Any exit status</option><option value="Active">Not exited</option><option value="Completed">Exited</option></select></div>
          <div className="col-6 col-md-3"><input className="form-control" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} title="Entry date" /></div>
          <div className="col-6 col-md-1"><button className="btn btn-light w-100" onClick={() => setF(EMPTY)}>Clear</button></div>
        </div>
        {!list ? <Loader /> : (
          <div className="table-responsive"><table className="table table-hover mb-0">
            <thead><tr><th>Vehicle</th><th>Type</th><th>Customer</th><th>Mobile</th><th>Slot</th><th>Entry</th><th>Exit</th><th>Duration</th><th>Amount</th><th>Status</th><th /></tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={r._id}><td className="fw-semibold">{r.vehicleNumber}</td><td>{r.vehicleType}</td><td>{r.ownerName}</td><td>{r.mobile}</td><td>{r.slotNumber}</td>
                  <td>{fmtDate(r.entryTime)}</td><td>{fmtDate(r.exitTime)}</td><td>{r.status === 'Completed' ? fmtDur(r.durationMinutes) : '-'}</td>
                  <td>{r.status === 'Completed' ? money(r.amount) : '-'}</td><td><StatusBadge status={r.status} /></td>
                  <td><button className="btn btn-sm btn-outline-danger" onClick={() => setDel(r)}>Delete</button></td></tr>
              ))}
              {!list.length && <tr><td colSpan="11" className="text-center text-secondary py-4">No records match these filters.</td></tr>}
            </tbody></table></div>
        )}
      </div>
      <ConfirmModal show={!!del} danger confirmText="Delete record" title="Delete record" message={`Delete the record for ${del?.vehicleNumber}? ${del?.status === 'Active' ? 'Its slot will be freed. ' : ''}Linked payments are removed too.`} onConfirm={remove} onCancel={() => setDel(null)} />
    </>
  );
}
