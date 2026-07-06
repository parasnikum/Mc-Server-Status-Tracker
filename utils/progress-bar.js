function buildBar(current, max, length = 12) {
  if (max <= 0) return '░'.repeat(length) + ' 0%';

  const percentage = Math.min(Math.round((current / max) * 100), 100);
  const filled = Math.round((percentage / 100) * length);
  const empty = length - filled;

  const filledChar = '█';
  const emptyChar = '░';

  return `${filledChar.repeat(filled)}${emptyChar.repeat(empty)} ${percentage}%`;
}

function buildCompactBar(current, max) {
  return buildBar(current, max, 10);
}

module.exports = { buildBar, buildCompactBar };
