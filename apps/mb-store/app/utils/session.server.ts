import { createCookieSessionStorage, redirect } from '@remix-run/node';

export type CustomerSession = {
  customerId: number;
  email: string;
  displayName: string;
};

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  throw new Error(
    'SESSION_SECRET must be set. Copy apps/mb-store/.env.example to .env.'
  );
}

const { getSession, commitSession, destroySession } =
  createCookieSessionStorage({
    cookie: {
      name: '__mb_store_session',
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      secrets: [sessionSecret],
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 30, // 30 days
    },
  });

export function getUserSession(request: Request) {
  return getSession(request.headers.get('Cookie'));
}

export async function getCustomerSession(
  request: Request
): Promise<CustomerSession | null> {
  const session = await getUserSession(request);
  const customerId = session.get('customerId');
  const email = session.get('email');
  const displayName = session.get('displayName');

  if (
    typeof customerId !== 'number' ||
    typeof email !== 'string' ||
    typeof displayName !== 'string'
  ) {
    return null;
  }

  return { customerId, email, displayName };
}

export async function requireCustomerSession(
  request: Request
): Promise<CustomerSession> {
  const customer = await getCustomerSession(request);
  if (!customer) {
    const url = new URL(request.url);
    const redirectTo = `${url.pathname}${url.search}`;
    throw redirect(`/login?redirectTo=${encodeURIComponent(redirectTo)}`);
  }
  return customer;
}

export async function createCustomerSession(
  customer: CustomerSession,
  redirectTo: string
) {
  const session = await getSession();
  session.set('customerId', customer.customerId);
  session.set('email', customer.email);
  session.set('displayName', customer.displayName);

  return redirect(redirectTo, {
    headers: {
      'Set-Cookie': await commitSession(session),
    },
  });
}

export async function logout(request: Request) {
  const session = await getUserSession(request);
  return redirect('/', {
    headers: {
      'Set-Cookie': await destroySession(session),
    },
  });
}
