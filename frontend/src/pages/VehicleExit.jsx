import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errMsg, fmtDate, fmtDur, money } from '../services/api.js';
import { useNotify } from '../components/Notify.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';

export default function VehicleExit() {
  const notify = useNotify();
  const [params] = useSearchParams();
  const [number, setNumber] = useState(params.get('vehicle') || '');
  const [rec, setRec] = useState(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash');
  const [confirm, setConfirm] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const search = async (no = number) => {
    if (!no.trim()) return notify.error('Enter a vehicle number');
    setReceipt(null);
    try { const { data } = await api.get('/records/active/lookup', { params: { vehicleNumber: no } }); setRec(data); setAmount(String(data.liveFee)); }
    catch (err) { setRec(null); notify.error(errMsg(err)); }
  };
  useEffect(() => { if (params.get('vehicle')) search(params.get('vehicle')); }, []);

  const askConfirm = () => {
    if (amount === '' || Number(amount) < 0) return notify.error('Payment amount cannot be negative');
    setConfirm(true);
  };
  const doExit = async () => {
    setConfirm(false);
    try {
      const { data } = await api.post(`/records/${rec._id}/exit`, { amount: Number(amount), paymentMethod: method });
      notify.success(data.message);
      setReceipt(data.record); setRec(null); setNumber('');
    } catch (err) { notify.error(errMsg(err)); }
  };

  return (
    <>
      <PageHeader title="Vehicle Exit" subtitle="Find the vehicle, collect payment, free the slot" />
      <div className="panel mb-3">
        <div className="input-group">
          <input className="form-control text-uppercase" placeholder="Vehicle number" value={number} onChange={(e) => setNumber(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} />
          <button className="btn btn-primary" onClick={() => search()}>Find vehicle</button>
        </div>
      </div>

      {rec && (
        <div className="panel">
          <div className="row g-3">
            <div className="col-md-6">
              <h5>{rec.vehicleNumber} <small className="text-secondary">({rec.vehicleType})</small></h5>
              <div>Customer: <b>{rec.ownerName}</b> - {rec.mobile}</div>
              <div>Slot: <b>{rec.slotNumber}</b></div>
              <div>Entry: {fmtDate(rec.entryTime)}</div>
              <div>Duration: <b>{fmtDur(rec.liveMinutes)}</b> (billed {rec.liveHours} hr)</div>
              <div>Rate: {money(rec.rate)}/hour</div>
              <div className="fs-4 mt-2">Total: <b>{money(rec.liveFee)}</b></div>
              <div className="small text-secondary">{rec.liveHours} hr x {money(rec.rate)}. Time is rounded up to the next hour (minimum 1 hour).</div>
            </div>
            <div className="col-md-6">
              <label className="form-label">Amount received (₹)</label>
              <input className="form-control mb-2" type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
              <label className="form-label">Payment method</label>
              <select className="form-select mb-3" value={method} onChange={(e) => setMethod(e.target.value)}><option>Cash</option><option>UPI</option><option>Card</option></select>
              <button className="btn btn-primary" onClick={askConfirm}>Record payment and exit</button>
            </div>
          </div>
        </div>
      )}

      {receipt && (
        <div className="receipt mt-3">
          <h5>Payment receipt</h5>
          <div><b>{receipt.vehicleNumber}</b> - slot {receipt.slotNumber}</div>
          <div>Entry: {fmtDate(receipt.entryTime)} &nbsp; Exit: {fmtDate(receipt.exitTime)}</div>
          <div>Duration: {fmtDur(receipt.durationMinutes)} (billed {receipt.billedHours} hr)</div>
          <div className="fs-5">Paid: <b>{money(receipt.amount)}</b></div>
          <button className="btn btn-outline-dark btn-sm no-print mt-2" onClick={() => window.print()}>Print receipt</button>
        </div>
      )}
      <ConfirmModal show={confirm} title="Confirm exit" confirmText="Confirm exit" message={`Record ${money(amount)} (${method}) and mark ${rec?.vehicleNumber} as exited?`} onConfirm={doExit} onCancel={() => setConfirm(false)} />
    </>
  );
}
