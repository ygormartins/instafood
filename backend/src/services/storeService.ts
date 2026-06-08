import { storeRepository as storeRepo } from '../repositories/index.js';
import { NotFoundError, ValidationError } from '../errors.js';
import type { Store, CreateStoreInput, UpdateStoreInput } from '../types.js';

export async function listStores(): Promise<Store[]> {
  return storeRepo.findAll();
}

export async function getStore(id: string): Promise<Store> {
  const store = await storeRepo.findById(id);
  if (!store) throw new NotFoundError(`Store ${id} not found`);
  return store;
}

export async function createStore(data: CreateStoreInput): Promise<Store> {
  if (!data.name?.trim()) throw new ValidationError('name is required');
  return storeRepo.create(data);
}

export async function updateStore(id: string, data: UpdateStoreInput): Promise<Store> {
  const store = await storeRepo.update(id, data);
  if (!store) throw new NotFoundError(`Store ${id} not found`);
  return store;
}

export async function deleteStore(id: string): Promise<void> {
  const deleted = await storeRepo.remove(id);
  if (!deleted) throw new NotFoundError(`Store ${id} not found`);
}
