import { Router } from 'express';
import { getDb, applications, profiles, jobs, eq, desc } from '@curicuflow/db';
import { AgentOrchestrator } from '@curicuflow/agents';
import { createProviderFromEnv } from '@curicuflow/llm-providers';
import { LongTermMemory } from '@curicuflow/memory';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Apply auth to all application routes
router.use(authMiddleware);

/**
 * GET /api/applications
 * List user's applications
 */
router.get('/', async (req, res) => {
  try {
    const db = getDb();
    const userApplications = await db
      .select()
      .from(applications)
      .where(eq(applications.userId, req.userId!))
      .orderBy(desc(applications.createdAt));

    res.json({ success: true, data: { applications: userApplications } });
  } catch (error) {
    console.error('List applications error:', error);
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
 * GET /api/applications/:id
 * Get a specific application
 */
router.get('/:id', async (req, res) => {
  try {
    const db = getDb();
    const [application] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, req.params.id));

    if (!application || application.userId !== req.userId) {
      res.status(404).json({
        error: {
          code: 'APPLICATION_NOT_FOUND',
          message: req.locale === 'fr-FR'
            ? 'Candidature non trouvée'
            : 'Application not found',
        },
      });
      return;
    }

    res.json({ data: application });
  } catch (error) {
    console.error('Get application error:', error);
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
 * POST /api/applications/generate
 * Generate application documents for a job
 */
router.post('/generate', async (req, res) => {
  try {
    const { jobId, documentTypes, customInstructions } = req.body;

    if (!jobId) {
      res.status(400).json({
        error: {
          code: 'MISSING_JOB_ID',
          message: req.locale === 'fr-FR'
            ? 'ID de l\'offre requis'
            : 'Job ID required',
        },
      });
      return;
    }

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

    // Verify job exists and belongs to user
    const [job] = await db
      .select()
      .from(jobs)
      .where(eq(jobs.id, jobId));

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

    // Generate application
    const provider = createProviderFromEnv();
    const orchestrator = new AgentOrchestrator(provider);

    const result = await orchestrator.generateApplication(
      req.userId!,
      {
        profileId: profile.id,
        jobId,
        documentTypes: documentTypes || ['cv', 'coverLetter'],
        customInstructions,
      },
      req.locale
    );

    res.status(201).json({
      success: true,
      data: { application: result },
      message: req.locale === 'fr-FR'
        ? 'Documents générés avec succès'
        : 'Documents generated successfully',
    });
  } catch (error) {
    console.error('Generate application error:', error);
    res.status(500).json({
      error: {
        code: 'GENERATION_ERROR',
        message: req.locale === 'fr-FR'
          ? 'Erreur lors de la génération'
          : 'Error during generation',
      },
    });
  }
});

/**
 * POST /api/applications/full-flow
 * Complete application flow: analyze profile, match job, generate documents
 */
router.post('/full-flow', async (req, res) => {
  try {
    const { jobId, cvText } = req.body;

    if (!jobId) {
      res.status(400).json({
        error: {
          code: 'MISSING_JOB_ID',
          message: req.locale === 'fr-FR'
            ? 'ID de l\'offre requis'
            : 'Job ID required',
        },
      });
      return;
    }

    const db = getDb();

    // Check if profile exists or cvText is provided
    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, req.userId!));

    if (!profile && !cvText) {
      res.status(400).json({
        error: {
          code: 'NO_PROFILE_DATA',
          message: req.locale === 'fr-FR'
            ? 'CV requis pour créer un profil'
            : 'CV required to create profile',
        },
      });
      return;
    }

    // Verify job exists and belongs to user
    const [job] = await db
      .select()
      .from(jobs)
      .where(eq(jobs.id, jobId));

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

    // Run full flow
    const provider = createProviderFromEnv();
    const orchestrator = new AgentOrchestrator(provider);

    const result = await orchestrator.processApplicationRequest(
      req.userId!,
      jobId,
      cvText || profile?.rawCvText || '',
      req.locale
    );

    res.status(201).json({
      data: result,
      message: req.locale === 'fr-FR'
        ? 'Candidature générée avec succès'
        : 'Application generated successfully',
    });
  } catch (error) {
    console.error('Full flow error:', error);
    res.status(500).json({
      error: {
        code: 'FLOW_ERROR',
        message: req.locale === 'fr-FR'
          ? 'Erreur lors du traitement'
          : 'Error during processing',
      },
    });
  }
});

/**
 * POST /api/applications/:id/outcome
 * Record application outcome
 */
router.post('/:id/outcome', async (req, res) => {
  try {
    const { outcome, feedbackText, interviewStages } = req.body;

    if (!outcome || !['accepted', 'rejected', 'interview', 'no-response'].includes(outcome)) {
      res.status(400).json({
        error: {
          code: 'INVALID_OUTCOME',
          message: req.locale === 'fr-FR'
            ? 'Résultat invalide'
            : 'Invalid outcome',
        },
      });
      return;
    }

    const db = getDb();

    // Verify application exists and belongs to user
    const [application] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, req.params.id));

    if (!application || application.userId !== req.userId) {
      res.status(404).json({
        error: {
          code: 'APPLICATION_NOT_FOUND',
          message: req.locale === 'fr-FR'
            ? 'Candidature non trouvée'
            : 'Application not found',
        },
      });
      return;
    }

    // Record outcome
    const longTermMemory = new LongTermMemory();
    await longTermMemory.recordOutcome(req.userId!, {
      applicationId: req.params.id,
      outcome,
      feedbackText,
      interviewStages,
      recordedAt: new Date(),
    });

    res.json({
      message: req.locale === 'fr-FR'
        ? 'Résultat enregistré'
        : 'Outcome recorded',
    });
  } catch (error) {
    console.error('Record outcome error:', error);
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
 * PATCH /api/applications/:id/status
 * Update application status
 */
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;

    const validStatuses = ['draft', 'generated', 'sent', 'interview', 'rejected', 'accepted'];
    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({
        error: {
          code: 'INVALID_STATUS',
          message: req.locale === 'fr-FR'
            ? 'Statut invalide'
            : 'Invalid status',
        },
      });
      return;
    }

    const db = getDb();

    // Verify ownership
    const [application] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, req.params.id));

    if (!application || application.userId !== req.userId) {
      res.status(404).json({
        error: {
          code: 'APPLICATION_NOT_FOUND',
          message: req.locale === 'fr-FR'
            ? 'Candidature non trouvée'
            : 'Application not found',
        },
      });
      return;
    }

    await db
      .update(applications)
      .set({ status, updatedAt: new Date() })
      .where(eq(applications.id, req.params.id));

    res.json({
      message: req.locale === 'fr-FR'
        ? 'Statut mis à jour'
        : 'Status updated',
    });
  } catch (error) {
    console.error('Update status error:', error);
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
