import { useEffect, useState } from 'react';
import { leaderboardApi, clubsApi } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { Trophy, Users, Globe, Building } from 'lucide-react';

interface LeaderboardEntry {
    rank: number;
    username: string;
    userId: number;
    speed: number;
    date: string;
    shotType: string;
}

interface Club {
    id: number;
    name: string;
}

export default function Leaderboard() {
    const { user } = useAuth();
    const [scope, setScope] = useState<'GLOBAL' | 'FRIENDS' | 'CLUB'>('GLOBAL');
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [clubs, setClubs] = useState<Club[]>([]);
    const [selectedClubId, setSelectedClubId] = useState<number | null>(null);

    useEffect(() => {
        // Load clubs if user is member
        if (user) {
            clubsApi.getMemberships().then((memberships: any[]) => {
                setClubs(memberships.map(m => m.club));
                if (memberships.length > 0) setSelectedClubId(memberships[0].club.id);
            }).catch(console.error);
        }
    }, [user]);

    useEffect(() => {
        loadLeaderboard();
    }, [scope, selectedClubId]);

    const loadLeaderboard = async () => {
        try {
            setLoading(true);
            const data = await leaderboardApi.get(scope, selectedClubId || undefined);
            setLeaderboard(data);
        } catch (error) {
            console.error('Failed to load leaderboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const getRankIcon = (rank: number) => {
        switch (rank) {
            case 1: return <span style={{ fontSize: '1.5rem' }}>🥇</span>;
            case 2: return <span style={{ fontSize: '1.5rem' }}>🥈</span>;
            case 3: return <span style={{ fontSize: '1.5rem' }}>🥉</span>;
            default: return <span className="rank-circle">{rank}</span>;
        }
    };

    return (
        <div className="page container">
            <div className="page-header animate-slide-in">
                <h1 className="page-title">🏆 Leaderboard</h1>
                <p className="page-subtitle">See who has the fastest serve</p>
            </div>

            {/* Tabs */}
            <div className="tabs animate-slide-in" style={{ animationDelay: '0.1s', marginBottom: '1.5rem' }}>
                <button
                    className={`tab ${scope === 'GLOBAL' ? 'active' : ''}`}
                    onClick={() => setScope('GLOBAL')}
                >
                    <Globe size={18} style={{ marginRight: '0.5rem' }} /> Global
                </button>
                <button
                    className={`tab ${scope === 'FRIENDS' ? 'active' : ''}`}
                    onClick={() => setScope('FRIENDS')}
                >
                    <Users size={18} style={{ marginRight: '0.5rem' }} /> Friends
                </button>
                <button
                    className={`tab ${scope === 'CLUB' ? 'active' : ''}`}
                    onClick={() => setScope('CLUB')}
                    disabled={clubs.length === 0}
                >
                    <Building size={18} style={{ marginRight: '0.5rem' }} /> Club
                </button>
            </div>

            {/* Club Selector */}
            {scope === 'CLUB' && clubs.length > 0 && (
                <div style={{ marginBottom: '1.5rem' }}>
                    <select
                        value={selectedClubId || ''}
                        onChange={(e) => setSelectedClubId(Number(e.target.value))}
                        className="input"
                        style={{ maxWidth: '300px' }}
                    >
                        {clubs.map(club => (
                            <option key={club.id} value={club.id}>{club.name}</option>
                        ))}
                    </select>
                </div>
            )}

            {/* Leaderboard List */}
            <div className="card animate-slide-in" style={{ animationDelay: '0.2s', padding: 0, overflow: 'hidden' }}>
                {loading ? (
                    <div style={{ padding: '2rem', textAlign: 'center' }}>
                        <div className="loader"></div>
                    </div>
                ) : leaderboard.length === 0 ? (
                    <div className="empty-state">
                        <Trophy size={48} style={{ opacity: 0.5, marginBottom: '1rem' }} />
                        <p>No records found yet</p>
                    </div>
                ) : (
                    <div className="table-container">
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left' }}>
                                    <th style={{ padding: '1rem' }}>Rank</th>
                                    <th style={{ padding: '1rem' }}>Player</th>
                                    <th style={{ padding: '1rem' }}>Speed</th>
                                    <th style={{ padding: '1rem' }}>Shot</th>
                                    <th style={{ padding: '1rem' }}>Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {leaderboard.map((entry, index) => (
                                    <motion.tr
                                        key={index}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                        style={{
                                            borderBottom: '1px solid var(--color-border)',
                                            backgroundColor: entry.userId === user?.id ? 'rgba(var(--color-primary-rgb), 0.1)' : 'transparent'
                                        }}
                                    >
                                        <td style={{ padding: '1rem', textAlign: 'center', width: '60px' }}>
                                            {getRankIcon(entry.rank)}
                                        </td>
                                        <td style={{ padding: '1rem', fontWeight: 500 }}>
                                            {entry.username}
                                            {entry.userId === user?.id && <span className="badge badge-primary" style={{ marginLeft: '0.5rem', fontSize: '0.7rem' }}>YOU</span>}
                                        </td>
                                        <td style={{ padding: '1rem', fontWeight: 700, color: 'var(--color-primary)', fontSize: '1.2rem' }}>
                                            {entry.speed.toFixed(1)} <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--color-text-muted)' }}>km/h</span>
                                        </td>
                                        <td style={{ padding: '1rem' }}>
                                            <span className="badge">{entry.shotType}</span>
                                        </td>
                                        <td style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                                            {new Date(entry.date).toLocaleDateString()}
                                        </td>
                                    </motion.tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
