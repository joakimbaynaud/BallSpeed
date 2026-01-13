import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, AuthRequest, playerOnly } from '../middleware/auth';
import 'dotenv/config';

const router = Router();
const prisma = new PrismaClient();

// Create a club
router.post('/', authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
        const { name, description } = req.body;

        if (!name) {
            res.status(400).json({ error: 'Club name is required' });
            return;
        }

        // Check if club name already exists
        const existingClub = await prisma.club.findUnique({ where: { name } });
        if (existingClub) {
            res.status(400).json({ error: 'Club name already exists' });
            return;
        }

        const club = await prisma.club.create({
            data: {
                name,
                description,
                ownerId: req.userId!
            }
        });

        res.status(201).json(club);
    } catch (error) {
        console.error('Create club error:', error);
        res.status(500).json({ error: 'Failed to create club' });
    }
});

// Get all clubs
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
        const clubs = await prisma.club.findMany({
            include: {
                owner: { select: { id: true, username: true } },
                _count: { select: { memberships: { where: { status: 'ACCEPTED' } } } }
            }
        });

        res.json(clubs);
    } catch (error) {
        console.error('Get clubs error:', error);
        res.status(500).json({ error: 'Failed to get clubs' });
    }
});

// Get club by ID
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
        const clubId = parseInt(req.params.id);

        const club = await prisma.club.findUnique({
            where: { id: clubId },
            include: {
                owner: { select: { id: true, username: true } },
                memberships: {
                    where: { status: 'ACCEPTED' },
                    include: {
                        user: { select: { id: true, username: true, email: true } }
                    }
                }
            }
        });

        if (!club) {
            res.status(404).json({ error: 'Club not found' });
            return;
        }

        res.json(club);
    } catch (error) {
        console.error('Get club error:', error);
        res.status(500).json({ error: 'Failed to get club' });
    }
});

// Get club members with their stats (for club owners)
router.get('/:id/members', authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
        const clubId = parseInt(req.params.id);

        const club = await prisma.club.findUnique({
            where: { id: clubId }
        });

        if (!club) {
            res.status(404).json({ error: 'Club not found' });
            return;
        }

        // Only club owner can see member details
        if (club.ownerId !== req.userId) {
            res.status(403).json({ error: 'Only club owner can view member details' });
            return;
        }

        const members = await prisma.clubMembership.findMany({
            where: { clubId, status: 'ACCEPTED' },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                        sessions: {
                            include: {
                                measurements: true
                            },
                            orderBy: { startTime: 'desc' },
                            take: 5
                        }
                    }
                }
            }
        });

        // Calculate stats for each member
        const membersWithStats = members.map(m => {
            const allSpeeds = m.user.sessions.flatMap(s => s.measurements.map(me => me.speed));
            return {
                id: m.user.id,
                username: m.user.username,
                email: m.user.email,
                role: m.role,
                joinedAt: m.joinedAt,
                stats: {
                    totalSessions: m.user.sessions.length,
                    totalMeasurements: allSpeeds.length,
                    avgSpeed: allSpeeds.length > 0 ? allSpeeds.reduce((a, b) => a + b, 0) / allSpeeds.length : 0,
                    maxSpeed: allSpeeds.length > 0 ? Math.max(...allSpeeds) : 0
                }
            };
        });

        res.json(membersWithStats);
    } catch (error) {
        console.error('Get club members error:', error);
        res.status(500).json({ error: 'Failed to get club members' });
    }
});

// Join club (request membership)
router.post('/:id/join', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const clubId = parseInt(req.params.id);

        const club = await prisma.club.findUnique({ where: { id: clubId } });
        if (!club) {
            res.status(404).json({ error: 'Club not found' });
            return;
        }

        // Check if already a member
        const existingMembership = await prisma.clubMembership.findUnique({
            where: {
                userId_clubId: { userId: req.userId!, clubId }
            }
        });

        if (existingMembership) {
            res.status(400).json({ error: 'Already a member or request pending' });
            return;
        }

        const membership = await prisma.clubMembership.create({
            data: {
                userId: req.userId!,
                clubId,
                status: 'PENDING'
            }
        });

        res.status(201).json({ message: 'Membership request sent', membership });
    } catch (error) {
        console.error('Join club error:', error);
        res.status(500).json({ error: 'Failed to join club' });
    }
});

// Leave club
router.post('/:id/leave', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const clubId = parseInt(req.params.id);

        const membership = await prisma.clubMembership.findUnique({
            where: {
                userId_clubId: { userId: req.userId!, clubId }
            }
        });

        if (!membership) {
            res.status(404).json({ error: 'Not a member of this club' });
            return;
        }

        await prisma.clubMembership.delete({
            where: { id: membership.id }
        });

        res.json({ message: 'Left club successfully' });
    } catch (error) {
        console.error('Leave club error:', error);
        res.status(500).json({ error: 'Failed to leave club' });
    }
});

// Accept membership request (for club owners)
router.post('/:id/accept/:userId', authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
        const clubId = parseInt(req.params.id);
        const userId = parseInt(req.params.userId);

        const club = await prisma.club.findUnique({ where: { id: clubId } });
        if (!club || club.ownerId !== req.userId) {
            res.status(403).json({ error: 'Only club owner can accept members' });
            return;
        }

        const membership = await prisma.clubMembership.findUnique({
            where: { userId_clubId: { userId, clubId } }
        });

        if (!membership || membership.status !== 'PENDING') {
            res.status(404).json({ error: 'Pending membership not found' });
            return;
        }

        await prisma.clubMembership.update({
            where: { id: membership.id },
            data: { status: 'ACCEPTED' }
        });

        res.json({ message: 'Membership accepted' });
    } catch (error) {
        console.error('Accept membership error:', error);
        res.status(500).json({ error: 'Failed to accept membership' });
    }
});

// Get pending membership requests (for club owners)
router.get('/:id/requests', authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
        const clubId = parseInt(req.params.id);

        const club = await prisma.club.findUnique({ where: { id: clubId } });
        if (!club || club.ownerId !== req.userId) {
            res.status(403).json({ error: 'Only club owner can view membership requests' });
            return;
        }

        const requests = await prisma.clubMembership.findMany({
            where: { clubId, status: 'PENDING' },
            include: {
                user: { select: { id: true, username: true, email: true } }
            }
        });

        res.json(requests);
    } catch (error) {
        console.error('Get membership requests error:', error);
        res.status(500).json({ error: 'Failed to get membership requests' });
    }
});

// Get my clubs (clubs I'm a member of)
router.get('/my/memberships', authMiddleware, playerOnly, async (req: AuthRequest, res: Response) => {
    try {
        const memberships = await prisma.clubMembership.findMany({
            where: { userId: req.userId!, status: 'ACCEPTED' },
            include: {
                club: {
                    include: {
                        owner: { select: { id: true, username: true } }
                    }
                }
            }
        });

        res.json(memberships.map(m => ({
            ...m.club,
            role: m.role,
            joinedAt: m.joinedAt
        })));
    } catch (error) {
        console.error('Get my clubs error:', error);
        res.status(500).json({ error: 'Failed to get clubs' });
    }
});

export default router;
