import { SlashCommandResult } from "@/hooks/useSlashCommands";
import { AskResult, AskResultAction, AskResultItem, AutomationPreview } from "@/hooks/useAskFastCRM";
import { AskFastCRMResultPanel } from "@/components/ask-fastcrm/AskFastCRMResultPanel";
import { Loader2, Terminal } from "lucide-react";
import { motion } from "framer-motion";
import { MarkdownRenderer } from "@/components/ui/MarkdownRenderer";

interface Props {
  slashResult?: SlashCommandResult | null | undefined;
  askResult?: AskResult | null | undefined;
  onAction?: ((action: AskResultAction) => void) | undefined;
  onItemClick?: ((item: AskResultItem) => void) | undefined;
  onDidYouMean?: ((text: string) => void) | undefined;
  pendingAction?: AskResultAction | null | undefined;
  onConfirmAction?: (() => void) | undefined;
  onCancelAction?: (() => void) | undefined;
  onConfirmAutomation?: ((preview: AutomationPreview) => void) | undefined;
  onCancelAutomation?: (() => void) | undefined;
  isConfirmingAutomation?: boolean | undefined;
}

export function CommandOutput({
  slashResult,
  askResult,
  onAction,
  onItemClick,
  onDidYouMean,
  pendingAction,
  onConfirmAction,
  onCancelAction,
  onConfirmAutomation,
  onCancelAutomation,
  isConfirmingAutomation,
}: Props) {
  if (!slashResult && !askResult) return null;

  if (slashResult) {
    return (
      <motion.div
        className="rounded-xl border border-border/50 bg-card/80 backdrop-blur-xs p-5 space-y-3"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-foreground">{slashResult.title}</h3>
        </div>
        {slashResult.loading ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">A processar comando...</span>
          </div>
        ) : (
          <MarkdownRenderer content={slashResult.content} className="text-foreground/80" />
        )}
      </motion.div>
    );
  }

  if (askResult && onAction) {
    return (
      <motion.div
        className="rounded-xl border border-border/50 bg-card/80 backdrop-blur-xs p-5"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <AskFastCRMResultPanel
          result={askResult}
          onAction={onAction}
          onItemClick={onItemClick}
          onDidYouMean={onDidYouMean}
          pendingAction={pendingAction}
          onConfirmAction={onConfirmAction}
          onCancelAction={onCancelAction}
          onConfirmAutomation={onConfirmAutomation}
          onCancelAutomation={onCancelAutomation}
          isConfirmingAutomation={isConfirmingAutomation}
        />
      </motion.div>
    );
  }

  return null;
}
