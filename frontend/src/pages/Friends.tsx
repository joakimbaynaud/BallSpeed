import { useEffect, useState } from 'react';
import { friendsApi } from '../utils/api';

interface User {
    id: number;
    username: string;
    email: string;
}

interface FriendRequest {
    id: number;
    requester: User;
}

export default function Friends() {
    const [friends, setFriends] = useState<User[]>([]);
    const [requests, setRequests] = useState<FriendRequest[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'friends' | 'requests' | 'search'>('friends');
    const [message, setMessage] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [friendsData, requestsData] = await Promise.all([
                friendsApi.getAll(),
                friendsApi.getRequests()
            ]);
            setFriends(friendsData);
            setRequests(requestsData);
        } catch (error) {
            console.error('Failed to load friends:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        try {
            const results = await friendsApi.search(searchQuery);
            setSearchResults(results);
        } catch (error) {
            console.error('Search failed:', error);
        }
    };

    const sendRequest = async (username: string) => {
        try {
            await friendsApi.sendRequest(username);
            setMessage('Friend request sent!');
            setSearchResults(prev => prev.filter(u => u.username !== username));
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Failed to send request');
        }
    };

    const acceptRequest = async (id: number) => {
        try {
            await friendsApi.accept(id);
            loadData();
            setMessage('Friend request accepted!');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to accept request');
        }
    };

    const removeFriend = async (id: number) => {
        try {
            await friendsApi.remove(id);
            loadData();
            setMessage('Friend removed');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to remove friend');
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
                <h1 className="page-title">👥 Friends</h1>
                <p className="page-subtitle">Connect with other players</p>
            </div>

            {message && (
                <div className="toast toast-success animate-slide-in">{message}</div>
            )}

            <div className="tabs">
                <button
                    className={`tab ${activeTab === 'friends' ? 'active' : ''}`}
                    onClick={() => setActiveTab('friends')}
                >
                    Friends ({friends.length})
                </button>
                <button
                    className={`tab ${activeTab === 'requests' ? 'active' : ''}`}
                    onClick={() => setActiveTab('requests')}
                >
                    Requests ({requests.length})
                </button>
                <button
                    className={`tab ${activeTab === 'search' ? 'active' : ''}`}
                    onClick={() => setActiveTab('search')}
                >
                    Add Friend
                </button>
            </div>

            <div className="card">
                {activeTab === 'friends' && (
                    <>
                        {friends.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon">👋</div>
                                <p>No friends yet. Search for players to add!</p>
                            </div>
                        ) : (
                            <div className="list">
                                {friends.map(friend => (
                                    <div key={friend.id} className="list-item">
                                        <div className="list-item-info">
                                            <span className="list-item-title">{friend.username}</span>
                                            <span className="list-item-subtitle">{friend.email}</span>
                                        </div>
                                        <button className="btn btn-ghost btn-sm" onClick={() => removeFriend(friend.id)}>
                                            Remove
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {activeTab === 'requests' && (
                    <>
                        {requests.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon">📬</div>
                                <p>No pending friend requests</p>
                            </div>
                        ) : (
                            <div className="list">
                                {requests.map(req => (
                                    <div key={req.id} className="list-item">
                                        <div className="list-item-info">
                                            <span className="list-item-title">{req.requester.username}</span>
                                            <span className="list-item-subtitle">{req.requester.email}</span>
                                        </div>
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            <button className="btn btn-primary btn-sm" onClick={() => acceptRequest(req.id)}>
                                                Accept
                                            </button>
                                            <button className="btn btn-ghost btn-sm" onClick={() => removeFriend(req.id)}>
                                                Decline
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {activeTab === 'search' && (
                    <>
                        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem' }}>
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Search by username or email..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            />
                            <button className="btn btn-primary" onClick={handleSearch}>
                                Search
                            </button>
                        </div>

                        {searchResults.length > 0 ? (
                            <div className="list">
                                {searchResults.map(user => (
                                    <div key={user.id} className="list-item">
                                        <div className="list-item-info">
                                            <span className="list-item-title">{user.username}</span>
                                            <span className="list-item-subtitle">{user.email}</span>
                                        </div>
                                        <button className="btn btn-primary btn-sm" onClick={() => sendRequest(user.username)}>
                                            Add Friend
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="empty-state">
                                <div className="empty-state-icon">🔍</div>
                                <p>Search for players to add as friends</p>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
