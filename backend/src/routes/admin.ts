import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { adminMiddleware } from '../middleware/admin';

const router = Router();
const prisma = new PrismaClient();

// Protect all admin routes
router.use(authMiddleware);
router.use(adminMiddleware);

// GET /api/admin/stats - Global system stats
router.get('/stats', async (req: AuthRequest, res: Response) => {
    try {
        const [userCount, sessionCount, measurementCount, clubCount] = await Promise.all([
            prisma.user.count(),
            prisma.session.count(),
            prisma.speedMeasurement.count(),
            prisma.club.count()
        ]);

        // Calculate total distance/volume if we had it, for now just counts
        res.json({
            users: userCount,
            sessions: sessionCount,
            measurements: measurementCount,
            clubs: clubCount
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch admin stats' });
    }
});

// GET /api/admin/users - List all users
router.get('/users', async (req: AuthRequest, res: Response) => {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                username: true,
                email: true,
                accountType: true,
                createdAt: true,
                _count: {
                    select: { sessions: true, ownedClubs: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// DELETE /api/admin/users/:id - Delete a user
router.delete('/users/:id', async (req: AuthRequest, res: Response) => {
    const userId = parseInt(req.params.id);

    // Prevent deleting self
    if (userId === req.userId) {
        return res.status(400).json({ error: 'Cannot delete your own admin account here' });
    }

    try {
        // Delete related data first (cascade should handle this typically but good to be explicit or rely on schema)
        // Prisma SQLite doesn't always cascade nicely without configuration, but let's try direct delete
        // We'll rely on Prisma's cascade deletion if configured, otherwise we delete sequentially

        // Delete measurements, sessions, memberships, etc.
        const sessions = await prisma.session.findMany({ where: { userId } });
        const sessionIds = sessions.map(s => s.id);

        await prisma.speedMeasurement.deleteMany({ where: { sessionId: { in: sessionIds } } });
        await prisma.session.deleteMany({ where: { userId } });
        await prisma.clubMembership.deleteMany({ where: { userId } });
        await prisma.friendship.deleteMany({ where: { OR: [{ requesterId: userId }, { receiverId: userId }] } });

        await prisma.user.delete({ where: { id: userId } });

        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

// PUT /api/admin/users/:id/role - Change user role
router.put('/users/:id/role', async (req: AuthRequest, res: Response) => {
    const userId = parseInt(req.params.id);
    const { role } = req.body; // 'PLAYER', 'CLUB', 'ADMIN'

    if (!['PLAYER', 'CLUB', 'ADMIN'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
    }

    try {
        await prisma.user.update({
            where: { id: userId },
            data: { accountType: role }
        });
        res.json({ message: `User role updated to ${role}` });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update user role' });
    }
});

// GET /api/admin/clubs - List all clubs
router.get('/clubs', async (req: AuthRequest, res: Response) => {
    try {
        const clubs = await prisma.club.findMany({
            select: {
                id: true,
                name: true,
                description: true,
                createdAt: true,
                owner: {
                    select: { username: true, email: true }
                },
                _count: {
                    select: { memberships: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(clubs);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch clubs' });
    }
});

// DELETE /api/admin/clubs/:id - Delete a club
router.delete('/clubs/:id', async (req: AuthRequest, res: Response) => {
    const clubId = parseInt(req.params.id);

    try {
        // Delete related data first
        await prisma.clubMembership.deleteMany({ where: { clubId } });
        await prisma.club.delete({ where: { id: clubId } });

        res.json({ message: 'Club deleted successfully' });
    } catch (error) {
        console.error('Delete club error:', error);
        res.status(500).json({ error: 'Failed to delete club' });
    }
});

export default router;
