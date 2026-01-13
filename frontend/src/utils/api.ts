const API_URL = 'http://localhost:3000/api';

export async function apiRequest(endpoint: string, options: RequestInit = {}) {
    const token = localStorage.getItem('token');

    const config: RequestInit = {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
            ...options.headers
        }
    };

    const res = await fetch(`${API_URL}${endpoint}`, config);

    if (!res.ok) {
        const error = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(error.error || 'Request failed');
    }

    return res.json();
}

// Friends API
export const friendsApi = {
    getAll: () => apiRequest('/friends'),
    getRequests: () => apiRequest('/friends/requests'),
    search: (query: string) => apiRequest(`/friends/search?q=${encodeURIComponent(query)}`),
    sendRequest: (username: string) => apiRequest('/friends/request', {
        method: 'POST',
        body: JSON.stringify({ username })
    }),
    accept: (id: number) => apiRequest(`/friends/accept/${id}`, { method: 'POST' }),
    remove: (id: number) => apiRequest(`/friends/${id}`, { method: 'DELETE' })
};

// Clubs API
export const clubsApi = {
    getAll: () => apiRequest('/clubs'),
    getById: (id: number) => apiRequest(`/clubs/${id}`),
    getMembers: (id: number) => apiRequest(`/clubs/${id}/members`),
    getMemberships: () => apiRequest('/clubs/my/memberships'),
    getRequests: (id: number) => apiRequest(`/clubs/${id}/requests`),
    create: (name: string, description?: string) => apiRequest('/clubs', {
        method: 'POST',
        body: JSON.stringify({ name, description })
    }),
    join: (id: number) => apiRequest(`/clubs/${id}/join`, { method: 'POST' }),
    leave: (id: number) => apiRequest(`/clubs/${id}/leave`, { method: 'POST' }),
    acceptMember: (clubId: number, userId: number) =>
        apiRequest(`/clubs/${clubId}/accept/${userId}`, { method: 'POST' })
};

// Sessions API
export const sessionsApi = {
    getAll: () => apiRequest('/sessions'),
    getById: (id: number) => apiRequest(`/sessions/${id}`),
    getStats: (id: number) => apiRequest(`/sessions/${id}/stats`),
    getOverallStats: () => apiRequest('/sessions/stats/overall'),
    create: (name?: string) => apiRequest('/sessions', {
        method: 'POST',
        body: JSON.stringify({ name })
    }),
    end: (id: number) => apiRequest(`/sessions/${id}`, { method: 'PATCH' }),
    recordSpeed: (sessionId: number, speed: number, shotType?: string) =>
        apiRequest(`/sessions/${sessionId}/measurements`, {
            method: 'POST',
            body: JSON.stringify({ speed, shotType })
        })
};

// Leaderboard API
export const leaderboardApi = {
    get: (scope: 'GLOBAL' | 'FRIENDS' | 'CLUB' = 'GLOBAL', clubId?: number) => {
        let url = `/leaderboard?scope=${scope}`;
        if (clubId) url += `&clubId=${clubId}`;
        return apiRequest(url);
    }
};

// Users API
export const usersApi = {
    getProfile: () => apiRequest('/users/me'),
    updateProfile: (data: any) => apiRequest('/users/me', {
        method: 'PUT',
        body: JSON.stringify(data)
    }),
    deleteAccount: () => apiRequest('/users/me', { method: 'DELETE' })
};

// Admin API
export const adminApi = {
    getStats: () => apiRequest('/admin/stats'),
    getUsers: () => apiRequest('/admin/users'),
    getClubs: () => apiRequest('/admin/clubs'),
    deleteUser: (id: number) => apiRequest(`/admin/users/${id}`, { method: 'DELETE' }),
    deleteClub: (id: number) => apiRequest(`/admin/clubs/${id}`, { method: 'DELETE' }),
    updateRole: (id: number, role: string) => apiRequest(`/admin/users/${id}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role })
    })
};
