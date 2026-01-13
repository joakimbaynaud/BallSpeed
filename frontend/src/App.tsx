import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Friends from './pages/Friends';
import Clubs from './pages/Clubs';
import SpeedMeasure from './pages/SpeedMeasure';
import SpeedReceiver from './pages/SpeedReceiver';
import Sessions from './pages/Sessions';
import Leaderboard from './pages/Leaderboard';
import AdminDashboard from './pages/AdminDashboard';
import Settings from './pages/Settings';
import './index.css';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div className="loader"></div>
      </div>
    );
  }

  return user ? <>{children}</> : <Navigate to="/login" />;
}

function PlayerRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  if (user?.accountType !== 'PLAYER') {
    return <Navigate to="/dashboard" />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div className="loader"></div>
      </div>
    );
  }

  return (
    <>
      {user && <Navbar />}
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
        <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/friends" element={<ProtectedRoute><PlayerRoute><Friends /></PlayerRoute></ProtectedRoute>} />
        <Route path="/clubs" element={<ProtectedRoute><Clubs /></ProtectedRoute>} />
        <Route path="/measure" element={<ProtectedRoute><PlayerRoute><SpeedMeasure /></PlayerRoute></ProtectedRoute>} />
        <Route path="/receiver" element={<ProtectedRoute><PlayerRoute><SpeedReceiver /></PlayerRoute></ProtectedRoute>} />
        <Route path="/sessions" element={<ProtectedRoute><PlayerRoute><Sessions /></PlayerRoute></ProtectedRoute>} />
        <Route path="/sessions/:id" element={<ProtectedRoute><PlayerRoute><Sessions /></PlayerRoute></ProtectedRoute>} />
        <Route path="/leaderboard" element={<ProtectedRoute><PlayerRoute><Leaderboard /></PlayerRoute></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
