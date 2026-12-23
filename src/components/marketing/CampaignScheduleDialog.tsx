import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useScheduleCampaign } from '@/hooks/useMarketingCampaigns';
import {
  checkSchedule,
  SCHEDULE_ERROR_MESSAGES,
  suggestedSchedule,
  toLocalInputValue,
} from '@/lib/marketing/campaignSchedule';
import type { MarketingCampaign } from '@/types/marketing';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign: MarketingCampaign | null;
}

/** Agenda ou reagenda o envio de uma campanha. O envio é feito pelo servidor à hora marcada. */
export function CampaignScheduleDialog({ open, onOpenChange, campaign }: Props) {
  const scheduleCampaign = useScheduleCampaign();
  const [value, setValue] = useState('');

  useEffect(() => {
    if (!open || !campaign) return;
    const current = campaign.scheduledAt ? new Date(campaign.scheduledAt) : null;
    setValue(current && current.getTime() > Date.now() ? toLocalInputValue(current) : suggestedSchedule());
  }, [open, campaign]);

  if (!campaign) return null;

  const check = checkSchedule(value);
  const error = 'reason' in check && check.reason !== 'empty' ? SCHEDULE_ERROR_MESSAGES[check.reason] : null;
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const isReschedule = campaign.status === 'scheduled';

  const handleConfirm = async () => {
    if (!check.ok) return;
    try {
      await scheduleCampaign.mutateAsync({ id: campaign.id, scheduledAt: check.iso });
    } catch {
      // O aviso é dado pelo hook; em conflito (envio já iniciado) fecha-se para mostrar o estado real.
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isReschedule ? 'Reagendar envio' : 'Agendar envio'}</DialogTitle>
          <DialogDescription>
            «{campaign.name}» é enviada sozinha à hora marcada, para o segmento definido na campanha.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1">
          <Label htmlFor="campaign-schedule-at">Data e hora do envio</Label>
          <Input
            id="campaign-schedule-at"
            type="datetime-local"
            value={value}
            min={toLocalInputValue(new Date())}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby="campaign-schedule-help"
          />
          <p id="campaign-schedule-help" className={error ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
            {error ?? `Hora do seu fuso (${timeZone}). Pode reagendar ou cancelar até ao momento do envio.`}
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button onClick={handleConfirm} disabled={!check.ok || scheduleCampaign.isPending}>
            {scheduleCampaign.isPending ? 'A agendar...' : isReschedule ? 'Reagendar' : 'Agendar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
