import { Events, GuildMember } from 'discord.js';
import { analyticsService } from '../index';
import { logger } from '../utils/logger';

export default {
  name: Events.GuildMemberRemove,
  once: false,
  async execute(member: GuildMember) {
    logger.info(`Member left: ${member.user.tag} (${member.guild.name})`);
    
    // Track analytics
    await analyticsService.trackMemberLeave(member.guild.id);
  },
};
