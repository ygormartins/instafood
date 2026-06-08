import {
  productRepository as productRepo,
  groupRepository as groupRepo,
  storeRepository as storeRepo,
} from "../repositories/index.js";
import { NotFoundError, ValidationError } from "../errors.js";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "../constants.js";
import type {
  Page,
  ProductCursor,
  Product,
  CreateProductInput,
  UpdateProductInput,
} from "../types.js";

async function assertStoreExists(storeId: string): Promise<void> {
  const store = await storeRepo.findById(storeId);
  if (!store) throw new NotFoundError(`Store ${storeId} not found`);
}

async function assertGroupExists(
  storeId: string,
  groupId: string
): Promise<void> {
  const group = await groupRepo.findById(groupId, storeId);
  if (!group) throw new NotFoundError(`Group ${groupId} not found`);
}

function clampLimit(limit: number): number {
  return Number.isFinite(limit)
    ? Math.min(Math.max(Math.floor(limit), 1), MAX_PAGE_SIZE)
    : DEFAULT_PAGE_SIZE;
}

function encodeCursor(product: Product): string {
  const key: ProductCursor = { id: product.id };
  return Buffer.from(JSON.stringify(key)).toString("base64url");
}

function decodeCursor(cursor?: string): ProductCursor | null {
  if (!cursor) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8")
    );
    if (parsed && typeof parsed.id === "string") return { id: parsed.id };
  } catch {
    // fall through to the error below
  }
  throw new ValidationError("invalid cursor");
}

// Repos fetch limit+1 rows; the extra row tells us another page exists without
// a COUNT query (which DynamoDB can't do cheaply either).
function buildPage(rows: Product[], limit: number): Page<Product> {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return {
    items,
    nextCursor: hasMore ? encodeCursor(items[items.length - 1]) : null,
  };
}

export async function listProductsByStore(
  storeId: string,
  limit = DEFAULT_PAGE_SIZE,
  cursor?: string
): Promise<Page<Product>> {
  await assertStoreExists(storeId);
  const safeLimit = clampLimit(limit);
  const rows = await productRepo.findAllByStore(
    storeId,
    safeLimit + 1,
    decodeCursor(cursor)
  );
  return buildPage(rows, safeLimit);
}

export async function listProductsByGroup(
  storeId: string,
  groupId: string,
  limit = DEFAULT_PAGE_SIZE,
  cursor?: string
): Promise<Page<Product>> {
  await assertStoreExists(storeId);
  await assertGroupExists(storeId, groupId);
  const safeLimit = clampLimit(limit);
  const rows = await productRepo.findAllByGroup(
    storeId,
    groupId,
    safeLimit + 1,
    decodeCursor(cursor)
  );
  return buildPage(rows, safeLimit);
}

export async function getProduct(
  storeId: string,
  productId: string
): Promise<Product> {
  await assertStoreExists(storeId);
  const product = await productRepo.findById(productId, storeId);
  if (!product) throw new NotFoundError(`Product ${productId} not found`);
  return product;
}

export async function createProduct(
  storeId: string,
  data: CreateProductInput
): Promise<Product> {
  await assertStoreExists(storeId);
  await assertGroupExists(storeId, data.groupId);

  if (!data.title?.trim()) throw new ValidationError("title is required");
  if (data.price == null || isNaN(Number(data.price))) {
    throw new ValidationError("price is required and must be a number");
  }

  const { groupId, ...fields } = data;
  return productRepo.create(storeId, groupId, fields);
}

export async function updateProduct(
  storeId: string,
  productId: string,
  data: UpdateProductInput
): Promise<Product> {
  await assertStoreExists(storeId);
  const product = await productRepo.update(productId, storeId, data);
  if (!product) throw new NotFoundError(`Product ${productId} not found`);
  return product;
}

export async function deleteProduct(
  storeId: string,
  productId: string
): Promise<void> {
  await assertStoreExists(storeId);
  const deleted = await productRepo.remove(productId, storeId);
  if (!deleted) throw new NotFoundError(`Product ${productId} not found`);
}
