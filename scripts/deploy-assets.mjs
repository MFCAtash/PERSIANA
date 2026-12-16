#!/usr/bin/env node
// node scripts/deploy-assets.mjs [--noindex] [--out=apps/web/out] [--contact=<address>] [--site-url=<https://…>]
// Assembles the host-agnostic deploy assets into the exported site (see scripts/lib/deploy-assets.mjs).
// Used by deploy-preview.yml, deploy-staging.yml and deploy-production.yml so the three cannot drift.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareDeploy } from './lib/deploy-assets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=');
const { out, copied } = prepareDeploy({
  root,
  outDir: arg('out') ?? 'apps/web/out',
  noindex: process.argv.includes('--noindex'),
  contact: arg('contact') || process.env.CONTACT_EMAIL,
  siteUrl: arg('site-url') || process.env.PRODUCTION_SITE_URL,
});
console.log(`deploy assets prepared in ${out}: ${copied.join(', ')}`);
