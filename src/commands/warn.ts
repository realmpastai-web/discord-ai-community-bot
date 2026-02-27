import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../types';
import { db, moderationService, analyticsService, aiService } from '../index';

const WarnCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warn a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(option =>
      option.setName('user')
        .setDescription('The user to warn')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('reason')
        .setDescription('Reason for the warning')
        .setRequired(true)) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const user = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason', true);
    const member = await interaction.guild?.members.fetch(user.id);

    if (!member) {
      await interaction.reply({ content: '❌ User not found in this server.', ephemeral: true });
      return;
    }

    if (member.id === interaction.user.id) {
      await interaction.reply({ content: '❌ You cannot warn yourself!', ephemeral: true });
      return;
    }

    if (member.permissions.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({ content: '❌ You cannot warn an administrator.', ephemeral: true });
      return;
    }

    const warnCount = await moderationService.warnUser(
      interaction.guildId!,
      user.id,
      interaction.user.id,
      reason
    );

    const embed = new EmbedBuilder()
      .setTitle('⚠️ User Warned')
      .setColor('#ffa500')
      .addFields(
        { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
        { name: 'Warned By', value: `${interaction.user.tag}`, inline: true },
        { name: 'Total Warnings', value: warnCount.toString(), inline: true },
        { name: 'Reason', value: reason }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    // Notify user
    try {
      await user.send(`⚠️ You have been warned in **${interaction.guild?.name}**\nReason: ${reason}\nTotal warnings: ${warnCount}`);
    } catch {
      // User has DMs disabled
    }

    // Auto-kick on 3 warnings
    if (warnCount >= 3) {
      try {
        await moderationService.kickUser(member, interaction.user.id, `Reached ${warnCount} warnings`);
        await interaction.followUp({ content: `🚪 ${user.tag} has been automatically kicked for reaching ${warnCount} warnings.` });
      } catch (error) {
        await interaction.followUp({ content: `⚠️ Failed to kick ${user.tag}. Please check permissions.`, ephemeral: true });
      }
    }
  },
};

export default WarnCommand;
