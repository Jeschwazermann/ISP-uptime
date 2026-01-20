const { ISPS, REGIONS } = require('../config/constants');
const statusEvaluator = require('../services/status-evaluation.service');

const evaluateAll = async (req, res) => {
  try {
    const useCache = req.query.nocache !== 'true';
    const result = await statusEvaluator.evaluateAll(useCache);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const evaluateIsp = async (req, res) => {
  const { ispId } = req.params;
  const isp = ISPS.find((i) => i.id === ispId);

  if (!isp) {
    return res.status(404).json({ error: 'ISP not found' });
  }

  try {
    const useCache = req.query.nocache !== 'true';
    const result = await statusEvaluator.evaluateIsp(ispId, useCache);
    res.json({ isp, ...result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const evaluateIspRegion = async (req, res) => {
  const { ispId, regionId } = req.params;
  const isp = ISPS.find((i) => i.id === ispId);
  const region = REGIONS.find((r) => r.id === regionId);

  if (!isp) {
    return res.status(404).json({ error: 'ISP not found' });
  }

  if (!region) {
    return res.status(404).json({ error: 'Region not found' });
  }

  try {
    const useCache = req.query.nocache !== 'true';
    const result = await statusEvaluator.evaluateIspRegion(ispId, regionId, useCache);
    res.json({ isp, region, ...result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const invalidateCache = async (req, res) => {
  try {
    await statusEvaluator.invalidateCache();
    res.json({ message: 'Cache invalidated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  evaluateAll,
  evaluateIsp,
  evaluateIspRegion,
  invalidateCache,
};
