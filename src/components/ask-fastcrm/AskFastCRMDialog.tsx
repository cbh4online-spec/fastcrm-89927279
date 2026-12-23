import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAskFastCRM } from "@/hooks/useAskFastCRM";
import { useRecentAskQueries } from "@/hooks/useRecentAskQueries";
import { AskFastCRMResultPanel } from "./AskFastCRMResultPanel";
import { Sparkles, Command } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@/lib/router-compat";
import { cn } from "@/lib/utils";
import { useDebounce } from "@/hooks/useDebounce";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";

// AUTOCOMPLETE_MAP moved inside component as useMemo to support i18n

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialQuery?: string | undefined;
}

export function AskFastCRMDialog({ open, onOpenChange, initialQuery }: Props) {
  const { t } = useTranslation('ask');
  const [input, setInput] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const { isLoading, result, ask, clear, executeAction, pendingAction, confirmPendingAction, cancelPendingAction, confirmAutomation, cancelAutomation, isConfirmingAutomation } = useAskFastCRM();
  const { data: recentQueries } = useRecentAskQueries();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const debouncedInput = useDebounce(input, 150);

  const suggestedChips = useMemo(() => [
    t('chipsDealsAtRisk'),
    t('chipsNoActivity'),
    t('chipsNoNextStep'),
    t('chipsClosingThisMonth'),
    t('chipsStuckInStage'),
    t('chipsHighValue'),
  ], [t]);

  const autocompleteMap = useMemo<Record<string, string>>(() => ({
    "risk": t('autoRisk'), "risco": t('autoRisk'), "riesgo": t('autoRisk'), "risque": t('autoRisk'),
    "at risk": t('autoRisk'), "em risco": t('autoRisk'), "en riesgo": t('autoRisk'), "à risque": t('autoRisk'),
    "close": t('autoClose'), "closing": t('autoClose'), "fechar": t('autoClose'), "cerrar": t('autoClose'), "clôture": t('autoClose'),
    "stuck": t('autoStuck'), "parado": t('autoStuck'), "estancado": t('autoStuck'), "bloqué": t('autoStuck'),
    "no act": t('autoNoActivity'), "inactive": t('autoNoActivity'), "sem act": t('autoNoActivity'), "sin act": t('autoNoActivity'), "aucune act": t('autoNoActivity'),
    "next step": t('autoNextStep'), "próximo passo": t('autoNextStep'), "próximo paso": t('autoNextStep'), "prochaine étape": t('autoNextStep'),
    "high": t('autoHighValue'), "value": t('autoHighValue'), "valor": t('autoHighValue'), "valeur": t('autoHighValue'),
    "pipeline": t('autoPipeline'),
    "forecast": t('autoForecast'), "previsão": t('autoForecast'), "previsión": t('autoForecast'), "prévision": t('autoForecast'),
    "remind": t('autoRemind'), "lembrar": t('autoRemind'), "recordar": t('autoRemind'), "rappeler": t('autoRemind'),
    "alert": t('autoAlert'), "alertar": t('autoAlert'), "alerter": t('autoAlert'),
    "follow-up": t('autoFollowUp'), "seguimento": t('autoFollowUp'), "seguimiento": t('autoFollowUp'), "suivi": t('autoFollowUp'),
    "notify": t('autoNotify'), "notificar": t('autoNotify'), "notifier": t('autoNotify'),
    "invoice": t('autoInvoice'), "fatura": t('autoInvoice'), "factura": t('autoInvoice'), "facture": t('autoInvoice'),
    "overdue": t('autoInvoice'), "vencida": t('autoInvoice'), "vencido": t('autoInvoice'), "retard": t('autoInvoice'),
    "auto-assign": t('autoAutoAssign'), "atribuir": t('autoAutoAssign'), "asignar": t('autoAutoAssign'), "assigner": t('autoAutoAssign'),
    "contact reply": t('autoContactReply'), "contacto": t('autoContactReply'),
    "new contact": t('autoNewContact'), "novo contacto": t('autoNewContact'), "nuevo contacto": t('autoNewContact'),
    "assign contact": t('autoAssignContact'),
    "due date": t('autoDueDate'), "vencimento": t('autoDueDate'), "échéance": t('autoDueDate'),
  }), [t]);

  // Autocomplete suggestions
  const suggestions = useMemo(() => {
    if (debouncedInput.length < 2 || result || isLoading) return [];
    const q = debouncedInput.toLowerCase();
    const matches: string[] = [];
    for (const [key, suggestion] of Object.entries(autocompleteMap)) {
      if (key.includes(q) || q.includes(key)) {
        if (!matches.includes(suggestion)) matches.push(suggestion);
      }
      if (matches.length >= 3) break;
    }
    return matches;
  }, [debouncedInput, result, isLoading, autocompleteMap]);

  // Reset selected index when suggestions change
  useEffect(() => {
    setSelectedIndex(-1);
  }, [suggestions]);

  // Global keyboard shortcut ⌘K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onOpenChange]);

  // Focus input when dialog opens; auto-submit if initialQuery provided
  useEffect(() => {
    if (open) {
      clear();
      setSelectedIndex(-1);
      if (initialQuery) {
        setInput(initialQuery);
        setTimeout(() => ask(initialQuery), 150);
      } else {
        setInput("");
        setTimeout(() => inputRef.current?.focus(), 100);
      }
    }
  }, [open, clear, initialQuery, ask]);

  const handleSubmit = useCallback(() => {
    if (!input.trim() || isLoading) return;
    ask(input.trim());
  }, [input, isLoading, ask]);

  const handleChip = useCallback((chip: string) => {
    setInput(chip);
    ask(chip);
  }, [ask]);

  const handleItemClick = useCallback((item: { link: string }) => {
    onOpenChange(false);
    navigate(item.link);
  }, [onOpenChange, navigate]);

  const handleAction = useCallback((action: any) => {
    executeAction(action);
    if (action.type === "navigate" || action.type === "automation") {
      onOpenChange(false);
    }
  }, [executeAction, onOpenChange]);

  const handleDidYouMean = useCallback((text: string) => {
    setInput(text);
    ask(text);
  }, [ask]);

  const handleSuggestionSelect = useCallback((suggestion: string) => {
    setInput(suggestion);
    ask(suggestion);
  }, [ask]);

  // Keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
      } else if (e.key === "Enter" && selectedIndex >= 0) {
        e.preventDefault();
        handleSuggestionSelect(suggestions[selectedIndex]!);
      }
    } else if (result && result.items.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < Math.min(result.items.length, 10) - 1 ? prev + 1 : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : Math.min(result.items.length, 10) - 1));
      } else if (e.key === "Enter" && selectedIndex >= 0) {
        e.preventDefault();
        handleItemClick(result.items[selectedIndex]!);
      }
    }
  }, [suggestions, selectedIndex, result, handleSuggestionSelect, handleItemClick]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] p-0 gap-0 overflow-hidden" onKeyDown={handleKeyDown}>
        <DialogTitle className="sr-only">{t('title')}</DialogTitle>

        {/* Input area */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50">
          <Sparkles className="h-4 w-4 text-primary shrink-0" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="flex-1 flex items-center gap-2"
          >
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('placeholder')}
              disabled={isLoading}
              aria-label={t('title')}
              aria-autocomplete="list"
              aria-activedescendant={selectedIndex >= 0 ? `ask-suggestion-${selectedIndex}` : undefined}
              className="border-0 shadow-none focus-visible:ring-0 px-0 h-8 text-sm"
            />
          </form>
          <kbd className="hidden sm:flex items-center gap-0.5 text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-xs">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </div>

        {/* Autocomplete suggestions */}
        <AnimatePresence>
          {suggestions.length > 0 && (
            <motion.div
              className="border-b border-border/50"
              role="listbox"
              aria-label="Autocomplete suggestions"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.15 }}
            >
              {suggestions.map((s, i) => (
                <button
                  key={s}
                  id={`ask-suggestion-${i}`}
                  role="option"
                  aria-selected={selectedIndex === i}
                  onClick={() => handleSuggestionSelect(s)}
                  className={cn(
                    "w-full text-left px-4 py-2 text-sm transition-colors",
                    selectedIndex === i
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  )}
                >
                  {s}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Content area */}
        <div className="px-4 py-4 max-h-[60vh] overflow-y-auto">
          {!result && !isLoading && suggestions.length === 0 && (
            <div className="space-y-4">
              {/* Recent queries */}
              {recentQueries && recentQueries.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                    {t('recent')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {recentQueries.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => handleChip(q.question)}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-medium",
                          "border border-border/60 bg-muted/40",
                          "hover:bg-primary/10 hover:border-primary/30 hover:text-primary",
                          "transition-colors"
                        )}
                      >
                        {q.question}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggested */}
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                  {t('suggested')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {suggestedChips.map((chip) => (
                    <button
                      key={chip}
                      onClick={() => handleChip(chip)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-xs font-medium",
                        "border border-border/60 bg-muted/30",
                        "hover:bg-primary/10 hover:border-primary/30 hover:text-primary",
                        "transition-colors"
                      )}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {isLoading && !result && (
            <div className="space-y-3 py-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.08, duration: 0.2 }}
                >
                  <Skeleton className={cn("h-5 rounded-lg", i === 0 ? "w-3/4" : i === 4 ? "w-2/3" : "w-full")} />
                </motion.div>
              ))}
            </div>
          )}

          {result && (
            <AskFastCRMResultPanel
              result={result}
              onAction={handleAction}
              onItemClick={handleItemClick}
              onDidYouMean={handleDidYouMean}
              pendingAction={pendingAction}
              onConfirmAction={confirmPendingAction}
              onCancelAction={cancelPendingAction}
              selectedItemIndex={selectedIndex}
              onConfirmAutomation={(preview) => {
                confirmAutomation(preview);
              }}
              onCancelAutomation={() => {
                cancelAutomation();
              }}
              isConfirmingAutomation={isConfirmingAutomation}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
