const { Pool } = require('pg');
const dbConfig = require('../config/db.config');
const redisConfig = require('../config/redis.config');
const { THRESHOLDS } = require('../config/probe.config');
const { ISPS, REGIONS } = require('../config/constants');
const cache = require('./cache.service');

const pool = new Pool(dbConfig);

const EVALUATION_WINDOW_MINUTES = 15;

const CACHE_KEYS = {
  ispRegion: (ispId, regionId) => `eval:${ispId}:${regionId}`,
  isp: (ispId) => `eval:${ispId}`,
  all: () => 'eval:all',
};

const getRecentProbeData = async (ispId, regionId, minutes = EVALUATION_WINDOW_MINUTES) => {
  const query = `
    SELECT success, latency, timestamp
    FROM probe_metrics
    WHERE isp_id = $1
      AND region_id = $2
      AND timestamp > NOW() - INTERVAL '${minutes} minutes'
    ORDER BY timestamp DESC
  `;
  const result = await pool.query(query, [ispId, regionId]);
  return result.rows;
};

const evaluateStatus = (probeData) => {
  if (probeData.length === 0) {
    return {
      status: 'unknown',
      reason: 'No probe data available',
    };
  }

  const totalChecks = probeData.length;
  const successfulChecks = probeData.filter((p) => p.success).length;
  const failedChecks = totalChecks - successfulChecks;
  const successRate = (successfulChecks / totalChecks) * 100;

  const latencies = probeData
    .filter((p) => p.success && p.latency !== null)
    .map((p) => p.latency);

  const avgLatency = latencies.length > 0
    ? latencies.reduce((sum, l) => sum + l, 0) / latencies.length
    : 0;

  const minLatency = latencies.length > 0 ? Math.min(...latencies) : 0;
  const maxLatency = latencies.length > 0 ? Math.max(...latencies) : 0;

  let consecutiveFailures = 0;
  for (const probe of probeData) {
    if (!probe.success) {
      consecutiveFailures++;
    } else {
      break;
    }
  }

  let status;
  let reason;

  if (consecutiveFailures >= THRESHOLDS.CONSECUTIVE_FAILURES_FOR_DOWN) {
    status = 'down';
    reason = `${consecutiveFailures} consecutive failures`;
  } else if (successRate < 50) {
    status = 'down';
    reason = `Success rate critically low: ${successRate.toFixed(1)}%`;
  } else if (successRate < 90 || avgLatency > THRESHOLDS.DEGRADED_LATENCY_MS) {
    status = 'degraded';
    const reasons = [];
    if (successRate < 90) reasons.push(`Success rate: ${successRate.toFixed(1)}%`);
    if (avgLatency > THRESHOLDS.DEGRADED_LATENCY_MS) reasons.push(`High latency: ${avgLatency.toFixed(0)}ms`);
    reason = reasons.join(', ');
  } else {
    status = 'operational';
    reason = 'All checks passing with good latency';
  }

  return {
    status,
    reason,
    metrics: {
      totalChecks,
      successfulChecks,
      failedChecks,
      successRate: parseFloat(successRate.toFixed(2)),
      consecutiveFailures,
      latency: {
        average: Math.round(avgLatency),
        min: Math.round(minLatency),
        max: Math.round(maxLatency),
      },
    },
    evaluationWindow: `${EVALUATION_WINDOW_MINUTES} minutes`,
    evaluatedAt: new Date().toISOString(),
  };
};

const evaluateIspRegion = async (ispId, regionId, useCache = true) => {
  const cacheKey = CACHE_KEYS.ispRegion(ispId, regionId);

  if (useCache) {
    const cached = await cache.get(cacheKey);
    if (cached) {
      return { ...cached, fromCache: true };
    }
  }

  const probeData = await getRecentProbeData(ispId, regionId);
  const result = evaluateStatus(probeData);

  await cache.set(cacheKey, result, redisConfig.ttl.evaluation);

  return result;
};

const evaluateIsp = async (ispId, useCache = true) => {
  const cacheKey = CACHE_KEYS.isp(ispId);

  if (useCache) {
    const cached = await cache.get(cacheKey);
    if (cached) {
      return { ...cached, fromCache: true };
    }
  }

  const regionEvaluations = {};

  for (const region of REGIONS) {
    regionEvaluations[region.id] = await evaluateIspRegion(ispId, region.id, false);
  }

  const statuses = Object.values(regionEvaluations).map((e) => e.status);

  let aggregatedStatus;
  if (statuses.every((s) => s === 'down')) {
    aggregatedStatus = 'down';
  } else if (statuses.includes('down') || statuses.includes('degraded')) {
    aggregatedStatus = 'degraded';
  } else if (statuses.every((s) => s === 'unknown')) {
    aggregatedStatus = 'unknown';
  } else {
    aggregatedStatus = 'operational';
  }

  const result = {
    ispId,
    status: aggregatedStatus,
    regions: regionEvaluations,
    evaluatedAt: new Date().toISOString(),
  };

  await cache.set(cacheKey, result, redisConfig.ttl.evaluation);

  return result;
};

const evaluateAll = async (useCache = true) => {
  const cacheKey = CACHE_KEYS.all();

  if (useCache) {
    const cached = await cache.get(cacheKey);
    if (cached) {
      return { ...cached, fromCache: true };
    }
  }

  const evaluations = {};

  for (const isp of ISPS) {
    evaluations[isp.id] = await evaluateIsp(isp.id, false);
  }

  const allStatuses = Object.values(evaluations).map((e) => e.status);

  let overallStatus;
  if (allStatuses.every((s) => s === 'down')) {
    overallStatus = 'down';
  } else if (allStatuses.includes('down') || allStatuses.includes('degraded')) {
    overallStatus = 'degraded';
  } else if (allStatuses.every((s) => s === 'unknown')) {
    overallStatus = 'unknown';
  } else {
    overallStatus = 'operational';
  }

  const result = {
    overallStatus,
    isps: evaluations,
    evaluationWindow: `${EVALUATION_WINDOW_MINUTES} minutes`,
    evaluatedAt: new Date().toISOString(),
  };

  await cache.set(cacheKey, result, redisConfig.ttl.evaluation);

  return result;
};

const invalidateCache = async () => {
  await cache.invalidatePattern('eval:*');
};

const close = async () => {
  await pool.end();
};

module.exports = {
  evaluateIspRegion,
  evaluateIsp,
  evaluateAll,
  invalidateCache,
  close,
};
