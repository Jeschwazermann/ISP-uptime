const { Pool } = require('pg');
const dbConfig = require('../config/db.config');
const logger = require('../utils/logger');

const pool = new Pool(dbConfig);

const initTables = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS probe_metrics (
        id SERIAL PRIMARY KEY,
        isp_id VARCHAR(50) NOT NULL,
        region_id VARCHAR(50) NOT NULL,
        success BOOLEAN NOT NULL,
        latency INTEGER,
        timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        details JSONB
      );

      CREATE INDEX IF NOT EXISTS idx_probe_metrics_isp_region
        ON probe_metrics(isp_id, region_id);
      CREATE INDEX IF NOT EXISTS idx_probe_metrics_timestamp
        ON probe_metrics(timestamp DESC);

      CREATE TABLE IF NOT EXISTS isp_status (
        id SERIAL PRIMARY KEY,
        isp_id VARCHAR(50) NOT NULL,
        region_id VARCHAR(50) NOT NULL,
        status VARCHAR(20) NOT NULL,
        uptime DECIMAL(5,2),
        average_latency INTEGER,
        consecutive_failures INTEGER DEFAULT 0,
        last_checked TIMESTAMPTZ,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(isp_id, region_id)
      );

      CREATE INDEX IF NOT EXISTS idx_isp_status_isp_region
        ON isp_status(isp_id, region_id);
    `);
    logger.info('Database tables initialized');
  } finally {
    client.release();
  }
};

const saveProbeMetric = async (ispId, regionId, result) => {
  const query = `
    INSERT INTO probe_metrics (isp_id, region_id, success, latency, timestamp, details)
    VALUES ($1, $2, $3, $4, $5, $6)
  `;
  await pool.query(query, [
    ispId,
    regionId,
    result.success,
    result.latency,
    result.timestamp,
    JSON.stringify(result.details),
  ]);
};

const updateIspStatus = async (ispId, regionId, metrics) => {
  const query = `
    INSERT INTO isp_status (isp_id, region_id, status, uptime, average_latency, consecutive_failures, last_checked, updated_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
    ON CONFLICT (isp_id, region_id)
    DO UPDATE SET
      status = EXCLUDED.status,
      uptime = EXCLUDED.uptime,
      average_latency = EXCLUDED.average_latency,
      consecutive_failures = EXCLUDED.consecutive_failures,
      last_checked = EXCLUDED.last_checked,
      updated_at = NOW()
  `;
  await pool.query(query, [
    ispId,
    regionId,
    metrics.status,
    metrics.uptime,
    metrics.averageLatency,
    metrics.consecutiveFailures,
    metrics.lastChecked,
  ]);
};

const getIspStatus = async (ispId, regionId) => {
  const query = `
    SELECT status, uptime, average_latency, consecutive_failures, last_checked
    FROM isp_status
    WHERE isp_id = $1 AND region_id = $2
  `;
  const result = await pool.query(query, [ispId, regionId]);
  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    status: row.status,
    uptime: parseFloat(row.uptime),
    averageLatency: row.average_latency,
    consecutiveFailures: row.consecutive_failures,
    lastChecked: row.last_checked,
  };
};

const getAllIspStatus = async () => {
  const query = `
    SELECT isp_id, region_id, status, uptime, average_latency, consecutive_failures, last_checked
    FROM isp_status
    ORDER BY isp_id, region_id
  `;
  const result = await pool.query(query);
  return result.rows.map((row) => ({
    ispId: row.isp_id,
    regionId: row.region_id,
    status: row.status,
    uptime: parseFloat(row.uptime),
    averageLatency: row.average_latency,
    consecutiveFailures: row.consecutive_failures,
    lastChecked: row.last_checked,
  }));
};

const getRecentMetrics = async (ispId, regionId, limit = 100) => {
  const query = `
    SELECT success, latency, timestamp, details
    FROM probe_metrics
    WHERE isp_id = $1 AND region_id = $2
    ORDER BY timestamp DESC
    LIMIT $3
  `;
  const result = await pool.query(query, [ispId, regionId, limit]);
  return result.rows.map((row) => ({
    success: row.success,
    latency: row.latency,
    timestamp: row.timestamp,
    details: row.details,
  }));
};

const getCheckCount = async (ispId, regionId) => {
  const query = `
    SELECT COUNT(*) as count
    FROM probe_metrics
    WHERE isp_id = $1 AND region_id = $2
  `;
  const result = await pool.query(query, [ispId, regionId]);
  return parseInt(result.rows[0].count, 10);
};

const close = async () => {
  await pool.end();
  logger.info('Database connection pool closed');
};

module.exports = {
  initTables,
  saveProbeMetric,
  updateIspStatus,
  getIspStatus,
  getAllIspStatus,
  getRecentMetrics,
  getCheckCount,
  close,
};
