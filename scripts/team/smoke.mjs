// CI-only: run in a disposable clone after setup --no-start --no-register.
// Never run against an install with user data.
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { ROOT, sleep } from './core.mjs';

if (process.env.FREELLM_SMOKE_DISPOSABLE !== '1') throw new Error('Only for a disposable CI clone: FREELLM_SMOKE_DISPOSABLE=1');
const db = path.join(ROOT, 'server/data/freeapi.db');
if (fs.existsSync(db)) throw new Error('Refusing to test over an existing database.');
const file = path.join(ROOT, '.env');
const original = fs.readFileSync(file, 'utf8');
if (/FREEAPI_DB_PATH\s*=/.test(original)) throw new Error('Refusing an external database path.');
const listener = net.createServer();
await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
const port = listener.address().port;
await new Promise(resolve => listener.close(resolve));
fs.writeFileSync(file, original.replace(/^PORT=.*$/m, `PORT=${port}`));
const beforeHash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
let pid;
try {
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = spawnSync(process.execPath, [path.join(ROOT, 'scripts/freellm.mjs'), '--check'],
      { cwd: osTemporaryWorkingDirectory(), encoding: 'utf8', timeout: 120000 });
    assert.equal(result.status, 0, result.stderr);
    const check = JSON.parse(result.stdout);
    assert.equal(check.gateway_check, 'ok');
    assert.equal(check.gateway, `http://127.0.0.1:${port}`);
    assert.equal(check.model, 'auto');
    assert.equal(check.max_output_tokens, 4096);
    assert.equal(typeof check.routing_ready, 'boolean');
    if (!check.routing_ready) {
      assert.equal(check.context_tokens, null);
      assert.match(check.next_step, /dashboard/);
    }
    const currentPid = JSON.parse(fs.readFileSync(path.join(ROOT, '.freellm/gateway.json'), 'utf8')).pid;
    if (attempt === 0) pid = currentPid;
    else assert.equal(currentPid, pid, 'second launch must reuse gateway');
  }
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), beforeHash);
  assert.equal(fs.existsSync(db), true);
  console.log('PASS: clean database, auto-start, authenticated catalog, second launch reuse, env unchanged.');
} finally {
  if (!pid) {
    try { pid = JSON.parse(fs.readFileSync(path.join(ROOT, '.freellm/gateway.json'), 'utf8')).pid; } catch {}
  }
  if (pid) {
    try { process.kill(pid, 'SIGTERM'); } catch {}
    for (let i = 0; i < 20; i++) {
      try { process.kill(pid, 0); await sleep(250); } catch { break; }
    }
  }
  fs.writeFileSync(file, original);
}

function osTemporaryWorkingDirectory() {
  // A separate cwd proves launcher paths do not depend on where the user types freellm.
  return path.dirname(ROOT);
}
