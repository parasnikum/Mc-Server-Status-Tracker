const net = require('net');
const dgram = require('dgram');
const crypto = require('crypto');
const { execFile } = require('child_process');
const logger = require('../utils/logger');

const pingCache = new Map();

const pingInFlight = new Map();
const PING_CACHE_TTL_MS = 30_000;

function pingHost(host) {

  const cached = pingCache.get(host);
  if (cached && Date.now() < cached.expiresAt) {
    return Promise.resolve(cached.ms);
  }

  if (pingInFlight.has(host)) {
    return pingInFlight.get(host);
  }

  const promise = new Promise((resolve) => {
    const isWindows = process.platform === 'win32';
    const args = isWindows
      ? ['-n', '1', '-w', '3000', host]
      : ['-c', '1', '-W', '3', host];

    execFile('ping', args, { timeout: 5000 }, (err, stdout) => {

      pingInFlight.delete(host);

      if (err) {
        logger.debug(`Ping failed for ${host}: ${err.message}`);
        pingCache.set(host, { ms: null, expiresAt: Date.now() + PING_CACHE_TTL_MS });
        return resolve(null);
      }

      try {

        let match;
        if (isWindows) {
          match = stdout.match(/Average\s*=\s*(\d+)\s*ms/i);
          if (!match) {
            match = stdout.match(/time[=<]\s*(\d+)\s*ms/i);
          }
        } else {
          match = stdout.match(/rtt\s+min\/avg\/max\/\S+\s*=\s*[\d.]+\/([\d.]+)/);
          if (!match) {
            match = stdout.match(/time=([\d.]+)\s*ms/i);
          }
        }

        const ms = match ? Math.round(parseFloat(match[1])) : null;
        pingCache.set(host, { ms, expiresAt: Date.now() + PING_CACHE_TTL_MS });
        resolve(ms);
      } catch (parseErr) {
        logger.debug(`Ping parse error for ${host}: ${parseErr.message}`);
        pingCache.set(host, { ms: null, expiresAt: Date.now() + PING_CACHE_TTL_MS });
        resolve(null);
      }
    });
  });

  pingInFlight.set(host, promise);
  return promise;
}

async function queryMinecraftServer(host, port, edition = 'java') {
  try {
    if (edition === 'bedrock') {
      return await queryBedrock(host, port);
    }
    return await queryJava(host, port);
  } catch (error) {
    logger.debug(`Query failed for ${host}:${port} (${edition}): ${error.message}`);
    return {
      online: false,
      version: null,
      protocol: null,
      ping: null,
      motd: null,
      players: { online: 0, max: 0, list: [] },
      favicon: null,
      error: error.message,
    };
  }
}

function queryJava(host, port) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let buffer = Buffer.alloc(0);
    let resolved = false;

    socket.setTimeout(5000);

    socket.on('timeout', () => {
      if (!resolved) {
        resolved = true;
        socket.destroy();
        resolve({
          online: false,
          version: null,
          protocol: null,
          ping: null,
          motd: null,
          players: { online: 0, max: 0, list: [] },
          favicon: null,
        });
      }
    });

    socket.on('error', (err) => {
      if (!resolved) {
        resolved = true;
        socket.destroy();
        resolve({
          online: false,
          version: null,
          protocol: null,
          ping: null,
          motd: null,
          players: { online: 0, max: 0, list: [] },
          favicon: null,
        });
      }
    });

    socket.connect(port, host, () => {

      const hostBuffer = Buffer.from(host, 'utf8');
      const portBuffer = Buffer.alloc(2);
      portBuffer.writeUInt16BE(port);

      const handshakeData = Buffer.concat([
        writeVarInt(0x00),
        writeVarInt(-1),
        writeVarInt(hostBuffer.length),
        hostBuffer,
        portBuffer,
        writeVarInt(1),
      ]);

      const handshakePacket = Buffer.concat([
        writeVarInt(handshakeData.length),
        handshakeData,
      ]);

      const statusRequestData = writeVarInt(0x00);
      const statusRequestPacket = Buffer.concat([
        writeVarInt(statusRequestData.length),
        statusRequestData,
      ]);

      socket.write(Buffer.concat([handshakePacket, statusRequestPacket]));
    });

    socket.on('data', async (data) => {
      buffer = Buffer.concat([buffer, data]);

      try {
        const { value: packetLength, bytesRead: lenBytes } = readVarInt(buffer, 0);

        if (buffer.length < lenBytes + packetLength) {
          return;
        }

        const { value: packetId, bytesRead: idBytes } = readVarInt(buffer, lenBytes);

        if (packetId !== 0x00) {
          return;
        }

        const { value: jsonLength, bytesRead: jsonLenBytes } = readVarInt(buffer, lenBytes + idBytes);
        const jsonStart = lenBytes + idBytes + jsonLenBytes;
        const jsonString = buffer.toString('utf8', jsonStart, jsonStart + jsonLength);

        resolved = true;
        socket.destroy();

        const ping = await pingHost(host);

        const response = JSON.parse(jsonString);

        let motd = '';
        if (response.description) {
          if (typeof response.description === 'string') {
            motd = response.description;
          } else if (response.description.text !== undefined) {
            motd = response.description.text;
            if (response.description.extra) {
              motd += response.description.extra.map(e => e.text || '').join('');
            }
          }
        }

        const playerList = [];
        if (response.players?.sample) {
          for (const p of response.players.sample) {
            if (p.name && p.name.length > 0) {
              playerList.push({ name: p.name, uuid: p.id || null });
            }
          }
        }


        let faviconHash = null;
        if (response.favicon) {
          faviconHash = crypto.createHash('md5').update(response.favicon).digest('hex');
        }

        resolve({
          online: true,
          version: response.version?.name || 'Unknown',
          protocol: response.version?.protocol || -1,
          ping,
          motd: motd.replace(/§[0-9a-fk-or]/gi, ''),
          players: {
            online: response.players?.online || 0,
            max: response.players?.max || 0,
            list: playerList,
          },
          favicon: response.favicon || null,
          favicon_hash: faviconHash,
        });
      } catch (e) {

      }
    });
  });
}

