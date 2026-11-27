import { z } from 'zod';

export const WooProductImageSchema = z.object({
  id: z.number(),
  src: z.string(),
  name: z.string().optional(),
  alt: z.string().optional(),
});

export const WooProductSchema = z.object({
  id: z.number(),
  name: z.string(),
  slug: z.string(),
  permalink: z.string(),
  status: z.string(),
  type: z.string(),
  description: z.string().optional().default(''),
  short_description: z.string().optional().default(''),
  sku: z.string().optional().default(''),
  price: z.string().optional().default(''),
  regular_price: z.string().optional().default(''),
  sale_price: z.string().optional().default(''),
  on_sale: z.boolean().optional().default(false),
  stock_status: z.string(),
  images: z.array(WooProductImageSchema).default([]),
  date_created: z.string().nullable().optional(),
  date_modified: z.string().optional(),
});

export type WooProduct = z.infer<typeof WooProductSchema>;
export type WooProductImage = z.infer<typeof WooProductImageSchema>;

export type ListPublishedProductsParams = {
  page?: number;
  perPage?: number;
};

export type ListPublishedProductsResult = {
  products: WooProduct[];
  total: number;
  totalPages: number;
  page: number;
  perPage: number;
};
