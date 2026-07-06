const { EmbedBuilder } = require('discord.js');
const db = require('../../database/connection');
const logger = require('../../utils/logger');
const { COLORS, EMOJIS } = require('../../utils/constants');

function extractId(input, type, guildId) {
  if (type === 'everyone') {
    return guildId;
  }
  if (!input) return null;
  const cleaned = input.trim();

  const match = cleaned.match(/^<@&?(!)?(\d+)>$/);
  if (match) {
    return match[2];
  }
  return cleaned;
}

module.exports = {
  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const guildId = interaction.guildId;
    const action = interaction.options.getSubcommand();

    const guild = await db('guilds').where('guild_id', guildId).first();
    if (!guild) {
      return interaction.editReply({
        content: `${EMOJIS.CROSS} Please configure a server first using \`/server add\`.`,
      });
    }

    try {
      if (action === 'add') {
        const type = interaction.options.getString('type');
        const rawTarget = interaction.options.getString('target');
        const targetId = extractId(rawTarget, type, guildId);

        if (!targetId) {
          return interaction.editReply({
            content: `${EMOJIS.CROSS} Invalid target input. Please provide a mention or a raw ID.`,
          });
        }

        const dbType = type === 'everyone' ? 'role' : type;

        const existing = await db('permissions')
          .where({ guild_id: guild.id, type: dbType, target_id: targetId })
          .first();

        if (existing) {
          return interaction.editReply({
            content: `${EMOJIS.WARNING} Whitelist entry already exists for this ${type}!`,
          });
        }

        await db('permissions').insert({
          guild_id: guild.id,
          type: dbType,
          target_id: targetId,
          created_at: new Date(),
        });

        const displayTarget = type === 'everyone' ? '@everyone' : `<@${type === 'role' ? '&' : ''}${targetId}> (ID: ${targetId})`;

        const embed = new EmbedBuilder()
          .setColor(COLORS.SUCCESS)
          .setTitle(`${EMOJIS.CHECK} Access Granted`)
          .setDescription(`${displayTarget} has been whitelisted for Staff commands (\`/server report\` and \`/server refresh\`).`)
          .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
        logger.info(`Guild ${interaction.guild.name}: Authorized ${type} target: ${targetId}`);

      } else if (action === 'remove') {
        const type = interaction.options.getString('type');
        const rawTarget = interaction.options.getString('target');
        const targetId = extractId(rawTarget, type, guildId);

        if (!targetId) {
          return interaction.editReply({
            content: `${EMOJIS.CROSS} Invalid target input. Please provide a mention or a raw ID.`,
          });
        }

        const dbType = type === 'everyone' ? 'role' : type;

        const deleted = await db('permissions')
          .where({ guild_id: guild.id, type: dbType, target_id: targetId })
          .del();

        if (!deleted) {
          return interaction.editReply({
            content: `${EMOJIS.CROSS} Whitelist entry not found for this ${type}.`,
          });
        }

        const displayTarget = type === 'everyone' ? '@everyone' : `<@${type === 'role' ? '&' : ''}${targetId}> (ID: ${targetId})`;

        const embed = new EmbedBuilder()
          .setColor(COLORS.SUCCESS)
          .setTitle(`${EMOJIS.CHECK} Access Removed`)
          .setDescription(`Whitelist entry for ${displayTarget} has been removed.`)
          .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
        logger.info(`Guild ${interaction.guild.name}: Removed whitelist for ${type} target: ${targetId}`);

      } else if (action === 'list') {
        const permissions = await db('permissions')
          .where('guild_id', guild.id)
          .select('type', 'target_id');

        const whitelistedRoles = [];
        const whitelistedUsers = [];
        let hasEveryone = false;

        permissions.forEach(p => {
          if (p.type === 'role') {
            if (p.target_id === guildId) {
              hasEveryone = true;
            } else {
              whitelistedRoles.push(`<@&${p.target_id}> (ID: \`${p.target_id}\`)`);
            }
          } else {
            whitelistedUsers.push(`<@${p.target_id}> (ID: \`${p.target_id}\`)`);
          }
        });

        const embed = new EmbedBuilder()
          .setColor(COLORS.INFO)
          .setTitle(`🛡️ Server Permission Whitelist`)
          .setDescription('Whitelisted targets have access to execute Staff commands (`/server report` and `/server refresh`).')
          .addFields(
            {
              name: '📢  Global Permission',
              value: hasEveryone ? '✅ **@everyone is whitelisted** (All members have Staff command access)' : '❌ **Closed** (Only whitelisted staff roles or users have access)',
              inline: false,
            },
            {
              name: '👥  Whitelisted Roles',
              value: whitelistedRoles.length > 0 ? whitelistedRoles.join('\n') : '*No roles whitelisted*',
              inline: true,
            },
            {
              name: '👤  Whitelisted Users',
              value: whitelistedUsers.length > 0 ? whitelistedUsers.join('\n') : '*No users whitelisted*',
              inline: true,
            }
          )
          .setFooter({ text: 'Note: Server Administrators always bypass these checks.' })
          .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
      }
    } catch (err) {
      logger.error(`Permissions command execution error: ${err.message}`);
      await interaction.editReply({
        content: `${EMOJIS.CROSS} Failed to update permission settings.`,
      });
    }
  },
};
