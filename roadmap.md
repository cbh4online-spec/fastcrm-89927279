
## Ficheiros públicos da loja no domínio próprio (pedido 2026-12-18)
- [x] Gerar llms.txt, robots.txt e sitemap.xml a partir das definições da loja; função `store-public-files` publicada e testes vitest.
- [ ] Pôr o vigiatotal.com atrás do Cloudflare (proxy) e associar o Worker `cloudflare-worker-store-domain.js` às 5 rotas (ficheiros da loja + páginas da loja com título/descrição/JSON-LD próprios) — depende de o dono criar a conta/zona no Cloudflare e mudar os nameservers; ajudar passo a passo.

- [x] Corrigir violação de `entity_activities_activity_type_check` (tipo `message_sent` no registo de mensagens WhatsApp) — constraint alargada na migration 0005.

## Telefone da ligação Z-API (2026-12-14)
- [x] Corrigir apenas o telefone inválido da ligação myMYA Hub, mantendo instância e credenciais; alteração auditada.
- [x] Proteger status, mudança de instância, webhook e comparação de participantes; quatro funções implantadas, 47 testes aprovados; acesso ao grupo confirmado com respostas reais (telefone oculto por LID, identidade de /device).
- [x] Verificar atualização de estado (200, telefone preservado) e abertura da conversa no navegador sem enviar mensagens reais. Layout móvel existente tem cortes; erros de recursos/ligação do preview observados, fora do âmbito. Envio final não executado.

## Project monitoring (2026-10-27)
- [ ] Reputação FastMatch: problema confirmado; aguarda aprovação do plano de cálculo autoritativo e proteção de escrita.
- [x] Corrigir origem na importação após «Já enviei»; não agendar follow-ups de prospeção que a conversão cancela. Testes aprovados, sem criar leads reais.
- [x] Webhook: segredo da loja já configurado; corrigir checkout inicial pago de subscrição, preservando assinatura e idempotência. 13 testes isolados aprovados; sem cobrança real.
- [x] Preços Meta: remover IVA duplicado; catálogo ativo Ajax confirmado em 828,52 EUR para FIBRA-KIT1-PRO-4G-W.
- [ ] Mapa de Eventos: política bloqueia administradores; catálogo também vazio para super admin (0 registos). Aguarda aprovação do plano de acesso e conteúdo.
- [x] Vendedor: invalidar companies em vez de companys; teste do seletor confirma atualização da lista e detalhe.

## Faturação (pedido 2026-09-02)
- [ ] Permitir editar datas das faturas (emissão / vencimento) na listagem e no detalhe.
- [ ] Corrigir KPI "Recebido" — não reflete as faturas pagas.
- [ ] Garantir que os valores respeitam o IVA configurado nos produtos.

## Produtos / WhatsApp (pedido 2026-09-02)
- [x] Ficha de produto: "Preço Base (s/IVA)" mostrava o valor de catálogo c/IVA quando `tax_included = true`.
- [x] Mensagem na inbox (Messenger/GHL) gravada localmente sem envio real — deteção GHL alargada + guarda contra falso sucesso.

## Loja pública (pedido 2026-09-16)
- [x] Pesquisar artigos por SKU, código de barras, código SAF-T e SKU de variante, com isolamento por workspace.

## Estabilidade e desempenho (pedido 2026-09-16)
- [x] Corrigir recuperação de chunks desatualizados e evitar ciclos de reload da PWA.
- [x] Reduzir o carregamento inicial com rotas principais e ferramentas de desenvolvimento lazy.
- [x] Validar landing, autenticação e loja em desktop; landing também validada em mobile.

## Integração mymia.world (pedido 2026-09-24)
- [ ] Obter chave de serviço do mymia.world e guardar em MYMIA_SOURCE_SERVICE_KEY; testar "Ver o que existe" e sincronizar.

