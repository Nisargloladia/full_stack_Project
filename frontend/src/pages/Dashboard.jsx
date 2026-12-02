import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api, { errMsg, fmtDate, money } from '../services/api.js';
import { useNotify } from '../components/Notify.jsx';
import Loader from '../components/Loader.jsx';
import PageHeader from '../components/PageHeader.jsx';

const Stat = ({ label, value, tone = '' }) => (
  <div className="col-6 col-md-4 col-xl-3"><div className={`stat ${tone}`}><div className="num">{value}</div><div className="lbl">{label}</div></div></div>
);

export default function Dashboard() {
  const notify = useNotify();
  const [d, setD] = useState(null);
  const [slots, setSlots] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/dashboard'), api.get('/slots')])
      .then(([a, b]) => { setD(a.data); setSlots(b.data); })
      .catch((e) => notify.error(errMsg(e)));
  }, []);

  if (!d) return <Loader />;
  return (
    <>
      <PageHeader title="Dashboard" subtitle="Live view of the parking facility" />
      <div className="row g-3 mb-4">
        <Stat label="Total parking slots" value={d.totalSlots} />
        <Stat label="Available slots" value={d.availableSlots} tone="ok" />
        <Stat label="Occupied slots" value={d.occupiedSlots} tone="bad" />
        <Stat label="Vehicles today" value={d.vehiclesToday} />
        <Stat label="Currently parked" value={d.currentlyParked} tone="bad" />
        <Stat label="Today's revenue" value={money(d.todayRevenue)} tone="gold" />
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-7">
          <div className="panel h-100">
            <h5>Slot overview <small className="text-secondary fs-6">{'\uD83D\uDFE2'} Available &nbsp;{'\uD83D\uDD34'} Occupied &nbsp;{'\uD83D\uDFE1'} Reserved</small></h5>
            <div className="bay-grid mt-3">
              {slots.map((s) => (
                <div key={s._id} className={`bay ${s.status}`} title={`${s.vehicleType} - ${s.floor}`}>
                  {s.slotNumber}<small>{s.status === 'Available' ? '\uD83D\uDFE2' : s.status === 'Occupied' ? '\uD83D\uDD34' : '\uD83D\uDFE1'} {s.vehicleType}</small>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="panel h-100">
            <h5>Revenue - last 7 days</h5>
            <div style={{ height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={d.revenueChart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" /><YAxis allowDecimals={false} />
                  <Tooltip formatter={(v) => money(v)} />
                  <Bar dataKey="revenue" fill="#2b3a4a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="panel"><h5>Recent entries</h5>
            <div className="table-responsive"><table className="table table-sm mb-0"><thead><tr><th>Vehicle</th><th>Slot</th><th>Entry</th></tr></thead>
              <tbody>{d.recentEntries.map((r) => <tr key={r._id}><td>{r.vehicleNumber}</td><td>{r.slotNumber}</td><td>{fmtDate(r.entryTime)}</td></tr>)}
                {!d.recentEntries.length && <tr><td colSpan="3" className="text-secondary">No entries yet. Register one from Parking Entry.</td></tr>}</tbody></table></div>
          </div>
        </div>
        <div className="col-lg-6">
          <div className="panel"><h5>Recent exits</h5>
            <div className="table-responsive"><table className="table table-sm mb-0"><thead><tr><th>Vehicle</th><th>Exit</th><th>Paid</th></tr></thead>
              <tbody>{d.recentExits.map((r) => <tr key={r._id}><td>{r.vehicleNumber}</td><td>{fmtDate(r.exitTime)}</td><td>{money(r.amount)}</td></tr>)}
                {!d.recentExits.length && <tr><td colSpan="3" className="text-secondary">No exits recorded yet.</td></tr>}</tbody></table></div>
          </div>
        </div>
      </div>
    </>
  );
}
