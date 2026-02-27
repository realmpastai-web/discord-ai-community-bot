import { Message, GuildMember, EmbedBuilder, TextChannel } from 'discord.js';
import { AIService } from './AIService';
import { Database } from '../database/Database';
import { logger } from '../utils/logger';

export class ModerationService {
  private aiService: AIService;
  private db: Database;

  constructor(aiService: AIService, db: Database) {
    this.aiService = aiService;
    this.db = db;
  }

  async moderateMessage(message: Message): Promise<boolean> {
    // Skip bots and empty messages
    if (message.author.bot || !message.content) return false;

    try {
      // Get server settings
      const settings = await this.db.get<{ moderation_enabled: number; moderation_threshold: number; auto_delete_spam: number }>(
        'SELECT moderation_enabled, moderation_threshold, auto_delete_spam FROM server_settings WHERE guild_id = ?',
        [message.guild?.id]
      );

      // Default to enabled if no settings
      const moderationEnabled = settings?.moderation_enabled !== 0;
      const threshold = settings?.moderation_threshold ?? 0.7;
      const autoDelete = settings?.auto_delete_spam === 1;

      if (!moderationEnabled) return false;

      // Run AI moderation
      const result = await this.aiService.moderateMessage(message.content);

      // Log the check
      await this.db.run(
        'INSERT INTO moderation_logs (guild_id, user_id, action, ai_score) VALUES (?, ?, ?, ?)',
        [message.guild?.id, message.author.id, 'SCAN', result.toxicityScore]
      );

      // Take action if toxic
      if (result.isToxic && result.toxicityScore >= threshold) {
        await this.takeAction(message, result);
        return true;
      }

      return false;
    } catch (error) {
      logger.error('Error in message moderation:', error);
      return false;
    }
  }

  private async takeAction(message: Message, result: { toxicityScore: number; suggestion?: string }): Promise<void> {
    const actions: string[] = [];

    try {
      // Delete message if auto-delete is enabled
      const settings = await this.db.get<{ auto_delete_spam: number; log_channel_id: string | null }>(
        'SELECT auto_delete_spam, log_channel_id FROM server_settings WHERE guild_id = ?',
        [message.guild?.id]
      );

      if (settings?.auto_delete_spam === 1) {
        await message.delete();
        actions.push('DELETED');
      }

      // Log to moderation channel
      if (settings?.log_channel_id) {
        const logChannel = message.guild?.channels.cache.get(settings.log_channel_id) as TextChannel;
        if (logChannel) {
          const embed = new EmbedBuilder()
            .setTitle('🛡️ AI Moderation Alert')
            .setColor('#ff6b6b')
            .addFields(
              { name: 'User', value: `${message.author.tag} (${message.author.id})`, inline: true },
              { name: 'Channel', value: `<#${message.channel.id}>`, inline: true },
              { name: 'Toxicity Score', value: `${(result.toxicityScore * 100).toFixed(1)}%`, inline: true },
              { name: 'Message Content', value: message.content.substring(0, 1000) || 'No content' }
            )
            .setTimestamp();

          await logChannel.send({ embeds: [embed] });
        }
      }

      // Log action
      await this.db.run(
        'INSERT INTO moderation_logs (guild_id, user_id, action, reason) VALUES (?, ?, ?, ?)',
        [message.guild?.id, message.author.id, actions.join(',') || 'FLAGGED', `Toxicity: ${result.toxicityScore}`]
      );

      // Send warning to user
      try {
        await message.author.send(
          `⚠️ Your message in **${message.guild?.name}** was flagged by our AI moderation system. ` +
          `Please review our community guidelines.\n\n` +
          `Toxicity Score: ${(result.toxicityScore * 100).toFixed(1)}%`
        );
      } catch {
        // User has DMs disabled
      }

    } catch (error) {
      logger.error('Error taking moderation action:', error);
    }
  }

  async warnUser(guildId: string, userId: string, moderatorId: string, reason: string): Promise<number> {
    await this.db.run(
      'INSERT INTO warns (guild_id, user_id, moderator_id, reason) VALUES (?, ?, ?, ?)',
      [guildId, userId, moderatorId, reason]
    );

    const result = await this.db.get<{ count: number }>(
      'SELECT COUNT(*) as count FROM warns WHERE guild_id = ? AND user_id = ?',
      [guildId, userId]
    );

    // Log the warn
    await this.db.run(
      'INSERT INTO moderation_logs (guild_id, user_id, moderator_id, action, reason) VALUES (?, ?, ?, ?, ?)',
      [guildId, userId, moderatorId, 'WARN', reason]
    );

    return result?.count || 1;
  }

  async getUserWarnings(guildId: string, userId: string): Promise<Array<{ id: number; reason: string; moderator_id: string; created_at: string }>> {
    return this.db.all(
      'SELECT id, reason, moderator_id, created_at FROM warns WHERE guild_id = ? AND user_id = ? ORDER BY created_at DESC',
      [guildId, userId]
    );
  }

  async clearWarnings(guildId: string, userId: string): Promise<number> {
    const result = await this.db.run(
      'DELETE FROM warns WHERE guild_id = ? AND user_id = ?',
      [guildId, userId]
    );

    await this.db.run(
      'INSERT INTO moderation_logs (guild_id, user_id, action, reason) VALUES (?, ?, ?, ?)',
      [guildId, userId, 'CLEAR_WARNS', 'Warnings cleared']
    );

    return result.changes || 0;
  }

  async kickUser(member: GuildMember, moderatorId: string, reason: string): Promise<void> {
    await member.kick(reason);

    await this.db.run(
      'INSERT INTO moderation_logs (guild_id, user_id, moderator_id, action, reason) VALUES (?, ?, ?, ?, ?)',
      [member.guild.id, member.id, moderatorId, 'KICK', reason]
    );
  }

  async banUser(member: GuildMember, moderatorId: string, reason: string, deleteMessageDays: number = 0): Promise<void> {
    await member.ban({ deleteMessageDays, reason });

    await this.db.run(
      'INSERT INTO moderation_logs (guild_id, user_id, moderator_id, action, reason) VALUES (?, ?, ?, ?, ?)',
      [member.guild.id, member.id, moderatorId, 'BAN', reason]
    );
  }

  async unbanUser(guild: any, userId: string, moderatorId: string, reason: string): Promise<void> {
    await guild.members.unban(userId, reason);

    await this.db.run(
      'INSERT INTO moderation_logs (guild_id, user_id, moderator_id, action, reason) VALUES (?, ?, ?, ?, ?)',
      [guild.id, userId, moderatorId, 'UNBAN', reason]
    );
  }

  async getModerationLogs(guildId: string, limit: number = 50): Promise<Array<any>> {
    return this.db.all(
      `SELECT ml.*, 
        (SELECT COUNT(*) FROM warns w WHERE w.guild_id = ml.guild_id AND w.user_id = ml.user_id) as warn_count
       FROM moderation_logs ml 
       WHERE ml.guild_id = ? 
       ORDER BY ml.created_at DESC 
       LIMIT ?`,
      [guildId, limit]
    );
  }
}
