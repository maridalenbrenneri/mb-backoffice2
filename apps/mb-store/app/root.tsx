import type { LinksFunction, LoaderFunctionArgs, MetaFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useRouteError,
} from '@remix-run/react';

import stylesheet from '~/styles/store.css';
import { getCustomerSession } from '~/utils/session.server';

export const links: LinksFunction = () => [
  { rel: 'stylesheet', href: stylesheet },
];

export const meta: MetaFunction = () => [
  { title: 'Maridalen Brenneri' },
  {
    name: 'description',
    content: 'Spesialkaffe fra Maridalen Brenneri',
  },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const customer = await getCustomerSession(request);
  return json({ customer });
}

export default function App() {
  return (
    <html lang="nb">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        <Outlet />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();

  let title = 'Noe gikk galt';
  let message = 'Prøv igjen senere.';

  if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? 'Ikke funnet' : `Feil ${error.status}`;
    message =
      typeof error.data === 'string'
        ? error.data
        : error.statusText || message;
  } else if (error instanceof Error) {
    message = error.message;
  }

  return (
    <html lang="nb">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
        <title>{title}</title>
      </head>
      <body>
        <main className="page">
          <header className="site-header">
            <p className="brand">Maridalen Brenneri</p>
          </header>
          <section className="state-box">
            <h1>{title}</h1>
            <p>{message}</p>
          </section>
        </main>
        <Scripts />
      </body>
    </html>
  );
}
