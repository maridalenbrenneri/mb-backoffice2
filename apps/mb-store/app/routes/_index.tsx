import type { LoaderFunctionArgs, MetaFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import { useLoaderData } from '@remix-run/react';

import { ProductGrid } from '~/components/ProductGrid';
import { SiteHeader } from '~/components/SiteHeader';
import { WooApiError, getProductsRepository } from '~/woo';

export const meta: MetaFunction = () => [
  { title: 'Butikk | Maridalen Brenneri' },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get('page') || 1));

  try {
    const result = await getProductsRepository().listPublished({ page });
    return json({
      products: result.products,
      total: result.total,
      totalPages: result.totalPages,
      page: result.page,
      error: null as string | null,
    });
  } catch (error) {
    const message =
      error instanceof WooApiError
        ? error.message
        : error instanceof Error
          ? error.message
          : 'Kunne ikke hente produkter';

    console.error('Failed to load products', error);

    return json({
      products: [],
      total: 0,
      totalPages: 0,
      page,
      error: message,
    });
  }
}

export default function Index() {
  const { products, total, error } = useLoaderData<typeof loader>();

  return (
    <main className="page">
      <SiteHeader lead="Spesialkaffe brent i Maridalen — se våre publiserte produkter." />

      {error ? (
        <section className="state-box state-box--error">
          <h2>Kunne ikke laste produkter</h2>
          <p>{error}</p>
        </section>
      ) : (
        <>
          <p className="catalog-count">
            {total === 1 ? '1 produkt' : `${total} produkter`}
          </p>
          <ProductGrid products={products} />
        </>
      )}
    </main>
  );
}
