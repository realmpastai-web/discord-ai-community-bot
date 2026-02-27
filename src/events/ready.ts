import { Events, Client } from 'discord.js';
import { logger } from '../utils/logger';

export default {
  name: Events.ClientReady,
  once: true,
  async execute(client: Client) {
    logger.info(`🤖 Bot logged in as ${client.user?.tag}`);
    logger.info(`📊 Serving ${client.guilds.cache.size} servers`);
    
    // Set bot activity
    client.user?.setActivity('/help | AI Community Manager', { type: 4 });
  },
};
