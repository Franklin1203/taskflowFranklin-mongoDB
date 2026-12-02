
const express = require('express');
const cors = require('cors')
const mongoose = require("mongoose");
const { randomUUID } = require('crypto');
const pinoHttp = require('pino-http');
const logger = require('./lib/logger');
const healthRouter = require('./routes/healthRoutes');

const taskRoutes = require("./routes/taskRoutes");
const userRoutes = require("./routes/userRoutes");
const teamRoutes = require("./routes/teamRoutes");
const notFound = require("./middlewares/notFound");
const errorHandler = require("./middlewares/errorHandler");

const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:8080,http://localhost:5173';

const app = express();

const origenes = CORS_ORIGIN.split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);
  
app.use(cors({ origin: origenes, exposedHeaders: ['x-request-id'] }));

app.use(express.json({limit:"100kb"})); //limita el peso de lo que pongamos en el body


// Se ve con: docker compose logs -f api   ·   en Render: pestaña Logs
app.use(pinoHttp({
  logger,
  // Reutiliza el x-request-id si viene del cliente; si no, genera uno y lo devuelve en la respuesta
  genReqId: (req, res) => {
    const id = req.headers['x-request-id'] || randomUUID();
    res.setHeader('x-request-id', id);
    return id;
  },
  customLogLevel: (req, res, err) => {
    if (err || res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  // El health check de Docker, Render y el monitor de uptime llaman cada pocos segundos: no ensuciemos los logs
  autoLogging: {
    ignore: (req) => ['/health', '/ready', '/api/health', '/api/ready'].includes(req.url),
  },
}));

app.use(healthRouter);
app.use("/api/tasks",taskRoutes);
app.use("/api/users", userRoutes);
app.use("/api/teams",teamRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app