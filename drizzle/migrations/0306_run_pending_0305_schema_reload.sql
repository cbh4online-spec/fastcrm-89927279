-- Sem alterações de esquema. Este passo existe só para o migrador correr a 0305_product_store_slug_history,
-- que já estava no registo do main e ainda não tinha sido aplicada à base de dados.
NOTIFY pgrst, 'reload schema';