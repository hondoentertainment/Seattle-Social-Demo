import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createCheckoutSession, verifyCheckoutSession } from './stripeService';

describe('stripeService', () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('createCheckoutSession throws when API fails', async () => {
    globalThis.fetch = vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({ error: 'Server error' }) } as Response));
    await expect(createCheckoutSession('monthly')).rejects.toThrow();
  });

  it('createCheckoutSession returns url when API succeeds', async () => {
    globalThis.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ url: 'https://checkout.stripe.com/xxx' }) } as Response));
    const result = await createCheckoutSession('monthly');
    expect(result.url).toBe('https://checkout.stripe.com/xxx');
  });

  it('verifyCheckoutSession throws when API fails', async () => {
    globalThis.fetch = vi.fn(() => Promise.resolve({ ok: false, json: () => Promise.resolve({ error: 'Invalid session' }) } as Response));
    await expect(verifyCheckoutSession('cs_xxx')).rejects.toThrow();
  });

  it('verifyCheckoutSession returns paid and plan when API succeeds', async () => {
    globalThis.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ paid: true, plan: 'annual' }) } as Response));
    const result = await verifyCheckoutSession('cs_xxx');
    expect(result.paid).toBe(true);
    expect(result.plan).toBe('annual');
  });
});
