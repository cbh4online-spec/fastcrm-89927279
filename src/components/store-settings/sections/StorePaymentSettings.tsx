import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  CreditCard,
  Smartphone,
  Building2,
  Landmark,
  CalendarClock,
  Wallet,
} from "lucide-react";
import {
  useStoreSettings,
  useUpsertStoreSettings,
} from "@/hooks/useStoreSettings";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { Link } from "@/lib/router-compat";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useIfthenpaySettings } from "@/hooks/integrations/useIfthenpaySettings";
import {
  buildStorePaymentMethods,
  ifthenpayStoreReadiness,
  readStorePaymentMethods,
  type StoreMethodProviders,
} from "@/lib/store/storePaymentMethods";

interface PaymentMethods {
  stripe_card: boolean;
  mbway: boolean;
  multibanco: boolean;
  klarna: boolean;
  revolut_pay: boolean;
  bank_transfer: boolean;
}

interface BankTransferDetails {
  bank_name: string;
  iban: string;
  bic_swift: string;
  account_holder: string;
  notes: string;
}

const DEFAULT_METHODS: PaymentMethods = {
  stripe_card: true,
  mbway: false,
  multibanco: false,
  klarna: false,
  revolut_pay: false,
  bank_transfer: false,
};

const DEFAULT_BANK: BankTransferDetails = {
  bank_name: "",
  iban: "",
  bic_swift: "",
  account_holder: "",
  notes: "",
};

