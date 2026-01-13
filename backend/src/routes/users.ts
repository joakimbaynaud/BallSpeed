import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import bcrypt from 'bcrypt';

const router = Router();
const prisma = new PrismaClient();

router.use(authMiddleware);

// GET /api/users/me - Get own profile
router.get('/me', async (req: AuthRequest, res: Response) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.userId },
            select: { id: true, username: true, email: true, accountType: true, createdAt: true }
        });
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});

// PUT /api/users/me - Update profile
router.put('/me', async (req: AuthRequest, res: Response) => {
    const { username, email, password } = req.body;
    try {
        const data: any = {};
        if (username) data.username = username;
        if (email) data.email = email;
        if (password) {
            data.password = await bcrypt.hash(password, 10);
        }

        const user = await prisma.user.update({
            where: { id: req.userId },
            data,
            select: { id: true, username: true, email: true, accountType: true }
        });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

// DELETE /api/users/me - Delete own account
router.delete('/me', async (req: AuthRequest, res: Response) => {
    // Prevent deleting admin if it's the last one? Nah, keep it simple.
    try {
        // Delete related data first
        const userId = req.userId!;

        const sessions = await prisma.session.findMany({ where: { userId } });
        const sessionIds = sessions.map(s => s.id);

        await prisma.speedMeasurement.deleteMany({ where: { sessionId: { in: sessionIds } } });
        await prisma.session.deleteMany({ where: { userId } });
        await prisma.clubMembership.deleteMany({ where: { userId } });
        await prisma.friendship.deleteMany({ where: { OR: [{ requesterId: userId }, { receiverId: userId }] } });

        // If club owner, delete clubs? Or transfer? Let's delete for now
        const ownedClubs = await prisma.club.findMany({ where: { ownerId: userId } });
        for (const club of ownedClubs) {
            await prisma.clubMembership.deleteMany({ where: { clubId: club.id } });
            await prisma.club.delete({ where: { id: club.id } });
        }

        await prisma.user.delete({ where: { id: userId } });

        res.json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Delete account error:', error);
        res.status(500).json({ error: 'Failed to delete account' });
    }
});

export default router;
