const Redis = require('ioredis');
const redisConfig = require('../config/redis.config');
const logger = require('../utils/logger');

let redis = null;

const connect = async () => {
  redis = new Redis({
    host: redisConfig.host,
    port: redisConfig.port,
    password: redisConfig.password,
    db: redisConfig.db,
    keyPrefix: redisConfig.keyPrefix,
    retryStrategy: (times) => {
      if (times > 3) {
        logger.error('Redis connection failed after 3 retries');
        return null;
      }
      return Math.min(times * 200, 2000);
    },
  });

  redis.on('connect', () => {
    logger.info('Redis connected');
  });

  redis.on('error', (err) => {
    logger.error(`Redis error: ${err.message}`);
  });

  return redis;
};

const get = async (key) => {
  if (!redis) return null;
  try {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    logger.error(`Redis get error: ${error.message}`);
    return null;
  }
};

const set = async (key, value, ttlSeconds) => {
  if (!redis) return false;
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch (error) {
    logger.error(`Redis set error: ${error.message}`);
    return false;
  }
};

const del = async (key) => {
  if (!redis) return false;
  try {
    await redis.del(key);
    return true;
  } catch (error) {
    logger.error(`Redis del error: ${error.message}`);
    return false;
  }
};

const invalidatePattern = async (pattern) => {
  if (!redis) return false;
  try {
    const keys = await redis.keys(`${redisConfig.keyPrefix}${pattern}`);
    if (keys.length > 0) {
      const keysWithoutPrefix = keys.map((k) => k.replace(redisConfig.keyPrefix, ''));
      await redis.del(...keysWithoutPrefix);
    }
    return true;
  } catch (error) {
    logger.error(`Redis invalidate error: ${error.message}`);
    return false;
  }
};

const close = async () => {
  if (redis) {
    await redis.quit();
    redis = null;
    logger.info('Redis connection closed');
  }
};

const isConnected = () => {
  return redis && redis.status === 'ready';
};

module.exports = {
  connect,
  get,
  set,
  del,
  invalidatePattern,
  close,
  isConnected,
};
