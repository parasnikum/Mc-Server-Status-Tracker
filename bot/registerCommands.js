const { REST, Routes, SlashCommandBuilder } = require('discord.js');
const config = require('../config/config');
const logger = require('../utils/logger');

const commands = [

  new SlashCommandBuilder()
    .setName('server')
    .setDescription('Manage Minecraft server monitoring, settings, and permissions')
    .addSubcommand(sub =>
      sub.setName('add')
        .setDescription('Add a Minecraft server to monitor')
        .addStringOption(opt =>
          opt.setName('host')
            .setDescription('Server IP or hostname (e.g., mc.hypixel.net)')
            .setRequired(true))
        .addIntegerOption(opt =>
          opt.setName('port')
            .setDescription('Server port (default: 25565 for Java, 19132 for Bedrock)')
            .setRequired(false))
        .addStringOption(opt =>
          opt.setName('edition')
            .setDescription('Server edition')
            .addChoices(
              { name: 'Java Edition', value: 'java' },
              { name: 'Bedrock Edition', value: 'bedrock' },
            )
            .setRequired(false))
        .addStringOption(opt =>
          opt.setName('name')
            .setDescription('Display name for the server')
            .setRequired(false))
    )
    .addSubcommand(sub =>
      sub.setName('remove')
        .setDescription('Remove a Minecraft server from monitoring')
        .addStringOption(opt =>
          opt.setName('host')
            .setDescription('Server IP or hostname to remove')
            .setRequired(true))
    )
    .addSubcommand(sub =>
      sub.setName('dashboard')
        .setDescription('Create or move the live status dashboard to a channel')
        .addStringOption(opt =>
          opt.setName('host')
            .setDescription('Server IP (leave blank if only one server)')
            .setRequired(false))
        .addChannelOption(opt =>
          opt.setName('channel')
            .setDescription('Channel for the dashboard (default: current channel)')
            .setRequired(false))
    )
    .addSubcommand(sub =>
      sub.setName('refresh')
        .setDescription('Force refresh the dashboard immediately')
        .addStringOption(opt =>
          opt.setName('host')
            .setDescription('Server IP (leave blank if only one server)')
            .setRequired(false))
    )
    .addSubcommand(sub =>
      sub.setName('timezone')
        .setDescription('Set the timezone for statistics and reports')
        .addStringOption(opt =>
          opt.setName('timezone')
            .setDescription('Timezone name (e.g. America/New_York, UTC, Asia/Kolkata)')
            .setAutocomplete(true)
            .setRequired(true))
    )

    .addSubcommandGroup(group =>
      group.setName('permissions')
        .setDescription('Configure access permissions for Staff commands')
        .addSubcommand(sub =>
          sub.setName('add')
            .setDescription('Whitelist a role, user, or @everyone for Staff commands')
            .addStringOption(opt =>
              opt.setName('type')
                .setDescription('Type of target to whitelist')
                .addChoices(
                  { name: 'Role', value: 'role' },
                  { name: 'User', value: 'user' },
                  { name: '@everyone', value: 'everyone' },
                )
                .setRequired(true))
            .addStringOption(opt =>
              opt.setName('target')
                .setDescription('Role mention, User mention, ID, or "@everyone"')
                .setRequired(true))
        )
        .addSubcommand(sub =>
          sub.setName('remove')
            .setDescription('Remove a whitelist entry')
            .addStringOption(opt =>
              opt.setName('type')
                .setDescription('Type of target to remove')
                .addChoices(
                  { name: 'Role', value: 'role' },
                  { name: 'User', value: 'user' },
                  { name: '@everyone', value: 'everyone' },
                )
                .setRequired(true))
            .addStringOption(opt =>
              opt.setName('target')
                .setDescription('Role mention, User mention, ID, or "@everyone"')
                .setRequired(true))
        )
        .addSubcommand(sub =>
          sub.setName('list')
            .setDescription('List all currently whitelisted roles and users')
        )
    ),

  new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show help information for the Minecraft Status Bot'),
];

async function registerCommands() {
  const rest = new REST({ version: '10' }).setToken(config.discord.token);

  try {
    logger.info(`Registering ${commands.length} slash commands...`);

    await rest.put(
      Routes.applicationCommands(config.discord.clientId, "1371736810933452942"),
      { body: commands.map(cmd => cmd.toJSON()) },
    );

    logger.info('✅ Slash commands registered successfully');
  } catch (error) {
    logger.error(`Failed to register commands: ${error.message}`);
    throw error;
  }
}

module.exports = { registerCommands };
