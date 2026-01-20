const express = require('express');
const router = express.Router();
const {
  getAllStatus,
  getIspStatus,
  getIspRegionStatus,
} = require('../controllers/status.controller');

/**
 * @swagger
 * /status:
 *   get:
 *     summary: Get all ISPs status
 *     description: Returns status metrics for all ISPs across all regions
 *     tags: [Status]
 *     responses:
 *       200:
 *         description: Status data for all ISPs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 isps:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ISP'
 *                 regions:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Region'
 *                 metrics:
 *                   type: object
 *                   additionalProperties:
 *                     type: object
 *                     properties:
 *                       status:
 *                         type: string
 *                       regions:
 *                         type: object
 */
router.get('/', getAllStatus);

/**
 * @swagger
 * /status/{ispId}:
 *   get:
 *     summary: Get ISP status
 *     description: Returns status metrics for a specific ISP across all regions
 *     tags: [Status]
 *     parameters:
 *       - in: path
 *         name: ispId
 *         required: true
 *         schema:
 *           type: string
 *         description: ISP identifier (e.g., mtn, airtel, glo, 9mobile)
 *     responses:
 *       200:
 *         description: Status data for the ISP
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 isp:
 *                   $ref: '#/components/schemas/ISP'
 *                 regions:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Region'
 *                 status:
 *                   type: string
 *                 regionMetrics:
 *                   type: object
 *       404:
 *         description: ISP not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:ispId', getIspStatus);

/**
 * @swagger
 * /status/{ispId}/{regionId}:
 *   get:
 *     summary: Get ISP region status
 *     description: Returns detailed status metrics for a specific ISP in a specific region
 *     tags: [Status]
 *     parameters:
 *       - in: path
 *         name: ispId
 *         required: true
 *         schema:
 *           type: string
 *         description: ISP identifier
 *       - in: path
 *         name: regionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Region identifier (e.g., lagos, abuja, port-harcourt)
 *     responses:
 *       200:
 *         description: Detailed status for ISP in region
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 isp:
 *                   $ref: '#/components/schemas/ISP'
 *                 region:
 *                   $ref: '#/components/schemas/Region'
 *                 status:
 *                   type: string
 *                 uptime:
 *                   type: number
 *                 averageLatency:
 *                   type: integer
 *                 lastChecked:
 *                   type: string
 *                   format: date-time
 *                 checkCount:
 *                   type: integer
 *       404:
 *         description: ISP or Region not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:ispId/:regionId', getIspRegionStatus);

module.exports = router;
