import cors from 'cors';
import express from 'express';
import { createDatabase } from './db/database.js';
import { createFuelRouter } from './routes/fuel.js';
import { createHistoryRouter } from './routes/history.js';
import { createMotorcyclesRouter } from './routes/motorcycles.js';
import { createFipeService } from './services/fipeService.js';
import { createHistoryService } from './services/historyService.js';

export function createApp({ dbPath, fetchImpl } = {}) {
  const app = express();
  const db = createDatabase(dbPath);
  const fipeService = createFipeService(db, fetchImpl);
  const historyService = createHistoryService(db);

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'gasosa-api',
      scope: 'motorcycles-only',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/motorcycles', createMotorcyclesRouter(fipeService));
  app.use('/api/fuel', createFuelRouter(historyService));
  app.use('/api/history', createHistoryRouter(historyService));

  app.use((err, _req, res, _next) => {
    console.error('[gasosa-api]', err);
    res.status(502).json({
      error: err?.message || 'Erro interno ao processar requisição na API Gasosa.',
    });
  });

  return { app, db };
}
