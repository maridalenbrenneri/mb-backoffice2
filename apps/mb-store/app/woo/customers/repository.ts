import { getWooClient, type WooClient } from '../client';
import { WooCustomerSchema, type WooCustomer } from './types';

function parseCustomer(raw: unknown): WooCustomer | null {
  const result = WooCustomerSchema.safeParse(raw);
  if (!result.success) {
    console.warn('Invalid Woo customer data', result.error.flatten());
    return null;
  }
  return result.data;
}

export class CustomersRepository {
  constructor(private readonly client: WooClient = getWooClient()) {}

  async getById(id: number): Promise<WooCustomer | null> {
    try {
      const response = await this.client.get<unknown>(`customers/${id}`);
      return parseCustomer(response.data);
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

  async getByEmail(email: string): Promise<WooCustomer | null> {
    const response = await this.client.get<unknown>('customers', {
      email: email.trim().toLowerCase(),
      role: 'all',
      per_page: 1,
    });

    if (!Array.isArray(response.data) || response.data.length === 0) {
      return null;
    }

    return parseCustomer(response.data[0]);
  }
}

let sharedRepository: CustomersRepository | null = null;

export function getCustomersRepository(): CustomersRepository {
  if (!sharedRepository) {
    sharedRepository = new CustomersRepository();
  }
  return sharedRepository;
}
