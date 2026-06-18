// ---------------------------------------------------------------------------
// DynamoDB structure models
// ---------------------------------------------------------------------------
export interface BaseDynamoDBRow {
  PK: string;
  SK: string;
  entity: string;
}

// ---------------------------------------------------------------------------
// Domain models — shape of rows returned from the database.
// ---------------------------------------------------------------------------

export interface Store extends BaseDynamoDBRow {
  id: string;
  name: string;
  description: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
  entity: "store";
}

export interface Group extends BaseDynamoDBRow {
  id: string;
  store_id: string;
  name: string;
  description: string | null;
  product_count: number;
  created_at: string;
  updated_at: string;
  entity: "group";
}

export interface Product extends BaseDynamoDBRow {
  id: string;
  store_id: string;
  group_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  price: number;
  created_at: string;
  updated_at: string;
  entity: "product";
}

export interface ProductCursor {
  id: string;
}

export interface Page<T> {
  items: T[];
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
  title: string;
  description?: string | null;
  image_url?: string | null;
  price: number;
}

export interface UpdateProductInput {
  title?: string;
  description?: string | null;
  image_url?: string | null;
  price?: number | string;
}
