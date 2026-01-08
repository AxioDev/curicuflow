import type { SupportedLocale } from '@curicuflow/i18n';

/**
 * Prompt template names
 */
export type PromptName =
  | 'profile-analysis'
  | 'job-matching'
  | 'cover-letter'
  | 'cv-adaptation'
  | 'skill-extraction'
  | 'experience-summary';

/**
 * Prompt template metadata
 */
export interface PromptMetadata {
  name: PromptName;
  version: number;
  locale: SupportedLocale;
  description: string;
  variables: string[];
}

/**
 * Loaded prompt template
 */
export interface PromptTemplate {
  metadata: PromptMetadata;
  content: string;
}

/**
 * Variables for prompt interpolation
 */
export type PromptVariables = Record<string, string | number | boolean | string[]>;

/**
 * Prompt compilation result
 */
export interface CompiledPrompt {
  prompt: string;
  metadata: PromptMetadata;
  usedVariables: string[];
  missingVariables: string[];
}
