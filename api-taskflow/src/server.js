
const mongoose = require('mongoose');
const { cargarEnv } = require('./config/env');

// Validar configuración ANTES de cargar logger y app
const env = cargarEnv();
const logger = require('./lib/logger');
const app = require('./app');

async function conectarConReintentos() {
  for (let intento = 1; intento <= env.MONGO_RETRIES; intento++) {
    try {
      await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
      logger.info({ db: mongoose.connection.name }, 'Conectado a MongoDB');
      return;
    } catch (err) {
      logger.warn({ intento, de: env.MONGO_RETRIES, err: err.message }, 'Conexión a MongoDB falló');
      if (intento === env.MONGO_RETRIES) throw err;
      await new Promise((r) => setTimeout(r, env.MONGO_RETRY_DELAY_MS));
    }
  }
}

let server;

function apagar(senal) {
  logger.info({ senal }, 'Señal recibida, apagando...');
  setTimeout(() => {
    logger.error('Apagado forzado: se superaron 10 s');
    process.exit(1);
  }, 10_000).unref();

  const cerrarMongo = async () => {
    await mongoose.connection.close();
    logger.info('Apagado limpio');
    process.exit(0);
  };

  if (server) server.close(cerrarMongo);
  else cerrarMongo();
}

process.on('SIGTERM', () => apagar('SIGTERM'));
process.on('SIGINT', () => apagar('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'unhandledRejection');
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'uncaughtException');
  process.exit(1);
});

conectarConReintentos()
  .then(() => {
    mongoose.connection.on('disconnected', () => logger.warn('MongoDB desconectado'));
    mongoose.connection.on('reconnected', () => logger.info('MongoDB reconectado'));

    server = app.listen(env.PORT, () => {
      logger.info({ port: env.PORT, version: env.APP_VERSION }, 'API escuchando');
    });
  })
  .catch((err) => {
    logger.fatal({ err: err.message }, 'No se pudo conectar a MongoDB. Saliendo.');
    process.exit(1);
  });