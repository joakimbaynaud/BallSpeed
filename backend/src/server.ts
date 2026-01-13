import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';

import authRoutes from './routes/auth';
import friendsRoutes from './routes/friends';
import clubsRoutes from './routes/clubs';
import sessionsRoutes from './routes/sessions';
import leaderboardRoutes from './routes/leaderboard';
import adminRoutes from './routes/admin';
import usersRoutes from './routes/users';

dotenv.config();

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/friends', friendsRoutes);
app.use('/api/clubs', clubsRoutes);
app.use('/api/sessions', sessionsRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// WebSocket for real-time speed sharing
interface SpeedRoom {
    code: string;
    clients: Set<WebSocket>;
}

const rooms: Map<string, SpeedRoom> = new Map();

function generateRoomCode(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

wss.on('connection', (ws: WebSocket) => {
    let currentRoom: string | null = null;

    ws.on('message', (data: Buffer) => {
        try {
            const message = JSON.parse(data.toString());

            switch (message.type) {
                case 'create_room': {
                    // Create a new room for sharing speeds
                    const code = generateRoomCode();
                    rooms.set(code, { code, clients: new Set([ws]) });
                    currentRoom = code;
                    ws.send(JSON.stringify({ type: 'room_created', code }));
                    break;
                }

                case 'join_room': {
                    // Join an existing room
                    const room = rooms.get(message.code);
                    if (room) {
                        room.clients.add(ws);
                        currentRoom = message.code;
                        ws.send(JSON.stringify({ type: 'room_joined', code: message.code }));
                    } else {
                        ws.send(JSON.stringify({ type: 'error', message: 'Room not found' }));
                    }
                    break;
                }

                case 'speed': {
                    // Broadcast speed to all clients in the room
                    if (currentRoom) {
                        const room = rooms.get(currentRoom);
                        if (room) {
                            const speedMessage = JSON.stringify({
                                type: 'speed',
                                speed: message.speed,
                                shotType: message.shotType || 'SERVE',
                                timestamp: new Date().toISOString()
                            });
                            room.clients.forEach(client => {
                                if (client !== ws && client.readyState === WebSocket.OPEN) {
                                    client.send(speedMessage);
                                }
                            });
                        }
                    }
                    break;
                }

                case 'leave_room': {
                    if (currentRoom) {
                        const room = rooms.get(currentRoom);
                        if (room) {
                            room.clients.delete(ws);
                            if (room.clients.size === 0) {
                                rooms.delete(currentRoom);
                            }
                        }
                        currentRoom = null;
                    }
                    break;
                }
            }
        } catch (error) {
            console.error('WebSocket message error:', error);
        }
    });

    ws.on('close', () => {
        // Clean up on disconnect
        if (currentRoom) {
            const room = rooms.get(currentRoom);
            if (room) {
                room.clients.delete(ws);
                if (room.clients.size === 0) {
                    rooms.delete(currentRoom);
                }
            }
        }
    });

    // Send welcome message
    ws.send(JSON.stringify({ type: 'connected', message: 'Connected to BallSpeed server' }));
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`🎾 BallSpeed server running on port ${PORT}`);
    console.log(`   HTTP:      http://localhost:${PORT}`);
    console.log(`   WebSocket: ws://localhost:${PORT}`);
});
