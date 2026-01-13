import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [accountType, setAccountType] = useState<'PLAYER' | 'CLUB'>('PLAYER');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await register(email, password, username, accountType);
            navigate('/dashboard');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card card animate-slide-in">
                <div className="auth-header">
                    <div className="auth-logo">🎾</div>
                    <h1>Join BallSpeed</h1>
                    <p className="page-subtitle">Create your account</p>
                </div>

                <form onSubmit={handleSubmit}>
                    {error && (
                        <div className="toast toast-error" style={{ position: 'relative', bottom: 0, left: 0, transform: 'none', marginBottom: '1rem' }}>
                            {error}
                        </div>
                    )}

                    <div className="tabs">
                        <button
                            type="button"
                            className={`tab ${accountType === 'PLAYER' ? 'active' : ''}`}
                            onClick={() => setAccountType('PLAYER')}
                        >
                            🏃 Player
                        </button>
                        <button
                            type="button"
                            className={`tab ${accountType === 'CLUB' ? 'active' : ''}`}
                            onClick={() => setAccountType('CLUB')}
                        >
                            🏢 Club
                        </button>
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="username">Username</label>
                        <input
                            id="username"
                            type="text"
                            className="form-input"
                            placeholder={accountType === 'CLUB' ? 'Club name' : 'Your username'}
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="email">Email</label>
                        <input
                            id="email"
                            type="email"
                            className="form-input"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="password">Password</label>
                        <input
                            id="password"
                            type="password"
                            className="form-input"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={6}
                        />
                    </div>

                    <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
                        {loading ? 'Creating account...' : `Create ${accountType === 'CLUB' ? 'Club' : 'Player'} Account`}
                    </button>
                </form>

                <div className="auth-footer">
                    Already have an account? <Link to="/login">Sign in</Link>
                </div>
            </div>
        </div>
    );
}
