import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Activity, TrendingUp, ClipboardList, Trophy, ArrowLeft } from 'lucide-react';
import { SpeedDistributionChart, SpeedProgressionChart } from '../components/StatsChart';
import { sessionsApi } from '../utils/api';

interface Session {
    id: number;
    name: string;
    startTime: string;
    endTime: string | null;
    _count?: { measurements: number };
    measurements?: Array<{
        id: number;
        speed: number;
        shotType: string;
        timestamp: string;
    }>;
}

interface SessionStats {
    sessionId: number;
    name: string;
    startTime: string;
    endTime: string | null;
    totalMeasurements: number;
    avgSpeed: number;
    maxSpeed: number;
    minSpeed: number;
    byType: Record<string, { count: number; avg: number; max: number }>;
}

export default function Sessions() {
    const { id } = useParams<{ id: string }>();
    const [sessions, setSessions] = useState<Session[]>([]);
    const [selectedSession, setSelectedSession] = useState<Session | null>(null);
    const [stats, setStats] = useState<SessionStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            loadSessionDetails(parseInt(id));
        } else {
            loadSessions();
        }
    }, [id]);

    const loadSessions = async () => {
        try {
            const data = await sessionsApi.getAll();
            setSessions(data);
        } catch (error) {
            console.error('Failed to load sessions:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadSessionDetails = async (sessionId: number) => {
        try {
            const [sessionData, statsData] = await Promise.all([
                sessionsApi.getById(sessionId),
                sessionsApi.getStats(sessionId)
            ]);
            setSelectedSession(sessionData);
            setStats(statsData);
        } catch (error) {
            console.error('Failed to load session:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <div className="loader"></div>
            </div>
        );
    }

    // Session details view
    if (id && selectedSession && stats) {
        return (
            <div className="page container">
                <div className="page-header">
                    <Link to="/sessions" className="btn btn-ghost" style={{ marginBottom: '0.5rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                        <ArrowLeft size={16} /> Back to Sessions
                    </Link>
                    <h1 className="page-title">{selectedSession.name}</h1>
                    <p className="page-subtitle">
                        {new Date(selectedSession.startTime).toLocaleString()}
                        {selectedSession.endTime && ` – ${new Date(selectedSession.endTime).toLocaleTimeString()}`}
                    </p>
                </div>

                {/* Stats */}
                <div className="card" style={{ marginBottom: '1.5rem' }}>
                    <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Activity className="text-primary" /> Session Statistics
                    </h3>
                    <div className="stats-grid">
                        <div className="stat-card card">
                            <div className="stat-value">{stats.totalMeasurements}</div>
                            <div className="stat-label">Measurements</div>
                        </div>
                        <div className="stat-card card">
                            <div className="stat-value">{stats.avgSpeed.toFixed(1)}</div>
                            <div className="stat-label">Avg (km/h)</div>
                        </div>
                        <div className="stat-card card">
                            <div className="stat-value" style={{ color: 'var(--color-secondary)' }}>
                                {stats.maxSpeed.toFixed(1)}
                            </div>
                            <div className="stat-label">Max (km/h)</div>
                        </div>
                        <div className="stat-card card">
                            <div className="stat-value">{stats.minSpeed.toFixed(1)}</div>
                            <div className="stat-label">Min (km/h)</div>
                        </div>
                    </div>
                </div>

                {/* Charts */}
                {selectedSession.measurements && selectedSession.measurements.length > 0 && (
                    <div className="grid grid-2" style={{ marginBottom: '1.5rem' }}>
                        <div className="card">
                            <h3 style={{ marginBottom: '1rem' }}>Speed Distribution</h3>
                            <SpeedDistributionChart
                                data={Object.entries(stats.byType).map(([range, data]) => ({ range, count: data.count }))}
                            />
                        </div>
                        <div className="card">
                            <h3 style={{ marginBottom: '1rem' }}>Session Progression</h3>
                            <SpeedProgressionChart
                                data={selectedSession.measurements.map((m, i) => ({
                                    id: m.id,
                                    date: m.timestamp,
                                    speed: m.speed,
                                    name: `#${i + 1}`
                                }))}
                            />
                        </div>
                    </div>
                )}

                {/* By Type */}
                {Object.keys(stats.byType).length > 0 && (
                    <div className="card" style={{ marginBottom: '1.5rem' }}>
                        <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <TrendingUp className="text-primary" /> By Shot Type
                        </h3>
                        <div className="list">
                            {Object.entries(stats.byType).map(([type, data]) => (
                                <div key={type} className="list-item">
                                    <div className="list-item-info">
                                        <span className="list-item-title">{type}</span>
                                        <span className="list-item-subtitle">{data.count} shots</span>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontWeight: '600' }}>{data.avg.toFixed(1)} avg</div>
                                        <div style={{ fontSize: '0.875rem', color: 'var(--color-secondary)' }}>
                                            {data.max.toFixed(1)} max
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Measurements */}
                {selectedSession.measurements && selectedSession.measurements.length > 0 && (
                    <div className="card">
                        <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <ClipboardList className="text-primary" /> All Measurements
                        </h3>
                        <div className="list">
                            {selectedSession.measurements.map((m, index) => (
                                <div key={m.id} className="list-item">
                                    <div className="list-item-info">
                                        <span className="list-item-title">
                                            {m.speed.toFixed(1)} km/h
                                            {index === 0 && <span className="badge badge-success" style={{ marginLeft: '0.5rem' }}>Latest</span>}
                                        </span>
                                        <span className="list-item-subtitle">
                                            {m.shotType} • {new Date(m.timestamp).toLocaleTimeString()}
                                        </span>
                                    </div>
                                    {m.speed === stats.maxSpeed && (
                                        <span className="badge badge-warning" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                            <Trophy size={12} /> Max
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // Sessions list view
    return (
        <div className="page container">
            <div className="page-header animate-slide-in">
                <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Activity size={32} /> Training Sessions
                </h1>
                <p className="page-subtitle">View your training history and statistics</p>
            </div>

            <div className="card animate-slide-in" style={{ animationDelay: '0.1s' }}>
                {sessions.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon"><Activity size={64} style={{ opacity: 0.5 }} /></div>
                        <p>No sessions yet</p>
                        <Link to="/measure" className="btn btn-primary" style={{ marginTop: '1rem' }}>
                            Start Measuring
                        </Link>
                    </div>
                ) : (
                    <div className="list">
                        {sessions.map(session => (
                            <Link
                                key={session.id}
                                to={`/sessions/${session.id}`}
                                className="list-item"
                                style={{ textDecoration: 'none' }}
                            >
                                <div className="list-item-info">
                                    <span className="list-item-title">{session.name}</span>
                                    <span className="list-item-subtitle">
                                        {new Date(session.startTime).toLocaleDateString()} • {session._count?.measurements || 0} measurements
                                    </span>
                                </div>
                                <span style={{ color: 'var(--color-text-muted)' }}>→</span>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
