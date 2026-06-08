import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchStores } from '../api/stores';
import type { Store } from '../types';
import StoreCard from '../components/StoreCard';
import Modal from '../components/Modal';
import StoreForm from '../components/StoreForm';
import styles from './StoresPage.module.css';

type ModalState =
  | { mode: 'create' }
  | { mode: 'edit'; store: Store };

export default function StoresPage() {
  const [modal, setModal] = useState<ModalState | null>(null);

  const { data: stores, isLoading, isError } = useQuery({
    queryKey: ['stores'],
    queryFn: fetchStores,
  });

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <h1 className={styles.headline}>
            What are you<br />
            <span className={styles.highlight}>craving today?</span>
          </h1>
          <p className={styles.sub}>Pick a store to browse their menu</p>
        </div>
      </header>

      <div className={styles.content}>
        <div className={styles.toolbar}>
          <span className={styles.count}>
            {stores ? `${stores.length} store${stores.length !== 1 ? 's' : ''}` : ''}
          </span>
          <button className={styles.btnNew} onClick={() => setModal({ mode: 'create' })}>
            + New store
          </button>
        </div>

        {isLoading && (
          <div className={styles.grid}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={styles.skeletonCard} />
            ))}
          </div>
        )}

        {isError && (
          <p className={styles.error}>Could not load stores — is the backend running?</p>
        )}

        {stores && stores.length === 0 && (
          <p className={styles.empty}>No stores yet. Create the first one!</p>
        )}

        <div className={styles.grid}>
          {stores?.map((store) => (
            <Link key={store.id} to={`/store/${store.id}`} className={styles.link}>
              <StoreCard
                store={store}
                onEdit={(e) => { e.preventDefault(); setModal({ mode: 'edit', store }); }}
              />
            </Link>
          ))}
        </div>
      </div>

      {modal && (
        <Modal
          title={modal.mode === 'create' ? 'New store' : `Edit "${modal.store.name}"`}
          onClose={() => setModal(null)}
        >
          <StoreForm
            store={modal.mode === 'edit' ? modal.store : undefined}
            onClose={() => setModal(null)}
          />
        </Modal>
      )}
    </div>
  );
}
