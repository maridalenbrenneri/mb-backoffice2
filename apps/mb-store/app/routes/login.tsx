import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from '@remix-run/node';
import { json, redirect } from '@remix-run/node';
import {
  Form,
  Link,
  useActionData,
  useNavigation,
  useSearchParams,
} from '@remix-run/react';

import { SiteHeader } from '~/components/SiteHeader';
import { authenticateCustomer } from '~/services/auth.server';
import {
  createCustomerSession,
  getCustomerSession,
} from '~/utils/session.server';
import { WooApiError } from '~/woo';

export const meta: MetaFunction = () => [
  { title: 'Logg inn | Maridalen Brenneri' },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const customer = await getCustomerSession(request);
  if (customer) {
    throw redirect('/profile');
  }
  return json({ ok: true });
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const username = String(formData.get('username') || '').trim();
  const password = String(formData.get('password') || '');
  const redirectTo = safeRedirect(
    String(formData.get('redirectTo') || '/profile')
  );

  if (!username || !password) {
    return json(
      { error: 'Fyll inn e-post/brukernavn og passord.' },
      { status: 400 }
    );
  }

  try {
    const customer = await authenticateCustomer(username, password);
    return createCustomerSession(customer, redirectTo);
  } catch (error) {
    const message =
      error instanceof WooApiError
        ? error.message
        : 'Innlogging feilet. Prøv igjen.';
    console.error('Login failed', error);
    return json({ error: message }, { status: 401 });
  }
}

function safeRedirect(to: string): string {
  if (!to.startsWith('/') || to.startsWith('//')) return '/profile';
  return to;
}

export default function LoginPage() {
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirectTo') || '/profile';
  const isSubmitting = navigation.state === 'submitting';

  return (
    <main className="page page--narrow">
      <SiteHeader />

      <section className="auth-card">
        <h1>Logg inn</h1>
        <p className="auth-card__lead">
          Bruk samme e-post/brukernavn og passord som i nettbutikken på
          maridalenbrenneri.no.
        </p>

        {actionData?.error ? (
          <p className="form-error" role="alert">
            {actionData.error}
          </p>
        ) : null}

        <Form method="post" className="auth-form">
          <input type="hidden" name="redirectTo" value={redirectTo} />

          <label className="field">
            <span>E-post eller brukernavn</span>
            <input
              type="text"
              name="username"
              autoComplete="username"
              required
            />
          </label>

          <label className="field">
            <span>Passord</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>

          <button type="submit" className="button" disabled={isSubmitting}>
            {isSubmitting ? 'Logger inn…' : 'Logg inn'}
          </button>
        </Form>

        <p className="auth-card__footer">
          <Link to="/">← Tilbake til butikken</Link>
        </p>
      </section>
    </main>
  );
}
