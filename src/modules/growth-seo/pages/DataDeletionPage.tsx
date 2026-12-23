import { useSearchParams } from '@/lib/router-compat';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { LegalPageLayout } from '../components/legal/LegalPageLayout';

/**
 * Página pública de eliminação de dados exigida pela Meta (App Review).
 * Instruções em português europeu e em inglês e, com `?code=`, o estado do pedido recebido pelo
 * callback `meta-data-deletion` (só estado e datas, via RPC `meta_data_deletion_status`).
 */

const CONTACT_EMAIL = 'online@metodopare.ai';
const CODE_RE = /^[0-9a-f]{32}$/;
const LAST_UPDATED = '3 de dezembro de 2026';

type RequestStatus = { status: string; created_at: string; completed_at: string | null };

const STATUS_LABELS: Record<string, { pt: string; en: string }> = {
  received: { pt: 'Recebido — em processamento', en: 'Received — in progress' },
  completed: { pt: 'Concluído', en: 'Completed' },
  failed: {
    pt: 'Não foi possível concluir automaticamente — vamos tratar manualmente',
    en: 'Could not be completed automatically — we will handle it manually',
  },
};

const formatDate = (value: string | null, locale: string) =>
  value ? new Date(value).toLocaleString(locale, { dateStyle: 'long', timeStyle: 'short' }) : '—';

function RequestStatusCard({ code }: { code: string }) {
  const valid = CODE_RE.test(code);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['meta_data_deletion_status', code],
    enabled: valid,
    queryFn: async (): Promise<RequestStatus | null> => {
      const { data, error } = await supabase.rpc('meta_data_deletion_status', { p_code: code });
      if (error) throw error;
      const rows = (data ?? []) as RequestStatus[];
      return rows[0] ?? null;
    },
  });

  let body;
  if (!valid) {
    body = (
      <p>
        Código de confirmação inválido. / <span lang="en">Invalid confirmation code.</span>
      </p>
    );
  } else if (isLoading) {
    body = <p>A verificar o pedido… / <span lang="en">Checking the request…</span></p>;
  } else if (isError) {
    body = (
      <p>
        Não foi possível consultar o pedido. Tente mais tarde ou contacte{' '}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. /{' '}
        <span lang="en">The request could not be checked. Please try again later or contact us.</span>
      </p>
    );
  } else if (!data) {
    body = (
      <p>
        Não encontrámos nenhum pedido com este código. / <span lang="en">No request was found with this code.</span>
      </p>
    );
  } else {
    const label = STATUS_LABELS[data.status] ?? { pt: data.status, en: data.status };
    body = (
      <dl className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-x-6 gap-y-2 not-prose text-sm">
        <dt className="font-medium">Código / Code</dt>
        <dd className="font-mono break-all">{code}</dd>
        <dt className="font-medium">Estado / Status</dt>
        <dd>
          {label.pt} / <span lang="en">{label.en}</span>
        </dd>
        <dt className="font-medium">Recebido / Received</dt>
        <dd>{formatDate(data.created_at, 'pt-PT')}</dd>
        <dt className="font-medium">Concluído / Completed</dt>
        <dd>{formatDate(data.completed_at, 'pt-PT')}</dd>
      </dl>
    );
  }

  return (
    <section className="rounded-lg border bg-muted/30 p-6" aria-live="polite">
      <h2 className="text-xl font-semibold mb-3">Estado do pedido / <span lang="en">Request status</span></h2>
      <div className="text-muted-foreground leading-relaxed">{body}</div>
    </section>
  );
}

