#!/usr/bin/env python3
"""Builds api/fixtures/*.json from content/ (used by MSW mocks, contract tests and the static fallback).
Honest data only: unesco_id is the UNVERIFIED candidate from _pilot.yaml (verified:false, confidence:unverified);
no summaries/provinces/periods are invented for English. Run: python3 scripts/build-api-fixtures.py"""
import json
import sys
from pathlib import Path
import yaml
ROOT = Path(__file__).resolve().parents[1]
# The fixture must carry the same pagination shape the API serves: import the one implementation.
sys.path.insert(0, str(ROOT / 'apps' / 'api'))
from persiana_api.pagination import paginate  # noqa: E402
H = ROOT / 'content' / 'heritage'; OUT = ROOT / 'api' / 'fixtures'; OUT.mkdir(parents=True, exist_ok=True)
pilot = yaml.safe_load(open(H / '_pilot.yaml', encoding='utf-8'))['works']
geo = yaml.safe_load(open(H / '_geo.yaml', encoding='utf-8'))['works']
items = []
for w in pilot:
    meta = yaml.safe_load(open(H / w['slug'] / 'meta.yaml', encoding='utf-8'))
    it = {'slug': w['slug'], 'unesco_id': int(w['unesco_id_candidate']), 'name': {'fa': w['name_fa'], 'en': w['name_en']},
          'category': meta['category'], 'serial': bool(meta.get('serial', False)), 'verified': False, 'confidence': 'unverified'}
    if meta.get('unesco_year'): it['unesco_year'] = int(meta['unesco_year'])
    if w['slug'] in geo: it['point'] = {'lng': geo[w['slug']][0], 'lat': geo[w['slug']][1]}
    items.append(it)
def dump(name, data): (OUT / name).write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
dump('health.json', {'status': 'ok', 'version': '0.0.0-mock'})
_, pagination = paginate(items, page=1, page_size=min(50, max(1, len(items))))
dump('heritage.list.json', {'items': items, 'pagination': pagination})
dump('heritage.detail.persepolis.json', {**next(i for i in items if i['slug'] == 'persepolis'), 'criteria': ['i', 'iii', 'vi']})
for loc in ('fa', 'en'):
    dump(f'map.sites.{loc}.json', {'type': 'FeatureCollection', 'features': [
        {'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [i['point']['lng'], i['point']['lat']]},
         'properties': {'slug': i['slug'], 'name': i['name'][loc], 'category': i['category']}} for i in items if 'point' in i]})
print('fixtures:', sorted(p.name for p in OUT.glob('*.json')))
