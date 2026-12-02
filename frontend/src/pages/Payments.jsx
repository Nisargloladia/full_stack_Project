import { useEffect, useState } from 'react';
import api, { errMsg, fmtDate, money } from '../services/api.js';
import { useNotify } from '../components/Notify.jsx';
import Loader from '../components/Loader.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';

const RATE_TYPES = ['Bike', 'Car', 'Auto', 'Other'];

export default function Payments() {
  const notify = useNotify();
  const [list, setList] = useState(null);
  const [f, setF] = useState({ q: '', method: '', date: '' });
  const [rates, setRates] = useState(null);
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);

  const load = () => api.get('/payments', { params: f }).then((r) => setList(r.data)).catch((e) => notify.error(errMsg(e)));
  useEffect(() => { load(); }, [f]);
  useEffect(() => { api.get('/settings/rates').then((r) => setRates(r.data)).catch((e) => notify.error(errMsg(e))); }, []);

  const saveRates = async (e) => {
    e.preventDefault();
    try { const { data } = await api.put('/settings/rates', rates); setRates(data.rates); notify.success('Hourly rates updated'); }
    catch (err) { notify.error(errMsg(err)); }
  };
  const saveEdit = async (e) => {
    e.preventDefault();
    if (edit.amount === '' || Number(edit.amount) < 0) return notify.error('Payment amount cannot be negative');
    try { await api.put(`/payments/${edit._id}`, { amount: Number(edit.amount), method: edit.method }); notify.success('Payment updated'); setEdit(null); load(); }
    catch (err) { notify.error(errMsg(err)); }
  };
  const remove = async () => {
    try { await api.delete(`/payments/${del._id}`); notify.success('Payment deleted'); load(); }
    catch (err) { notify.error(errMsg(err)); }
    setDel(null);
  };
  const total = (list || []).reduce((s, p) => s + p.amount, 0);

  return (
    <>
      <PageHeader title="Payments" subtitle="Payment records and hourly pricing" />
      {rates && (
        <form className="panel mb-3" onSubmit={saveRates}>
          <h5>Hourly rates (₹ per hour)</h5>
          <div className="row g-2 align-items-end">
            {RATE_TYPES.map((t) => (
              <div className="col-6 col-md-2" key={t}><label className="form-label">{t}</label>
                <input className="form-control" type="number" min="0" value={rates[t]} onChange={(e) => setRates({ ...rates, [t]: e.target.value })} /></div>
            ))}
            <div className="col-md-2"><button className="btn btn-primary w-100">Save rates</button></div>
          </div>
        </form>
      )}

      {edit && (
        <form className="panel mb-3" onSubmit={saveEdit}>
          <h5>Edit payment - {edit.vehicleNumber}</h5>
          <div className="row g-2 align-items-end">
            <div className="col-md-3"><label className="form-label">Amount (₹)</label><input className="form-control" type="number" min="0" value={edit.amount} onChange={(e) => setEdit({ ...edit, amount: e.target.value })} /></div>
            <div className="col-md-3"><label className="form-label">Method</label><select className="form-select" value={edit.method} onChange={(e) => setEdit({ ...edit, method: e.target.value })}><option>Cash</option><option>UPI</option><option>Card</option></select></div>
            <div className="col-md-4 d-flex gap-2"><button className="btn btn-primary">Save payment</button><button type="button" className="btn btn-light" onClick={() => setEdit(null)}>Cancel</button></div>
          </div>
        </form>
      )}

      <div className="panel">
        <div className="row g-2 mb-3">
          <div className="col-md-5"><input className="form-control" placeholder="Search vehicle number" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
          <div className="col-6 col-md-3"><select className="form-select" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}><option value="">All methods</option><option>Cash</option><option>UPI</option><option>Card</option></select></div>
          <div className="col-6 col-md-3"><input className="form-control" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
          <div className="col-md-1"><button className="btn btn-light w-100" onClick={() => setF({ q: '', method: '', date: '' })}>Clear</button></div>
        </div>
        {!list ? <Loader /> : (
          <div className="table-responsive"><table className="table table-hover mb-0">
            <thead><tr><th>Vehicle</th><th>Amount</th><th>Method</th><th>Paid at</th><th>Received by</th><th className="text-end">Actions</th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p._id}><td className="fw-semibold">{p.vehicleNumber}</td><td>{money(p.amount)}</td><td>{p.method}</td><td>{fmtDate(p.paidAt)}</td><td>{p.receivedBy?.name || '-'}</td>
                  <td className="text-end text-nowrap"><button className="btn btn-sm btn-outline-primary me-1" onClick={() => setEdit({ ...p })}>Edit</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => setDel(p)}>Delete</button></td></tr>
              ))}
              {!list.length && <tr><td colSpan="6" className="text-center text-secondary py-4">No payments found.</td></tr>}
            </tbody>
            {!!list.length && <tfoot><tr><th>Total</th><th colSpan="5">{money(total)}</th></tr></tfoot>}
          </table></div>
        )}
      </div>
      <ConfirmModal show={!!del} danger confirmText="Delete payment" title="Delete payment" message={`Delete the ${money(del?.amount)} payment for ${del?.vehicleNumber}?`} onConfirm={remove} onCancel={() => setDel(null)} />
    </>
  );
}
