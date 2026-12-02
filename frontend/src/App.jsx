import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ParkingSlots from './pages/ParkingSlots.jsx';
import VehicleRegistration from './pages/VehicleRegistration.jsx';
import ParkingEntry from './pages/ParkingEntry.jsx';
import CurrentlyParked from './pages/CurrentlyParked.jsx';
import VehicleExit from './pages/VehicleExit.jsx';
import Payments from './pages/Payments.jsx';
import ParkingHistory from './pages/ParkingHistory.jsx';
import Reports from './pages/Reports.jsx';
import Users from './pages/Users.jsx';
import Profile from './pages/Profile.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="slots" element={<ParkingSlots />} />
        <Route path="vehicles" element={<VehicleRegistration />} />
        <Route path="entry" element={<ParkingEntry />} />
        <Route path="parked" element={<CurrentlyParked />} />
        <Route path="exit" element={<VehicleExit />} />
        <Route path="payments" element={<ProtectedRoute admin><Payments /></ProtectedRoute>} />
        <Route path="history" element={<ProtectedRoute admin><ParkingHistory /></ProtectedRoute>} />
        <Route path="reports" element={<ProtectedRoute admin><Reports /></ProtectedRoute>} />
        <Route path="users" element={<ProtectedRoute admin><Users /></ProtectedRoute>} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
