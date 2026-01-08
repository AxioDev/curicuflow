/**
 * @curicuflow/llm-providers
 *
 * Multi-LLM provider abstraction for CuricuFlow
 *
 * This package provides a unified interface for interacting with different LLM providers.
 * OpenAI is the default provider for the MVP.
 *
 * @example
 * ```typescript
 * import { createProvider, createProviderFromEnv } from '@curicuflow/llm-providers';
 *
 * // Create from environment variables (recommended)
 * const provider = createProviderFromEnv();
 *
 * // Or create explicitly
 * const openaiProvider = createProvider('openai', {
 *   apiKey: 'sk-...',
 * });
 *
 * // Generate text (French by default)
 * const result = await provider.generate({
 *   prompt: 'Analysez ce CV et extrayez les compétences principales.',
 *   locale: 'fr-FR',
 * });
 *
 * // Generate embeddings
 * const embedding = await provider.embed({
 *   text: 'Développeur full-stack avec 5 ans d\'expérience',
 *   locale: 'fr-FR',
 * });
 * ```
 */

// Types
export type {
  ProviderType,
  ProviderConfig,
  GenerateOptions,
  GenerateResult,
  EmbedOptions,
  EmbedResult,
  EmbedBatchOptions,
  EmbedBatchResult,
  StructuredOutputOptions,
  LLMProvider,
  ProviderHealth,
} from './types.js';

// Factory
export {
  createProvider,
  createProviderFromEnv,
  isProviderSupported,
  getSupportedProviders,
  DEFAULT_PROVIDER,
} from './factory.js';

// Adapters (for advanced usage)
export { OpenAIAdapter } from './adapters/openai.js';
export { AnthropicAdapter } from './adapters/anthropic.js';
export { BaseLLMAdapter } from './adapters/base.js';
