// node scripts/test-uptime.mjs — unit tests for scripts/lib/uptime.mjs against a local HTTP server (no dependencies)
import assert from 'node:assert/strict';
import http from 'node:http';
import { checkTarget, parseArgs } from './lib/uptime.mjs';

let n = 0;
const t = async (name, fn) => {
  await fn();
  n++;
  console.log('ok', name);
};

let flakyHits = 0;
const server = http.createServer((req, res) => {
  if (req.url === '/ok') {
    res.writeHead(200, { 'content-type': 'text/plain' }).end('ok');
  } else if (req.url === '/redirect') {
    res.writeHead(302, { location: '/ok' }).end();
  } else if (req.url === '/error') {
    res.writeHead(503).end('down');
  } else if (req.url === '/slow') {
    setTimeout(() => res.writeHead(200).end('late'), 300);
  } else if (req.url === '/flaky') {
    flakyHits++;
    if (flakyHits < 3) res.writeHead(503).end();
    else res.writeHead(200).end('recovered');
  } else {
    res.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const noSleep = () => Promise.resolve();

try {
  await t('healthy and redirecting targets are up', async () => {
    assert.equal((await checkTarget(`${base}/ok`, { sleep: noSleep })).ok, true);
    const redirected = await checkTarget(`${base}/redirect`, { sleep: noSleep });
    assert.equal(redirected.ok, true);
    assert.equal(redirected.status, 200);
  });

  await t('5xx, timeouts and refused connections are down', async () => {
    const fivexx = await checkTarget(`${base}/error`, { retries: 0, sleep: noSleep });
    assert.equal(fivexx.ok, false);
    assert.equal(fivexx.status, 503);
    const slow = await checkTarget(`${base}/slow`, { timeoutMs: 60, retries: 0, sleep: noSleep });
    assert.equal(slow.ok, false);
    assert.match(slow.error, /timeout/);
    const refused = await checkTarget('http://127.0.0.1:1/', { timeoutMs: 500, retries: 0, sleep: noSleep });
    assert.equal(refused.ok, false);
  });

  await t('retries recover a flaky target and count attempts', async () => {
    flakyHits = 0;
    const recovered = await checkTarget(`${base}/flaky`, { retries: 2, sleep: noSleep });
    assert.equal(recovered.ok, true);
    assert.equal(recovered.attempts, 3);
    const stillDown = await checkTarget(`${base}/error`, { retries: 1, sleep: noSleep });
    assert.equal(stillDown.attempts, 2);
  });

  await t('parseArgs precedence: --url > UPTIME_URLS > named vars > defaults', () => {
    assert.deepEqual(parseArgs(['--url=a', '--url=b'], { UPTIME_URLS: 'c', UPTIME_SITE_URL: 'd' }).targets, ['a', 'b']);
    assert.deepEqual(parseArgs([], { UPTIME_URLS: 'c, e ,', UPTIME_SITE_URL: 'd' }).targets, ['c', 'e']);
    assert.deepEqual(parseArgs([], { UPTIME_SITE_URL: 'site', UPTIME_API_URL: 'api' }).targets, ['site', 'api']);
    const local = parseArgs([], {});
    assert.equal(local.configured, false);
    assert.deepEqual(local.targets, ['http://localhost:3000/', 'http://localhost:8000/health/ready']);
  });

  await t('parseArgs parses timeout/retries/json in both forms', () => {
    const parsed = parseArgs(['--timeout=250', '--retries', '0', '--json'], {});
    assert.equal(parsed.timeoutMs, 250);
    assert.equal(parsed.retries, 0);
    assert.equal(parsed.json, true);
    assert.equal(parseArgs(['--timeout=nope'], {}).timeoutMs, 5000);
  });
} finally {
  server.close();
}
console.log(`uptime: ${n} passed`);
