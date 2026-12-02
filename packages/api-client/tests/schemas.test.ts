import { describe, expect, it } from 'vitest';
import health from '../../../api/fixtures/health.json';
import list from '../../../api/fixtures/heritage.list.json';
import detail from '../../../api/fixtures/heritage.detail.persepolis.json';
import mapFa from '../../../api/fixtures/map.sites.fa.json';
import { GeoJsonSchema, HealthSchema, HeritageDetailSchema, HeritagePageSchema } from '../src';

describe('Zod schemas accept the contract fixtures (the same files scripts/check-api-contract.py validates)', () => {
  it('health', () => expect(HealthSchema.parse(health).status).toBe('ok'));
  it('heritage list', () => expect(HeritagePageSchema.parse(list).items).toHaveLength(10));
  it('heritage detail', () => expect(HeritageDetailSchema.parse(detail).slug).toBe('persepolis'));
  it('geojson', () => expect(GeoJsonSchema.parse(mapFa).features).toHaveLength(10));
  it('rejects a broken document', () => {
    expect(HeritageDetailSchema.safeParse({ ...detail, category: 'sacred' }).success).toBe(false);
    expect(HeritageDetailSchema.safeParse({ ...detail, unesco_id: '114' }).success).toBe(false);
  });
});
