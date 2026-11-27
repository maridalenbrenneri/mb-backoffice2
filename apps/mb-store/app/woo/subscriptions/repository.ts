import { WOO_API_DEFAULT_PER_PAGE } from '../constants';
import { getWooClient, type WooClient } from '../client';
import {
  WooSubscriptionSchema,
  type ListCustomerSubscriptionsParams,
  type ListCustomerSubscriptionsResult,
  type WooSubscription,
} from './types';

function parseSubscriptions(raw: unknown): WooSubscription[] {
  if (!Array.isArray(raw)) {
    console.warn('Woo subscriptions response was not an array');
    return [];
  }

  const subscriptions: WooSubscription[] = [];
  for (const item of raw) {
    const result = WooSubscriptionSchema.safeParse(item);
    if (!result.success) {
      console.warn(
        'Invalid Woo subscription data',
        typeof item === 'object' && item !== null && 'id' in item
          ? (item as { id: unknown }).id
          : undefined,
        result.error.flatten()
      );
      continue;
    }
    subscriptions.push(result.data);
  }
  return subscriptions;
}

export class SubscriptionsRepository {
  constructor(private readonly client: WooClient = getWooClient()) {}

  async listByCustomer(
    params: ListCustomerSubscriptionsParams
  ): Promise<ListCustomerSubscriptionsResult> {
    const page = params.page ?? 1;
    const perPage = params.perPage ?? WOO_API_DEFAULT_PER_PAGE;

    const response = await this.client.get<unknown>('subscriptions', {
      customer: params.customerId,
      status: params.status ?? 'any',
      page,
      per_page: perPage,
      orderby: 'date',
      order: 'desc',
    });

    return {
      subscriptions: parseSubscriptions(response.data),
      total: response.meta.total,
      totalPages: response.meta.totalPages,
      page,
      perPage,
    };
  }

  async getById(id: number): Promise<WooSubscription | null> {
    try {
      const response = await this.client.get<unknown>(`subscriptions/${id}`);
      const result = WooSubscriptionSchema.safeParse(response.data);
      if (!result.success) {
        console.warn(
          'Invalid Woo subscription data',
          id,
          result.error.flatten()
        );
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
}

let sharedRepository: SubscriptionsRepository | null = null;

export function getSubscriptionsRepository(): SubscriptionsRepository {
  if (!sharedRepository) {
    sharedRepository = new SubscriptionsRepository();
  }
  return sharedRepository;
}
