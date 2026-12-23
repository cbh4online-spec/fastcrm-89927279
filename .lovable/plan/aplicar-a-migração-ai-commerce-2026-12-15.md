# Aplicar a migração AI Commerce

## Diagnóstico
- O ficheiro `drizzle/migrations/0259_ai_commerce_bulk_server.sql` existe no repositório atual, sem alterações locais.
- O histórico da base de dados chega à migração 0258; a 0259 está registada no repositório e pendente.
- A consulta à base de dados não encontrou `ai_commerce_bulk_status` nem `ai_commerce_bulk_start`.
- A lista de tarefas agendadas não contém `ai-commerce-bulk-worker`.

## Execução
1. Aplicar o SQL da migração 0259 exatamente como está, pelo mecanismo de migrações do Lovable Cloud, sem editar o ficheiro nem o código da aplicação.
2. Confirmar por consulta que existem as funções `public.ai_commerce_bulk_status(uuid)` e `public.ai_commerce_bulk_start(uuid, text)`.
3. Confirmar pela listagem de agendamentos que `ai-commerce-bulk-worker` existe, está ativa e tem periodicidade de um minuto.
4. Comunicar o resultado ou o erro exato, sem corrigir código, implantar funções ou publicar o site.

## Critérios de aceitação
- SQL original aplicado sem modificações.
- Ambas as funções presentes na base de dados.
- Tarefa agendada presente e ativa.
- Nenhuma execução manual de preenchimento de produtos.

## Riscos e limites
- A periodicidade original representa 1440 execuções por dia; o pedido HTTP ao worker só ocorre quando existe uma tarefa de preenchimento em curso. Mantém-se esta periodicidade, como pedido.
- A aplicação atualiza os registos de migração geridos pela plataforma; não altera o código da aplicação.
- Se a aplicação falhar ou o agendamento não aparecer, reportar o impedimento sem modificar o SQL.
- Confirmar a existência do agendamento não confirma a implantação nem o funcionamento da função que processa os produtos; esses testes estão fora do pedido.
