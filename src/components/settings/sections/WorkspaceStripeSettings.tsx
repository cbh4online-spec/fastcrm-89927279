import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useWorkspaceStripeConfig } from "@/hooks/useWorkspaceStripeConfig";
import { checkStripeField, type StripeFieldKind } from "@/lib/payments/stripeKeyValidation";
import {
  CreditCard,
  Save,
  Loader2,
  Eye,
  EyeOff,
  TestTube,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  ShoppingCart,
  Repeat,
} from "lucide-react";

interface SecretInputProps {
  id: string;
  label: string;
  kind: StripeFieldKind;
  value: string;
  onChange: (v: string) => void;
  testMode: boolean;
  configured?: boolean | undefined;
  hint?: string | null | undefined;
  placeholder: string;
  secret?: boolean | undefined;
  help?: string | undefined;
}

function StripeField({ id, label, kind, value, onChange, testMode, configured, hint, placeholder, secret = true, help }: SecretInputProps) {
  const [show, setShow] = useState(false);
  const { error, warning } = checkStripeField(kind, value, testMode);
  const describedBy = error || warning ? `${id}-msg` : undefined;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={secret && !show ? "password" : "text"}
          autoComplete="off"
          maxLength={260}
          placeholder={configured ? "••••••••••••••••••••" : placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={secret ? "pr-10" : undefined}
        />
        {secret && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-0 top-0 h-full px-3"
            onClick={() => setShow(!show)}
            aria-label={show ? "Esconder" : "Mostrar"}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        )}
      </div>
      {error && <p id={`${id}-msg`} className="text-xs text-destructive">{error}</p>}
      {!error && warning && <p id={`${id}-msg`} className="text-xs text-amber-600">{warning}</p>}
      {!error && !warning && configured && !value && (
        <p className="text-xs text-muted-foreground">
          Já configurado{hint ? ` (${hint})` : ""}. Deixe em branco para manter.
        </p>
      )}
      {help && !error && <p className="text-xs text-muted-foreground">{help}</p>}
    </div>
  );
}

function CopyableUrl({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <code className="flex-1 p-2 bg-muted rounded-xs text-xs break-all">{url}</code>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Copiar URL"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            /* sem acesso à área de transferência */
          }
        }}
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      </Button>
    </div>
  );
}

