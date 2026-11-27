import { Link } from '@remix-run/react';

import type { WooProduct } from '~/woo';
import {
  decodeHtmlEntities,
  formatPrice,
  stockLabel,
} from '~/utils/product-display';

type ProductCardProps = {
  product: WooProduct;
};

export function ProductCard({ product }: ProductCardProps) {
  const image = product.images[0];
  const price = formatPrice(product.price || product.regular_price);
  const stock = stockLabel(product.stock_status);
  const name = decodeHtmlEntities(product.name);

  return (
    <article className="product-card">
      <Link
        to={`/products/${product.slug}`}
        className="product-card__link"
        prefetch="intent"
      >
        <div className="product-card__media">
          {image ? (
            <img
              src={image.src}
              alt={image.alt || name}
              loading="lazy"
              width={480}
              height={480}
            />
          ) : (
            <div className="product-card__placeholder" aria-hidden="true" />
          )}
        </div>
        <div className="product-card__body">
          <h2 className="product-card__title">{name}</h2>
          <div className="product-card__meta">
            {price ? <p className="product-card__price">{price}</p> : null}
            <p className={stock.className}>{stock.text}</p>
          </div>
        </div>
      </Link>
    </article>
  );
}
