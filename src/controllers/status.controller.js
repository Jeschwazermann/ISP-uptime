const { ISPS, REGIONS } = require('../config/constants');
const probeService = require('../services/probe.service');

const getAllStatus = (req, res) => {
  const metrics = probeService.getAllMetrics();

  res.json({
    isps: ISPS,
    regions: REGIONS,
    metrics,
  });
};

const getIspStatus = (req, res) => {
  const { ispId } = req.params;
  const isp = ISPS.find((i) => i.id === ispId);

  if (!isp) {
    return res.status(404).json({ error: 'ISP not found' });
  }

  const metrics = probeService.getIspMetrics(ispId);

  res.json({
    isp,
    regions: REGIONS,
    status: metrics.status,
    regionMetrics: metrics.regions,
  });
};

const getIspRegionStatus = (req, res) => {
  const { ispId, regionId } = req.params;
  const isp = ISPS.find((i) => i.id === ispId);
  const region = REGIONS.find((r) => r.id === regionId);

  if (!isp) {
    return res.status(404).json({ error: 'ISP not found' });
  }

  if (!region) {
    return res.status(404).json({ error: 'Region not found' });
  }

  const metrics = probeService.getMetrics(ispId, regionId);

  res.json({
    isp,
    region,
    status: metrics?.status || 'unknown',
    uptime: metrics?.uptime || 0,
    averageLatency: metrics?.averageLatency || 0,
    lastChecked: metrics?.lastChecked || null,
    checkCount: metrics?.checkCount || 0,
  });
};

module.exports = {
  getAllStatus,
  getIspStatus,
  getIspRegionStatus,
};
