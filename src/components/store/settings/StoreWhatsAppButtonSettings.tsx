import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Save } from "lucide-react";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  useProductPageConfig,
  useUpdateWhatsAppButton,
} from "@/hooks/store/useProductPageConfig";
import {
  DEFAULT_WHATSAPP_BUTTON,
  helpChoiceFlags,
  helpChoiceOf,
  WHATSAPP_MESSAGE_MAX,
  whatsAppButtonUrl,
  type StoreHelpChoice,
  type WhatsAppButtonConfig,
} from "@/lib/store/whatsappButton";
import { toE164 } from "@/utils/phone";

const CHOICES: Array<{ value: StoreHelpChoice; label: string; hint: string }> =
  [
    {
      value: "advisor",
      label: "Precisa de ajuda?",
      hint: "Assistente de IA na página inicial e nas fichas. Pede nome, telemóvel e email antes da conversa.",
    },
    {
      value: "whatsapp",
      label: "WhatsApp",
      hint: "Em todas as páginas. O cliente abre a conversa com a mensagem já escrita.",
    },
    {
      value: "both",
      label: "Os dois",
      hint: "O WhatsApp fica por cima do assistente ou no lado oposto.",
    },
    {
      value: "none",
      label: "Nenhum",
      hint: "A loja não mostra botões de ajuda.",
    },
  ];

/** Botões de ajuda da loja pública: assistente de IA, WhatsApp, os dois ou nenhum. */
export function StoreWhatsAppButtonSettings() {
  const { currentWorkspace } = useWorkspace();
  const wsId = currentWorkspace?.id;
  const { data, isPlaceholderData, isError, refetch } =
    useProductPageConfig(wsId);
  const save = useUpdateWhatsAppButton(wsId);
  const [form, setForm] = useState<WhatsAppButtonConfig>(
    DEFAULT_WHATSAPP_BUTTON,
  );

  useEffect(() => {
    if (data && !isPlaceholderData) setForm(data.whatsapp_button);
  }, [data, isPlaceholderData]);

  const phone = toE164(form.phone);
  const phoneError =
    !form.enabled || phone
      ? null
      : form.phone.trim()
        ? "Número inválido. Fora de Portugal, inclua o indicativo (ex.: +34 612 345 678)."
        : "Indique o número para o botão aparecer.";
  const testUrl = phone
    ? whatsAppButtonUrl({ ...form, enabled: true, phone })
    : null;

  return (
    <IXCard
      title="Botões de ajuda da loja"
      description="Escolha o que os clientes veem no canto da loja para pedir ajuda."
    >
      {isError ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar os botões de ajuda.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : !data || isPlaceholderData ? (
        <Skeleton className="h-48 w-full rounded-xl" />
      ) : (
        <div className="space-y-4">
          <RadioGroup
            aria-label="Botões de ajuda da loja"
            value={helpChoiceOf(form)}
            onValueChange={(v) =>
              setForm((f) => ({
                ...f,
                ...helpChoiceFlags(v as StoreHelpChoice),
              }))
            }
            className="grid gap-3 sm:grid-cols-2"
          >
            {CHOICES.map(({ value, label, hint }) => (
              <Label
                key={value}
                htmlFor={`help-${value}`}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 has-[[data-state=checked]]:border-primary"
              >
                <RadioGroupItem
                  id={`help-${value}`}
                  value={value}
                  className="mt-0.5"
                />
                <span className="min-w-0">
                  <span className="text-sm font-medium">{label}</span>
                  <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                    {hint}
                  </span>
                </span>
              </Label>
            ))}
          </RadioGroup>

          {form.enabled && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="wa-phone">Número do WhatsApp</Label>
                <Input
                  id="wa-phone"
                  type="tel"
                  maxLength={30}
                  placeholder="912 345 678"
                  value={form.phone}
                  aria-invalid={!!phoneError}
                  aria-describedby="wa-phone-hint"
                  onChange={(e) =>
                    setForm((f) => ({ ...f, phone: e.target.value }))
                  }
                />
                <p
                  id="wa-phone-hint"
                  className={
                    phoneError
                      ? "text-xs text-destructive"
                      : "text-xs text-muted-foreground"
                  }
                >
                  {phoneError ?? "Fica visível para quem visita a loja."}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="wa-message">Mensagem inicial</Label>
                <Textarea
                  id="wa-message"
                  rows={2}
                  maxLength={WHATSAPP_MESSAGE_MAX}
                  value={form.message}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, message: e.target.value }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Na ficha de produto, o nome, a referência e a ligação do
                  produto são acrescentados automaticamente.
                </p>
              </div>

              <div className="space-y-2">
                <Label id="wa-position">Lado do ecrã do WhatsApp</Label>
                <RadioGroup
                  aria-labelledby="wa-position"
                  value={form.position}
                  onValueChange={(v) =>
                    setForm((f) => ({
                      ...f,
                      position: v === "left" ? "left" : "right",
                    }))
                  }
                  className="flex gap-6"
                >
                  <Label
                    htmlFor="wa-right"
                    className="flex items-center gap-2 font-normal"
                  >
                    <RadioGroupItem id="wa-right" value="right" /> Direita
                  </Label>
                  <Label
                    htmlFor="wa-left"
                    className="flex items-center gap-2 font-normal"
                  >
                    <RadioGroupItem id="wa-left" value="left" /> Esquerda
                  </Label>
                </RadioGroup>
              </div>
            </>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            {form.enabled && testUrl && (
              <Button variant="outline" asChild>
                <a
                  href={testUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gap-2"
                >
                  <ExternalLink className="h-4 w-4" /> Testar número
                </a>
              </Button>
            )}
            <Button
              onClick={() => save.mutate({ ...form, phone: phone ?? "" })}
              disabled={save.isPending || !wsId || !!phoneError}
              className="gap-2"
            >
              {save.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Guardar botões
            </Button>
          </div>
        </div>
      )}
    </IXCard>
  );
}