export default function DataDeletionPage() {
  const [searchParams] = useSearchParams();
  const code = (searchParams.get('code') ?? '').trim().toLowerCase();

  return (
    <LegalPageLayout
      title="Eliminação de dados — FastCRM"
      description="Como remover o FastCRM da sua conta do Facebook e pedir a eliminação dos seus dados. How to remove FastCRM from Facebook and request data deletion."
      lastUpdated={LAST_UPDATED}
    >
      {code && <RequestStatusCard code={code} />}

      <section>
        <h2 className="text-xl font-semibold mb-3">Português</h2>
        <div className="prose prose-sm max-w-none dark:prose-invert text-muted-foreground leading-relaxed">
          <h3>Como remover o FastCRM do Facebook</h3>
          <ol>
            <li>Abra o Facebook e vá a <strong>Definições e privacidade → Definições</strong>.</li>
            <li>Abra <strong>Integrações empresariais</strong> (Business integrations; em algumas contas aparece como «Apps e websites»).</li>
            <li>Encontre o <strong>FastCRM</strong> e clique em <strong>Remover</strong>.</li>
            <li>
              Se quiser, marque também a opção para eliminar as publicações, vídeos ou eventos que o FastCRM
              publicou em seu nome (o FastCRM não publica conteúdo) e confirme.
            </li>
          </ol>
          <p>
            Pode também, nas mesmas definições, pedir a eliminação dos seus dados. O Facebook envia-nos esse
            pedido automaticamente e recebe um código de confirmação para acompanhar o estado nesta página.
          </p>

          <h3>O que acontece quando remove a app ou pede a eliminação</h3>
          <ul>
            <li>
              Apagamos de imediato os tokens de acesso das Páginas do Facebook (e do Instagram associado) que
              autorizou no FastCRM e desligamos essas ligações: deixamos de receber leads e mensagens dessas Páginas.
            </li>
            <li>O pedido fica registado com um código de confirmação, para poder consultar o estado aqui.</li>
            <li>
              Os leads e as mensagens que já entraram no CRM pertencem à empresa que os recolheu através dos seus
              formulários e Páginas. O FastCRM trata esses dados apenas por conta dessa empresa (subcontratante,
              nos termos do RGPD), por isso não os apagamos automaticamente: o responsável pelo tratamento é essa empresa.
            </li>
            <li>
              Se quiser a eliminação total dos seus dados pessoais (por exemplo, como lead de uma empresa que usa o
              FastCRM, ou como utilizador do FastCRM), escreva para{' '}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> com o assunto «Eliminação de dados». Encaminhamos
              o pedido à empresa responsável quando for o caso e respondemos no prazo máximo de 30 dias.
            </li>
          </ul>
          <p>
            Para mais informações, consulte a nossa <a href="/privacy">Política de Privacidade</a>.
          </p>
        </div>
      </section>

      <section lang="en">
        <h2 className="text-xl font-semibold mb-3">English</h2>
        <div className="prose prose-sm max-w-none dark:prose-invert text-muted-foreground leading-relaxed">
          <h3>How to remove FastCRM from Facebook</h3>
          <ol>
            <li>Open Facebook and go to <strong>Settings &amp; privacy → Settings</strong>.</li>
            <li>Open <strong>Business integrations</strong> (on some accounts it is listed as “Apps and websites”).</li>
            <li>Find <strong>FastCRM</strong> and click <strong>Remove</strong>.</li>
            <li>
              Optionally tick the option to delete posts, videos or events FastCRM published on your behalf
              (FastCRM does not publish content) and confirm.
            </li>
          </ol>
          <p>
            In the same settings you can also request deletion of your data. Facebook sends us the request
            automatically and you receive a confirmation code to track its status on this page.
          </p>

          <h3>What happens when you remove the app or request deletion</h3>
          <ul>
            <li>
              We immediately delete the access tokens of the Facebook Pages (and linked Instagram accounts) you
              authorised in FastCRM and disable those connections: we stop receiving leads and messages from them.
            </li>
            <li>The request is recorded with a confirmation code so you can check its status here.</li>
            <li>
              Leads and messages already in the CRM belong to the business that collected them through its own
              forms and Pages. FastCRM processes that data only on behalf of that business (as a processor under the
              GDPR), so we do not delete it automatically: that business is the data controller.
            </li>
            <li>
              For full deletion of your personal data (for example as a lead of a business using FastCRM, or as a
              FastCRM user), email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with the subject
              “Data deletion”. Where applicable we forward the request to the responsible business, and we reply
              within 30 days at most.
            </li>
          </ul>
          <p>
            For more information, see our <a href="/privacy">Privacy Policy</a>.
          </p>
        </div>
      </section>
    </LegalPageLayout>
  );
}
