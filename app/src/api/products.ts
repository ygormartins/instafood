import client from './client';
import { PRODUCTS_PAGE_SIZE } from '../constants';
import type { Page, Product } from '../types';

// Lists a store's products one cursor page at a time. Batch size is driven by
// the PRODUCTS_PAGE_SIZE constant so it can be tuned in a single place. Pass
// the previous response's nextCursor to load the following page.
export async function fetchProducts(
  storeId: string,
  cursor?: string | null,
  limit = PRODUCTS_PAGE_SIZE,
): Promise<Page<Product>> {
  const { data } = await client.get<Page<Product>>(`/stores/${storeId}/products`, {
    params: { limit, cursor: cursor ?? undefined },
  });
  return data;
}

// Lists a group's products one cursor page at a time. Batch size is driven by
// the PRODUCTS_PAGE_SIZE constant so it can be tuned in a single place. Pass
// the previous response's nextCursor to load the following page.
export async function fetchProductsByGroup(
  storeId: string,
  groupId: string,
  cursor?: string | null,
  limit = PRODUCTS_PAGE_SIZE,
): Promise<Page<Product>> {
  const { data } = await client.get<Page<Product>>(
    `/stores/${storeId}/groups/${groupId}/products`,
    { params: { limit, cursor: cursor ?? undefined } },
  );
  return data;
}

export async function createProduct(
  storeId: string,
  body: {
    groupId: string;
    title: string;
    description?: string | null;
    image_url?: string | null;
    price: number;
  },
): Promise<Product> {
  const { data } = await client.post<Product>(`/stores/${storeId}/products`, body);
  return data;
}

export async function updateProduct(
  storeId: string,
  productId: string,
  body: {
    title?: string;
    description?: string | null;
    image_url?: string | null;
    price?: number | string;
  },
): Promise<Product> {
  const { data } = await client.put<Product>(
    `/stores/${storeId}/products/${productId}`,
    body,
  );
  return data;
}

export async function deleteProduct(storeId: string, productId: string): Promise<void> {
  await client.delete(`/stores/${storeId}/products/${productId}`);
}
