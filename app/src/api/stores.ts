import client from './client';
import type { Store } from '../types';

export async function fetchStores(): Promise<Store[]> {
  const { data } = await client.get<Store[]>('/stores');
  return data;
}

export async function fetchStore(id: string): Promise<Store> {
  const { data } = await client.get<Store>(`/stores/${id}`);
  return data;
}

export async function createStore(body: {
  name: string;
  description?: string | null;
  address?: string | null;
}): Promise<Store> {
  const { data } = await client.post<Store>('/stores', body);
  return data;
}

export async function updateStore(
  id: string,
  body: { name?: string; description?: string | null; address?: string | null },
): Promise<Store> {
  const { data } = await client.put<Store>(`/stores/${id}`, body);
  return data;
}

export async function deleteStore(id: string): Promise<void> {
  await client.delete(`/stores/${id}`);
}
