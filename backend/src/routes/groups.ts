import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import * as groupService from '../services/groupService.js';
import * as productService from '../services/productService.js';
import type { CreateGroupInput, UpdateGroupInput } from '../types.js';

type StoreParams = { storeId: string };
type GroupParams = { storeId: string; groupId: string };
type ProductListQuery = { limit?: string; cursor?: string };

// mergeParams lets us access :storeId from the parent router
const router = Router({ mergeParams: true });

// GET /stores/:storeId/groups
router.get('/', async (req: Request<StoreParams>, res: Response, next: NextFunction) => {
  try {
    res.json(await groupService.listGroups(req.params.storeId));
  } catch (err) {
    next(err);
  }
});

// POST /stores/:storeId/groups
router.post('/', async (req: Request<StoreParams, {}, CreateGroupInput>, res: Response, next: NextFunction) => {
  try {
    const group = await groupService.createGroup(req.params.storeId, req.body);
    res.status(201).json(group);
  } catch (err) {
    next(err);
  }
});

// GET /stores/:storeId/groups/:groupId
router.get('/:groupId', async (req: Request<GroupParams>, res: Response, next: NextFunction) => {
  try {
    res.json(await groupService.getGroup(req.params.storeId, req.params.groupId));
  } catch (err) {
    next(err);
  }
});

// PUT /stores/:storeId/groups/:groupId
router.put('/:groupId', async (req: Request<GroupParams, {}, UpdateGroupInput>, res: Response, next: NextFunction) => {
  try {
    res.json(await groupService.updateGroup(req.params.storeId, req.params.groupId, req.body));
  } catch (err) {
    next(err);
  }
});

// DELETE /stores/:storeId/groups/:groupId
router.delete('/:groupId', async (req: Request<GroupParams>, res: Response, next: NextFunction) => {
  try {
    await groupService.deleteGroup(req.params.storeId, req.params.groupId);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// GET /stores/:storeId/groups/:groupId/products?limit=20&cursor=<token>
router.get('/:groupId/products', async (req: Request<GroupParams, {}, {}, ProductListQuery>, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit != null ? Number(req.query.limit) : undefined;
    res.json(await productService.listProductsByGroup(req.params.storeId, req.params.groupId, limit, req.query.cursor));
  } catch (err) {
    next(err);
  }
});

export default router;
