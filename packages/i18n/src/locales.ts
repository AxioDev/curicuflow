import type { SupportedLocale, LocaleConfig } from './types.js';

/**
 * DEFAULT LOCALE: French (fr-FR)
 * This is the primary language of the system.
 * All UI, prompts, and generated content default to French.
 */
export const DEFAULT_LOCALE: SupportedLocale = 'fr-FR';

/**
 * All supported locales
 */
export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['fr-FR', 'en-US'] as const;

/**
 * Locale configuration with cultural and formatting rules
 */
export const LOCALE_CONFIG: Record<SupportedLocale, LocaleConfig> = {
  'fr-FR': {
    name: 'Français',
    languageCode: 'fr',
    dateFormat: 'dd/MM/yyyy',
    coverLetterStyle: 'formal',
    toneRules: [
      'Utiliser le vouvoiement systématiquement',
      'Formules de politesse complètes et formelles',
      'Structure en paragraphes distincts et équilibrés',
      'Éviter les anglicismes sauf termes techniques établis',
      'Mentionner explicitement le poste et l\'entreprise',
      'Conclure par une demande d\'entretien polie',
    ],
    greetings: {
      formal: 'Madame, Monsieur,',
      informal: 'Bonjour,',
    },
    closingFormulas: [
      'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.',
      'Dans l\'attente de votre réponse, je vous prie d\'agréer, Madame, Monsieur, mes sincères salutations.',
      'Je reste à votre disposition pour un entretien et vous prie d\'agréer, Madame, Monsieur, l\'expression de ma considération distinguée.',
    ],
  },
  'en-US': {
    name: 'English',
    languageCode: 'en',
    dateFormat: 'MM/dd/yyyy',
    coverLetterStyle: 'concise',
    toneRules: [
      'Use results-oriented language',
      'Emphasize action verbs and achievements',
      'Be direct and impactful',
      'Quantify accomplishments when possible',
      'Keep paragraphs short and scannable',
      'Lead with value proposition',
    ],
    greetings: {
      formal: 'Dear Hiring Manager,',
      informal: 'Hello,',
    },
    closingFormulas: [
      'Sincerely,',
      'Best regards,',
      'Thank you for your consideration.',
    ],
  },
} as const;

/**
 * Check if a locale is supported
 */
export function isValidLocale(locale: string): locale is SupportedLocale {
  return SUPPORTED_LOCALES.includes(locale as SupportedLocale);
}

/**
 * Get locale config with fallback to default
 */
export function getLocaleConfig(locale: SupportedLocale): LocaleConfig {
  return LOCALE_CONFIG[locale] ?? LOCALE_CONFIG[DEFAULT_LOCALE];
}

/**
 * Get the language code from a locale (e.g., 'fr-FR' -> 'fr')
 */
export function getLanguageCode(locale: SupportedLocale): string {
  return LOCALE_CONFIG[locale].languageCode;
}

/**
 * Parse a locale string to a supported locale, with fallback
 */
export function parseLocale(localeString: string | undefined | null): SupportedLocale {
  if (!localeString) {
    return DEFAULT_LOCALE;
  }

  // Direct match
  if (isValidLocale(localeString)) {
    return localeString;
  }

  // Try language code match (e.g., 'fr' -> 'fr-FR')
  const languageCode = localeString.split('-')[0]?.toLowerCase();
  for (const locale of SUPPORTED_LOCALES) {
    if (LOCALE_CONFIG[locale].languageCode === languageCode) {
      return locale;
    }
  }

  return DEFAULT_LOCALE;
}
