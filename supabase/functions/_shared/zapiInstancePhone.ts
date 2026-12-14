/** Instance IDs, group IDs and LIDs are never WhatsApp phone numbers. */
export function normalizeZapiInstancePhone(raw: unknown, instanceId?: string | null): string | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const value = String(raw).trim();
  if (!value || value === instanceId) return null;
  const phone = value.replace(/@(c\.us|s\.whatsapp\.net)$/i, '');
  if (!/^\+?[\d\s().-]+$/.test(phone)) return null;
  const digits = phone.replace(/\D/g, '');
  return /^[1-9]\d{7,14}$/.test(digits) && digits !== instanceId ? digits : null;
}

/** Only a validated profile phone (or phone-shaped id) may replace a valid saved phone. */
export function resolveZapiInstancePhone(
  profile: { phone?: unknown; id?: unknown } | null | undefined,
  previous: unknown,
  instanceId?: string | null,
): string | null {
  return normalizeZapiInstancePhone(profile?.phone, instanceId)
    ?? normalizeZapiInstancePhone(profile?.id, instanceId)
    ?? normalizeZapiInstancePhone(previous, instanceId);
}