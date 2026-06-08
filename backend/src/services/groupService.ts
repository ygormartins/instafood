import {
  groupRepository as groupRepo,
  storeRepository as storeRepo,
} from '../repositories/index.js';
import { NotFoundError, ValidationError } from '../errors.js';
import type { Group, CreateGroupInput, UpdateGroupInput } from '../types.js';

async function assertStoreExists(storeId: string): Promise<void> {
  const store = await storeRepo.findById(storeId);
  if (!store) throw new NotFoundError(`Store ${storeId} not found`);
}

export async function listGroups(storeId: string): Promise<Group[]> {
  await assertStoreExists(storeId);
  return groupRepo.findAllByStore(storeId);
}

export async function getGroup(storeId: string, groupId: string): Promise<Group> {
  await assertStoreExists(storeId);
  const group = await groupRepo.findById(groupId, storeId);
  if (!group) throw new NotFoundError(`Group ${groupId} not found`);
  return group;
}

export async function createGroup(storeId: string, data: CreateGroupInput): Promise<Group> {
  await assertStoreExists(storeId);
  if (!data.name?.trim()) throw new ValidationError('name is required');
  return groupRepo.create(storeId, data);
}

export async function updateGroup(
  storeId: string,
  groupId: string,
  data: UpdateGroupInput,
): Promise<Group> {
  await assertStoreExists(storeId);
  const group = await groupRepo.update(groupId, storeId, data);
  if (!group) throw new NotFoundError(`Group ${groupId} not found`);
  return group;
}

export async function deleteGroup(storeId: string, groupId: string): Promise<void> {
  await assertStoreExists(storeId);
  const deleted = await groupRepo.remove(groupId, storeId);
  if (!deleted) throw new NotFoundError(`Group ${groupId} not found`);
}
