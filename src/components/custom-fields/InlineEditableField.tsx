import { displayLabel } from "@/lib/crm/displayLabels";
import { useState, useEffect, ReactNode } from "react";
import { EntityTagEditor } from "@/components/entity/EntityTagEditor";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarIcon, Check, Pencil, X, Loader2, ExternalLink, Sparkles } from "lucide-react";
import { format } from "date-fns";
import {
  type SocialNetwork,
  normalizeSocialValue,
  parseSocialProfile,
  socialPlaceholder,
} from "@/lib/social/socialProfiles";
import { pt } from "date-fns/locale";

// Robust date parser — handles dd/MM/yyyy, dd-MM-yyyy, yyyy-MM-dd and 2-digit years.
// Avoids browser-dependent `new Date(str)`.
function parseUserDate(input: string): Date | null {
  if (!input) return null;
  const s = String(input).trim();
  const dmy = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (dmy) {
    let [, d, m, y] = dmy;
    let yy = parseInt(y!, 10);
    if (yy < 100) yy += yy >= 50 ? 1900 : 2000;
    const dd = parseInt(d!, 10);
    const mm = parseInt(m!, 10);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    const dt = new Date(Date.UTC(yy, mm - 1, dd));
    if (dt.getUTCDate() !== dd || dt.getUTCMonth() !== mm - 1) return null;
    return dt;
  }
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const dt = new Date(Date.UTC(+iso[1]!, +iso[2]! - 1, +iso[3]!));
    if (dt.getUTCDate() !== +iso[3]! || dt.getUTCMonth() !== +iso[2]! - 1) return null;
    return dt;
  }
  return null;
}

function toIsoDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Auto-format input: digits-only -> dd/mm/yyyy with slashes inserted as user types.
function autoFormatDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

// Convert any stored date value to dd/MM/yyyy text for display in the input.
function valueToDisplayDate(val: unknown): string {
  if (!val) return "";
  const d = parseUserDate(String(val));
  return d ? format(d, "dd/MM/yyyy") : String(val);
}
import { cn } from "@/lib/utils";
import { FieldSuggestion } from "@/hooks/useFieldSuggestions";
import { InlineFieldSuggestion } from "@/components/ai/InlineFieldSuggestion";

export interface InlineEditableFieldProps {
  label: string;
  fieldId: string;
  fieldType: "text" | "email" | "phone" | "number" | "currency" | "date" | "boolean" | "select" | "textarea" | "tags";
  value: unknown;
  onChange: (value: unknown) => Promise<void>;
  icon?: ReactNode | undefined;
  required?: boolean | undefined;
  options?: string[] | undefined;
  optionLabels?: Record<string, string> | undefined;
  emptyOption?: string | undefined;
  isLink?: boolean | undefined;
  linkType?: "email" | "phone" | "url" | undefined;
  /** Quando definido, o valor é tratado como perfil de rede social (aceita @handle). */
  socialNetwork?: SocialNetwork | undefined;
  suggestion?: FieldSuggestion | undefined;
  onAcceptSuggestion?: ((value: unknown) => Promise<void>) | undefined;
  onRejectSuggestion?: (() => void) | undefined;
  isAcceptingSuggestion?: boolean | undefined;
  placeholder?: string | undefined;
  isAIGenerated?: boolean | undefined;
}

