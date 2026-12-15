#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { ROOT, checkVersions, ensureEnvironment, configuration, findClaude, gitBash,
  npmCommand, run, ensureGateway, privateDirectory, openUrl, wrapperText } from './team/core.mjs';

const flags = new Set(process.argv.slice(2));
const allowed = new Set(['--skip-claude', '--no-register', '--no-open', '--no-start', '--reuse-deps']);

function commandOutput(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true });
  if (result.error || result.status !== 0) throw new Error(`Khong tim thay ${command}. Cai Git va Node 24, roi mo Terminal moi.`);
  return result.stdout.trim();
}

function npmVersion() {
  return process.platform === 'win32'
    ? commandOutput(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'npm --version'])
    : commandOutput('npm', ['--version']);
}

function installClaude() {
  if (findClaude()) { console.log('Claude Code da co san.'); return; }
  console.log('Cai Claude Code stable bang installer chinh thuc...');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'freellm-claude-'));
  const windows = process.platform === 'win32';
  const script = path.join(directory, windows ? 'install.ps1' : 'install.sh');
  try {
    run(windows ? 'curl.exe' : 'curl', ['--fail', '--silent', '--show-error', '--location', '--max-time', '120',
      '--output', script, `https://claude.ai/install.${windows ? 'ps1' : 'sh'}`]);
    if (windows) run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-Target', 'stable']);
    else run('bash', [script, 'stable']);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
  if (!findClaude()) throw new Error('Installer chua tao Claude Code. Xem https://code.claude.com/docs/en/setup');
}

function installCommand() {
  const windows = process.platform === 'win32';
  const bin = windows
    ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData/Local'), 'FreeLLM/bin')
    : path.join(os.homedir(), '.local/bin');
  fs.mkdirSync(bin, { recursive: true });
  const file = path.join(bin, windows ? 'freellm.cmd' : 'freellm');
  if (fs.existsSync(file)) {
    const old = fs.readFileSync(file, 'utf8');
    if (!old.includes('scripts/freellm.mjs') && !old.includes('scripts\\freellm.mjs') && !old.includes('FreeLLMAPI team launcher')) {
      throw new Error(`Lenh ${file} da ton tai va khong thuoc bo cai nay. Doi ten/kiem tra file do truoc.`);
    }
  }
  fs.writeFileSync(file, wrapperText(process.execPath, path.join(ROOT, 'scripts/freellm.mjs')), { mode: 0o755 });
  if (!windows) fs.chmodSync(file, 0o755);
  if (windows) {
    const script = `$ErrorActionPreference = 'Stop'
$bin = $env:FREELLM_BIN
$old = [Environment]::GetEnvironmentVariable('Path', 'User')
$parts = @($old -split ';' | Where-Object { $_ -and $_ -ne $bin })
[Environment]::SetEnvironmentVariable('Path', (($bin + ';' + ($parts -join ';')).TrimEnd(';')), 'User')`;
    run('powershell.exe', ['-NoProfile', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')],
      { env: { ...process.env, FREELLM_BIN: bin } });
  } else {
    const profile = path.join(os.homedir(), process.env.SHELL?.endsWith('/bash') ? '.bash_profile' : '.zshrc');
    const marker = '# FreeLLMAPI team command';
    const current = fs.existsSync(profile) ? fs.readFileSync(profile, 'utf8') : '';
    if (!current.includes(marker)) fs.appendFileSync(profile, `\n${marker}\nexport PATH="$HOME/.local/bin:$PATH"\n`);
  }
  console.log(`Da cai lenh: ${file}`);
}

async function main() {
  for (const flag of flags) if (!allowed.has(flag)) throw new Error(`Tuy chon khong ho tro: ${flag}`);
  if (!['darwin', 'win32', 'linux'].includes(process.platform)) throw new Error('Nen tang chua ho tro.');
  checkVersions(process.version, npmVersion());
  commandOutput('git', ['--version']);
  if (process.platform === 'win32' && !gitBash()) throw new Error('Can Git for Windows kem Git Bash: https://git-scm.com/downloads/win');
  const state = path.join(ROOT, '.freellm');
  privateDirectory(state);
  const stamp = path.join(state, 'build.json');
  const lockHash = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'package-lock.json'))).digest('hex');
  let previous;
  try { previous = JSON.parse(fs.readFileSync(stamp, 'utf8')); } catch {}
  const modulesExist = fs.existsSync(path.join(ROOT, 'node_modules/.package-lock.json'));
  const reusable = modulesExist && previous?.lockHash === lockHash && previous?.abi === process.versions.modules;
  if (!reusable && !(flags.has('--reuse-deps') && modulesExist)) {
    console.log('1/4 Cai dependencies...');
    npmCommand(['ci'], { cwd: ROOT });
  } else console.log('1/4 Dung dependencies da cai.');
  const created = ensureEnvironment();
  const config = configuration();
  console.log(created ? '2/4 Da tao .env rieng cho may nay.' : '2/4 Giu nguyen .env va du lieu hien co.');
  console.log('3/4 Build gateway va dashboard...');
  npmCommand(['run', 'build'], { cwd: ROOT });
  fs.writeFileSync(stamp, JSON.stringify({ lockHash, abi: process.versions.modules }), { mode: 0o600 });
  if (!flags.has('--skip-claude')) installClaude();
  if (!flags.has('--no-register')) installCommand();
  if (!flags.has('--no-start')) await ensureGateway(config);
  if (!flags.has('--no-open') && !flags.has('--no-start')) openUrl(config.url);
  console.log(`4/4 Hoan tat. Dashboard: ${config.url}\nTao tai khoan local, them key rieng o Keys. Mo Terminal moi va go: freellm`);
}

main().catch(error => { console.error(`Setup: ${error.message}`); process.exitCode = 1; });
