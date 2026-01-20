const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'ISP Uptime API',
      version: '1.0.0',
      description: 'API for monitoring ISP connectivity and uptime across regions',
    },
    servers: [
      {
        url: 'http://localhost:{port}',
        description: 'Development server',
        variables: {
          port: {
            default: '5722',
          },
        },
      },
    ],
    tags: [
      { name: 'Health', description: 'Health check endpoints' },
      { name: 'Status', description: 'Real-time ISP status endpoints' },
      { name: 'Evaluation', description: 'Status evaluation with historical analysis' },
    ],
    components: {
      schemas: {
        ISP: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'mtn' },
            name: { type: 'string', example: 'MTN' },
          },
        },
        Region: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'lagos' },
            name: { type: 'string', example: 'Lagos' },
          },
        },
        StatusMetrics: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['operational', 'degraded', 'down', 'unknown'],
              example: 'operational',
            },
            uptime: { type: 'number', example: 99.5 },
            averageLatency: { type: 'integer', example: 150 },
            lastChecked: { type: 'string', format: 'date-time' },
            checkCount: { type: 'integer', example: 100 },
          },
        },
        EvaluationMetrics: {
          type: 'object',
          properties: {
            totalChecks: { type: 'integer', example: 15 },
            successfulChecks: { type: 'integer', example: 14 },
            failedChecks: { type: 'integer', example: 1 },
            successRate: { type: 'number', example: 93.33 },
            consecutiveFailures: { type: 'integer', example: 0 },
            latency: {
              type: 'object',
              properties: {
                average: { type: 'integer', example: 150 },
                min: { type: 'integer', example: 120 },
                max: { type: 'integer', example: 200 },
              },
            },
          },
        },
        EvaluationResult: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['operational', 'degraded', 'down', 'unknown'],
            },
            reason: { type: 'string', example: 'All checks passing with good latency' },
            metrics: { $ref: '#/components/schemas/EvaluationMetrics' },
            evaluationWindow: { type: 'string', example: '15 minutes' },
            evaluatedAt: { type: 'string', format: 'date-time' },
            fromCache: { type: 'boolean', example: true },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'ISP not found' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);
