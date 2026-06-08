import pool from '../db/pool.js';
import type { Group, CreateGroupInput, UpdateGroupInput } from '../types.js';
import type { GroupRepository } from './types.js';

// COUNT() returns bigint in pg, which comes back as a string unless explicitly
// cast. We cast to int here so the value matches the number type on Group.
const SELECT_WITH_COUNT = `
  SELECT g.*, COUNT(p.id)::int AS product_count
  FROM groups g
  LEFT JOIN products p ON p.group_id = g.id`;

async function findAllByStore(storeId: string): Promise<Group[]> {
  const { rows } = await pool.query<Group>(
    `${SELECT_WITH_COUNT}
     WHERE g.store_id = $1
     GROUP BY g.id
     ORDER BY g.created_at DESC`,
    [storeId],
  );
  return rows;
}

async function findById(id: string, storeId: string): Promise<Group | null> {
  const { rows } = await pool.query<Group>(
    `${SELECT_WITH_COUNT}
     WHERE g.id = $1 AND g.store_id = $2
     GROUP BY g.id`,
    [id, storeId],
  );
  return rows[0] ?? null;
}

async function create(storeId: string, fields: CreateGroupInput): Promise<Group> {
  const { name, description } = fields;
  const { rows } = await pool.query<Omit<Group, 'product_count'>>(
    `INSERT INTO groups (store_id, name, description)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [storeId, name, description ?? null],
  );
  return { ...rows[0], product_count: 0 };
}

async function update(
  id: string,
  storeId: string,
  fields: UpdateGroupInput,
): Promise<Group | null> {
  const { name, description } = fields;
  const { rows } = await pool.query<Group>(
    `WITH updated AS (
       UPDATE groups
       SET name        = COALESCE($3, name),
           description = COALESCE($4, description),
           updated_at  = NOW()
       WHERE id = $1 AND store_id = $2
       RETURNING *
     )
     SELECT u.*, COUNT(p.id)::int AS product_count
     FROM updated u
     LEFT JOIN products p ON p.group_id = u.id
     GROUP BY u.id, u.store_id, u.name, u.description, u.created_at, u.updated_at`,
    [id, storeId, name ?? null, description ?? null],
  );
  return rows[0] ?? null;
}

async function remove(id: string, storeId: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    'DELETE FROM groups WHERE id = $1 AND store_id = $2',
    [id, storeId],
  );
  return (rowCount ?? 0) > 0;
}

// pg adapter implementing the GroupRepository port.
export const pgGroupRepository: GroupRepository = {
  findAllByStore,
  findById,
  create,
  update,
  remove,
};
