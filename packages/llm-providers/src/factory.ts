import type { LLMProvider, ProviderConfig, ProviderType } from './types.js';
import { OpenAIAdapter } from './adapters/openai.js';
import { AnthropicAdapter } from './adapters/anthropic.js';

/**
 * Default provider type for the MVP
 */
export const DEFAULT_PROVIDER: ProviderType = 'openai';

/**
 * Registry of provider constructors
 */
const PROVIDER_REGISTRY: Record<ProviderType, new (config: ProviderConfig) => LLMProvider> = {
  openai: OpenAIAdapter,
  anthropic: AnthropicAdapter,
  gemini: OpenAIAdapter, // Placeholder - not implemented
  local: OpenAIAdapter,  // Placeholder - not implemented
};

/**
 * Create an LLM provider instance
 *
 * @param type Provider type to create
 * @param config Provider configuration
 * @returns LLM provider instance
 *
 * @example
 * ```typescript
 * const provider = createProvider('openai', {
 *   apiKey: process.env.OPENAI_API_KEY,
 * });
 *
 * const result = await provider.generate({
 *   prompt: 'Bonjour, comment allez-vous ?',
 *   locale: 'fr-FR',
 * });
 * ```
 */
export function createProvider(type: ProviderType, config: ProviderConfig): LLMProvider {
  const ProviderClass = PROVIDER_REGISTRY[type];

  if (!ProviderClass) {
    throw new Error(
      `Unknown provider type: ${type}. ` +
      `Supported providers: ${Object.keys(PROVIDER_REGISTRY).join(', ')}`
    );
  }

  if (type !== 'openai' && type !== 'anthropic') {
    console.warn(
      `Provider '${type}' is not fully implemented. ` +
      `Falling back to OpenAI behavior. Use 'openai' for production.`
    );
  }

  return new ProviderClass(config);
}

/**
 * Create a provider from environment variables
 *
 * @param type Provider type (defaults to LLM_PROVIDER env var or 'openai')
 * @returns LLM provider instance
 */
export function createProviderFromEnv(type?: ProviderType): LLMProvider {
  const providerType = type ?? (process.env.LLM_PROVIDER as ProviderType) ?? DEFAULT_PROVIDER;

  const config: ProviderConfig = {
    apiKey: '',
    organizationId: undefined,
    baseUrl: undefined,
  };

  switch (providerType) {
    case 'openai':
      config.apiKey = process.env.OPENAI_API_KEY ?? '';
      config.organizationId = process.env.OPENAI_ORG_ID;
      break;
    case 'anthropic':
      config.apiKey = process.env.ANTHROPIC_API_KEY ?? '';
      break;
    default:
      config.apiKey = process.env.OPENAI_API_KEY ?? '';
  }

  if (!config.apiKey) {
    throw new Error(
      `API key not found for provider '${providerType}'. ` +
      `Set the appropriate environment variable.`
    );
  }

  return createProvider(providerType, config);
}

/**
 * Check if a provider type is supported
 */
export function isProviderSupported(type: string): type is ProviderType {
  return type in PROVIDER_REGISTRY;
}

/**
 * Get list of all supported provider types
 */
export function getSupportedProviders(): ProviderType[] {
  return Object.keys(PROVIDER_REGISTRY) as ProviderType[];
}
