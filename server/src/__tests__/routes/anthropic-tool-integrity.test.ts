import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import type { Express } from 'express';

const { routeRequest } = vi.hoisted(() => ({ routeRequest: vi.fn() }));
vi.mock('../../services/router.js', async importOriginal => ({
  ...await importOriginal<typeof import('../../services/router.js')>(), routeRequest,
}));

import { createApp } from '../../app.js';
import { initDb, getDb, getUnifiedApiKey, setSetting } from '../../db/index.js';
import { REASONING_HOLD_MAX_MS } from '../../lib/fallback-loop.js';

const WRITE = {
  name: 'Write', input_schema: {
    type: 'object', required: ['file_path', 'content'],
    properties: { file_path: { type: 'string' }, content: { type: 'string' } },
  },
};
const GOOD = JSON.stringify({ file_path: '/tmp/index.html', content: '<!doctype html><h1>Verified</h1>' });
const MISSING = JSON.stringify({ file_path: '/tmp/index.html' });
const call = (args: string, name = 'Write', id = 'write_1') => ({ id, type: 'function', function: { name, arguments: args } });
const chunk = (delta: any, finish_reason: string | null = null) => ({ choices: [{ index: 0, delta, finish_reason }] });

function provider(args: string, finish = 'tool_calls', prefix = '') {
  return {
    chatCompletion: vi.fn(async () => ({
      choices: [{ message: { role: 'assistant', content: prefix || null, tool_calls: [call(args)] }, finish_reason: finish }],
      usage: { prompt_tokens: 100, completion_tokens: finish === 'length' ? 4096 : 200 },
    })),
    streamChatCompletion: vi.fn(async function* () {
      if (prefix) yield chunk({ content: prefix });
      yield chunk({ tool_calls: [{ ...call(args), index: 0 }] });
      yield { ...chunk({}, finish), usage: { prompt_tokens: 100, completion_tokens: finish === 'length' ? 4096 : 200 } };
    }),
  };
}

function chain(...providers: ReturnType<typeof provider>[]) {
  let next = 0;
  routeRequest.mockImplementation(() => {
    const n = next++;
    if (!providers[n]) throw Object.assign(new Error('All models exhausted'), { status: 429 });
    return {
      provider: providers[n], platform: 'groq', modelId: `fixture-${n}`, modelDbId: 99000 + n,
      apiKey: 'fixture-key', keyId: 99000 + n, displayName: `Fixture ${n}`, rpdLimit: null, tpdLimit: null,
    };
  });
}

async function post(app: Express, key: string, stream: boolean, extra = {}) {
  const server = app.listen(0, '127.0.0.1');
  if (!server.listening) await new Promise<void>(resolve => server.once('listening', resolve));
  try {
    const address = server.address() as { port: number };
    const res = await fetch(`http://127.0.0.1:${address.port}/v1/messages`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': key },
      body: JSON.stringify({ model: 'auto', max_tokens: 4096, stream,
        messages: [{ role: 'user', content: 'Create the HTML file.' }], tools: [WRITE], ...extra }),
    });
    const text = await res.text();
    const events = [...text.matchAll(/^data: (.+)$/gm)].map(m => JSON.parse(m[1]));
    return { status: res.status, text, events, json: stream ? null : JSON.parse(text) };
  } finally { server.close(); }
}

