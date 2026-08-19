const BASE_URL = 'https://api.paystack.co';

function getSecretKey() {
  return process.env.PAYSTACK_SECRET_KEY;
}

function buildCallbackUrl() {
  if (!process.env.CLIENT_URL) {
    return undefined;
  }

  return `${process.env.CLIENT_URL.replace(/\/$/, '')}/payment/verify.html`;
}

async function parsePaystackResponse(response) {
  const payload = await response.json().catch(() => null);

  if (!response.ok || payload?.status === false) {
    const error = new Error(payload?.message || 'Paystack request failed');
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

async function initializePayment(email, amount, reference, metadata = {}) {
  const secretKey = getSecretKey();

  if (!secretKey) {
    throw new Error('PAYSTACK_SECRET_KEY is not configured');
  }

  const body = {
    email,
    amount: Math.round(Number(amount) * 100),
    reference,
    metadata,
  };

  const callbackUrl = buildCallbackUrl();
  if (callbackUrl) {
    body.callback_url = callbackUrl;
  }

  const response = await fetch(`${BASE_URL}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  return parsePaystackResponse(response);
}

async function verifyPayment(reference) {
  const secretKey = getSecretKey();

  if (!secretKey) {
    throw new Error('PAYSTACK_SECRET_KEY is not configured');
  }

  const response = await fetch(`${BASE_URL}/transaction/verify/${reference}`, {
    headers: {
      Authorization: `Bearer ${secretKey}`,
    },
  });

  return parsePaystackResponse(response);
}

module.exports = {
  initializePayment,
  verifyPayment,
};
