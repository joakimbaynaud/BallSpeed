import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Camera, Smartphone, Activity, Trophy, Users, Building, LogOut, Settings as SettingsIcon } from 'lucide-react';

export default function Navbar() {
    const { user, logout } = useAuth();

    if (!user) return null;

    return (
        <nav className="nav">
            <div className="nav-container">
                <Link to="/dashboard" className="nav-brand" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Activity /> BallSpeed
                </Link>

                <div className="nav-links">
                    {user.accountType === 'PLAYER' && (
                        <>
                            <Link to="/measure" className="btn btn-ghost btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                <Camera size={16} /> Measure
                            </Link>
                            <Link to="/receiver" className="btn btn-ghost btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                <Smartphone size={16} /> Receiver
                            </Link>
                            <Link to="/sessions" className="btn btn-ghost btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                <Activity size={16} /> Sessions
                            </Link>
                            <Link to="/leaderboard" className="btn btn-ghost btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                <Trophy size={16} /> Leaderboard
                            </Link>
                            <Link to="/friends" className="btn btn-ghost btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                <Users size={16} /> Friends
                            </Link>
                        </>
                    )}
                    <Link to="/clubs" className="btn btn-ghost btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Building size={16} /> Clubs
                    </Link>
                    {user.accountType === 'ADMIN' && (
                        <Link to="/admin" className="btn btn-ghost btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--color-primary)' }}>
                            <Trophy size={16} /> Admin
                        </Link>
                    )}
                    <Link to="/settings" className="btn btn-ghost btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <SettingsIcon size={16} /> Settings
                    </Link>
                    <button onClick={logout} className="btn btn-ghost btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <LogOut size={16} /> Logout
                    </button>
                </div>
            </div>
        </nav>
    );
}
