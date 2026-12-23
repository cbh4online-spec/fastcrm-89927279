import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { CalendarClock, FileText } from 'lucide-react';
import {
  checkSchedule,
  SCHEDULE_ERROR_MESSAGES,
  suggestedSchedule,
  toLocalInputValue,
} from '@/lib/marketing/campaignSchedule';

export type ScheduleChoice = 'draft' | 'scheduled';

interface Props {
  choice: ScheduleChoice;
  /** Valor do campo datetime-local (hora local do utilizador). */
  value: string;
  onChoiceChange: (choice: ScheduleChoice) => void;
  onValueChange: (value: string) => void;
  /** Prefixo dos ids, para o campo poder existir duas vezes na página. */
  idPrefix?: string | undefined;
}

/** Escolha entre guardar como rascunho e agendar o envio para uma data e hora. */
export function CampaignScheduleField({ choice, value, onChoiceChange, onValueChange, idPrefix = 'schedule' }: Props) {
  const check = choice === 'scheduled' ? checkSchedule(value) : null;
  const error = check && 'reason' in check && check.reason !== 'empty' ? SCHEDULE_ERROR_MESSAGES[check.reason] : null;
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const handleChoice = (next: string) => {
    onChoiceChange(next as ScheduleChoice);
    if (next === 'scheduled' && !value) onValueChange(suggestedSchedule());
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-primary" />
          Quando enviar
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <RadioGroup value={choice} onValueChange={handleChoice} className="space-y-3">
          <div className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
            <RadioGroupItem value="draft" id={`${idPrefix}-draft`} className="mt-0.5" />
            <div className="flex-1">
              <Label htmlFor={`${idPrefix}-draft`} className="flex items-center gap-2 cursor-pointer font-medium">
                <FileText className="h-4 w-4 text-muted-foreground" />
                Guardar como rascunho
              </Label>
              <p className="text-xs text-muted-foreground mt-1">Envia mais tarde, com «Enviar Agora»</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
            <RadioGroupItem value="scheduled" id={`${idPrefix}-scheduled`} className="mt-0.5" />
            <div className="flex-1 space-y-2">
              <Label htmlFor={`${idPrefix}-scheduled`} className="flex items-center gap-2 cursor-pointer font-medium">
                <CalendarClock className="h-4 w-4 text-blue-500" />
                Agendar para uma data e hora
              </Label>
              <p className="text-xs text-muted-foreground">O FastCRM envia sozinho à hora marcada</p>
              {choice === 'scheduled' && (
                <div className="space-y-1 pt-1">
                  <Label htmlFor={`${idPrefix}-at`} className="text-xs">Data e hora do envio</Label>
                  <Input
                    id={`${idPrefix}-at`}
                    type="datetime-local"
                    value={value}
                    min={toLocalInputValue(new Date())}
                    onChange={(e) => onValueChange(e.target.value)}
                    aria-invalid={Boolean(error)}
                    aria-describedby={`${idPrefix}-help`}
                    className="max-w-xs"
                  />
                  <p id={`${idPrefix}-help`} className={error ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
                    {error ?? `Hora do seu fuso (${timeZone}).`}
                  </p>
                </div>
              )}
            </div>
          </div>
        </RadioGroup>
      </CardContent>
    </Card>
  );
}
