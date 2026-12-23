import { describe, expect, it } from 'vitest';
import { normalizeZapiInstancePhone, resolveZapiInstancePhone } from '../../../supabase/functions/_shared/zapiInstancePhone';

const INSTANCE = '3F2AB27A354CB2F2EFBFFA4054C6596D';
const PHONE = '351925990747';

describe('telefone da instância Z-API', () => {
  it('aceita telefone internacional e JID de telefone, não identificadores', () => {
    for (const value of [PHONE, '+351 925 990 747', `${PHONE}@c.us`, `${PHONE}@s.whatsapp.net`]) {
      expect(normalizeZapiInstancePhone(value, INSTANCE)).toBe(PHONE);
    }
    for (const value of [INSTANCE, '327354240546596', '120363430376271432-group', '4642943565855@lid', '', null]) {
      expect(normalizeZapiInstancePhone(value, value === '327354240546596' ? value : INSTANCE)).toBeNull();
    }
  });

  it('status e mudança preservam telefone quando /me só devolve id da instância', () => {
    expect(resolveZapiInstancePhone({ id: INSTANCE }, PHONE, INSTANCE)).toBe(PHONE);
    expect(resolveZapiInstancePhone({ phone: INSTANCE, id: INSTANCE }, PHONE, INSTANCE)).toBe(PHONE);
  });

  it('remove valor inválido se não existe telefone confirmado', () => {
    expect(resolveZapiInstancePhone({ id: INSTANCE }, INSTANCE, INSTANCE)).toBeNull();
  });

  it('um telefone válido do perfil substitui o anterior', () => {
    expect(resolveZapiInstancePhone({ phone: '+351 912 345 678', id: INSTANCE }, PHONE, INSTANCE)).toBe('351912345678');
    expect(resolveZapiInstancePhone({ id: `${PHONE}@c.us` }, null, INSTANCE)).toBe(PHONE);
  });

  it('callback sem telefone ou com identificador preserva o telefone anterior', () => {
    expect(resolveZapiInstancePhone({ phone: INSTANCE }, PHONE, INSTANCE)).toBe(PHONE);
    expect(resolveZapiInstancePhone({ phone: null, id: '+351 912 345 678' }, PHONE, INSTANCE)).toBe('351912345678');
    expect(resolveZapiInstancePhone({}, PHONE, INSTANCE)).toBe(PHONE);
  });
});