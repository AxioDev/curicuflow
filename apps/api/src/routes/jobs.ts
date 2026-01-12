import { Router } from 'express';
import { getDb, jobs, profiles, eq, desc } from '@curicuflow/db';
import { AgentOrchestrator } from '@curicuflow/agents';
import { createProviderFromEnv } from '@curicuflow/llm-providers';
import { detectLocale } from '@curicuflow/i18n';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Apply auth to all job routes
router.use(authMiddleware);

/**
 * GET /api/jobs
 * List user's saved jobs
 */
router.get('/', async (req, res) => {
  try {
    const db = getDb();
    const userJobs = await db
      .select()
      .from(jobs)
      .where(eq(jobs.userId, req.userId!))
      .orderBy(desc(jobs.createdAt));

    res.json({ success: true, data: { jobs: userJobs } });
  } catch (error) {
    console.error('List jobs error:', error);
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
 * POST /api/jobs
 * Add a new job offer
 */
router.post('/', async (req, res) => {
  try {
    const { title, company, location, description, sourceUrl } = req.body;

    if (!title || !description) {
      res.status(400).json({
        error: {
          code: 'MISSING_FIELDS',
          message: req.locale === 'fr-FR'
            ? 'Titre et description requis'
            : 'Title and description required',
        },
      });
      return;
    }

    // Detect language of job description
    const detection = detectLocale({
      contentText: description,
    });

    const db = getDb();
    const [newJob] = await db
      .insert(jobs)
      .values({
        userId: req.userId!,
        title,
        company,
        location,
        description,
        sourceUrl,
        detectedLocale: detection.locale,
      })
      .returning();

    res.status(201).json({
      success: true,
      data: { job: newJob },
      message: req.locale === 'fr-FR'
        ? 'Offre ajoutée'
        : 'Job added',
    });
  } catch (error) {
    console.error('Add job error:', error);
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
 * GET /api/jobs/:id
 * Get a specific job
 */
router.get('/:id', async (req, res) => {
  try {
    const db = getDb();
    const [job] = await db
      .select()
      .from(jobs)
      .where(eq(jobs.id, req.params.id));

    if (!job || job.userId !== req.userId) {
      res.status(404).json({
        error: {
          code: 'JOB_NOT_FOUND',
          message: req.locale === 'fr-FR'
            ? 'Offre non trouvée'
            : 'Job not found',
        },
      });
      return;
    }

    res.json({ data: job });
  } catch (error) {
    console.error('Get job error:', error);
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
 * DELETE /api/jobs/:id
 * Delete a job
 */
router.delete('/:id', async (req, res) => {
  try {
    const db = getDb();

    // Check ownership
    const [job] = await db
      .select()
      .from(jobs)
      .where(eq(jobs.id, req.params.id));

    if (!job || job.userId !== req.userId) {
      res.status(404).json({
        error: {
          code: 'JOB_NOT_FOUND',
          message: req.locale === 'fr-FR'
            ? 'Offre non trouvée'
            : 'Job not found',
        },
      });
      return;
    }

    await db.delete(jobs).where(eq(jobs.id, req.params.id));

    res.json({
      message: req.locale === 'fr-FR'
        ? 'Offre supprimée'
        : 'Job deleted',
    });
  } catch (error) {
    console.error('Delete job error:', error);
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
 * POST /api/jobs/match
 * Match jobs to user profile
 */
router.post('/match', async (req, res) => {
  try {
    const { jobIds } = req.body;
    const db = getDb();

    // Get user's profile
    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, req.userId!));

    if (!profile) {
      res.status(400).json({
        error: {
          code: 'NO_PROFILE',
          message: req.locale === 'fr-FR'
            ? 'Veuillez d\'abord créer un profil'
            : 'Please create a profile first',
        },
      });
      return;
    }

    // If no job IDs provided, match against all user's jobs
    let targetJobIds = jobIds;
    if (!targetJobIds || targetJobIds.length === 0) {
      const userJobs = await db
        .select({ id: jobs.id })
        .from(jobs)
        .where(eq(jobs.userId, req.userId!));
      targetJobIds = userJobs.map((j) => j.id);
    }

    if (targetJobIds.length === 0) {
      res.status(400).json({
        error: {
          code: 'NO_JOBS',
          message: req.locale === 'fr-FR'
            ? 'Aucune offre à analyser'
            : 'No jobs to analyze',
        },
      });
      return;
    }

    // Match jobs
    const provider = createProviderFromEnv();
    const orchestrator = new AgentOrchestrator(provider);

    const result = await orchestrator.matchJobs(
      req.userId!,
      profile.id,
      targetJobIds,
      req.locale
    );

    res.json({ data: result });
  } catch (error) {
    console.error('Match jobs error:', error);
    res.status(500).json({
      error: {
        code: 'MATCH_ERROR',
        message: req.locale === 'fr-FR'
          ? 'Erreur lors de l\'analyse'
          : 'Error during matching',
      },
    });
  }
});

export default router;