## Resend como módulo do marketplace (pedido 2026-10-02)
- [x] Ligar o Resend ao projeto.
- [x] Criar módulo "Emails (Resend)" no marketplace; campanhas só enviam com o módulo ativo.

## Etapas das oportunidades (pedido 2026-10-06)
- [x] Aplicar percurso vertical com nomes completos, etapa atual destacada e avanço contextual; validado isoladamente em desktop e mobile, incluindo avanço, loading e última etapa.
- [ ] Confirmar na ficha real — a sessão de teste não carregou o percurso da oportunidade.

## Alertas e ficha de contacto (pedido 2026-10-06)
- [x] Repor largura integral e cartões compactos nos alertas mobile, filtros em duas colunas; validado com alerta real a 360/393/1280 px, margens de 12px, Acompanhamentos completo, Abrir desobstruído, sem overflow; nove testes aprovados e build OK, sem marcar alertas como lidos nem publicar.
- [x] Corrigir filtros e textos dos alertas, espaço inferior e proteção das ações contra o Copilot; validado com alerta real a 360/393 px e desktop sem marcar como lido.
- [x] Corrigir consulta da próxima tarefa (instância resolvida, campos reais, pending, invalidação e erro explícito) e regresso direto à lista, incluindo contacto indisponível.
- [ ] Validar próxima tarefa e regresso dentro da ficha real do André — sessão disponível sem contactos nos workspaces relevantes; não existem tarefas nesses workspaces na base consultada.

## Desempenho produtos/loja (pedido 2026-10-08)
- [x] Recuperação de atualização com limites de tempo, sem ciclo e sem recarregar no checkout.
- [x] Lista de produtos no telemóvel: 25 cartões de cada vez, pesquisa/filtros sobre o catálogo completo.
- [x] Espera pelo espaço de trabalho antes de decidir enviar para /onboarding.
- [x] Loja: uma só leitura para categorias e marcas; árvore de categorias partilhada.
- [x] Ícone do site 838 KB → 2,6 KB.
- [ ] Validar /dashboard/products com sessão owner Ajax real (medida autenticada não feita).

## Navegação de Prospeção (pedido 2026-10-09)
- [x] Reunir acessos reais numa secção própria entre Clientes e Vendas, sem duplicações ou alterações funcionais.
- [x] Garantir menu lateral no Extrator Instagram e abertura/destaque da secção ativa, incluindo móvel/recolhido.
- [x] Executar testes de navegação e verificar a prévia, sem publicação nem alterações ao servidor. Oito testes aprovados; navegação desktop, móvel e recolhida confirmada; build automático OK. Suite alargada tem duas falhas anteriores (billing e /admin); observado erro de locale alheio à navegação.

## WhatsApp — concluir integração (2026-10-30)
- [x] Fase 1 diagnóstico: Z-API desligado em PHARLISS («Client-Token not allowed») e myMYA Hub (subscrição da instância expirada); 0 mensagens em 30 dias exceto 9 recebidas a 01/10.
- [ ] Fase 2–4 (ficha, extensão piloto, envios automáticos) — bloqueado: religar Z-API pelo utilizador + escolher workspaces piloto.
- [x] Extensão v0.5.0 ativa para piloto myMYA Hub (falta teste do utilizador)

## WhatsApp Business Oficial (pedido 2026-10-30)
- [x] Add-on 49 €/mês por número; pedido pelo dono, aprovação pelo super admin (Definições → Canais).
- [x] Ligar o número +351 925 990 747 só ao METODOPARE e enviar pela Meta (texto 1:1). Falta teste real de envio.
- [ ] Receber respostas no CRM — exige mudar a estrutura da aplicação (decisão do utilizador).

- Gerir modelos oficiais Meta (feito: criar/listar/apagar). Por fazer: enviar modelo aprovado fora das 24 h a partir da Nova Mensagem/Inbox.

