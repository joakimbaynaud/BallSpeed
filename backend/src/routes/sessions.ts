import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, AuthRequest, playerOnly } from '../middleware/auth';
import 'dotenv/config';

const router = Router();
const prisma = new PrismaClient();

// Start a new session
router.post('/', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const { name } = req.body;

        const session = await prisma.session.create({
            data: {
                userId: req.userId!,
                name: name || `Session ${new Date().toLocaleDateString()}`
            }
        });

        res.status(201).json(session);
    } catch (error) {
        console.error('Create session error:', error);
        res.status(500).json({ error: 'Failed to create session' });
    }
});

// Get all sessions for current user
router.get('/', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const sessions = await prisma.session.findMany({
            where: { userId: req.userId },
            include: {
                _count: { select: { measurements: true } }
            },
            orderBy: { startTime: 'desc' }
        });

        res.json(sessions);
    } catch (error) {
        console.error('Get sessions error:', error);
        res.status(500).json({ error: 'Failed to get sessions' });
    }
});

// Get session by ID
router.get('/:id', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const sessionId = parseInt(req.params.id);

        const session = await prisma.session.findFirst({
            where: { id: sessionId, userId: req.userId },
            include: {
                measurements: {
                    orderBy: { timestamp: 'desc' }
                }
            }
        });

        if (!session) {
            res.status(404).json({ error: 'Session not found' });
            return;
        }

        res.json(session);
    } catch (error) {
        console.error('Get session error:', error);
        res.status(500).json({ error: 'Failed to get session' });
    }
});

// Get session statistics
router.get('/:id/stats', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const sessionId = parseInt(req.params.id);

        const session = await prisma.session.findFirst({
            where: { id: sessionId, userId: req.userId },
            include: {
                measurements: true
            }
        });

        if (!session) {
            res.status(404).json({ error: 'Session not found' });
            return;
        }

        const speeds = session.measurements.map(m => m.speed);

        const stats = {
            sessionId: session.id,
            name: session.name,
            startTime: session.startTime,
            endTime: session.endTime,
            totalMeasurements: speeds.length,
            avgSpeed: speeds.length > 0 ? speeds.reduce((a, b) => a + b, 0) / speeds.length : 0,
            maxSpeed: speeds.length > 0 ? Math.max(...speeds) : 0,
            minSpeed: speeds.length > 0 ? Math.min(...speeds) : 0,
            byType: {} as Record<string, { count: number; avg: number; max: number }>
        };

        // Group by shot type
        const byType: Record<string, number[]> = {};
        session.measurements.forEach(m => {
            if (!byType[m.shotType]) byType[m.shotType] = [];
            byType[m.shotType].push(m.speed);
        });

        for (const [type, typeSpeeds] of Object.entries(byType)) {
            stats.byType[type] = {
                count: typeSpeeds.length,
                avg: typeSpeeds.reduce((a, b) => a + b, 0) / typeSpeeds.length,
                max: Math.max(...typeSpeeds)
            };
        }

        res.json(stats);
    } catch (error) {
        console.error('Get session stats error:', error);
        res.status(500).json({ error: 'Failed to get session stats' });
    }
});

// End session
router.patch('/:id', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const sessionId = parseInt(req.params.id);

        const session = await prisma.session.findFirst({
            where: { id: sessionId, userId: req.userId }
        });

        if (!session) {
            res.status(404).json({ error: 'Session not found' });
            return;
        }

        const updatedSession = await prisma.session.update({
            where: { id: sessionId },
            data: { endTime: new Date() }
        });

        res.json(updatedSession);
    } catch (error) {
        console.error('Update session error:', error);
        res.status(500).json({ error: 'Failed to update session' });
    }
});

// Record speed measurement
router.post('/:id/measurements', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const sessionId = parseInt(req.params.id);
        const { speed, shotType = 'SERVE' } = req.body;

        if (typeof speed !== 'number' || speed < 0) {
            res.status(400).json({ error: 'Valid speed is required' });
            return;
        }

        const session = await prisma.session.findFirst({
            where: { id: sessionId, userId: req.userId }
        });

        if (!session) {
            res.status(404).json({ error: 'Session not found' });
            return;
        }

        const measurement = await prisma.speedMeasurement.create({
            data: {
                sessionId,
                speed,
                shotType
            }
        });

        res.status(201).json(measurement);
    } catch (error) {
        console.error('Record measurement error:', error);
        res.status(500).json({ error: 'Failed to record measurement' });
    }
});

// Get overall statistics for user
router.get('/stats/overall', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const sessions = await prisma.session.findMany({
            where: { userId: req.userId },
            include: { measurements: true }
        });

        const allSpeeds = sessions.flatMap(s => s.measurements.map(m => m.speed));

        const stats = {
            totalSessions: sessions.length,
            totalMeasurements: allSpeeds.length,
            avgSpeed: allSpeeds.length > 0 ? allSpeeds.reduce((a, b) => a + b, 0) / allSpeeds.length : 0,
            maxSpeed: allSpeeds.length > 0 ? Math.max(...allSpeeds) : 0,
            recentSessions: sessions.slice(0, 5).map(s => ({
                id: s.id,
                name: s.name,
                startTime: s.startTime,
                measurementCount: s.measurements.length
            }))
        };

        res.json(stats);
    } catch (error) {
        console.error('Get overall stats error:', error);
        res.status(500).json({ error: 'Failed to get statistics' });
    }
});

export default router;
