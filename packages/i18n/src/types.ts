/**
 * Supported locales in CuricuFlow
 * fr-FR is the DEFAULT and primary locale
 * en-US is supported as secondary
 */
export type SupportedLocale = 'fr-FR' | 'en-US';

/**
 * Locale configuration for cultural and formatting rules
 */
export interface LocaleConfig {
  /** Display name of the locale */
  name: string;
  /** ISO language code */
  languageCode: string;
  /** Date format pattern */
  dateFormat: string;
  /** Cover letter writing style */
  coverLetterStyle: 'formal' | 'concise';
  /** Tone rules for AI-generated content */
  toneRules: string[];
  /** Greeting formulas */
  greetings: {
    formal: string;
    informal: string;
  };
  /** Closing formulas for letters */
  closingFormulas: string[];
}

/**
 * Language detection result
 */
export interface LanguageDetectionResult {
  locale: SupportedLocale;
  confidence: number;
  detectedFrom: 'header' | 'cookie' | 'path' | 'query' | 'content' | 'default';
}

/**
 * Locale-aware content wrapper
 */
export interface LocalizedContent<T> {
  content: T;
  locale: SupportedLocale;
  generatedAt: Date;
}
