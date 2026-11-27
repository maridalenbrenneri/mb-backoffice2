export {
  WooClient,
  WooApiError,
  getWooClient,
  WOO_API_DEFAULT_PER_PAGE,
} from './client';
export type { WooQuery, WooListMeta, WooResponse } from './client';

export { loginWithPassword } from './auth';
export type { JwtLoginResult } from './auth';

export {
  DEFAULT_WOO_API_BASE_URL,
  WOO_PRODUCT_STATUS_PUBLISH,
  WOO_PRODUCT_STOCK_STATUS_INSTOCK,
  WOO_PRODUCT_STOCK_STATUS_OUTOFSTOCK,
  WOO_PRODUCT_STOCK_STATUS_ONBACKORDER,
} from './constants';

export {
  ProductsRepository,
  getProductsRepository,
} from './products/repository';
export type {
  WooProduct,
  WooProductImage,
  ListPublishedProductsParams,
  ListPublishedProductsResult,
} from './products/types';

export {
  CustomersRepository,
  getCustomersRepository,
} from './customers/repository';
export type { WooCustomer, WooAddress } from './customers/types';

export { OrdersRepository, getOrdersRepository } from './orders/repository';
export type {
  WooOrder,
  WooOrderLineItem,
  ListCustomerOrdersParams,
  ListCustomerOrdersResult,
} from './orders/types';

export {
  SubscriptionsRepository,
  getSubscriptionsRepository,
} from './subscriptions/repository';
export type {
  WooSubscription,
  WooSubscriptionLineItem,
  ListCustomerSubscriptionsParams,
  ListCustomerSubscriptionsResult,
} from './subscriptions/types';
