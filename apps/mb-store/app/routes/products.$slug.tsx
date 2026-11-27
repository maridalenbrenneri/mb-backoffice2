import type { LoaderFunctionArgs, MetaFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import { Link, useLoaderData } from '@remix-run/react';

import { SiteHeader } from '~/components/SiteHeader';
import {
  decodeHtmlEntities,
  formatPrice,
  stockLabel,
} from '~/utils/product-display';
import { WooApiError, getProductsRepository } from '~/woo';

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  if (!data?.product) {
    return [{ title: 'Produkt ikke funnet | Maridalen Brenneri' }];
  }

  const name = decodeHtmlEntities(data.product.name);
  return [{ title: `${name} | Maridalen Brenneri` }];
};

export async function loader({ params }: LoaderFunctionArgs) {
  const slug = params.slug?.trim();
  if (!slug) {
    throw json('Produkt ikke funnet', { status: 404 });
  }

  try {
    const product = await getProductsRepository().getBySlugOrId(slug);
    if (!product) {
      throw json('Produktet finnes ikke eller er ikke publisert.', {
        status: 404,
      });
    }

    return json({ product });
  } catch (error) {
    if (error instanceof Response) throw error;

    const message =
      error instanceof WooApiError
        ? error.message
        : error instanceof Error
          ? error.message
          : 'Kunne ikke hente produktet';

    console.error('Failed to load product', slug, error);
    throw json(message, { status: 502 });
  }
}

export default function ProductDetail() {
  const { product } = useLoaderData<typeof loader>();
  const name = decodeHtmlEntities(product.name);
  const price = formatPrice(product.price || product.regular_price);
  const stock = stockLabel(product.stock_status);
  const image = product.images[0];
  const descriptionHtml =
    product.description?.trim() || product.short_description?.trim() || '';

  return (
    <main className="page">
      <SiteHeader />
      <p className="back-link">
        <Link to="/" prefetch="intent">
          ← Tilbake til butikken
        </Link>
      </p>

      <article className="product-detail">
        <div className="product-detail__media">
          {image ? (
            <img
              src={image.src}
              alt={image.alt || name}
              width={800}
              height={800}
            />
          ) : (
            <div className="product-card__placeholder" aria-hidden="true" />
          )}
        </div>

        <div className="product-detail__content">
          <h1 className="product-detail__title">{name}</h1>

          <div className="product-detail__meta">
            {price ? (
              <p className="product-detail__price">{price}</p>
            ) : null}
            <p className={stock.className}>{stock.text}</p>
          </div>

          {descriptionHtml ? (
            <div
              className="product-detail__description"
              dangerouslySetInnerHTML={{ __html: descriptionHtml }}
            />
          ) : null}
        </div>
      </article>
    </main>
  );
}
