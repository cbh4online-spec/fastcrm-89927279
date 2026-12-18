import { useEffect, useState, forwardRef, useImperativeHandle, useCallback } from "react";
import {
  useCustomFields,
  useCustomFieldValues,
  useSetCustomFieldValue,
  CustomField,
  CustomFieldEntityType,
} from "@/hooks/useCustomFields";
import { useManagedFields } from "@/hooks/useManagedFields";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { CalendarIcon, Sparkles } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { cn } from "@/lib/utils";

// ==================== Edit Mode (existing entity) ====================
interface CustomFieldsFormProps {
  entityType: CustomFieldEntityType;
  entityId: string;
  className?: string | undefined;
}

export function CustomFieldsForm({ entityType, entityId, className }: CustomFieldsFormProps) {
  const { data: fields = [] } = useCustomFields(entityType);
  const { data: existingValues = [] } = useCustomFieldValues(entityId);
  const setFieldValue = useSetCustomFieldValue();

  const [values, setValues] = useState<Record<string, unknown>>({});

  // Track which fields have AI origin
  const aiOriginFields = new Set(
    existingValues.filter((v) => v.origin === 'ai').map((v) => v.custom_field_id)
  );

  // Initialize values from existing data
  useEffect(() => {
    const initial: Record<string, unknown> = {};
    for (const v of existingValues) {
      initial[v.custom_field_id] = v.value;
    }
    setValues(initial);
  }, [existingValues]);

  const handleValueChange = async (field: CustomField, value: unknown) => {
    setValues((prev) => ({ ...prev, [field.id]: value }));
    
    // Save the value — manual edit resets origin to 'manual'
    await setFieldValue.mutateAsync({
      customFieldId: field.id,
      entityId,
      value,
      fieldName: field.name,
      isUnique: field.is_unique,
      origin: 'manual',
    });
  };

  if (fields.length === 0) {
    return null;
  }

  return (
    <div className={cn("space-y-4", className)}>
      <h4 className="text-sm font-medium text-muted-foreground">Campos Personalizados</h4>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <CustomFieldInput
            key={field.id}
            field={field}
            value={values[field.id]}
            onChange={(value) => handleValueChange(field, value)}
            isAIGenerated={aiOriginFields.has(field.id)}
          />
        ))}
      </div>
    </div>
  );
}

// ==================== Create Mode (new entity, save later) ====================
export interface AIAutofillResult {
  fieldId: string;
  fieldName: string;
  fieldLabel: string;
  generatedValue: string;
  isUnique?: boolean | undefined;
}

export interface CustomFieldsFormCreateRef {
  saveCustomFields: (entityId: string) => Promise<void>;
  getValues: () => Record<string, unknown>;
  runAIAutofill: (entityId: string, recordData: Record<string, unknown>) => Promise<AIAutofillResult[]>;
}

interface CustomFieldsFormCreateProps {
  entityType: CustomFieldEntityType;
  className?: string | undefined;
  /** Filter fields by position: 'primary' (0-1), 'secondary' (>1), 'all' (default) */
  positionFilter?: 'primary' | 'secondary' | 'all' | undefined;
  /** Hide the "Campos Personalizados" label */
  hideLabel?: boolean | undefined;
  /** Show the required (*) marker next to custom field labels */
  showRequiredMarkers?: boolean | undefined;
}

export const CustomFieldsFormCreate = forwardRef<CustomFieldsFormCreateRef, CustomFieldsFormCreateProps>(
  function CustomFieldsFormCreate({ entityType, className, positionFilter = 'all', hideLabel = false, showRequiredMarkers = true }, ref) {
    const { data: allFields = [] } = useCustomFields(entityType);
    const { data: managedFields = [] } = useManagedFields(entityType as any);
    const setFieldValue = useSetCustomFieldValue();

    const [values, setValues] = useState<Record<string, unknown>>({});

    // Filter fields based on position
    const fields = allFields.filter((field) => {
      if (positionFilter === 'primary') return field.position <= 1;
      if (positionFilter === 'secondary') return field.position > 1;
      return true;
    });

    // AI Autofill logic - returns results for preview instead of saving directly
    const runAIAutofill = useCallback(async (_entityId: string, recordData: Record<string, unknown>): Promise<AIAutofillResult[]> => {
      const autofillFields = managedFields.filter(
        (mf) => mf.formatting_config?.ai_autofill_enabled && fields.some((f) => f.id === mf.id)
      );

      if (autofillFields.length === 0) return [];

      const toastId = toast.loading(`A gerar ${autofillFields.length} campo(s) com IA...`);
      const results: AIAutofillResult[] = [];

      for (const mf of autofillFields) {
        try {
          const { data, error } = await supabase.functions.invoke("ai-autofill-field", {
            body: {
              field_config: {
                ai_autofill_type: mf.formatting_config.ai_autofill_type || "generate",
                ai_autofill_guidance: mf.formatting_config.ai_autofill_guidance,
              },
              record_data: recordData,
              field_name: mf.label || mf.name,
            },
          });

          if (error) throw error;
          if (data?.error) throw new Error(data.error);

          if (data?.value) {
            results.push({
              fieldId: mf.id,
              fieldName: mf.name,
              fieldLabel: mf.label || mf.name,
              generatedValue: data.value,
              isUnique: mf.is_unique,
            });
          }
        } catch (err) {
          console.error(`AI autofill failed for ${mf.name}:`, err);
        }
      }

      toast.dismiss(toastId);
      return results;
    }, [managedFields, fields]);

    // Expose methods to parent
    useImperativeHandle(ref, () => ({
      saveCustomFields: async (entityId: string) => {
        for (const field of fields) {
          const value = values[field.id];
          if (value !== undefined && value !== null && value !== "") {
            await setFieldValue.mutateAsync({
              customFieldId: field.id,
              entityId,
              value,
              fieldName: field.name,
              isUnique: field.is_unique,
            });
          }
        }
      },
      getValues: () => values,
      runAIAutofill,
    }));

    const handleValueChange = (field: CustomField, value: unknown) => {
      setValues((prev) => ({ ...prev, [field.id]: value }));
    };

    if (fields.length === 0) {
      return null;
    }

    return (
      <div className={cn("space-y-4", className)}>
        {!hideLabel && (
          <h4 className="text-sm font-medium text-muted-foreground">Campos Personalizados</h4>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <CustomFieldInput
              key={field.id}
              field={field}
              value={values[field.id]}
              onChange={(value) => handleValueChange(field, value)}
              showRequiredMarkers={showRequiredMarkers}
            />
          ))}
        </div>
      </div>
    );
  }
);

