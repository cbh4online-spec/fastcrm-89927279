import { useEffect, useState } from "react";

/**
 * Conteúdo estático para crawlers que não executam JavaScript (antes vivia em index.html,
 * dentro de #root). É servido no HTML inicial e retirado assim que a aplicação arranca.
 */
const SEO_FALLBACK_HTML = `<header>
  <h1>FastCRM — CRM com Inteligência Artificial para Equipas de Vendas em Portugal</h1>
  <p>
    FastCRM é a plataforma portuguesa de CRM com IA que ajuda PMEs e equipas comerciais
    a gerir leads, contactos, oportunidades e pipeline de vendas, automatizar comunicação
    multicanal (WhatsApp, Email, SMS, Voz) e fechar mais negócios. Solução completa para
    vendas B2B e B2C, gestão de propostas, faturação, cobranças, marketing automation,
    loja online, marketplace C2C e portal B2B.
  </p>
</header>

<nav aria-label="Páginas principais">
  <ul>
    <li><a href="/">Início</a></li>
    <li><a href="/funcionalidades">Funcionalidades</a></li>
    <li><a href="/precos">Preços e Planos</a></li>
    <li><a href="/casos">Casos de Sucesso</a></li>
    <li><a href="/sobre">Sobre Nós</a></li>
    <li><a href="/contacto">Contacto</a></li>
    <li><a href="/auth">Entrar / Criar Conta</a></li>
  </ul>
</nav>

<section>
  <h2>Funcionalidades Principais</h2>
  <ul>
    <li><strong>CRM Inteligente:</strong> Gestão de leads, contactos, empresas, oportunidades e pipeline visual.</li>
    <li><strong>WhatsApp Pro:</strong> Inbox unificada, campanhas, sequências, bot, templates e analytics WhatsApp Business.</li>
    <li><strong>IA Generativa:</strong> Assistentes de vendas, copilot CEO, sugestões de próximas ações, autofill de atributos.</li>
    <li><strong>Automações:</strong> Workflows multicanal, sequências de cobrança, follow-ups automáticos, lifecycle.</li>
    <li><strong>Vendas &amp; Faturação:</strong> Propostas, encomendas, faturas, pagamentos, integração InvoiceXpress.</li>
    <li><strong>Marketing:</strong> Email campaigns, funis, landing pages, ebooks, SEO, formulários, Instagram.</li>
    <li><strong>Compras:</strong> Fornecedores, encomendas, RFQs, recepções, importação de preços e produtos.</li>
    <li><strong>Loja Online &amp; Marketplace:</strong> E-commerce B2C, marketplace C2C, portal B2B com pricing customizado.</li>
    <li><strong>Recursos Humanos:</strong> Colaboradores, departamentos, recrutamento, férias, onboarding.</li>
    <li><strong>Suporte:</strong> Helpdesk, tickets, knowledge base com RAG vetorial, customer success.</li>
    <li><strong>Performance:</strong> Gamificação, leaderboards, desafios, modo TV para equipas de vendas.</li>
    <li><strong>Conformidade PT:</strong> NIF, IVA, faturação certificada, RGPD, Lei Omnibus.</li>
  </ul>
</section>

<section>
  <h2>Planos Disponíveis</h2>
  <ul>
    <li><strong>FASTCRM START</strong> — 19 €/utilizador/mês + 39 €/mês por empresa. CRM completo, pipeline, WhatsApp Pro e automações.</li>
    <li><strong>FASTCRM GROW</strong> — 19 €/utilizador/mês + 99 €/mês por empresa. IA comercial, propostas e faturação certificada, marketing.</li>
    <li><strong>FASTCRM PRO</strong> — 29 €/utilizador/mês + 199 €/mês por empresa. Todos os módulos, incluindo loja online, portal B2B e marketplace C2C.</li>
    <li><strong>ENTERPRISE</strong> — sob consulta. SLA dedicado, integrações à medida, SSO e auditoria avançada.</li>

  </ul>
</section>

<section>
  <h2>Para Quem É o FastCRM</h2>
  <p>
    PMEs portuguesas, equipas de vendas B2B e B2C, agências, e-commerce, consultoras,
    empresas de serviços, distribuidores, retalho, formação, saúde e qualquer organização
    que precise centralizar relação com clientes, automatizar comunicação e medir performance comercial.
  </p>
</section>

<footer>
  <p>FastCRM © Método Pare. Lisboa, Portugal. CRM com IA construído para o mercado português.</p>
</footer>`;

const HIDDEN_STYLE = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0,0,0,0)",
  whiteSpace: "nowrap",
  border: 0,
} as const;

export function SeoFallback() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (mounted) return null;
  return (
    <div id="root">
      <div style={HIDDEN_STYLE} aria-hidden="true" dangerouslySetInnerHTML={{ __html: SEO_FALLBACK_HTML }} />
    </div>
  );
}
