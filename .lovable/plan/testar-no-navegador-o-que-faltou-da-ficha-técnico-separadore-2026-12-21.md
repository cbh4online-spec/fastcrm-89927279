# Testar no navegador o que faltou da ficha «Técnico (separadores)»

## Objetivo
Fechar os três pontos do pedido que ficaram só cobertos por testes automáticos, experimentando-os no navegador com sessão, na pré-visualização (sem publicar o site).

## O que já está confirmado
- O modelo «Técnico (separadores)» existe e a Vigia Total tem-no publicado desde 20 dez.
- O campo «Conteúdo da embalagem» existe na base de dados e na vista pública, sem custos.
- Nenhum produto tem ainda conteúdo da embalagem preenchido.

## Passos

1. Preparação
   - Entrar na pré-visualização com a conta jorge.cardoso@digital4ads.pt, no espaço Vigia Total.
   - Ver se o artigo 10XAJ-BRANDPLATES-B já existe na Vigia Total e em que estado está (só leitura).
   - Preparar um ficheiro pequeno de teste com 2 ou 3 linhas reais do catálogo Visiotech (incluindo o 10XAJ-BRANDPLATES-B), em vez do ficheiro completo de 51 MB.

2. Importação Visiotech de ponta a ponta (critério 7)
   - Em Produtos, abrir a importação por lote, escolher «Atributos do fornecedor: Visiotech» e importar o ficheiro de teste.
   - Confirmar na base de dados que o 10XAJ-BRANDPLATES-B ficou com 3 itens, sem HTML.
   - Repetir a importação depois de alterar a lista à mão: a lista manual não pode ser substituída.
   - Confirmar que preços, stock e estado dos artigos importados não mudaram.

3. Campo no editor de produto
   - Abrir o artigo, acrescentar, alterar e remover itens em «Conteúdo da embalagem» e guardar.
   - Reabrir e confirmar que ficou gravado; confirmar também que um rascunho por guardar recupera a lista (correção da última revisão).
   - Abrir a ficha pública do artigo: o separador «Conteúdo da embalagem» aparece com os itens e `#tab=conteudo` abre-o diretamente; a 375 px aparece em acordeão.

4. Janela de pré-visualização em Templates da loja
   - No bloco «Página de produto», trocar entre «Clássico (empilhado)» e «Técnico (separadores)» e abrir a pré-visualização de cada um.
   - Confirmar que a pré-visualização mostra a arrumação escolhida com um produto real da loja e que fechar sem guardar não altera o rascunho nem o publicado.
   - Não publicar nem descartar nada na Vigia Total.

5. Fecho
   - Corrigir apenas falhas encontradas nestes três pontos, com teste a acompanhar.
   - Relatório curto: o que passou, o que falhou e o que foi corrigido, com capturas nos Ficheiros.

## Efeitos em dados reais
- O passo 2 e o passo 3 gravam «Conteúdo da embalagem» num artigo real da Vigia Total (visível na loja no ar, porque a loja já usa os separadores). O conteúdo é o do próprio fornecedor para esse artigo, por isso fica correto; no fim reponho a lista do fornecedor depois das edições de teste.
- Se o artigo não existir na Vigia Total, uso outro artigo Visiotech já existente na loja, em vez de criar um artigo novo.
- Nada é publicado, nenhum template é alterado e não são enviadas mensagens.

## Fora deste plano
- Os 4 testes antigos do template de mobiliário que continuam a falhar.
- Preencher a embalagem em todo o catálogo Visiotech.
- Publicar o site.

## Detalhes técnicos
- Navegador: Playwright em `/tmp/browser/product-tabs-followup/`, 1280×1800 e 375 px, sessão real.
- Verificação dos dados: leituras a `products.package_contents` e à vista `public_store_products`.
- Ficheiros prováveis em caso de correção: `BatchSKUImportDialog.tsx`, `CreateProductDialog.tsx`, `TemplatePreviewDialog.tsx`, `StoreTemplatesPage.tsx`, `supplierAttributes.ts`.