- [x] Gestor de modelos Meta (rascunhos, secções A–E, média, botões, versões, envio de aprovados)
- [ ] Receber respostas/estados da Meta e correr ações dos botões — bloqueado: requer mudança para stack moderna

## Portal de serviços (2026-11-02)
- [x] Completar o resumo de avenças, projetos, suporte e horas no portal de serviços, sem alterar o portal de loja; nove testes passaram e compilação sem erros.
- [x] Validar saldo partilhado, exclusão de tempo não faturável, horas extra e recusa da sessão sem acesso (42501, sem dados); função sem acesso anónimo.
- [ ] Confirmar resumo e navegação com cliente autorizado do Método PARE — a sessão disponível não tem perfil de cliente neste workspace.

## Importação histórica PHARLISS (2026-11-18)
- [x] Fixar compatibilidade `xlsx`/`done` da RPC atual numa migração aditiva, sem importar nem alterar o catálogo.
- [x] Permitir reutilizar o mesmo ficheiro noutra edição no passo 5, limpando apenas o estado da execução anterior.
- [x] Validar localmente sem escritas na produção e sem publicar.
- [x] Histórico de mensagens: conversas acessíveis por telefone nas fichas de lead/contacto e na cronologia; seis testes aprovados, mensagens reais da Karine confirmadas nas duas fichas, telemóvel sem overflow e sem erros de execução; sem alterar permissões ou enviar mensagens.
- [x] Limitar prévia e importação às ocorrências integralmente mapeadas para a edição/curso escolhidos, com contagens e avisos locais.

## IVA das propostas (2026-11-26)
- [x] Respeitar preços de catálogo com IVA incluído na criação e edição; cinco testes aprovados e rascunho da Karine confirmado após refresh: 16,18 € + 3,72 € IVA = 19,90 €, custos intactos. Vistas Gestão/Documento verificadas sem erros; layout móvel existente apresenta cortes (não alterado neste pedido).

## Publicação Meta Lead Ads (2026-11-28)
- [x] Publicação das 22:09 UTC: main alinhada com origin/main (f6b6394e4), meta-lead-ads-manage publicada, compilação automática OK e 20 testes Meta aprovados; análise de segurança concluída sem resultados críticos, preparada para solicitar publicação do site.
- [x] Main confirmada; 0159 aplicada pelo migrador (registo idempotente adicional 0160); três funções publicadas; compilação automática OK e 20 testes Meta aprovados, sem alterar ENSI.
- [x] Validação final concluída e aplicação preparada para o pedido de publicação.
- [x] Seguimento Meta: main alinhada com origin/main; 0161 aplicada pelo migrador (registo idempotente 0162), quatro opções e trigger confirmados antes do deploy de meta-lead-ads-manage; compilação automática OK e 20 testes Meta aprovados. Preparado para solicitar publicação.
- [ ] Cliente 360º: o cálculo não produz notas porque o SQL usa um estado de pedido de suporte inexistente («cancelled») — decisão do utilizador: deixar por agora

## Sequências de tarefas — Prompt 1 (2026-12-05)
- [x] Criar dados, encadeamento e RPC com as adaptações autorizadas, sem alterar interface ou funções existentes.
- [x] Validar encadeamento, paragens, reordenação e permissões em transações revertidas; reaplicação dos ficheiros passou numa base temporária, 314 tarefas existentes intactas, compilação OK.

## Sequências de tarefas — Prompt 2 (2026-12-05)
- [x] Montar separador e editor com URL, filtros e permissões, mantendo as vistas existentes.
- [x] Centralizar leituras e gravações, reordenação por RPC e pré-visualização em dias de Lisboa.
- [x] Validar 20 testes e fluxo real no workspace QA isolado, incluindo 375 px e conta sem gestão; 314 tarefas e sequência PHARLISS intactas, sem alterações ao esquema ou publicação.
- [ ] Repetir os critérios no myMYA Hub com gestor autorizado — a conta de teste só tem acesso ao workspace QA; dados PHARLISS confirmados apenas por leitura.

