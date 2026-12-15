import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const OUTPUT_TOKENS = 8192;
export const MAX_CONTEXT = 131072;
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export function checkVersions(nodeVersion, npmVersion) {
  const [major, minor] = nodeVersion.replace(/^v/, '').split('.').map(Number);
  if (!Number.isFinite(major) || !Number.isFinite(minor) || major < 20 || major >= 25 || (major === 20 && minor < 18)) {
    throw new Error('Can Node.js >=20.18 va <25. Cai Node 24: https://nodejs.org/en/download');
  }
  if (Number(npmVersion.split('.')[0]) < 10 || !/^\d+\./.test(npmVersion)) {
    throw new Error('Can npm >=10. Hay cai lai Node 24 kem npm.');
  }
}

export function privateDirectory(directory) {
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
}

export function ensureEnvironment(root = ROOT) {
  const target = path.join(root, '.env');
  try {
    fs.writeFileSync(target, `ENCRYPTION_KEY=${crypto.randomBytes(32).toString('hex')}\nPORT=3001\nHOST=127.0.0.1\n`, { flag: 'wx', mode: 0o600 });
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
}

export function configuration(root = ROOT) {
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) throw new Error('Chua cai dat. Chay setup-macos.command hoac setup-windows.ps1 truoc.');
  const local = require('dotenv').parse(fs.readFileSync(envPath));
  if (!/^[a-f\d]{64}$/i.test(local.ENCRYPTION_KEY ?? '')) {
    throw new Error('ENCRYPTION_KEY trong .env khong hop le. Neu da co du lieu, khoi phuc khoa cu; khong tao khoa thay the.');
  }
  const port = Number(local.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT trong .env phai tu 1 den 65535.');
  const host = local.HOST ?? '127.0.0.1';
  if (!['127.0.0.1', 'localhost', '::1'].includes(host)) throw new Error('Bo cai team chi dung loopback. Dat HOST=127.0.0.1 trong .env.');
  const state = path.join(root, '.freellm');
  const dbPath = path.resolve(root, local.FREEAPI_DB_PATH || 'server/data/freeapi.db');
  return { root, state, dbPath, local, port, host, url: `http://${host === '::1' ? '[::1]' : host}:${port}` };
}

export function isolatedEnvironment(environment = process.env) {
  const result = { ...environment };
  for (const key of Object.keys(result)) {
    if (/^(ANTHROPIC_|AZURE_OPENAI_|OPENAI_)/i.test(key)
      || /^CLAUDE_CODE_(OAUTH_TOKEN|USE_BEDROCK|USE_VERTEX|USE_FOUNDRY|API_KEY_HELPER)/i.test(key)) delete result[key];
  }
  return result;
}

export function gatewayKey(config) {
  if (!fs.existsSync(config.dbPath)) throw new Error('Gateway chua tao database. Chay freellm --dashboard truoc.');
  const Database = require('better-sqlite3');
  const db = new Database(config.dbPath, { readonly: true, fileMustExist: true });
  try {
    const row = db.prepare("SELECT value FROM settings WHERE key = 'unified_api_key'").get();
    if (!row?.value) throw new Error('Gateway chua co unified key. Mo dashboard de hoan tat cai dat.');
    return row.value;
  } finally { db.close(); }
}

async function getJson(url, token, timeout = 5000) {
  const response = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    signal: AbortSignal.timeout(timeout), redirect: 'error',
  });
  if (!response.ok) throw new Error(`Gateway HTTP ${response.status}. Kiem tra cong va ban cai dang chay; khong in/chia se key.`);
  return response.json();
}

export async function gatewayCatalog(config) {
  return getJson(`${config.url}/v1/models`, gatewayKey(config), 10000);
}

async function ping(config) {
  try { await getJson(`${config.url}/api/ping`, undefined, 1200); return true; }
  catch { return false; }
}

export async function ensureGateway(config) {
  if (await ping(config)) {
    await gatewayCatalog(config); // An unrelated service / clone must not be silently reused.
    return { started: false };
  }
  const entry = path.join(config.root, 'server/dist/index.js');
  if (!fs.existsSync(entry)) throw new Error('Chua co ban build. Chay lai bo cai cua he dieu hanh.');
  privateDirectory(config.state);
  const lock = path.join(config.state, 'gateway-start.lock');
  let descriptor;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { descriptor = fs.openSync(lock, 'wx', 0o600); break; }
    catch (error) {
      if (error.code !== 'EEXIST') throw error;
      if (await ping(config)) { await gatewayCatalog(config); return { started: false }; }
      let owner;
      try { owner = Number(fs.readFileSync(lock, 'utf8')); } catch {}
      if (Number.isInteger(owner) && owner > 0) {
        try { process.kill(owner, 0); }
        catch (check) { if (check.code === 'ESRCH') { fs.rmSync(lock, { force: true }); continue; } }
      }
      await sleep(500);
    }
  }
  if (descriptor === undefined) throw new Error('Mot tien trinh khac dang bat gateway. Thu lai sau it giay.');
  fs.writeSync(descriptor, String(process.pid));
  try {
    if (await ping(config)) { await gatewayCatalog(config); return { started: false }; }
    const logPath = path.join(config.state, 'gateway.log');
    const log = fs.openSync(logPath, 'a', 0o600);
    let child;
    try {
      child = spawn(process.execPath, [entry], {
        cwd: config.root, detached: true, windowsHide: true,
        stdio: ['ignore', log, log],
        env: { ...isolatedEnvironment(), ...config.local, NODE_ENV: 'production',
          HOST: config.host, PORT: String(config.port), FREEAPI_ENV_PATH: path.join(config.root, '.env'),
          FREEAPI_DB_PATH: config.dbPath },
      });
    } finally { fs.closeSync(log); }
    let spawnError;
    child.on('error', error => { spawnError = error; });
    child.unref();
    for (let attempt = 0; attempt < 90; attempt++) {
      if (spawnError || child.exitCode !== null) break;
      if (await ping(config)) {
        await gatewayCatalog(config);
        fs.writeFileSync(path.join(config.state, 'gateway.json'), JSON.stringify({ pid: child.pid, root: config.root, url: config.url }), { mode: 0o600 });
        return { started: true, pid: child.pid };
      }
      await sleep(500);
    }
    throw new Error(`Gateway khong khoi dong duoc. Xem ${logPath}; kiem tra cong ${config.port} va dependencies.`);
  } finally { fs.closeSync(descriptor); fs.rmSync(lock, { force: true }); }
}