// ==================== Field Input Component ====================
interface CustomFieldInputProps {
  field: CustomField;
  value: unknown;
  onChange: (value: unknown) => void;
  isAIGenerated?: boolean | undefined;
  showRequiredMarkers?: boolean | undefined;
}

function CustomFieldInput({ field, value, onChange, isAIGenerated = false, showRequiredMarkers = true }: CustomFieldInputProps) {
  const fieldId = `custom-field-${field.id}`;

  const aiTag = isAIGenerated ? (
    <Badge variant="secondary" className="text-[10px] h-5 gap-1 px-1.5 ml-1 bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 border-purple-200 dark:border-purple-800">
      <Sparkles className="w-3 h-3" />
      IA
    </Badge>
  ) : null;

  switch (field.field_type) {
    case "text":
      return (
        <div className="space-y-2">
          <Label htmlFor={fieldId} className="flex items-center">
            {field.name}
            {showRequiredMarkers && field.required && <span className="text-destructive ml-1">*</span>}
            {aiTag}
          </Label>
          <Input
            id={fieldId}
            value={(value as string) || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={`Introduza ${field.name.toLowerCase()}`}
          />
        </div>
      );

    case "number":
      return (
        <div className="space-y-2">
          <Label htmlFor={fieldId} className="flex items-center">
            {field.name}
            {showRequiredMarkers && field.required && <span className="text-destructive ml-1">*</span>}
            {aiTag}
          </Label>
          <Input
            id={fieldId}
            type="number"
            value={(value as number) ?? ""}
            onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
            placeholder="0"
          />
        </div>
      );

    case "date":
      const dateValue = value ? new Date(value as string) : undefined;
      return (
        <div className="space-y-2">
          <Label htmlFor={fieldId} className="flex items-center">
            {field.name}
            {showRequiredMarkers && field.required && <span className="text-destructive ml-1">*</span>}
            {aiTag}
          </Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !dateValue && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateValue ? format(dateValue, "PPP", { locale: pt }) : "Selecionar data"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateValue}
                onSelect={(date) => onChange(date?.toISOString() || null)}
                locale={pt}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      );

    case "boolean":
      return (
        <div className="flex items-center justify-between space-y-0 rounded-lg border p-3">
          <Label htmlFor={fieldId} className="cursor-pointer flex items-center">
            {field.name}
            {showRequiredMarkers && field.required && <span className="text-destructive ml-1">*</span>}
            {aiTag}
          </Label>
          <Switch
            id={fieldId}
            checked={(value as boolean) || false}
            onCheckedChange={(checked) => onChange(checked)}
          />
        </div>
      );

    case "select":
      // Ensure options is always an array
      const options = Array.isArray(field.options) ? field.options : [];
      return (
        <div className="space-y-2">
          <Label htmlFor={fieldId} className="flex items-center">
            {field.name}
            {showRequiredMarkers && field.required && <span className="text-destructive ml-1">*</span>}
            {aiTag}
          </Label>
          <Select
            value={(value as string) || ""}
            onValueChange={(v) => onChange(v || null)}
          >
            <SelectTrigger>
              <SelectValue placeholder={`Selecionar ${field.name.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );

    default:
      return null;
  }
}

// ==================== Display Component (read-only) ====================
interface CustomFieldsDisplayProps {
  entityType: CustomFieldEntityType;
  entityId: string;
  className?: string | undefined;
}

export function CustomFieldsDisplay({ entityType, entityId, className }: CustomFieldsDisplayProps) {
  const { data: fields = [] } = useCustomFields(entityType);
  const { data: existingValues = [] } = useCustomFieldValues(entityId);

  const valuesMap = new Map(existingValues.map((v) => [v.custom_field_id, v.value]));

  if (fields.length === 0 || existingValues.length === 0) {
    return null;
  }

  return (
    <div className={cn("space-y-3", className)}>
      <h4 className="text-sm font-medium text-muted-foreground">Campos Personalizados</h4>
      <div className="grid gap-2">
        {fields.map((field) => {
          const value = valuesMap.get(field.id);
          if (value === undefined || value === null) return null;

          return (
            <div key={field.id} className="flex items-center justify-between py-1">
              <span className="text-sm text-muted-foreground">{field.name}</span>
              <span className="text-sm font-medium">
                {formatFieldValue(field, value)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function formatFieldValue(field: CustomField, value: unknown): string {
  switch (field.field_type) {
    case "boolean":
      return value ? "Sim" : "Não";
    case "date":
      return value ? format(new Date(value as string), "dd/MM/yyyy") : "—";
    case "number":
      return value?.toString() || "—";
    default:
      return (value as string) || "—";
  }
}
