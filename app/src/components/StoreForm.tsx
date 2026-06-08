import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createStore, updateStore, deleteStore } from '../api/stores';
import type { Store } from '../types';
import styles from './Form.module.css';

interface Props {
  store?: Store;
  onClose: () => void;
}

export default function StoreForm({ store, onClose }: Props) {
  const qc = useQueryClient();
  const isEditing = !!store;

  const [form, setForm] = useState({
    name: store?.name ?? '',
    description: store?.description ?? '',
    address: store?.address ?? '',
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = (field: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const saveMutation = useMutation({
    mutationFn: () =>
      isEditing ? updateStore(store!.id, form) : createStore(form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['stores'] }); onClose(); },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteStore(store!.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['stores'] }); onClose(); },
  });

  return (
    <form className={styles.form} onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(); }}>
      <div className={styles.field}>
        <label className={styles.label}>Name</label>
        <input className={styles.input} value={form.name} onChange={set('name')} required />
      </div>
      <div className={styles.field}>
        <label className={styles.label}>Description</label>
        <textarea className={styles.textarea} value={form.description} onChange={set('description')} />
      </div>
      <div className={styles.field}>
        <label className={styles.label}>Address</label>
        <input className={styles.input} value={form.address} onChange={set('address')} />
      </div>

      {saveMutation.isError && <p className={styles.error}>Failed to save. Please try again.</p>}

      <div className={styles.actions}>
        <button type="button" className={styles.btnSecondary} onClick={onClose}>Cancel</button>
        <button type="submit" className={styles.btnPrimary} disabled={saveMutation.isPending}>
          {saveMutation.isPending
            ? (isEditing ? 'Saving…' : 'Creating…')
            : (isEditing ? 'Save changes' : 'Create store')}
        </button>
      </div>

      {isEditing && (
        <>
          <hr className={styles.separator} />
          <div className={styles.deleteRow}>
            {confirmDelete ? (
              <>
                <span className={styles.deleteHint}>This will delete all groups and products.</span>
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
                Delete store
              </button>
            )}
          </div>
        </>
      )}
    </form>
  );
}
