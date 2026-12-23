-- Zonas de envio por código postal (Loja → Definições → Envios).
--
-- Até aqui uma zona só distinguia países, por isso Portugal Continental, Madeira e Açores
-- (todos «PT») tinham de ter o mesmo preço. Com esta coluna uma zona pode limitar-se a
-- códigos postais do país:
--   * cada entrada é um intervalo «9000-9999» (compara os primeiros algarismos) ou um
--     prefixo «9»;
--   * NULL ou vazio = o país todo (comportamento anterior, nada muda nas zonas existentes);
--   * uma zona com códigos postais tem prioridade sobre a zona do mesmo país sem códigos
--     (_shared/storeShipping.ts → findZone).
-- O checkout passa a pedir o código postal quando o país escolhido tem zonas por código postal.

ALTER TABLE public.shipping_zones
  ADD COLUMN IF NOT EXISTS postal_codes text[];

COMMENT ON COLUMN public.shipping_zones.postal_codes IS
  'Intervalos (9000-9999) ou prefixos (9) de código postal servidos pela zona dentro dos países; NULL/vazio = o país todo.';
