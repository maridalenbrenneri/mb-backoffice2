import {
  WOO_PRODUCT_STOCK_STATUS_INSTOCK,
  WOO_PRODUCT_STOCK_STATUS_ONBACKORDER,
} from '~/woo';

export function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCharCode(Number(code))
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCharCode(parseInt(code, 16))
    )
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

export function formatPrice(price: string): string | null {
  if (!price) return null;
  const amount = Number(price);
  if (Number.isNaN(amount)) return null;
  return new Intl.NumberFormat('nb-NO', {
    style: 'currency',
    currency: 'NOK',
  }).format(amount);
}

export function stockLabel(
  stockStatus: string
): { text: string; className: string } {
  if (stockStatus === WOO_PRODUCT_STOCK_STATUS_INSTOCK) {
    return { text: 'På lager', className: 'stock stock--in' };
  }
  if (stockStatus === WOO_PRODUCT_STOCK_STATUS_ONBACKORDER) {
    return { text: 'Bestillingsvare', className: 'stock stock--backorder' };
  }
  return { text: 'Utsolgt', className: 'stock stock--out' };
}
