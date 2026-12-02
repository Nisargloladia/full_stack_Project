import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg, fmtDate, fmtDur, money, TYPES } from '../services/api.js';
import { useNotify } from '../components/Notify.jsx';
import Loader from '../components/Loader.jsx';
import PageHeader from '../components/PageHeader.jsx';

export default function CurrentlyParked() {
  const notify = useNotify();
  const navigate = useNavigate();
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');

  useEffect(() => {
    api.get('/records/active', { params: { q, vehicleType: type } }).then((r) => setList(r.data)).catch((e) => notify.error(errMsg(e)));
  }, [q, type]);

  return (
    <>
      <PageHeader title="Currently Parked Vehicles" subtitle={list ? `${list.length} vehicle(s) inside` : ''} />
      <div className="panel">
        <div className="row g-2 mb-3">
          <div className="col-md-8"><input className="form-control" placeholder="Search vehicle number, customer, mobile or slot" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="col-md-4"><select className="form-select" value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
        </div>
        {!list ? <Loader /> : (
          <div className="table-responsive"><table className="table table-hover mb-0">
            <thead><tr><th>Vehicle</th><th>Type</th><th>Customer</th><th>Mobile</th><th>Slot</th><th>Entry</th><th>Parked</th><th>Fee so far</th><th /></tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={r._id}><td className="fw-semibold">{r.vehicleNumber}</td><td>{r.vehicleType}</td><td>{r.ownerName}</td><td>{r.mobile}</td><td>{r.slotNumber}</td>
                  <td>{fmtDate(r.entryTime)}</td><td>{fmtDur(r.liveMinutes)}</td><td>{money(r.liveFee)}</td>
                  <td><button className="btn btn-sm btn-primary" onClick={() => navigate(`/exit?vehicle=${r.vehicleNumber}`)}>Exit</button></td></tr>
              ))}
              {!list.length && <tr><td colSpan="9" className="text-center text-secondary py-4">No vehicles are parked right now.</td></tr>}
            </tbody></table></div>
        )}
      </div>
    </>
  );
}