## Sequências de tarefas — Prompt 3 (2026-12-05)
- [x] Confirmar assinaturas nas migrações e acrescentar quatro ferramentas MCP; inscrição/paragem por RPC e sucessora exclusivamente pelo trigger.
- [x] Paginar tarefas com filtros no servidor e consulta em lote dos passos, sem alterar interface, esquema ou create_task.
- [x] Seguir a regra literal do documento para prazos com segundos — confirmado pelo utilizador; regra histórica da interface não alterada.
- [x] Validar testes do conector, regeneração automática e âmbito; compilação OK. Suite geral apresenta oito falhas em quatro ficheiros alheios ao conector, mantidos intactos.
- [ ] Validar ferramentas novas numa sessão OAuth após republicação — a revisão nova ainda não está publicada.

## Etiquetas públicas da loja (2026-12-06)
- [x] Confirmar etiquetas na ficha e pesquisa por etiqueta com produto real Ajax (computador e telemóvel), mantendo filtros e pesquisa existentes e tolerando falhas de leitura; sem alterações à base de dados ou publicação.

## Sequências — extensão de dados (2026-12-06)
- [x] Aplicar sete blocos aditivos: passos, inscrições, tarefas, janela, fila, funções e permissões (0219–0225).
- [x] Preservar a hora explícita na inscrição; usar a hora do passo sem escolha explícita — teste real 09:10/18:00 aprovado.
- [x] Validar idempotência/reversões na base isolada, integridade/datas/fluxo na base real; entregar relatório e diagnóstico, 357 tarefas intactas. RLS de papéis distintos passou isoladamente.
- [ ] Repetir isolamento com membro METODOPARE-only na produção — bloqueado: não existe membro sem acesso/bypass ao myMYA Hub; não alterar contas neste pedido.

## Sequências — editor de mensagens (2026-12-06)
- [x] Mostrar Todas por omissão, filtros URL, estado calculado e ativação otimista com confirmação.
- [x] Ligar mensagens/modo/modelos, variáveis no cursor, pré-visualização de leads e gravação automática validada.
- [x] Validar fluxo real no workspace QA, persistência, recuperação de erro e 375 px; 36 testes aprovados, build OK. Pré-visualização com duas leads validada com resposta simulada (QA sem leads), sem alterações de esquema, funções externas ou envios.

## Sequências — execução diária (2026-12-06)
- [x] Mostrar mensagem e confirmação manual nas tarefas, sem escrita direta no histórico; envio oculto porque send-sequence-whatsapp devolve 404.
- [x] Envio automático de passos WhatsApp só com texto (Z-API), pela sessão do utilizador com o FastCRM aberto: limite diário, intervalo entre envios e pausa quando a pessoa responde. Passos com modelo Meta continuam sem emissor.
- [x] Ligar bloco da lead a inscrições/histórico, pausa/paragem e inscrição pelo fluxo existente; retoma só de tarefa manual pendente por gestor, conforme permissões existentes.
- [x] Atualizar inscrição em lote, hora futura de Lisboa, janela e seleção sem perder filtros.
- [x] 56 testes aprovados; QA autenticado real do estado vazio e simulado dos controlos/inscrições; 375 px sem scroll horizontal. Lead descartável e acesso de teste removidos.
- [ ] Validar envio real, resposta 409 e persistência/encadeamento de uma inscrição com log real — bloqueado: endpoint de envio ausente; nenhuma inscrição/log existente na base e nenhuma lead de teste de envio indicada. Não alterar o motor neste pedido de interface.

