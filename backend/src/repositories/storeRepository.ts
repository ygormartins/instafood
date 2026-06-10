import { dynamoDb } from "../db/client.js";
import type { Store, CreateStoreInput, UpdateStoreInput } from "../types.js";
import type { StoreRepository } from "./types.js";

async function findAll(): Promise<Store[]> {
  const { rows } = await pool.query<Store>(
    "SELECT * FROM stores ORDER BY created_at DESC"
  );
  return rows;
}

async function findById(id: string): Promise<Store | null> {
  const { rows } = await pool.query<Store>(
    "SELECT * FROM stores WHERE id = $1",
    [id]
  );
  return rows[0] ?? null;
}

async function create(fields: CreateStoreInput): Promise<Store> {
  const { name, description, address } = fields;
  const { rows } = await pool.query<Store>(
    `INSERT INTO stores (name, description, address)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [name, description ?? null, address ?? null]
  );
  return rows[0];
}

async function update(
  id: string,
  fields: UpdateStoreInput
): Promise<Store | null> {
  const { name, description, address } = fields;
  const { rows } = await pool.query<Store>(
    `UPDATE stores
     SET name        = COALESCE($2, name),
         description = COALESCE($3, description),
         address     = COALESCE($4, address),
         updated_at  = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, name ?? null, description ?? null, address ?? null]
  );
  return rows[0] ?? null;
}

async function remove(id: string): Promise<boolean> {
  const { rowCount } = await pool.query("DELETE FROM stores WHERE id = $1", [
    id,
  ]);
  return (rowCount ?? 0) > 0;
}

// pg adapter implementing the StoreRepository port.
export const pgStoreRepository: StoreRepository = {
  findAll,
  findById,
  create,
  update,
  remove,
};
