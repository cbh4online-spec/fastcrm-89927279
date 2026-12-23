import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ClipboardList, StickyNote } from "lucide-react";
import { parseLeadNotes } from "@/lib/leads/metaFormNotes";

interface Props {
  notes: string | null | undefined;
  createdAt?: string | null | undefined;
}

function receivedAgo(iso?: string | null): string | null {
  if (!iso) return null;
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 3600) return `há ${Math.max(1, Math.floor(diff / 60))} min`;
  if (diff < 86400) return `há ${Math.floor(diff / 3600)} h`;
  if (diff < 604800) return `há ${Math.floor(diff / 86400)} dias`;
  return `a ${new Date(iso).toLocaleDateString("pt-PT", { timeZone: "Europe/Lisbon" })}`;
}

/** «O que esta pessoa pediu»: respostas do formulário Meta (ou notas do registo), no topo da ficha. */
export function LeadFormAnswersCard({ notes, createdAt }: Props) {
  const parsed = useMemo(() => parseLeadNotes(notes), [notes]);
  const [showOlder, setShowOlder] = useState(false);
  const [showAllNotes, setShowAllNotes] = useState(false);

  const [latest, ...older] = parsed.submissions;

  if (latest) {
    const ago = receivedAgo(createdAt);
    const meta = [`Formulário «${latest.formName}»`, latest.pageName ? `Página ${latest.pageName}` : null, ago ? `recebido ${ago}` : null]
      .filter(Boolean)
      .join(" · ");
    return (
      <Card className="border-primary/30">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="h-4 w-4 text-primary" />
            O que esta pessoa pediu
          </CardTitle>
          <p className="text-xs text-muted-foreground">{meta}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {latest.answers.length === 0 ? (
            <p className="text-sm text-muted-foreground">O formulário só pediu os dados de contacto.</p>
          ) : (
            <dl className="grid gap-3 sm:grid-cols-2">
              {latest.answers.map((a, i) => (
                <div key={`${a.label}-${i}`}>
                  <dt className="text-xs text-muted-foreground">{a.label}</dt>
                  <dd className="text-sm font-medium">{a.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {older.length > 0 && (
            <div className="border-t pt-2">
              <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setShowOlder((v) => !v)}>
                {showOlder ? "Esconder" : `Já tinha preenchido ${older.length} ${older.length === 1 ? "formulário" : "formulários"} antes`}
              </Button>
              {showOlder &&
                older.map((s, idx) => (
                  <div key={idx} className="mt-2 rounded-md bg-muted/40 p-2">
                    <p className="text-xs font-medium">Formulário «{s.formName}»</p>
                    {s.answers.map((a, i) => (
                      <p key={i} className="text-xs text-muted-foreground">
                        {a.label}: <span className="text-foreground">{a.value}</span>
                      </p>
                    ))}
                  </div>
                ))}
            </div>
          )}
          {parsed.otherText && (
            <p className="whitespace-pre-line border-t pt-2 text-xs text-muted-foreground">{parsed.otherText}</p>
          )}
        </CardContent>
      </Card>
    );
  }

  if (!parsed.otherText) return null;
  const long = parsed.otherText.length > 400;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <StickyNote className="h-4 w-4 text-muted-foreground" />
          Notas do registo
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="whitespace-pre-line text-sm">
          {long && !showAllNotes ? `${parsed.otherText.slice(0, 400)}…` : parsed.otherText}
        </p>
        {long && (
          <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setShowAllNotes((v) => !v)}>
            {showAllNotes ? "Mostrar menos" : "Mostrar tudo"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
