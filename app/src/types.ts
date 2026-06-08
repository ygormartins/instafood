export interface Store {
  id: string;
  name: string;
  description: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface Group {
  id: string;
  store_id: string;
  name: string;
  description: string | null;
  product_count: number;
  created_at: string;
  updated_at: string;
}

export interface Page<T> {
  items: T[];
  /** Opaque token for the next page, or null when there are no more items. */
  nextCursor: string | null;
}

export interface Product {
  id: string;
  store_id: string;
  group_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  /** Returned as a string by pg to preserve NUMERIC precision. */
  price: string;
  created_at: string;
  updated_at: string;
}
