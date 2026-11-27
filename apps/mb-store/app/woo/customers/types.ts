import { z } from 'zod';

export const WooAddressSchema = z.object({
  first_name: z.string().optional().default(''),
  last_name: z.string().optional().default(''),
  company: z.string().optional().default(''),
  address_1: z.string().optional().default(''),
  address_2: z.string().optional().default(''),
  city: z.string().optional().default(''),
  postcode: z.string().optional().default(''),
  country: z.string().optional().default(''),
  state: z.string().optional().default(''),
  email: z.string().optional().default(''),
  phone: z.string().optional().default(''),
});

export const WooCustomerSchema = z.object({
  id: z.number(),
  email: z.string(),
  first_name: z.string().optional().default(''),
  last_name: z.string().optional().default(''),
  username: z.string(),
  role: z.string().optional().default('customer'),
  billing: WooAddressSchema.optional().default({}),
  shipping: WooAddressSchema.optional().default({}),
  date_created: z.string().optional(),
  avatar_url: z.string().optional(),
});

export type WooCustomer = z.infer<typeof WooCustomerSchema>;
export type WooAddress = z.infer<typeof WooAddressSchema>;
