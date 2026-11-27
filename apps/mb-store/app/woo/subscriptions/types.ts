import { z } from 'zod';

export const WooSubscriptionLineItemSchema = z.object({
  id: z.number(),
  name: z.string(),
  product_id: z.number(),
  variation_id: z.number().optional().default(0),
  quantity: z.number(),
  total: z.string().optional().default(''),
});

export const WooSubscriptionSchema = z.object({
  id: z.number(),
  number: z.string().optional(),
  status: z.string(),
  customer_id: z.number(),
  currency: z.string().optional().default('NOK'),
  total: z.string(),
  billing_period: z.string().optional().default(''),
  billing_interval: z.union([z.string(), z.number()]).optional(),
  start_date_gmt: z.string().nullable().optional().default(null),
  next_payment_date_gmt: z.string().nullable().optional().default(null),
  end_date_gmt: z.string().nullable().optional().default(null),
  last_payment_date_gmt: z.string().nullable().optional().default(null),
  date_created: z.string().optional(),
  payment_method_title: z.string().optional().default(''),
  line_items: z.array(WooSubscriptionLineItemSchema).default([]),
});

export type WooSubscription = z.infer<typeof WooSubscriptionSchema>;
export type WooSubscriptionLineItem = z.infer<
  typeof WooSubscriptionLineItemSchema
>;

export type ListCustomerSubscriptionsParams = {
  customerId: number;
  page?: number;
  perPage?: number;
  status?: string;
};

export type ListCustomerSubscriptionsResult = {
  subscriptions: WooSubscription[];
  total: number;
  totalPages: number;
  page: number;
  perPage: number;
};
