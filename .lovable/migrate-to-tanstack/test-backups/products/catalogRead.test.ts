import { describe, it, expect, vi } from 'vitest';
import { readCatalogPage, readCatalogAll, catalogSearchWords } from '@/lib/products/catalogRead';

describe('catalogue pagination', () => {
  it('requests just the visible page, not all 13,186 products', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: { items: [{ id: 'one', images: [], product_images: [{ url: 'image' }] }], total: 13186 }, error: null });
    const result = await readCatalogPage({ rpc }, 'ajax', { status: 'active' }, 25, 25, true);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc.mock.calls[0][1]).toMatchObject({ p_workspace_id: 'ajax', p_offset: 25, p_limit: 25 });
    expect(result.total).toBe(13186);
    expect(result.items[0].images).toEqual(['image']);
  });
  it('export reads past a lower API cap and advances by actual rows, not requested limit', async () => {
    const all = Array.from({ length: 1003 }, (_, n) => ({ id: String(n) }));
    const rpc = vi.fn(async (_name, args) => ({ data: { total: all.length, items: all.slice(args.p_offset, args.p_offset + 300) }, error: null }));
    const result = await readCatalogAll({ rpc }, 'ajax', {}, false);
    expect(result).toHaveLength(1003);
    expect(rpc.mock.calls.map(c => c[1].p_offset)).toEqual([0, 300, 600, 900]);
  });
  it('an export fails instead of silently returning partial rows', async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: { total: 2, items: [{ id: '1' }] }, error: null })
      .mockResolvedValueOnce({ data: null, error: new Error('offline') });
    await expect(readCatalogAll({ rpc }, 'ajax', {}, true)).rejects.toThrow('offline');
  });
  it('an empty premature page fails instead of truncating an export', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: { total: 100, items: [] }, error: null });
    await expect(readCatalogAll({ rpc }, 'ajax', {}, true)).rejects.toThrow('catálogo mudou');
  });
  it('select-all requests ids only but still crosses the first 1000 rows', async () => {
    const rpc = vi.fn(async (_name, args) => ({ data: { total: 1001, items: Array.from({ length: Math.min(500, 1001 - args.p_offset) }, (_, n) => ({ id: String(n + args.p_offset) })) }, error: null }));
    const result = await readCatalogAll({ rpc }, 'ajax', { smart: 'smart_no_image' }, true, 'ids');
    expect(result).toHaveLength(1001);
    expect(rpc.mock.calls.every(c => c[1].p_mode === 'ids')).toBe(true);
  });
  it('normalises accents and keeps literal percent/underscore search characters', () => {
    expect(catalogSearchWords('  Câmera AJAX 100% A_B ')).toEqual(['camera', 'ajax', '100%', 'a_b']);
  });
});
