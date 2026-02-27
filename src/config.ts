import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} is required`);
  }
  return value;
}

export const config = {
  discordToken: requireEnv('DISCORD_TOKEN'),
  discordClientId: requireEnv('DISCORD_CLIENT_ID'),
  openaiApiKey: requireEnv('OPENAI_API_KEY'),
  openaiModel: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
  logLevel: process.env.LOG_LEVEL || 'info',
  databasePath: process.env.DATABASE_PATH || './data/bot.db',
  nodeEnv: process.env.NODE_ENV || 'development',
} as const;
