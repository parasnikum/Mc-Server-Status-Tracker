const logger = require('../../utils/logger');
const { authorizeCommand } = require('../../utils/permission-manager');

const serverAdd = require('../commands/server-add');
const serverRemove = require('../commands/server-remove');
const serverDashboard = require('../commands/server-dashboard');
const serverRefresh = require('../commands/server-refresh');
const serverTimezone = require('../commands/server-timezone');

const serverPermissions = require('../commands/server-permissions');
const help = require('../commands/help');

const { handleRefreshButton, handleHistoryButton, handleFavoriteButton } = require('../commands/button-handlers');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction) {

    if (interaction.isAutocomplete()) {
      const { commandName } = interaction;

      if (commandName === 'server') {
        try {
          const subcommand = interaction.options.getSubcommand(false);
          const focusedOption = interaction.options.getFocused(true);

          if (subcommand === 'timezone' && focusedOption.name === 'timezone') {
            const focusedValue = focusedOption.value;

            const allTimezones = Intl.supportedValuesOf('timeZone');

            const filtered = allTimezones
              .filter(tz => tz.toLowerCase().includes(focusedValue.toLowerCase()))
              .slice(0, 25);

            return await interaction.respond(
              filtered.map(tz => ({ name: tz, value: tz }))
            );
          }
        } catch (err) {
          logger.error(`Autocomplete routing error: ${err.message}`);
        }
      }
      return;
    }

    if (interaction.isChatInputCommand()) {
      try {
        const { commandName } = interaction;

        if (commandName === 'server') {

          const auth = await authorizeCommand(interaction);
          if (!auth.authorized) {
            return await interaction.reply({ content: auth.reason, ephemeral: true });
          }

          const subcommandGroup = interaction.options.getSubcommandGroup(false);
          const subcommand = interaction.options.getSubcommand();

          if (subcommandGroup === 'permissions') {
            return await serverPermissions.execute(interaction);
          }

          switch (subcommand) {
            case 'add':
              return await serverAdd.execute(interaction);
            case 'remove':
              return await serverRemove.execute(interaction);
            case 'dashboard':
              return await serverDashboard.execute(interaction);
            case 'refresh':
              return await serverRefresh.execute(interaction);
            case 'timezone':
              return await serverTimezone.execute(interaction);

            default:
              return interaction.reply({ content: '❌ Unknown subcommand', ephemeral: true });
          }
        }

        if (commandName === 'help') {
          return await help.execute(interaction);
        }
      } catch (error) {
        logger.error(`Command error: ${error.message}`);
        const reply = { content: '❌ An error occurred while executing this command.', ephemeral: true };
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(reply);
        } else {
          await interaction.reply(reply);
        }
      }
    }

    if (interaction.isButton()) {
      try {
        const [action, serverId] = interaction.customId.split('_');

        switch (action) {
          case 'refresh':
            return await handleRefreshButton(interaction, parseInt(serverId));
          case 'history':
            return await handleHistoryButton(interaction, parseInt(serverId));
          case 'favorite':
            return await handleFavoriteButton(interaction, parseInt(serverId));
          default:
            return;
        }
      } catch (error) {
        logger.error(`Button error: ${error.message}`);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({ content: '❌ An error occurred.', ephemeral: true });
        }
      }
    }
  },
};
