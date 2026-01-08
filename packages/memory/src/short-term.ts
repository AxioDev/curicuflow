import { getDb, sessions, eq, and, gt, lt } from '@curicuflow/db';
import type { SupportedLocale } from '@curicuflow/i18n';
import { DEFAULT_LOCALE } from '@curicuflow/i18n';
import type { SessionContext, ActionRecord } from './types.js';

/**
 * Default session expiry time (24 hours)
 */
const DEFAULT_SESSION_EXPIRY_MS = 24 * 60 * 60 * 1000;

/**
 * Maximum number of recent actions to keep
 */
const MAX_RECENT_ACTIONS = 50;

/**
 * Create an empty session context
 */
function createEmptyContext(): SessionContext {
  return {
    conversationState: {
      step: 'initial',
      collectedData: {},
      pendingClarifications: [],
    },
    recentActions: [],
    tempData: {},
  };
}

/**
 * Short-term memory manager for session-based context
 */
export class ShortTermMemory {
  private db = getDb();

  /**
   * Create a new session
   */
  async createSession(userId: string, locale: SupportedLocale = DEFAULT_LOCALE): Promise<string> {
    const expiresAt = new Date(Date.now() + DEFAULT_SESSION_EXPIRY_MS);
    const context = createEmptyContext();

    const [session] = await this.db
      .insert(sessions)
      .values({
        userId,
        locale,
        context,
        expiresAt,
      })
      .returning({ id: sessions.id });

    return session!.id;
  }

  /**
   * Get session context by session ID
   */
  async getSessionContext(sessionId: string): Promise<SessionContext | null> {
    const [session] = await this.db
      .select()
      .from(sessions)
      .where(
        and(
          eq(sessions.id, sessionId),
          gt(sessions.expiresAt, new Date())
        )
      );

    if (!session) {
      return null;
    }

    return session.context as SessionContext ?? createEmptyContext();
  }

  /**
   * Update session context
   */
  async updateSessionContext(
    sessionId: string,
    update: Partial<SessionContext>
  ): Promise<void> {
    const current = await this.getSessionContext(sessionId);
    if (!current) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    const merged: SessionContext = {
      ...current,
      ...update,
      conversationState: {
        ...current.conversationState,
        ...update.conversationState,
      },
      tempData: {
        ...current.tempData,
        ...update.tempData,
      },
    };

    // Trim recent actions if too many
    if (merged.recentActions.length > MAX_RECENT_ACTIONS) {
      merged.recentActions = merged.recentActions.slice(-MAX_RECENT_ACTIONS);
    }

    await this.db
      .update(sessions)
      .set({
        context: merged,
        updatedAt: new Date(),
      })
      .where(eq(sessions.id, sessionId));
  }

  /**
   * Add an action to the session history
   */
  async recordAction(sessionId: string, action: string, result?: unknown): Promise<void> {
    const context = await this.getSessionContext(sessionId);
    if (!context) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    const actionRecord: ActionRecord = {
      action,
      timestamp: new Date(),
      result,
    };

    await this.updateSessionContext(sessionId, {
      recentActions: [...context.recentActions, actionRecord],
    });
  }

  /**
   * Update conversation state
   */
  async updateConversationState(
    sessionId: string,
    step: string,
    data?: Record<string, unknown>
  ): Promise<void> {
    const context = await this.getSessionContext(sessionId);
    if (!context) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    await this.updateSessionContext(sessionId, {
      conversationState: {
        ...context.conversationState,
        step,
        collectedData: {
          ...context.conversationState.collectedData,
          ...data,
        },
      },
    });
  }

  /**
   * Delete a session
   */
  async deleteSession(sessionId: string): Promise<void> {
    await this.db
      .delete(sessions)
      .where(eq(sessions.id, sessionId));
  }

  /**
   * Clean up expired sessions
   */
  async cleanupExpiredSessions(): Promise<number> {
    const result = await this.db
      .delete(sessions)
      .where(lt(sessions.expiresAt, new Date()))
      .returning({ id: sessions.id });

    return result.length;
  }

  /**
   * Extend session expiry
   */
  async extendSession(sessionId: string, additionalMs?: number): Promise<void> {
    const extension = additionalMs ?? DEFAULT_SESSION_EXPIRY_MS;
    const newExpiry = new Date(Date.now() + extension);

    await this.db
      .update(sessions)
      .set({
        expiresAt: newExpiry,
        updatedAt: new Date(),
      })
      .where(eq(sessions.id, sessionId));
  }
}
