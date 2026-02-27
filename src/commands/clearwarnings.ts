import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../types';
import { moderationService } from '../index';

const ClearWarningsCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('clearwarnings')
    .setDescription('Clear all warnings for a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(option =>
      option.setName('user')
        .setDescription('The user to clear warnings for')
        .setRequired(true)) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const user = interaction.options.getUser('user', true);

    const clearedCount = await moderationService.clearWarnings(interaction.guildId!, user.id);

    const embed = new EmbedBuilder()
      .setTitle('✅ Warnings Cleared')
      .setColor('#00ff00')
      .setDescription(`Cleared ${clearedCount} warning(s) for ${user.tag}`)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};

export default ClearWarningsCommand;
