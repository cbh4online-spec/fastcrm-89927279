import { memo, useState } from "react";
import {
  AlertTriangle,
  Archive,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCheck,
  Clock as ClockIcon,
  Eye,
  Facebook,
  Globe,
  Instagram,
  Mail,
  Maximize2,
  MessageSquare,
  Phone,
  Pin,
  PinOff,
  Users as UsersIcon,
  Zap,
} from "lucide-react";
import {
  differenceInHours,
  format as fnsFormat,
  formatDistanceToNow,
  isToday,
  isYesterday,
} from "date-fns";
import { pt } from "date-fns/locale";
import { ContactPauseBadge } from "@/components/leads/ContactPauseBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type {
  Conversation,
  ConversationChannel,
} from "@/hooks/useConversations";
import { cleanEmailPreview } from "@/lib/cleanEmailPreview";
import { groupDisplayName } from "@/lib/inbox/conversationKind";
import { conversationTags } from "@/lib/inbox/conversationTags";
import { isSnoozed, snoozeOptions } from "@/lib/inbox/snooze";
import type { LeadContactPauseFields } from "@/lib/leads/contactPauseDisplay";
import { cn } from "@/lib/utils";

/** Relative time: "há 2h", "há 5min", "ontem", "08/04" */
function formatSmartTime(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffH = differenceInHours(now, d);

  if (diffH < 1) {
    return formatDistanceToNow(d, { locale: pt, addSuffix: true });
  }
  if (isToday(d)) {
    return formatDistanceToNow(d, { locale: pt, addSuffix: true });
  }
  if (isYesterday(d)) return "Ontem";
  return fnsFormat(d, "dd/MM", { locale: pt });
}

function formatRelativeTime(dateStr: string): string {
  const d = new Date(dateStr);
  if (isToday(d)) return `Hoje às ${fnsFormat(d, "HH:mm", { locale: pt })}`;
  if (isYesterday(d))
    return `Ontem às ${fnsFormat(d, "HH:mm", { locale: pt })}`;
  return fnsFormat(d, "d 'de' MMMM 'às' HH:mm", { locale: pt });
}

export const channelIcons: Record<ConversationChannel, React.ElementType> = {
  whatsapp: Phone,
  email: Mail,
  sms: MessageSquare,
  webchat: Globe,
  instagram: Instagram,
  facebook: Facebook,
  messenger: Facebook,
  live_chat: MessageSquare,
  web_widget: Globe,
  phone: Phone,
  ghl: Zap,
  other: MessageSquare,
};

export const channelColors: Record<ConversationChannel, string> = {
  whatsapp: "text-green-500",
  email: "text-blue-500",
  sms: "text-purple-500",
  webchat: "text-cyan-500",
  instagram: "text-pink-500",
  facebook: "text-indigo-500",
  messenger: "text-blue-600",
  live_chat: "text-teal-500",
  web_widget: "text-cyan-500",
  phone: "text-green-600",
  ghl: "text-orange-500",
  other: "text-muted-foreground",
};

const channelBgColors: Record<ConversationChannel, string> = {
  whatsapp: "bg-green-500/10",
  email: "bg-blue-500/10",
  sms: "bg-purple-500/10",
  webchat: "bg-cyan-500/10",
  instagram: "bg-pink-500/10",
  facebook: "bg-indigo-500/10",
  messenger: "bg-blue-600/10",
  live_chat: "bg-teal-500/10",
  web_widget: "bg-cyan-500/10",
  phone: "bg-green-600/10",
  ghl: "bg-orange-500/10",
  other: "bg-muted",
};

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

/** Última mensagem do cliente sem resposta há mais de 48 h. */
function isUrgent(conv: Conversation): boolean {
  if (!conv.last_message_at || conv.last_message_direction !== "inbound")
    return false;
  return differenceInHours(new Date(), new Date(conv.last_message_at)) > 48;
}

/** Ações da linha. O objeto tem de ser estável entre renders, senão a memorização da linha perde-se. */
export interface ConversationRowActions {
  select: (id: string) => void;
  toggleSelect: (id: string, e: React.MouseEvent) => void;
  togglePin: (id: string, e: React.MouseEvent) => void;
  markRead: (id: string) => void;
  archive: (id: string) => void;
  snooze: (id: string, until: Date | null) => void;
}

