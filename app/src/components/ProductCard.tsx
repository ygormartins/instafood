import { useState } from 'react';
import type { Product } from '../types';
import { PencilIcon } from './icons';
import Modal from './Modal';
import ProductForm from './ProductForm';
import styles from './ProductCard.module.css';

interface Props {
  storeId: string;
  product: Product;
}

export default function ProductCard({ storeId, product }: Props) {
  const [editing, setEditing] = useState(false);

  return (
    <>
      <div className={styles.card}>
        <div className={styles.imageWrap}>
          {product.image_url ? (
            <img className={styles.image} src={product.image_url} alt={product.title} />
          ) : (
            <div className={styles.placeholder}>
              <span className={styles.placeholderText}>
                {product.title.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          <button
            className={styles.editBtn}
            onClick={() => setEditing(true)}
            title="Edit product"
          >
            <PencilIcon size={13} />
          </button>
        </div>
        <div className={styles.body}>
          <h4 className={styles.title}>{product.title}</h4>
          {product.description && (
            <p className={styles.description}>{product.description}</p>
          )}
          <span className={styles.price}>
            R${Number(product.price).toFixed(2)}
          </span>
        </div>
      </div>

      {editing && (
        <Modal title="Edit product" onClose={() => setEditing(false)}>
          <ProductForm
            storeId={storeId}
            product={product}
            onClose={() => setEditing(false)}
          />
        </Modal>
      )}
    </>
  );
}
