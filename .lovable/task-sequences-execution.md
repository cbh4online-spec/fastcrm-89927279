# Prompt 2 — execução

- Criar apenas a gestão de sequências dentro das Tarefas; dados e autorização existentes não mudam.
- Separar lista, editor, campos dos passos e pré-visualização; manter filtros e editor no URL.
- Centralizar leituras e mutações no hook do workspace. Guardar campos e passos antes da única chamada de reordenação.
- Validar intervalos, nomes e datas de Lisboa com testes; verificar criação, edição, arquivo, permissões e 375 px no navegador.
- Não tocar na sequência PHARLISS nem criar tarefas. As gravações do editor são várias operações existentes, não uma transação: em erro, preservar o rascunho e reler ao reabrir.