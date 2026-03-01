import { Guild, GuildMember, Message } from 'discord.js';
import { Database } from '../database/Database';
import { logger } from '../utils/logger';
import cron from 'node-cron';

export class AnalyticsService {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
    this.startScheduledTasks();
  }

  private startScheduledTasks(): void {
    // Daily analytics aggregation at midnight
    cron.schedule('0 0 * * *', () => {
      this.aggregateDailyStats();
    });

    logger.info('Analytics scheduled tasks started');
  }

  async trackMessage(message: Message): Promise<void> {
    if (message.author.bot) return;

    const guildId = message.guild?.id;
    const userId = message.author.id;

    if (!guildId) return;

    await this.db.run(
      `INSERT INTO user_activity (guild_id, user_id, messages_count, last_active) 
       VALUES (?, ?, 1, datetime('now'))
       ON CONFLICT(guild_id, user_id) 
       DO UPDATE SET 
         messages_count = messages_count + 1,
         last_active = datetime('now')`,
      [guildId, userId]
    );

    // Update today's message count
    await this.db.run(
      `INSERT INTO analytics (guild_id, date, messages_sent) 
       VALUES (?, date('now'), 1)
       ON CONFLICT(guild_id, date) 
       DO UPDATE SET messages_sent = messages_sent + 1`,
      [guildId]
    );
  }

  async trackReaction(guildId: string, userId: string): Promise<void> {
    await this.db.run(
      `INSERT INTO user_activity (guild_id, user_id, reactions_count, last_active) 
       VALUES (?, ?, 1, datetime('now'))
       ON CONFLICT(guild_id, user_id) 
       DO UPDATE SET 
         reactions_count = reactions_count + 1,
         last_active = datetime('now')`,
      [guildId, userId]
    );
  }

  async trackVoiceActivity(guildId: string, userId: string, minutes: number): Promise<void> {
    await this.db.run(
      `INSERT INTO user_activity (guild_id, user_id, voice_minutes, last_active) 
       VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(guild_id, user_id) 
       DO UPDATE SET 
         voice_minutes = voice_minutes + ?,
         last_active = datetime('now')`,
      [guildId, userId, minutes, minutes]
    );
  }

  async trackMemberJoin(guildId: string): Promise<void> {
    await this.db.run(
      `INSERT INTO analytics (guild_id, date, new_members) 
       VALUES (?, date('now'), 1)
       ON CONFLICT(guild_id, date) 
       DO UPDATE SET new_members = new_members + 1`,
      [guildId]
    );
  }

  async trackMemberLeave(guildId: string): Promise<void> {
    await this.db.run(
      `INSERT INTO analytics (guild_id, date, left_members) 
       VALUES (?, date('now'), 1)
       ON CONFLICT(guild_id, date) 
       DO UPDATE SET left_members = left_members + 1`,
      [guildId]
    );
  }

  async getServerStats(guildId: string, days: number = 30): Promise<any> {
    const activity = await this.db.get<{ total_messages: number; active_users: number }>(
      `SELECT 
        SUM(messages_count) as total_messages,
        COUNT(DISTINCT user_id) as active_users
       FROM user_activity 
       WHERE guild_id = ? AND last_active >= datetime('now', '-${days} days')`,
      [guildId]
    );

    interface DailyStats {
      date: string;
      new_members: number;
      left_members: number;
      messages_sent: number;
    }
    const dailyStats = await this.db.all<DailyStats>(
      `SELECT date, new_members, left_members, messages_sent
       FROM analytics 
       WHERE guild_id = ? AND date >= date('now', '-${days} days')
       ORDER BY date DESC`,
      [guildId]
    );

    const topUsers = await this.db.all<
      Array<{ user_id: string; messages_count: number; reactions_count: number; voice_minutes: number }>
    >(
      `SELECT user_id, messages_count, reactions_count, voice_minutes
       FROM user_activity 
       WHERE guild_id = ?
       ORDER BY messages_count DESC
       LIMIT 10`,
      [guildId]
    );

    const totalJoins = dailyStats.reduce((sum: number, day: DailyStats) => sum + day.new_members, 0);
    const totalLeaves = dailyStats.reduce((sum: number, day: DailyStats) => sum + day.left_members, 0);
    const netGrowth = totalJoins - totalLeaves;

    return {
      summary: {
        totalMessages: activity?.total_messages || 0,
        activeUsers: activity?.active_users || 0,
        netGrowth,
        totalJoins,
        totalLeaves,
        avgMessagesPerDay: Math.round((activity?.total_messages || 0) / days),
      },
      dailyStats,
      topUsers,
    };
  }

  async getUserActivity(guildId: string, userId: string): Promise<any> {
    return this.db.get(
      `SELECT 
        messages_count,
        reactions_count,
        voice_minutes,
        last_active
       FROM user_activity 
       WHERE guild_id = ? AND user_id = ?`,
      [guildId, userId]
    );
  }

  private async aggregateDailyStats(): Promise<void> {
    logger.info('Running daily analytics aggregation');
    // Additional aggregation logic can be added here
  }
}
