import { useState } from "react";
import { Link, useParams } from "@/lib/router-compat";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { trackLead } from "@/lib/ecommerceTracking";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useStoreBusinessPage } from "@/hooks/store/useStoreBusinessPage";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { usePublicStorePolicies } from "@/hooks/useStorePolicies";
import {
  EMPTY_STORE_POLICIES,
  storeLegalLinks,
} from "@/lib/store/storePolicies";
import { useStripPlatformSeo } from "@/components/store/storefront/useStripPlatformSeo";

type FieldErrors = Record<string, string>;

const EMPTY = { name: "", company: "", tax_id: "", phone: "", email: "", space_type: "", area_m2: "", city: "", message: "", website: "" };

/**
 * Página «Para empresas» da loja pública (/store/:slug/empresas).
 * Só aparece quando a loja a ativa nas definições; o pedido cria uma lead
 * no FastCRM através da edge function store-business-quote.
 */
export default function StoreBusinessPage() {
  useStripPlatformSeo();
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();
  const { data, isLoading } = useStoreBusinessPage(workspaceSlug);
  const { workspaceId } = useResolveStoreWorkspace(workspaceSlug);
  const { data: policyData } = usePublicStorePolicies(workspaceId);
  const legalLinks = storeLegalLinks(
    workspaceSlug,
    policyData?.policies ?? EMPTY_STORE_POLICIES,
  );
  const [form, setForm] = useState(EMPTY);
  const [needs, setNeeds] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const storeUrl = `/store/${workspaceSlug}`;

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!data?.enabled || !data.page) {
    return (
      <main className="container mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-muted-foreground">Esta página não está disponível.</p>
        <Link to={storeUrl} className="mt-4 inline-block underline">Voltar à loja</Link>
      </main>
    );
  }

  const page = data.page;
  const storeName = data.store_name || "Loja";
  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((p) => ({ ...p, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setErrors({});
    setErrorMessage("");
    const { data: res, error } = await supabase.functions.invoke("store-business-quote", {
      body: {
        action: "submit",
        store: workspaceSlug,
        ...form,
        area_m2: form.area_m2 === "" ? null : Number(form.area_m2),
        needs,
        consent,
      },
    });
    if (!error && res?.success) {
      setStatus("sent");
      trackLead("Pedido de orçamento");
      return;
    }
    type ErrorBody = { fields?: Record<string, string> | undefined; error?: string | undefined } | null | undefined;
    let body = res as ErrorBody;
    try {
      const ctx = (error as { context?: { json?: (() => Promise<unknown>) | undefined } | undefined } | null)?.context;
      body = ((await ctx?.json?.()) as ErrorBody) ?? body;
    } catch {
      /* resposta sem JSON */
    }
    setErrors(body?.fields || {});
    setErrorMessage(body?.error || "Não foi possível enviar o pedido. Tente de novo.");
    setStatus("error");
  };

  const fieldError = (key: string) => (errors[key] ? <p className="text-xs text-destructive">{errors[key]}</p> : null);

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{`${page.title} | ${storeName}`}</title>
        <meta name="description" content={page.subtitle} />
      </Helmet>
      <main className="container mx-auto max-w-5xl px-4 py-8">
        <Link to={storeUrl} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Voltar à loja
        </Link>

        <header className="mt-6 max-w-3xl">
          <h1 className="text-3xl font-semibold text-foreground md:text-4xl">{page.title}</h1>
          <p className="mt-3 text-lg text-muted-foreground">{page.subtitle}</p>
          <Button asChild size="lg" className="mt-6">
            <a href="#pedido">{page.cta_label}</a>
          </Button>
        </header>

        {page.audiences.length > 0 && (
          <section className="mt-12">
            <h2 className="text-xl font-semibold">Para quem é</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {page.audiences.map((a) => (
                <div key={a.title} className="rounded-lg border p-4">
                  <h3 className="font-medium">{a.title}</h3>
                  {a.text && <p className="mt-1 text-sm text-muted-foreground">{a.text}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="mt-12 grid gap-10 md:grid-cols-2">
          {page.reasons.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold">Porque escolher-nos</h2>
              <ul className="mt-4 space-y-2">
                {page.reasons.map((r) => (
                  <li key={r} className="flex gap-2 text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {r}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {page.steps.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold">Como funciona</h2>
              <ol className="mt-4 space-y-2">
                {page.steps.map((s, i) => (
                  <li key={s} className="flex gap-3 text-sm">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <section id="pedido" className="mt-12 max-w-2xl scroll-mt-6 rounded-xl border p-6">
          <h2 className="text-xl font-semibold">{page.cta_label}</h2>
          {status === "sent" ? (
            <div className="mt-4 flex gap-2 text-sm">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" /> {page.success_message}
            </div>
          ) : (
            <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2" noValidate>
              <div className="space-y-1">
                <Label htmlFor="bq-name">Nome *</Label>
                <Input id="bq-name" value={form.name} onChange={set("name")} autoComplete="name" required />
                {fieldError("name")}
              </div>
              <div className="space-y-1">
                <Label htmlFor="bq-company">Empresa *</Label>
                <Input id="bq-company" value={form.company} onChange={set("company")} autoComplete="organization" required />
                {fieldError("company")}
              </div>
              <div className="space-y-1">
                <Label htmlFor="bq-phone">Telefone *</Label>
                <Input id="bq-phone" type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" required />
                {fieldError("phone")}
              </div>
              <div className="space-y-1">
                <Label htmlFor="bq-email">E-mail *</Label>
                <Input id="bq-email" type="email" value={form.email} onChange={set("email")} autoComplete="email" required />
                {fieldError("email")}
              </div>
              <div className="space-y-1">
                <Label htmlFor="bq-nif">NIF</Label>
                <Input id="bq-nif" value={form.tax_id} onChange={set("tax_id")} inputMode="numeric" />
                {fieldError("tax_id")}
              </div>
              <div className="space-y-1">
                <Label htmlFor="bq-city">Localidade</Label>
                <Input id="bq-city" value={form.city} onChange={set("city")} autoComplete="address-level2" />
              </div>
              {page.space_types.length > 0 && (
                <div className="space-y-1">
                  <Label htmlFor="bq-space">Tipo de espaço *</Label>
                  <select
                    id="bq-space"
                    value={form.space_type}
                    onChange={set("space_type")}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Escolher…</option>
                    {page.space_types.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  {fieldError("space_type")}
                </div>
              )}
              <div className="space-y-1">
                <Label htmlFor="bq-area">Área aproximada (m²)</Label>
                <Input id="bq-area" type="number" min={0} value={form.area_m2} onChange={set("area_m2")} />
                {fieldError("area_m2")}
              </div>
              {page.needs.length > 0 && (
                <fieldset className="space-y-2 sm:col-span-2">
                  <legend className="text-sm font-medium">O que precisa</legend>
                  <div className="flex flex-wrap gap-4">
                    {page.needs.map((n) => (
                      <label key={n} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={needs.includes(n)}
                          onCheckedChange={(on) => setNeeds((prev) => (on ? [...prev, n] : prev.filter((x) => x !== n)))}
                        />
                        {n}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="bq-message">Mensagem</Label>
                <Textarea id="bq-message" rows={4} value={form.message} onChange={set("message")} />
              </div>
              {/* Campo-isco para robôs: escondido das pessoas e dos leitores de ecrã. */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label>
                  Website
                  <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
                </label>
              </div>
              <label className="flex items-start gap-2 text-sm sm:col-span-2">
                <Checkbox checked={consent} onCheckedChange={(on) => setConsent(on === true)} className="mt-0.5" />
                <span>
                  Aceito que {storeName} use estes dados para responder ao meu pedido de orçamento, nos termos da{" "}
                  <Link to={legalLinks.privacy} className="underline">política de privacidade</Link>. *
                </span>
              </label>
              {fieldError("consent")}
              {status === "error" && <p className="text-sm text-destructive sm:col-span-2">{errorMessage}</p>}
              <div className="sm:col-span-2">
                <Button type="submit" size="lg" disabled={status === "sending"}>
                  {status === "sending" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {page.cta_label}
                </Button>
              </div>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
