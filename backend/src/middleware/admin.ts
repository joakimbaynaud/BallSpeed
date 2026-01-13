import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';

export const adminMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        if (req.accountType !== 'ADMIN') {
            return res.status(403).json({ error: 'Access denied: Admins only' });
        }
        next();
    } catch (error) {
        res.status(500).json({ error: 'Server error in admin check' });
    }
};
