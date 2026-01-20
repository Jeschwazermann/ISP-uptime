module.exports = {
  PROBE_CRON: process.env.PROBE_CRON || '* * * * *', // Every minute
  PROBE_HISTORY_SIZE: parseInt(process.env.PROBE_HISTORY_SIZE, 10) || 100,
  PING_TIMEOUT: parseInt(process.env.PING_TIMEOUT, 10) || 5,
  PROBE_TARGETS: [
    { host: 'google.com', name: 'Google' },
    { host: 'cloudflare.com', name: 'Cloudflare' },
    { host: '1.1.1.1', name: 'Cloudflare DNS' },
  ],
  THRESHOLDS: {
    DEGRADED_LATENCY_MS: 500,
    CONSECUTIVE_FAILURES_FOR_DOWN: 3,
  },
};
