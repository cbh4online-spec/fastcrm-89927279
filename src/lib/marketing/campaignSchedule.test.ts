import { describe, expect, it } from 'vitest';
import { checkSchedule, localInputToIso, suggestedSchedule, toLocalInputValue } from './campaignSchedule';

describe('campaignSchedule', () => {
  const now = new Date(2026, 11, 6, 19, 0, 0);

  it('converte ida e volta entre o campo local e ISO', () => {
    const value = '2026-12-07T08:30';
    const iso = localInputToIso(value);
    expect(iso).not.toBeNull();
    expect(toLocalInputValue(new Date(iso!))).toBe(value);
  });

  it('rejeita vazio, inválido e demasiado próximo', () => {
    expect(checkSchedule('', now)).toEqual({ ok: false, reason: 'empty' });
    expect(checkSchedule('amanhã', now)).toEqual({ ok: false, reason: 'invalid' });
    expect(checkSchedule('2026-12-06T19:03', now)).toEqual({ ok: false, reason: 'too_soon' });
    expect(checkSchedule('2026-12-05T10:00', now)).toEqual({ ok: false, reason: 'too_soon' });
  });

  it('aceita uma data com antecedência suficiente', () => {
    const res = checkSchedule('2026-12-07T08:30', now);
    expect(res.ok).toBe(true);
    if (res.ok) expect(new Date(res.iso).getTime()).toBe(new Date(2026, 11, 7, 8, 30).getTime());
  });

  it('sugere o dia seguinte às 09:00', () => {
    expect(suggestedSchedule(now)).toBe('2026-12-07T09:00');
  });
});
