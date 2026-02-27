import { Events, Message, GuildMember, EmbedBuilder } from 'discord.js';
import { moderationService, analyticsService, aiService, db } from '../index';
import { logger } from '../utils/logger';

export default {
  name: Events.MessageCreate,
  once: false,
  async execute(message: Message) {
    // Skip bots
    if (message.author.bot) return;

    // Track analytics
    await analyticsService.trackMessage(message);

    // Skip DMs
    if (!message.guild) return;

    // AI Moderation
    const wasFlagged = await moderationService.moderateMessage(message);
    
    if (wasFlagged) {
      logger.info(`Message from ${message.author.tag} was flagged by AI moderation`);
    }
  },
};
