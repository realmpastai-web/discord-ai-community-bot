import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder, ChannelType } from 'discord.js';
import { Command } from '../types';
import { db } from '../index';

const SettingsCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('settings')
    .setDescription('Configure bot settings')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('view')
        .setDescription('View current settings'))
    .addSubcommand(subcommand =>
      subcommand
        .setName('moderation')
        .setDescription('Configure moderation settings')
        .addBooleanOption(option =>
          option.setName('enabled')
            .setDescription('Enable AI moderation')
            .setRequired(false))
        .addNumberOption(option =>
          option.setName('threshold')
            .setDescription('Toxicity threshold (0.0 - 1.0)')
            .setMinValue(0)
            .setMaxValue(1)
            .setRequired(false))
        .addBooleanOption(option =>
          option.setName('auto_delete')
            .setDescription('Auto-delete flagged messages')
            .setRequired(false)))
    .addSubcommand(subcommand =>
      subcommand
        .setName('logs')
        .setDescription('Set the moderation log channel')
        .addChannelOption(option =>
          option.setName('channel')
            .setDescription('The channel for moderation logs')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true))) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guildId!;

    if (subcommand === 'view') {
      interface ServerSettings {
        moderation_enabled: number;
        moderation_threshold: number;
        auto_delete_spam: number;
        log_channel_id: string | null;
      }
      const settings = await db.get<ServerSettings>(
        'SELECT * FROM server_settings WHERE guild_id = ?',
        [guildId]
      );

      if (!settings) {
        await interaction.reply({ 
          content: 'No custom settings found. Using defaults:\n- AI Moderation: Enabled\n- Threshold: 0.7\n- Auto-delete: Disabled', 
          ephemeral: true 
        });
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle('⚙️ Server Settings')
        .setColor('#5865F2')
        .addFields(
          { name: 'AI Moderation', value: settings.moderation_enabled ? '✅ Enabled' : '❌ Disabled', inline: true },
          { name: 'Toxicity Threshold', value: `${(settings.moderation_threshold * 100).toFixed(0)}%`, inline: true },
          { name: 'Auto-delete Spam', value: settings.auto_delete_spam ? '✅ Enabled' : '❌ Disabled', inline: true },
          { name: 'Log Channel', value: settings.log_channel_id ? `<#${settings.log_channel_id}>` : 'Not set' }
        )
        .setTimestamp();

      await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    else if (subcommand === 'moderation') {
      const enabled = interaction.options.getBoolean('enabled');
      const threshold = interaction.options.getNumber('threshold');
      const autoDelete = interaction.options.getBoolean('auto_delete');

      const updates: string[] = [];
      const values: any[] = [];

      if (enabled !== null) {
        updates.push('moderation_enabled = ?');
        values.push(enabled ? 1 : 0);
      }
      if (threshold !== null) {
        updates.push('moderation_threshold = ?');
        values.push(threshold);
      }
      if (autoDelete !== null) {
        updates.push('auto_delete_spam = ?');
        values.push(autoDelete ? 1 : 0);
      }

      if (updates.length === 0) {
        await interaction.reply({ content: 'No changes specified.', ephemeral: true });
        return;
      }

      values.push(guildId);

      await db.run(
        `INSERT INTO server_settings (guild_id, ${updates.map(u => u.split(' = ')[0]).join(', ')})
         VALUES (${values.map(() => '?').join(', ')})
         ON CONFLICT(guild_id) DO UPDATE SET ${updates.join(', ')}, updated_at = datetime('now')`,
        [...values.slice(0, -1), ...values]
      );

      await interaction.reply({ 
        content: `✅ Settings updated:\n${updates.join(', ')}`, 
        ephemeral: true 
      });
    }

    else if (subcommand === 'logs') {
      const channel = interaction.options.getChannel('channel', true);

      await db.run(
        `INSERT INTO server_settings (guild_id, log_channel_id) 
         VALUES (?, ?)
         ON CONFLICT(guild_id) DO UPDATE SET log_channel_id = ?, updated_at = datetime('now')`,
        [guildId, channel.id, channel.id]
      );

      await interaction.reply({ 
        content: `✅ Moderation logs will be sent to <#${channel.id}>`, 
        ephemeral: true 
      });
    }
  },
};

export default SettingsCommand;
