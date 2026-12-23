import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { LogIn, LogOut, Timer, AlertTriangle, Coffee, Play } from "lucide-react";
import { useCurrentEmployee } from "@/hooks/hr/useCurrentEmployee";
import { useClockAction, useHRWorkSessions, useActiveWorkSession } from "@/hooks/hr/useHRTimeEntries";
import { useWeatherLocation, getWeatherIcon } from "@/hooks/useWeatherLocation";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { toast } from "sonner";

function formatDuration(ms: number) {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

function getGreeting(hour: number) {
  if (hour < 12) return "Bom dia";
  if (hour < 20) return "Boa tarde";
  return "Boa noite";
}

const SESSION_TYPE_LABELS: Record<string, string> = {
  morning: "Manhã",
  afternoon: "Tarde",
  extra: "Extra",
};

export function ClockInOutButton() {
  const { employeeId, isLoading: empLoading, hasEmployee } = useCurrentEmployee();
  const clockAction = useClockAction();
  const today = format(new Date(), "yyyy-MM-dd");
  const { data: sessions = [] } = useHRWorkSessions(employeeId ?? undefined, today, today);
  const { data: globalActiveSession, isLoading: activeLoading } = useActiveWorkSession(employeeId ?? undefined);
  const { city, temperature, weatherCode } = useWeatherLocation();
  const [isResolvingLocation, setIsResolvingLocation] = useState(false);

  const getLocation = async (): Promise<{ lat: number; lng: number; name: string | null } | null> => {
    if (!navigator.geolocation) return null;
    const coords = await new Promise<{ lat: number; lng: number } | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => resolve(null),
        { timeout: 5000, enableHighAccuracy: true }
      );
    });
    if (!coords) return null;

    let name: string | null = city || null;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${coords.lat}&lon=${coords.lng}&format=json&zoom=16&addressdetails=1`,
        { headers: { "Accept-Language": "pt" } }
      );
      if (res.ok) {
        const data = await res.json();
        const addr = data.address || {};
        name = addr.village || addr.suburb || addr.neighbourhood || addr.town || addr.city || addr.municipality || name;
      }
    } catch {
      // fallback to city from weather
    }

    return { ...coords, name };
  };

  // Use global active session (no date filter) so it works across midnight
  const activeSession = globalActiveSession ?? null;
  const isActive = !!activeSession;
  const onBreak = !!(activeSession?.break_start_at && !activeSession?.break_end_at);

  const completedSessions = useMemo(
    () => sessions.filter((s) => s.clock_out_at),
    [sessions]
  );
  const totalWorkedToday = useMemo(
    () => completedSessions.reduce((sum, s) => sum + (s.worked_minutes || 0), 0),
    [completedSessions]
  );
  const totalBreakToday = useMemo(
    () => completedSessions.reduce((sum, s) => sum + (s.break_minutes || (s.break_start_at ? 1 : 0)), 0),
    [completedSessions]
  );

  const handleClock = async (entry_type: "clock_in" | "clock_out" | "break_start" | "break_end") => {
    if (!employeeId || clockAction.isPending || isResolvingLocation) return;

    if (entry_type === "clock_in" && activeSession) {
      toast.warning("Já existe uma sessão aberta. Faça clock-out primeiro.");
      return;
    }

    const shouldResolveLocation = entry_type === "clock_in";

    try {
      if (shouldResolveLocation) setIsResolvingLocation(true);
      const loc = shouldResolveLocation ? await getLocation() : null;

      await clockAction.mutateAsync({
        employee_id: employeeId,
        entry_type,
        method: "app",
        ...(loc ? { location_lat: loc.lat, location_lng: loc.lng } : {}),
        ...(loc?.name ? { location_name: loc.name } : {}),
      });
    } catch {
      // O hook já trata o feedback ao utilizador via onError/onSuccess.
    } finally {
      if (shouldResolveLocation) setIsResolvingLocation(false);
    }
  };

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const sessionMs = useMemo(() => {
    if (!activeSession?.clock_in_at) return 0;
    return now.getTime() - new Date(activeSession.clock_in_at).getTime();
  }, [now, activeSession]);

  const greeting = getGreeting(now.getHours());
  const weatherIcon = getWeatherIcon(weatherCode);
  const weatherText = temperature !== null
    ? `${weatherIcon} ${Math.round(temperature)}°C${city ? ` · ${city}` : ""}`
    : city
      ? `📍 ${city}`
      : null;
  const isActionPending = clockAction.isPending || isResolvingLocation;

  if (!empLoading && !hasEmployee) {
    return (
      <div className="flex items-center gap-3 p-5 rounded-xl border bg-card shadow-xs">
        <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
        <p className="text-sm text-muted-foreground">
          O seu perfil de colaborador ainda não está configurado. Contacte o administrador de RH.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-5 rounded-xl border bg-card shadow-xs">
      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
        <div className="flex flex-col items-center sm:items-start gap-1 min-w-0">
          <p className="text-3xl font-bold tabular-nums tracking-tight text-foreground">
            {format(now, "HH:mm:ss", { locale: pt })}
          </p>
          {weatherText && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {weatherText}
            </p>
          )}
        </div>

        {isActive && !onBreak && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-500/10 border border-green-500/20">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
            </span>
            <div className="flex flex-col items-start">
              <span className="text-xs text-green-700 dark:text-green-400 font-medium">
                Em serviço — {SESSION_TYPE_LABELS[activeSession?.session_type || "morning"] || "Sessão"}
              </span>
              <span className="text-sm font-bold tabular-nums text-green-800 dark:text-green-300 flex items-center gap-1">
                <Timer className="h-3.5 w-3.5" />
                {formatDuration(sessionMs)}
              </span>
            </div>
          </div>
        )}

        {isActive && onBreak && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <Coffee className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <div className="flex flex-col items-start">
              <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">Em pausa</span>
              <span className="text-sm font-bold tabular-nums text-amber-800 dark:text-amber-300">
                {formatDuration(now.getTime() - new Date(activeSession!.break_start_at!).getTime())}
              </span>
            </div>
          </div>
        )}

        <div className="sm:ml-auto flex gap-2">
          {isActive && onBreak ? (
            <Button
              size="lg"
              className="gap-2"
              onClick={() => handleClock("break_end")}
              disabled={isActionPending}
            >
              <Play className="h-5 w-5" />
              Retomar
            </Button>
          ) : isActive ? (
            <>
              <Button
                size="lg"
                variant="outline"
                className="gap-2 border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-600 dark:text-amber-400 dark:hover:bg-amber-900/20"
                onClick={() => handleClock("break_start")}
                disabled={isActionPending}
              >
                <Coffee className="h-5 w-5" />
                Pausa
              </Button>
              <Button
                size="lg"
                variant="destructive"
                className="gap-2"
                onClick={() => handleClock("clock_out")}
                disabled={isActionPending}
              >
                <LogOut className="h-5 w-5" />
                Terminar
              </Button>
            </>
          ) : (
            <Button
              size="lg"
              className="gap-2"
              onClick={() => handleClock("clock_in")}
              disabled={isActionPending || empLoading}
            >
              <LogIn className="h-5 w-5" />
              {isResolvingLocation
                ? "A obter localização..."
                : completedSessions.length > 0
                  ? "Retomar Trabalho"
                  : "Iniciar Trabalho"}
            </Button>
          )}
        </div>
      </div>

      {completedSessions.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border/50">
          <span className="text-xs text-muted-foreground font-medium">Hoje:</span>
          {completedSessions.map((s) => (
            <div key={s.id} className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded-xs">
              <span className="font-medium">{SESSION_TYPE_LABELS[s.session_type] || s.session_type}</span>
              <span>
                {s.clock_in_at ? format(new Date(s.clock_in_at), "HH:mm") : "—"}
                –
                {s.clock_out_at ? format(new Date(s.clock_out_at), "HH:mm") : "—"}
              </span>
              {(s.break_minutes > 0 || s.break_start_at) && (
                <span className="text-amber-600 dark:text-amber-400">☕ {s.break_minutes > 0 ? `${s.break_minutes}m` : "<1m"}</span>
              )}
            </div>
          ))}
          <div className="ml-auto flex items-center gap-3 text-xs">
            {totalBreakToday > 0 && (
              <span className="text-amber-600 dark:text-amber-400 font-medium">
                Pausas: {totalBreakToday >= 60 ? `${Math.floor(totalBreakToday / 60)}h ${totalBreakToday % 60}m` : `${totalBreakToday}m`}
              </span>
            )}
            <span className="font-semibold text-foreground">
              Total: {Math.floor(totalWorkedToday / 60)}h {totalWorkedToday % 60}m
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
