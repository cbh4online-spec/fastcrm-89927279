import { useEffect, useMemo, useState } from "react";
import { Network } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useR360SaveSharing, useR360Sharing } from "@/hooks/useR360";

const LEVELS = [
  { value: 0, label: "0 — Nada", help: "Não partilha nada (por defeito)." },
  { value: 1, label: "1 — Presença", help: "Que a pessoa ou empresa existe aqui e desde quando." },
  { value: 2, label: "2 — Estado", help: "Presença + estado e tendência, sem números." },
  { value: 3, label: "3 — Detalhe", help: "Estado + as dimensões escolhidas abaixo, com a nota." },
];

const DIMENSIONS = [
  { key: "relacao", label: "Relação" }, { key: "valor", label: "Valor" }, { key: "compra", label: "Compra" },
  { key: "satisfacao", label: "Satisfação" }, { key: "risco_financeiro", label: "Risco financeiro" },
  { key: "saude_contactos", label: "Saúde dos contactos" }, { key: "valor_conta", label: "Valor da conta" },
  { key: "cobertura", label: "Cobertura" }, { key: "expansao", label: "Expansão" }, { key: "risco", label: "Risco" },
];

/**
 * Partilha no ecossistema: o que ESTA organização dá a cada outra.
 * Quem dá decide o máximo; nível 1+ exige base legal escrita e confirmada (também validado na base de dados).
 */
export function R360SharingDialog() {
  const { currentWorkspace, workspaces } = useWorkspace();
  const { data: rows = [] } = useR360Sharing();
  const save = useR360SaveSharing();
  const targets = useMemo(() => workspaces.filter((w) => w.id !== currentWorkspace?.id), [workspaces, currentWorkspace?.id]);
  const [target, setTarget] = useState<string>("");
  const [level, setLevel] = useState(0);
  const [indicators, setIndicators] = useState<string[]>([]);
  const [legalBasis, setLegalBasis] = useState("");
  const [legalConfirmed, setLegalConfirmed] = useState(false);

  useEffect(() => {
    const row = rows.find((r) => r.to_workspace === target);
    setLevel(row?.level ?? 0);
    setIndicators(row?.indicators ?? []);
    setLegalBasis(row?.legal_basis ?? "");
    setLegalConfirmed(false);
  }, [target, rows]);

  const isAdmin = currentWorkspace?.role === "owner" || currentWorkspace?.role === "admin";
  if (!isAdmin || targets.length === 0) return null;

  const nameOf = (id: string) => workspaces.find((w) => w.id === id)?.name ?? "Organização";
  const active = rows.filter((r) => r.level > 0);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><Network className="mr-1 h-4 w-4" /> Partilha no ecossistema</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Partilha no ecossistema</DialogTitle>
          <DialogDescription>
            O que «{currentWorkspace?.name}» mostra às outras organizações sobre clientes e contactos em comum.
            Cada organização decide o que dá; a outra não pode pedir mais.
          </DialogDescription>
        </DialogHeader>

        {active.length > 0 && (
          <ul className="space-y-1 rounded-md border p-2 text-sm">
            {active.map((r) => (
              <li key={r.to_workspace}>Para <span className="font-medium">{nameOf(r.to_workspace)}</span>: nível {r.level}</li>
            ))}
          </ul>
        )}

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Partilhar com</Label>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger><SelectValue placeholder="Escolher organização" /></SelectTrigger>
              <SelectContent>
                {targets.map((w) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {target && (
            <>
              <div className="space-y-1.5">
                <Label>Nível</Label>
                <Select value={String(level)} onValueChange={(v) => setLevel(Number(v))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LEVELS.map((l) => <SelectItem key={l.value} value={String(l.value)}>{l.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">{LEVELS[level]!.help}</p>
              </div>

              {level === 3 && (
                <div className="space-y-1.5">
                  <Label>Dimensões partilhadas</Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DIMENSIONS.map((d) => (
                      <label key={d.key} className="flex items-center gap-2 text-sm">
                        <Checkbox checked={indicators.includes(d.key)}
                          onCheckedChange={(c) => setIndicators((cur) => c ? [...cur, d.key] : cur.filter((k) => k !== d.key))} />
                        {d.label}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {level > 0 && (
                <div className="space-y-2 rounded-md border border-amber-500/40 bg-amber-500/5 p-3">
                  <Label htmlFor="r360-legal">Base legal (RGPD)</Label>
                  <Textarea id="r360-legal" rows={2} value={legalBasis} onChange={(e) => setLegalBasis(e.target.value)}
                    placeholder="Ex.: consentimento recolhido no registo; contrato entre as empresas com informação ao titular" />
                  <label className="flex items-start gap-2 text-sm">
                    <Checkbox checked={legalConfirmed} onCheckedChange={(c) => setLegalConfirmed(c === true)} className="mt-0.5" />
                    <span>Confirmo que esta partilha foi validada por quem trata do RGPD e que os titulares foram informados e podem pedir para sair.</span>
                  </label>
                </div>
              )}

              <div className="flex justify-end">
                <Button disabled={save.isPending || (level > 0 && (!legalConfirmed || legalBasis.trim().length < 3))}
                  onClick={() => save.mutate({ to_workspace: target, level, indicators, legal_basis: legalBasis, legalConfirmed })}>
                  Guardar
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
