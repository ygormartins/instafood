import type { Store } from '../types';
import { PencilIcon } from './icons';
import styles from './StoreCard.module.css';

interface Props {
  store: Store;
  onEdit: (e: React.MouseEvent) => void;
}

export default function StoreCard({ store, onEdit }: Props) {
  const initial = store.name.charAt(0).toUpperCase();

  return (
    <div className={styles.card}>
      <div className={styles.banner}>
        <span className={styles.initial}>{initial}</span>
        <button
          className={styles.editBtn}
          onClick={onEdit}
          title="Edit store"
        >
          <PencilIcon size={14} />
        </button>
      </div>
      <div className={styles.body}>
        <h2 className={styles.name}>{store.name}</h2>
        {store.description && (
          <p className={styles.description}>{store.description}</p>
        )}
        {store.address && (
          <p className={styles.address}>
            <span className={styles.pin}>●</span>
            {store.address}
          </p>
        )}
      </div>
    </div>
  );
}
