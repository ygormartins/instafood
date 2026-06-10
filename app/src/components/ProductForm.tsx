import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createProduct, updateProduct, deleteProduct } from '../api/products';
import type { Product } from '../types';
import styles from './Form.module.css';

interface Props {
  storeId: string;
  /** Required when creating — omit when editing (group is inferred from product). */
  groupId?: string;
  product?: Product;
  onClose: () => void;
}

export default function ProductForm({ storeId, groupId, product, onClose }: Props) {
  const qc = useQueryClient();
  const isEditing = !!product;
  const resolvedGroupId = product?.group_id ?? groupId!;

  const [form, setForm] = useState({
    title: product?.title ?? '',
    description: product?.description ?? '',
    image_url: product?.image_url ?? '',
    price: product?.price ?? '',
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = (field: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const saveMutation = useMutation({
    mutationFn: () =>
      isEditing
        ? updateProduct(storeId, resolvedGroupId, product!.id, { ...form, price: Number(form.price) })
        : createProduct(storeId, resolvedGroupId, { ...form, price: Number(form.price) }),
    onSuccess: () => {
      if (isEditing) {
        // Same row and position — just refresh content across loaded pages.
        qc.invalidateQueries({ queryKey: ['products', storeId, resolvedGroupId] });
      } else {
        // A new product sorts to the top and shifts every page boundary, so
        // reset the cursor list to page 1 instead of refetching stale cursors.
        qc.resetQueries({ queryKey: ['products', storeId, resolvedGroupId] });
        qc.invalidateQueries({ queryKey: ['groups', storeId] }); // bump product_count
      }
      onClose();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteProduct(storeId, resolvedGroupId, product!.id),
    onSuccess: () => {
      // Removing an item shifts the page boundaries below it; reset the cursor
      // list to page 1 to avoid leaving a gap.
      qc.resetQueries({ queryKey: ['products', storeId, resolvedGroupId] });
      qc.invalidateQueries({ queryKey: ['groups', storeId] });
      onClose();
    },
  });

  return (
    <form className={styles.form} onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(); }}>
      <div className={styles.field}>
        <label className={styles.label}>Title</label>
        <input className={styles.input} value={form.title} onChange={set('title')} required />
      </div>
      <div className={styles.field}>
        <label className={styles.label}>Description</label>
        <textarea className={styles.textarea} value={form.description} onChange={set('description')} />
      </div>
      <div className={styles.field}>
        <label className={styles.label}>Image URL</label>
        <input className={styles.input} value={form.image_url} onChange={set('image_url')} placeholder="https://…" />
      </div>
      <div className={styles.field}>
        <label className={styles.label}>Price</label>
        <input className={styles.input} type="number" min="0" step="0.01" value={form.price} onChange={set('price')} required />
      </div>

      {saveMutation.isError && <p className={styles.error}>Failed to save. Please try again.</p>}

      <div className={styles.actions}>
        <button type="button" className={styles.btnSecondary} onClick={onClose}>Cancel</button>
        <button type="submit" className={styles.btnPrimary} disabled={saveMutation.isPending}>
          {saveMutation.isPending
            ? (isEditing ? 'Saving…' : 'Adding…')
            : (isEditing ? 'Save changes' : 'Add product')}
        </button>
      </div>

      {isEditing && (
        <>
          <hr className={styles.separator} />
          <div className={styles.deleteRow}>
            {confirmDelete ? (
              <>
                <span className={styles.deleteHint}>Remove this product permanently?</span>
                <button type="button" className={styles.btnSecondary} onClick={() => setConfirmDelete(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.btnDanger}
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate()}
                >
                  {deleteMutation.isPending ? 'Deleting…' : 'Confirm delete'}
                </button>
              </>
            ) : (
              <button type="button" className={styles.btnDanger} onClick={() => setConfirmDelete(true)}>
                Delete product
              </button>
            )}
          </div>
        </>
      )}
    </form>
  );
}