## PR #36/#37 — build e avisos de tarefas (2026-12-06)
- [x] Verificar o build Lovable: main integrada passou seis builds consecutivos; os registos dos dois estados falhados anteriores não estão disponíveis e não foi necessária correção de código da aplicação.
- [x] Aplicar 0226 (conversão) e 0227 (avisos); os agendamentos foram criados pelas ferramentas próprias porque o migrador recusou inspeção/HTTP em SQL, preservando funções e cadências.
- [x] Implantar task-reminders-digest com autenticação do agendador gerido e send-transactional-email com task-digest registado; 16 testes aprovados.
- [x] Confirmar task-reminders-due-soon (ID 329, */5) e task-reminders-digest (ID 330, 3 * * * *) ativos; site não publicado.

## Encaminhamento de grupos Z-API partilhados (2026-12-07)
- [x] Criar regras por instância+grupo com leitura por membros e escrita validada para gestores dos dois workspaces.
- [x] Criar as duas exceções para myMYA Hub e mover as respetivas conversas/mensagens sem apagar dados, com auditoria.
- [x] Ligar o webhook às regras e manter o destino predefinido nos restantes grupos; testes das decisões criados.
- [x] Acrescentar a escolha do workspace nas definições de WhatsApp; destinos e gravação idempotente validados com a sessão do Jorge.
- [x] Confirmar os manipuladores list_whatsapp_groups (2 grupos) e get_whatsapp_group_messages (6 mensagens) no myMYA Hub com permissões reais; endpoint externo não republicado isoladamente porque a plataforma o inclui apenas na próxima publicação da app.
- [x] Webhook publicado, 13 testes aprovados e compilação verificada; não alterar envio nem outros grupos. Uma mensagem de grupo nova não foi simulada.

## Conteúdos Z-API legíveis (2026-12-07)
- [x] Diagnosticar histórico: 11 352 mensagens; 2 611 sem original e tipo indeterminável, quatro na conversa indicada.
- [x] Interpretar os tipos documentados no webhook, Inbox e leitores MCP; webhook implantado, envio intacto e 60 testes aprovados.
- [x] Reprocessar 11 352 mensagens com 11 352 registos de auditoria, preservando dados/datas; compilação automática OK.
- [ ] Recuperar detalhes dos 2 611 desconhecidos — bloqueado: o webhook antigo não guardava payloads originais.
- [ ] Validar Inbox/MCP real com acesso ao myMYA Hub — bloqueado: sessão disponível sem organização; MCP externo depende da publicação da app.
- [x] Mostrar pergunta/opções e os votos recebidos; totais só quando fornecidos pela Z-API, sem inventar contagens históricas.

## Abertura de produtos Ajax (2026-12-15)
- [x] Paginar a listagem e agregar totais/filtros no servidor, preservando o catálogo inteiro; funções invoker 0255/0256 e índice aplicados, sem alterar produtos.
- [x] Preservar seleção entre páginas e dados das ações em lote; comparação e exportação filtrada verificadas no navegador. Exportação completa e IDs além de 1000 testados sem escritas reais.
- [x] 15 testes aprovados (incluindo RLS na base isolada); Ajax real: 25 itens/13186 ativos, última página, pesquisa, vazio, seleção, exportação, erro/recuperação; mobile 390 px: página seguinte e 20 arquivados, sem overflow. Nenhuma publicação ou alteração de produtos.

## Abertura de produtos Ajax — timeouts (2026-12-15)
- [x] Otimizar leitura escalar e caminho indexado, com permissões equivalentes e filtros/totais completos; 0261/0262 aplicadas.
- [x] Manter linhas visíveis ao atualizar, carregar resumo depois da página e não repetir timeouts automaticamente.
- [x] 17 testes aprovados; Ajax autenticado: 25/13186 produtos, leitura inicial 96–118 ms, página seguinte, pesquisa e vazio sem 500. Abertura total da prévia ~3,8 s (inclui arranque/sessão). Controlos mobile verificados; redimensionar com menu lateral aberto apresenta cortes existentes, não alterados. Compilação OK; site não publicado.

