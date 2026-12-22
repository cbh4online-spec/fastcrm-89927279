/**
 * Variações de texto de um passo de sequência: a mensagem e até 4 variações (5 textos), escolhidas de
 * forma estável por pessoa. A mesma conta existe no servidor (`sequence_step_text`, usada pelo envio
 * automático) e é testada em paridade em `src/test/sequenceStepVariantsSql.test.ts`.
 */
export const MAX_SEQUENCE_VARIANTS = 4;

/** Textos utilizáveis, pela ordem: a mensagem primeiro, depois as variações preenchidas. */
export function sequenceTextOptions(body: string | null | undefined, variants: readonly string[] | null | undefined): string[] {
  return [body ?? "", ...(variants ?? [])].filter((text) => text.trim() !== "");
}

/** O texto desta pessoa neste passo. Sem variações, é sempre a mensagem. */
export function pickSequenceText(
  body: string | null | undefined, variants: readonly string[] | null | undefined,
  personId: string | null | undefined, position: number | null | undefined,
): string {
  const options = sequenceTextOptions(body, variants);
  if (options.length === 0) return body ?? "";
  const hex = (personId ?? "").replace(/-/g, "").slice(-8);
  if (options.length === 1 || !/^[0-9a-f]{8}$/i.test(hex)) return options[0]!;
  return options[(parseInt(hex, 16) + Math.max(position ?? 0, 0)) % options.length]!;
}

/** Variações a guardar: sem vazias, no máximo 4. */
export function cleanSequenceVariants(variants: readonly string[] | null | undefined): string[] {
  return (variants ?? []).filter((text) => text.trim() !== "").slice(0, MAX_SEQUENCE_VARIANTS);
}

/** Um endereço no texto (https://, www. ou wa.me/). */
export function textHasLink(text: string | null | undefined): boolean {
  return /(https?:\/\/|\bwww\.|\bwa\.me\/)\S/i.test(text ?? "");
}

/** A primeira mensagem de WhatsApp a quem nunca escreveu não deve levar um link. */
export function firstMessageHasLink(step: { channel: string; message_body?: string | null | undefined; message_variants?: readonly string[] | null | undefined }, index: number): boolean {
  return index === 0 && step.channel === "whatsapp" && sequenceTextOptions(step.message_body, step.message_variants).some(textHasLink);
}
