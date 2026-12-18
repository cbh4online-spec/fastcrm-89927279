import { useState } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MoreHorizontal, Copy, Link, Trash2, Star, Mail, ClipboardCopy, Share2, Maximize2, FileText, Trophy } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { ComposeEmailDialog } from "@/components/email";
import { QuickProposalDrawer } from "@/components/opportunities/quick-proposal/QuickProposalDrawer";
import { AdjudicateDialog } from "@/components/opportunities/AdjudicateDialog";

interface OpportunityHeaderActionsProps {
  opportunityId: string;
  title: string;
  isFavorite?: boolean | undefined;
  onToggleFavorite?: (() => void) | undefined;
  onDelete?: (() => Promise<void>) | undefined;
  contactEmail?: string | undefined;
  contactName?: string | undefined;
  contactId?: string | undefined;
  companyId?: string | undefined;
  contactEntityType?: 'contact' | 'lead' | undefined;
  stageName?: string | undefined;
  companyName?: string | undefined;
  currency?: string | undefined;
  isWon?: boolean | undefined;
}

export function OpportunityHeaderActions({ opportunityId, title, isFavorite, onToggleFavorite, onDelete, contactEmail, contactName, contactId, companyId, contactEntityType, stageName, companyName, currency, isWon }: OpportunityHeaderActionsProps) {
  const { t } = useTranslation("crm");
  const navigate = useNavigate();
  const [showDelete, setShowDelete] = useState(false);
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [showQuickProposal, setShowQuickProposal] = useState(false);
  const [showAdjudicate, setShowAdjudicate] = useState(false);

  const copyUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success(t("oppDetail_copiedUrl"));
  };

  const copyId = () => {
    navigator.clipboard.writeText(opportunityId);
    toast.success(t("oppDetail_copiedId"));
  };

  const copyTitle = () => {
    navigator.clipboard.writeText(title);
    toast.success(t("oppDetail_copiedTitle"));
  };

  const handleDelete = async () => {
    if (onDelete) {
      await onDelete();
      navigate("/dashboard/opportunities");
    }
  };

  const handleComposeEmail = () => {
    if (!contactEmail) {
      toast.warning(t("oppDetail_noEmailContact", "Não existe email associado a esta oportunidade"));
      return;
    }
    setShowEmailDialog(true);
  };

  return (
    <>
      {/* Proposta rápida — destaque */}
      <Button
        variant="default"
        size="sm"
        className="gap-1.5 h-8 text-xs"
        onClick={() => setShowQuickProposal(true)}
      >
        <FileText className="w-3.5 h-3.5" />
        <span>Proposta rápida</span>
      </Button>

      {/* Adjudicar e faturar */}
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5 h-8 text-xs border-primary/40 text-primary hover:bg-primary/10"
        onClick={() => setShowAdjudicate(true)}
        disabled={isWon}
        title={isWon ? "Negócio já adjudicado" : "Adjudicar e faturar via WhatsApp"}
      >
        <Trophy className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{isWon ? "Adjudicado" : "Adjudicar"}</span>
      </Button>

      {/* Mobile: icon-only email button */}
      <Button variant="outline" size="icon" className="h-8 w-8 md:hidden" onClick={handleComposeEmail}>
        <Mail className="w-3.5 h-3.5" />
      </Button>
      {/* Desktop: full email button */}
      <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs hidden md:inline-flex" onClick={handleComposeEmail}>
        <Mail className="w-3.5 h-3.5" />
        {t("oppDetail_composeEmail")}
      </Button>

      {/* Secondary actions: hidden on mobile */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8 hidden md:inline-flex" onClick={copyTitle}>
            <ClipboardCopy className="h-3.5 w-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("oppDetail_copyTitle")}</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8 hidden md:inline-flex" onClick={copyUrl}>
            <Share2 className="h-3.5 w-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("oppDetail_shareRecord")}</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8 hidden md:inline-flex" onClick={() => toast.info(t("oppDetail_expandViewSoon"))}>
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("oppDetail_expandView")}</TooltipContent>
      </Tooltip>

      {onToggleFavorite && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 hidden md:inline-flex"
          onClick={onToggleFavorite}
        >
          <Star className={cn("h-4 w-4", isFavorite && "fill-yellow-400 text-yellow-400")} />
        </Button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {/* Mobile-only actions in dropdown */}
          <DropdownMenuItem onClick={copyTitle} className="md:hidden">
            <ClipboardCopy className="w-4 h-4 mr-2" />
            {t("oppDetail_copyTitle")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={copyUrl}>
            <Link className="w-4 h-4 mr-2" />
            {t("oppDetail_copyUrl")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={copyId}>
            <Copy className="w-4 h-4 mr-2" />
            {t("oppDetail_copyId")}
          </DropdownMenuItem>
          {onToggleFavorite && (
            <DropdownMenuItem onClick={onToggleFavorite} className="md:hidden">
              <Star className={cn("w-4 h-4 mr-2", isFavorite && "fill-yellow-400 text-yellow-400")} />
              {isFavorite ? t("oppDetail_removeFavorite", "Remover favorito") : t("oppDetail_addFavorite", "Favorito")}
            </DropdownMenuItem>
          )}
          {onDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive" onClick={() => setShowDelete(true)}>
                <Trash2 className="w-4 h-4 mr-2" />
                {t("delete")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteDeal")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteCompaniesDesc")} "{title}"
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {contactEmail && contactId && contactEntityType && (
        <ComposeEmailDialog
          open={showEmailDialog}
          onOpenChange={setShowEmailDialog}
          recipient={{
            email: contactEmail,
            name: contactName || "",
            entityType: contactEntityType,
            entityId: contactId,
          }}
          defaultSubject={title}
          templateContext={{
            opportunity: {
              title: title,
              stage: stageName,
            },
            contact: contactEntityType === 'contact' ? {
              name: contactName,
              email: contactEmail,
            } : undefined,
            lead: contactEntityType === 'lead' ? {
              name: contactName,
              email: contactEmail,
            } : undefined,
            company: companyName ? {
              name: companyName,
            } : undefined,
          }}
        />
      )}

      <QuickProposalDrawer
        open={showQuickProposal}
        onOpenChange={setShowQuickProposal}
        opportunityId={opportunityId}
        opportunityTitle={title}
        contactId={contactId ?? null}
        companyId={companyId ?? null}
        defaultCurrency={currency || "EUR"}
      />

      <AdjudicateDialog
        open={showAdjudicate}
        onOpenChange={setShowAdjudicate}
        opportunityId={opportunityId}
        opportunityTitle={title}
      />
    </>
  );
}
