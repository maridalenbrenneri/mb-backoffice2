import type { LoaderFunctionArgs, MetaFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import { useLoaderData } from '@remix-run/react';

import { SiteHeader } from '~/components/SiteHeader';
import { formatPrice } from '~/utils/product-display';
import { requireCustomerSession } from '~/utils/session.server';
import {
  WooApiError,
  getCustomersRepository,
  getOrdersRepository,
  getSubscriptionsRepository,
  type WooSubscription,
} from '~/woo';

export const meta: MetaFunction = () => [
  { title: 'Min side | Maridalen Brenneri' },
];

const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: 'Avventer',
  processing: 'Behandles',
  'on-hold': 'På vent',
  completed: 'Fullført',
  cancelled: 'Kansellert',
  refunded: 'Refundert',
  failed: 'Feilet',
};

const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  active: 'Aktiv',
  'on-hold': 'På vent',
  pending: 'Avventer',
  cancelled: 'Kansellert',
  'pending-cancel': 'Avsluttes',
  expired: 'Utløpt',
};

const BILLING_PERIOD_LABELS: Record<string, string> = {
  day: 'dag',
  week: 'uke',
  month: 'måned',
  year: 'år',
};

function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('nb-NO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatDateOnly(iso: string | null | undefined): string | null {
  if (!iso || iso.startsWith('0000')) return null;
  // Woo often returns GMT without Z; treat as UTC.
  const normalized = /Z|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : `${iso}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('nb-NO', { dateStyle: 'medium' }).format(
    date
  );
}

function formatBillingInterval(subscription: WooSubscription): string | null {
  const periodKey = subscription.billing_period;
  if (!periodKey) return null;
  const period =
    BILLING_PERIOD_LABELS[periodKey] || periodKey;
  const interval = Number(subscription.billing_interval || 1);
  if (interval === 1) return `Hver ${period}`;
  return `Hver ${interval}. ${period}`;
}

function formatAddress(parts: {
  first_name?: string;
  last_name?: string;
  address_1?: string;
  address_2?: string | null;
  postcode?: string;
  city?: string;
  phone?: string | null;
  email?: string;
}): string[] {
  const lines: string[] = [];
  const name = [parts.first_name, parts.last_name].filter(Boolean).join(' ');
  if (name) lines.push(name);
  if (parts.address_1) lines.push(parts.address_1);
  if (parts.address_2) lines.push(parts.address_2);
  const cityLine = [parts.postcode, parts.city].filter(Boolean).join(' ');
  if (cityLine) lines.push(cityLine);
  if (parts.phone) lines.push(parts.phone);
  if (parts.email) lines.push(parts.email);
  return lines;
}

export async function loader({ request }: LoaderFunctionArgs) {
  const session = await requireCustomerSession(request);

  try {
    const [customer, ordersResult, subscriptionsResult] = await Promise.all([
      getCustomersRepository().getById(session.customerId),
      getOrdersRepository().listByCustomer({
        customerId: session.customerId,
        perPage: 20,
      }),
      getSubscriptionsRepository().listByCustomer({
        customerId: session.customerId,
        perPage: 20,
      }),
    ]);

    if (!customer) {
      throw json('Fant ikke kundekontoen.', { status: 404 });
    }

    return json({
      session,
      customer,
      orders: ordersResult.orders,
      orderTotal: ordersResult.total,
      subscriptions: subscriptionsResult.subscriptions,
      subscriptionTotal: subscriptionsResult.total,
      error: null as string | null,
    });
  } catch (error) {
    if (error instanceof Response) throw error;

    const message =
      error instanceof WooApiError
        ? error.message
        : error instanceof Error
          ? error.message
          : 'Kunne ikke laste profilen';

    console.error('Failed to load profile', error);

    return json({
      session,
      customer: null,
      orders: [],
      orderTotal: 0,
      subscriptions: [],
      subscriptionTotal: 0,
      error: message,
    });
  }
}

export default function ProfilePage() {
  const {
    session,
    customer,
    orders,
    orderTotal,
    subscriptions,
    subscriptionTotal,
    error,
  } = useLoaderData<typeof loader>();

  return (
    <main className="page">
      <SiteHeader lead={`Hei ${session.displayName} — her er kontoen din.`} />

      {error || !customer ? (
        <section className="state-box state-box--error">
          <h2>Kunne ikke laste profilen</h2>
          <p>{error || 'Ukjent feil'}</p>
        </section>
      ) : (
        <div className="profile-layout">
          <section className="profile-panel">
            <h2>Kontaktinfo</h2>
            <dl className="info-list">
              <div>
                <dt>Navn</dt>
                <dd>
                  {[customer.first_name, customer.last_name]
                    .filter(Boolean)
                    .join(' ') || '—'}
                </dd>
              </div>
              <div>
                <dt>E-post</dt>
                <dd>{customer.email}</dd>
              </div>
              <div>
                <dt>Telefon</dt>
                <dd>{customer.billing.phone || '—'}</dd>
              </div>
              <div>
                <dt>Brukernavn</dt>
                <dd>{customer.username}</dd>
              </div>
            </dl>

            <h3>Fakturaadresse</h3>
            <AddressBlock lines={formatAddress(customer.billing)} />

            <h3>Leveringsadresse</h3>
            <AddressBlock lines={formatAddress(customer.shipping)} />
          </section>

          <div className="profile-main">
            <section className="profile-panel profile-panel--wide">
              <div className="profile-panel__heading">
                <h2>Abonnementer</h2>
                <p className="catalog-count">
                  {subscriptionTotal === 1
                    ? '1 abonnement'
                    : `${subscriptionTotal} abonnementer`}
                </p>
              </div>

              {subscriptions.length === 0 ? (
                <p className="muted">Du har ingen abonnementer.</p>
              ) : (
                <ul className="order-list">
                  {subscriptions.map((subscription) => {
                    const total = formatPrice(subscription.total);
                    const statusLabel =
                      SUBSCRIPTION_STATUS_LABELS[subscription.status] ||
                      subscription.status;
                    const interval = formatBillingInterval(subscription);
                    const nextPayment = formatDateOnly(
                      subscription.next_payment_date_gmt
                    );
                    const started = formatDateOnly(
                      subscription.start_date_gmt
                    );

                    return (
                      <li key={subscription.id} className="order-card">
                        <div className="order-card__top">
                          <div>
                            <p className="order-card__number">
                              Abonnement #
                              {subscription.number || subscription.id}
                            </p>
                            {started ? (
                              <p className="order-card__date">
                                Startet {started}
                              </p>
                            ) : null}
                          </div>
                          <div className="order-card__right">
                            <p className="order-card__status">{statusLabel}</p>
                            {total ? (
                              <p className="order-card__total">{total}</p>
                            ) : null}
                          </div>
                        </div>

                        <ul className="order-card__items">
                          {subscription.line_items.map((item) => (
                            <li key={item.id}>
                              {item.quantity}× {item.name}
                            </li>
                          ))}
                        </ul>

                        {interval ? (
                          <p className="order-card__payment">{interval}</p>
                        ) : null}
                        {nextPayment ? (
                          <p className="order-card__payment">
                            Neste trekk: {nextPayment}
                          </p>
                        ) : null}
                        {subscription.payment_method_title ? (
                          <p className="order-card__payment">
                            Betaling: {subscription.payment_method_title}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="profile-panel profile-panel--wide">
              <div className="profile-panel__heading">
                <h2>Ordrer</h2>
                <p className="catalog-count">
                  {orderTotal === 1 ? '1 ordre' : `${orderTotal} ordrer`}
                </p>
              </div>

              {orders.length === 0 ? (
                <p className="muted">Du har ingen ordrer ennå.</p>
              ) : (
                <ul className="order-list">
                  {orders.map((order) => {
                    const total = formatPrice(order.total);
                    const statusLabel =
                      ORDER_STATUS_LABELS[order.status] || order.status;

                    return (
                      <li key={order.id} className="order-card">
                        <div className="order-card__top">
                          <div>
                            <p className="order-card__number">
                              Ordre #{order.number}
                            </p>
                            <p className="order-card__date">
                              {formatOrderDate(order.date_created)}
                            </p>
                          </div>
                          <div className="order-card__right">
                            <p className="order-card__status">{statusLabel}</p>
                            {total ? (
                              <p className="order-card__total">{total}</p>
                            ) : null}
                          </div>
                        </div>

                        <ul className="order-card__items">
                          {order.line_items.map((item) => (
                            <li key={item.id}>
                              {item.quantity}× {item.name}
                            </li>
                          ))}
                        </ul>

                        {order.payment_method_title ? (
                          <p className="order-card__payment">
                            Betaling: {order.payment_method_title}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </main>
  );
}

function AddressBlock({ lines }: { lines: string[] }) {
  if (lines.length === 0) {
    return <p className="muted">Ikke oppgitt</p>;
  }

  return (
    <p className="address-block">
      {lines.map((line) => (
        <span key={line}>
          {line}
          <br />
        </span>
      ))}
    </p>
  );
}
