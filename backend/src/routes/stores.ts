import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import * as storeService from '../services/storeService.js';
import type { CreateStoreInput, UpdateStoreInput } from '../types.js';

const router = Router();

// GET /stores
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.json(await storeService.listStores());
  } catch (err) {
    next(err);
  }
});

// POST /stores
router.post('/', async (req: Request<{}, {}, CreateStoreInput>, res: Response, next: NextFunction) => {
  try {
    const store = await storeService.createStore(req.body);
    res.status(201).json(store);
  } catch (err) {
    next(err);
  }
});

// GET /stores/:storeId
router.get('/:storeId', async (req: Request<{ storeId: string }>, res: Response, next: NextFunction) => {
  try {
    res.json(await storeService.getStore(req.params.storeId));
  } catch (err) {
    next(err);
  }
});

// PUT /stores/:storeId
router.put('/:storeId', async (req: Request<{ storeId: string }, {}, UpdateStoreInput>, res: Response, next: NextFunction) => {
  try {
    res.json(await storeService.updateStore(req.params.storeId, req.body));
  } catch (err) {
    next(err);
  }
});

// DELETE /stores/:storeId
router.delete('/:storeId', async (req: Request<{ storeId: string }>, res: Response, next: NextFunction) => {
  try {
    await storeService.deleteStore(req.params.storeId);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