export function StorePaymentSettings() {
  const { data: settings } = useStoreSettings();
  const upsert = useUpsertStoreSettings();

  const [methods, setMethods] = useState<PaymentMethods>(DEFAULT_METHODS);
  const [providers, setProviders] = useState<StoreMethodProviders>({
    mbway: "stripe",
    multibanco: "stripe",
  });
  const [bank, setBank] = useState<BankTransferDetails>(DEFAULT_BANK);
  const ifthenpay = useIfthenpaySettings();
  const ifthenpayReady = ifthenpayStoreReadiness(
    ifthenpay.settings,
    ifthenpay.credentials,
  );

  useEffect(() => {
    if (settings) {
      const pm = (settings as any).payment_methods;
      if (pm) {
        const read = readStorePaymentMethods(pm);
        setMethods({ ...DEFAULT_METHODS, ...read.enabled });
        setProviders(read.providers);
      }
      const bd = (settings as any).bank_transfer_details as
        BankTransferDetails | undefined;
      if (bd) setBank({ ...DEFAULT_BANK, ...bd });
    }
  }, [settings]);

  const handleSave = () => {
    for (const m of ["mbway", "multibanco"] as const) {
      if (methods[m] && providers[m] === "ifthenpay" && !ifthenpayReady[m]) {
        toast.error(
          `${m === "mbway" ? "MB Way" : "Multibanco"}: a Ifthenpay ainda não está pronta para este método`,
        );
        return;
      }
    }
    upsert.mutate(
      {
        payment_methods: buildStorePaymentMethods(methods, providers),
        bank_transfer_details: methods.bank_transfer ? bank : null,
      } as any,
      { onSuccess: () => toast.success("Métodos de pagamento atualizados") },
    );
  };

  const toggleMethod = (key: keyof PaymentMethods) => {
    if (key === "stripe_card") return; // Always enabled
    setMethods((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const PAYMENT_OPTIONS = [
    {
      key: "stripe_card" as const,
      label: "Cartão de Crédito/Débito",
      description: "Visa, Mastercard, American Express via Stripe",
      icon: CreditCard,
      alwaysOn: true,
    },
    {
      key: "mbway" as const,
      label: "MB Way",
      description: "Pagamento por telemóvel, aprovado na app MB WAY",
      icon: Smartphone,
      alwaysOn: false,
      providerChoice: true,
    },
    {
      key: "multibanco" as const,
      label: "Multibanco",
      description: "Referência Multibanco para pagamento em ATM ou homebanking",
      icon: Building2,
      alwaysOn: false,
      providerChoice: true,
    },
    {
      key: "klarna" as const,
      label: "Klarna",
      description:
        "Via Stripe, só para particulares e até 4 000 € em Portugal. Ative primeiro a Klarna na conta Stripe da loja.",
      icon: CalendarClock,
      alwaysOn: false,
    },
    {
      key: "revolut_pay" as const,
      label: "Revolut Pay",
      description:
        "Via Stripe, para clientes com conta Revolut. Ative primeiro o Revolut Pay na conta Stripe da loja.",
      icon: Wallet,
      alwaysOn: false,
    },
    {
      key: "bank_transfer" as const,
      label: "Transferência Bancária",
      description:
        "O cliente recebe os dados de transferência e paga manualmente",
      icon: Landmark,
      alwaysOn: false,
    },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Métodos de Pagamento
          </CardTitle>
          <CardDescription>
            Configure quais métodos de pagamento estão disponíveis no checkout
            da loja.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {PAYMENT_OPTIONS.map(
            ({
              key,
              label,
              description,
              icon: Icon,
              alwaysOn,
              providerChoice,
            }) => (
              <div key={key} className="rounded-lg border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                      <Icon className="h-5 w-5 text-foreground" />
                    </div>
                    <div>
                      <Label className="text-sm font-medium">{label}</Label>
                      <p className="text-xs text-muted-foreground">
                        {description}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={methods[key]}
                    onCheckedChange={() => toggleMethod(key)}
                    disabled={alwaysOn}
                    aria-label={label}
                  />
                </div>
                {providerChoice &&
                  methods[key] &&
                  (key === "mbway" || key === "multibanco") && (
                    <div className="flex flex-col gap-2 pl-[52px] sm:flex-row sm:items-center">
                      <Label className="text-xs text-muted-foreground sm:w-24">
                        Processado por
                      </Label>
                      <Select
                        value={providers[key]}
                        onValueChange={(v) =>
                          setProviders((p) => ({
                            ...p,
                            [key]: v as "stripe" | "ifthenpay",
                          }))
                        }
                      >
                        <SelectTrigger
                          className="h-8 sm:w-56"
                          aria-label={`Fornecedor ${label}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="stripe">Stripe</SelectItem>
                          <SelectItem
                            value="ifthenpay"
                            disabled={
                              !ifthenpayReady[key] &&
                              providers[key] !== "ifthenpay"
                            }
                          >
                            Ifthenpay
                            {ifthenpayReady[key] ? "" : " (por configurar)"}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      {providers[key] === "ifthenpay" &&
                        !ifthenpayReady[key] && (
                          <p className="text-xs text-destructive">
                            A Ifthenpay não está ativa para este método.{" "}
                            <Link
                              to="/dashboard/integrations/ifthenpay"
                              className="underline"
                            >
                              Configurar
                            </Link>
                          </p>
                        )}
                      {providers[key] === "ifthenpay" &&
                        ifthenpayReady[key] && (
                          <p className="text-xs text-muted-foreground">
                            {key === "multibanco"
                              ? `Referência válida ${ifthenpay.settings?.expiry_days ?? 3} dia(s); a encomenda expira se não for paga.`
                              : "O cliente aprova na app MB WAY; o pedido expira ao fim de poucos minutos."}
                          </p>
                        )}
                    </div>
                  )}
              </div>
            ),
          )}
        </CardContent>
      </Card>

      {methods.bank_transfer && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Landmark className="h-5 w-5" />
              Dados Bancários
            </CardTitle>
            <CardDescription>
              Estes dados serão exibidos ao cliente quando selecionar
              transferência bancária.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Titular da Conta</Label>
                <Input
                  value={bank.account_holder}
                  onChange={(e) =>
                    setBank((b) => ({ ...b, account_holder: e.target.value }))
                  }
                  placeholder="Nome da empresa ou titular"
                />
              </div>
              <div className="space-y-2">
                <Label>Banco</Label>
                <Input
                  value={bank.bank_name}
                  onChange={(e) =>
                    setBank((b) => ({ ...b, bank_name: e.target.value }))
                  }
                  placeholder="Ex: Millennium BCP"
                />
              </div>
              <div className="space-y-2">
                <Label>IBAN</Label>
                <Input
                  value={bank.iban}
                  onChange={(e) =>
                    setBank((b) => ({ ...b, iban: e.target.value }))
                  }
                  placeholder="PT50 0000 0000 0000 0000 0000 0"
                  className="font-mono"
                />
              </div>
              <div className="space-y-2">
                <Label>BIC/SWIFT</Label>
                <Input
                  value={bank.bic_swift}
                  onChange={(e) =>
                    setBank((b) => ({ ...b, bic_swift: e.target.value }))
                  }
                  placeholder="BCOMPTPL"
                  className="font-mono"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notas adicionais</Label>
              <Input
                value={bank.notes}
                onChange={(e) =>
                  setBank((b) => ({ ...b, notes: e.target.value }))
                }
                placeholder="Ex: Indicar nº encomenda na descrição"
              />
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={upsert.isPending}
          className="gap-2"
        >
          {upsert.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Guardar Pagamentos
        </Button>
      </div>
    </div>
  );
}