export function contextWindow(catalog) {
  const model = catalog.data?.find(item => item.id === 'auto');
  const supported = Number(model?.max_context_window || model?.context_window);
  if (!Number.isFinite(supported) || supported < 100000) {
    throw new Error('Catalog chua co model auto ho tro tools/context >=100000. Them provider/model phu hop tren dashboard.');
  }
  return Math.min(MAX_CONTEXT, Math.floor(supported));
}

export function findClaude(platform = process.platform, home = os.homedir(), environment = process.env) {
  const name = platform === 'win32' ? 'claude.exe' : 'claude';
  const delimiter = platform === 'win32' ? ';' : ':';
  const join = platform === 'win32' ? path.win32.join : path.join;
  const candidates = [join(home, '.local', 'bin', name),
    ...(environment.PATH ?? environment.Path ?? '').split(delimiter).filter(Boolean).map(dir => join(dir, name))];
  return candidates.find(file => fs.existsSync(file));
}

export function gitBash(environment = process.env) {
  const paths = [environment.CLAUDE_CODE_GIT_BASH_PATH,
    environment.ProgramFiles && path.join(environment.ProgramFiles, 'Git/bin/bash.exe'),
    environment.LOCALAPPDATA && path.join(environment.LOCALAPPDATA, 'Programs/Git/bin/bash.exe')];
  const git = spawnSync('where.exe', ['git.exe'], { encoding: 'utf8', windowsHide: true });
  for (const candidate of (git.stdout ?? '').trim().split(/\r?\n/).filter(Boolean)) {
    paths.push(path.resolve(path.dirname(candidate), '../bin/bash.exe'));
  }
  return paths.find(file => file && fs.existsSync(file));
}

export function claudeEnvironment(config, key, window, environment = process.env) {
  return { ...isolatedEnvironment(environment),
    ANTHROPIC_BASE_URL: config.url, ANTHROPIC_AUTH_TOKEN: key,
    ANTHROPIC_MODEL: 'auto', ANTHROPIC_DEFAULT_OPUS_MODEL: 'auto',
    ANTHROPIC_DEFAULT_SONNET_MODEL: 'auto', ANTHROPIC_DEFAULT_HAIKU_MODEL: 'auto',
    CLAUDE_CONFIG_DIR: path.join(config.state, 'claude'),
    CLAUDE_CODE_SAFE_MODE: '0',
    CLAUDE_CODE_ENABLE_GATEWAY_MODEL_DISCOVERY: '1', CLAUDE_CODE_AUTO_MODE_SERVER: '0',
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', CLAUDE_CODE_MAX_OUTPUT_TOKENS: String(OUTPUT_TOKENS),
    CLAUDE_CODE_MAX_CONTEXT_TOKENS: String(window), CLAUDE_CODE_AUTO_COMPACT_WINDOW: String(window),
    ANTHROPIC_CUSTOM_MODEL_OPTION: 'auto', ANTHROPIC_CUSTOM_MODEL_OPTION_NAME: 'FreeLLMAPI Auto',
  };
}

export function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.error) throw new Error(`Khong chay duoc ${path.basename(command)}: ${result.error.code}`);
  if (result.status !== 0) throw new Error(`${path.basename(command)} dung voi ma ${result.status ?? 'signal'}.`);
}

export function npmCommand(args, options = {}) {
  // Windows .cmd files need cmd.exe; fixed npm verbs avoid interpolating user input.
  if (process.platform === 'win32') run(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `npm ${args.join(' ')}`], options);
  else run('npm', args, options);
}

export function openUrl(url) {
  const child = process.platform === 'win32'
    ? spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { detached: true, stdio: 'ignore', windowsHide: true })
    : spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' });
  child.on('error', () => console.log(`Mo trinh duyet: ${url}`));
  child.unref();
}

export function shellQuote(value) { return `'${value.replace(/'/g, `'"'"'`)}'`; }
export function cmdQuote(value) {
  if (/[\r\n"]/.test(value)) throw new Error('Duong dan khong hop le cho Windows launcher.');
  return `"${value.replace(/%/g, '%%')}"`;
}

export function wrapperText(node, script, platform = process.platform) {
  return platform === 'win32'
    ? `@echo off\r\nsetlocal DisableDelayedExpansion\r\n${cmdQuote(node)} ${cmdQuote(script)} %*\r\nexit /b %errorlevel%\r\n`
    : `#!/bin/sh\n# FreeLLMAPI team launcher\nexec ${shellQuote(node)} ${shellQuote(script)} "$@"\n`;
}