export function InlineEditableField({
  label,
  fieldId,
  fieldType,
  value,
  onChange,
  icon,
  required = false,
  options = [],
  optionLabels = {},
  emptyOption,
  isLink = false,
  linkType = "url",
  socialNetwork,
  suggestion,
  onAcceptSuggestion,
  onRejectSuggestion,
  isAcceptingSuggestion = false,
  placeholder,
  isAIGenerated = false,
}: InlineEditableFieldProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedValue, setEditedValue] = useState<unknown>(value);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // For date fields, normalise stored ISO into dd/MM/yyyy text for the editor.
    if (fieldType === "date") {
      setEditedValue(valueToDisplayDate(value));
    } else {
      setEditedValue(value);
    }
  }, [value, fieldType]);

  const hasValue = value !== undefined && value !== null && value !== "" && 
    !(Array.isArray(value) && value.length === 0);
  const showSuggestion = !hasValue && suggestion && suggestion.confidence >= 0.5;

  const handleStartEdit = () => {
    setEditedValue(fieldType === "date" ? valueToDisplayDate(value) : value);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setEditedValue(fieldType === "date" ? valueToDisplayDate(value) : value);
    setIsEditing(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let toSave: unknown = editedValue;
      if (fieldType === "date") {
        const raw = (editedValue as string) ?? "";
        if (!raw || !raw.trim()) {
          toSave = null;
        } else {
          const d = parseUserDate(raw);
          if (!d) {
            console.warn("[InlineEditableField] Invalid date:", raw);
            setIsSaving(false);
            return; // keep editing, don't lose user input
          }
          toSave = toIsoDate(d);
        }
      }
      if (socialNetwork) {
        toSave = normalizeSocialValue(socialNetwork, toSave as string | null);
      }
      await onChange(toSave);
      setIsEditing(false);
    } catch (error) {
      console.error("Error saving field:", error);
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Enter key for text inputs
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && fieldType !== "textarea") {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Escape") {
      handleCancel();
    }
  };

  // Format currency value for display
  const formatCurrency = (val: number): string => {
    return new Intl.NumberFormat('pt-PT', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  // Format display value based on field type
  const formatValue = (val: unknown): ReactNode => {
    if (val === undefined || val === null || val === "") return "—";
    
    switch (fieldType) {
      case "boolean":
        return val ? "Sim" : "Não";
      case "date": {
        const d = parseUserDate(String(val));
        return d ? format(d, "dd/MM/yyyy") : String(val);
      }
      case "number":
        return new Intl.NumberFormat('pt-PT').format(Number(val));
      case "currency":
        return formatCurrency(Number(val));
      case "tags":
        if (Array.isArray(val) && val.length > 0) {
          return (
            <div className="flex flex-wrap gap-1">
              {(val as string[]).map((tag: string) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          );
        }
        return "—";
      case "select":
        return optionLabels[String(val)] || displayLabel(String(val));
      default:
        return String(val);
    }
  };

  const getHref = () => {
    if (!value || typeof value !== 'string') return '#';
    if (linkType === "email") return `mailto:${value}`;
    if (linkType === "phone") return `tel:${value}`;
    return value.startsWith('http') ? value : `https://${value}`;
  };

  const renderEditInput = () => {
    switch (fieldType) {
      case "text":
      case "email":
      case "phone":
        return (
          <Input
            type={fieldType === "email" ? "email" : fieldType === "phone" ? "tel" : "text"}
            value={(editedValue as string) || ""}
            onChange={(e) => setEditedValue(e.target.value)}
            onKeyDown={handleKeyDown}
            className="h-8 text-sm"
            autoFocus
            placeholder={socialNetwork ? socialPlaceholder(socialNetwork) : (placeholder || `Introduza ${label.toLowerCase()}`)}
          />
        );

      case "number":
      case "currency":
        return (
          <Input
            type="number"
            step={fieldType === "currency" ? "0.01" : "1"}
            value={(editedValue as number) ?? ""}
            onChange={(e) => setEditedValue(e.target.value ? Number(e.target.value) : null)}
            onKeyDown={handleKeyDown}
            className="h-8 text-sm"
            autoFocus
            placeholder={placeholder || (fieldType === "currency" ? "0.00" : "0")}
          />
        );

      case "textarea":
        return (
          <Textarea
            value={(editedValue as string) || ""}
            onChange={(e) => setEditedValue(e.target.value)}
            className="min-h-[80px] text-sm"
            autoFocus
            placeholder={placeholder || `Introduza ${label.toLowerCase()}`}
          />
        );

      case "date": {
        // editedValue is kept as raw user text (dd/MM/yyyy) while typing.
        // We try to parse it for the calendar selection only.
        const rawText = (editedValue as string) || "";
        const parsedDate = parseUserDate(rawText);
        return (
          <div className="flex items-center gap-1">
            <Input
              inputMode="numeric"
              value={rawText}
              onChange={(e) => {
                // Auto-insert slashes; never block the user.
                const formatted = autoFormatDateInput(e.target.value);
                setEditedValue(formatted);
              }}
              onKeyDown={handleKeyDown}
              className="h-8 text-sm w-[130px]"
              autoFocus
              placeholder="dd/mm/aaaa"
              maxLength={10}
            />
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon" className="h-8 w-8 shrink-0">
                  <CalendarIcon className="h-3.5 w-3.5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={parsedDate ?? undefined}
                  onSelect={(date) => {
                    if (date) {
                      // Store as display text so the input stays consistent.
                      setEditedValue(format(date, "dd/MM/yyyy"));
                    }
                  }}
                  locale={pt}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
          </div>
        );
      }

      case "boolean":
        return (
          <Switch
            checked={(editedValue as boolean) || false}
            onCheckedChange={(checked) => {
              setEditedValue(checked);
              // Auto-save for boolean
              setIsSaving(true);
              onChange(checked).then(() => {
                setIsEditing(false);
              }).finally(() => {
                setIsSaving(false);
              });
            }}
          />
        );

      case "select":
        return (
          <Select
            value={(editedValue as string) || ""}
            onValueChange={(v) => setEditedValue(v === "__empty__" ? null : v)}
          >
            <SelectTrigger className="h-8 text-sm">
              <SelectValue placeholder={placeholder || `Selecionar ${label.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {emptyOption && (
                <SelectItem value="__empty__">{emptyOption}</SelectItem>
              )}
              {options.map((option) => (
                <SelectItem key={option} value={option}>
                  {optionLabels[option] || displayLabel(option)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case "tags":
        return (
          <EntityTagEditor
            value={Array.isArray(editedValue) ? (editedValue as string[]) : []}
            onChange={(tags) => setEditedValue(tags)}
            placeholder={placeholder || "Adicionar etiqueta..."}
          />
        );

      default:
        return null;
    }
  };

  const displayValue = formatValue(value);

  return (
    <div className="flex items-start py-3 border-b border-border/50 last:border-0 group">
      <div className="w-40 shrink-0 text-sm text-muted-foreground flex items-center gap-2">
        {icon}
        {label}
        {required && <span className="text-destructive">*</span>}
      </div>
      <div className="flex-1 text-sm">
        {isEditing ? (
          <div className="flex items-center gap-2">
            <div className="flex-1">
              {renderEditInput()}
            </div>
            {fieldType !== "boolean" && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  onClick={handleCancel}
                  disabled={isSaving}
                >
                  <X className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-primary hover:text-primary"
                  onClick={handleSave}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                </Button>
              </>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-wrap">
            {socialNetwork && hasValue && typeof value === 'string' ? (
              (() => {
                const parsed = parseSocialProfile(socialNetwork, value);
                if (!parsed) {
                  return (
                    <span
                      className="cursor-pointer text-muted-foreground hover:text-primary transition-colors"
                      title="Perfil não reconhecido"
                      onClick={handleStartEdit}
                    >
                      {value}
                    </span>
                  );
                }
                return (
                  <span className="flex items-center gap-1.5">
                    <a
                      href={parsed.messageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={parsed.supportsMessaging ? 'Abrir mensagens' : 'Abrir perfil'}
                      className="text-primary hover:underline cursor-pointer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {parsed.displayHandle}
                    </a>
                    {parsed.supportsMessaging && (
                      <a
                        href={parsed.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Ver perfil"
                        className="text-muted-foreground hover:text-primary"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </span>
                );
              })()
            ) : isLink && hasValue && typeof value === 'string' ? (
              <a 
                href={getHref()}
                target={linkType === "url" ? "_blank" : undefined}
                rel={linkType === "url" ? "noopener noreferrer" : undefined}
                className="text-primary hover:underline flex items-center gap-1 cursor-pointer"
                onClick={(e) => e.stopPropagation()}
              >
                {value}
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <span 
                className={cn(
                  "cursor-pointer hover:text-primary transition-colors",
                  !hasValue && "text-muted-foreground"
                )}
                onClick={handleStartEdit}
              >
                {displayValue}
              </span>
            )}
            
            {/* AI Generated badge */}
            {isAIGenerated && hasValue && (
              <Badge variant="secondary" className="text-[10px] h-5 gap-1 px-1.5 bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 border-purple-200 dark:border-purple-800">
                <Sparkles className="w-3 h-3" />
                IA
              </Badge>
            )}
            
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
              onClick={handleStartEdit}
            >
              <Pencil className="h-3 w-3" />
            </Button>
            
            {/* Show AI suggestion badge for empty fields */}
            {showSuggestion && onAcceptSuggestion && onRejectSuggestion && (
              <InlineFieldSuggestion
                suggestion={suggestion}
                onAccept={onAcceptSuggestion}
                onReject={onRejectSuggestion}
                isAccepting={isAcceptingSuggestion}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