interface ConversationRowProps {
  conv: Conversation;
  /** Conversa aberta no painel ao lado. */
  isOpen: boolean;
  /** Marcada na seleção múltipla. */
  isSelected: boolean;
  isPinned: boolean;
  showPinnedDivider: boolean;
  showUnpinnedDivider: boolean;
  selectionMode: boolean;
  density: "normal" | "compact";
  wrapMode: "truncate" | "wrap";
  communityLabel: string | null;
  pause: LeadContactPauseFields | null | undefined;
  snoozeSupported: boolean;
  /** Relógio da lista (muda a cada minuto): atualiza as horas relativas e os adiamentos. */
  now: Date;
  actions: ConversationRowActions;
}

/**
 * Uma linha da Caixa de entrada. Memorizada: abrir outra conversa ou escrever na pesquisa só
 * volta a desenhar as linhas que mudaram, e não as dezenas que estão na lista.
 */
export const ConversationRow = memo(function ConversationRow({
  conv,
  isOpen,
  isSelected,
  isPinned,
  showPinnedDivider,
  showUnpinnedDivider,
  selectionMode,
  density,
  wrapMode,
  communityLabel,
  pause,
  snoozeSupported,
  now,
  actions,
}: ConversationRowProps) {
  // As ações rápidas só existem depois de o rato passar pela linha.
  const [hot, setHot] = useState(false);
  const ChannelIcon = channelIcons[conv.channel];
  const groupName = groupDisplayName(conv as any);
  const displayName =
    groupName ||
    conv.contact?.name ||
    conv.lead?.name ||
    conv.resolved_contact?.name ||
    (conv as any).channel_metadata?.from_name ||
    ((conv as any).channel_metadata?.source === "meta_page"
      ? conv.channel === "instagram"
        ? "Contacto do Instagram"
        : "Contacto do Messenger"
      : null) ||
    conv.external_thread_id ||
    "Desconhecido";
  const avatarUrl =
    (conv.lead as any)?.avatar_url || (conv.contact as any)?.avatar_url;
  const hasUnread = conv.unread_count > 0;
  const isOutbound = (conv as any).last_message_direction === "outbound";
  const emailSubject =
    conv.channel === "email"
      ? (conv as any).channel_metadata?.subject ||
        (conv as any).channel_metadata?.email_subject
      : null;
  const urgent = isUrgent(conv);
  const messageCount = (conv as any).message_count || conv.unread_count || 0;

  return (
    <div onPointerEnter={hot ? undefined : () => setHot(true)}>
      {showPinnedDivider && (
        <div className="px-3 py-1 flex items-center gap-1.5">
          <Pin className="w-3 h-3 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
            Fixadas
          </span>
        </div>
      )}
      {showUnpinnedDivider && (
        <div className="px-3 py-1 border-t border-border">
          <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
            Recentes
          </span>
        </div>
      )}
      <div
        className={cn(
          "group relative hover:bg-accent/50 transition-colors cursor-pointer",
          density === "normal" ? "py-3" : "py-1.5",
          isOpen && "bg-accent",
          isSelected && "bg-primary/5",
          isPinned && "bg-primary/[0.02]",
        )}
        onClick={() => !selectionMode && actions.select(conv.id)}
      >
        <div
          className={cn(
            "flex items-center gap-2 px-3 max-w-full",
            density === "normal" ? "gap-2.5" : "gap-2",
          )}
        >
          {/* Unread indicator — left bar */}
          <div
            className={cn(
              "absolute left-0 top-0 bottom-0 w-[3px] rounded-r-full transition-all",
              hasUnread ? "bg-primary" : "bg-transparent",
            )}
          />

          {/* Selection Checkbox */}
          {selectionMode && (
            <Checkbox
              checked={isSelected}
              onClick={(e) => actions.toggleSelect(conv.id, e)}
            />
          )}

          {/* Avatar with channel icon overlay */}
          <div className="relative shrink-0">
            <Avatar className={density === "compact" ? "h-7 w-7" : "h-10 w-10"}>
              <AvatarImage src={avatarUrl} />
              <AvatarFallback
                className={cn(
                  "font-medium bg-muted",
                  density === "compact" ? "text-[10px]" : "text-xs",
                )}
              >
                {getInitials(displayName)}
              </AvatarFallback>
            </Avatar>
            {/* Channel icon pill */}
            <div
              className={cn(
                "absolute -bottom-0.5 -right-0.5 rounded-full p-0.5 border-2 border-card",
                density === "compact" ? "scale-75 origin-bottom-right" : "",
                channelBgColors[conv.channel],
              )}
            >
              <ChannelIcon
                className={cn("w-2.5 h-2.5", channelColors[conv.channel])}
              />
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {/* Line 1: Name + badges + Time */}
            <div className="flex items-center gap-1.5 overflow-hidden">
              {conv.resolved_contact &&
              !conv.contact?.name &&
              !conv.lead?.name ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span
                      className={cn(
                        "text-sm truncate cursor-help",
                        hasUnread
                          ? "font-bold text-foreground"
                          : "font-normal text-foreground",
                      )}
                    >
                      {groupName && (
                        <UsersIcon
                          className="inline w-3 h-3 mr-1 text-muted-foreground"
                          aria-label="Grupo"
                        />
                      )}
                      {displayName}
                      {communityLabel && (
                        <span className="ml-1 text-[11px] font-normal text-muted-foreground">
                          · {communityLabel}
                        </span>
                      )}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">
                      Identificado por{" "}
                      {conv.resolved_contact.type === "contact"
                        ? "contacto"
                        : conv.resolved_contact.type === "lead"
                          ? "lead"
                          : "empresa"}
                    </p>
                    {conv.resolved_contact.matched_phone && (
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        Match: {conv.resolved_contact.matched_phone} ↔{" "}
                        {conv.external_thread_id}
                      </p>
                    )}
                  </TooltipContent>
                </Tooltip>
              ) : (
                <span
                  className={cn(
                    "text-sm truncate",
                    hasUnread
                      ? "font-bold text-foreground"
                      : "font-normal text-foreground",
                  )}
                >
                  {groupName && (
                    <UsersIcon
                      className="inline w-3 h-3 mr-1 text-muted-foreground"
                      aria-label="Grupo"
                    />
                  )}
                  {displayName}
                  {communityLabel && (
                    <span className="ml-1 text-[11px] font-normal text-muted-foreground">
                      · {communityLabel}
                    </span>
                  )}
                </span>
              )}
              <ContactPauseBadge pause={pause} />
              {density !== "compact" &&
                conv.resolved_contact &&
                !conv.contact?.name &&
                !conv.lead?.name && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-4 px-1 text-[9px] font-medium shrink-0 uppercase tracking-wide",
                          conv.resolved_contact.ambiguous
                            ? "border-destructive/50 text-destructive"
                            : conv.resolved_contact.type === "contact"
                              ? "border-emerald-500/40 text-emerald-600"
                              : conv.resolved_contact.type === "lead"
                                ? "border-amber-500/40 text-amber-600"
                                : "border-sky-500/40 text-sky-600",
                        )}
                      >
                        {conv.resolved_contact.ambiguous ? "?" : ""}
                        {conv.resolved_contact.type === "contact"
                          ? "Contacto"
                          : conv.resolved_contact.type === "lead"
                            ? "Lead"
                            : "Empresa"}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                      {conv.resolved_contact.ambiguous ? (
                        <p className="text-xs">
                          {conv.resolved_contact.candidates_count} registos
                          partilham este telefone — ligação automática suspensa.
                        </p>
                      ) : (
                        <p className="text-xs">
                          Identificado por correspondência E.164
                        </p>
                      )}
                    </TooltipContent>
                  </Tooltip>
                )}
              {urgent && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Sem resposta há mais de 48h</p>
                  </TooltipContent>
                </Tooltip>
              )}
              {isPinned && <Pin className="w-3 h-3 text-primary/60 shrink-0" />}
              {density !== "compact" && messageCount > 0 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge
                      variant="secondary"
                      className="h-4 px-1 text-[9px] font-medium shrink-0"
                    >
                      {messageCount}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{messageCount} mensagens trocadas</p>
                  </TooltipContent>
                </Tooltip>
              )}
              <div className="ml-auto flex items-center gap-1 shrink-0">
                {/* Hover Quick Actions */}
                {hot && (
                  <div className="hidden group-hover:flex items-center gap-0.5 animate-in fade-in-0 duration-150">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          className="p-1 rounded-xs hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            actions.select(conv.id);
                          }}
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Expandir no painel</p>
                      </TooltipContent>
                    </Tooltip>
                    {hasUnread && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            className="p-1 rounded-xs hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
                            onClick={(e) => {
                              e.stopPropagation();
                              actions.markRead(conv.id);
                            }}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Marcar como lido</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          className="p-1 rounded-xs hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            actions.archive(conv.id);
                          }}
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Arquivar</p>
                      </TooltipContent>
                    </Tooltip>
                    {snoozeSupported && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            className="p-1 rounded-xs hover:bg-muted text-muted-foreground hover:text-amber-500 transition-colors"
                            onClick={(e) => e.stopPropagation()}
                            aria-label="Adiar conversa"
                            title="Adiar"
                          >
                            <ClockIcon className="w-3.5 h-3.5" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-52"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isSnoozed(conv, now) && (
                            <DropdownMenuItem
                              onClick={() => actions.snooze(conv.id, null)}
                            >
                              Retirar adiamento
                            </DropdownMenuItem>
                          )}
                          {snoozeOptions(now).map((option) => (
                            <DropdownMenuItem
                              key={option.id}
                              onClick={() =>
                                actions.snooze(conv.id, option.until)
                              }
                            >
                              {option.label}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          className="p-1 rounded-xs hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
                          onClick={(e) => actions.togglePin(conv.id, e)}
                        >
                          {isPinned ? (
                            <PinOff className="w-3.5 h-3.5" />
                          ) : (
                            <Pin className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{isPinned ? "Desafixar" : "Fixar"}</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                )}
                {/* Time — hidden on hover */}
                {conv.last_message_at && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span
                        className={cn(
                          "text-[11px] shrink-0 whitespace-nowrap group-hover:hidden",
                          hasUnread
                            ? "text-primary font-semibold"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatSmartTime(conv.last_message_at)}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="text-xs">
                      {formatRelativeTime(conv.last_message_at)}
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
            </div>

            {/* Email subject line */}
            {density !== "compact" && emailSubject && (
              <p className="text-[11px] font-medium text-foreground/70 truncate mt-0.5 flex items-center gap-1">
                <Mail className="w-3 h-3 shrink-0" />
                {emailSubject}
              </p>
            )}

            {/* Line 2: Direction arrow + Preview + Delivery status */}
            <div
              className={cn(
                "flex items-center gap-1",
                density === "normal" ? "mt-0.5" : "",
              )}
            >
              {density !== "compact" &&
                (isOutbound ? (
                  <ArrowUpRight className="w-3 h-3 text-muted-foreground shrink-0" />
                ) : (
                  <ArrowDownLeft className="w-3 h-3 text-primary/60 shrink-0" />
                ))}
              <p
                className={cn(
                  "flex-1 min-w-0",
                  density === "compact" ? "text-[11px]" : "text-xs",
                  hasUnread ? "text-foreground/80" : "text-muted-foreground",
                  wrapMode === "wrap"
                    ? "whitespace-pre-wrap break-words leading-relaxed"
                    : "truncate",
                )}
              >
                {conv.channel === "email"
                  ? cleanEmailPreview(conv.last_message_preview)
                  : conv.last_message_preview || "Sem mensagens"}
              </p>
              {isOutbound && (
                <span className="shrink-0">
                  {(conv as any).last_message_read_at ? (
                    <CheckCheck className="w-3.5 h-3.5 text-green-500" />
                  ) : (conv as any).last_message_delivered_at ? (
                    <CheckCheck className="w-3.5 h-3.5 text-muted-foreground" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-muted-foreground" />
                  )}
                </span>
              )}
              {hasUnread && (
                <Badge
                  variant="default"
                  className="h-4 min-w-4 px-1 text-[9px] font-bold shrink-0 rounded-full"
                >
                  {conv.unread_count}
                </Badge>
              )}
            </div>
            {conversationTags(conv).length > 0 && (
              <div className="mt-1 flex items-center gap-1 overflow-hidden">
                {conversationTags(conv)
                  .slice(0, 2)
                  .map((tag) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className="h-4 max-w-[110px] shrink-0 truncate px-1.5 text-[9px] font-normal"
                      title={tag}
                    >
                      {tag}
                    </Badge>
                  ))}
                {conversationTags(conv).length > 2 && (
                  <span className="text-[9px] text-muted-foreground">
                    +{conversationTags(conv).length - 2}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