## Verificação de subscrição — timeout (2026-12-15)
- [x] Limitar esperas externas e impedir verificações simultâneas, sem alterar regras comerciais.
- [x] 18 testes aprovados: limites, fallback, períodos expirados, acesso, isolamento e recuperação; apenas check-subscription implantada. Ajax real: 200 em 1,6 s, plano ativo preservado, lista e paginação sem ecrã em branco, um pedido. Compilação OK; avisos WebSocket e recursos 404/406 da prévia fora deste âmbito; site não publicado.

## App móvel FastCRM (iPhone e Android) (pedido 2026-12-18)
- [x] Estrutura da app em `expo/`: separadores Hoje, Leads, Tarefas e Conta, ecrã Entrar, tema da marca, e as leituras no servidor (`src/routes/api/public/mobile.*`).
- [x] Ligar a entrada com a conta FastCRM: sessão guardada cifrada e renovada sozinha, escolha do espaço de trabalho, sair, mensagens em português (dados errados, sem ligação, sessão expirada). Verificado: leituras recusam pedidos sem sessão, uma conta de fora não recebe dados de um espaço alheio, entrada/sair/reabrir no Quick view.
- [x] Confirmado com a conta `jorge.cardoso@digital4ads.pt` (9 espaços) no Quick view: Hoje, Leads e Tarefas do espaço METODOPARE iguais aos dados do FastCRM. Causa do 404 em `/api/public/*` na pré-visualização: a construção falhava porque a parte de servidor tinha 67,1 MB (limite 64 MiB); as rotas passaram a deixar o código das páginas fora do servidor (`src/lib/ssr-page-stub.ts`), que ficou com 9,4 MB. Uma rota nova tem de usar o mesmo padrão.
- [ ] Depois da entrada: abrir uma lead/tarefa, concluir tarefas, marcar lead como vista, e eliminação de conta dentro da app (exigência da App Store).
- [ ] Ligar a conta App Store Connect ao projeto (envio para o TestFlight) — o cartão de ligação foi fechado sem ligar em 2026-12-19; aguarda que o dono conclua a ligação.

## Ficha pública da loja (pedido 2026-12-19)
- [x] Vista pública `public_store_products` sem custos; montra, pesquisa, carrinho, feeds, sitemap e metadados leem dela (4 funções publicadas).
- [x] Leitura direta de `products` por visitantes fechada em 2026-12-19 (antes de publicar, a pedido): sem sessão só respondem as colunas de montra; `select=direct_cost` e `select=*` dão erro de permissão; catálogo interno, estatísticas e catálogo de parceiros fechados a visitantes.
- [ ] Publicar o site: até lá, as páginas da loja no ar que pedem todos os campos dos produtos não carregam (aguarda o dono).
- [ ] Tirar o acesso aos custos a contas com sessão que não são membros da loja (portal de cliente, parceiros e fichas partilhadas ainda leem a tabela) — aguarda decisão do dono.
- [x] Título/descrição SEO da ficha, preços em formato português, texto sem «instalar», pesquisa por palavras, barra fixa só depois do botão principal.
- [x] Correções da revisão verificadas: rótulos de proposta nos cartões/listas, pesquisa completa (2 096 resultados; sugestões limitadas a 150) e carrinho digital sem prazos. 11 testes passam; botão e tipo digital simulados apenas no navegador, sem alterar produtos ou definições reais.
- Avisos adicionais observados no teste: fidelização tenta ler o slug `ajax` como UUID; leitura pública de perguntas/respostas (`product_qa`) sem permissão; registo de visita devolve 400. Não alterados nesta revisão.
- [x] Licenças/digitais sem portes nem prazo; «Pedir proposta» acima de um valor por loja (Loja → definições da ficha). Por fazer: o checkout ainda não recusa esses produtos; as licenças Hillstone estão marcadas como produto físico.
- [ ] Na pré-visualização (modo de desenvolvimento) nenhuma página muda o título nem escreve as etiquetas do cabeçalho (o arranque duplo do React retira-as); confirmar numa versão construída antes de publicar.

