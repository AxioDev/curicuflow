import { Router } from 'express';
import { getDb, profiles, profileChunks, users, eq } from '@curicuflow/db';
import { AgentOrchestrator } from '@curicuflow/agents';
import { createProviderFromEnv } from '@curicuflow/llm-providers';
import { authMiddleware } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Apply auth to all profile routes
router.use(authMiddleware);

/**
 * GET /api/profiles
 * Get current user's profile
 */
router.get('/', async (req, res) => {
  try {
    const db = getDb();
    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, req.userId!));

    if (!profile) {
      res.status(404).json({
        error: {
          code: 'PROFILE_NOT_FOUND',
          message: req.locale === 'fr-FR'
            ? 'Profil non trouvé'
            : 'Profile not found',
        },
      });
      return;
    }

    res.json({ data: profile });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      error: {
        code: 'SERVER_ERROR',
        message: req.locale === 'fr-FR'
          ? 'Erreur serveur'
          : 'Server error',
      },
    });
  }
});

/**
 * POST /api/profiles/analyze
 * Analyze CV and create/update profile
 */
router.post('/analyze', async (req, res) => {
  try {
    const { cvText, linkedInData } = req.body;

    if (!cvText && !linkedInData) {
      res.status(400).json({
        error: {
          code: 'MISSING_DATA',
          message: req.locale === 'fr-FR'
            ? 'CV ou données LinkedIn requis'
            : 'CV or LinkedIn data required',
        },
      });
      return;
    }

    // Create orchestrator and analyze profile
    const provider = createProviderFromEnv();
    const orchestrator = new AgentOrchestrator(provider);

    const result = await orchestrator.analyzeProfile(
      req.userId!,
      { cvText, linkedInData },
      req.locale
    );

    res.json({
      data: result,
      message: req.locale === 'fr-FR'
        ? 'Profil analysé avec succès'
        : 'Profile analyzed successfully',
    });
  } catch (error) {
    console.error('Analyze profile error:', error);
    res.status(500).json({
      error: {
        code: 'ANALYSIS_ERROR',
        message: req.locale === 'fr-FR'
          ? 'Erreur lors de l\'analyse du profil'
          : 'Error analyzing profile',
      },
    });
  }
});

/**
 * PUT /api/profiles
 * Update profile raw data
 */
router.put('/', async (req, res) => {
  try {
    const { cvText } = req.body;
    const db = getDb();

    // Check if profile exists
    const [existing] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, req.userId!));

    if (existing) {
      // Update existing
      await db
        .update(profiles)
        .set({
          rawCvText: cvText,
          locale: req.locale,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, existing.id));

      res.json({
        data: { id: existing.id },
        message: req.locale === 'fr-FR'
          ? 'Profil mis à jour'
          : 'Profile updated',
      });
    } else {
      // Create new
      const [newProfile] = await db
        .insert(profiles)
        .values({
          userId: req.userId!,
          rawCvText: cvText,
          locale: req.locale,
        })
        .returning({ id: profiles.id });

      res.status(201).json({
        data: { id: newProfile!.id },
        message: req.locale === 'fr-FR'
          ? 'Profil créé'
          : 'Profile created',
      });
    }
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      error: {
        code: 'SERVER_ERROR',
        message: req.locale === 'fr-FR'
          ? 'Erreur serveur'
          : 'Server error',
      },
    });
  }
});

export default router;
