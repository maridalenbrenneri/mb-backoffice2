import { WOO_API_DEFAULT_PER_PAGE } from '../constants';
import { getWooClient, type WooClient } from '../client';
import {
  WooOrderSchema,
  type ListCustomerOrdersParams,
  type ListCustomerOrdersResult,
  type WooOrder,
} from './types';

function parseOrders(raw: unknown): WooOrder[] {
  if (!Array.isArray(raw)) {
    console.warn('Woo orders response was not an array');
    return [];
  }

  const orders: WooOrder[] = [];
  for (const item of raw) {
    const result = WooOrderSchema.safeParse(item);
    if (!result.success) {
      console.warn(
        'Invalid Woo order data',
        typeof item === 'object' && item !== null && 'id' in item
          ? (item as { id: unknown }).id
          : undefined,
        result.error.flatten()
      );
      continue;
    }
    orders.push(result.data);
  }
  return orders;
}

export class OrdersRepository {
  constructor(private readonly client: WooClient = getWooClient()) {}

  async listByCustomer(
    params: ListCustomerOrdersParams
  ): Promise<ListCustomerOrdersResult> {
    const page = params.page ?? 1;
    const perPage = params.perPage ?? WOO_API_DEFAULT_PER_PAGE;

    const response = await this.client.get<unknown>('orders', {
      customer: params.customerId,
      page,
      per_page: perPage,
      orderby: 'date',
      order: 'desc',
    });

    return {
      orders: parseOrders(response.data),
      total: response.meta.total,
      totalPages: response.meta.totalPages,
      page,
      perPage,
    };
  }
}

let sharedRepository: OrdersRepository | null = null;

export function getOrdersRepository(): OrdersRepository {
  if (!sharedRepository) {
    sharedRepository = new OrdersRepository();
  }
  return sharedRepository;
}
