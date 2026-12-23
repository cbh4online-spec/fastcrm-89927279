# Categorias centralizadas (dez 2026)

Uma só fonte de categorias: `product_categories`, gerida em «Categorias da Loja»
(`/dashboard/store-categories`) e em Produtos → Categorias (o mesmo componente). A ficha do
produto, a loja pública, os templates, o sitemap e o feed usam esta árvore.

## Regras

- Um produto tem **uma** categoria (`products.store_category_id` + `products.category` com o nome).
- A ficha escolhe a categoria em campos em cascata (categoria principal → subcategoria → …, sem
  limite de níveis), sem texto livre.
- **Nenhum fluxo cria categorias a partir do texto do produto** (todos os workspaces). Texto sem
  correspondência fica por ligar e aparece em `product_category_link_review` (0246).
- A tabela antiga `store_categories` é só leitura (lista de consulta em «Categorias da Loja»).
  Remover só depois de confirmar em produção que nenhum fluxo a usa.
- Nada é fundido automaticamente.

## Fluxos que deixaram de criar categorias

| Fluxo | Antes | Agora |
|---|---|---|
| Gatilho `trg_sync_product_store_category` → `resolve_store_category_id` (qualquer escrita de `products.category`: feeds de fornecedor `supplier-feed-sync` com categorias sugeridas por IA, enriquecimento IA em lote `useBulkAICommerceEnrich`, criação por OCR, assistente IA, edições) | Criava a categoria com o texto (exceto Ajax) | Só liga a uma categoria existente; senão fica por ligar (0249) |
| `useProducts`: criar, editar e importar em lote (`ensureCategoryExists`) | Inseria em `product_categories` | Removido; a importação avisa quais categorias não existem |
| Loja → criar produto rápido (`StoreQuickProductDialog` → `ai-product-assistant` modo `ensure-store-category`) | Criava em `store_categories` com descrição e imagem geradas por IA; o gatilho criava outra em `product_categories` | Só procura em `product_categories` (nome exato, única, ativa); sem chamadas de IA; sem correspondência, produto criado sem categoria e aviso |
| «Categorias da Loja» (`StoreCategoriesPage`) | Criava/alterava/apagava `store_categories` (não usada pela loja) | Abre a gestão central; lista antiga só leitura |
| Criação rápida no telemóvel (MQPC) | Escolhia de `store_categories` e enviava esse id a `product-quick-create`, que espera um id de `product_categories`: o gatilho anulava-o e o produto ficava **sem categoria** (confirmado no código) | Escolhe da gestão central em cascata; a sugestão da IA só preenche com correspondência exata e única |

Criar categorias continua possível só pela gestão central (diálogo de categoria) e pela conversão
de caminhos abaixo, depois de revisão.

## Caminhos escritos no nome → hierarquia (0249)

`propose_category_hierarchy_from_paths(workspace, p_apply default false)` (SECURITY INVOKER):

- Considera nomes com ` > ` (espaços dos dois lados), ex.: «Mobiliário > Sofás > Chaise Longue».
- Simulação por omissão: devolve o plano e não grava nada.
- Ao aplicar: cria só os superiores em falta usados por caminhos sem conflito (slug único), depois
  muda `parent_id` e o nome para o nome curto **mantendo id e slug**. O gatilho de renomear (0246)
  atualiza o texto dos produtos ligados. Visibilidade, estado, imagens e descrições não mudam.
- Conflitos (a categoria não é alterada, `acao = 'rever'`):
  - `nome_curto_ja_existe`: outra categoria do workspace já tem esse nome;
  - `nome_curto_repetido`: dois caminhos acabam no mesmo nome curto (ex.: «Quarto > Camas» e «Sala > Camas»);
  - `caminho_repetido`, `caminho_invalido`, `ja_tem_superior`;
  - `superior_ambigua` (dois superiores possíveis com o mesmo nome), `superior_com_nome_repetido`
    (o superior a criar já existe com esse nome noutro sítio), `superior_em_conflito` (propagado ao ramo).

### Como correr (editor SQL do Lovable Cloud)

1. Aplicar `drizzle/migrations/0249_category_paths_to_hierarchy.sql`.
2. Simulação: `select * from propose_category_hierarchy_from_paths('<workspace_id>');`
3. Rever as linhas `rever`; corrigir à mão em «Categorias da Loja» se preciso (renomear ou escolher o superior).
4. Só com autorização: `select * from propose_category_hierarchy_from_paths('<workspace_id>', true);`

## Limitações conhecidas

- A correspondência por texto mantém a regra antiga: com nomes repetidos, liga à primeira de topo.
  Os produtos ligados por id não são afetados.
- `store_categories` e a sua coluna `image_url` não são copiadas; imagens úteis têm de ser postas à mão
  na gestão central.
- Possível erro por verificar: o sitemap gera `/store/<loja>/catalog/<slug da categoria>`, rota que serve catálogos.

## Mover e reordenar (0250)

- Hierarquia = `parent_id`; ordem = `position` dentro de cada nível (ordem da loja online, gestão e templates).
- Um movimento = `move_product_category(categoria, novo_superior, ordem_completa_do_destino)` (SECURITY INVOKER,
  numa transação, bloqueio por workspace). Recusa ciclos, outro workspace e listas desatualizadas
  (outra pessoa mudou o nível entretanto). Renumera o nível de origem.
- Nunca muda id, slug, nome nem produtos: associações e `?category=<id>` mantêm-se.
- Gestão: arrastar pela pega (rato; toque longo de 250 ms; teclado com espaço/setas/Esc e anúncios em português).
  Largar no topo de uma linha = antes dela; no resto da linha = subcategoria; zona «Tornar categoria principal».
  Alternativas explícitas no menu da linha: «Mover para categoria…», «Subir», «Descer».
- Confirmação quando muda de nível e: há produtos ligados (a própria ou subcategorias, contados no servidor),
  o destino está oculto/inativo, ou já existe uma categoria com o mesmo nome no destino. Reordenar no mesmo nível não pede.
- Seletores da ficha (e criação rápida): ordem alfabética sem distinguir maiúsculas/acentos; não altera `position`.
