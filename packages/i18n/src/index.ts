/**
 * @curicuflow/i18n
 *
 * Internationalization utilities for CuricuFlow
 *
 * IMPORTANT: French (fr-FR) is the DEFAULT language.
 * All UI, prompts, and generated content default to French.
 */

// Types
export type {
  SupportedLocale,
  LocaleConfig,
  LanguageDetectionResult,
  LocalizedContent,
} from './types.js';

// Locale configuration and utilities
export {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  LOCALE_CONFIG,
  isValidLocale,
  getLocaleConfig,
  getLanguageCode,
  parseLocale,
} from './locales.js';

// Language detection
export { detectLocale, type DetectionOptions } from './detector.js';
