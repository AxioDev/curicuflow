import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getDb, users, eq } from '@curicuflow/db';

const JWT_SECRET = process.env.API_SECRET || 'dev-secret-change-in-production';

interface JWTPayload {
  userId: string;
  email: string;
}

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        name: string | null;
        preferredLocale: 'fr-FR' | 'en-US';
      };
      userId?: string;
      userEmail?: string;
    }
  }
}

/**
 * JWT Authentication middleware
 * Verifies Bearer token and attaches user to request
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: req.locale === 'fr-FR'
          ? 'Authentification requise'
          : 'Authentication required',
      });
      return;
    }

    const token = authHeader.split(' ')[1];

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;

      // Get user from database
      const db = getDb();
      const [user] = await db.select({
        id: users.id,
        email: users.email,
        name: users.name,
        preferredLocale: users.preferredLocale,
      })
        .from(users)
        .where(eq(users.id, decoded.userId))
        .limit(1);

      if (!user) {
        res.status(401).json({
          success: false,
          error: req.locale === 'fr-FR'
            ? 'Utilisateur non trouvé'
            : 'User not found',
        });
        return;
      }

      // Attach user to request (both formats for compatibility)
      req.user = user;
      req.userId = user.id;
      req.userEmail = user.email;
      next();
    } catch (jwtError) {
      res.status(401).json({
        success: false,
        error: req.locale === 'fr-FR'
          ? 'Token invalide ou expiré'
          : 'Invalid or expired token',
      });
      return;
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      error: req.locale === 'fr-FR'
        ? 'Erreur d\'authentification'
        : 'Authentication error',
    });
  }
}

/**
 * Optional auth middleware
 * Attaches user if token is present, but doesn't require it
 */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.split(' ')[1];

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;

      const db = getDb();
      const [user] = await db.select({
        id: users.id,
        email: users.email,
        name: users.name,
        preferredLocale: users.preferredLocale,
      })
        .from(users)
        .where(eq(users.id, decoded.userId))
        .limit(1);

      if (user) {
        req.user = user;
        req.userId = user.id;
        req.userEmail = user.email;
      }
    } catch {
      // Invalid token, but optional so continue
    }

    next();
  } catch (error) {
    console.error('Optional auth error:', error);
    next();
  }
}

// Backward compatibility aliases
export const authMiddleware = requireAuth;
export const optionalAuthMiddleware = optionalAuth;
