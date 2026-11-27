import type { WooProduct } from '~/woo';
import { ProductCard } from './ProductCard';

type ProductGridProps = {
  products: WooProduct[];
};

export function ProductGrid({ products }: ProductGridProps) {
  if (products.length === 0) {
    return (
      <section className="state-box">
        <h2>Ingen produkter</h2>
        <p>Det er ingen publiserte produkter akkurat nå.</p>
      </section>
    );
  }

  return (
    <section className="product-grid" aria-label="Produkter">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </section>
  );
}
