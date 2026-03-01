import { Events, GuildMember, EmbedBuilder } from 'discord.js';
import { analyticsService, aiService } from '../index';
import { logger } from '../utils/logger';

export default {
  name: Events.GuildMemberAdd,
  once: false,
  async execute(member: GuildMember) {
    logger.info(`New member joined: ${member.user.tag} (${member.guild.name})`);
    
    // Track analytics
    await analyticsService.trackMemberJoin(member.guild.id);

    // Send welcome message if configured
    interface WelcomeSettings {
      welcome_message: string;
    }
    const settings = await analyticsService['db'].get<WelcomeSettings>(
      'SELECT welcome_message FROM server_settings WHERE guild_id = ?',
      [member.guild.id]
    );

    if (settings?.welcome_message) {
      try {
        await member.send(settings.welcome_message);
      } catch {
        // User has DMs disabled
      }
    }

    // Log to system channel
    const systemChannel = member.guild.systemChannel;
    if (systemChannel) {
      try {
        const welcomeMsg = await aiService.generateWelcomeMessage(
          member.guild.name,
          member.user.username
        );

        const embed = new EmbedBuilder()
          .setTitle('👋 Welcome!')
          .setDescription(welcomeMsg.content)
          .setColor('#00ff00')
          .setThumbnail(member.user.displayAvatarURL())
          .addFields(
            { name: 'Member', value: `${member.user.tag}`, inline: true },
            { name: 'Member Count', value: `${member.guild.memberCount}`, inline: true }
          )
          .setTimestamp();

        await systemChannel.send({ embeds: [embed] });
      } catch (error) {
        logger.error('Error sending welcome message:', error);
      }
    }
  },
};
