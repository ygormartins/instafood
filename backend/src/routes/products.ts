import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import * as productService from '../services/productService.js';
import type { CreateProductInput, UpdateProductInput } from '../types.js';

type StoreParams = { storeId: string };
type ProductParams = { storeId: string; productId: string };
type ProductListQuery = { limit?: string; cursor?: string };

// mergeParams lets us access :storeId from the parent router
const router = Router({ mergeParams: true });

// GET /stores/:storeId/products?limit=20&cursor=<token>
router.get('/', async (req: Request<StoreParams, {}, {}, ProductListQuery>, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit != null ? Number(req.query.limit) : undefined;
    res.json(await productService.listProductsByStore(req.params.storeId, limit, req.query.cursor));
  } catch (err) {
    next(err);
  }
});

// POST /stores/:storeId/products
router.post('/', async (req: Request<StoreParams, {}, CreateProductInput>, res: Response, next: NextFunction) => {
  try {
    const product = await productService.createProduct(req.params.storeId, req.body);
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
});

// GET /stores/:storeId/products/:productId
router.get('/:productId', async (req: Request<ProductParams>, res: Response, next: NextFunction) => {
  try {
    res.json(await productService.getProduct(req.params.storeId, req.params.productId));
  } catch (err) {
    next(err);
  }
});

// PUT /stores/:storeId/products/:productId
router.put('/:productId', async (req: Request<ProductParams, {}, UpdateProductInput>, res: Response, next: NextFunction) => {
  try {
    res.json(await productService.updateProduct(req.params.storeId, req.params.productId, req.body));
  } catch (err) {
    next(err);
  }
});

// DELETE /stores/:storeId/products/:productId
router.delete('/:productId', async (req: Request<ProductParams>, res: Response, next: NextFunction) => {
  try {
    await productService.deleteProduct(req.params.storeId, req.params.productId);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
