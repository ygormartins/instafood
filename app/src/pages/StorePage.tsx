import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchStore } from '../api/stores';
import { fetchGroups } from '../api/groups';
import GroupSection from '../components/GroupSection';
import Modal from '../components/Modal';
import GroupForm from '../components/GroupForm';
import styles from './StorePage.module.css';

export default function StorePage() {
  const { id } = useParams<{ id: string }>();
  const [creatingGroup, setCreatingGroup] = useState(false);

  const { data: store } = useQuery({
    queryKey: ['store', id],
    queryFn: () => fetchStore(id!),
    enabled: !!id,
  });

  const { data: groups, isLoading: groupsLoading, isError: groupsError } = useQuery({
    queryKey: ['groups', id],
    queryFn: () => fetchGroups(id!),
    enabled: !!id,
  });

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.heroInner}>
          <Link to="/" className={styles.back}>← All stores</Link>
          <h1 className={styles.name}>{store?.name ?? '…'}</h1>
          {store?.description && <p className={styles.description}>{store.description}</p>}
          {store?.address && <p className={styles.address}>{store.address}</p>}
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.toolbar}>
          <span className={styles.menuLabel}>Menu</span>
          <button className={styles.btnNew} onClick={() => setCreatingGroup(true)}>
            + New group
          </button>
        </div>

        {groupsLoading && <p className={styles.status}>Loading menu…</p>}
        {groupsError && <p className={styles.error}>Failed to load menu.</p>}

        {groups?.map((group) => (
          <GroupSection key={group.id} storeId={id!} group={group} />
        ))}
      </div>

      {creatingGroup && (
        <Modal title="New group" onClose={() => setCreatingGroup(false)}>
          <GroupForm storeId={id!} onClose={() => setCreatingGroup(false)} />
        </Modal>
      )}
    </div>
  );
}
