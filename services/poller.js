const db = require('../database/connection');
const logger = require('../utils/logger');
const { queryMinecraftServer } = require('../minecraft/minecraft-query');
const { updateDashboards } = require('./dashboard-updater');
const config = require('../config/config');

let tickTimer = null;

const serverSchedule = new Map();

const inFlightPolls = new Set();

const SERVER_LIST_REFRESH_MS = 60_000;
let lastServerListRefresh = 0;

const MAX_CONCURRENT_PER_TICK = 10;

const TICK_MS = 1000;

function startPoller(client) {
  const intervalMs = config.pollIntervalMs;
  logger.info(`🔄 Starting staggered poller (${intervalMs / 1000}s interval, tick every ${TICK_MS / 1000}s)`);

  refreshAndScheduleServers(intervalMs);

  tickTimer = setInterval(() => {
    schedulerTick(client, intervalMs);
  }, TICK_MS);
}

function stopPoller() {
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
    logger.info('⏹️ Poller stopped');
  }
}

async function refreshAndScheduleServers(intervalMs) {
  try {
    const servers = await db('servers')
      .whereExists(function () {
        this.select(db.raw(1))
          .from('dashboards')
          .whereRaw('dashboards.server_id = servers.id');
      })
      .where('servers.active', true)
      .select('servers.*');

    const now = Date.now();
    const activeIds = new Set();

    for (let i = 0; i < servers.length; i++) {
      const server = servers[i];
      activeIds.add(server.id);

      if (!serverSchedule.has(server.id)) {

        const staggerMs = Math.round((i / servers.length) * intervalMs);
        serverSchedule.set(server.id, {
          server,
          nextPollAt: now + staggerMs,
        });
      } else {

        const entry = serverSchedule.get(server.id);
        entry.server = server;
      }
    }

    for (const id of serverSchedule.keys()) {
      if (!activeIds.has(id)) {
        serverSchedule.delete(id);
      }
    }

    lastServerListRefresh = now;

    if (servers.length > 0) {
      logger.debug(`📋 ${servers.length} server(s) scheduled (staggered over ${intervalMs / 1000}s)`);
    }
  } catch (err) {
    logger.error(`Failed to refresh server list: ${err.message}`);
  }
}

async function schedulerTick(client, intervalMs) {
  const now = Date.now();

  if (now - lastServerListRefresh > SERVER_LIST_REFRESH_MS) {
    await refreshAndScheduleServers(intervalMs);
  }

  const dueServers = [];
  for (const [id, entry] of serverSchedule) {
    if (now >= entry.nextPollAt && !inFlightPolls.has(id)) {
      dueServers.push(entry);
    }
  }

  if (dueServers.length === 0) return;

  for (let i = 0; i < dueServers.length; i += MAX_CONCURRENT_PER_TICK) {
    const batch = dueServers.slice(i, i + MAX_CONCURRENT_PER_TICK);

    await Promise.all(batch.map(async (entry) => {
      const { server } = entry;
      inFlightPolls.add(server.id);

      try {
        const status = await queryMinecraftServer(server.host, server.port, server.edition);

        await detectIncidents(server, status);

        await updateDashboards(client, server, status);
      } catch (err) {
        logger.error(`Error polling ${server.host}:${server.port}: ${err.message}`);
      } finally {
        inFlightPolls.delete(server.id);

        entry.nextPollAt = Date.now() + intervalMs;
      }
    }));
  }
}

async function pollAllServers(client) {
  const now = Date.now();

  for (const entry of serverSchedule.values()) {
    entry.nextPollAt = now;
  }

  await schedulerTick(client, config.pollIntervalMs);
}

async function detectIncidents(server, status) {
  try {
    const wasOnline = server.last_online;
    const isOnline = status.online;

    if (wasOnline === true && !isOnline) {
      await db('incidents').insert({
        server_id: server.id,
        type: 'offline',
        started_at: new Date(),
        details: JSON.stringify({ last_version: server.last_version }),
      });
      logger.info(`🔴 Server ${server.host}:${server.port} went OFFLINE`);
    }

    if (wasOnline === false && isOnline) {

      await db('incidents')
        .where('server_id', server.id)
        .where('type', 'offline')
        .whereNull('ended_at')
        .update({ ended_at: new Date() });

      const lastOfflineIncident = await db('incidents')
        .where('server_id', server.id)
        .where('type', 'offline')
        .orderBy('started_at', 'desc')
        .first();

      if (lastOfflineIncident) {
        const downtime = Date.now() - new Date(lastOfflineIncident.started_at).getTime();
        if (downtime < 5 * 60 * 1000) {
          await db('incidents').insert({
            server_id: server.id,
            type: 'restart',
            started_at: new Date(),
            details: JSON.stringify({ downtime_ms: downtime }),
          });
          logger.info(`🟠 Server ${server.host}:${server.port} RESTARTED (downtime: ${Math.round(downtime / 1000)}s)`);
        }
      }

      logger.info(`🟢 Server ${server.host}:${server.port} is back ONLINE`);
    }

    if (isOnline && server.last_version && status.version && server.last_version !== status.version) {
      await db('incidents').insert({
        server_id: server.id,
        type: 'version_change',
        started_at: new Date(),
        details: JSON.stringify({
          old_version: server.last_version,
          new_version: status.version,
        }),
      });
      logger.info(`🏷️ Server ${server.host}:${server.port} version changed: ${server.last_version} → ${status.version}`);
    }

    const newMotd = (status.motd || '').substring(0, 500);
    if (isOnline && server.last_motd && newMotd && server.last_motd !== newMotd) {
      await db('incidents').insert({
        server_id: server.id,
        type: 'motd_change',
        started_at: new Date(),
        details: JSON.stringify({
          old_motd: server.last_motd,
          new_motd: newMotd,
        }),
      });
    }

    if (isOnline && status.favicon_hash && server.last_favicon_hash && server.last_favicon_hash !== status.favicon_hash) {
      await db('incidents').insert({
        server_id: server.id,
        type: 'favicon_change',
        started_at: new Date(),
        details: JSON.stringify({
          old_hash: server.last_favicon_hash,
          new_hash: status.favicon_hash,
        }),
      });
    }
  } catch (err) {
    logger.error(`Incident detection error for ${server.host}: ${err.message}`);
  }
}

module.exports = { startPoller, stopPoller, pollAllServers };
