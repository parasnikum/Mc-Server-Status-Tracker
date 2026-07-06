const { PermissionFlagsBits } = require('discord.js');
const db = require('../database/connection');
const logger = require('./logger');

function isAdministrator(member) {
  if (!member) return false;

  if (member.guild.ownerId === member.id) return true;

  return member.permissions.has(PermissionFlagsBits.Administrator);
}

async function isWhitelisted(member, guildDbId) {
  if (!member) return false;

  try {
    const roles = member.roles.cache.map(r => r.id);

    const permission = await db('permissions')
      .where('guild_id', guildDbId)
      .andWhere(function () {
        this.where({ type: 'user', target_id: member.id })
          .orWhere(function () {
            this.where('type', 'role').whereIn('target_id', roles);
          });
      })
      .first();

    return !!permission;
  } catch (err) {
    logger.error(`Permission check query error: ${err.message}`);
    return false;
  }
}

async function authorizeCommand(interaction) {
  const subcommand = interaction.options.getSubcommand();
  const guildId = interaction.guildId;

  let guildRecord = await db('guilds').where('guild_id', guildId).first();
  if (!guildRecord) {
    try {
      const [insertedId] = await db('guilds').insert({
        guild_id: guildId,
        guild_name: interaction.guild.name,
        premium: false,
        created_at: new Date(),
        updated_at: new Date(),
      });
      guildRecord = { id: insertedId };
    } catch (err) {
      logger.error(`Failed to auto-create guild record in authorization: ${err.message}`);
      return { authorized: false, reason: 'Database error during authorization check.', guildDbId: null };
    }
  }

  const isAdmin = isAdministrator(interaction.member);
  if (isAdmin) {
    return { authorized: true, reason: null, guildDbId: guildRecord.id };
  }

  const adminOnlyCommands = ['add', 'remove', 'dashboard', 'timezone', 'permissions'];
  const staffCommands = ['refresh', 'report'];

  if (adminOnlyCommands.includes(subcommand)) {
    return {
      authorized: false,
      reason: '❌ This command is restricted to **Administrators** only.',
      guildDbId: guildRecord.id,
    };
  }

  if (staffCommands.includes(subcommand)) {
    const whitelisted = await isWhitelisted(interaction.member, guildRecord.id);
    if (whitelisted) {
      return { authorized: true, reason: null, guildDbId: guildRecord.id };
    }
    return {
      authorized: false,
      reason: '❌ You must be an **Administrator** or a **Whitelisted Staff/Role** to use this command.',
      guildDbId: guildRecord.id,
    };
  }

  return { authorized: true, reason: null, guildDbId: guildRecord.id };
}

module.exports = {
  isAdministrator,
  isWhitelisted,
  authorizeCommand,
};
