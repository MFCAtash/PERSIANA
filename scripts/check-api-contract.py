#!/usr/bin/env python3
"""Contract check without npm: (1) every fixture in api/fixtures validates against api/openapi.yaml (JSON-Schema subset
validator below: $ref, allOf, type, required, properties, items, enum, min/max, minItems/maxItems, pattern);
(2) every `@operationId X` tagged in packages/api-client/src/client.ts exists in the spec; (3) the endpoints the web app
needs (ADR-0001) are all implemented by the client; (4) self-test: deliberately broken documents must be rejected.
  python3 scripts/check-api-contract.py"""
import copy, json, re, sys
from pathlib import Path
import yaml
ROOT = Path(__file__).resolve().parents[1]
spec = yaml.safe_load(open(ROOT / 'api' / 'openapi.yaml', encoding='utf-8'))

def resolve(ref):
    node = spec
    for part in ref.lstrip('#/').split('/'): node = node[part]
    return node

TYPES = {'string': str, 'integer': int, 'number': (int, float), 'boolean': bool, 'array': list, 'object': dict, 'null': type(None)}
def tcheck(v, t):
    ts = t if isinstance(t, list) else [t]
    for x in ts:
        if x in ('integer', 'number') and isinstance(v, bool): continue
        if isinstance(v, TYPES[x]): return True
    return False

def validate(v, s, path='$'):
    e = []
    if '$ref' in s: return validate(v, resolve(s['$ref']), path)
    for sub in s.get('allOf', []): e += validate(v, sub, path)
    if 'type' in s and not tcheck(v, s['type']): return e + [f'{path}: expected {s["type"]}, got {type(v).__name__}']
    if 'enum' in s and v not in s['enum']: e.append(f'{path}: {v!r} not in {s["enum"]}')
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        if 'minimum' in s and v < s['minimum']: e.append(f'{path}: < minimum')
        if 'maximum' in s and v > s['maximum']: e.append(f'{path}: > maximum')
    if isinstance(v, str):
        if 'pattern' in s and not re.search(s['pattern'], v): e.append(f'{path}: pattern mismatch')
        if 'minLength' in s and len(v) < s['minLength']: e.append(f'{path}: too short')
        if 'maxLength' in s and len(v) > s['maxLength']: e.append(f'{path}: too long')
    if isinstance(v, list):
        if 'minItems' in s and len(v) < s['minItems']: e.append(f'{path}: fewer than {s["minItems"]} items')
        if 'maxItems' in s and len(v) > s['maxItems']: e.append(f'{path}: more than {s["maxItems"]} items')
        if 'items' in s:
            for i, it in enumerate(v): e += validate(it, s['items'], f'{path}[{i}]')
    if isinstance(v, dict):
        for r in s.get('required', []):
            if r not in v: e.append(f'{path}: missing required "{r}"')
        for k, sub in s.get('properties', {}).items():
            if k in v: e += validate(v[k], sub, f'{path}.{k}')
    return e

SCHEMA_FOR = {'health': 'Health', 'heritage.list': 'HeritagePage', 'heritage.detail': 'HeritageDetail', 'map.sites': 'GeoJsonFeatureCollection'}
schemas = spec['components']['schemas']; bad = 0; n = 0
for f in sorted((ROOT / 'api' / 'fixtures').glob('*.json')):
    key = next((k for k in SCHEMA_FOR if f.name.startswith(k)), None)
    if not key: print('  ?  no schema mapped for', f.name); bad += 1; continue
    errs = validate(json.load(open(f, encoding='utf-8')), schemas[SCHEMA_FOR[key]]); n += 1
    print(('  ok  ' if not errs else '  FAIL'), f.name, '->', SCHEMA_FOR[key], *errs[:5]); bad += bool(errs)

# self-test: the validator must reject broken documents
good = json.load(open(ROOT / 'api/fixtures/heritage.detail.persepolis.json', encoding='utf-8'))
mut = []
m = copy.deepcopy(good); del m['slug']; mut.append(('missing slug', m))
m = copy.deepcopy(good); m['category'] = 'sacred'; mut.append(('bad enum', m))
m = copy.deepcopy(good); m['unesco_id'] = '114'; mut.append(('wrong type', m))
m = copy.deepcopy(good); m['name'] = {'fa': 'x'}; mut.append(('missing nested en', m))
for name, doc in mut:
    ok = bool(validate(doc, schemas['HeritageDetail']))
    print(('  ok  ' if ok else '  FAIL'), 'validator rejects:', name); bad += (not ok)

# operationIds
ops = {op['operationId'] for p in spec['paths'].values() for op in p.values() if isinstance(op, dict) and 'operationId' in op}
src = (ROOT / 'packages/api-client/src/client.ts').read_text(encoding='utf-8')
tagged = set(re.findall(r'@operationId (\w+)', src))
need = {'getHealth', 'getReady', 'listHeritage', 'getHeritage', 'getMapSites', 'getNearbySites', 'search'}
for t in sorted(tagged - ops): print('  FAIL client tags unknown operationId', t); bad += 1
for t in sorted(need - tagged): print('  FAIL client lacks required operation', t); bad += 1
print(f'contract: {n} fixtures, {len(tagged)} client operations tagged, {bad} problem(s)')
sys.exit(1 if bad else 0)
