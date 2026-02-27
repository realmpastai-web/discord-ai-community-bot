#!/bin/bash

# Deploy commands to Discord
# Usage: ./deploy-commands.sh [guild-id]

if [ -f .env ]; then
  export $(cat .env | grep -v '^#' | xargs)
fi

if [ -z "$DISCORD_TOKEN" ] || [ -z "$DISCORD_CLIENT_ID" ]; then
  echo "❌ Error: DISCORD_TOKEN and DISCORD_CLIENT_ID must be set in .env"
  exit 1
fi

# Build first
echo "🔨 Building project..."
npm run build

# Deploy commands
if [ -z "$1" ]; then
  echo "🚀 Deploying commands globally (may take up to 1 hour to propagate)..."
  node -e "
    const { REST, Routes } = require('discord.js');
    const fs = require('fs');
    const path = require('path');
    const { config } = require('./dist/config');
    
    const commands = [];
    const commandsPath = path.join(__dirname, 'dist/commands');
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
    
    for (const file of commandFiles) {
      const command = require(path.join(commandsPath, file)).default;
      commands.push(command.data.toJSON());
    }
    
    const rest = new REST({ version: '10' }).setToken(config.discordToken);
    
    (async () => {
      try {
        console.log('Started refreshing application (/) commands.');
        
        await rest.put(
          Routes.applicationCommands(config.discordClientId),
          { body: commands },
        );
        
        console.log('✅ Successfully reloaded application (/) commands.');
      } catch (error) {
        console.error(error);
      }
    })();
  "
else
  echo "🚀 Deploying commands to guild: $1 (instant update)..."
  node -e "
    const { REST, Routes } = require('discord.js');
    const fs = require('fs');
    const path = require('path');
    const { config } = require('./dist/config');
    
    const commands = [];
    const commandsPath = path.join(__dirname, 'dist/commands');
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
    
    for (const file of commandFiles) {
      const command = require(path.join(commandsPath, file)).default;
      commands.push(command.data.toJSON());
    }
    
    const rest = new REST({ version: '10' }).setToken(config.discordToken);
    
    (async () => {
      try {
        console.log('Started refreshing guild (/) commands.');
        
        await rest.put(
          Routes.applicationGuildCommands(config.discordClientId, '$1'),
          { body: commands },
        );
        
        console.log('✅ Successfully reloaded guild (/) commands.');
      } catch (error) {
        console.error(error);
      }
    })();
  "
fi
