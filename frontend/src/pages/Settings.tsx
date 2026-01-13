import { useState, useEffect } from 'react';
import { usersApi } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Settings as SettingsIcon, Save, Trash2, AlertTriangle, User } from 'lucide-react';

export default function Settings() {
    const { logout, refreshUser } = useAuth();
    const [profile, setProfile] = useState({ username: '', email: '' });
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        try {
            const data = await usersApi.getProfile();
            setProfile({ username: data.username, email: data.email });
        } catch (err) {
            setError('Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await usersApi.updateProfile({ ...profile, ...(password ? { password } : {}) });
            await refreshUser(); // Refresh global auth state
            setMessage('Profile updated successfully');
            setPassword('');
            setTimeout(() => setMessage(''), 3000);
        } catch (err) {
            setError('Failed to update profile');
        }
    };

    const handleDeleteAccount = async () => {
        const confirmText = prompt('To confirm deletion, type "DELETE"');
        if (confirmText !== 'DELETE') return;

        if (!confirm('Are you absolutely sure? This will delete all your data permanently.')) return;

        try {
            await usersApi.deleteAccount();
            logout();
        } catch (err) {
            setError('Failed to delete account');
        }
    };

    if (loading) return <div className="loader"></div>;

    return (
        <div className="page container">
            <div className="page-header">
                <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <SettingsIcon size={32} /> Settings
                </h1>
                <p className="page-subtitle">Manage your account and preferences</p>
            </div>

            {message && <div className="toast toast-success">{message}</div>}
            {error && <div className="toast toast-error">{error}</div>}

            <div className="grid grid-2" style={{ alignItems: 'start' }}>
                {/* Profile Settings */}
                <div className="card">
                    <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <User size={20} /> Profile
                    </h3>
                    <form onSubmit={handleUpdate}>
                        <div className="form-group">
                            <label className="form-label">Username</label>
                            <input
                                type="text"
                                className="form-input"
                                value={profile.username}
                                onChange={e => setProfile({ ...profile, username: e.target.value })}
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Email</label>
                            <input
                                type="email"
                                className="form-input"
                                value={profile.email}
                                onChange={e => setProfile({ ...profile, email: e.target.value })}
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">New Password (optional)</label>
                            <input
                                type="password"
                                className="form-input"
                                placeholder="Leave blank to keep current"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                            />
                        </div>
                        <button type="submit" className="btn btn-primary btn-full">
                            <Save size={18} style={{ marginRight: '0.5rem' }} /> Save Changes
                        </button>
                    </form>
                </div>

                {/* Danger Zone */}
                <div className="card" style={{ border: '1px solid var(--color-danger)' }}>
                    <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-danger)' }}>
                        <AlertTriangle size={20} /> Danger Zone
                    </h3>
                    <p style={{ marginBottom: '1.5rem', color: 'var(--color-text-muted)' }}>
                        Once you delete your account, there is no going back. All your sessions, measurements, and club memberships will be permanently removed.
                    </p>
                    <button
                        className="btn btn-danger btn-full"
                        onClick={handleDeleteAccount}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                    >
                        <Trash2 size={18} /> Delete Account
                    </button>
                </div>
            </div>
        </div>
    );
}
