import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { localeMiddleware } from './middleware/locale.js';
import { authRouter } from './routes/auth.js';
import profilesRouter from './routes/profiles.js';
import jobsRouter from './routes/jobs.js';
import applicationsRouter from './routes/applications.js';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@curicuflow/i18n';

const app = express();
const PORT = process.env.API_PORT ?? 3001;

// Trust proxy (required when behind reverse proxy like Traefik/nginx)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Trop de requêtes, veuillez réessayer plus tard',
    },
  },
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Locale detection
app.use(localeMiddleware);

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: '0.1.0',
    defaultLocale: DEFAULT_LOCALE,
    supportedLocales: SUPPORTED_LOCALES,
    timestamp: new Date().toISOString(),
  });
});

// API info
app.get('/api', (req, res) => {
  res.json({
    name: 'CuricuFlow API',
    version: '0.1.0',
    description: req.locale === 'fr-FR'
      ? 'API d\'assistant de recherche d\'emploi propulsé par l\'IA'
      : 'AI-powered job search assistant API',
    locale: req.locale,
    endpoints: {
      auth: '/api/auth',
      profiles: '/api/profiles',
      jobs: '/api/jobs',
      applications: '/api/applications',
    },
    documentation: req.locale === 'fr-FR'
      ? 'https://github.com/curicuflow/curicuflow#readme'
      : 'https://github.com/curicuflow/curicuflow#readme',
  });
});

// Routes
app.use('/api/auth', authRouter);
app.use('/api/profiles', profilesRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/applications', applicationsRouter);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: _req.locale === 'fr-FR'
        ? 'Endpoint non trouvé'
        : 'Endpoint not found',
    },
  });
});

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: {
      code: 'SERVER_ERROR',
      message: req.locale === 'fr-FR'
        ? 'Erreur serveur interne'
        : 'Internal server error',
    },
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🚀 CuricuFlow API Server                                 ║
║                                                            ║
║   Port: ${PORT}                                              ║
║   Default Locale: ${DEFAULT_LOCALE}                               ║
║   Environment: ${process.env.NODE_ENV ?? 'development'}                          ║
║                                                            ║
║   Endpoints:                                               ║
║   • GET  /health              - Health check               ║
║   • GET  /api                 - API info                   ║
║   • *    /api/auth            - Authentication             ║
║   • *    /api/profiles        - Profile management         ║
║   • *    /api/jobs            - Job management             ║
║   • *    /api/applications    - Application management     ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);
});

export default app;
