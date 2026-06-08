import pool from '../db/pool.js';
import type { Product, ProductCursor, CreateProductInput, UpdateProductInput } from '../types.js';
import type { ProductRepository } from './types.js';

// Keyset (cursor) pagination ordered by (created_at, id) DESC. This is the
// Postgres analogue of a DynamoDB Query with ExclusiveStartKey: no OFFSET and
// no COUNT, so it stays cheap and stable as the table grows.
//
// The cursor's created_at is resolved via a subquery on the cursor id instead
// of being passed in from the app. pg returns timestamps as millisecond-
// precision JS Dates, but Postgres stores microseconds — round-tripping the
// timestamp would shift the boundary and skip/duplicate rows. Letting the DB
// read its own stored value sidesteps that entirely.
async function findAllByStore(
  storeId: string,
  limit: number,
  cursor: ProductCursor | null,
): Promise<Product[]> {
  const { rows } = await pool.query<Product>(
    `SELECT * FROM products
     WHERE store_id = $1
       AND ($2::uuid IS NULL
            OR (created_at, id) < ((SELECT created_at FROM products WHERE id = $2::uuid), $2::uuid))
     ORDER BY created_at DESC, id DESC
     LIMIT $3`,
    [storeId, cursor?.id ?? null, limit],
  );
  return rows;
}

async function findAllByGroup(
  storeId: string,
  groupId: string,
  limit: number,
  cursor: ProductCursor | null,
): Promise<Product[]> {
  const { rows } = await pool.query<Product>(
    `SELECT * FROM products
     WHERE store_id = $1 AND group_id = $2
       AND ($3::uuid IS NULL
            OR (created_at, id) < ((SELECT created_at FROM products WHERE id = $3::uuid), $3::uuid))
     ORDER BY created_at DESC, id DESC
     LIMIT $4`,
    [storeId, groupId, cursor?.id ?? null, limit],
  );
  return rows;
}

async function findById(id: string, storeId: string): Promise<Product | null> {
  const { rows } = await pool.query<Product>(
    'SELECT * FROM products WHERE id = $1 AND store_id = $2',
    [id, storeId],
  );
  return rows[0] ?? null;
}

async function create(
  storeId: string,
  groupId: string,
  fields: Omit<CreateProductInput, 'groupId'>,
): Promise<Product> {
  const { title, description, image_url, price } = fields;
  const { rows } = await pool.query<Product>(
    `INSERT INTO products (store_id, group_id, title, description, image_url, price)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [storeId, groupId, title, description ?? null, image_url ?? null, price],
  );
  return rows[0];
}

async function update(
  id: string,
  storeId: string,
  fields: UpdateProductInput,
): Promise<Product | null> {
  const { title, description, image_url, price } = fields;
  const { rows } = await pool.query<Product>(
    `UPDATE products
     SET title       = COALESCE($3, title),
         description = COALESCE($4, description),
         image_url   = COALESCE($5, image_url),
         price       = COALESCE($6, price),
         updated_at  = NOW()
     WHERE id = $1 AND store_id = $2
     RETURNING *`,
    [id, storeId, title ?? null, description ?? null, image_url ?? null, price ?? null],
  );
  return rows[0] ?? null;
}

async function remove(id: string, storeId: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    'DELETE FROM products WHERE id = $1 AND store_id = $2',
    [id, storeId],
  );
  return (rowCount ?? 0) > 0;
}

// pg adapter implementing the ProductRepository port.
export const pgProductRepository: ProductRepository = {
  findAllByStore,
  findAllByGroup,
  findById,
  create,
  update,
  remove,
};
