// node scripts/test-compose.mjs — checks the compose files and the container contracts they depend on.
//
// Two layers, so this is useful with or without a Docker daemon:
//   * text assertions (always): the production stack names the services the runbook assumes, the image
//     installs the db extras, and the entrypoint runs the migrations before uvicorn;
//   * `docker compose config` (when the docker CLI exists): prove the files are valid and that a
//     production run without a database password fails loudly instead of starting a half-open service.
// If the docker CLI is missing, the second layer is reported as SKIP — never as a fake PASS.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

let n = 0;
const t = (name, fn) => {
  fn();
  n++;
  console.log('ok', name);
};
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const prod = read('compose.prod.yml');
const staging = read('compose.staging.yml');
const dockerfile = read('apps/api/Dockerfile');
const entrypoint = read('apps/api/entrypoint.sh');
const proxy = read('deploy/nginx/api-proxy.conf');

t('compose.prod.yml defines the db + api + proxy stack', () => {
  assert.match(prod, /^name: persiana-prod$/m);
  assert.match(prod, /\n {2}db:/);
  assert.match(prod, /\n {2}api:/);
  assert.match(prod, /\n {2}proxy:/);
  assert.match(prod, /postgis\/postgis:\d/);
  assert.match(prod, /PERSIANA_REPOSITORY: postgres/);
  assert.match(prod, /PERSIANA_RUN_MIGRATIONS/);
  assert.match(prod, /persiana-db:\/var\/lib\/postgresql\/data/);
});

t('compose.prod.yml requires a CORS origin and a database password', () => {
  assert.match(prod, /PERSIANA_CORS_ORIGINS:\?/);
  assert.match(prod, /\$\{PERSIANA_DB_PASSWORD:\?/);
  assert.match(prod, /condition: service_healthy/);
});

t('compose.staging.yml stays file-repo (no database) and binds loopback only', () => {
  assert.doesNotMatch(staging, /PERSIANA_REPOSITORY: postgres/);
  assert.match(staging, /127\.0\.0\.1:8000:8000/);
  assert.match(staging, /PERSIANA_CORS_ORIGINS:\?/);
});

t('the API image installs the db extras only behind the build arg and always ships migrations', () => {
  assert.match(dockerfile, /ARG PERSIANA_INSTALL_DB=0/);
  assert.match(dockerfile, /\/srv\/app\[db\]/);
  assert.match(dockerfile, /COPY apps\/api\/alembic\.ini/);
  assert.match(dockerfile, /COPY apps\/api\/migrations/);
  assert.match(dockerfile, /COPY apps\/api\/db/);
  assert.match(dockerfile, /COPY apps\/api\/entrypoint\.sh/);
  assert.match(dockerfile, /ENTRYPOINT \["\/srv\/app\/entrypoint\.sh"\]/);
});

t('the entrypoint migrates then seeds before starting the command, and translates the DSN', () => {
  assert.match(entrypoint, /alembic upgrade head/);
  assert.match(entrypoint, /persiana_api\.seed/);
  assert.match(entrypoint, /sed 's\|\^postgresql:\/\/\|postgresql\+psycopg:\/\/\|'/);
  assert.match(entrypoint, /exec "\$@"/);
  assert.match(entrypoint, /PERSIANA_RUN_MIGRATIONS:\-0/);
});

t('the proxy forwards /api/ and /health/ to the api service and adds the security headers', () => {
  assert.match(proxy, /upstream persiana_api/);
  assert.match(proxy, /server api:8000/);
  assert.match(proxy, /location \/api\//);
  assert.match(proxy, /location \/health\//);
  assert.match(proxy, /persiana-security-headers\.conf/);
});

const hasDocker = spawnSync('docker', ['--version'], { encoding: 'utf8' }).status === 0;
if (!hasDocker) {
  console.log('skip: docker CLI not found — compose files validated by text assertions only');
} else {
  const config = (file, env) => spawnSync('docker', ['compose', '-f', file, 'config', '--quiet'], { cwd: root, encoding: 'utf8', env: { ...process.env, ...env } });
  const base = { PERSIANA_CORS_ORIGINS: 'https://example.org', PERSIANA_DB_PASSWORD: 'a-test-password' };

  t('docker compose config accepts compose.prod.yml', () => {
    const r = config('compose.prod.yml', base);
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  });

  t('docker compose config accepts compose.staging.yml', () => {
    const r = config('compose.staging.yml', { PERSIANA_CORS_ORIGINS: 'https://staging.example.org' });
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  });

  t('docker compose config rejects compose.prod.yml without PERSIANA_DB_PASSWORD', () => {
    const env = { ...base, PERSIANA_DB_PASSWORD: '' };
    const r = config('compose.prod.yml', env);
    assert.notEqual(r.status, 0);
    assert.match(`${r.stdout}${r.stderr}`, /PERSIANA_DB_PASSWORD/);
  });
}

console.log(`${n} compose checks passed`);
