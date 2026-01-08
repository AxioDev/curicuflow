/**
 * @curicuflow/rag
 *
 * Language-aware RAG (Retrieval Augmented Generation) for CuricuFlow
 *
 * Key features:
 * - Language-aware retrieval (French-first)
 * - Explicit fallback behavior
 * - Never silently mixes languages
 * - Semantic document chunking
 *
 * @example
 * ```typescript
 * import { EmbeddingService, createProfileRetriever, createChunker } from '@curicuflow/rag';
 * import { createProviderFromEnv } from '@curicuflow/llm-providers';
 *
 * // Create embedding service
 * const provider = createProviderFromEnv();
 * const embeddingService = new EmbeddingService(provider);
 *
 * // Create retriever
 * const retriever = createProfileRetriever(embeddingService);
 *
 * // Retrieve relevant chunks
 * const result = await retriever.retrieve({
 *   query: 'Expérience en développement web',
 *   locale: 'fr-FR',
 *   topK: 5,
 *   minScore: 0.7,
 *   allowFallback: false,
 * });
 *
 * // Chunk a document
 * const chunker = createChunker('fr-FR');
 * const chunks = chunker.chunk(cvText);
 * ```
 */

// Types
export type {
  ChunkType,
  DocumentChunk,
  ChunkWithScore,
  RetrievalOptions,
  RetrievalResult,
  ChunkingOptions,
  EmbeddingRequest,
  StoreType,
} from './types.js';

// Embedding service
export { EmbeddingService } from './embeddings.js';

// Retriever
export {
  LanguageAwareRetriever,
  createProfileRetriever,
  createJobRetriever,
} from './retriever.js';

// Chunker
export { DocumentChunker, createChunker } from './chunker.js';
