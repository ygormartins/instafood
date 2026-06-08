// ---------------------------------------------------------------------------
// Domain models — shape of rows returned from the database.
// ---------------------------------------------------------------------------

export interface Store {
  id: string;
  name: string;
  description: string | null;
  address: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface Group {
  id: string;
  store_id: string;
  name: string;
  description: string | null;
  product_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface Product {
  id: string;
  store_id: string;
  group_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  /** pg returns NUMERIC as a string to preserve precision. */
  price: string;
  created_at: Date;
  updated_at: Date;
}

// ---------------------------------------------------------------------------
// Pagination — cursor based, so it ports cleanly to DynamoDB's
// LastEvaluatedKey / ExclusiveStartKey model (no OFFSET, no total count).
// ---------------------------------------------------------------------------

/** Decoded form of the opaque cursor: identifies the last item of a page. */
export interface ProductCursor {
  id: string;
}

export interface Page<T> {
  items: T[];
  /** Opaque token for the next page, or null when there are no more items. */
  nextCursor: string | null;
}

// ---------------------------------------------------------------------------
// Input types for create / update operations.
// ---------------------------------------------------------------------------

export interface CreateStoreInput {
  name: string;
  description?: string | null;
  address?: string | null;
}

export interface UpdateStoreInput {
  name?: string;
  description?: string | null;
  address?: string | null;
}

export interface CreateGroupInput {
  name: string;
  description?: string | null;
}

export interface UpdateGroupInput {
  name?: string;
  description?: string | null;
}

export interface CreateProductInput {
  groupId: string;
  title: string;
  description?: string | null;
  image_url?: string | null;
  price: number | string;
}

export interface UpdateProductInput {
  title?: string;
  description?: string | null;
  image_url?: string | null;
  price?: number | string;
}
