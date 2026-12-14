# Corrigir as margens calculadas na ficha de produto

## Validação dos valores do ecrã
Dados: PVP 19,90 € c/IVA (16,18 € s/IVA, IVA 23%), custo direto 5 €, custo operacional 25% sobre o preço de venda.

| | Mostrado | Correto (sobre o valor sem IVA) |
|---|---|---|
| Margem Bruta | 14,90 € (74,9%) | 11,18 € (69,1%) |
| Custo operacional | 4,98 € | 4,05 € |
| Margem Contribuição | 9,92 € (49,9%) | 7,14 € (44,1%) |

Os valores mostrados estão errados: foram calculados sobre o preço com IVA (19,90 €).

## Causa (confirmada no código)
Em `CreateProductDialog.tsx`, as margens retiram o IVA com `parseFloat(taxRateEstimate) || 0`. O campo está vazio, por isso a taxa usada é 0% e nada é retirado, enquanto a caixa «IVA» mostra 23% por omissão (`taxRateEstimate || "23"`). O mesmo valor alimenta ainda o campo «Imposto» dos custos.

## Alterações
1. Usar nas margens a mesma taxa que o seletor de IVA mostra (por omissão 23%), para o preço sem IVA ser sempre 16,18 € neste exemplo.
2. Separar o «Imposto» (custo estimado) do IVA, para que preencher um não mude o outro — verificar primeiro como é gravado e manter a gravação atual.
3. Rever o aviso «margem abaixo de 10%», que usa os mesmos números.
4. Teste com este exemplo: 69,1% e 44,1%.

## Critérios de aceitação
- Este produto mostra Margem Bruta 11,18 € (69,1%) e Contribuição 7,14 € (44,1%).
- Com «Preço base inclui IVA» desligado, as margens usam o preço tal como está.
