import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createGroup, updateGroup, deleteGroup } from '../api/groups';
import type { Group } from '../types';
import styles from './Form.module.css';

interface Props {
  storeId: string;
  group?: Group;
  onClose: () => void;
}

export default function GroupForm({ storeId, group, onClose }: Props) {
  const qc = useQueryClient();
  const isEditing = !!group;

  const [form, setForm] = useState({
    name: group?.name ?? '',
    description: group?.description ?? '',
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = (field: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const saveMutation = useMutation({
    mutationFn: () =>
      isEditing ? updateGroup(storeId, group!.id, form) : createGroup(storeId, form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['groups', storeId] }); onClose(); },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteGroup(storeId, group!.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['groups', storeId] }); onClose(); },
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

      {saveMutation.isError && <p className={styles.error}>Failed to save. Please try again.</p>}

      <div className={styles.actions}>
        <button type="button" className={styles.btnSecondary} onClick={onClose}>Cancel</button>
        <button type="submit" className={styles.btnPrimary} disabled={saveMutation.isPending}>
          {saveMutation.isPending
            ? (isEditing ? 'Saving…' : 'Creating…')
            : (isEditing ? 'Save changes' : 'Create group')}
        </button>
      </div>

      {isEditing && (
        <>
          <hr className={styles.separator} />
          <div className={styles.deleteRow}>
            {confirmDelete ? (
              <>
                <span className={styles.deleteHint}>All products in this group will be deleted.</span>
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
                Delete group
              </button>
            )}
          </div>
        </>
      )}
    </form>
  );
}
