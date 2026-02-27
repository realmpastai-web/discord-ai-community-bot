import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../types';

const HelpCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show help information about the bot') as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const embed = new EmbedBuilder()
      .setTitle('🤖 AI Community Manager - Help')
      .setDescription('Your intelligent Discord community assistant')
      .setColor('#5865F2')
      .addFields(
        {
          name: '🛡️ Moderation Commands',
          value: `
\`/warn @user [reason]\` - Warn a user
\`/warnings @user\` - View user warnings
\`/clearwarnings @user\` - Clear user warnings
\`/kick @user [reason]\` - Kick a user
\`/ban @user [reason]\` - Ban a user
\`/modlogs [limit]\` - View moderation logs
          `.trim()
        },
        {
          name: '🤖 AI Features',
          value: `
\`/aicheck [message]\` - Test AI moderation
\`/stats [days]\` - Server analytics + AI insights
**Automatic**: AI scans all messages for toxicity
          `.trim()
        },
        {
          name: '⚙️ Settings (Admin Only)',
          value: `
\`/settings view\` - View current settings
\`/settings moderation\` - Configure AI moderation
\`/settings logs #channel\` - Set log channel
          `.trim()
        },
        {
          name: '📊 Key Features',
          value: `
• AI-powered message moderation
• Automatic toxicity detection
• Warning system with auto-kick
• Activity tracking & analytics
• Smart community insights
• Persistent SQLite database
          `.trim()
        }
      )
      .setFooter({ text: 'Made with ❤️ by QuantBitRealm' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

export default HelpCommand;
