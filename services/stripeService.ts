/**
 * Client-side Stripe checkout: create session and redirect to Stripe Checkout.
 */

const getApiBase = () => {
  const base = import.meta.env.VITE_API_URL;
  if (base) return base.replace(/\/$/, '');
  return window.location.origin;
};

export type Plan = 'monthly' | 'annual';

export async function createCheckoutSession(plan: Plan, uid?: string): Promise<{ url: string }> {
  const res = await fetch(`${getApiBase()}/api/create-checkout-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan, uid: uid || '' }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Checkout failed: ${res.status}`);
  }
  return res.json();
}

export async function verifyCheckoutSession(sessionId: string): Promise<{ paid: boolean; plan?: string }> {
  const res = await fetch(
    `${getApiBase()}/api/verify-checkout-session?session_id=${encodeURIComponent(sessionId)}`
  );
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Verification failed');
  }
  return res.json();
}
