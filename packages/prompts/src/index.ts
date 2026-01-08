/**
 * @curicuflow/prompts
 *
 * Versioned, localized prompt templates for CuricuFlow
 *
 * Key features:
 * - French-first prompt templates
 * - Version control for prompts
 * - Variable interpolation
 * - Anti-hallucination rules built-in
 *
 * @example
 * ```typescript
 * import { getPrompt, loadTemplate } from '@curicuflow/prompts';
 *
 * // Get a compiled prompt with variables
 * const compiled = getPrompt('cover-letter', {
 *   candidateName: 'Jean Dupont',
 *   jobTitle: 'Développeur Full-Stack',
 *   companyName: 'TechCorp',
 *   relevantExperiences: '- 5 ans chez StartupX\n- Lead technique chez AgenceY',
 *   relevantSkills: 'React, Node.js, PostgreSQL',
 *   matchingPoints: 'Expérience en startup, stack technique identique',
 *   closingFormula: 'Je vous prie d\'agréer...',
 * }, {
 *   locale: 'fr-FR',
 *   version: 1,
 * });
 *
 * console.log(compiled.prompt);
 * ```
 */

// Types
export type {
  PromptName,
  PromptMetadata,
  PromptTemplate,
  PromptVariables,
  CompiledPrompt,
} from './types.js';

// Loader
export {
  loadTemplate,
  compilePrompt,
  getPrompt,
  clearTemplateCache,
} from './loader.js';
