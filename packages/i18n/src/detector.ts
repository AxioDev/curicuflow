import type { SupportedLocale, LanguageDetectionResult } from './types.js';
import { DEFAULT_LOCALE, isValidLocale, parseLocale } from './locales.js';

/**
 * Options for locale detection
 */
export interface DetectionOptions {
  /** Accept-Language header value */
  acceptLanguageHeader?: string;
  /** Cookie value containing locale */
  localeCookie?: string;
  /** URL path (e.g., '/fr/profile') */
  urlPath?: string;
  /** Query parameter value */
  queryParam?: string;
  /** Text content to analyze */
  contentText?: string;
}

/**
 * Detect locale from Accept-Language header
 */
function detectFromHeader(header: string): SupportedLocale | null {
  // Parse Accept-Language header (e.g., "fr-FR,fr;q=0.9,en;q=0.8")
  const languages = header.split(',').map((lang) => {
    const [code, qValue] = lang.trim().split(';q=');
    return {
      code: code?.trim() ?? '',
      quality: qValue ? parseFloat(qValue) : 1.0,
    };
  });

  // Sort by quality
  languages.sort((a, b) => b.quality - a.quality);

  for (const { code } of languages) {
    const locale = parseLocale(code);
    if (locale !== DEFAULT_LOCALE || code.startsWith('fr')) {
      return locale;
    }
  }

  return null;
}

/**
 * Detect locale from URL path
 */
function detectFromPath(path: string): SupportedLocale | null {
  const match = path.match(/^\/([a-z]{2})(\/|$)/i);
  if (match && match[1]) {
    const locale = parseLocale(match[1]);
    if (isValidLocale(locale)) {
      return locale;
    }
  }
  return null;
}

/**
 * Simple heuristic to detect language from text content
 * Uses common French/English word patterns
 */
function detectFromContent(text: string): SupportedLocale | null {
  const lowerText = text.toLowerCase();

  // French indicators
  const frenchIndicators = [
    /\bje\b/,
    /\bvous\b/,
    /\bnous\b/,
    /\bd['']un\b/,
    /\bd['']une\b/,
    /\bpour\b/,
    /\bdans\b/,
    /\bexpérience\b/,
    /\bcompétences?\b/,
    /\bentreprise\b/,
    /\bposte\b/,
    /\béquipe\b/,
  ];

  // English indicators
  const englishIndicators = [
    /\bthe\b/,
    /\band\b/,
    /\bwith\b/,
    /\bexperience\b/,
    /\bskills?\b/,
    /\bcompany\b/,
    /\bposition\b/,
    /\bteam\b/,
    /\bachieved\b/,
    /\bmanaged\b/,
  ];

  let frenchScore = 0;
  let englishScore = 0;

  for (const pattern of frenchIndicators) {
    if (pattern.test(lowerText)) {
      frenchScore++;
    }
  }

  for (const pattern of englishIndicators) {
    if (pattern.test(lowerText)) {
      englishScore++;
    }
  }

  if (frenchScore > englishScore && frenchScore >= 3) {
    return 'fr-FR';
  }
  if (englishScore > frenchScore && englishScore >= 3) {
    return 'en-US';
  }

  return null;
}

/**
 * Detect locale from multiple sources with priority
 * Priority: path > query > cookie > content > header > default
 *
 * @param options Detection options
 * @returns Detection result with locale and confidence
 */
export function detectLocale(options: DetectionOptions): LanguageDetectionResult {
  // 1. URL path has highest priority (explicit user choice)
  if (options.urlPath) {
    const fromPath = detectFromPath(options.urlPath);
    if (fromPath) {
      return {
        locale: fromPath,
        confidence: 1.0,
        detectedFrom: 'path',
      };
    }
  }

  // 2. Query parameter
  if (options.queryParam) {
    const fromQuery = parseLocale(options.queryParam);
    if (isValidLocale(fromQuery)) {
      return {
        locale: fromQuery,
        confidence: 0.95,
        detectedFrom: 'query',
      };
    }
  }

  // 3. Cookie (user preference)
  if (options.localeCookie) {
    const fromCookie = parseLocale(options.localeCookie);
    if (isValidLocale(fromCookie)) {
      return {
        locale: fromCookie,
        confidence: 0.9,
        detectedFrom: 'cookie',
      };
    }
  }

  // 4. Content analysis
  if (options.contentText && options.contentText.length > 50) {
    const fromContent = detectFromContent(options.contentText);
    if (fromContent) {
      return {
        locale: fromContent,
        confidence: 0.7,
        detectedFrom: 'content',
      };
    }
  }

  // 5. Accept-Language header
  if (options.acceptLanguageHeader) {
    const fromHeader = detectFromHeader(options.acceptLanguageHeader);
    if (fromHeader) {
      return {
        locale: fromHeader,
        confidence: 0.6,
        detectedFrom: 'header',
      };
    }
  }

  // 6. Default to French (system default)
  return {
    locale: DEFAULT_LOCALE,
    confidence: 1.0,
    detectedFrom: 'default',
  };
}