## Leads com o mesmo telefone — myMYA Hub (pedido 2026-12-19)
- [x] Impedir novos duplicados: regra na base de dados (só myMYA Hub), página de marcação e WhatsApp Z-API procuram a lead pelo telefone em qualquer formato; sincronização myMIA segue leads fundidas.
- [x] Fusão dos grupos seguros aplicada em 4 lotes: 397 grupos, 400 leads arquivadas por fusão, leads ativas 10 630 → 10 230; registo em `lead_merge_log` (desfazer com `lead_merge_undo`).
- [x] Revisão independente tratada: marcação não revela a ficha CRM; formulários recuperam recusas por telefone; fusão/reversão não propaga edições para outros workspaces; inscrição ativa numa secundária impede fusão. 13 testes aprovados com dados isolados; nenhuma fusão real repetida. Mensagem genérica duplicada removida da criação manual (compilação verificada; ecrã não retestado).
- [ ] 58 grupos (119 leads) «a rever» em `lead_duplicate_review` e no ficheiro «leads-mesmo-telefone-a-rever-mymya-hub.csv» — aguarda decisão do dono.
- [x] Sincronização PHARLISS → myMYA Hub liga à lead existente pelo telefone em qualquer formato (2026-12-20). Cópias recusadas desde a regra de 19/12: 0 (as 1 344 leads PHARLISS estão ligadas); reprocessamento corrido em simulação e a sério: 0 pendentes.
- [x] Revisão do reprocessamento: isolamento ao comprador aplicado (0281), sem propagação para outros espaços; documentação corrigida para indicar que o resultado é devolvido ao chamador, não guardado automaticamente.
- [x] WhatsApp: número que já é contacto liga a conversa ao contacto e não cria lead (2026-12-20; função publicada). Testado com as regras reais numa base isolada, não com uma mensagem real.
- [x] Telefone partilhado: «Abrir lead existente» e «Criar mesmo assim» com motivo na criação manual (2026-12-20). Regras testadas numa base isolada; o ecrã não foi testado no navegador com sessão e só fica no ar depois de publicar.
- [ ] Contactos e empresas duplicados pelo telefone (fusão) — fica para depois, por decisão do dono.

## Correções após a auditoria da base de dados (pedido 2026-12-20)
- [x] Alterações em falta aplicadas: marcas (0282), pesquisa sem acentos em contactos, empresas e produtos (0283, 0284) e adiar conversas (0285).
- [x] Custos por omissão das categorias fechados a visitantes sem sessão (0286); a loja continua a ler as categorias.
- [x] Loja: perguntas e respostas voltam a carregar, o contador de visitas usa a coluna certa e a saída da página grava-se pela função de registo. Verificado no navegador; por publicar.
- [x] Funções `mcp`, `create-public-lead`, `process-form-submission` e `public-booking` reimplantadas com o código atual.
- [x] Preços dos planos (`20261207120000`): aplicados a 2026-12-20 (Start/Grow/Pro, pack + utilizador, 14 dias de teste).
- [ ] Sincronizar Start, Grow e Pro com o Stripe (super admin, no painel dos planos): até lá ninguém consegue subscrever estes planos.
- [x] Custos nas linhas de propostas publicadas: leitura sem sessão fechada na base a 2026-12-20; as propostas públicas no ar só voltam a mostrar as linhas depois de publicar o site.
- [ ] Aviso por corrigir: a fidelização da loja lê o slug `ajax` como identificador (400).

