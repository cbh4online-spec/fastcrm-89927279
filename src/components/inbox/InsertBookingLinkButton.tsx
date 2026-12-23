import { useState } from "react";
import { Link } from "@/lib/router-compat";
import { CalendarClock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useBookingPages } from "@/hooks/useBookingPages";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { getPublicBaseUrl } from "@/utils/getPublicDomain";
import { bookingInviteMessage, bookingPageUrl } from "@/lib/scheduling/bookingUrl";

interface InsertBookingLinkButtonProps {
  /** Recebe o endereço público da página escolhida e a mensagem pronta que o acompanha. */
  onInsert: (url: string, invite: string) => void;
  disabled?: boolean | undefined;
}

/** Insere na mensagem o link de uma página de agendamento ativa do workspace. */
export function InsertBookingLinkButton({ onInsert, disabled }: InsertBookingLinkButtonProps) {
  const [open, setOpen] = useState(false);
  const { currentWorkspace } = useWorkspace();
  const { data: pages = [], isLoading, isError } = useBookingPages();
  const activePages = pages.filter((p) => p.is_active);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={disabled}>
          <CalendarClock className="w-3 h-3" />
          Agendamento
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-2">
        <p className="px-2 pb-2 text-xs font-medium text-muted-foreground">Inserir link de agendamento</p>
        {isLoading ? (
          <div className="flex items-center gap-2 px-2 py-3 text-xs text-muted-foreground">
            <Loader2 className="w-3 h-3 animate-spin" />
            A carregar páginas...
          </div>
        ) : isError ? (
          <p className="px-2 py-3 text-xs text-destructive">Não foi possível carregar as páginas de agendamento.</p>
        ) : activePages.length === 0 ? (
          <div className="px-2 py-2 space-y-2">
            <p className="text-xs text-muted-foreground">Ainda não há páginas de agendamento ativas.</p>
            <Link to="/dashboard/scheduling" className="text-xs text-primary hover:underline">
              Criar página de agendamento
            </Link>
          </div>
        ) : (
          <div className="max-h-56 overflow-y-auto">
            {activePages.map((page) => (
              <button
                key={page.id}
                type="button"
                className="w-full rounded-md px-2 py-2 text-left hover:bg-muted/60 transition-colors"
                onClick={() => {
                  const url = bookingPageUrl(getPublicBaseUrl(), currentWorkspace?.slug, page.slug);
                  onInsert(url, bookingInviteMessage(page.title, page.duration_minutes, url));
                  setOpen(false);
                }}
              >
                <span className="block truncate text-sm font-medium">{page.title}</span>
                <span className="block text-[11px] text-muted-foreground">{page.duration_minutes} min</span>
              </button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
