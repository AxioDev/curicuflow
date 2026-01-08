import { getDb, users, profiles, applications, outcomeFeedback, eq } from '@curicuflow/db';
import type { SupportedLocale } from '@curicuflow/i18n';
import { DEFAULT_LOCALE } from '@curicuflow/i18n';
import type {
  ProfileMemory,
  ApplicationRecord,
  OutcomeRecord,
  ApplicationHistorySummary,
  UserPreferences,
  CachedProfileAnalysis,
} from './types.js';

/**
 * Long-term memory manager for persistent user data
 */
export class LongTermMemory {
  private db = getDb();

  /**
   * Get profile memory for a user
   */
  async getProfileMemory(userId: string): Promise<ProfileMemory | null> {
    // Get user preferences
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId));

    if (!user) {
      return null;
    }

    // Get profile data
    const [profile] = await this.db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, userId));

    // Get application history
    const userApplications = await this.db
      .select()
      .from(applications)
      .where(eq(applications.userId, userId));

    // Calculate application history summary
    const applicationHistory = this.calculateApplicationHistory(userApplications);

    // Build profile memory
    const profileMemory: ProfileMemory = {
      userId,
      preferences: {
        preferredLocale: user.preferredLocale as SupportedLocale,
        preferredJobTypes: [],
        preferredLocations: [],
      },
      applicationHistory,
    };

    // Add cached analysis if available
    if (profile?.parsedData && profile.lastAnalyzedAt) {
      profileMemory.cachedAnalysis = {
        profileId: profile.id,
        analyzedAt: profile.lastAnalyzedAt,
        skills: (profile.parsedData as any).skills ?? [],
        experienceSummary: (profile.parsedData as any).experienceSummary ?? '',
        strongPoints: (profile.parsedData as any).strongPoints ?? [],
        areasForImprovement: (profile.parsedData as any).areasForImprovement ?? [],
      };
    }

    return profileMemory;
  }

  /**
   * Update profile memory
   */
  async updateProfileMemory(
    userId: string,
    update: Partial<ProfileMemory>
  ): Promise<void> {
    // Update user preferences if provided
    if (update.preferences) {
      await this.db
        .update(users)
        .set({
          preferredLocale: update.preferences.preferredLocale,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));
    }

    // Update cached analysis if provided
    if (update.cachedAnalysis) {
      const [profile] = await this.db
        .select()
        .from(profiles)
        .where(eq(profiles.userId, userId));

      if (profile) {
        await this.db
          .update(profiles)
          .set({
            parsedData: {
              skills: update.cachedAnalysis.skills,
              experienceSummary: update.cachedAnalysis.experienceSummary,
              strongPoints: update.cachedAnalysis.strongPoints,
              areasForImprovement: update.cachedAnalysis.areasForImprovement,
            },
            lastAnalyzedAt: update.cachedAnalysis.analyzedAt,
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, profile.id));
      }
    }
  }

  /**
   * Record a new application
   */
  async recordApplication(
    userId: string,
    application: ApplicationRecord
  ): Promise<void> {
    await this.db
      .update(applications)
      .set({
        matchScore: application.matchScore,
        status: application.status as any,
        updatedAt: new Date(),
      })
      .where(eq(applications.id, application.applicationId));
  }

  /**
   * Record application outcome
   */
  async recordOutcome(userId: string, outcome: OutcomeRecord): Promise<void> {
    // Insert outcome feedback
    await this.db
      .insert(outcomeFeedback)
      .values({
        applicationId: outcome.applicationId,
        outcome: outcome.outcome,
        feedbackText: outcome.feedbackText,
        interviewStages: outcome.interviewStages,
      });

    // Update application status
    const statusMap: Record<string, string> = {
      accepted: 'accepted',
      rejected: 'rejected',
      interview: 'interview',
      'no-response': 'sent',
    };

    await this.db
      .update(applications)
      .set({
        status: statusMap[outcome.outcome] as any,
        updatedAt: new Date(),
      })
      .where(eq(applications.id, outcome.applicationId));
  }

  /**
   * Get user preferences
   */
  async getUserPreferences(userId: string): Promise<UserPreferences | null> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId));

    if (!user) {
      return null;
    }

    return {
      preferredLocale: user.preferredLocale as SupportedLocale,
      preferredJobTypes: [],
      preferredLocations: [],
    };
  }

  /**
   * Update user preferences
   */
  async updateUserPreferences(
    userId: string,
    preferences: Partial<UserPreferences>
  ): Promise<void> {
    const updates: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (preferences.preferredLocale) {
      updates.preferredLocale = preferences.preferredLocale;
    }

    await this.db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId));
  }

  /**
   * Calculate application history summary
   */
  private calculateApplicationHistory(
    apps: Array<{ matchScore: number | null; status: string | null }>
  ): ApplicationHistorySummary {
    const total = apps.length;
    const successful = apps.filter((a) => a.status === 'accepted').length;
    const scores = apps
      .filter((a) => a.matchScore !== null)
      .map((a) => a.matchScore!);
    const avgScore = scores.length > 0
      ? scores.reduce((a, b) => a + b, 0) / scores.length
      : 0;

    return {
      totalApplications: total,
      successfulApplications: successful,
      averageMatchScore: avgScore,
      topPerformingSkills: [],
      commonFeedback: [],
    };
  }
}
