// Repository ports (interfaces).
//
// Services depend on these abstractions, never on a concrete data store. Each
// repository file ships a pg adapter that implements its port, and index.ts
// (the composition root) chooses which adapter is wired in.
//
// To migrate to DynamoDB: add adapters that implement these same interfaces and
// swap them in index.ts — services and routes stay untouched.
import type {
  Store,
  Group,
  Product,
  ProductCursor,
  CreateStoreInput,
  UpdateStoreInput,
  CreateGroupInput,
  UpdateGroupInput,
  CreateProductInput,
  UpdateProductInput,
} from '../types.js';

export interface StoreRepository {
  findAll(): Promise<Store[]>;
  findById(id: string): Promise<Store | null>;
  create(fields: CreateStoreInput): Promise<Store>;
  update(id: string, fields: UpdateStoreInput): Promise<Store | null>;
  remove(id: string): Promise<boolean>;
}

export interface GroupRepository {
  findAllByStore(storeId: string): Promise<Group[]>;
  findById(id: string, storeId: string): Promise<Group | null>;
  create(storeId: string, fields: CreateGroupInput): Promise<Group>;
  update(id: string, storeId: string, fields: UpdateGroupInput): Promise<Group | null>;
  remove(id: string, storeId: string): Promise<boolean>;
}

export interface ProductRepository {
  findAllByStore(storeId: string, limit: number, cursor: ProductCursor | null): Promise<Product[]>;
  findAllByGroup(
    storeId: string,
    groupId: string,
    limit: number,
    cursor: ProductCursor | null,
  ): Promise<Product[]>;
  findById(id: string, storeId: string): Promise<Product | null>;
  create(
    storeId: string,
    groupId: string,
    fields: Omit<CreateProductInput, 'groupId'>,
  ): Promise<Product>;
  update(id: string, storeId: string, fields: UpdateProductInput): Promise<Product | null>;
  remove(id: string, storeId: string): Promise<boolean>;
}
