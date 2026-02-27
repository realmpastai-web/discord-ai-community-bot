import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../types';
import { db } from '../index';

const ModLogsCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('modlogs')
    .setDescription('View recent moderation actions')
    .addIntegerOption(option =>
      option.setName('limit')
        .setDescription('Number of logs to show (max 50)')
        .setMinValue(1)
        .setMaxValue(50)
        .setRequired(false))
    .addUserOption(option =>
      option.setName('user')
        .setDescription('Filter by specific user')
        .setRequired(false)) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const limit = interaction.options.getInteger('limit') || 20;
    const user = interaction.options.getUser('user');

    let logs;
    if (user) {
      logs = await db.all(
        `SELECT * FROM moderation_logs 
         WHERE guild_id = ? AND user_id = ? 
         ORDER BY created_at DESC 
         LIMIT ?`,
        [interaction.guildId, user.id, limit]
      );
    } else {
      logs = await db.all(
        `SELECT * FROM moderation_logs 
         WHERE guild_id = ? 
         ORDER BY created_at DESC 
         LIMIT ?`,
        [interaction.guildId, limit]
      );
    }

    if (logs.length === 0) {
      await interaction.reply({ 
        content: user ? `No moderation logs found for ${user.tag}.` : 'No moderation logs found.',
        ephemeral: true 
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle('📋 Moderation Logs')
      .setColor('#5865F2')
      .setDescription(`Showing ${logs.length} recent actions`)
      .setTimestamp();

    logs.slice(0, 10).forEach((log: any) => {
      const actionEmojis: { [key: string]: string } = {
        'WARN': '⚠️',
        'KICK': '👢',
        'BAN': '🔨',
        'UNBAN': '🔓',
        'SCAN': '🔍',
        'FLAGGED': '🚩',
        'CLEAR_WARNS': '🧹',
      };

      const emoji = actionEmojis[log.action] || '📝';
      const date = new Date(log.created_at).toLocaleDateString();
      
      embed.addFields({
        name: `${emoji} ${log.action} - ${date}`,
        value: `User: <@${log.user_id}>${log.moderator_id ? ` | Mod: <@${log.moderator_id}>` : ''}${log.reason ? `\nReason: ${log.reason.substring(0, 50)}` : ''}`,
        inline: false
      });
    });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

export default ModLogsCommand;
