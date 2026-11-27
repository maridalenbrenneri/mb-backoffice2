import { WooApiError, loginWithPassword } from '~/woo';
import { getCustomersRepository } from '~/woo';
import type { CustomerSession } from '~/utils/session.server';

export async function authenticateCustomer(
  usernameOrEmail: string,
  password: string
): Promise<CustomerSession> {
  const jwt = await loginWithPassword(usernameOrEmail, password);

  const customer = await getCustomersRepository().getByEmail(jwt.user_email);
  if (!customer) {
    throw new WooApiError(
      'Innlogging OK, men vi fant ingen kundekonto i nettbutikken for denne brukeren.',
      403
    );
  }

  const displayName =
    [customer.first_name, customer.last_name].filter(Boolean).join(' ') ||
    jwt.user_display_name ||
    customer.username;

  return {
    customerId: customer.id,
    email: customer.email,
    displayName,
  };
}
