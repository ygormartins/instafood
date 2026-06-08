import client from './client';
import type { Group } from '../types';

export async function fetchGroups(storeId: string): Promise<Group[]> {
  const { data } = await client.get<Group[]>(`/stores/${storeId}/groups`);
  return data;
}

export async function createGroup(
  storeId: string,
  body: { name: string; description?: string | null },
): Promise<Group> {
  const { data } = await client.post<Group>(`/stores/${storeId}/groups`, body);
  return data;
}

export async function updateGroup(
  storeId: string,
  groupId: string,
  body: { name?: string; description?: string | null },
): Promise<Group> {
  const { data } = await client.put<Group>(`/stores/${storeId}/groups/${groupId}`, body);
  return data;
}

export async function deleteGroup(storeId: string, groupId: string): Promise<void> {
  await client.delete(`/stores/${storeId}/groups/${groupId}`);
}
