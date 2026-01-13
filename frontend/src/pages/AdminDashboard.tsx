import { useEffect, useState } from 'react';
import { adminApi } from '../utils/api';
import { Shield, Users, Activity, Trash2, Edit, Building } from 'lucide-react';

interface SystemStats {
    users: number;
    sessions: number;
    measurements: number;
    clubs: number;
}

interface User {
    id: number;
    username: string;
    email: string;
    accountType: string;
    createdAt: string;
    _count: {
        sessions: number;
        ownedClubs: number;
    };
}

interface Club {
    id: number;
    name: string;
    description: string;
    createdAt: string;
    owner: {
        username: string;
        email: string;
    };
    _count: {
        memberships: number;
    };
}

export default function AdminDashboard() {
    const [stats, setStats] = useState<SystemStats | null>(null);
    const [users, setUsers] = useState<User[]>([]);
    const [clubs, setClubs] = useState<Club[]>([]);
    const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'clubs'>('overview');
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');

    useEffect(() => {
        loadData();
    }, [activeTab]);

    const loadData = async () => {
        try {
            if (activeTab === 'overview') {
                const data = await adminApi.getStats();
                setStats(data);
            } else if (activeTab === 'users') {
                const data = await adminApi.getUsers();
                setUsers(data);
            } else if (activeTab === 'clubs') {
                const data = await adminApi.getClubs();
                setClubs(data);
            }
        } catch (error) {
            console.error('Failed to load admin data:', error);
        } finally {
            setLoading(false);
        }
    };

    const deleteUser = async (id: number) => {
        if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;
        try {
            await adminApi.deleteUser(id);
            setMessage('User deleted successfully');
            setUsers(users.filter(u => u.id !== id));
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to delete user');
        }
    };

    const deleteClub = async (id: number) => {
        if (!confirm('Are you sure you want to delete this club? This action cannot be undone.')) return;
        try {
            await adminApi.deleteClub(id);
            setMessage('Club deleted successfully');
            setClubs(clubs.filter(c => c.id !== id));
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to delete club');
        }
    };

    const promoteUser = async (user: User) => {
        const newRole = user.accountType === 'ADMIN' ? 'PLAYER' : 'ADMIN';
        if (!confirm(`Are you sure you want to change ${user.username}'s role to ${newRole}?`)) return;
        try {
            await adminApi.updateRole(user.id, newRole);
            setMessage(`User role updated to ${newRole}`);
            setUsers(users.map(u => u.id === user.id ? { ...u, accountType: newRole } : u));
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to update role');
        }
    };

    if (loading && !stats && !users.length && !clubs.length) {
        return (
            <div className="page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <div className="loader"></div>
            </div>
        );
    }

    return (
        <div className="page container">
            <div className="page-header">
                <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Shield size={32} /> Admin Dashboard
                </h1>
                <p className="page-subtitle">System overview and management</p>
            </div>

            {message && (
                <div className="toast toast-success">{message}</div>
            )}

            <div className="tabs">
                <button
                    className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('overview')}
                >
                    Overview
                </button>
                <button
                    className={`tab ${activeTab === 'users' ? 'active' : ''}`}
                    onClick={() => setActiveTab('users')}
                >
                    Users
                </button>
                <button
                    className={`tab ${activeTab === 'clubs' ? 'active' : ''}`}
                    onClick={() => setActiveTab('clubs')}
                >
                    Clubs
                </button>
            </div>

            {activeTab === 'overview' && stats && (
                <div className="stats-grid">
                    <div className="stat-card card">
                        <div className="stat-value">{stats.users}</div>
                        <div className="stat-label">Total Users</div>
                        <Users size={24} style={{ marginTop: '0.5rem', opacity: 0.5 }} />
                    </div>
                    <div className="stat-card card">
                        <div className="stat-value">{stats.sessions}</div>
                        <div className="stat-label">Total Sessions</div>
                        <Activity size={24} style={{ marginTop: '0.5rem', opacity: 0.5 }} />
                    </div>
                    <div className="stat-card card">
                        <div className="stat-value">{stats.measurements}</div>
                        <div className="stat-label">Measurements</div>
                    </div>
                    <div className="stat-card card">
                        <div className="stat-value">{stats.clubs}</div>
                        <div className="stat-label">Clubs</div>
                        <Building size={24} style={{ marginTop: '0.5rem', opacity: 0.5 }} />
                    </div>
                </div>
            )}

            {activeTab === 'users' && (
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div className="table-container">
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left' }}>
                                    <th style={{ padding: '1rem' }}>User</th>
                                    <th style={{ padding: '1rem' }}>Role</th>
                                    <th style={{ padding: '1rem' }}>Joined</th>
                                    <th style={{ padding: '1rem' }}>Stats</th>
                                    <th style={{ padding: '1rem', textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(u => (
                                    <tr key={u.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                        <td style={{ padding: '1rem' }}>
                                            <div style={{ fontWeight: 500 }}>{u.username}</div>
                                            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{u.email}</div>
                                        </td>
                                        <td style={{ padding: '1rem' }}>
                                            <span className={`badge ${u.accountType === 'ADMIN' ? 'badge-primary' : ''}`}>
                                                {u.accountType}
                                            </span>
                                        </td>
                                        <td style={{ padding: '1rem', color: 'var(--color-text-muted)' }}>
                                            {new Date(u.createdAt).toLocaleDateString()}
                                        </td>
                                        <td style={{ padding: '1rem', fontSize: '0.9rem' }}>
                                            <div>{u._count.sessions} sessions</div>
                                            <div>{u._count.ownedClubs} clubs</div>
                                        </td>
                                        <td style={{ padding: '1rem', textAlign: 'right' }}>
                                            <button
                                                className="btn btn-ghost btn-sm"
                                                onClick={() => promoteUser(u)}
                                                title={u.accountType === 'ADMIN' ? "Revoke Admin" : "Promote to Admin"}
                                            >
                                                <Edit size={16} />
                                            </button>
                                            <button
                                                className="btn btn-ghost btn-sm"
                                                style={{ color: 'var(--color-danger)' }}
                                                onClick={() => deleteUser(u.id)}
                                                title="Delete User"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'clubs' && (
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div className="table-container">
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left' }}>
                                    <th style={{ padding: '1rem' }}>Club Name</th>
                                    <th style={{ padding: '1rem' }}>Owner</th>
                                    <th style={{ padding: '1rem' }}>Created</th>
                                    <th style={{ padding: '1rem' }}>Members</th>
                                    <th style={{ padding: '1rem', textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {clubs.map(c => (
                                    <tr key={c.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                        <td style={{ padding: '1rem' }}>
                                            <div style={{ fontWeight: 500 }}>{c.name}</div>
                                            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{c.description}</div>
                                        </td>
                                        <td style={{ padding: '1rem' }}>
                                            <div>{c.owner.username}</div>
                                            <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>{c.owner.email}</div>
                                        </td>
                                        <td style={{ padding: '1rem', color: 'var(--color-text-muted)' }}>
                                            {new Date(c.createdAt).toLocaleDateString()}
                                        </td>
                                        <td style={{ padding: '1rem' }}>
                                            {c._count.memberships}
                                        </td>
                                        <td style={{ padding: '1rem', textAlign: 'right' }}>
                                            <button
                                                className="btn btn-ghost btn-sm"
                                                style={{ color: 'var(--color-danger)' }}
                                                onClick={() => deleteClub(c.id)}
                                                title="Delete Club"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
