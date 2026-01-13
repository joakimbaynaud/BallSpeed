import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { clubsApi } from '../utils/api';
import { Building, Users, Search } from 'lucide-react';

interface Club {
    id: number;
    name: string;
    description?: string;
    owner: { id: number; username: string };
    _count?: { memberships: number };
}

interface MemberStats {
    id: number;
    username: string;
    email: string;
    role: string;
    joinedAt: string;
    stats: {
        totalSessions: number;
        totalMeasurements: number;
        avgSpeed: number;
        maxSpeed: number;
    };
}

interface MembershipRequest {
    id: number;
    user: { id: number; username: string; email: string };
}

export default function Clubs() {
    const { user } = useAuth();
    const [clubs, setClubs] = useState<Club[]>([]);
    const [myClubs, setMyClubs] = useState<Club[]>([]);
    const [ownedClub, setOwnedClub] = useState<Club | null>(null);
    const [members, setMembers] = useState<MemberStats[]>([]);
    const [requests, setRequests] = useState<MembershipRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'browse' | 'my' | 'manage'>('browse');
    const [showCreate, setShowCreate] = useState(false);
    const [newClubName, setNewClubName] = useState('');
    const [newClubDesc, setNewClubDesc] = useState('');
    const [message, setMessage] = useState('');

    useEffect(() => {
        loadData();
    }, [user]);

    const loadData = async () => {
        try {
            const clubsData = await clubsApi.getAll();
            setClubs(clubsData);

            if (user?.accountType === 'PLAYER') {
                const memberships = await clubsApi.getMemberships();
                setMyClubs(memberships);
            } else {
                // Club owner - find the club they own
                const owned = clubsData.find((c: Club) => c.owner.id === user?.id);
                if (owned) {
                    setOwnedClub(owned);
                    const [membersData, requestsData] = await Promise.all([
                        clubsApi.getMembers(owned.id),
                        clubsApi.getRequests(owned.id)
                    ]);
                    setMembers(membersData);
                    setRequests(requestsData);
                    setActiveTab('manage');
                }
            }
        } catch (error) {
            console.error('Failed to load clubs:', error);
        } finally {
            setLoading(false);
        }
    };

    const createClub = async () => {
        try {
            await clubsApi.create(newClubName, newClubDesc);
            setMessage('Club created successfully!');
            setShowCreate(false);
            setNewClubName('');
            setNewClubDesc('');
            loadData();
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Failed to create club');
        }
    };

    const joinClub = async (id: number) => {
        try {
            await clubsApi.join(id);
            setMessage('Join request sent!');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Failed to join club');
        }
    };

    const leaveClub = async (id: number) => {
        try {
            await clubsApi.leave(id);
            setMessage('Left club successfully');
            loadData();
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to leave club');
        }
    };

    const acceptMember = async (userId: number) => {
        if (!ownedClub) return;
        try {
            await clubsApi.acceptMember(ownedClub.id, userId);
            setMessage('Member accepted!');
            loadData();
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to accept member');
        }
    };

    if (loading) {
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
                    <Building size={32} /> Clubs
                </h1>
                <p className="page-subtitle">
                    {user?.accountType === 'CLUB' ? 'Manage your club' : 'Join or browse tennis clubs'}
                </p>
            </div>

            {message && (
                <div className="toast toast-success animate-slide-in">{message}</div>
            )}

            {user?.accountType === 'PLAYER' && (
                <div className="tabs">
                    <button
                        className={`tab ${activeTab === 'browse' ? 'active' : ''}`}
                        onClick={() => setActiveTab('browse')}
                    >
                        Browse Clubs
                    </button>
                    <button
                        className={`tab ${activeTab === 'my' ? 'active' : ''}`}
                        onClick={() => setActiveTab('my')}
                    >
                        My Clubs ({myClubs.length})
                    </button>
                </div>
            )}

            {/* Create Club Modal */}
            {showCreate && (
                <div className="card" style={{ marginBottom: '1.5rem' }}>
                    <h3 style={{ marginBottom: '1rem' }}>Create New Club</h3>
                    <div className="form-group">
                        <label className="form-label">Club Name</label>
                        <input
                            type="text"
                            className="form-input"
                            value={newClubName}
                            onChange={(e) => setNewClubName(e.target.value)}
                            placeholder="Enter club name"
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Description (optional)</label>
                        <input
                            type="text"
                            className="form-input"
                            value={newClubDesc}
                            onChange={(e) => setNewClubDesc(e.target.value)}
                            placeholder="Describe your club"
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button className="btn btn-primary" onClick={createClub}>Create Club</button>
                        <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                    </div>
                </div>
            )}

            <div className="card">
                {/* Browse Clubs */}
                {(activeTab === 'browse' && user?.accountType === 'PLAYER') && (
                    <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                            <h3>All Clubs</h3>
                            <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
                                + Create Club
                            </button>
                        </div>
                        {clubs.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Building size={64} style={{ opacity: 0.5 }} /></div>
                                <p>No clubs yet. Create the first one!</p>
                            </div>
                        ) : (
                            <div className="list">
                                {clubs.map(club => (
                                    <div key={club.id} className="list-item">
                                        <div className="list-item-info">
                                            <span className="list-item-title">{club.name}</span>
                                            <span className="list-item-subtitle">
                                                {club.description || 'No description'} • {club._count?.memberships || 0} members
                                            </span>
                                        </div>
                                        {!myClubs.find(c => c.id === club.id) && (
                                            <button className="btn btn-primary btn-sm" onClick={() => joinClub(club.id)}>
                                                Join
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {/* My Clubs */}
                {(activeTab === 'my' && user?.accountType === 'PLAYER') && (
                    <>
                        {myClubs.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Search size={64} style={{ opacity: 0.5 }} /></div>
                                <p>You haven't joined any clubs yet</p>
                            </div>
                        ) : (
                            <div className="list">
                                {myClubs.map(club => (
                                    <div key={club.id} className="list-item">
                                        <div className="list-item-info">
                                            <span className="list-item-title">{club.name}</span>
                                            <span className="list-item-subtitle">Owner: {club.owner.username}</span>
                                        </div>
                                        <button className="btn btn-ghost btn-sm" onClick={() => leaveClub(club.id)}>
                                            Leave
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {/* Club Owner View */}
                {(user?.accountType === 'CLUB' || activeTab === 'manage') && ownedClub && (
                    <>
                        <h3 style={{ marginBottom: '1rem' }}>
                            {ownedClub.name}
                            <span className="badge badge-primary" style={{ marginLeft: '0.75rem' }}>Owner</span>
                        </h3>

                        {requests.length > 0 && (
                            <div style={{ marginBottom: '1.5rem' }}>
                                <h4 style={{ marginBottom: '0.75rem' }}>Pending Requests ({requests.length})</h4>
                                <div className="list">
                                    {requests.map(req => (
                                        <div key={req.id} className="list-item">
                                            <div className="list-item-info">
                                                <span className="list-item-title">{req.user.username}</span>
                                                <span className="list-item-subtitle">{req.user.email}</span>
                                            </div>
                                            <button className="btn btn-primary btn-sm" onClick={() => acceptMember(req.user.id)}>
                                                Accept
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <h4 style={{ marginBottom: '0.75rem' }}>Members ({members.length})</h4>
                        {members.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Users size={64} style={{ opacity: 0.5 }} /></div>
                                <p>No members yet</p>
                            </div>
                        ) : (
                            <div className="list">
                                {members.map(member => (
                                    <div key={member.id} className="list-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                                            <div className="list-item-info">
                                                <span className="list-item-title">{member.username}</span>
                                                <span className="list-item-subtitle">{member.email}</span>
                                            </div>
                                            <span className="badge">{member.role}</span>
                                        </div>
                                        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '1.25rem', fontWeight: '600' }}>{member.stats.totalSessions}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Sessions</div>
                                            </div>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '1.25rem', fontWeight: '600' }}>{member.stats.totalMeasurements}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Measurements</div>
                                            </div>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '1.25rem', fontWeight: '600' }}>{member.stats.avgSpeed.toFixed(1)}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Avg km/h</div>
                                            </div>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '1.25rem', fontWeight: '600', color: 'var(--color-secondary)' }}>
                                                    {member.stats.maxSpeed.toFixed(1)}
                                                </div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Max km/h</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
