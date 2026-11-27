import {
  WOO_API_DEFAULT_PER_PAGE,
  WOO_PRODUCT_STATUS_PUBLISH,
} from '../constants';
import { getWooClient, type WooClient } from '../client';
import {
  WooProductSchema,
  type ListPublishedProductsParams,
  type ListPublishedProductsResult,
  type WooProduct,
} from './types';

function parseProducts(raw: unknown): WooProduct[] {
  if (!Array.isArray(raw)) {
    console.warn('Woo products response was not an array');
    return [];
  }

  const products: WooProduct[] = [];

  for (const item of raw) {
    const result = WooProductSchema.safeParse(item);
    if (!result.success) {
      console.warn(
        'Invalid Woo product data',
        typeof item === 'object' && item !== null && 'id' in item
          ? (item as { id: unknown }).id
          : undefined,
        result.error.flatten()
      );
      continue;
    }
    products.push(result.data);
  }

  return products;
}

export class ProductsRepository {
  constructor(private readonly client: WooClient = getWooClient()) {}

  async listPublished(
    params: ListPublishedProductsParams = {}
  ): Promise<ListPublishedProductsResult> {
    const page = params.page ?? 1;
    const perPage = params.perPage ?? WOO_API_DEFAULT_PER_PAGE;

    const response = await this.client.get<unknown>('products', {
      status: WOO_PRODUCT_STATUS_PUBLISH,
      page,
      per_page: perPage,
      orderby: 'date',
      order: 'desc',
    });

    return {
      products: parseProducts(response.data),
      total: response.meta.total,
      totalPages: response.meta.totalPages,
      page,
      perPage,
    };
  }

  async getById(id: number): Promise<WooProduct | null> {
    try {
      const response = await this.client.get<unknown>(`products/${id}`);
      const result = WooProductSchema.safeParse(response.data);
      if (!result.success) {
        console.warn('Invalid Woo product data', id, result.error.flatten());
        return null;
      }
      return result.data;
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'status' in error &&
        (error as { status: number }).status === 404
      ) {
        return null;
      }
      throw error;
    }
  }

  async getBySlug(slug: string): Promise<WooProduct | null> {
    const response = await this.client.get<unknown>('products', {
      slug,
      status: WOO_PRODUCT_STATUS_PUBLISH,
      per_page: 1,
    });

    const products = parseProducts(response.data);
    return products[0] ?? null;
  }

  /** Resolve a route param that may be a numeric id or a slug. */
  async getBySlugOrId(slugOrId: string): Promise<WooProduct | null> {
    if (/^\d+$/.test(slugOrId)) {
      const product = await this.getById(Number(slugOrId));
      if (!product || product.status !== WOO_PRODUCT_STATUS_PUBLISH) {
        return null;
      }
      return product;
    }

    return this.getBySlug(slugOrId);
  }
}

let sharedRepository: ProductsRepository | null = null;

export function getProductsRepository(): ProductsRepository {
  if (!sharedRepository) {
    sharedRepository = new ProductsRepository();
  }
  return sharedRepository;
}
