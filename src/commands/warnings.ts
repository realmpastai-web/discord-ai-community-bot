import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../types';
import { moderationService } from '../index';

const WarningsCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('warnings')
    .setDescription('View warnings for a user')
    .addUserOption(option =>
      option.setName('user')
        .setDescription('The user to check warnings for')
        .setRequired(true)) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const user = interaction.options.getUser('user', true);

    const warnings = await moderationService.getUserWarnings(interaction.guildId!, user.id);

    if (warnings.length === 0) {
      await interaction.reply({ content: `✅ ${user.tag} has no warnings.`, ephemeral: true });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle(`⚠️ Warnings for ${user.tag}`)
      .setColor('#ffa500')
      .setDescription(`Total warnings: ${warnings.length}`)
      .setTimestamp();

    warnings.slice(0, 10).forEach((warn, index) => {
      embed.addFields({
        name: `Warning #${index + 1} - ${new Date(warn.created_at).toLocaleDateString()}`,
        value: `Reason: ${warn.reason}\nModerator: <@${warn.moderator_id}>`
      });
    });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

export default WarningsCommand;
