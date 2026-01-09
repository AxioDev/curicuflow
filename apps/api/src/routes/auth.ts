import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getDb, users, eq } from '@curicuflow/db';
import { DEFAULT_LOCALE } from '@curicuflow/i18n';
import type { Request, Response } from 'express';

const router = Router();

const JWT_SECRET = process.env.API_SECRET || 'dev-secret-change-in-production';
const JWT_EXPIRES_IN = '7d';
const SALT_ROUNDS = 12;

interface JWTPayload {
  userId: string;
  email: string;
}

/**
 * POST /api/auth/register
 * Create a new user account
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body;
    const locale = req.locale || DEFAULT_LOCALE;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: locale === 'fr-FR'
          ? 'Email et mot de passe requis'
          : 'Email and password are required',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        error: locale === 'fr-FR'
          ? 'Le mot de passe doit contenir au moins 8 caractères'
          : 'Password must be at least 8 characters',
      });
    }

    // Check if email already exists
    const db = getDb();
    const existingUser = await db.select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    if (existingUser.length > 0) {
      return res.status(409).json({
        success: false,
        error: locale === 'fr-FR'
          ? 'Un compte existe déjà avec cet email'
          : 'An account already exists with this email',
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Create user
    const [newUser] = await db.insert(users)
      .values({
        email: email.toLowerCase(),
        passwordHash,
        name: name || null,
        preferredLocale: locale === 'en-US' ? 'en-US' : 'fr-FR',
      })
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        preferredLocale: users.preferredLocale,
        createdAt: users.createdAt,
      });

    // Generate JWT
    const token = jwt.sign(
      { userId: newUser.id, email: newUser.email } as JWTPayload,
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.status(201).json({
      success: true,
      data: {
        user: newUser,
        token,
      },
      message: locale === 'fr-FR'
        ? 'Compte créé avec succès'
        : 'Account created successfully',
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      error: req.locale === 'fr-FR'
        ? 'Erreur lors de la création du compte'
        : 'Error creating account',
    });
  }
});

/**
 * POST /api/auth/login
 * Authenticate user and return JWT
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const locale = req.locale || DEFAULT_LOCALE;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: locale === 'fr-FR'
          ? 'Email et mot de passe requis'
          : 'Email and password are required',
      });
    }

    // Find user
    const db = getDb();
    const [user] = await db.select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    if (!user || !user.passwordHash) {
      return res.status(401).json({
        success: false,
        error: locale === 'fr-FR'
          ? 'Email ou mot de passe incorrect'
          : 'Invalid email or password',
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: locale === 'fr-FR'
          ? 'Email ou mot de passe incorrect'
          : 'Invalid email or password',
      });
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email } as JWTPayload,
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          preferredLocale: user.preferredLocale,
          createdAt: user.createdAt,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: req.locale === 'fr-FR'
        ? 'Erreur lors de la connexion'
        : 'Error during login',
    });
  }
});

/**
 * GET /api/auth/me
 * Get current authenticated user
 */
router.get('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    const locale = req.locale || DEFAULT_LOCALE;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: locale === 'fr-FR'
          ? 'Non authentifié'
          : 'Not authenticated',
      });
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
        createdAt: users.createdAt,
      })
        .from(users)
        .where(eq(users.id, decoded.userId))
        .limit(1);

      if (!user) {
        return res.status(401).json({
          success: false,
          error: locale === 'fr-FR'
            ? 'Utilisateur non trouvé'
            : 'User not found',
        });
      }

      res.json({
        success: true,
        data: { user },
      });
    } catch (jwtError) {
      return res.status(401).json({
        success: false,
        error: locale === 'fr-FR'
          ? 'Token invalide ou expiré'
          : 'Invalid or expired token',
      });
    }
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({
      success: false,
      error: req.locale === 'fr-FR'
        ? 'Erreur serveur'
        : 'Server error',
    });
  }
});

/**
 * POST /api/auth/logout
 * Logout (client-side token removal, but we can log it)
 */
router.post('/logout', (req: Request, res: Response) => {
  const locale = req.locale || DEFAULT_LOCALE;

  // In a more complete implementation, you might:
  // - Add the token to a blacklist
  // - Clear server-side session
  // For now, logout is handled client-side by removing the token

  res.json({
    success: true,
    message: locale === 'fr-FR'
      ? 'Déconnexion réussie'
      : 'Logged out successfully',
  });
});

export { router as authRouter };
