import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../types';
import { aiService } from '../index';

const AICheckCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('aicheck')
    .setDescription('Check if a message would be flagged by AI moderation')
    .addStringOption(option =>
      option.setName('message')
        .setDescription('The message to analyze')
        .setRequired(true)) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({ ephemeral: true });

    const message = interaction.options.getString('message', true);

    try {
      const result = await aiService.moderateMessage(message);

      const embed = new EmbedBuilder()
        .setTitle('🤖 AI Content Analysis')
        .setColor(result.isToxic ? '#ff6b6b' : '#00ff00')
        .addFields(
          { name: '📊 Toxicity Score', value: `${(result.toxicityScore * 100).toFixed(1)}%`, inline: true },
          { name: '⚠️ Flagged', value: result.isToxic ? 'Yes' : 'No', inline: true },
          { name: '\u200B', value: '\u200B', inline: true },
          { name: '😡 Hate', value: `${((result.categories.hate || 0) * 100).toFixed(0)}%`, inline: true },
          { name: '🗣️ Harassment', value: `${((result.categories.harassment || 0) * 100).toFixed(0)}%`, inline: true },
          { name: '💔 Self-Harm', value: `${((result.categories.selfHarm || 0) * 100).toFixed(0)}%`, inline: true },
          { name: '🔞 Sexual', value: `${((result.categories.sexual || 0) * 100).toFixed(0)}%`, inline: true },
          { name: '⚔️ Violence', value: `${((result.categories.violence || 0) * 100).toFixed(0)}%`, inline: true }
        )
        .setTimestamp();

      if (result.suggestion) {
        embed.addFields({ name: '💡 AI Suggestion', value: result.suggestion });
      }

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      await interaction.editReply({ content: '❌ Failed to analyze message. Please try again.' });
    }
  },
};

export default AICheckCommand;
