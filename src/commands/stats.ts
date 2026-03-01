import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../types';
import { analyticsService, aiService } from '../index';

const StatsCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('stats')
    .setDescription('View server statistics and analytics')
    .addIntegerOption(option =>
      option.setName('days')
        .setDescription('Number of days to show stats for')
        .setMinValue(1)
        .setMaxValue(90)
        .setRequired(false)) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply();

    const days = interaction.options.getInteger('days') || 30;

    try {
      const stats = await analyticsService.getServerStats(interaction.guildId!, days);

      const embed = new EmbedBuilder()
        .setTitle(`📊 Server Statistics (Last ${days} days)`)
        .setColor('#5865F2')
        .addFields(
          { name: '💬 Total Messages', value: stats.summary.totalMessages.toLocaleString(), inline: true },
          { name: '👥 Active Users', value: stats.summary.activeUsers.toLocaleString(), inline: true },
          { name: '📈 Avg Messages/Day', value: stats.summary.avgMessagesPerDay.toLocaleString(), inline: true },
          { name: '✅ New Members', value: stats.summary.totalJoins.toLocaleString(), inline: true },
          { name: '❌ Members Left', value: stats.summary.totalLeaves.toLocaleString(), inline: true },
          { name: '📊 Net Growth', value: `${stats.summary.netGrowth > 0 ? '+' : ''}${stats.summary.netGrowth}`, inline: true }
        )
        .setTimestamp();

      // Add top users section if available
      if (stats.topUsers.length > 0) {
        const topUsersText = stats.topUsers
          .slice(0, 5)
          .map((user: { user_id: string; messages_count: number }, i: number) => `${i + 1}. <@${user.user_id}> - ${user.messages_count} msgs`)
          .join('\n');
        embed.addFields({ name: '🏆 Top Active Users', value: topUsersText });
      }

      await interaction.editReply({ embeds: [embed] });

      // Generate AI insights
      const activityData = `
        Messages: ${stats.summary.totalMessages}
        Active Users: ${stats.summary.activeUsers}
        New Members: ${stats.summary.totalJoins}
        Left Members: ${stats.summary.totalLeaves}
      `;

      const insight = await aiService.generateCommunityInsight(activityData);
      
      if (insight.content && insight.content.length > 10) {
        const insightEmbed = new EmbedBuilder()
          .setTitle('🤖 AI Community Insights')
          .setColor('#00d4aa')
          .setDescription(insight.content)
          .setFooter({ text: 'Powered by AI' });

        await interaction.followUp({ embeds: [insightEmbed] });
      }
    } catch (error) {
      await interaction.editReply({ content: '❌ Failed to fetch statistics. Please try again later.' });
    }
  },
};

export default StatsCommand;
