# Publicar store-business-quote e confirmar configuração

1. Publicar a função `store-business-quote` tal como está no repositório, sem alterar código.
2. Chamar a função com POST `{"action":"config","store":"ajax"}`.
3. Confirmar que a resposta traz `"enabled": true`.
4. Se não vier `true`, ler os registos da função e o `store_settings.business_page` da loja `ajax` e reportar a causa, sem alterar nada.

## Detalhes técnicos
- Deploy via ferramenta de deploy de edge functions.
- Teste via chamada direta à função; diagnóstico só com consultas de leitura.
