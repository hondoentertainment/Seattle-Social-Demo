// @vitest-environment node
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const handlers = ['.', 'cron'].flatMap((dir) =>
  readdirSync(path.join(__dirname, dir)).filter((f) => f.endsWith('.js') && f !== 'lib.js').map((f) => `./${dir === '.' ? '' : 'cron/'}${f}`)
);

function call(file: string, req: Record<string, unknown>) {
  const res = {
    statusCode: 200, body: undefined as unknown,
    setHeader() { return this; },
    status(code: number) { this.statusCode = code; return this; },
    json(body: unknown) { this.body = body; return this; },
    send(body: unknown) { this.body = body; return this; },
    end() { return this; },
  };
  return require(file)({ headers: {}, query: {}, socket: {}, ...req }, res).then(() => res);
}

describe('server functions', () => {
  afterEach(() => { delete process.env.CRON_SECRET; });

  it.each(handlers)('%s loads the way the host loads it', (file) => {
    expect(typeof require(file)).toBe('function');
  });
  it('does not let strangers send notifications', async () => {
    process.env.CRON_SECRET = 'secret';
    const body = { subscription: { endpoint: 'https://push.example/1' } };
    expect((await call('./send-push.js', { method: 'POST', body })).statusCode).toBe(401);
  });
  it.each(['update-fomo', 'send-reminders', 'send-friend-activity', 'send-fomo-alerts', 'import-events'])('cron %s needs the secret', async (name) => {
    expect((await call(`./cron/${name}.js`, { method: 'GET' })).statusCode).toBe(401);
  });
  it('does not claim to save a subscription when it cannot', async () => {
    const res = await call('./push-subscribe.js', { method: 'POST', body: { subscription: { endpoint: 'x' }, uid: 'someone-else' } });
    expect(res.statusCode).toBe(503);
  });
});
