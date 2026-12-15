import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { checkVersions, ensureEnvironment, configuration, contextWindow,
  claudeEnvironment, wrapperText, cmdQuote, ensureGateway, gatewayKey } from './core.mjs';

const require = createRequire(import.meta.url);
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'freellm test '));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

test('setup generates a distinct key for each clone and never rotates an existing key', t => {
  const first = fixture(t), second = fixture(t);
  assert.equal(ensureEnvironment(first), true);
  const before = fs.readFileSync(path.join(first, '.env'));
  assert.equal(ensureEnvironment(first), false);
  assert.deepEqual(fs.readFileSync(path.join(first, '.env')), before);
  ensureEnvironment(second);
  assert.notEqual(configuration(first).local.ENCRYPTION_KEY, configuration(second).local.ENCRYPTION_KEY);
  assert.equal(configuration(first).host, '127.0.0.1');
  if (process.platform !== 'win32') assert.equal(fs.statSync(path.join(first, '.env')).mode & 0o777, 0o600);
});

test('existing quoted env and relative database path survive moving a clone', t => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, '.env'), `ENCRYPTION_KEY="${'a'.repeat(64)}"\nPORT=3105\nHOST=127.0.0.1\nFREEAPI_DB_PATH="data/custom db.sqlite"\n`);
  const config = configuration(root);
  assert.equal(config.dbPath, path.join(root, 'data/custom db.sqlite'));
  assert.equal(config.url, 'http://127.0.0.1:3105');
  assert.throws(() => configuration(fixture(t)), /Chua cai dat/);
});

test('invalid encryption keys, public bind and invalid ports fail with no secret printed', t => {
  for (const extra of ['PORT=0', 'PORT=99999', 'HOST=0.0.0.0']) {
    const root = fixture(t);
    fs.writeFileSync(path.join(root, '.env'), `ENCRYPTION_KEY=${'b'.repeat(64)}\n${extra}\n`);
    assert.throws(() => configuration(root), error => !error.message.includes('b'.repeat(64)));
  }
  const root = fixture(t);
  fs.writeFileSync(path.join(root, '.env'), 'ENCRYPTION_KEY=not-a-key\n');
  assert.throws(() => configuration(root), /khoi phuc khoa cu/);
});

test('context uses supported maximum, caps at 131072, and rejects tiny or missing pools', () => {
  assert.equal(contextWindow({data:[{id:'auto',context_window:9830,max_context_window:838860}]}),131072);
  assert.equal(contextWindow({data:[{id:'auto',context_window:110000}]}),110000);
  for (const data of [[],[{id:'auto',context_window:9830}],[{id:'auto',max_context_window:'bad'}]]) {
    assert.throws(()=>contextWindow({data}),/100000/);
  }
});

test('Claude receives only local model credentials, keeping unrelated shell settings', () => {
  const env=claudeEnvironment({url:'http://127.0.0.1:3001',state:'/test/state'},'test-local-token',131072,{
    PATH:'/bin',ANTHROPIC_API_KEY:'old',ANTHROPIC_AUTH_TOKEN:'old',OPENAI_API_KEY:'old',
    AZURE_OPENAI_API_KEY:'old',AZURE_OPENAI_ENDPOINT:'https://old.example',CLAUDE_CODE_OAUTH_TOKEN:'old',
    CLAUDE_CODE_USE_BEDROCK:'1',CLAUDE_CODE_USE_VERTEX:'1',CLAUDE_CODE_USE_FOUNDRY:'1',DISABLE_AUTO_COMPACT:'1',
    CLAUDE_CODE_SAFE_MODE:'1',CLAUDE_CONFIG_DIR:'/old/profile',
  });
  assert.equal(env.ANTHROPIC_AUTH_TOKEN,'test-local-token');
  assert.equal(env.CLAUDE_CODE_MAX_CONTEXT_TOKENS,'131072');
  assert.equal(env.CLAUDE_CODE_AUTO_COMPACT_WINDOW,'131072');
  assert.equal(env.CLAUDE_CODE_MAX_OUTPUT_TOKENS,'8192');
  assert.equal(env.DISABLE_AUTO_COMPACT,'1');
  assert.equal(env.CLAUDE_CODE_SAFE_MODE,'0');
  assert.equal(env.CLAUDE_CONFIG_DIR,path.join('/test/state','claude'));
  assert.equal(env.PATH,'/bin');
  for(const key of ['OPENAI_API_KEY','AZURE_OPENAI_API_KEY','AZURE_OPENAI_ENDPOINT','ANTHROPIC_API_KEY','CLAUDE_CODE_OAUTH_TOKEN','CLAUDE_CODE_USE_BEDROCK']) assert.equal(env[key],undefined);
});

test('installed wrapper handles spaces, shell metacharacters and arguments without changing cwd', t => {
  const root=fixture(t);
  const script=path.join(root,process.platform==='win32'?'agent & test.mjs':"agent ' & $test.mjs");
  fs.writeFileSync(script,'console.log(JSON.stringify({args:process.argv.slice(2),cwd:process.cwd()}));');
  const wrapper=path.join(root,process.platform==='win32'?'freellm.cmd':'freellm');
  fs.writeFileSync(wrapper,wrapperText(process.execPath,script),{mode:0o755});
  const result=process.platform==='win32'
    ? spawnSync(process.env.ComSpec||'cmd.exe',['/d','/s','/c',`""${wrapper}" "hello world" plain"`],{encoding:'utf8',cwd:root})
    : spawnSync('/bin/sh',[wrapper,'hello world','plain'],{encoding:'utf8',cwd:root});
  assert.equal(result.status,0,result.stderr);
  const received=JSON.parse(result.stdout);
  assert.deepEqual(received.args,['hello world','plain']);
  assert.equal(fs.realpathSync(received.cwd),fs.realpathSync(root));
  assert.equal(cmdQuote('C:\\100%\\project'), '"C:\\100%%\\project"');
  assert.throws(()=>cmdQuote('bad"path'));
});

test('Node/npm versions match upstream supported engines', () => {
  for(const version of ['v20.18.0','22.0.0','24.19.0']) checkVersions(version,'10.0.0');
  for(const version of ['18.0.0','20.17.0','20.bad.0','25.0.0','bad']) assert.throws(()=>checkVersions(version,'10.0.0'));
  assert.throws(()=>checkVersions('24.0.0','9.9.0'));
});

test('a running endpoint with another gateway key is refused, not silently reused', async t => {
  const root=fixture(t);
  ensureEnvironment(root);
  const config=configuration(root);
  fs.mkdirSync(path.dirname(config.dbPath),{recursive:true});
  const Database=require('better-sqlite3');
  const db=new Database(config.dbPath);
  db.exec('CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT)');
  db.prepare('INSERT INTO settings VALUES (?,?)').run('unified_api_key','test-local-token');db.close();
  assert.equal(gatewayKey(config),'test-local-token');
  const server=http.createServer((req,res)=>{
    res.setHeader('Content-Type','application/json');
    if(req.url==='/api/ping'){res.end('{}');return;}
    res.statusCode=401;res.end('{}');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    config.url=`http://127.0.0.1:${server.address().port}`;
    await assert.rejects(ensureGateway(config),/HTTP 401/);
    assert.equal(fs.existsSync(path.join(config.state,'gateway.json')),false);
  } finally {await new Promise(resolve=>server.close(resolve));}
});
