import { Router } from 'express';

export function createHistoryRouter(historyService) {
  const router = Router();

  router.get('/', (req, res) => {
    const items = historyService.list(req.query.limit);
    const stats = historyService.getStats();
    res.json({ items, stats });
  });

  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID inválido.' });
    }
    const deleted = historyService.remove(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Registro não encontrado.' });
    }
    return res.json({ ok: true });
  });

  return router;
}
