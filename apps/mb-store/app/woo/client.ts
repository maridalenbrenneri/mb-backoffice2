import {
  DEFAULT_WOO_API_BASE_URL,
  WOO_API_DEFAULT_PER_PAGE,
} from './constants';

export class WooApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = 'WooApiError';
    this.status = status;
    this.body = body;
  }
}

export type WooQuery = Record<
  string,
  string | number | boolean | undefined | null
>;

export type WooListMeta = {
  total: number;
  totalPages: number;
};

export type WooResponse<T> = {
  data: T;
  meta: WooListMeta;
};

type WooClientConfig = {
  baseUrl: string;
  consumerKey: string;
  consumerSecret: string;
};

function readConfig(): WooClientConfig {
  const baseUrl = (
    process.env.WOO_API_BASE_URL || DEFAULT_WOO_API_BASE_URL
  ).replace(/\/?$/, '/');
  const consumerKey = process.env.WOO_CONSUMER_KEY;
  const consumerSecret = process.env.WOO_CONSUMER_SECRET;

  if (!consumerKey || !consumerSecret) {
    throw new WooApiError(
      'Missing WOO_CONSUMER_KEY or WOO_CONSUMER_SECRET. Copy apps/mb-store/.env.example to .env and fill in credentials.',
      500
    );
  }

  return { baseUrl, consumerKey, consumerSecret };
}

function buildUrl(baseUrl: string, path: string, query?: WooQuery): string {
  const normalizedPath = path.replace(/^\//, '');
  const url = new URL(normalizedPath, baseUrl);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

function authHeader(consumerKey: string, consumerSecret: string): string {
  const token = Buffer.from(`${consumerKey}:${consumerSecret}`).toString(
    'base64'
  );
  return `Basic ${token}`;
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function listMetaFromHeaders(headers: Headers): WooListMeta {
  return {
    total: Number(headers.get('x-wp-total') || 0),
    totalPages: Number(headers.get('x-wp-totalpages') || 0),
  };
}

export class WooClient {
  private readonly config: WooClientConfig;

  constructor(config?: Partial<WooClientConfig>) {
    const envConfig = readConfig();
    this.config = {
      baseUrl: config?.baseUrl ?? envConfig.baseUrl,
      consumerKey: config?.consumerKey ?? envConfig.consumerKey,
      consumerSecret: config?.consumerSecret ?? envConfig.consumerSecret,
    };
  }

  async get<T>(path: string, query?: WooQuery): Promise<WooResponse<T>> {
    return this.request<T>('GET', path, { query });
  }

  async post<T>(
    path: string,
    body?: unknown,
    query?: WooQuery
  ): Promise<WooResponse<T>> {
    return this.request<T>('POST', path, { query, body });
  }

  async put<T>(
    path: string,
    body?: unknown,
    query?: WooQuery
  ): Promise<WooResponse<T>> {
    return this.request<T>('PUT', path, { query, body });
  }

  async delete<T>(path: string, query?: WooQuery): Promise<WooResponse<T>> {
    return this.request<T>('DELETE', path, { query });
  }

  private async request<T>(
    method: string,
    path: string,
    options: { query?: WooQuery; body?: unknown } = {}
  ): Promise<WooResponse<T>> {
    const url = buildUrl(this.config.baseUrl, path, options.query);

    const headers: Record<string, string> = {
      Accept: 'application/json',
      Authorization: authHeader(
        this.config.consumerKey,
        this.config.consumerSecret
      ),
    };

    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
      method,
      headers,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });

    const data = await parseBody(response);

    if (!response.ok) {
      const message =
        typeof data === 'object' &&
        data !== null &&
        'message' in data &&
        typeof (data as { message: unknown }).message === 'string'
          ? (data as { message: string }).message
          : `Woo API ${method} ${path} failed with ${response.status}`;

      throw new WooApiError(message, response.status, data);
    }

    return {
      data: data as T,
      meta: listMetaFromHeaders(response.headers),
    };
  }
}

let sharedClient: WooClient | null = null;

/** Shared client for repositories. Credentials are read from env. */
export function getWooClient(): WooClient {
  if (!sharedClient) {
    sharedClient = new WooClient();
  }
  return sharedClient;
}

export { WOO_API_DEFAULT_PER_PAGE };
