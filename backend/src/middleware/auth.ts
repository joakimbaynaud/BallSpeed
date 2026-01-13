import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  userId?: number;
  accountType?: string;
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }

  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as { userId: number; accountType: string };
    req.userId = decoded.userId;
    req.accountType = decoded.accountType;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

export const playerOnly = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (req.accountType !== 'PLAYER') {
    res.status(403).json({ error: 'Only players can access this resource' });
    return;
  }
  next();
};

export const clubOnly = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (req.accountType !== 'CLUB') {
    res.status(403).json({ error: 'Only clubs can access this resource' });
    return;
  }
  next();
};
