import { dynamoDb } from "../db/client.js";
import type {
  Product,
  ProductCursor,
  CreateProductInput,
  UpdateProductInput,
} from "../types.js";
import type { ProductRepository } from "./types.js";

async function findAllByGroup(
  storeId: string,
  groupId: string,
  limit: number,
  cursor: ProductCursor | null
): Promise<Product[]> {
  const { rows } = await pool.query<Product>(
    `SELECT * FROM products
     WHERE store_id = $1 AND group_id = $2
       AND ($3::uuid IS NULL
            OR (created_at, id) < ((SELECT created_at FROM products WHERE id = $3::uuid), $3::uuid))
     ORDER BY created_at DESC, id DESC
     LIMIT $4`,
    [storeId, groupId, cursor?.id ?? null, limit]
  );
  return rows;
}

async function findById(
  id: string,
  groupId: string,
  storeId: string
): Promise<Product | null> {
  const { rows } = await pool.query<Product>(
    "SELECT * FROM products WHERE id = $1 AND store_id = $2",
    [id, storeId]
  );
  return rows[0] ?? null;
}

async function create(
  storeId: string,
  groupId: string,
  fields: CreateProductInput
): Promise<Product> {
  const { title, description, image_url, price } = fields;
  const { rows } = await pool.query<Product>(
    `INSERT INTO products (store_id, group_id, title, description, image_url, price)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [storeId, groupId, title, description ?? null, image_url ?? null, price]
  );
  return rows[0];
}

async function update(
  id: string,
  groupId: string,
  storeId: string,
  fields: UpdateProductInput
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
    [
      id,
      storeId,
      title ?? null,
      description ?? null,
      image_url ?? null,
      price ?? null,
    ]
  );
  return rows[0] ?? null;
}

async function remove(
  id: string,
  groupId: string,
  storeId: string
): Promise<boolean> {
  const { rowCount } = await pool.query(
    "DELETE FROM products WHERE id = $1 AND store_id = $2",
    [id, storeId]
  );
  return (rowCount ?? 0) > 0;
}

// pg adapter implementing the ProductRepository port.
export const pgProductRepository: ProductRepository = {
  findAllByGroup,
  findById,
  create,
  update,
  remove,
};