export function WorkspaceStripeSettings() {
  const { config, isLoading, saveConfig, testConnection, isConfigured } = useWorkspaceStripeConfig();

  const [secretKey, setSecretKey] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [storeWebhookSecret, setStoreWebhookSecret] = useState("");
  const [publishableKey, setPublishableKey] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [testMode, setTestMode] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (config) {
      setPublishableKey(config.stripe_publishable_key || "");
      setIsActive(config.is_active || false);
      setTestMode(config.test_mode ?? true);
      // Os segredos não são devolvidos (só a dica com os últimos caracteres).
    }
  }, [config]);

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const storeUrl = `${supabaseUrl}/functions/v1/store-webhook`;
  const subscriptionUrl = `${supabaseUrl}/functions/v1/subscription-webhook`;

  const fields: Array<[StripeFieldKind, string]> = [
    ["publishable", publishableKey],
    ["secret", secretKey],
    ["webhook", storeWebhookSecret],
    ["webhook", webhookSecret],
  ];
  const hasErrors = fields.some(([k, v]) => !!checkStripeField(k, v, testMode).error);

  const handleSave = async () => {
    if (hasErrors) {
      setFormError("Corrija os campos assinalados a vermelho antes de guardar.");
      return;
    }
    const store = storeWebhookSecret.trim();
    const subs = webhookSecret.trim();
    if (store && subs && store === subs) {
      setFormError("Os dois webhooks têm o mesmo segredo. Cada endpoint no Stripe tem o seu: confirme qual é qual pelo URL.");
      return;
    }
    setFormError(null);
    await saveConfig.mutateAsync({
      store_webhook_secret: store || undefined,
      stripe_secret_key: secretKey.trim() || undefined,
      stripe_webhook_secret: subs || undefined,
      stripe_publishable_key: publishableKey.trim() || undefined,
      is_active: isActive,
      test_mode: testMode,
    });
    setSecretKey("");
    setWebhookSecret("");
    setStoreWebhookSecret("");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const secrets = config?.secrets;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CreditCard className="h-5 w-5 text-primary" />
            <div>
              <CardTitle className="text-lg">Stripe</CardTitle>
              <CardDescription>
                Tudo o que o Stripe precisa, num só sítio. Valores em{" "}
                <a
                  href="https://dashboard.stripe.com/apikeys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline inline-flex items-center gap-1"
                >
                  Chaves de API <ExternalLink className="h-3 w-3" />
                </a>{" "}
                e{" "}
                <a
                  href="https://dashboard.stripe.com/webhooks"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline inline-flex items-center gap-1"
                >
                  Webhooks <ExternalLink className="h-3 w-3" />
                </a>
                .
              </CardDescription>
            </div>
          </div>
          <Badge variant={isConfigured ? "default" : "secondary"}>
            {isConfigured ? (
              <><CheckCircle2 className="h-3 w-3 mr-1" /> Configurado</>
            ) : (
              <><AlertCircle className="h-3 w-3 mr-1" /> Não configurado</>
            )}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* 1. Modo */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">1. Modo</h3>
          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
            <div className="space-y-0.5">
              <Label htmlFor="stripe-test-mode">Modo de Teste</Label>
              <p className="text-sm text-muted-foreground">
                {testMode ? "Chaves de teste: sem pagamentos reais." : "Chaves de produção: pagamentos reais."}
              </p>
            </div>
            <Switch id="stripe-test-mode" checked={testMode} onCheckedChange={setTestMode} />
          </div>
        </section>

        <Separator />

        {/* 2. Chaves */}
        <section className="space-y-4">
          <h3 className="text-sm font-semibold">2. Chaves de API</h3>
          <StripeField
            id="publishable-key"
            label="Chave publicável"
            kind="publishable"
            value={publishableKey}
            onChange={setPublishableKey}
            testMode={testMode}
            placeholder={testMode ? "pk_test_..." : "pk_live_..."}
            secret={false}
          />
          <StripeField
            id="secret-key"
            label="Chave secreta"
            kind="secret"
            value={secretKey}
            onChange={setSecretKey}
            testMode={testMode}
            configured={secrets?.secret_key.configured}
            hint={secrets?.secret_key.hint}
            placeholder={testMode ? "sk_test_... ou rk_test_..." : "sk_live_... ou rk_live_..."}
          />
        </section>

        <Separator />

        {/* 3. Webhooks */}
        <section className="space-y-4">
          <div>
            <h3 className="text-sm font-semibold">3. Webhooks</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Cada webhook no Stripe tem o seu próprio segredo (whsec_). Cole cada segredo no bloco com o mesmo URL.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-primary" />
                <span className="font-medium text-sm">Loja online (encomendas)</span>
              </div>
              <CopyableUrl url={storeUrl} />
              <p className="text-xs text-muted-foreground">
                Eventos: <code>checkout.session.completed</code>, <code>checkout.session.async_payment_succeeded</code>,{" "}
                <code>checkout.session.async_payment_failed</code>. Sem este segredo a loja não confirma pagamentos.
              </p>
              <StripeField
                id="store-webhook-secret"
                label="Segredo do webhook da loja"
                kind="webhook"
                value={storeWebhookSecret}
                onChange={setStoreWebhookSecret}
                testMode={testMode}
                configured={secrets?.store_webhook_secret.configured}
                hint={secrets?.store_webhook_secret.hint}
                placeholder="whsec_..."
              />
            </div>

            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <Repeat className="h-4 w-4 text-primary" />
                <span className="font-medium text-sm">Subscrições</span>
              </div>
              <CopyableUrl url={subscriptionUrl} />
              <p className="text-xs text-muted-foreground">
                Eventos: <code>invoice.paid</code>, <code>invoice.payment_failed</code>,{" "}
                <code>customer.subscription.updated</code>, <code>customer.subscription.deleted</code>. Só necessário se vender subscrições.
              </p>
              <StripeField
                id="webhook-secret"
                label="Segredo do webhook das subscrições"
                kind="webhook"
                value={webhookSecret}
                onChange={setWebhookSecret}
                testMode={testMode}
                configured={secrets?.webhook_secret.configured}
                hint={secrets?.webhook_secret.hint}
                placeholder="whsec_..."
              />
            </div>
          </div>
        </section>

        <Separator />

        {/* 4. Ativar */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">4. Ativar</h3>
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div className="space-y-0.5">
              <Label htmlFor="stripe-active">Ativar integração</Label>
              <p className="text-sm text-muted-foreground">Permitir pagamentos via Stripe neste workspace</p>
            </div>
            <Switch
              id="stripe-active"
              checked={isActive}
              onCheckedChange={setIsActive}
              disabled={!secrets?.secret_key.configured && !secretKey}
            />
          </div>
        </section>

        {formError && <p className="text-sm text-destructive" role="alert">{formError}</p>}

        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => testConnection.mutateAsync()}
            disabled={!isConfigured || testConnection.isPending}
          >
            {testConnection.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <TestTube className="mr-2 h-4 w-4" />}
            Testar ligação
          </Button>
          <Button onClick={handleSave} disabled={saveConfig.isPending || hasErrors}>
            {saveConfig.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
