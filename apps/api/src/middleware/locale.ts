import type { Request, Response, NextFunction } from 'express';
import { detectLocale, type SupportedLocale, DEFAULT_LOCALE } from '@curicuflow/i18n';

/**
 * Extended request with locale information
 */
declare global {
  namespace Express {
    interface Request {
      locale: SupportedLocale;
      localeDetectedFrom: string;
    }
  }
}

/**
 * Locale detection middleware
 *
 * Priority order:
 * 1. X-Locale header
 * 2. Query parameter ?locale=
 * 3. Accept-Language header
 * 4. Default (fr-FR)
 */
export function localeMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const detection = detectLocale({
    acceptLanguageHeader: req.headers['accept-language'],
    queryParam: req.query.locale as string | undefined,
    localeCookie: req.headers['x-locale'] as string | undefined,
  });

  req.locale = detection.locale;
  req.localeDetectedFrom = detection.detectedFrom;

  next();
}

/**
 * Force locale middleware for specific routes
 */
export function forceLocaleMiddleware(locale: SupportedLocale) {
  return (_req: Request, _res: Response, next: NextFunction): void => {
    _req.locale = locale;
    _req.localeDetectedFrom = 'forced';
    next();
  };
}
