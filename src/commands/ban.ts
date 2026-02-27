import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../types';
import { moderationService } from '../index';

const BanCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a user from the server')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(option =>
      option.setName('user')
        .setDescription('The user to ban')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('reason')
        .setDescription('Reason for banning')
        .setRequired(false))
    .addIntegerOption(option =>
      option.setName('delete_messages')
        .setDescription('Delete messages from the last X days')
        .setMinValue(0)
        .setMaxValue(7)
        .setRequired(false)) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const user = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const deleteDays = interaction.options.getInteger('delete_messages') || 0;

    const member = await interaction.guild?.members.fetch(user.id).catch(() => null);

    if (member && !member.bannable) {
      await interaction.reply({ content: '❌ I cannot ban this user. They may have higher permissions.', ephemeral: true });
      return;
    }

    try {
      if (member) {
        await moderationService.banUser(member, interaction.user.id, reason, deleteDays);
      } else {
        // Ban by user ID if not in server
        await interaction.guild?.members.ban(user.id, { deleteMessageDays: deleteDays, reason });
      }

      const embed = new EmbedBuilder()
        .setTitle('🔨 User Banned')
        .setColor('#ff0000')
        .addFields(
          { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
          { name: 'Banned By', value: `${interaction.user.tag}`, inline: true },
          { name: 'Reason', value: reason },
          { name: 'Messages Deleted', value: deleteDays > 0 ? `${deleteDays} days` : 'None' }
        )
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      await interaction.reply({ content: '❌ Failed to ban user. Please check my permissions.', ephemeral: true });
    }
  },
};

export default BanCommand;
