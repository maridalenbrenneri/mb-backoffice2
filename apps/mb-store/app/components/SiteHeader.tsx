import { Form, Link, useRouteLoaderData } from '@remix-run/react';

import type { loader as rootLoader } from '~/root';

type SiteHeaderProps = {
  lead?: string;
  /** Override root session when the page already loaded the customer. */
  customer?: { displayName: string } | null;
};

export function SiteHeader({ lead, customer }: SiteHeaderProps) {
  const rootData = useRouteLoaderData<typeof rootLoader>('root');
  const resolved =
    customer === undefined ? rootData?.customer ?? null : customer;

  return (
    <header className="site-header">
      <div className="site-header__row">
        <Link to="/" className="brand brand--link" prefetch="intent">
          Maridalen Brenneri
        </Link>
        <nav className="site-nav" aria-label="Hovedmeny">
          <Link to="/" prefetch="intent">
            Butikk
          </Link>
          {resolved ? (
            <>
              <Link to="/profile" prefetch="intent">
                Min side
              </Link>
              <Form method="post" action="/logout">
                <button type="submit" className="link-button">
                  Logg ut
                </button>
              </Form>
            </>
          ) : (
            <Link to="/login" prefetch="intent">
              Logg inn
            </Link>
          )}
        </nav>
      </div>
      {lead ? <p className="site-header__lead">{lead}</p> : null}
    </header>
  );
}
