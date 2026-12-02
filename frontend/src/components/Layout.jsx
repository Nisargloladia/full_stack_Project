import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: '\u25A6' },
  { to: '/slots', label: 'Parking Slots', icon: '\u25A4' },
  { to: '/vehicles', label: 'Vehicle Registration', icon: '\u2692' },
  { to: '/entry', label: 'Parking Entry', icon: '\u21E5' },
  { to: '/parked', label: 'Currently Parked', icon: '\u25CF' },
  { to: '/exit', label: 'Vehicle Exit', icon: '\u21E4' },
  { to: '/payments', label: 'Payments', icon: '\u20B9', admin: true },
  { to: '/history', label: 'Parking History', icon: '\u29D6', admin: true },
  { to: '/reports', label: 'Reports', icon: '\u2593', admin: true },
  { to: '/users', label: 'Users', icon: '\u263A', admin: true },
  { to: '/profile', label: 'Profile', icon: '\u2699' },
];

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">ParkWise<small>Parking management</small></div>
        <nav>
          {NAV.filter((n) => !n.admin || isAdmin).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">{n.icon}</span>{n.label}
            </NavLink>
          ))}
        </nav>
        <button className="nav-item logout" onClick={() => { logout(); navigate('/login'); }}>
          <span className="nav-icon">{'\u23FB'}</span>Logout
        </button>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar">
          <button className="btn btn-outline-dark d-lg-none" onClick={() => setOpen(true)} aria-label="Open menu">{'\u2630'}</button>
          <div className="ms-auto text-end lh-sm">
            <div className="fw-semibold">{user?.name}</div>
            <span className={`badge ${isAdmin ? 'text-bg-dark' : 'text-bg-secondary'}`}>{isAdmin ? 'Admin' : 'Parking Staff'}</span>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