## Restrição do número de WhatsApp (pedido 2026-12-22)
- [x] Prompt 1, diagnóstico dos envios: relatório nos Ficheiros (`whatsapp-restricao/`). A Z-API dá o número como desligado desde as 08h35 de 22/12.
- [x] Sequência «Pharliss — primeiro contacto» desligada a pedido do dono (22/12, 11h05); reativar em Tarefas → Sequências quando o número recuperar.
- [x] Prompt 2, limite único por número (2026-12-22, migrações 0292–0294): política e registo por número, reserva atómica, leitura para membros e alterações só por administradores. Ainda não ligado a nenhum envio (é o prompt 4).
- [x] Prompt 3, painel «Saúde do número», pausa, faixas e linha no diálogo de envio (2026-12-22, migração 0295). Verificado no navegador com a conta do dono; por publicar.
- [x] Prompt 4, todos os envios pela Z-API ligados à reserva (2026-12-22, migração 0296; `SEND_CONTROL_ENFORCED` a verdadeiro) e, conferido com o texto do prompt, pausa automática, subida gradual depois de uma restrição e variações de texto nos passos (migrações 0297–0298; 4 funções publicadas de novo). Por verificar com um envio real, porque o número está desligado; painel e editor de sequências por verificar no navegador. Site por publicar.
- [x] Revisão independente do prompt 4: quatro falhas corrigidas (0299 aplicada): falta de entrega só com confirmações recentes, oposição automática atestada pelo servidor e ligada a um envio, restrição registada mesmo durante pausa manual e teto gradual conservado quando se altera o limite definido. 78 testes passam; aviso verificado no navegador a 1280 e 390 px com respostas simuladas, sem escritas reais. Ligação Z-API republicada com callback de entrega e segredo; sequência confirmada desligada. Site não publicado.
- [ ] Pausa automática por erro da Z-API: os padrões de texto de restrição não estão confirmados com uma resposta real da Z-API; rever quando houver um exemplo.
- [ ] Pausa automática por falta de entrega e por pedidos para parar só é avaliada na tentativa de envio seguinte (não há verificação periódica com o FastCRM parado).
- [ ] Envios feitos pelo servidor (aniversários, carrinho abandonado, bots, sequência antiga) tratam uma recusa do controlo como falha, sem voltar a tentar mais tarde.
- [ ] Prompt 5, validação de ponta a ponta: depois do prompt 4.
- [ ] Página de definições corta o conteúdo à direita (já acontecia antes do painel; vê-se pior no telemóvel).
- [ ] A sequência «Pharliss — primeiro contacto» tem os passos de WhatsApp em modo manual desde 22/12 às 11h13 (alterado pelo assistente do dono): reativar a sequência não volta a enviar sozinho.
- [ ] Decidir se as 3 mensagens pendentes na fila do assistente também ficam paradas.

## Renovações e Stripe (22/12/2026)
- [x] Itens acompanham a data do contrato, valor conta itens em atraso, sincronização única com o Stripe, avisos do Stripe sem cancelamentos nem emails, alertas só de contratos ativos (migração 0301, aplicada a 22/12/2026).
- [ ] Publicar pela ordem de `docs/renovacoes-stripe.md`: migração, funções, site, sincronizar, corrigir valores.
- [ ] Tarefa diária das renovações com agendamento confirmado e chave de avisos própria por workspace.

## Registos do site myMIA no myMYA Hub (pedido 2026-12-22)
- [x] `mymia-crm-sync` aceita as etiquetas `mymia_*` do site em leads e contactos, sem repor o estado nem apagar telefone ou empresa.
- [ ] Reenviar os registos antigos para receberem as etiquetas (depende da aprovação do dono).

## Leads da myMIA Academy no myMYA Hub (pedido 2026-12-22)
- [x] Recetor `/api/public/academy-lead-intake` (assinatura, validação, etiquetas, repetição, consentimento) com 25 testes.
- [ ] Preencher o segredo `ACADEMY_INTAKE_SECRET` aqui e na myMIA Academy (depende do dono).
- [ ] Publicar o site para o endereço existir em fastcrm.metodopare.ai (depende do dono).
- [ ] Testar um pedido real assinado depois do segredo e da publicação.
