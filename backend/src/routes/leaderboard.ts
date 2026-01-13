import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import 'dotenv/config';

const router = Router();
const prisma = new PrismaClient();

// Get leaderboard
// Query params: scope = 'GLOBAL' | 'CLUB' | 'FRIENDS', clubId (optional)
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
        const scope = (req.query.scope as string) || 'GLOBAL';
        const limit = 20;

        let whereClause: any = {};

        if (scope === 'CLUB') {
            const clubId = parseInt(req.query.clubId as string);
            if (!clubId) return res.status(400).json({ error: 'clubId required for CLUB scope' });

            // Get members of the club
            const memberships = await prisma.clubMembership.findMany({
                where: { clubId },
                select: { userId: true }
            });
            const memberIds = memberships.map(m => m.userId);

            whereClause = {
                session: {
                    userId: { in: memberIds }
                }
            };
        } else if (scope === 'FRIENDS') {
            // Get friends
            const currentUserId = req.userId;
            if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

            const friendships = await prisma.friendship.findMany({
                where: {
                    OR: [
                        { requesterId: currentUserId, status: 'ACCEPTED' },
                        { receiverId: currentUserId, status: 'ACCEPTED' }
                    ]
                }
            });

            const friendIds = friendships.map(f =>
                f.requesterId === currentUserId ? f.receiverId : f.requesterId
            );
            // Include self
            friendIds.push(currentUserId);

            whereClause = {
                session: {
                    userId: { in: friendIds }
                }
            };
        }

        // Get top speeds
        // We fetch top speed measurements
        const topSpeeds = await prisma.speedMeasurement.findMany({
            where: whereClause,
            orderBy: {
                speed: 'desc'
            },
            take: 100, // Fetch more to filter for unique users
            include: {
                session: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                username: true,
                                accountType: true
                            }
                        }
                    }
                }
            }
        });

        // Filter to get max speed per user
        const userMap = new Map();
        const leaderboard = [];

        for (const measurement of topSpeeds) {
            if (!measurement.session?.user) continue;

            const userId = measurement.session.user.id;
            if (!userMap.has(userId)) {
                userMap.set(userId, true);
                leaderboard.push({
                    rank: leaderboard.length + 1,
                    username: measurement.session.user.username,
                    userId: userId,
                    speed: measurement.speed,
                    date: measurement.timestamp,
                    shotType: measurement.shotType
                });
            }
            if (leaderboard.length >= limit) break;
        }

        res.json(leaderboard);

    } catch (error) {
        console.error('Leaderboard error:', error);
        res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
});

export default router;
