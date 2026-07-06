function getPingIndicator(ping) {
  if (ping === null || ping === undefined) {
    return { emoji: '⚫', label: 'Unknown', color: 'gray' };
  }

  if (ping < 50) {
    return { emoji: '🟢', label: 'Excellent', color: 'green' };
  }

  if (ping < 100) {
    return { emoji: '🟢', label: 'Good', color: 'green' };
  }

  if (ping < 150) {
    return { emoji: '🟡', label: 'Normal', color: 'yellow' };
  }

  if (ping < 250) {
    return { emoji: '🟠', label: 'High', color: 'orange' };
  }

  return { emoji: '🔴', label: 'Very High', color: 'red' };
}

function formatPing(ping) {
  if (ping === null || ping === undefined) return '⚫ N/A';
  const { emoji, label } = getPingIndicator(ping);
  return `${emoji} ${ping}ms — ${label}`;
}

module.exports = { getPingIndicator, formatPing };
