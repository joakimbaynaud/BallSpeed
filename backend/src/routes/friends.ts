import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, AuthRequest, playerOnly } from '../middleware/auth';
import 'dotenv/config';

const router = Router();
const prisma = new PrismaClient();

// Get all friends (accepted friendships)
router.get('/', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const friendships = await prisma.friendship.findMany({
            where: {
                OR: [
                    { requesterId: req.userId, status: 'ACCEPTED' },
                    { receiverId: req.userId, status: 'ACCEPTED' }
                ]
            },
            include: {
                requester: { select: { id: true, username: true, email: true } },
                receiver: { select: { id: true, username: true, email: true } }
            }
        });

        // Extract friend info (the other user in each friendship)
        const friends = friendships.map(f => {
            return f.requesterId === req.userId ? f.receiver : f.requester;
        });

        res.json(friends);
    } catch (error) {
        console.error('Get friends error:', error);
        res.status(500).json({ error: 'Failed to get friends' });
    }
});

// Get pending friend requests
router.get('/requests', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const requests = await prisma.friendship.findMany({
            where: {
                receiverId: req.userId,
                status: 'PENDING'
            },
            include: {
                requester: { select: { id: true, username: true, email: true } }
            }
        });

        res.json(requests);
    } catch (error) {
        console.error('Get friend requests error:', error);
        res.status(500).json({ error: 'Failed to get friend requests' });
    }
});

// Send friend request
router.post('/request', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const { username } = req.body;

        if (!username) {
            res.status(400).json({ error: 'Username is required' });
            return;
        }

        // Find target user
        const targetUser = await prisma.user.findUnique({
            where: { username }
        });

        if (!targetUser) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        if (targetUser.id === req.userId) {
            res.status(400).json({ error: 'Cannot send friend request to yourself' });
            return;
        }

        if (targetUser.accountType !== 'PLAYER') {
            res.status(400).json({ error: 'Can only send friend requests to players' });
            return;
        }

        // Check if friendship already exists
        const existingFriendship = await prisma.friendship.findFirst({
            where: {
                OR: [
                    { requesterId: req.userId, receiverId: targetUser.id },
                    { requesterId: targetUser.id, receiverId: req.userId }
                ]
            }
        });

        if (existingFriendship) {
            res.status(400).json({ error: 'Friend request already exists or you are already friends' });
            return;
        }

        // Create friend request
        const friendship = await prisma.friendship.create({
            data: {
                requesterId: req.userId!,
                receiverId: targetUser.id,
                status: 'PENDING'
            }
        });

        res.status(201).json({ message: 'Friend request sent', friendship });
    } catch (error) {
        console.error('Send friend request error:', error);
        res.status(500).json({ error: 'Failed to send friend request' });
    }
});

// Accept friend request
router.post('/accept/:id', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const friendshipId = parseInt(req.params.id);

        const friendship = await prisma.friendship.findFirst({
            where: {
                id: friendshipId,
                receiverId: req.userId,
                status: 'PENDING'
            }
        });

        if (!friendship) {
            res.status(404).json({ error: 'Friend request not found' });
            return;
        }

        await prisma.friendship.update({
            where: { id: friendshipId },
            data: { status: 'ACCEPTED' }
        });

        res.json({ message: 'Friend request accepted' });
    } catch (error) {
        console.error('Accept friend request error:', error);
        res.status(500).json({ error: 'Failed to accept friend request' });
    }
});

// Decline/Remove friend
router.delete('/:id', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const friendshipId = parseInt(req.params.id);

        const friendship = await prisma.friendship.findFirst({
            where: {
                id: friendshipId,
                OR: [
                    { requesterId: req.userId },
                    { receiverId: req.userId }
                ]
            }
        });

        if (!friendship) {
            res.status(404).json({ error: 'Friendship not found' });
            return;
        }

        await prisma.friendship.delete({
            where: { id: friendshipId }
        });

        res.json({ message: 'Friend removed' });
    } catch (error) {
        console.error('Remove friend error:', error);
        res.status(500).json({ error: 'Failed to remove friend' });
    }
});

// Search users
router.get('/search', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const { q } = req.query;

        if (!q || typeof q !== 'string') {
            res.status(400).json({ error: 'Search query is required' });
            return;
        }

        const users = await prisma.user.findMany({
            where: {
                AND: [
                    { accountType: 'PLAYER' },
                    { id: { not: req.userId } },
                    {
                        OR: [
                            { username: { contains: q } },
                            { email: { contains: q } }
                        ]
                    }
                ]
            },
            select: {
                id: true,
                username: true,
                email: true
            },
            take: 10
        });

        res.json(users);
    } catch (error) {
        console.error('Search users error:', error);
        res.status(500).json({ error: 'Failed to search users' });
    }
});

export default router;
