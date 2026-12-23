# Verificar uma publicação no Lovable

O ficheiro `/sw.js` pode já vir do build novo enquanto o HTML servido ainda aponta
para um build antigo. Para confirmar o que está publicado em fastcrm.metodopare.ai:

1. Ler o `assets/index-*.js` referido no HTML da página (pedido com `cache: 'no-store'`).
2. Comparar o cabeçalho `x-deployment-id` do HTML com o do `/sw.js`.
3. Confirmar que o chunk de rotas carregado contém a página nova.
