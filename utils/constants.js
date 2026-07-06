const COLORS = {
  ONLINE: 0x2ecc71,
  OFFLINE: 0xe74c3c,
  STARTING: 0xf39c12,
  UNKNOWN: 0x95a5a6,
  PREMIUM: 0xf1c40f,
  INFO: 0x3498db,
  WARNING: 0xe67e22,
  SUCCESS: 0x27ae60,
  ERROR: 0xc0392b,
  EMBED_BG: 0x2b2d31,
};

const EMOJIS = {
  ONLINE: '🟢',
  OFFLINE: '🔴',
  RESTARTING: '🟠',
  UNKNOWN: '⚫',
  PLAYERS: '👥',
  VERSION: '🏷️',
  PING: '📡',
  UPTIME: '⏱️',
  CLOCK: '🕐',
  CHART: '📊',
  STAR: '⭐',
  STAR_FILLED: '⭐',
  REFRESH: '🔄',
  BELL: '🔔',
  BELL_OFF: '🔕',
  TROPHY: '🏆',
  FIRE: '🔥',
  ROCKET: '🚀',
  GEAR: '⚙️',
  LINK: '🔗',
  CALENDAR: '📅',
  WARNING: '⚠️',
  CHECK: '✅',
  CROSS: '❌',
  ARROW_UP: '📈',
  ARROW_DOWN: '📉',
  DIAMOND: '💎',
  SHIELD: '🛡️',
  CUBE: '🧊',
};

const INTERVALS = {
  FREE: [30, 60, 120, 300],
  PREMIUM: [10, 15, 30, 60, 120, 300],
  DEFAULT: 30,
};

const LIMITS = {
  FREE_SERVERS: 3,
  FREE_DASHBOARDS: 1,
  FREE_HISTORY_DAYS: 30,
  PREMIUM_SERVERS: 999,
  PREMIUM_DASHBOARDS: 999,
  PREMIUM_HISTORY_DAYS: 365,
};

const PING_CHANGE_THRESHOLD = 20;

const VOICE_CHANNEL_COOLDOWN_MS = 5 * 60 * 1000;

module.exports = {
  COLORS,
  EMOJIS,
  INTERVALS,
  LIMITS,
  PING_CHANGE_THRESHOLD,
  VOICE_CHANNEL_COOLDOWN_MS,
};
