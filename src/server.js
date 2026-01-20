const { PORT } = require('./config/env');
const app = require('./app');
const logger = require('./utils/logger');
const probeService = require('./services/probe.service');
const cache = require('./services/cache.service');

const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received, shutting down gracefully...`);
  await probeService.stop();
  await cache.close();
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

const start = async () => {
  await cache.connect();
  await probeService.start();

  app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
  });
};

start();
