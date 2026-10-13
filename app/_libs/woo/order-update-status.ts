import { WOO_API_BASE_URL } from './constants';

export default async function orderUpdateStatus(
  wooOrderId: number,
  status: 'processing' | 'completed' | 'cancelled'
) {
  if (process.env.WOO_ALLOW_UPDATE !== 'true') {
    return { error: 'Woo Update not enabled' };
  }

  const url = `${WOO_API_BASE_URL}orders/${wooOrderId}?${process.env.WOO_SECRET_PARAM}`;

  console.debug(
    `UPDATING ORDER ${wooOrderId} IN WOO, SETTING STATUS TO ${status}`
  );

  const data = {
    status,
  };

  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(data),
  });

  const contentType = response.headers.get('content-type') || '';
  const body = await response.text();
  const preview = body.slice(0, 200).replace(/\s+/g, ' ').trim();

  if (!contentType.includes('application/json') || body.trimStart().startsWith('<')) {
    return {
      error: `Woo Update failed: non-JSON response. ${response.status} ${response.statusText}. content-type=${contentType}. body=${preview}`,
    };
  }

  let json: { message?: string; id?: number; status?: string };
  try {
    json = JSON.parse(body);
  } catch (err) {
    return {
      error: `Woo Update failed: JSON parse error. body=${preview}. ${
        err instanceof Error ? err.message : 'Unknown error'
      }`,
    };
  }

  if (response.status !== 200) {
    return {
      error: `Woo Update failed: ${json.message || preview}`,
    };
  }

  return { orderId: json.id, orderStatus: json.status };
}
