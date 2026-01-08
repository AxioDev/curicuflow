import type { SupportedLocale } from '@curicuflow/i18n';

/**
 * Chunk types for document segmentation
 */
export type ChunkType =
  | 'experience'
  | 'skill'
  | 'education'
  | 'summary'
  | 'project'
  | 'certification'
  | 'language'
  | 'other';

/**
 * A document chunk with embedding
 */
export interface DocumentChunk {
  id: string;
  content: string;
  chunkType: ChunkType;
  locale: SupportedLocale;
  embedding?: number[];
  metadata?: Record<string, unknown>;
  confidence?: number;
  sourceReference?: string;
}

/**
 * A chunk with similarity score from retrieval
 */
export interface ChunkWithScore extends DocumentChunk {
  similarity: number;
}

/**
 * Options for document retrieval
 */
export interface RetrievalOptions {
  /** Query text to search for */
  query: string;
  /** Target locale for retrieval */
  locale: SupportedLocale;
  /** Number of results to return */
  topK: number;
  /** Minimum similarity score (0-1) */
  minScore: number;
  /** Allow fallback to other locales if insufficient results */
  allowFallback: boolean;
  /** Filter by chunk types */
  chunkTypes?: ChunkType[];
  /** Additional metadata filters */
  metadataFilters?: Record<string, unknown>;
}

/**
 * Result of document retrieval
 */
export interface RetrievalResult {
  /** Retrieved chunks with scores */
  chunks: ChunkWithScore[];
  /** Locale used for retrieval */
  locale: SupportedLocale;
  /** Whether fallback to other locales was used */
  usedFallback: boolean;
  /** Reason for fallback if used */
  fallbackReason?: string;
  /** Total chunks considered */
  totalConsidered: number;
  /** Query embedding used */
  queryEmbedding?: number[];
}

/**
 * Options for chunking text
 */
export interface ChunkingOptions {
  /** Maximum chunk size in characters */
  maxChunkSize: number;
  /** Overlap between chunks in characters */
  overlap: number;
  /** Preserve sentence boundaries */
  preserveSentences: boolean;
  /** Locale for language-specific processing */
  locale: SupportedLocale;
}

/**
 * Embedding request
 */
export interface EmbeddingRequest {
  text: string;
  locale: SupportedLocale;
}

/**
 * Store type for retrieval
 */
export type StoreType = 'profile' | 'job' | 'prompt';
