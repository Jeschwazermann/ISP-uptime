const ping = require('ping');
const cron = require('node-cron');
const {
  PROBE_CRON,
  PROBE_HISTORY_SIZE,
  PING_TIMEOUT,
  PROBE_TARGETS,
  THRESHOLDS,
} = require('../config/probe.config');
const { ISPS, REGIONS } = require('../config/constants');
const logger = require('../utils/logger');
const db = require('./db.service');
const statusEvaluator = require('./status-evaluation.service');

const storage = new Map();
let cronTask = null;

const getStorageKey = (ispId, regionId) => `${ispId}:${regionId}`;

const initializeStorage = () => {
  for (const isp of ISPS) {
    for (const region of REGIONS) {
      const key = getStorageKey(isp.id, region.id);
      storage.set(key, {
        results: [],
        lastCheck: null,
        consecutiveFailures: 0,
      });
    }
  }
};

const pingHost = async (host) => {
  try {
    const result = await ping.promise.probe(host, {
      timeout: PING_TIMEOUT,
    });
    return {
      success: result.alive,
      latency: result.time === 'unknown' ? null : parseFloat(result.time),
      host,
    };
  } catch (error) {
    return {
      success: false,
      latency: null,
      host,
      error: error.message,
    };
  }
};

const probeTargets = async () => {
  const results = await Promise.all(
    PROBE_TARGETS.map(async (target) => {
      const result = await pingHost(target.host);
      return { ...result, target: target.name };
    })
  );

  const successfulResults = results.filter((r) => r.success && r.latency !== null);
  const successCount = successfulResults.length;
  const avgLatency =
    successfulResults.length > 0
      ? successfulResults.reduce((sum, r) => sum + r.latency, 0) / successfulResults.length
      : 0;

  return {
    success: successCount > results.length / 2,
    latency: Math.round(avgLatency),
    timestamp: new Date().toISOString(),
    details: results,
  };
};

const storeResult = async (ispId, regionId, result) => {
  const key = getStorageKey(ispId, regionId);
  const data = storage.get(key);

  if (!data) return;

  data.results.push(result);
  if (data.results.length > PROBE_HISTORY_SIZE) {
    data.results.shift();
  }

  data.lastCheck = result.timestamp;

  if (result.success) {
    data.consecutiveFailures = 0;
  } else {
    data.consecutiveFailures++;
  }

  try {
    await db.saveProbeMetric(ispId, regionId, result);
  } catch (error) {
    logger.error(`Failed to save probe metric: ${error.message}`);
  }
};

const determineStatus = (data) => {
  if (!data || data.results.length === 0) {
    return 'unknown';
  }

  if (data.consecutiveFailures >= THRESHOLDS.CONSECUTIVE_FAILURES_FOR_DOWN) {
    return 'down';
  }

  const recentResults = data.results.slice(-10);
  const hasRecentFailure = recentResults.some((r) => !r.success);
  const successfulRecent = recentResults.filter((r) => r.success && r.latency > 0);
  const avgLatency =
    successfulRecent.length > 0
      ? successfulRecent.reduce((sum, r) => sum + r.latency, 0) / successfulRecent.length
      : 0;

  if (hasRecentFailure || avgLatency > THRESHOLDS.DEGRADED_LATENCY_MS) {
    return 'degraded';
  }

  return 'operational';
};

const calculateUptime = (results) => {
  if (results.length === 0) return 0;
  const successCount = results.filter((r) => r.success).length;
  return parseFloat(((successCount / results.length) * 100).toFixed(2));
};

const calculateAverageLatency = (results) => {
  const successfulResults = results.filter((r) => r.success && r.latency > 0);
  if (successfulResults.length === 0) return 0;
  const sum = successfulResults.reduce((acc, r) => acc + r.latency, 0);
  return Math.round(sum / successfulResults.length);
};

const getMetrics = (ispId, regionId) => {
  const key = getStorageKey(ispId, regionId);
  const data = storage.get(key);

  if (!data) {
    return null;
  }

  return {
    status: determineStatus(data),
    uptime: calculateUptime(data.results),
    averageLatency: calculateAverageLatency(data.results),
    lastChecked: data.lastCheck,
    checkCount: data.results.length,
    consecutiveFailures: data.consecutiveFailures,
  };
};

const updateDbStatus = async (ispId, regionId) => {
  try {
    const evaluation = await statusEvaluator.evaluateIspRegion(ispId, regionId);
    await db.updateIspStatus(ispId, regionId, {
      status: evaluation.status,
      uptime: evaluation.metrics?.successRate || 0,
      averageLatency: evaluation.metrics?.latency?.average || 0,
      consecutiveFailures: evaluation.metrics?.consecutiveFailures || 0,
      lastChecked: new Date().toISOString(),
    });
  } catch (error) {
    logger.error(`Failed to update ISP status: ${error.message}`);
  }
};

const getIspMetrics = (ispId) => {
  const metrics = {};
  for (const region of REGIONS) {
    metrics[region.id] = getMetrics(ispId, region.id);
  }

  const allMetrics = Object.values(metrics).filter((m) => m !== null);
  const statuses = allMetrics.map((m) => m.status);

  let aggregatedStatus = 'operational';
  if (statuses.includes('down')) {
    aggregatedStatus = statuses.every((s) => s === 'down')
      ? 'down'
      : 'degraded';
  } else if (statuses.includes('degraded')) {
    aggregatedStatus = 'degraded';
  }

  return {
    status: aggregatedStatus,
    regions: metrics,
  };
};

const getAllMetrics = () => {
  const metrics = {};
  for (const isp of ISPS) {
    metrics[isp.id] = getIspMetrics(isp.id);
  }
  return metrics;
};

const runProbeCycle = async () => {
  logger.info('Starting probe cycle...');

  for (const isp of ISPS) {
    for (const region of REGIONS) {
      const result = await probeTargets();
      await storeResult(isp.id, region.id, result);
      await updateDbStatus(isp.id, region.id);
    }
  }

  logger.info('Probe cycle completed');
};

const start = async () => {
  logger.info('Probe service starting...');

  await db.initTables();
  initializeStorage();

  await runProbeCycle();

  cronTask = cron.schedule(PROBE_CRON, runProbeCycle);
  logger.info(`Probe service started (cron: ${PROBE_CRON})`);
};

const stop = async () => {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
  }
  await db.close();
  logger.info('Probe service stopped');
};

module.exports = {
  start,
  stop,
  getMetrics,
  getIspMetrics,
  getAllMetrics,
};