describe('Anthropic executable tool integrity is enforced for every session', () => {
  let app: Express;
  let key: string;
  beforeAll(() => {
    process.env.ENCRYPTION_KEY = '0'.repeat(64);
    initDb(':memory:'); app = createApp(); key = getUnifiedApiKey();
  });
  beforeEach(() => {
    routeRequest.mockReset();
    getDb().prepare('DELETE FROM requests').run();
    getDb().prepare('DELETE FROM rate_limit_cooldowns').run();
    // The fix must work without a per-machine setting or session prompt.
    setSetting('validate_tool_arguments', '0');
  });
  afterEach(() => { vi.restoreAllMocks(); });

  for (const stream of [false, true]) {
    it(`rejects missing content and serves the next model (stream=${stream})`, async () => {
      const bad = provider(MISSING), good = provider(GOOD);
      chain(bad, good);
      const result = await post(app, key, stream);
      expect(result.status).toBe(200);
      expect(routeRequest).toHaveBeenCalledTimes(2);
      expect(routeRequest.mock.calls[1][5]).toContain(99000);
      expect(result.text).toContain('Verified');
      const errors = getDb().prepare("SELECT status,error FROM requests WHERE model_id='fixture-0'").all() as any[];
      expect(errors.some(row => row.status === 'error' && row.error.includes('missing required parameter(s): content'))).toBe(true);
      expect(errors.some(row => row.status === 'success')).toBe(false);
      if (stream) {
        expect(result.events.filter(e => e.type === 'message_start')).toHaveLength(1);
        expect(result.events.find(e => e.type === 'message_start').message.model).toBe('fixture-1');
      } else expect(result.json.content.find((b: any) => b.type === 'tool_use').input.content).toContain('Verified');
    });

    it(`blocks truncated JSON instead of emitting an empty input (stream=${stream})`, async () => {
      chain(provider('{"file_path":"/tmp/index.html","content":"unfinished', 'length'), provider(GOOD));
      const result = await post(app, key, stream);
      expect(routeRequest).toHaveBeenCalledTimes(2);
      expect(result.text).toContain('Verified');
      expect(result.text).not.toContain('unfinished');
    });

    it(`blocks complete JSON when the provider reports truncation (stream=${stream})`, async () => {
      chain(provider(GOOD, 'length'), provider(GOOD));
      await post(app, key, stream);
      expect(routeRequest).toHaveBeenCalledTimes(2);
    });

    it(`reports exhaustion as tool failure, never quota or a successful Write (stream=${stream})`, async () => {
      chain(provider(MISSING));
      const result = await post(app, key, stream);
      expect(result.status).toBe(502);
      expect(result.text).toContain('content');
      expect(result.text).not.toContain('rate_limit_error');
      expect(result.text).not.toContain('"type":"tool_use"');
    });
  }

  it('holds prose before Write so a bad call can still fail over', async () => {
    chain(provider(MISSING, 'tool_calls', 'DISCARD_FIRST_ATTEMPT'), provider(GOOD, 'tool_calls', 'Winner'));
    const result = await post(app, key, true);
    expect(routeRequest).toHaveBeenCalledTimes(2);
    expect(result.text).not.toContain('DISCARD_FIRST_ATTEMPT');
    expect(result.text).toContain('Winner');
    expect(result.events.filter(e => e.type === 'message_start')).toHaveLength(1);
  });

  it('long reasoning does not commit an invalid tool turn before validation', async () => {
    const bad = provider(MISSING);
    let tick = 0;
    const realNow = Date.now.bind(Date);
    vi.spyOn(Date, 'now').mockImplementation(() => realNow() + tick);
    bad.streamChatCompletion.mockImplementation(async function* () {
      tick += REASONING_HOLD_MAX_MS + 1;
      yield chunk({ reasoning_content: 'DISCARD_TEST_REASONING' });
      yield chunk({ tool_calls: [{ ...call(MISSING), index: 0 }] });
      yield chunk({}, 'tool_calls');
    });
    chain(bad, provider(GOOD));
    const result = await post(app, key, true);
    expect(routeRequest).toHaveBeenCalledTimes(2);
    expect(result.text).not.toContain('DISCARD_TEST_REASONING');
    expect(result.text).toContain('Verified');
  });

  it('does not execute a good sibling when another call is malformed', async () => {
    const bad = provider(GOOD);
    bad.streamChatCompletion.mockImplementation(async function* () {
      yield chunk({ tool_calls: [{ ...call(GOOD, 'Write', 'discard_good'), index: 0 },
        { ...call('{"file_path":', 'Write', 'bad'), index: 1 }] });
      yield chunk({}, 'tool_calls');
    });
    chain(bad, provider(GOOD));
    const result = await post(app, key, true);
    expect(routeRequest).toHaveBeenCalledTimes(2);
    expect(result.text).not.toContain('discard_good');
    expect(result.events.filter(e => e.type === 'content_block_start' && e.content_block.type === 'tool_use')).toHaveLength(1);
  });

  it('preserves a complete large Write exactly, without filling or truncating content', async () => {
    const content = '<!doctype html>\n' + '<p>complete content</p>\n'.repeat(1000);
    chain(provider(JSON.stringify({ file_path: '/tmp/large.html', content })));
    const result = await post(app, key, true, { max_tokens: 8192 });
    const args = result.events.filter(e => e.type === 'content_block_delta' && e.delta.type === 'input_json_delta')
      .map(e => e.delta.partial_json).join('');
    expect(JSON.parse(args).content).toBe(content);
    expect(routeRequest).toHaveBeenCalledTimes(1);
  });

  it('leaves text-only length stops resumable as max_tokens', async () => {
    const plain = provider(GOOD);
    plain.streamChatCompletion.mockImplementation(async function* () {
      yield chunk({ content: 'A partial explanation' });
      yield chunk({}, 'length');
    });
    chain(plain);
    const result = await post(app, key, true);
    expect(result.events.find(e => e.type === 'message_delta').delta.stop_reason).toBe('max_tokens');
    expect(routeRequest).toHaveBeenCalledTimes(1);
  });
});
