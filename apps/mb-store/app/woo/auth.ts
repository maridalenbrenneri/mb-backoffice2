import { z } from 'zod';

import { DEFAULT_WOO_API_BASE_URL } from './constants';
import { WooApiError } from './client';

const JwtLoginResponseSchema = z.object({
  token: z.string().min(1),
  user_email: z.string().email(),
  user_nicename: z.string().optional(),
  user_display_name: z.string().optional(),
});

export type JwtLoginResult = z.infer<typeof JwtLoginResponseSchema>;

function wpJsonBaseUrl(): string {
  const wooBase = (
    process.env.WOO_API_BASE_URL || DEFAULT_WOO_API_BASE_URL
  ).replace(/\/?$/, '/');
  // https://host/wp-json/wc/v3/ → https://host/wp-json/
  return wooBase.replace(/wc\/v3\/?$/, '');
}

/**
 * Authenticate an existing WordPress/Woo customer via the
 * JWT Authentication for WP REST API plugin (jwt-auth/v1).
 */
export async function loginWithPassword(
  usernameOrEmail: string,
  password: string
): Promise<JwtLoginResult> {
  const url = `${wpJsonBaseUrl()}jwt-auth/v1/token`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      username: usernameOrEmail.trim(),
      password,
    }),
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      typeof (body as { message: unknown }).message === 'string'
        ? stripHtml((body as { message: string }).message)
        : 'Innlogging feilet';

    throw new WooApiError(message, response.status, body);
  }

  const parsed = JwtLoginResponseSchema.safeParse(body);
  if (!parsed.success) {
    throw new WooApiError(
      'Uventet svar fra innloggingstjenesten',
      502,
      parsed.error.flatten()
    );
  }

  return parsed.data;
}

function stripHtml(value: string): string {
  return value
    .replace(/<[^>]+>/g, '')
    .replace(/^ERROR:\s*/i, '')
    .replace(/\s*Lost your password\??\s*$/i, '')
    .trim();
}
