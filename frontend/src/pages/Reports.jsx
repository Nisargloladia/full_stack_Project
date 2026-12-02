import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import api, { errMsg, money } from '../services/api.js';
import { useNotify } from '../components/Notify.jsx';
import Loader from '../components/Loader.jsx';
import PageHeader from '../components/PageHeader.jsx';

export default function Reports() {
  const notify = useNotify();
  const now = new Date();
  const [type, setType] = useState('daily');
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);

  useEffect(() => {
    setData(null);
    api.get('/reports', { params: type === 'daily' ? { type, month } : { type, year } })
      .then((r) => setData(r.data)).catch((e) => notify.error(errMsg(e)));
  }, [type, month, year]);

  return (
    <>
      <PageHeader title="Reports" subtitle="Entries, exits and revenue over time">
        <button className="btn btn-outline-dark no-print" onClick={() => window.print()}>Print report</button>
      </PageHeader>
      <div className="panel mb-3 no-print">
        <div className="row g-2 align-items-end">
          <div className="col-md-3"><label className="form-label">Report type</label>
            <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}><option value="daily">Daily (by month)</option><option value="monthly">Monthly (by year)</option></select></div>
          <div className="col-md-3"><label className="form-label">{type === 'daily' ? 'Month' : 'Year'}</label>
            {type === 'daily' ? <input className="form-control" type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
              : <input className="form-control" type="number" min="2000" max="2100" value={year} onChange={(e) => setYear(e.target.value)} />}</div>
        </div>
      </div>

      {!data ? <Loader /> : (
        <>
          <div className="row g-3 mb-3">
            <div className="col-md-4"><div className="stat"><div className="num">{data.totals.entries}</div><div className="lbl">Vehicles entered</div></div></div>
            <div className="col-md-4"><div className="stat"><div className="num">{data.totals.exits}</div><div className="lbl">Vehicles exited</div></div></div>
            <div className="col-md-4"><div className="stat gold"><div className="num">{money(data.totals.revenue)}</div><div className="lbl">Revenue</div></div></div>
          </div>
          {data.rows.length ? (
            <>
              <div className="panel mb-3" style={{ height: 300 }}>
                <ResponsiveContainer><BarChart data={data.rows}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="period" /><YAxis allowDecimals={false} /><Tooltip /><Legend />
                  <Bar dataKey="entries" name="Entries" fill="#2b3a4a" /><Bar dataKey="exits" name="Exits" fill="#f2b705" /></BarChart></ResponsiveContainer>
              </div>
              <div className="panel"><div className="table-responsive"><table className="table mb-0">
                <thead><tr><th>{type === 'daily' ? 'Date' : 'Month'}</th><th>Entries</th><th>Exits</th><th>Revenue</th></tr></thead>
                <tbody>{data.rows.map((r) => <tr key={r.period}><td>{r.period}</td><td>{r.entries}</td><td>{r.exits}</td><td>{money(r.revenue)}</td></tr>)}</tbody></table></div></div>
            </>
          ) : <div className="panel text-secondary">No parking activity in this period.</div>}
        </>
      )}
    </>
  );
}
