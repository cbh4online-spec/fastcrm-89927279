import { describe, expect, it } from 'vitest';
import {
  applyUnsubscribeLink,
  listUnsubscribeHeaders,
  splitSuppressed,
} from '../../../supabase/functions/_shared/campaignCompliance';

const URL = 'https://app.example/unsubscribe?token=abc&x=1';

describe('campaignCompliance', () => {
  it('substitui a variável quando o email a usa, sem acrescentar rodapé', () => {
    const out = applyUnsubscribeLink('<body><a href="{{unsubscribe_url}}">sair</a> {{ unsubscribe_url }}</body>', URL);
    expect(out).not.toContain('{{');
    expect(out.match(/token=abc&amp;x=1/g)?.length).toBe(2);
    expect(out).not.toContain('Deixar de receber');
  });

  it('acrescenta o rodapé antes de </body> quando não há variável', () => {
    const out = applyUnsubscribeLink('<html><body><p>Olá</p></body></html>', URL);
    expect(out).toContain('Deixar de receber');
    expect(out.indexOf('Deixar de receber')).toBeLessThan(out.indexOf('</body>'));
    expect(out).toContain('href="https://app.example/unsubscribe?token=abc&amp;x=1"');
  });

  it('acrescenta o rodapé no fim quando não há </body>', () => {
    const out = applyUnsubscribeLink('<p>Olá</p>', URL);
    expect(out.startsWith('<p>Olá</p>')).toBe(true);
    expect(out).toContain('Deixar de receber');
  });

  it('funciona em chamadas seguidas (regex global sem estado)', () => {
    const html = '<a href="{{unsubscribe_url}}">x</a>';
    expect(applyUnsubscribeLink(html, URL)).not.toContain('{{');
    expect(applyUnsubscribeLink(html, URL)).not.toContain('{{');
  });

  it('gera os cabeçalhos de um clique', () => {
    expect(listUnsubscribeHeaders('https://x/y?token=t')).toEqual({
      'List-Unsubscribe': '<https://x/y?token=t>',
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    });
  });

  it('exclui suprimidos sem distinguir maiúsculas', () => {
    const res = splitSuppressed(
      [{ email: 'Ana@Exemplo.pt' }, { email: 'rui@exemplo.pt' }],
      new Set(['ana@exemplo.pt']),
    );
    expect(res.sendable).toEqual([{ email: 'rui@exemplo.pt' }]);
    expect(res.skipped).toEqual([{ email: 'Ana@Exemplo.pt' }]);
  });
});
