import { ListChecks, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WhatsAppMessageButton } from "@/components/whatsapp/WhatsAppMessageButton";
import type { LeadMessageVars, MessageSuggestion } from "@/lib/leads/firstContactMessages";

interface Props {
  leadId: string;
  leadName: string;
  phone?: string | null | undefined;
  suggestions: MessageSuggestion[];
  templateVars: Partial<LeadMessageVars>;
}

/** Telemóvel: Ligar, WhatsApp e Registar sempre à mão, fixos no fundo do ecrã. */
export function LeadMobileActionBar({ leadId, leadName, phone, suggestions, templateVars }: Props) {
  const tel = (phone ?? "").replace(/[^\d+]/g, "");
  return (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t bg-background/95 px-3 py-2 backdrop-blur-sm md:bottom-0 lg:hidden">
      <div className="flex items-center gap-2">
        <Button asChild={!!tel} variant="outline" className="flex-1 gap-2" disabled={!tel}>
          {tel ? (
            <a href={`tel:${tel}`}>
              <Phone className="h-4 w-4" />
              Ligar
            </a>
          ) : (
            <span>
              <Phone className="h-4 w-4" />
              Ligar
            </span>
          )}
        </Button>
        <WhatsAppMessageButton
          phone={phone}
          entityType="lead"
          entityId={leadId}
          entityName={leadName}
          label="WhatsApp"
          size="default"
          className="flex-1 [&>button]:w-full"
          suggestions={suggestions}
          templateVars={templateVars}
        />
        <Button
          className="flex-1 gap-2"
          onClick={() => document.getElementById("lead-next-step")?.scrollIntoView({ behavior: "smooth", block: "center" })}
        >
          <ListChecks className="h-4 w-4" />
          Registar
        </Button>
      </div>
    </div>
  );
}
