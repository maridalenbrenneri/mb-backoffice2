import { z } from 'zod';

export const WooOrderAddressSchema = z.object({
  first_name: z.string().optional().default(''),
  last_name: z.string().optional().default(''),
  company: z.string().optional().default(''),
  address_1: z.string().optional().default(''),
  address_2: z.string().nullable().optional().default(''),
  city: z.string().optional().default(''),
  postcode: z.string().optional().default(''),
  country: z.string().optional().default(''),
  state: z.string().optional().default(''),
  email: z.string().optional().default(''),
  phone: z.string().nullable().optional().default(''),
});

export const WooOrderLineItemSchema = z.object({
  id: z.number(),
  name: z.string(),
  product_id: z.number(),
  quantity: z.number(),
  total: z.string().optional().default(''),
  price: z.number().optional(),
});

export const WooOrderSchema = z.object({
  id: z.number(),
  number: z.string(),
  status: z.string(),
  currency: z.string().optional().default('NOK'),
  total: z.string(),
  date_created: z.string(),
  payment_method_title: z.string().optional().default(''),
  customer_id: z.number(),
  customer_note: z.string().nullable().optional(),
  billing: WooOrderAddressSchema,
  shipping: WooOrderAddressSchema,
  line_items: z.array(WooOrderLineItemSchema).default([]),
});

export type WooOrder = z.infer<typeof WooOrderSchema>;
export type WooOrderLineItem = z.infer<typeof WooOrderLineItemSchema>;

export type ListCustomerOrdersParams = {
  customerId: number;
  page?: number;
  perPage?: number;
};

export type ListCustomerOrdersResult = {
  orders: WooOrder[];
  total: number;
  totalPages: number;
  page: number;
  perPage: number;
};
