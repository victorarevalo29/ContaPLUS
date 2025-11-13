import app from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

const start = async () => {
  try {
    await connectDatabase();
    app.listen(env.port, () => {
      logger.info(`Servidor iniciado en puerto ${env.port}`);
    });
  } catch (error) {
    logger.error('Error al iniciar el servidor', error);
    process.exit(1);
  }
};

start();
