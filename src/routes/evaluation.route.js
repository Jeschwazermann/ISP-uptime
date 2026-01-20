const express = require('express');
const evaluationController = require('../controllers/evaluation.controller');

const router = express.Router();

/**
 * @swagger
 * /evaluate:
 *   get:
 *     summary: Evaluate all ISPs
 *     description: Returns status evaluation based on last 15 minutes of probe data for all ISPs
 *     tags: [Evaluation]
 *     parameters:
 *       - in: query
 *         name: nocache
 *         schema:
 *           type: string
 *           enum: ['true']
 *         description: Set to 'true' to bypass cache and get fresh evaluation
 *     responses:
 *       200:
 *         description: Evaluation results for all ISPs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 overallStatus:
 *                   type: string
 *                   enum: [operational, degraded, down, unknown]
 *                 isps:
 *                   type: object
 *                   additionalProperties:
 *                     type: object
 *                     properties:
 *                       ispId:
 *                         type: string
 *                       status:
 *                         type: string
 *                       regions:
 *                         type: object
 *                 evaluationWindow:
 *                   type: string
 *                   example: '15 minutes'
 *                 evaluatedAt:
 *                   type: string
 *                   format: date-time
 *                 fromCache:
 *                   type: boolean
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', evaluationController.evaluateAll);

/**
 * @swagger
 * /evaluate/{ispId}:
 *   get:
 *     summary: Evaluate ISP
 *     description: Returns status evaluation based on last 15 minutes of probe data for a specific ISP
 *     tags: [Evaluation]
 *     parameters:
 *       - in: path
 *         name: ispId
 *         required: true
 *         schema:
 *           type: string
 *         description: ISP identifier (e.g., mtn, airtel, glo, 9mobile)
 *       - in: query
 *         name: nocache
 *         schema:
 *           type: string
 *           enum: ['true']
 *         description: Set to 'true' to bypass cache
 *     responses:
 *       200:
 *         description: Evaluation results for the ISP
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 isp:
 *                   $ref: '#/components/schemas/ISP'
 *                 ispId:
 *                   type: string
 *                 status:
 *                   type: string
 *                 regions:
 *                   type: object
 *                   additionalProperties:
 *                     $ref: '#/components/schemas/EvaluationResult'
 *                 evaluatedAt:
 *                   type: string
 *                   format: date-time
 *                 fromCache:
 *                   type: boolean
 *       404:
 *         description: ISP not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:ispId', evaluationController.evaluateIsp);

/**
 * @swagger
 * /evaluate/{ispId}/{regionId}:
 *   get:
 *     summary: Evaluate ISP region
 *     description: Returns detailed status evaluation based on last 15 minutes of probe data
 *     tags: [Evaluation]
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
 *       - in: query
 *         name: nocache
 *         schema:
 *           type: string
 *           enum: ['true']
 *         description: Set to 'true' to bypass cache
 *     responses:
 *       200:
 *         description: Detailed evaluation for ISP in region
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
 *                 reason:
 *                   type: string
 *                 metrics:
 *                   $ref: '#/components/schemas/EvaluationMetrics'
 *                 evaluationWindow:
 *                   type: string
 *                 evaluatedAt:
 *                   type: string
 *                   format: date-time
 *                 fromCache:
 *                   type: boolean
 *       404:
 *         description: ISP or Region not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:ispId/:regionId', evaluationController.evaluateIspRegion);

/**
 * @swagger
 * /evaluate/invalidate-cache:
 *   post:
 *     summary: Invalidate evaluation cache
 *     description: Clears all cached evaluation results
 *     tags: [Evaluation]
 *     responses:
 *       200:
 *         description: Cache invalidated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Cache invalidated
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/invalidate-cache', evaluationController.invalidateCache);

module.exports = router;
