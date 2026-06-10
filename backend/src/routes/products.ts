import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import * as productService from "../services/productService.js";
import type { CreateProductInput, UpdateProductInput } from "../types.js";

type GroupParams = { storeId: string; groupId: string };
type ProductParams = { storeId: string; groupId: string; productId: string };
type ProductListQuery = { limit?: string; cursor?: string };

// mergeParams lets us access :storeId and :groupId from the parent router
const router = Router({ mergeParams: true });

// GET /stores/:storeId/groups/:groupId/products?limit=20&cursor=<token>
router.get(
  "/",
  async (
    req: Request<GroupParams, {}, {}, ProductListQuery>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const limit =
        req.query.limit != null ? Number(req.query.limit) : undefined;
      res.json(
        await productService.listProductsByGroup(
          req.params.storeId,
          req.params.groupId,
          limit,
          req.query.cursor
        )
      );
    } catch (err) {
      next(err);
    }
  }
);

// POST /stores/:storeId/groups/:groupId/products
router.post(
  "/",
  async (
    req: Request<GroupParams, {}, CreateProductInput>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const product = await productService.createProduct(
        req.params.storeId,
        req.params.groupId,
        req.body
      );
      res.status(201).json(product);
    } catch (err) {
      next(err);
    }
  }
);

// GET /stores/:storeId/groups/:groupId/products/:productId
router.get(
  "/:productId",
  async (req: Request<ProductParams>, res: Response, next: NextFunction) => {
    try {
      res.json(
        await productService.getProduct(
          req.params.storeId,
          req.params.groupId,
          req.params.productId
        )
      );
    } catch (err) {
      next(err);
    }
  }
);

// PUT /stores/:storeId/groups/:groupId/products/:productId
router.put(
  "/:productId",
  async (
    req: Request<ProductParams, {}, UpdateProductInput>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      res.json(
        await productService.updateProduct(
          req.params.storeId,
          req.params.groupId,
          req.params.productId,
          req.body
        )
      );
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /stores/:storeId/groups/:groupId/products/:productId
router.delete(
  "/:productId",
  async (req: Request<ProductParams>, res: Response, next: NextFunction) => {
    try {
      await productService.deleteProduct(
        req.params.storeId,
        req.params.groupId,
        req.params.productId
      );
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  }
);

export default router;
