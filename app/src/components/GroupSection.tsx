import { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { Group } from '../types';
import { fetchProductsByGroup } from '../api/products';
import { PencilIcon } from './icons';
import ProductCard from './ProductCard';
import Modal from './Modal';
import GroupForm from './GroupForm';
import ProductForm from './ProductForm';
import styles from './GroupSection.module.css';

interface Props {
  storeId: string;
  group: Group;
}

export default function GroupSection({ storeId, group }: Props) {
  const [editing, setEditing] = useState(false);
  const [addingProduct, setAddingProduct] = useState(false);

  // Cursor pagination: each "Load more" appends the next page using the
  // nextCursor returned by the previous one.
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['products', storeId, group.id],
    queryFn: ({ pageParam }) => fetchProductsByGroup(storeId, group.id, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  const products = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <>
      <section className={styles.section}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h2 className={styles.name}>{group.name}</h2>
            <span className={styles.badge}>{group.product_count}</span>
          </div>
          <div className={styles.actions}>
            <button className={styles.addBtn} onClick={() => setAddingProduct(true)}>
              + Add product
            </button>
            <button className={styles.editBtn} onClick={() => setEditing(true)} title="Edit group">
              <PencilIcon size={14} />
              Edit
            </button>
          </div>
        </div>

        {group.description && (
          <p className={styles.description}>{group.description}</p>
        )}

        {isLoading ? (
          <div className={styles.grid}>
            {Array.from({ length: Math.max(group.product_count, 3) }).map((_, i) => (
              <div key={i} className={styles.skeleton} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className={styles.empty}>No products in this group yet.</p>
        ) : (
          <>
            <div className={styles.grid}>
              {products.map((product) => (
                <ProductCard key={product.id} storeId={storeId} product={product} />
              ))}
            </div>

            {hasNextPage && (
              <div className={styles.loadMore}>
                <button
                  className={styles.loadMoreBtn}
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                >
                  {isFetchingNextPage ? 'Loading…' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {editing && (
        <Modal title="Edit group" onClose={() => setEditing(false)}>
          <GroupForm storeId={storeId} group={group} onClose={() => setEditing(false)} />
        </Modal>
      )}

      {addingProduct && (
        <Modal title={`Add product to "${group.name}"`} onClose={() => setAddingProduct(false)}>
          <ProductForm storeId={storeId} groupId={group.id} onClose={() => setAddingProduct(false)} />
        </Modal>
      )}
    </>
  );
}
