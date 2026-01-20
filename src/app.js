const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger.config');
const healthRoutes = require('./routes/health.route');
const statusRoutes = require('./routes/status.route');
const evaluationRoutes = require('./routes/evaluation.route');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/health', healthRoutes);
app.use('/status', statusRoutes);
app.use('/evaluate', evaluationRoutes);

module.exports = app;