function queryBedrock(host, port) {
  return new Promise((resolve, reject) => {
    const client = dgram.createSocket('udp4');
    let resolved = false;

    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        client.close();
        resolve({
          online: false,
          version: null,
          protocol: null,
          ping: null,
          motd: null,
          players: { online: 0, max: 0, list: [] },
          favicon: null,
        });
      }
    }, 5000);

    client.on('error', () => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        client.close();
        resolve({
          online: false,
          version: null,
          protocol: null,
          ping: null,
          motd: null,
          players: { online: 0, max: 0, list: [] },
          favicon: null,
        });
      }
    });

    client.on('message', async (msg) => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timeout);
      client.close();

      const ping = await pingHost(host);

      try {

        const offset = 35;
        if (msg.length <= offset) {
          return resolve({
            online: true,
            version: 'Unknown',
            protocol: -1,
            ping,
            motd: '',
            players: { online: 0, max: 0, list: [] },
            favicon: null,
          });
        }

        const responseString = msg.toString('utf8', offset);
        const parts = responseString.split(';');

        resolve({
          online: true,
          version: parts[3] || 'Unknown',
          protocol: parseInt(parts[2]) || -1,
          ping,
          motd: (parts[1] || '').replace(/§[0-9a-fk-or]/gi, ''),
          players: {
            online: parseInt(parts[4]) || 0,
            max: parseInt(parts[5]) || 0,
            list: [],
          },
          favicon: null,
          favicon_hash: null,
        });
      } catch (e) {
        resolve({
          online: true,
          version: 'Unknown',
          protocol: -1,
          ping,
          motd: '',
          players: { online: 0, max: 0, list: [] },
          favicon: null,
        });
      }
    });

    const pingPacket = Buffer.alloc(33);
    pingPacket.writeUInt8(0x01, 0);
    pingPacket.writeBigInt64BE(BigInt(Date.now()), 1);

    Buffer.from('00ffff00fefefefefdfdfdfd12345678', 'hex').copy(pingPacket, 9);
    pingPacket.writeBigInt64BE(BigInt(0), 25);

    client.send(pingPacket, 0, pingPacket.length, port, host);
  });
}

function writeVarInt(value) {
  const bytes = [];
  value = value & 0xFFFFFFFF;
  if (value < 0) value = value + 0x100000000;

  do {
    let byte = value & 0x7F;
    value >>>= 7;
    if (value !== 0) byte |= 0x80;
    bytes.push(byte);
  } while (value !== 0);

  return Buffer.from(bytes);
}

function readVarInt(buffer, offset) {
  let value = 0;
  let bytesRead = 0;
  let currentByte;

  do {
    if (offset + bytesRead >= buffer.length) {
      throw new Error('VarInt too long or buffer too short');
    }
    currentByte = buffer[offset + bytesRead];
    value |= (currentByte & 0x7F) << (7 * bytesRead);
    bytesRead++;
    if (bytesRead > 5) throw new Error('VarInt is too big');
  } while ((currentByte & 0x80) !== 0);

  if (value > 0x7FFFFFFF) value -= 0x100000000;

  return { value, bytesRead };
}

module.exports = { queryMinecraftServer };
