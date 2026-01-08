import type { Request, Response, NextFunction } from 'express';
import { getDb, users, eq } from '@curicuflow/db';

/**
 * Extended request with user information
 */
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userEmail?: string;
    }
  }
}

/**
 * Simple API key authentication middleware
 *
 * For MVP, we use a simple API key approach.
 * Header: Authorization: Bearer <api_key>
 */
export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: req.locale === 'fr-FR'
          ? 'Authentification requise'
          : 'Authentication required',
      },
    });
    return;
  }

  const apiKey = authHeader.substring(7);

  try {
    const db = getDb();
    const [user] = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.apiKey, apiKey));

    if (!user) {
      res.status(401).json({
        error: {
          code: 'INVALID_API_KEY',
          message: req.locale === 'fr-FR'
            ? 'Clé API invalide'
            : 'Invalid API key',
        },
      });
      return;
    }

    req.userId = user.id;
    req.userEmail = user.email;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(500).json({
      error: {
        code: 'AUTH_ERROR',
        message: req.locale === 'fr-FR'
          ? 'Erreur d\'authentification'
          : 'Authentication error',
      },
    });
  }
}

/**
 * Optional auth middleware - doesn't fail if no auth provided
 */
export async function optionalAuthMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const apiKey = authHeader.substring(7);

    try {
      const db = getDb();
      const [user] = await db
        .select({ id: users.id, email: users.email })
        .from(users)
        .where(eq(users.apiKey, apiKey));

      if (user) {
        req.userId = user.id;
        req.userEmail = user.email;
      }
    } catch {
      // Ignore errors in optional auth
    }
  }

  next();
}
