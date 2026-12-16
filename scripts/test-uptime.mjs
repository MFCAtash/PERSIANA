// node scripts/test-uptime.mjs — unit tests for scripts/lib/uptime.mjs against a local HTTP server (no dependencies)
import assert from 'node:assert/strict';
import http from 'node:http';
import { buildAlertBody, checkTarget, parseArgs, sendAlert } from './lib/uptime.mjs';

let n = 0;
const t = async (name, fn) => {
  await fn();
  n++;
  console.log('ok', name);
};

let flakyHits = 0;
const webhookBodies = [];
const server = http.createServer((req, res) => {
  if (req.url === '/ok') {
    res.writeHead(200, { 'content-type': 'text/plain' }).end('ok');
  } else if (req.url === '/webhook') {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      webhookBodies.push({ type: req.headers['content-type'], body: raw });
      res.writeHead(204).end();
    });
  } else if (req.url === '/webhook-fail') {
    res.writeHead(500).end('nope');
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

  await t('parseArgs reads the alert webhook and mode from flags and env', () => {
    const fromFlags = parseArgs(['--webhook=https://hooks.example/x', '--alert-on=always'], {});
    assert.equal(fromFlags.webhook, 'https://hooks.example/x');
    assert.equal(fromFlags.alertOn, 'always');
    const fromEnv = parseArgs([], { ALERT_WEBHOOK_URL: 'https://hooks.example/y', ALERT_ON: 'always' });
    assert.equal(fromEnv.webhook, 'https://hooks.example/y');
    assert.equal(fromEnv.alertOn, 'always');
    assert.equal(parseArgs([], {}).alertOn, 'down');
    assert.equal(parseArgs([], {}).webhook, '');
  });

  await t('buildAlertBody lists only the failed targets and never the webhook', () => {
    const results = [
      { url: 'https://site.example/', ok: true, status: 200, latencyMs: 12 },
      { url: 'https://site.example/health/ready', ok: false, status: 503, latencyMs: 30, error: null },
    ];
    const body = buildAlertBody({ ok: false, results, configured: true, checkedAt: '2026-12-16T12:00:00.000Z' });
    assert.equal(body.event, 'persiana.uptime');
    assert.equal(body.ok, false);
    assert.equal(body.total, 2);
    assert.equal(body.down, 1);
    assert.deepEqual(body.failed, [{ url: 'https://site.example/health/ready', status: 503, error: null, latencyMs: 30 }]);
    assert.doesNotMatch(JSON.stringify(body), /hooks\.example/);
  });

  await t('sendAlert POSTs JSON and reports the HTTP status', async () => {
    webhookBodies.length = 0;
    const sent = await sendAlert(`${base}/webhook`, { event: 'persiana.uptime', ok: false }, { timeoutMs: 1000 });
    assert.equal(sent.ok, true);
    assert.equal(sent.status, 204);
    assert.equal(webhookBodies.length, 1);
    assert.match(webhookBodies[0].type, /application\/json/);
    assert.equal(JSON.parse(webhookBodies[0].body).event, 'persiana.uptime');
  });

  await t('sendAlert is fail-soft on a 5xx or an unreachable endpoint', async () => {
    assert.equal((await sendAlert(`${base}/webhook-fail`, {}, { timeoutMs: 1000 })).ok, false);
    const refused = await sendAlert('http://127.0.0.1:1/', {}, { timeoutMs: 300 });
    assert.equal(refused.ok, false);
    assert.ok(refused.error);
    assert.equal((await sendAlert('', {})).skipped, true);
  });
} finally {
  server.close();
}
console.log(`uptime: ${n} passed`);
