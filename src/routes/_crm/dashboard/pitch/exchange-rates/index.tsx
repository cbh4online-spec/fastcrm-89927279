import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PitchExchangeRatesPage = lazy(() => import("@/pages/dashboard/PitchExchangeRatesPage"));

function RouteComponent() {
  return (
    <PitchExchangeRatesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/pitch/exchange-rates/")({
  component: RouteComponent,
});
